<?php

use App\Models\ContentReport;
use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\SocialPost;
use App\Models\User;
use App\Services\ImageMaster;
use App\Services\ImagePolicy;
use App\Services\PostPhotoDetails;
use Aws\MockHandler;
use Aws\Result;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;

function syntheticAlbumImage(int $width = 2100, int $height = 1200, bool $alpha = false): string
{
    $image = imagecreatetruecolor($width, $height);
    imagealphablending($image, false);
    imagesavealpha($image, true);
    for ($y = 0; $y < $height; $y++) {
        $color = imagecolorallocatealpha($image, $y % 256, ($y * 3) % 256, ($y * 7) % 256, $alpha && $y < 300 ? 127 : 0);
        imageline($image, 0, $y, $width - 1, $y, $color);
    }
    ob_start();
    imagepng($image, null, $width < 1600 ? 0 : 1);

    return ob_get_clean();
}

beforeEach(function () {
    Storage::fake('local');
    $this->owner = User::factory()->create();
    $this->album = PhotoAlbum::factory()->for($this->owner)->create(['visibility' => 'private']);
    $this->photo = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create([
        'path' => "profiles/albums/{$this->owner->id}/original.png",
        'caption' => 'Original caption',
    ]);
    $this->original = syntheticAlbumImage();
    Storage::put($this->photo->path, $this->original);
    $this->command = 'akonni:optimize-album-photos';
    $this->url = route('media.photos.show', $this->photo);
});

function legacyAlbumJpeg(string $directory, ?string $second = null): string
{
    $image = imagecreatetruecolor(1800, 1350);
    imagefilledrectangle($image, 0, 0, 899, 674, 0xFF0000);
    imagefilledrectangle($image, 900, 0, 1799, 674, 0x00FF00);
    imagefilledrectangle($image, 0, 675, 899, 1349, 0x0000FF);
    imagefilledrectangle($image, 900, 675, 1799, 1349, 0xFFFF00);
    for ($y = 100; $y < 1250; $y++) {
        imageline($image, 180, $y, 1620, $y, ($y * 1771) % 0xFFFFFF);
    }
    ob_start();
    imagejpeg($image, null, 96);
    $jpeg = ob_get_clean();
    $app1 = static function (string $ifd): string {
        $payload = "Exif\0\0".hex2bin($ifd);

        return "\xff\xe1".pack('n', strlen($payload) + 2).$payload;
    };

    return substr($jpeg, 0, 2).$app1($directory).($second ? $app1($second) : '').substr($jpeg, 2);
}

it('recovers only an opted-in album zero with a bad next pointer and keeps the original private and intact', function (string $directory) {
    $source = legacyAlbumJpeg($directory);
    Storage::put($this->photo->path, $source);
    $flag = ['--recover-legacy-orientation' => true];
    $this->artisan($this->command, ['--write' => true])->assertFailed();
    $this->artisan($this->command, $flag)->expectsOutputToContain("Photo {$this->photo->id}: legacy JPEG orientation recovered")
        ->expectsOutputToContain('Legacy JPEG orientation recoveries: 1.')->expectsOutputToContain('Eligible 2 variants')->assertSuccessful();
    expect($this->photo->fresh()->image_variants)->toBeNull()->and(Storage::get($this->photo->path))->toBe($source);
    expect(Storage::allFiles())->toBe([$this->photo->path]);
    $this->artisan($this->command, $flag + ['--dry-run' => true, '--write' => true])->assertExitCode(2);
    $this->artisan($this->command, $flag + ['--write' => true])->assertSuccessful();
    $photo = $this->photo->fresh();
    $control = legacyAlbumJpeg(substr($directory, 0, -8).'00000000');
    $image = ImageMaster::decode($control);
    foreach (['cover' => 480, 'viewer' => 1600] as $kind => $edge) {
        $square = $kind === 'cover';
        $expected = PostPhotoDetails::preview($image, IMAGETYPE_JPEG, 1, $edge, $square ? 82 : 86, square: $square, area: true);
        expect(Storage::get($photo->variantPath($kind)))->toBe($expected);
        $this->actingAs(User::factory()->create())->get($this->url.'?variant='.$kind)->assertNotFound();
    }
    $this->actingAs($this->owner)->get($this->url)->assertStreamedContent($source);
    $this->artisan($this->command, $flag + ['--write' => true])->expectsOutputToContain('0 variants, 2 reused')
        ->expectsOutputToContain('Legacy JPEG orientation recoveries: 0.')->assertSuccessful();
    expect($photo->fresh()->image_variants)->toBe($photo->image_variants)->and(Storage::get($photo->path))->toBe($source);
    $this->delete(route('photos.destroy', $photo))->assertRedirect();
    Storage::assertMissing($photo->storedImagePaths());
})->with([
    'overlap' => '49492a0008000000010012010300010000000000000008000000',
    'outside TIFF' => '49492a00080000000100120103000100000000000000feffffff',
    'unaligned' => '49492a0008000000010012010300010000000000000019000000',
    'too short for a directory' => '49492a000800000001001201030001000000000000001a000000',
    'big endian' => '4d4d002a00000008000101120003000000010000000000000008',
]);

