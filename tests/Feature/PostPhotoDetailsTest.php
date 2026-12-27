<?php

use App\Models\Friendship;
use App\Models\SocialPost;
use App\Models\User;
use App\Models\UserBlock;
use App\Services\PostPhotoDetails;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake();
});

function postPhotoFixture(int $width, int $height, int $quality = 100, int $orientation = 1): string
{
    $image = imagescale(imagecreatefromwebp(public_path('images/themes/skull-rebel.webp')), $width, $height);
    if ($width === 1600 && $height === 1000) {
        imagefilledrectangle($image, 0, 0, 100, 100, 0xFF0000);
        imagefilledrectangle($image, 1500, 0, 1599, 100, 0x00FF00);
        imagefilledrectangle($image, 0, 900, 100, 999, 0x0000FF);
        imagefilledrectangle($image, 1500, 900, 1599, 999, 0xFFFF00);
    }
    ob_start();
    imagejpeg($image, null, $quality);
    $jpeg = ob_get_clean();
    if ($orientation === 1) {
        return $jpeg;
    }

    $exif = "Exif\0\0II\x2a\0\x08\0\0\0\x01\0\x12\x01\x03\0\x01\0\0\0".chr($orientation)."\0\0\0\0\0\0\0";

    return postPhotoWithApp1($jpeg, $exif);
}

function postPhotoWithApp1(string $jpeg, string $payload): string
{
    return substr($jpeg, 0, 2)."\xff\xe1".pack('n', strlen($payload) + 2).$payload.substr($jpeg, 2);
}

