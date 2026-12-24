<?php

use App\Models\User;
use App\Models\UserBlock;
use App\Services\AvatarVariants;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake();
});

it('serves two smaller WebP variants of the selected crop while retaining the exact original', function () {
    $owner = User::factory()->create();
    $crop = file_get_contents(public_path('images/myvibe-logo.png'));
    $original = UploadedFile::fake()->image('original.jpg', 1400, 1000);
    $this->actingAs($owner)->post(route('profile-settings.avatar'), [
        'avatar' => UploadedFile::fake()->createWithContent('crop.png', $crop),
        'avatar_original' => $original,
        'avatar_crop' => ['x' => 80, 'y' => 20, 'zoom' => 1.5],
    ])->assertSessionHasNoErrors();

    $owner->refresh();
    expect(Storage::get($owner->avatar_path))->toBe($crop)
        ->and(Storage::get($owner->avatar_original_path))->toBe($original->get());
    $paths = AvatarVariants::paths($owner->id, $owner->avatar_path);
    $url = $owner->avatarUrl();
    foreach ([128 => $url, 512 => $url.'&size=profile'] as $size => $variantUrl) {
        $response = $this->get($variantUrl)->assertOk()
            ->assertHeader('Content-Type', 'image/webp')
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $bytes = $response->getContent();
        expect($bytes)->toBe(Storage::get($paths[$size]))
            ->and(array_slice(getimagesizefromstring($bytes), 0, 3))->toBe([$size, $size, IMAGETYPE_WEBP])
            ->and(strlen($bytes))->toBeLessThan(strlen($crop));
    }
    $this->get($url.'&full=1')->assertStreamedContent($original->get());
    $viewer = User::factory()->create();
    UserBlock::factory()->create(['blocker_id' => $owner->id, 'blocked_id' => $viewer->id]);
    foreach ([$url, $url.'&size=profile', $url.'&full=1'] as $blockedUrl) {
        $this->actingAs($viewer)->get($blockedUrl)->assertNotFound();
    }
});

it('preserves transparency and avoids upscaling small uploads', function () {
    $image = imagecreatetruecolor(72, 48);
    imagealphablending($image, false);
    imagesavealpha($image, true);
    imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));
    ob_start();
    imagepng($image);
    $bytes = ob_get_clean();

    foreach (AvatarVariants::generate($bytes) as $variant) {
        $decoded = imagecreatefromstring($variant);
        expect(imagesx($decoded))->toBe(48)->and(imagesy($decoded))->toBe(48)
            ->and(imagecolorsforindex($decoded, imagecolorat($decoded, 0, 0))['alpha'])->toBe(127);
    }
});

it('applies JPEG orientation before preparing the square crop', function () {
    $image = imagecreatetruecolor(200, 100);
    imagefilledrectangle($image, 0, 0, 99, 99, imagecolorallocate($image, 255, 0, 0));
    ob_start();
    imagejpeg($image, null, 95);
    $jpeg = ob_get_clean();
    // EXIF orientation 6 rotates the left half to the top.
    $exif = "Exif\0\0II\x2a\0\x08\0\0\0\x01\0\x12\x01\x03\0\x01\0\0\0\x06\0\0\0\0\0\0\0";
    $jpeg = substr($jpeg, 0, 2)."\xff\xe1".pack('n', strlen($exif) + 2).$exif.substr($jpeg, 2);
    $preview = imagecreatefromstring(AvatarVariants::generate($jpeg)[128]);
    expect(imagecolorat($preview, 50, 10) >> 16)->toBeGreaterThan(200)
        ->and(imagecolorat($preview, 50, 90) >> 16)->toBeLessThan(30);
});

