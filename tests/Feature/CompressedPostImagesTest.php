<?php

use App\Models\Bulletin;
use App\Models\ProfileTheme;
use App\Models\SocialPost;
use App\Models\User;
use App\Services\ImageLifecycle;
use App\Services\ImageMaster;
use App\Services\ImagePolicy;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Storage;

function masterHeaders(User $owner): array
{
    return [
        'Accept' => 'application/json',
        'X-Akonni-Image-Workflow' => 'master-v1',
        'X-Akonni-Post-User' => (string) $owner->id,
        'X-Akonni-Reaction-Version' => '1',
    ];
}

function compressedSample(int $width = 1920, int $height = 1080, string $format = 'webp', int $quality = 85): string
{
    $image = imagescale(imagecreatefromwebp(public_path('images/themes/skull-rebel.webp')), $width, $height);
    ob_start();
    if ($format === 'jpg') {
        imagejpeg($image, null, $quality);
    } else {
        imagewebp($image, null, $quality);
    }

    return ob_get_clean();
}

it('stores exact master bytes, serves a smaller private preview and falls back when it is missing', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $bytes = compressedSample();
    $file = UploadedFile::fake()->createWithContent('master.webp', $bytes);
    $response = $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private', 'images' => [$file],
    ], masterHeaders($owner))->assertCreated();
    $post = SocialPost::query()->sole();
    $response->assertJsonPath('id', $post->id);
    $photo = $post->galleryPhotos()[0];
    $response->assertJsonPath('photos.0.url', $photo['url'])->assertJsonPath('photos.0.thumbnailUrl', $photo['thumbnailUrl']);
    expect($response->getContent())->not->toContain('discussion/images/');
    expect(Storage::get($post->image_path))->toBe($bytes);
    $thumb = $post->photo_details[0]['thumbnail'];
    $preview = Storage::get($thumb);
    expect(array_slice(getimagesizefromstring($preview), 0, 3))->toBe([960, 540, IMAGETYPE_WEBP]);
    expect(strlen($preview))->toBeLessThanOrEqual(strlen($bytes) * 0.8);
    $this->get($photo['url'])->assertStreamedContent($bytes);
    $this->get($photo['thumbnailUrl'])->assertHeader('Cache-Control', 'no-store, private')->assertStreamedContent($preview);
    $this->actingAs(User::factory()->create())->get($photo['thumbnailUrl'])->assertNotFound();
    $this->get($photo['url'])->assertNotFound();
    Storage::delete($thumb);
    $this->actingAs($owner)->get($photo['thumbnailUrl'])->assertStreamedContent($bytes);
    Storage::assertMissing($thumb);
});

it('accepts a 2048px photographic post master without re-encoding it', function (string $format) {
    Storage::fake();
    $owner = User::factory()->create();
    $bytes = compressedSample(2048, 1024, $format, 90);
    $response = $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private',
        'image' => UploadedFile::fake()->createWithContent("detail.{$format}", $bytes),
    ], masterHeaders($owner))->assertCreated();

    $post = SocialPost::query()->sole();
    $response->assertJsonPath('id', $post->id);
    expect($post->photo_details[0])->toMatchArray(['width' => 2048, 'height' => 1024]);
    expect(Storage::get($post->image_path))->toBe($bytes);
    $preview = Storage::get($post->photo_details[0]['thumbnail']);
    expect(array_slice(getimagesizefromstring($preview), 0, 3))->toBe([960, 480, IMAGETYPE_WEBP]);
})->with(['jpg', 'webp']);

it('rejects masters over the post edge limit even with smaller claimed dimensions', function (string $format, int $width, int $height) {
    Storage::fake();
    $owner = User::factory()->create();
    $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private',
        'image' => UploadedFile::fake()->image("oversized.{$format}", $width, $height),
        'policy' => 'screenshot', 'width' => 100, 'height' => 100,
    ], masterHeaders($owner))->assertUnprocessable()
        ->assertInvalid(['images.0' => 'This image exceeds the permitted dimensions or pixel count.']);
    $this->assertDatabaseCount('social_posts', 0);
    expect(Storage::allFiles())->toBe([]);
})->with([
    'JPEG width' => ['jpg', 2049, 100],
    'WebP height' => ['webp', 100, 2049],
    'PNG width' => ['png', 2561, 100],
]);