it('keeps the original and renders a single unsigned zero orientation upright in either byte order', function (string $exif) {
    $normal = postPhotoFixture(1080, 1440);
    $jpeg = postPhotoWithApp1($normal, hex2bin($exif));
    $this->actingAs(User::factory()->create())->post(route('posts.store'), [
        'visibility' => 'private',
        'images' => [
            UploadedFile::fake()->createWithContent('zero.jpg', $jpeg),
            UploadedFile::fake()->createWithContent('normal.jpg', $normal),
        ],
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    $details = $post->photo_details;
    expect(hash('sha256', Storage::get($post->image_path)))->toBe(hash('sha256', $jpeg));
    expect([$details[0]['width'], $details[0]['height']])->toBe([1080, 1440]);
    $preview = Storage::get($details[0]['thumbnail']);
    expect(array_slice(getimagesizefromstring($preview), 0, 3))->toBe([720, 960, IMAGETYPE_WEBP]);
    expect($preview)->toBe(Storage::get($details[1]['thumbnail']));
})->with([
    'little endian' => '45786966000049492a0008000000010012010300010000000000000000000000',
    'big endian' => '4578696600004d4d002a00000008000101120003000000010000000000000000',
]);

it('accepts ordinary JPEG metadata with no orientation and finds EXIF after XMP', function () {
    $jpeg = postPhotoFixture(1080, 1440);
    $withoutOrientation = postPhotoWithApp1($jpeg, hex2bin('45786966000049492a0008000000010013010300010000000100000000000000'));
    $withXmp = postPhotoWithApp1(postPhotoFixture(1080, 1440, 100, 8), "http://ns.adobe.com/xap/1.0/\0<xmp/>");
    $this->actingAs(User::factory()->create())->post(route('posts.store'), [
        'visibility' => 'private',
        'images' => [
            UploadedFile::fake()->createWithContent('missing.jpg', $withoutOrientation),
            UploadedFile::fake()->createWithContent('xmp.jpg', $withXmp),
        ],
    ])->assertSessionHasNoErrors();

    $details = SocialPost::query()->sole()->photo_details;
    expect([$details[0]['width'], $details[0]['height']])->toBe([1080, 1440]);
    expect([$details[1]['width'], $details[1]['height']])->toBe([1440, 1080]);
    Storage::assertExists(array_column($details, 'thumbnail'));
    expect(array_column($details, 'thumbnail'))->toHaveCount(2);
});

it('rejects malformed or ambiguous JPEG orientation without producing a preview', function (string $directory) {
    $jpeg = postPhotoWithApp1(UploadedFile::fake()->image('photo.jpg', 1200, 900)->get(), "Exif\0\0".hex2bin($directory));
    $file = UploadedFile::fake()->createWithContent('invalid.jpg', $jpeg);
    $result = PostPhotoDetails::generate($file->getRealPath(), $file->getSize());

    expect($result)->toMatchArray(['failed' => true, 'reason' => 'invalid dimensions or orientation'])
        ->not->toHaveKey('bytes');
})->with([
    'unreadable block' => '424144',
    'invalid byte order' => '494d2a0008000000010012010300010000000000000000000000',
    'invalid TIFF signature' => '49492b0008000000010012010300010000000000000000000000',
    'IFD offset out of bounds' => '49492a00ffffffff010012010300010000000000000000000000',
    'IFD offset points into the header' => '49492a0004000000010012010300010000000000000000000000',
    'truncated directory' => '49492a00080000000100120103000100000000000000',
    'next directory points back into IFD0' => '49492a0008000000010012010300010000000000000008000000',
    'next directory offset out of bounds' => '49492a00080000000100120103000100000000000000fffffffe',
    'excessive entry count' => '49492a0008000000ffff12010300010000000000000000000000',
    'ASCII zero' => '49492a0008000000010012010200020000003000000000000000',
    'malformed string' => '49492a0008000000010012010200040000006261640000000000',
    'unsigned LONG zero' => '49492a0008000000010012010400010000000000000000000000',
    'signed SHORT zero' => '49492a0008000000010012010800010000000000000000000000',
    'float zero' => '49492a0008000000010012010b00010000000000000000000000',
    'empty tag' => '49492a0008000000010012010300000000000000000000000000',
    'array of values' => '49492a0008000000010012010300020000000000080000000000',
    'duplicate zero' => '49492a0008000000020012010300010000000000000012010300010000000000000000000000',
    'conflicting tags' => '49492a0008000000020012010300010000000000000012010300010000000800000000000000',
    'out of range' => '49492a0008000000010012010300010000000900000000000000',
]);

it('rejects competing EXIF blocks even when the first contains a valid zero', function () {
    $jpeg = postPhotoWithApp1(postPhotoFixture(1080, 1440, 100, 8), hex2bin('45786966000049492a0008000000010012010300010000000000000000000000'));
    $file = UploadedFile::fake()->createWithContent('conflicting.jpg', $jpeg);
    expect(PostPhotoDetails::generate($file->getRealPath(), $file->getSize()))
        ->toMatchArray(['failed' => true, 'reason' => 'invalid dimensions or orientation']);
});

it('backfills a mixed zero and eight gallery once and preserves existing previews and original hashes', function () {
    $paths = ['discussion/images/zero.jpg', 'discussion/images/eight.jpg', 'discussion/images/existing.jpg'];
    $originals = [postPhotoFixture(1080, 1440, 100, 0), postPhotoFixture(1080, 1440, 100, 8), postPhotoFixture(1080, 1440)];
    foreach ($paths as $index => $path) {
        Storage::put($path, $originals[$index]);
    }
    $existing = $paths[2].'.preview.webp';
    $image = imagecreatetruecolor(720, 960);
    ob_start();
    imagewebp($image);
    $existingBytes = ob_get_clean();
    Storage::put($existing, $existingBytes);
    $post = SocialPost::factory()->create([
        'image_path' => $paths[0], 'extra_image_paths' => array_slice($paths, 1),
        'photo_details' => [null, null, ['thumbnail' => $existing]],
    ]);
    $options = ['--post' => $post->id];
    $this->artisan('akonni:optimize-post-images', $options + ['--dry-run' => true])
        ->expectsOutputToContain('Eligible 2, ineligible 0, generated 0, failures 0')->assertSuccessful();
    expect(Storage::allFiles())->toHaveCount(4);
    $this->artisan('akonni:optimize-post-images', $options)
        ->expectsOutputToContain('Eligible 2, ineligible 0, generated 2, failures 0')->assertSuccessful();
    $details = $post->fresh()->photo_details;
    expect([$details[0]['width'], $details[0]['height']])->toBe([1080, 1440]);
    expect([$details[1]['width'], $details[1]['height']])->toBe([1440, 1080]);
    expect($details[2]['thumbnail'])->toBe($existing);
    Storage::assertExists(array_column($details, 'thumbnail'));
    $this->artisan('akonni:optimize-post-images', $options)
        ->expectsOutputToContain('valid previews 3, missing previews 0')
        ->expectsOutputToContain('generated 0, failures 0')->assertSuccessful();
    expect($post->fresh()->photo_details)->toBe($details);
    expect(Storage::allFiles())->toHaveCount(6);
    expect(Storage::get($existing))->toBe($existingBytes);
    foreach ($paths as $index => $path) {
        expect(hash('sha256', Storage::get($path)))->toBe(hash('sha256', $originals[$index]));
    }
});

it('applies the legacy source size limit before reading orientation', function () {
    $path = 'discussion/images/large.jpg';
    Storage::put($path, str_pad(postPhotoFixture(1080, 1440, 100, 0), 6 * 1024 * 1024 + 1, "\0"));
    $post = SocialPost::factory()->create(['image_path' => $path]);
    $this->artisan('akonni:optimize-post-images', ['--post' => $post->id])
        ->expectsOutputToContain('legacy source exceeds 6 MiB')
        ->expectsOutputToContain('ineligible 1, generated 0, failures 0')->assertSuccessful();
    expect($post->fresh()->photo_details)->toBeNull();
    expect(Storage::allFiles())->toBe([$path]);
});

it('keeps decoding, pixel, memory and savings safeguards for verified zero', function () {
    $zero = hex2bin('45786966000049492a0008000000010012010300010000000000000000000000');
    $large = postPhotoWithApp1(UploadedFile::fake()->image('large.jpg', 4001, 3000)->get(), $zero);
    $atLimit = postPhotoWithApp1(UploadedFile::fake()->image('limit.jpg', 4000, 3000)->get(), $zero);
    $file = UploadedFile::fake()->createWithContent('large.jpg', $large);
    expect(PostPhotoDetails::generate($file->getRealPath(), $file->getSize())['reason'])->toBe('pixel limit');
    $file = UploadedFile::fake()->createWithContent('limit.jpg', $atLimit);
    $limit = ini_get('memory_limit');
    try {
        ini_set('memory_limit', (string) (memory_get_usage(true) + 64 * 1024 * 1024));
        expect(PostPhotoDetails::generate($file->getRealPath(), $file->getSize())['reason'])->toBe('insufficient memory');
    } finally {
        ini_set('memory_limit', $limit);
    }
    $file = UploadedFile::fake()->createWithContent('marginal.jpg', postPhotoFixture(960, 640, 85, 0));
    expect(PostPhotoDetails::generate($file->getRealPath(), $file->getSize())['reason'])->toBe('insufficient savings');
    $file = UploadedFile::fake()->createWithContent('truncated.jpg', substr(postPhotoFixture(1080, 1440, 100, 0), 0, -2));
    expect(PostPhotoDetails::generate($file->getRealPath(), $file->getSize())['reason'])->toBe('decode or encode failed');
});

it('compresses large JPEGs without upscaling and preserves exact originals', function (int $width, int $height) {
    $author = User::factory()->create();
    $jpeg = postPhotoFixture($width, $height);

    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'private',
        'image' => UploadedFile::fake()->createWithContent('photo.jpg', $jpeg),
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    $preview = Storage::get($post->photo_details[0]['thumbnail']);
    expect(Storage::get($post->image_path))->toBe($jpeg);
    expect(array_slice(getimagesizefromstring($preview), 0, 3))->toBe([$width, $height, IMAGETYPE_WEBP]);
    expect(strlen($preview))->toBeLessThanOrEqual(strlen($jpeg) * 0.8);
})->with([[960, 640], [800, 533], [640, 960]]);

it('skips efficient files, unsupported orientations and unsafe dimensions', function () {
    $author = User::factory()->create();
    $webp = imagecreatefromwebp(public_path('images/themes/skull-rebel.webp'));
    ob_start();
    imagewebp(imagescale($webp, 960, 640), null, 86);
    $optimized = ob_get_clean();
    $files = [
        UploadedFile::fake()->createWithContent('efficient.jpg', postPhotoFixture(640, 427, 65)),
        UploadedFile::fake()->createWithContent('optimized.webp', $optimized),
        UploadedFile::fake()->createWithContent('unknown.jpg', postPhotoFixture(800, 533, 98, 9)),
        UploadedFile::fake()->image('oversize.jpg', 4001, 3000),
    ];

    $this->actingAs($author)->post(route('posts.store'), ['visibility' => 'private', 'images' => $files])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    expect(array_column($post->galleryPhotos(), 'thumbnailUrl'))->toBe([null, null, null, null]);
    Storage::assertExists($post->imagePaths());
    expect(Storage::allFiles())->toHaveCount(4);
});

it('discards previews with marginal savings or a larger encoded size', function () {
    $author = User::factory()->create();
    $marginal = postPhotoFixture(960, 640, 85);
    $efficient = postPhotoFixture(1200, 800, 35);

    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'private',
        'images' => [
            UploadedFile::fake()->createWithContent('marginal.jpg', $marginal),
            UploadedFile::fake()->createWithContent('efficient.jpg', $efficient),
        ],
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    expect($post->galleryPhotos()[0]['thumbnailUrl'])->toBeNull();
    expect($post->galleryPhotos()[1]['thumbnailUrl'])->toBeNull();
    expect(Storage::allFiles())->toHaveCount(2);
    expect(Storage::get($post->imagePaths()[1]))->toBe($efficient);
});

it('preserves the full rectangle, corners and dimensions for JPEG orientation', function (int $orientation, string $corners, array $dimensions) {
    $author = User::factory()->create();
    $jpeg = postPhotoFixture(1600, 1000, 98, $orientation);
    $source = imagecreatefromstring($jpeg);

    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'private',
        'image' => UploadedFile::fake()->createWithContent('oriented.jpg', $jpeg),
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    $details = $post->photo_details[0];
    $preview = imagecreatefromstring(Storage::get($details['thumbnail']));
    expect([$details['width'], $details['height']])->toBe($dimensions);
    expect([imagesx($preview), imagesy($preview)])->toBe($dimensions === [1600, 1000] ? [960, 600] : [600, 960]);
    expect(Storage::get($post->image_path))->toBe($jpeg);

    $samples = static fn (GdImage $image): array => [
        imagecolorat($image, 10, 10),
        imagecolorat($image, imagesx($image) - 11, 10),
        imagecolorat($image, 10, imagesy($image) - 11),
        imagecolorat($image, imagesx($image) - 11, imagesy($image) - 11),
    ];
    $original = $samples($source);
    foreach ($samples($preview) as $index => $color) {
        $expected = $original[(int) $corners[$index]];
        foreach ([0, 8, 16] as $shift) {
            expect(abs((($color >> $shift) & 255) - (($expected >> $shift) & 255)))->toBeLessThan(35);
        }
    }
})->with([
    'normal' => [1, '0123', [1600, 1000]],
    'horizontal mirror' => [2, '1032', [1600, 1000]],
    '180 degrees' => [3, '3210', [1600, 1000]],
    'vertical mirror' => [4, '2301', [1600, 1000]],
    'transpose' => [5, '0213', [1000, 1600]],
    'clockwise' => [6, '2031', [1000, 1600]],
    'transverse' => [7, '3120', [1000, 1600]],
    'counterclockwise' => [8, '1302', [1000, 1600]],
]);

it('retains fully and partially transparent pixels in PNG previews', function (int $width, int $height) {
    $author = User::factory()->create();
    $image = imagescale(imagecreatefromwebp(public_path('images/themes/skull-rebel.webp')), $width, $height);
    imagealphablending($image, false);
    imagesavealpha($image, true);
    imagefilledrectangle($image, 0, 0, 100, 100, 0x7F000000);
    imagefilledrectangle($image, 0, 101, 100, 250, 0x400000FF);
    ob_start();
    imagepng($image);
    $png = ob_get_clean();

    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'private',
        'image' => UploadedFile::fake()->createWithContent('transparent.png', $png),
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    $preview = imagecreatefromstring(Storage::get($post->photo_details[0]['thumbnail']));
    expect(imagecolorat($preview, 20, 20) >> 24)->toBe(127);
    expect(imagecolorat($preview, 20, 120) >> 24)->toBe(64);
    expect(Storage::get($post->image_path))->toBe($png);
})->with([[780, 520], [1200, 800]]);

it('keeps the original when the PHP memory budget is insufficient', function () {
    $author = User::factory()->create();
    $file = UploadedFile::fake()->image('limit.jpg', 4000, 3000);
    $limit = ini_get('memory_limit');
    try {
        ini_set('memory_limit', (string) (memory_get_usage(true) + 64 * 1024 * 1024));
        $this->actingAs($author)->post(route('posts.store'), ['visibility' => 'private', 'image' => $file])->assertSessionHasNoErrors();
    } finally {
        ini_set('memory_limit', $limit);
    }

    $post = SocialPost::query()->sole();
    expect($post->photo_details)->toBe([['width' => 4000, 'height' => 3000]]);
    expect(Storage::get($post->image_path))->toBe($file->get());
});

it('removes all newly written files if metadata persistence fails', function () {
    $file = UploadedFile::fake()->createWithContent('photo.jpg', postPhotoFixture(960, 640));

    expect(fn () => PostPhotoDetails::attach([$file, $file], function (array $paths, array $details): SocialPost {
        Storage::assertExists([...$paths, ...array_column($details, 'thumbnail')]);
        expect(array_column($details, 'thumbnail'))->toHaveCount(2);
        throw new RuntimeException('Failed to save post');
    }))->toThrow(RuntimeException::class, 'Failed to save post');

    expect(Storage::allFiles())->toBe([]);
});

it('cleans up partial preview writes and saves the original', function (bool $throws) {
    $author = User::factory()->create();
    $jpeg = postPhotoFixture(960, 640);
    $disk = Storage::disk();
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->withArgs(fn (string $path) => str_ends_with($path, '.preview.webp'))
        ->once()->andReturnUsing(function (string $path) use ($disk, $throws): bool {
            $disk->put($path, 'incomplete');
            if ($throws) {
                throw new RuntimeException('Storage failed');
            }

            return false;
        });
    Storage::set(config('filesystems.default'), $mock);

    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'private',
        'image' => UploadedFile::fake()->createWithContent('photo.jpg', $jpeg),
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    expect($post->galleryPhotos()[0]['thumbnailUrl'])->toBeNull();
    expect($disk->allFiles())->toBe([$post->image_path]);
    expect($disk->get($post->image_path))->toBe($jpeg);
})->with(['failed write' => false, 'exception' => true]);

it('preserves the previous gallery when a post update is cancelled', function () {
    $author = User::factory()->create();
    $file = UploadedFile::fake()->createWithContent('photo.jpg', postPhotoFixture(960, 640));
    $this->actingAs($author)->post(route('posts.store'), ['visibility' => 'private', 'image' => $file])->assertSessionHasNoErrors();
    $post = SocialPost::query()->sole();
    SocialPost::updating(fn () => false);

    $this->withoutExceptionHandling();
    expect(fn () => $this->patch(route('posts.update', $post), [
        'body' => 'Replacement', 'visibility' => 'private', 'manage_images' => true,
        'images' => [UploadedFile::fake()->createWithContent('replacement.jpg', $file->get())],
    ]))->toThrow(RuntimeException::class, 'The post could not be updated.');

    expect($post->fresh()->storedImagePaths())->toBe($post->storedImagePaths());
    Storage::assertExists($post->storedImagePaths());
    expect(Storage::allFiles())->toHaveCount(2);
});

it('protects referenced uploads after a simulated lost commit acknowledgement', function (string $outcome) {
    $author = User::factory()->create();
    $post = SocialPost::factory()->for($author, 'author')->create();
    $jpeg = postPhotoFixture(960, 640);
    $other = 'discussion/images/concurrent.jpg';
    $failed = false;
    Exceptions::fake();
    Event::listen(TransactionCommitted::class, function () use (&$failed, $post, $outcome, $other): void {
        if ($failed) {
            return;
        }
        $failed = true;
        if ($outcome === 'concurrent edit') {
            $current = $post->fresh();
            Storage::put($other, 'concurrent upload');
            $current->update([
                'image_path' => $other,
                'extra_image_paths' => [$current->image_path],
                'photo_details' => [[], $current->photo_details[0]],
            ]);
        }
        if ($outcome === 'verification failure') {
            DB::connection()->beforeExecuting(function (string $sql): void {
                if (str_contains($sql, 'social_posts')) {
                    throw new RuntimeException('Writer unavailable');
                }
            });
        }
        throw new RuntimeException('Commit acknowledgement lost');
    });

    $this->actingAs($author)->withoutExceptionHandling();
    expect(fn () => $this->patch(route('posts.update', $post), [
        'body' => 'Edited', 'visibility' => 'private', 'manage_images' => true,
        'images' => [
            UploadedFile::fake()->createWithContent('one.jpg', $jpeg),
            UploadedFile::fake()->createWithContent('two.jpg', $jpeg),
        ],
    ]))->toThrow(RuntimeException::class, 'Commit acknowledgement lost');

    if ($outcome === 'verification failure') {
        Exceptions::assertReported(fn (RuntimeException $error) => str_contains($error->getMessage(), 'upload references could not be verified'));
        expect(Storage::allFiles())->toHaveCount(4);

        return;
    }

    $current = $post->fresh();
    expect($current->body)->toBe('Edited');
    Storage::assertExists($current->storedImagePaths());
    expect(Storage::allFiles())->toHaveCount($outcome === 'concurrent edit' ? 3 : 4);
    if ($outcome === 'concurrent edit') {
        expect(Storage::get($other))->toBe('concurrent upload');
    }
    foreach ($current->galleryPhotos() as $index => $photo) {
        if ($photo['thumbnailUrl']) {
            expect(Storage::get($current->imagePaths()[$index]))->toBe($jpeg);
            $this->get($photo['thumbnailUrl'])->assertOk()->assertHeader('Content-Type', 'image/webp');
        }
    }
})->with(['committed', 'verification failure', 'concurrent edit']);

it('cleans up new uploads after a definite rollback of a post edit', function () {
    $author = User::factory()->create();
    $post = SocialPost::factory()->for($author, 'author')->create();
    SocialPost::updated(fn () => throw new RuntimeException('Rollback after update'));

    $this->actingAs($author)->withoutExceptionHandling();
    expect(fn () => $this->patch(route('posts.update', $post), [
        'body' => 'Edited', 'visibility' => 'private',
        'images' => [UploadedFile::fake()->createWithContent('new.jpg', postPhotoFixture(960, 640))],
    ]))->toThrow(RuntimeException::class, 'Rollback after update');

    expect($post->fresh()->imagePaths())->toBe([]);
    expect($post->fresh()->body)->toBe($post->body);
    expect(Storage::allFiles())->toBe([]);
});

it('rejects invalid and unsupported files and skips previews for truncated JPEGs', function () {
    $author = User::factory()->create();
    $this->actingAs($author);
    foreach ([UploadedFile::fake()->createWithContent('invalid.jpg', 'invalid'), UploadedFile::fake()->image('unsupported.gif')] as $file) {
        $this->post(route('posts.store'), ['visibility' => 'private', 'image' => $file])->assertInvalid('image');
    }
    expect(Storage::allFiles())->toBe([]);
    $jpeg = substr(postPhotoFixture(960, 640), 0, 180000);

    $this->post(route('posts.store'), [
        'visibility' => 'private', 'image' => UploadedFile::fake()->createWithContent('truncated.jpg', $jpeg),
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    expect($post->galleryPhotos()[0]['thumbnailUrl'])->toBeNull();
    expect(Storage::get($post->image_path))->toBe($jpeg);
});

it('protects the original and its preview together and cleans up on account deletion', function () {
    [$author, $visitor] = User::factory()->count(2)->create();
    $author->update(['profile_is_private' => true]);
    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'friends',
        'image' => UploadedFile::fake()->createWithContent('photo.jpg', postPhotoFixture(800, 533)),
    ])->assertSessionHasNoErrors();
    $post = SocialPost::query()->sole();
    $photo = $post->galleryPhotos()[0];
    $urls = [$photo['url'], $photo['thumbnailUrl']];

    $this->actingAs($visitor);
    foreach ($urls as $url) {
        $this->get($url)->assertNotFound();
    }
    Friendship::factory()->create(['requester_id' => $author->id, 'addressee_id' => $visitor->id, 'status' => 'accepted']);
    foreach ($urls as $url) {
        $this->get($url)->assertOk();
    }
    UserBlock::factory()->create(['blocker_id' => $author->id, 'blocked_id' => $visitor->id]);
    foreach ($urls as $url) {
        $this->get($url)->assertNotFound();
    }
    $author->delete();
    Storage::assertMissing($post->storedImagePaths());
});
