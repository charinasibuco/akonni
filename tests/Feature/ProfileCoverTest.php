<?php

use App\Models\User;
use Database\Seeders\MyVibeBackgroundsBatchASeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('shares photo preparation limits that fit PHP and the application', function () {
    $owner = User::factory()->create();
    $upload = ini_parse_quantity((string) ini_get('upload_max_filesize'));
    $request = ini_parse_quantity((string) ini_get('post_max_size'));
    $total = $request > 0 ? max(0, min(6 * 1024 * 1024, $request - 64 * 1024)) : 6 * 1024 * 1024;
    $ceiling = $upload > 0 ? min($total, $upload) : $total;

    $this->actingAs($owner)->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('photoLimits.postTotal', $total)
            ->where('photoLimits.profile', min(5 * 1024 * 1024, $ceiling))
            ->where('photoLimits.attachment', min(2 * 1024 * 1024, $ceiling)));
});

it('keeps a built-in cover and its position when the theme changes', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $owner = User::factory()->create();
    $profile = route('profiles.show', $owner->username);

    $this->actingAs($owner)->get($profile)->assertInertia(fn (Assert $page) => $page
        ->where('profile.cover.source', 'default')
        ->where('coverImages.music-beat', 'Music Beat'));

    $this->from($profile)->post(route('profiles.cover', $owner->username), [
        'source' => 'music-beat', 'x' => 50, 'y' => 0,
    ])->assertRedirect($profile)->assertSessionHasNoErrors();
    $this->post(route('profile-themes.presets.apply', 'rock-rebel'))->assertSessionHasNoErrors();

    $this->actingAs(User::factory()->create())->get($profile)->assertInertia(fn (Assert $page) => $page
        ->where('isOwner', false)
        ->where('coverImages', [])
        ->where('profile.theme.preset_slug', 'rock-rebel')
        ->where('profile.cover.url', '/images/themes/music-beat.webp')
        ->where('profile.cover.y', 0));
});

it('protects uploaded covers, allows repositioning and removes replaced images', function () {
    config(['filesystems.default' => 's3']);
    Storage::fake('s3');
    $owner = User::factory()->create(['profile_is_private' => true]);
    $update = route('profiles.cover', $owner->username);
    $media = route('media.cover', $owner->username);
    $position = ['source' => 'upload', 'x' => 25, 'y' => 50];

    $this->actingAs($owner)->post($update, [
        ...$position, 'image' => UploadedFile::fake()->image('cover.jpg'),
    ])->assertSessionHasNoErrors()->assertRedirect();
    $path = $owner->fresh()->profile_cover['path'];
    Storage::disk('s3')->assertExists($path);
    $this->get($media)
        ->assertOk()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertStreamedContent(Storage::disk('s3')->get($path));

    $profile = route('profiles.show', $owner->username);
    $this->get($profile)->assertInertia(fn (Assert $page) => $page->where('profile.cover.fit', 'contain'));
    $this->post($update, [...$position, 'fit' => 'stretch'])->assertInvalid('fit');
    $this->post($update, [...$position, 'zoom' => 3.1])->assertInvalid('zoom');
    $this->post($update, [...$position, 'x' => 100, 'fit' => 'cover', 'zoom' => 2.25])->assertSessionHasNoErrors();
    expect($owner->fresh()->profile_cover)->toMatchArray(['path' => $path, 'x' => 100, 'fit' => 'cover', 'zoom' => 2.25]);
    $this->get($profile)->assertInertia(fn (Assert $page) => $page->where('profile.cover.fit', 'cover')->where('profile.cover.zoom', 2.25));
    $this->post($update, [...$position, 'x' => 75, 'fit' => 'cover'])->assertSessionHasNoErrors();
    expect($owner->fresh()->profile_cover['zoom'])->toBe(2.25);

    $visitor = User::factory()->create();
    $this->actingAs($visitor)->get($media)->assertNotFound();
    $this->post($update, [...$position, 'source' => 'default'])->assertForbidden();
    expect($owner->fresh()->profile_cover['path'])->toBe($path);

    $this->actingAs($owner)->post($update, [...$position, 'source' => 'default'])->assertSessionHasNoErrors();
    Storage::disk('s3')->assertMissing($path);
    $this->get($media)->assertNotFound();
});

it('rejects invalid images, unknown covers and positions outside the crop', function () {
    $owner = User::factory()->create();
    $update = route('profiles.cover', $owner->username);
    $this->post($update)->assertRedirect(route('login'));
    $this->actingAs($owner)->post($update, [
        'source' => '../file', 'x' => -1, 'y' => 101,
    ])->assertInvalid(['source', 'x', 'y']);

    $data = ['source' => 'upload', 'x' => 0, 'y' => 50];
    $this->post($update, $data)->assertInvalid('image');
    $this->post($update, [...$data, 'image' => UploadedFile::fake()->create('file.txt')])->assertInvalid('image');
    $this->post($update, [...$data, 'image' => UploadedFile::fake()->image('cover.png')->size(5121)])->assertInvalid('image');
    expect($owner->fresh()->profile_cover)->toBeNull();
});

it('saves the position of the default themed cover without an uploaded image', function () {
    $owner = User::factory()->create();
    $this->actingAs($owner)->post(route('profiles.cover', $owner->username), [
        'source' => 'default', 'x' => 30, 'y' => 65, 'zoom' => 1.5,
    ])->assertSessionHasNoErrors();
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page
        ->where('profile.cover.source', 'default')->where('profile.cover.y', 65)->where('profile.cover.zoom', 1.5));
});