it('keeps animated GIF bytes unchanged and skips GIF backfill', function () {
    $owner = User::factory()->create();
    $gif = base64_decode('R0lGODlhAQABAIAAAAAAAP///yH5BAAKAAAALAAAAAABAAEAAAICRAEAIfkEAAoAAAAsAAAAAAEAAQAAAgJMAQA7');
    $this->actingAs($owner)->post(route('profile-settings.avatar'), [
        'avatar' => UploadedFile::fake()->createWithContent('animated.gif', $gif),
    ])->assertSessionHasNoErrors();
    $url = $owner->refresh()->avatarUrl();
    $this->get($url)->assertStreamedContent($gif);
    $this->get($url.'&size=profile')->assertStreamedContent($gif);
    $this->artisan('myvibe:optimize-avatars')->expectsOutputToContain('skipped (GIF)')->assertSuccessful();
    Storage::assertMissing(AvatarVariants::paths($owner->id, $owner->avatar_path));
});

it('rejects invalid images and oversized dimensions without replacing the existing avatar', function () {
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/current.png']);
    Storage::put($owner->avatar_path, 'current');
    $png = UploadedFile::fake()->image('avatar.png')->get();
    $tooLarge = substr_replace($png, pack('NN', 5000, 5000), 16, 8);
    $tooLarge = substr_replace($tooLarge, pack('N', crc32(substr($tooLarge, 12, 17))), 29, 4);
    foreach ([
        UploadedFile::fake()->createWithContent('fake.png', 'not an image'),
        UploadedFile::fake()->createWithContent('broken.png', substr($png, 0, 40)),
        UploadedFile::fake()->createWithContent('large.png', $tooLarge),
        UploadedFile::fake()->image('oversize.png')->size(5121),
        UploadedFile::fake()->image('unsupported.bmp'),
    ] as $invalid) {
        $this->actingAs($owner)->post(route('profile-settings.avatar'), ['avatar' => $invalid])->assertInvalid('avatar');
    }
    expect($owner->fresh()->avatar_path)->toBe($owner->avatar_path)
        ->and(Storage::allFiles())->toBe([$owner->avatar_path]);
});

it('keeps the previous picture and cleans up a failed upload', function () {
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/previous.png']);
    $disk = Storage::disk();
    $disk->put($owner->avatar_path, 'previous');
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->withArgs(fn ($path) => str_ends_with($path, '.512.webp'))->once()->andReturnFalse();
    Storage::set(config('filesystems.default'), $mock);

    $this->actingAs($owner)->post(route('profile-settings.avatar'), [
        'avatar' => UploadedFile::fake()->image('replacement.png', 800, 800),
        'avatar_original' => UploadedFile::fake()->image('original.png', 1200, 800),
    ])->assertInvalid('avatar');
    expect($owner->fresh()->avatar_path)->toBe($owner->avatar_path)
        ->and($disk->allFiles())->toBe([$owner->avatar_path]);
});

it('removes obsolete variants on replacement and retains the original on reframing', function () {
    $owner = User::factory()->create();
    $url = route('profile-settings.avatar');
    $this->actingAs($owner)->post($url, ['avatar' => UploadedFile::fake()->image('first.png', 800, 600)])->assertSessionHasNoErrors();
    $first = $owner->refresh()->avatar_path;
    $firstPaths = AvatarVariants::paths($owner->id, $first);
    $this->post($url, [
        'avatar' => UploadedFile::fake()->image('crop.png', 300, 300),
        'avatar_version' => $owner->avatarVersion(),
        'avatar_crop' => ['x' => 85, 'y' => 10, 'zoom' => 2],
    ])->assertSessionHasNoErrors();
    $owner->refresh();
    expect($owner->avatar_original_path)->toBe($first);
    Storage::assertExists($first);
    Storage::assertMissing($firstPaths);
    $cropPaths = AvatarVariants::paths($owner->id, $owner->avatar_path);
    Storage::assertExists($cropPaths);
    $this->post($url, ['avatar' => UploadedFile::fake()->image('new.jpg', 650, 650)])->assertSessionHasNoErrors();
    Storage::assertMissing([...$cropPaths, $first, $owner->avatar_path]);
    Storage::assertExists(AvatarVariants::paths($owner->id, $owner->refresh()->avatar_path));
});