it('requires authentication and the matching account for compressed posts and rejects an unknown workflow', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $headers = masterHeaders($owner);
    $data = ['visibility' => 'private', 'image' => UploadedFile::fake()->image('photo.jpg')];
    $this->post(route('posts.store'), $data, $headers)->assertUnauthorized();
    $this->actingAs($other)->post(route('posts.store'), $data, $headers)->assertForbidden()
        ->assertHeader('X-Akonni-Account-Changed', '1');
    $this->actingAs($owner)->post(route('posts.store'), $data, ['X-Akonni-Image-Workflow' => 'master-v1'])->assertForbidden();
    $headers['X-Akonni-Image-Workflow'] = 'avatar';
    $this->post(route('posts.store'), $data, $headers)->assertUnprocessable();
    $this->assertDatabaseCount('social_posts', 0);
    expect(Storage::allFiles())->toBe([]);
});

it('rejects a spoofed or invalid master before publication', function (string $case) {
    Storage::fake();
    $owner = User::factory()->create();
    $jpeg = UploadedFile::fake()->image('photo.jpg', 800, 600)->get();
    $png = UploadedFile::fake()->image('photo.png')->get();
    $webp = UploadedFile::fake()->image('photo.webp')->get();
    $file = match ($case) {
        'spoof' => UploadedFile::fake()->createWithContent('wrong.jpg', $png),
        'large' => UploadedFile::fake()->createWithContent('large.jpg', str_pad($jpeg, 1_000_001, "\0")),
        'unreadable' => UploadedFile::fake()->createWithContent('broken.jpg', substr($jpeg, 0, 300)."\xff\xd9"),
        'truncated' => UploadedFile::fake()->createWithContent('short.jpg', substr($jpeg, 0, -2)),
        'corrupt png' => UploadedFile::fake()->createWithContent('bad.png', substr($png, 0, -1)),
        'corrupt webp' => UploadedFile::fake()->createWithContent('bad.webp', substr($webp, 0, -1)),
        'animated png' => UploadedFile::fake()->createWithContent('animated.png', substr($png, 0, 33).pack('N', 8).'acTL'.pack('NN', 2, 0).hash('crc32b', 'acTL'.pack('NN', 2, 0), true).substr($png, 33)),
        'animated webp' => UploadedFile::fake()->createWithContent('animated.webp', 'RIFF'.pack('V', 22).'WEBPVP8X'.pack('V', 10)."\x02".str_repeat("\0", 9)),
        'bad exif' => UploadedFile::fake()->createWithContent('bad.jpg', substr($jpeg, 0, 2)."\xff\xe1\0\x0bExif\0\0BAD".substr($jpeg, 2)),
    };
    $response = $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private', 'image' => $file, 'policy' => 'album', 'width' => 100, 'optimized' => true,
    ], masterHeaders($owner))->assertUnprocessable();
    if ($case === 'large') {
        $response->assertInvalid(['images.0' => 'This image exceeds the master file size limit.']);
    }
    expect(Storage::allFiles())->toBe([]);
    $this->assertDatabaseCount('social_posts', 0);
})->with(['spoof', 'large', 'unreadable', 'truncated', 'corrupt png', 'corrupt webp', 'animated png', 'animated webp', 'bad exif']);

it('accepts a lossless screenshot and keeps transparent pixels and the original PNG bytes', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $image = imagecreatetruecolor(2560, 1440);
    imagealphablending($image, false);
    imagesavealpha($image, true);
    imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));
    imagestring($image, 5, 80, 120, 'Sample caption', 0x00FF0000);
    ob_start();
    imagepng($image);
    $png = ob_get_clean();
    $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private', 'image' => UploadedFile::fake()->createWithContent('screen.png', $png),
    ], masterHeaders($owner))->assertCreated();
    $post = SocialPost::query()->sole();
    expect(Storage::get($post->image_path))->toBe($png);
    expect($post->photo_details[0]['width'])->toBe(2560);
    expect(imagecolorat(imagecreatefromstring(Storage::get($post->image_path)), 0, 0) >> 24)->toBe(127);
    expect($post->galleryPhotos()[0]['thumbnailUrl'])->toBeNull();
});

it('retains the oriented JPEG master and uses its display dimensions for the preview', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $jpeg = imagecreatefromwebp(public_path('images/themes/skull-rebel.webp'));
    ob_start();
    imagejpeg($jpeg, null, 90);
    $bytes = ob_get_clean();
    $exif = hex2bin('45786966000049492a0008000000010012010300010000000600000000000000');
    $rotated = substr($bytes, 0, 2)."\xff\xe1".pack('n', strlen($exif) + 2).$exif.substr($bytes, 2);
    $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private', 'image' => UploadedFile::fake()->createWithContent('rotated.jpg', $rotated),
    ], masterHeaders($owner))->assertCreated();
    $post = SocialPost::query()->sole();
    expect(Storage::get($post->image_path))->toBe($rotated);
    expect($post->photo_details[0])->toMatchArray(['width' => 941, 'height' => 1672]);
    $preview = Storage::get($post->photo_details[0]['thumbnail']);
    expect(array_slice(getimagesizefromstring($preview), 0, 2))->toBe([540, 960]);
});