it('rejects other malformed legacy orientations even with recovery enabled', function (string $directory, ?string $second = null) {
    $source = legacyAlbumJpeg($directory, $second);
    Storage::put($this->photo->path, $source);
    $this->artisan($this->command, ['--recover-legacy-orientation' => true, '--write' => true])->assertFailed();
    expect($this->photo->fresh()->image_variants)->toBeNull()->and(Storage::allFiles())->toBe([$this->photo->path])
        ->and(Storage::get($this->photo->path))->toBe($source);
})->with([
    'nonzero orientation' => ['49492a0008000000010012010300010000000600000008000000'],
    'missing orientation' => ['49492a0008000000000008000000'],
    'incorrect tag type' => ['49492a0008000000010012010400010000000000000008000000'],
    'array of values' => ['49492a0008000000010012010300020000000000000008000000'],
    'truncated directory' => ['49492a000800000001001201030001000000000000000800'],
    'invalid header' => ['49492b0008000000010012010300010000000000000008000000'],
    'invalid offset' => ['49492a0004000000010012010300010000000000000008000000'],
    'duplicate tag' => ['49492a0008000000020012010300010000000000000012010300010000000000000008000000'],
    'conflicting tags' => ['49492a0008000000020012010300010000000000000012010300010000000600000008000000'],
    'competing blocks' => ['49492a0008000000010012010300010000000000000008000000', '49492a0008000000010012010300010000000000000000000000'],
    'invalid ancillary offset' => ['49492a000800000002001201030001000000000000000f01020012000000ffff000008000000'],
]);

it('keeps strict upload and post preview validation for the exact recoverable album structure', function () {
    $source = legacyAlbumJpeg('49492a0008000000010012010300010000000000000008000000');
    $upload = UploadedFile::fake()->createWithContent('legacy.jpg', $source);
    expect(fn () => ImageMaster::fromUpload($upload, ImagePolicy::Post))->toThrow(InvalidArgumentException::class, 'The JPEG orientation is invalid.');
    expect(fn () => ImageMaster::fromUpload($upload, ImagePolicy::Album))->toThrow(InvalidArgumentException::class, 'The JPEG orientation is invalid.');
    expect(PostPhotoDetails::generate($upload->getRealPath(), strlen($source)))->toMatchArray(['failed' => true, 'reason' => 'invalid dimensions or orientation']);
});

it('does not count ordinary JPEGs as recoveries or change the five-photo ceiling', function () {
    $source = legacyAlbumJpeg('49492a0008000000010012010300010000000600000000000000');
    Storage::put($this->photo->path, $source);
    $flag = ['--recover-legacy-orientation' => true];
    $this->artisan($this->command, $flag + ['--limit' => 6])->assertExitCode(2);
    $this->artisan($this->command, $flag + ['--write' => true])->expectsOutputToContain('Legacy JPEG orientation recoveries: 0.')->assertSuccessful();
    $viewer = Storage::get($this->photo->fresh()->variantPath('viewer'));
    expect(array_slice(getimagesizefromstring($viewer), 0, 2))->toBe([1200, 1600]);
});

