<?php

use App\Models\User;
use App\Services\AvatarVariants;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Storage;

test('profile page is displayed', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->get(route('profile.edit'));

    $response->assertOk();
});

test('profile information can be updated', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    $user->refresh();

    expect($user->name)->toBe('Test User');
    expect($user->email)->toBe('test@example.com');
    expect($user->email_verified_at)->toBeNull();
});

test('email is stored in lowercase so the user can still log in', function () {
    $user = User::factory()->create();

    $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'Test@Example.com',
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->email)->toBe('test@example.com');

    $this->post(route('logout'));

    $this->post(route('login.store'), [
        'email' => 'Test@Example.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($user);
});

test('email must be unique regardless of case', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('profile.edit'))
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'Taken@Example.com',
        ]);

    $response
        ->assertSessionHasErrors('email')
        ->assertRedirect(route('profile.edit'));
});

test('email verification status is unchanged when the email address is unchanged', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => $user->email,
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

test('user can delete their account', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->delete(route('profile.destroy'), [
            'password' => 'password',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('home'));

    $this->assertGuest();
    expect($user->fresh())->toBeNull();
});

test('deleting an account removes its uploaded profile media', function () {
    config(['filesystems.default' => 's3']);
    Storage::fake('s3');

    $user = User::factory()->create();
    $avatarPath = 'profiles/avatars/avatar.webp';
    $coverPath = 'profiles/covers/cover.webp';
    $photoPath = 'profiles/albums/'.$user->id.'/photo.webp';
    $wallpaperPath = 'profiles/wallpapers/'.str_repeat('a', 40).'.jpg';
    $audioPath = 'profile-audio/'.$user->id.'/track.mp3';

    $user->forceFill([
        'avatar_path' => $avatarPath,
        'profile_cover' => [
            'source' => 'upload',
            'path' => $coverPath,
            'x' => 50,
            'y' => 50,
        ],
    ])->save();
    $album = $user->photoAlbums()->create([
        'name' => 'Private album',
        'visibility' => 'private',
    ]);
    $album->photos()->create([
        'user_id' => $user->id,
        'path' => $photoPath,
    ]);
    $user->profileThemes()->create([
        'name' => 'Custom theme',
        'styles' => ['wallpaper_url' => '/media/wallpapers/'.basename($wallpaperPath)],
    ]);
    $playlist = $user->playlists()->create([
        'name' => 'Soundtrack',
        'is_public' => true,
    ]);
    $playlist->tracks()->create([
        'title' => 'Track',
        'url' => 'https://example.test/track.mp3',
        'audio_path' => $audioPath,
        'position' => 0,
    ]);

    $paths = [$avatarPath, ...AvatarVariants::paths($user->id, $avatarPath), $coverPath, $photoPath, $wallpaperPath, $audioPath];
    foreach ($paths as $path) {
        Storage::disk('s3')->put($path, 'private media');
    }

    $this->actingAs($user)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertRedirect(route('home'));

    $this->assertGuest();
    expect($user->fresh())->toBeNull();
    foreach ($paths as $path) {
        Storage::disk('s3')->assertMissing($path);
    }
});

test('a failed media cleanup is reported after account deletion commits', function () {
    Exceptions::fake();
    $user = User::factory()->create();
    $avatarPath = 'profiles/avatars/avatar.webp';
    $user->forceFill(['avatar_path' => $avatarPath])->save();

    $disk = Mockery::mock(FilesystemAdapter::class);
    $disk->shouldReceive('delete')->once()->with([
        $avatarPath, ...AvatarVariants::paths($user->id, $avatarPath),
    ])->andReturn(false);
    Storage::shouldReceive('disk')->once()->andReturn($disk);

    $this->actingAs($user)
        ->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertRedirect(route('home'));

    $this->assertGuest();
    expect($user->fresh())->toBeNull();
    Exceptions::assertReported(fn (RuntimeException $error) => $error->getMessage() === 'Unreferenced image cleanup failed.');
});

test('correct password must be provided to delete account', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('profile.edit'))
        ->delete(route('profile.destroy'), [
            'password' => 'wrong-password',
        ]);

    $response
        ->assertSessionHasErrors('password')
        ->assertRedirect(route('profile.edit'));

    expect($user->fresh())->not->toBeNull();
});