it('preserves supported GIFs only under a server-selected animation policy', function () {
    $frame = hex2bin('2c0000000001000100000202440100');
    $gif = hex2bin('47494638396101000100800000000000ffffff').$frame.$frame."\x3b";
    $file = UploadedFile::fake()->createWithContent('animated.gif', $gif);
    expect(ImageMaster::fromUpload($file, ImagePolicy::Album)->bytes)->toBe($gif);
    expect(ImageMaster::fromUpload($file, ImagePolicy::Avatar)->bytes)->toBe($gif);
    expect(fn () => ImageMaster::fromUpload($file, ImagePolicy::Post))->toThrow(InvalidArgumentException::class);
    $truncated = UploadedFile::fake()->createWithContent('incomplete.gif', substr($gif, 0, -2)."\x3b");
    expect(fn () => ImageMaster::fromUpload($truncated, ImagePolicy::Album))->toThrow(InvalidArgumentException::class);
});

it('enforces pixel and memory budgets before decoding', function () {
    $gif = hex2bin('47494638396100200020800000000000ffffff2c00000000010001000002024401003b');
    $file = UploadedFile::fake()->createWithContent('large.gif', $gif);
    expect(fn () => ImageMaster::fromUpload($file, ImagePolicy::Album))->toThrow(InvalidArgumentException::class, 'pixel count');
    $file = UploadedFile::fake()->createWithContent('master.webp', compressedSample());
    $previous = ini_get('memory_limit');
    try {
        ini_set('memory_limit', (string) (memory_get_usage(true) + 32 * 1024 * 1024));
        expect(fn () => ImageMaster::fromUpload($file, ImagePolicy::Post))->toThrow(InvalidArgumentException::class, 'memory');
    } finally {
        ini_set('memory_limit', $previous);
    }
});

it('allows the larger detail size only for server-selected features', function () {
    $file = UploadedFile::fake()->image('detail.jpg', 2048, 1024);
    foreach ([ImagePolicy::Wallpaper, ImagePolicy::Cover, ImagePolicy::AvatarSource] as $policy) {
        expect(ImageMaster::fromUpload($file, $policy)->bytes)->toBe($file->get());
    }
    foreach ([ImagePolicy::Album, ImagePolicy::Avatar, ImagePolicy::Message, ImagePolicy::Discussion] as $policy) {
        expect(fn () => ImageMaster::fromUpload($file, $policy))->toThrow(InvalidArgumentException::class, 'dimensions');
    }
});

it('rejects a public disk and sanitizes storage failures before reporting them', function () {
    Storage::fake();
    $disk = Mockery::mock(Storage::disk())->makePartial();
    Storage::set(config('filesystems.default'), $disk);
    $disk->shouldReceive('getConfig')->twice()->andReturn(['visibility' => 'public'], ['visibility' => 'private']);
    $disk->shouldReceive('put')->once()->andThrow(new RuntimeException('Private object key'));
    $path = 'discussion/images/candidate.webp';
    expect(fn () => ImageLifecycle::write($path, 'test'))->toThrow(RuntimeException::class, 'The image could not be stored and verified.');
    expect(fn () => ImageLifecycle::write($path, 'test'))->toThrow(RuntimeException::class, 'The image could not be stored and verified.');
});

it('preserves metadata-only edits and shared masters and variants until the last reference is removed', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private', 'image' => UploadedFile::fake()->createWithContent('master.webp', compressedSample()),
    ], masterHeaders($owner))->assertCreated();
    $post = SocialPost::query()->sole();
    $paths = $post->storedImagePaths();
    $this->patch(route('posts.update', $post), ['body' => 'Caption', 'visibility' => 'private'], masterHeaders($owner))->assertOk();
    expect($post->fresh()->storedImagePaths())->toBe($paths);
    expect(Storage::allFiles())->toHaveCount(2);
    $other = SocialPost::factory()->create([
        'image_path' => 'discussion/images/other.jpg', 'extra_image_paths' => [$paths[0]],
        'photo_details' => [null, ['thumbnail' => $paths[1]]],
    ]);
    $this->patch(route('posts.update', $post), [
        'body' => 'Replaced', 'visibility' => 'private', 'manage_images' => true,
        'images' => [UploadedFile::fake()->image('replacement.jpg')],
    ], masterHeaders($owner))->assertOk();
    Storage::assertExists($paths);
    $other->delete();
    Storage::assertMissing($paths);
    Storage::assertExists($post->fresh()->storedImagePaths());
    $post->delete();
    expect(Storage::allFiles())->toBe([]);
});