it('defaults to a dry run and rejects ambiguous or oversized batches', function () {
    $this->artisan($this->command)->expectsOutputToContain('Eligible 2 variants')->assertSuccessful();
    expect($this->photo->fresh()->image_variants)->toBeNull()
        ->and(Storage::allFiles())->toBe([$this->photo->path]);
    foreach ([['--write' => true, '--dry-run' => true], ['--limit' => 6], ['--after' => -1], ['--limit' => 0]] as $options) {
        $this->artisan($this->command, $options)->assertExitCode(2);
    }
});

it('stores two verified variants without changing original bytes, ownership, caption or timestamps', function () {
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    $photo = $this->photo->fresh();
    expect($photo->only(['id', 'user_id', 'photo_album_id', 'caption', 'path', 'updated_at']))->toEqual($this->photo->only(['id', 'user_id', 'photo_album_id', 'caption', 'path', 'updated_at']))
        ->and(Storage::get($photo->path))->toBe($this->original);
    foreach (['cover' => [480, 480], 'viewer' => [1600, 914]] as $kind => $size) {
        $bytes = Storage::get($photo->variantPath($kind));
        expect(array_slice(getimagesizefromstring($bytes), 0, 3))->toBe([...$size, IMAGETYPE_WEBP]);
    }
    $this->artisan($this->command, ['--write' => true])->expectsOutputToContain('0 variants, 2 reused')->assertSuccessful();
    expect($photo->fresh()->image_variants)->toBe($photo->image_variants)
        ->and(Storage::allFiles())->toHaveCount(3);
});

it('restricts all variants to authorized viewers and falls back only to the same original', function () {
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    $photo = $this->photo->fresh();
    $this->actingAs(User::factory()->create());
    foreach (['', '?variant=cover', '?variant=viewer'] as $query) {
        $this->get($this->url.$query)->assertNotFound();
    }
    $this->actingAs($this->owner);
    $this->getJson(route('profiles.albums.photos', [$this->owner->username, $this->album]))
        ->assertJsonPath('items.0.url', $this->url.'?variant=viewer')
        ->assertJsonPath('items.0.original', $this->url)
        ->assertJsonMissingPath('items.0.image_variants')
        ->assertDontSee($photo->variantPath('viewer'));
    $this->get($this->url)->assertStreamedContent($this->original);
    $this->get($this->url.'?variant=cover')->assertOk()->assertHeader('Content-Type', 'image/webp')
        ->assertHeader('Cache-Control', 'no-store, private')->assertStreamedContent(Storage::get($photo->variantPath('cover')));
    $this->get($this->url.'?variant=viewer')->assertOk()->assertStreamedContent(Storage::get($photo->variantPath('viewer')));
    Storage::delete($photo->variantPath('viewer'));
    $this->get($this->url.'?variant=viewer')->assertOk()->assertHeader('Content-Type', 'image/png')->assertStreamedContent($this->original);
    $this->artisan($this->command, ['--write' => true])->expectsOutputToContain('1 variants, 1 reused')->assertSuccessful();
    expect($photo->fresh()->variantPath('cover'))->toBe($photo->variantPath('cover'))
        ->and($photo->fresh()->variantPath('viewer'))->not->toBe($photo->variantPath('viewer'));
});

it('does not follow a foreign variant path or expose its storage key', function () {
    $this->photo->forceFill(['image_variants' => ['cover' => 'profiles/albums/99/private.webp']])->save();
    Storage::put('profiles/albums/99/private.webp', 'unrelated bytes');
    $this->actingAs($this->owner)->get($this->url.'?variant=cover')->assertStreamedContent($this->original);
    $this->artisan($this->command, ['--write' => true])->assertFailed();
    $this->delete(route('photos.destroy', $this->photo))->assertRedirect();
    Storage::assertExists('profiles/albums/99/private.webp');
});

