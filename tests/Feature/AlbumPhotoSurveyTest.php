<?php

use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\User;
use Aws\MockHandler;
use Aws\Result;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Console\Exception\InvalidOptionException;

beforeEach(function () {
    Storage::fake('local');
    $this->owner = User::factory()->create();
    $this->album = PhotoAlbum::factory()->for($this->owner)->create(['visibility' => 'private']);
    $this->command = 'akonni:survey-album-photos';
    $image = imagecreatetruecolor(1800, 900);
    ob_start();
    imagepng($image, null, 1);
    $this->source = ob_get_clean();
    $this->photo = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create(['path' => 'profiles/albums/1/private-identifier.png']);
    Storage::put($this->photo->path, $this->source);
});

it('reports individual failures, continues and never publishes files or metadata', function () {
    $expected = ['edge_limit', 'pixel_limit', 'invalid_header', 'missing_original'];
    $images = [
        substr_replace($this->source, pack('NN', 8193, 900), 16, 8),
        substr_replace($this->source, pack('NN', 4001, 3250), 16, 8),
        'invalid bytes',
        null,
    ];
    $photos = [];
    foreach ($images as $i => $bytes) {
        $photo = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create(['path' => "profiles/albums/1/private-identifier-{$i}.png"]);
        if ($bytes !== null) {
            Storage::put($photo->path, $bytes);
        }
        $photos[] = $photo;
    }
    $files = Storage::allFiles();
    $before = ProfilePhoto::query()->get()->toArray();
    expect(Artisan::call($this->command))->toBe(1);
    $output = Artisan::output();
    foreach ($photos as $i => $photo) {
        expect($output)->toContain("Photo {$photo->id}: failed={$expected[$i]}");
    }
    expect($output)->toContain('Surveyed 5 photos. Failed 4.', 'Eligible 2 variants', 'width=4001 height=3250 megapixels=13.0032', 'cover_bytes=', 'viewer_bytes=')
        ->not->toContain('private-identifier', $this->owner->email);
    expect(Storage::allFiles())->toBe($files)->and(Storage::get($this->photo->path))->toBe($this->source)
        ->and(ProfilePhoto::query()->get()->toArray())->toBe($before)
        ->and(ProfilePhoto::query()->whereNotNull('image_variants')->count())->toBe(0);
});

it('limits batches to five and uses an exclusive survey cursor', function () {
    $photos = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->count(5)->create();
    $this->artisan($this->command)->expectsOutputToContain("Next survey: --after={$photos[3]->id}")
        ->doesntExpectOutputToContain("Photo {$photos[4]->id}:")->assertFailed();
    $this->artisan($this->command, ['--after' => $photos[3]->id])->expectsOutputToContain("Photo {$photos[4]->id}: failed=missing_original")
        ->expectsOutputToContain('End of photos.')->assertFailed();
    foreach ([['--after' => -1], ['--limit' => 6], ['--limit' => 0]] as $options) {
        $this->artisan($this->command, $options)->assertExitCode(2);
    }
    expect(fn () => Artisan::call($this->command, ['--write' => true]))->toThrow(InvalidOptionException::class);
    expect(Storage::allFiles())->toBe([$this->photo->path]);
});

it('uses the same opt-in legacy recovery rules as the optimizer', function () {
    $image = imagecreatetruecolor(1800, 900);
    for ($y = 0; $y < 900; $y++) {
        imageline($image, 0, $y, 1799, $y, $y * 1723);
    }
    ob_start();
    imagejpeg($image, null, 95);
    $jpeg = ob_get_clean();
    $payload = "Exif\0\0".hex2bin('49492a0008000000010012010300010000000000000008000000');
    $bytes = substr($jpeg, 0, 2)."\xff\xe1".pack('n', strlen($payload) + 2).$payload.substr($jpeg, 2);
    Storage::put($this->photo->path, $bytes);
    $this->artisan($this->command)->expectsOutputToContain('failed=invalid_jpeg_orientation')->assertFailed();
    $this->artisan($this->command, ['--recover-legacy-orientation' => true])->expectsOutputToContain('Recovered 1. Eligible 2 variants')->assertSuccessful();
    expect(Storage::get($this->photo->path))->toBe($bytes)->and($this->photo->fresh()->image_variants)->toBeNull();
});