it('keeps cross-feature references, inactive wallpapers and built-in assets out of cleanup', function () {
    Storage::fake();
    $path = 'discussion/images/shared.jpg';
    $wallpaper = 'profiles/wallpapers/saved.webp';
    $shared = 'images/themes/sakura-bloom.webp';
    foreach ([$path, $wallpaper, $shared] as $file) {
        Storage::put($file, 'fixture');
    }
    Bulletin::factory()->create(['image_path' => $path]);
    ProfileTheme::factory()->create(['is_active' => false, 'styles' => ['wallpaper_url' => '/media/wallpapers/saved.webp']]);
    ImageLifecycle::release([$path, $wallpaper, $shared, 'recovery/post-images/example.sealed']);
    Storage::assertExists([$path, $wallpaper, $shared]);
});

it('preserves existing images after failed or corrupt storage writes', function (string $failure) {
    Storage::fake();
    $owner = User::factory()->create();
    $post = SocialPost::factory()->for($owner, 'author')->create(['image_path' => 'discussion/images/previous.jpg']);
    $disk = Storage::disk();
    $disk->put($post->image_path, 'previous');
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->andReturnUsing(function (string $path, string $bytes) use ($disk, $failure): bool {
        if ($failure === 'preview' && ! str_ends_with($path, '.preview.webp')) {
            return $disk->put($path, $bytes);
        }
        $disk->put($path, 'partial');

        return $failure === 'corrupt';
    });
    Storage::set(config('filesystems.default'), $mock);
    $this->actingAs($owner)->withoutExceptionHandling();
    expect(fn () => $this->patch(route('posts.update', $post), [
        'body' => 'Edited', 'visibility' => 'private', 'manage_images' => true,
        'images' => [UploadedFile::fake()->createWithContent('new.webp', compressedSample())],
    ], masterHeaders($owner)))->toThrow(RuntimeException::class);
    expect($disk->allFiles())->toBe([$post->image_path]);
    expect($post->fresh()->image_path)->toBe($post->image_path);
    expect($disk->get($post->image_path))->toBe('previous');
})->with(['failed', 'corrupt', 'preview']);

it('cleans earlier gallery candidates if a later image is invalid', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $this->actingAs($owner)->post(route('posts.store'), [
        'visibility' => 'private', 'images' => [
            UploadedFile::fake()->createWithContent('master.webp', compressedSample()),
            UploadedFile::fake()->image('large.jpg', 2049, 200),
        ],
    ], masterHeaders($owner))->assertInvalid('images.1');
    expect(Storage::allFiles())->toBe([]);
    $this->assertDatabaseCount('social_posts', 0);
});

it('keeps the winning replacement when a concurrent edit changes the gallery during storage', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $post = SocialPost::factory()->for($owner, 'author')->create(['image_path' => 'discussion/images/previous.jpg']);
    $disk = Storage::disk();
    $disk->put($post->image_path, 'previous');
    $winner = 'discussion/images/winner.jpg';
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->once()->andReturnUsing(function (string $path, string $bytes) use ($post, $disk, $winner): bool {
        $disk->put($winner, 'winner');
        $post->fresh()->update(['image_path' => $winner]);

        return $disk->put($path, $bytes);
    });
    Storage::set(config('filesystems.default'), $mock);
    $this->actingAs($owner)->patch(route('posts.update', $post), [
        'body' => 'Edited', 'visibility' => 'private', 'manage_images' => true,
        'images' => [UploadedFile::fake()->image('new.jpg')],
    ], masterHeaders($owner))->assertInvalid('keep_images');
    expect($post->fresh()->image_path)->toBe($winner);
    expect($disk->get($winner))->toBe('winner');
    expect($disk->allFiles())->toHaveCount(2);
});

it('retains the committed master and preview when the database acknowledgement is lost', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $thrown = false;
    Event::listen(TransactionCommitted::class, function () use (&$thrown): void {
        if (! $thrown) {
            $thrown = true;
            throw new RuntimeException('Lost acknowledgement');
        }
    });
    $this->actingAs($owner)->withoutExceptionHandling();
    expect(fn () => $this->post(route('posts.store'), [
        'visibility' => 'private', 'image' => UploadedFile::fake()->createWithContent('master.webp', compressedSample()),
    ], masterHeaders($owner)))->toThrow(RuntimeException::class, 'Lost acknowledgement');
    $post = SocialPost::query()->sole();
    Storage::assertExists($post->storedImagePaths());
    expect($post->storedImagePaths())->toHaveCount(2);
});