it('skips GIF animation and small images, and never enlarges a narrow cover', function () {
    $gif = base64_decode('R0lGODlhAQABAIAAAAAAAP///yH5BAAAAAAALAAAAAABAAEAAAICRAEAIfkEAAAAAAAsAAAAAAEAAQAAAgJMAQA7');
    Storage::put($this->photo->path, $gif);
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    expect($this->photo->fresh()->image_variants)->toBeNull()->and(Storage::get($this->photo->path))->toBe($gif);
    Storage::put($this->photo->path, syntheticAlbumImage(300, 240));
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    expect($this->photo->fresh()->image_variants)->toBeNull();
    Storage::put($this->photo->path, syntheticAlbumImage(1400, 300));
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    $photo = $this->photo->fresh();
    expect($photo->variantPath('viewer'))->toBeNull()
        ->and(array_slice(getimagesizefromstring(Storage::get($photo->variantPath('cover'))), 0, 2))->toBe([300, 300]);
});

it('refuses oversized or corrupt originals before writing any variants', function () {
    Storage::put($this->photo->path, str_repeat('x', 5 * 1024 * 1024 + 1));
    $this->artisan($this->command, ['--write' => true])->assertFailed();
    $oversized = substr_replace($this->original, pack('NN', 4001, 3250), 16, 8);
    Storage::put($this->photo->path, $oversized);
    $this->artisan($this->command, ['--write' => true])->assertFailed();
    expect($this->photo->fresh()->image_variants)->toBeNull()->and(Storage::allFiles())->toHaveCount(1);
});

it('retains transparency in the viewer and rejects incomplete sources', function () {
    Storage::put($this->photo->path, syntheticAlbumImage(alpha: true));
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    $viewer = imagecreatefromstring(Storage::get($this->photo->fresh()->variantPath('viewer')));
    expect(imagecolorat($viewer, 20, 20) >> 24)->toBe(127);
    $this->photo->forceFill(['image_variants' => null])->save();
    Storage::put($this->photo->path, substr($this->original, 0, -20));
    $this->artisan($this->command, ['--write' => true])->assertFailed();
    expect($this->photo->fresh()->image_variants)->toBeNull();
});

it('stops at a failed photo, resumes by ID, and skips prior successes on a repeated batch', function () {
    $other = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create(['path' => "profiles/albums/{$this->owner->id}/missing.png"]);
    $this->artisan($this->command, ['--write' => true])->expectsOutputToContain("Resume with --after={$this->photo->id}")->assertFailed();
    $first = $this->photo->fresh()->image_variants;
    expect($first)->toHaveCount(2)->and($other->fresh()->image_variants)->toBeNull();
    Storage::put($other->path, $this->original);
    $this->artisan($this->command, ['--write' => true, '--after' => $this->photo->id])->assertSuccessful();
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    expect($this->photo->fresh()->image_variants)->toBe($first)->and(Storage::allFiles())->toHaveCount(6);
});

it('recovers a reserved candidate from an interrupted batch without serving it', function () {
    $path = "profiles/albums/{$this->owner->id}/variant-{$this->photo->id}-cover-".str_repeat('a', 32).'.webp';
    $this->photo->forceFill(['image_variants' => ['pending' => ['cover' => $path]]])->save();
    Storage::put($path, 'incomplete');
    $this->actingAs($this->owner)->get($this->url.'?variant=cover')->assertStreamedContent($this->original);
    $this->artisan($this->command)->assertSuccessful();
    Storage::assertExists($path);
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    Storage::assertMissing($path);
    expect($this->photo->fresh()->image_variants)->toHaveCount(2)->and(Storage::allFiles())->toHaveCount(3);
});

it('refuses another writer while the shared lock is held', function () {
    $lock = Cache::store('database')->lock('akonni:album-optimization', 900);
    expect($lock->get())->toBeTrue();
    try {
        $this->artisan($this->command, ['--write' => true])->assertFailed();
        expect($this->photo->fresh()->image_variants)->toBeNull();
    } finally {
        $lock->release();
    }
});