it('reports a per-photo memory rejection before decoding and continues to the next record', function () {
    $source = substr_replace($this->source, pack('NN', 4000, 3250), 16, 8);
    Storage::put($this->photo->path, $source);
    $next = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create();
    Storage::put($next->path, 'bad image');
    $limit = ini_get('memory_limit');
    try {
        ini_set('memory_limit', '128M');
        $this->artisan($this->command)->expectsOutputToContain("Photo {$this->photo->id}: failed=insufficient_memory")
            ->expectsOutputToContain("Photo {$next->id}: failed=invalid_header")->assertFailed();
    } finally {
        ini_set('memory_limit', $limit);
    }
});

it('does not continue the real optimizer after the first failed photo', function () {
    Storage::put($this->photo->path, 'invalid');
    $next = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create(['path' => 'profiles/albums/1/next.png']);
    Storage::put($next->path, $this->source);
    $this->artisan('akonni:optimize-album-photos', ['--write' => true])
        ->expectsOutputToContain("Photo {$this->photo->id} could not be verified. Resume with --after=0.")->assertFailed();
    expect($next->fresh()->image_variants)->toBeNull()->and(Storage::allFiles())->toHaveCount(2);
});

it('reads an eligible source once with no metadata requests or writes on S3', function () {
    $requests = [];
    $bytes = $this->source;
    $handler = new MockHandler([function ($command) use (&$requests, $bytes) {
        $requests[] = $command->getName();

        return new Result(['Body' => Utils::streamFor($bytes), 'ContentType' => 'image/png', 'ContentLength' => strlen($bytes)]);
    }]);
    Storage::set('s3', Storage::build(['driver' => 's3', 'bucket' => 'synthetic-only', 'region' => 'us-east-1', 'handler' => $handler, 'credentials' => false, 'retries' => 0]));
    config(['filesystems.default' => 's3']);
    $this->artisan($this->command)->expectsOutputToContain('Eligible 2 variants')->assertSuccessful();
    expect($requests)->toBe(['GetObject'])->and($this->photo->fresh()->image_variants)->toBeNull();
});

it('stops systemic storage failures with a safe retry cursor and no private details', function () {
    $next = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create();
    $disk = Mockery::mock(Storage::disk());
    $disk->shouldReceive('readStream')->once()->andThrow(new RuntimeException('private-provider-error'));
    Storage::set('local', $disk);
    expect(Artisan::call($this->command))->toBe(1);
    expect(Artisan::output())->toContain('failed=storage_unavailable', 'Retry from --after=0')
        ->not->toContain('private-provider-error', "Photo {$next->id}:", 'Next survey:');
});

it('bounds large reads and detects invalid source structures without leaking object keys', function () {
    Storage::put($this->photo->path, str_repeat('x', 5 * 1024 * 1024 + 1));
    $this->artisan($this->command)->expectsOutputToContain('failed=source_size_limit')->assertFailed();
    Storage::put($this->photo->path, substr($this->source, 0, -20));
    $this->artisan($this->command)->expectsOutputToContain('failed=invalid_image_structure')->assertFailed();
});

it('reuses existing variants without rereading the original', function () {
    $this->artisan('akonni:optimize-album-photos', ['--write' => true])->assertSuccessful();
    $photo = $this->photo->fresh();
    $local = Storage::disk();
    $disk = Mockery::mock($local);
    $disk->shouldReceive('readStream')->with($photo->path)->never();
    foreach (['cover', 'viewer'] as $kind) {
        $disk->shouldReceive('readStream')->once()->with($photo->variantPath($kind))->andReturnUsing($local->readStream(...));
    }
    Storage::set('local', $disk);
    $this->artisan($this->command)->expectsOutputToContain('source=not_read')->expectsOutputToContain('reused=2')->assertSuccessful();
    expect($photo->fresh()->image_variants)->toBe($photo->image_variants);
});