it('retains candidates if the reference check fails', function () {
    Storage::fake();
    Exceptions::fake();
    $file = 'discussion/images/candidate.jpg';
    Storage::put($file, 'candidate');
    DB::connection()->beforeExecuting(function (string $sql): void {
        if (str_contains($sql, 'profile_themes')) {
            throw new RuntimeException('Connection failed');
        }
    });
    ImageLifecycle::release([$file]);
    Storage::assertExists($file);
    Exceptions::assertReported(fn (RuntimeException $error) => str_contains($error->getMessage(), 'references could not be verified'));
});

it('keeps the post and comment files when deletion rolls back', function () {
    Storage::fake();
    $post = SocialPost::factory()->create(['image_path' => 'discussion/images/parent.jpg']);
    $comment = $post->comments()->create(['user_id' => $post->user_id, 'body' => 'Reply', 'image_path' => 'discussion/images/reply.jpg']);
    Storage::put($post->image_path, 'parent');
    Storage::put($comment->image_path, 'reply');
    SocialPost::deleted(fn () => throw new RuntimeException('Delete rejected'));
    expect(fn () => $post->delete())->toThrow(RuntimeException::class, 'Delete rejected');
    $this->assertModelExists($post);
    $this->assertModelExists($comment);
    Storage::assertExists([$post->image_path, $comment->image_path]);
});

it('preserves the published wallpaper after a lost commit acknowledgement', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $styles = $this->actingAs($owner)->get(route('profile-themes.edit'))->viewData('page')['props']['defaults'];
    $this->post(route('profile-themes.store'), [
        'name' => 'Personal', 'styles' => $styles, 'wallpaper' => UploadedFile::fake()->image('first.png'),
    ])->assertSessionHasNoErrors();
    $theme = $owner->profileThemes()->sole();
    $previous = $theme->styles['wallpaper_url'];
    $thrown = false;
    Event::listen(TransactionCommitted::class, function () use (&$thrown, $theme, $previous): void {
        if (! $thrown && $theme->fresh()->styles['wallpaper_url'] !== $previous) {
            $thrown = true;
            throw new RuntimeException('Lost acknowledgement');
        }
    });
    $this->withoutExceptionHandling();
    expect(fn () => $this->post(route('profile-themes.update', $theme), [
        '_method' => 'put', 'name' => 'Personal', 'styles' => $styles,
        'wallpaper' => UploadedFile::fake()->image('replacement.jpg'),
    ]))->toThrow(RuntimeException::class, 'Lost acknowledgement');
    $current = $theme->fresh()->styles['wallpaper_url'];
    expect($current)->not->toBe($previous);
    Storage::assertExists('profiles/wallpapers/'.basename($current));
    $this->get($current)->assertOk();
});

it('enforces gallery limits before writing and keeps ten approved masters in order', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $this->actingAs($owner);
    $files = array_map(fn (int $n) => UploadedFile::fake()->image("photo-{$n}.jpg")->size(650), range(1, 10));
    $this->post(route('posts.store'), ['visibility' => 'private', 'images' => $files], masterHeaders($owner))->assertInvalid('images');
    expect(Storage::allFiles())->toBe([]);
    $files = array_map(fn (int $n) => UploadedFile::fake()->image("photo-{$n}.jpg", 200 + $n, 150), range(1, 10));
    $this->post(route('posts.store'), ['visibility' => 'private', 'images' => $files], masterHeaders($owner))->assertCreated();
    $post = SocialPost::query()->sole();
    expect(array_column($post->photo_details, 'width'))->toBe(range(201, 210));
    expect(Storage::allFiles())->toHaveCount(10);
    Storage::assertExists($post->imagePaths());
});

it('prevents another account replacing an existing compressed gallery', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $post = SocialPost::factory()->for($owner, 'author')->create(['image_path' => 'discussion/images/original.jpg']);
    Storage::put($post->image_path, 'original');
    $this->actingAs($other)->patch(route('posts.update', $post), [
        'visibility' => 'public', 'manage_images' => true, 'images' => [UploadedFile::fake()->image('new.jpg')],
    ], masterHeaders($other))->assertForbidden();
    expect(Storage::allFiles())->toBe([$post->image_path]);
    expect($post->fresh()->image_path)->toBe($post->image_path);
});