it('reclaims variants after deletion and retains referenced objects', function (string $via) {
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    $photo = $this->photo->fresh();
    $shared = $photo->variantPath('cover');
    SocialPost::factory()->create(['image_path' => $shared]);
    $this->actingAs($this->owner);
    if ($via === 'photo') {
        $this->delete(route('photos.destroy', $photo))->assertRedirect();
    } elseif ($via === 'album') {
        $this->delete(route('albums.destroy', $this->album))->assertRedirect();
    } elseif ($via === 'moderation') {
        $report = ContentReport::factory()->create(['target_type' => 'photo', 'target_id' => $photo->id]);
        $moderator = User::factory()->create();
        $moderator->forceFill(['is_moderator' => true])->save();
        $this->actingAs($moderator)->patch(route('moderation.reports.update', $report), ['status' => 'resolved'])->assertRedirect();
    } else {
        $this->owner->delete();
    }
    $this->assertModelMissing($photo);
    Storage::assertMissing($photo->path);
    Storage::assertMissing($photo->variantPath('viewer'));
    Storage::assertExists($shared);
})->with(['photo', 'album', 'moderation', 'account']);

it('uses one source read and one verified write per variant with the offline S3 driver', function () {
    $objects = [$this->photo->path => $this->original];
    $requests = [];
    $handler = new MockHandler;
    $run = function ($command) use (&$objects, &$requests) {
        $op = $command->getName();
        $requests[] = $op;
        $key = $command['Key'];
        if ($op === 'PutObject') {
            expect($command['ACL'])->toBe('private')->and($command['ContentType'])->toBe('image/webp');
            $objects[$key] = (string) $command['Body'];

            return new Result([]);
        }
        expect($op)->toBe('GetObject');
        $bytes = $objects[$key];

        return new Result([
            'Body' => Utils::streamFor($bytes),
            'ContentType' => $key === $this->photo->path ? 'image/png' : 'image/webp',
            'ContentLength' => strlen($bytes),
        ]);
    };
    for ($i = 0; $i < 12; $i++) {
        $handler->append($run);
    }
    Storage::set('s3', Storage::build([
        'driver' => 's3', 'bucket' => 'album-fixture', 'region' => 'us-east-1', 'handler' => $handler,
        'credentials' => false, 'retries' => 0, 'visibility' => 'private',
    ]));
    config(['filesystems.default' => 's3']);
    $this->artisan($this->command)->assertSuccessful();
    expect($requests)->toBe(['GetObject'])->and($objects)->toHaveCount(1);
    $requests = [];
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    expect($requests)->toBe(['GetObject', 'PutObject', 'GetObject', 'PutObject', 'GetObject'])
        ->and($objects)->toHaveCount(3)->and($objects[$this->photo->path])->toBe($this->original);
    $requests = [];
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    expect($requests)->toBe(['GetObject', 'GetObject'])->and($objects)->toHaveCount(3);
    $requests = [];
    $this->actingAs($this->owner)->get($this->url.'?variant=viewer')->assertOk()
        ->assertStreamedContent($objects[$this->photo->fresh()->variantPath('viewer')]);
    expect($requests)->toBe(['GetObject']);
});

it('retains the original and clears failed candidates when the second write fails', function () {
    $disk = Storage::disk();
    $mock = Mockery::mock($disk);
    $mock->shouldReceive('put')->twice()->andReturnUsing(function (string $path, string $bytes) use ($disk) {
        return str_contains($path, '-cover-') && $disk->put($path, $bytes);
    });
    Storage::set('local', $mock);
    $this->artisan($this->command, ['--write' => true])->assertFailed();
    expect($this->photo->fresh()->image_variants)->toBeNull()->and($disk->allFiles())->toBe([$this->photo->path]);
});

it('leaves committed variants in place after an ambiguous commit acknowledgement', function () {
    $commits = 0;
    Event::listen(TransactionCommitted::class, function () use (&$commits) {
        if (++$commits === 2) {
            throw new RuntimeException('Lost acknowledgement');
        }
    });
    $this->artisan($this->command, ['--write' => true])->assertFailed();
    $photo = $this->photo->fresh();
    expect($photo->image_variants)->toHaveCount(2);
    Storage::assertExists($photo->storedImagePaths());
    $this->artisan($this->command, ['--write' => true])->assertSuccessful();
    expect($photo->fresh()->image_variants)->toBe($photo->image_variants);
});