it('falls back to the saved crop without generating on GET and safely resumes a backfill', function () {
    $first = User::factory()->create(['avatar_path' => 'profiles/avatars/first.jpg']);
    $second = User::factory()->create(['avatar_path' => 'profiles/avatars/second.jpg']);
    $source = UploadedFile::fake()->image('photo.jpg', 900, 600)->get();
    Storage::put($first->avatar_path, $source);
    Storage::put($second->avatar_path, $source);
    $paths = AvatarVariants::paths($first->id, $first->avatar_path);
    $other = AvatarVariants::paths($second->id, $second->avatar_path);

    $this->actingAs($first)->get($first->avatarUrl())->assertStreamedContent($source);
    $this->artisan('myvibe:optimize-avatars', ['--dry-run' => true, '--batch' => 1])
        ->expectsOutputToContain('Inspected 2, generated 2')->assertSuccessful();
    Storage::assertMissing([...$paths, ...$other]);
    $this->artisan('myvibe:optimize-avatars', ['--limit' => 1])->assertSuccessful();
    Storage::assertExists($paths);
    Storage::assertMissing($other);
    $this->artisan('myvibe:optimize-avatars', ['--after' => $first->id])->assertSuccessful();
    Storage::assertExists($other);
    $this->artisan('myvibe:optimize-avatars')->expectsOutputToContain('generated 0, skipped 2')->assertSuccessful();

    Storage::put($paths[128], 'broken');
    $this->get($first->avatarUrl())->assertStreamedContent($source);
    $this->artisan('myvibe:optimize-avatars', ['--user' => $first->id])->assertSuccessful();
    $this->get($first->avatarUrl())->assertHeader('Content-Type', 'image/webp');
    expect(Storage::get($first->avatar_path))->toBe($source)
        ->and($first->fresh()->avatar_path)->toBe($first->avatar_path);
});

it('retries an interrupted backfill without replacing a successful variant', function () {
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/retry.jpg']);
    $disk = Storage::disk();
    $source = UploadedFile::fake()->image('retry.jpg', 800, 800)->get();
    $disk->put($owner->avatar_path, $source);
    $paths = AvatarVariants::paths($owner->id, $owner->avatar_path);
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->with($paths[512], Mockery::type('string'))->twice()->andReturnUsing(
        fn () => false,
        fn ($path, $bytes) => $disk->put($path, $bytes),
    );
    Storage::set(config('filesystems.default'), $mock);

    $this->artisan('myvibe:optimize-avatars')->expectsOutputToContain('failed 1')->assertFailed();
    $disk->assertExists($paths[128]);
    $disk->assertMissing($paths[512]);
    $mock->shouldNotReceive('put')->with($paths[128], Mockery::any());
    $this->artisan('myvibe:optimize-avatars')->assertSuccessful();
    $disk->assertExists($paths);
    expect($disk->get($owner->avatar_path))->toBe($source);
});

it('reports missing and damaged sources without changing their references', function () {
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/missing.jpg']);
    $this->actingAs($owner)->get($owner->avatarUrl())->assertNotFound();
    $this->artisan('myvibe:optimize-avatars')->expectsOutputToContain('failed 1')->assertFailed();
    Storage::put($owner->avatar_path, 'invalid');
    $this->artisan('myvibe:optimize-avatars')->expectsOutputToContain('failed 1')->assertFailed();
    Storage::assertMissing(AvatarVariants::paths($owner->id, $owner->avatar_path));
    expect($owner->fresh()->avatar_path)->toBe($owner->avatar_path);
});

it('does not publish stale variants when a replacement races the backfill', function () {
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/old.jpg']);
    $disk = Storage::disk();
    $disk->put($owner->avatar_path, UploadedFile::fake()->image('old.jpg')->get());
    $paths = AvatarVariants::paths($owner->id, $owner->avatar_path);
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('readStream')->with($owner->avatar_path)->once()->andReturnUsing(function () use ($owner, $disk) {
        User::query()->whereKey($owner->id)->update(['avatar_path' => 'profiles/avatars/new.jpg']);

        return $disk->readStream($owner->avatar_path);
    });
    Storage::set(config('filesystems.default'), $mock);
    $this->artisan('myvibe:optimize-avatars')->expectsOutputToContain('Avatar changed during processing')->assertFailed();
    $disk->assertMissing($paths);
    expect($owner->fresh()->avatar_path)->toBe('profiles/avatars/new.jpg');
});
