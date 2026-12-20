<?php

use App\Models\ProfileTheme;
use App\Models\ProfileThemePreset;
use App\Models\User;
use Database\Seeders\MyVibeBackgroundsBatchASeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('previews the signed-in profile through the real profile page without recording activity', function () {
    $owner = User::factory()->create(['bio' => 'A day by the sea', 'last_active_at' => null]);
    $other = User::factory()->create();
    $url = route('profiles.preview', ['user' => $other->username]);

    $this->get($url)->assertRedirect(route('login'))->assertHeaderMissing('Content-Security-Policy');
    $this->actingAs($owner)->get($url)
        ->assertHeader('Content-Security-Policy', "frame-ancestors 'self'")
        ->assertInertia(fn (Assert $page) => $page
            ->component('profiles/show')
            ->where('isOwner', true)
            ->where('previewing', true)
            ->where('profile.id', $owner->id)
            ->where('profile.bio', 'A day by the sea'));
    expect($owner->fresh()->last_active_at)->toBeNull();

    $this->get(route('profiles.show', $owner->username))
        ->assertHeaderMissing('Content-Security-Policy')
        ->assertInertia(fn (Assert $page) => $page->where('previewing', false));
});

it('shares the active design across pages and keeps profile themes separate', function () {
    $member = User::factory()->create();
    $other = User::factory()->create();
    $member->profileThemes()->create(['name' => 'Ocean', 'styles' => ['accent' => '#126789'], 'is_active' => true]);
    $member->profileThemes()->create(['name' => 'Draft', 'styles' => ['accent' => '#abcdef'], 'is_active' => false]);
    $other->profileThemes()->create(['name' => 'Forest', 'styles' => ['accent' => '#245234'], 'is_active' => true]);

    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('activeTheme', null));
    $this->actingAs($member);
    foreach (['home', 'friends.index', 'messages.index', 'profile.edit', 'profile-themes.edit'] as $route) {
        $this->get(route($route))->assertInertia(fn (Assert $page) => $page
            ->where('activeTheme.styles.accent', '#126789')
            ->missing('activeTheme.share_code'));
    }

    $this->get(route('profiles.show', $other->username))->assertInertia(fn (Assert $page) => $page
        ->where('profile.theme.accent', '#245234')
        ->where('activeTheme', null));
    $this->post(route('profile-themes.reset'))->assertRedirect();
    $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page->where('activeTheme', null));
});

it('validates motion settings and keeps saved themes independent of template suggestions', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $owner = User::factory()->create();
    $preset = ProfileThemePreset::query()->where('slug', 'sakura-bloom')->firstOrFail();
    $styles = $preset->styles;
    $preset->update(['styles' => [...$styles, 'motion_effect' => 'petals', 'motion_speed' => 'slow']]);
    $this->actingAs($owner)->get(route('profile-themes.edit'))->assertInertia(fn (Assert $page) => $page
        ->where('defaults.motion_effect', 'none')
        ->where('presets', fn ($presets): bool => $presets->firstWhere('slug', 'sakura-bloom')['styles']['motion_effect'] === 'petals'));
    $this->post(route('profile-themes.store'), ['name' => 'Old settings', 'styles' => $styles])->assertSessionHasNoErrors();
    $theme = $owner->profileThemes()->sole();
    expect($theme->styles)->toMatchArray(['motion_effect' => 'none', 'motion_intensity' => 'gentle', 'motion_speed' => 'normal']);
    $url = route('profile-themes.update', $theme);
    $this->put($url, ['name' => 'Invalid', 'styles' => [...$styles, 'motion_effect' => 'script', 'motion_intensity' => 'extreme', 'motion_speed' => 999]])
        ->assertSessionHasErrors(['styles.motion_effect', 'styles.motion_intensity', 'styles.motion_speed']);
    foreach (ProfileTheme::MOTION_EFFECTS as $effect) {
        $this->put($url, ['name' => 'Motion', 'styles' => [...$styles, 'motion_effect' => $effect, 'motion_intensity' => 'full', 'motion_speed' => 'fast']])
            ->assertSessionHasNoErrors();
        expect($theme->fresh()->styles['motion_effect'])->toBe($effect);
    }
    $this->get(route('profiles.preview'))->assertInertia(fn (Assert $page) => $page
        ->where('profile.theme.motion_effect', 'sparks')->where('profile.theme.motion_intensity', 'full'));
    $this->actingAs(User::factory()->create())->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page->where('profile.theme.motion_effect', 'sparks')->where('profile.theme.motion_speed', 'fast'));
});

it('saves and edits a theme without activating it until requested', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $owner = User::factory()->create();
    $visitor = User::factory()->create();
    $preset = ProfileThemePreset::query()->where('slug', 'lavender-diary')->firstOrFail();
    $original = $owner->profileThemes()->create([
        'name' => 'Original',
        'styles' => $preset->styles,
        'is_active' => true,
    ]);
    $styles = [...$preset->styles, 'link' => '#663399', 'transparency' => 72];

    $this->actingAs($owner)
        ->post(route('profile-themes.store'), ['name' => 'Lavender notes', 'styles' => $styles, 'activate' => false])
        ->assertRedirect(route('profile-themes.edit'))
        ->assertSessionHasNoErrors();

    $theme = $owner->profileThemes()->where('name', 'Lavender notes')->firstOrFail();
    expect($theme->is_active)->toBeFalse()
        ->and($original->fresh()->is_active)->toBeTrue();

    $this->actingAs($owner)->get(route('profile-themes.edit'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('themes.0.id', $theme->id)
            ->where('themes.0.styles.transparency', 72)
            ->where('activeTheme.id', $original->id));

    $edited = [...$styles, 'text' => '#332244', 'transparency' => 65];
    $this->actingAs($owner)
        ->put(route('profile-themes.update', $theme), ['name' => 'Edited diary', 'styles' => $edited, 'activate' => false])
        ->assertSessionHasNoErrors();

    expect($theme->fresh()->styles['transparency'])->toBe(65)
        ->and($original->fresh()->is_active)->toBeTrue();

    $this->actingAs($owner)->post(route('profile-themes.activate', $theme))
        ->assertRedirect(route('profile-themes.edit'));

    expect($theme->fresh()->is_active)->toBeTrue()
        ->and($original->fresh()->is_active)->toBeFalse();

    $this->actingAs($visitor)->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.theme.background_image', '/images/themes/lavender-diary.webp')
            ->where('profile.theme.text', '#332244')
            ->where('profile.theme.transparency', 65));

    $this->actingAs($owner)->delete(route('profile-themes.destroy', $theme))
        ->assertRedirect(route('profile-themes.edit'));

    expect($owner->profileThemes()->where('is_active', true)->exists())->toBeFalse()
        ->and($owner->profileThemes()->count())->toBe(1);

    $this->actingAs($visitor)->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page->where('profile.theme', null));
});

it('shows only the member’s saved themes and keeps other members’ themes unchanged', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $preset = ProfileThemePreset::query()->firstOrFail();
    $theme = $owner->profileThemes()->create(['name' => 'Private draft', 'styles' => $preset->styles]);

    $this->actingAs($other)->get(route('profile-themes.edit'))
        ->assertInertia(fn (Assert $page) => $page->has('themes', 0));
    $this->actingAs($other)->post(route('profile-themes.activate', $theme))->assertForbidden();
    $this->actingAs($other)->delete(route('profile-themes.destroy', $theme))->assertForbidden();
    $this->actingAs($other)->put(route('profile-themes.update', $theme), [
        'name' => 'Changed', 'styles' => $preset->styles, 'activate' => false,
    ])->assertForbidden();

    expect($theme->fresh()->name)->toBe('Private draft')
        ->and($theme->fresh()->is_active)->toBeFalse();
});

it('protects personal wallpapers, keeps independent crops and excludes photos from shares', function () {
    Storage::fake('local');
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $owner = User::factory()->create(['profile_is_private' => false]);
    $visitor = User::factory()->create();
    $styles = [...ProfileThemePreset::query()->firstOrFail()->styles, 'wallpaper_x' => '25', 'wallpaper_mobile_zoom' => '180'];
    $data = ['name' => 'Personal', 'styles' => $styles];
    $this->actingAs($owner)->post(route('profile-themes.store'), [...$data, 'activate' => false, 'wallpaper' => UploadedFile::fake()->image('photo.jpg')])->assertSessionHasNoErrors();
    $theme = $owner->profileThemes()->firstOrFail();
    $url = $theme->styles['wallpaper_url'];
    expect($theme->styles)->toMatchArray(['wallpaper_x' => 25, 'wallpaper_mobile_zoom' => 180]);
    $this->get($url)->assertOk();
    $this->actingAs($visitor)->get($url)->assertNotFound();
    $this->put(route('profile-themes.update', $theme), [...$data, 'remove_wallpaper' => true])->assertForbidden();
    $this->actingAs($owner)->post(route('profile-themes.activate', $theme))->assertRedirect();
    $this->post(route('profile-themes.share', $theme))->assertRedirect();
    $code = $theme->fresh()->share_code;
    $this->actingAs($visitor)->get($url)->assertOk();
    $owner->update(['profile_is_private' => true]);
    $this->get($url)->assertNotFound();
    $this->get(route('themes.show', $code))->assertInertia(fn (Assert $page) => $page->missing('theme.styles.wallpaper_url')->missing('theme.styles.wallpaper_x'));
    $this->post(route('themes.apply', $code))->assertRedirect();
    expect($visitor->profileThemes()->firstOrFail()->styles)->not->toHaveKey('wallpaper_url');
    $update = route('profile-themes.update', $theme);
    $this->actingAs($owner)->put($update, $data)->assertSessionHasNoErrors();
    expect($theme->fresh()->styles['wallpaper_url'])->toBe($url);
    $this->post($update, [...$data, '_method' => 'put', 'wallpaper' => UploadedFile::fake()->image('other.png')])->assertSessionHasNoErrors();
    Storage::disk('local')->assertMissing('profiles/wallpapers/'.basename($url));
    $this->put($update, [...$data, 'remove_wallpaper' => true])->assertSessionHasNoErrors();
    expect($theme->fresh()->styles)->not->toHaveKey('wallpaper_url');
    expect(Storage::disk('local')->allFiles('profiles/wallpapers'))->toBeEmpty();
});

it('rejects unsafe wallpaper sources, invalid images and out of range crops', function () {
    Storage::fake('local');
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $styles = ProfileThemePreset::query()->firstOrFail()->styles;
    $this->actingAs(User::factory()->create());
    $this->post(route('profile-themes.store'), ['name' => 'Bad', 'styles' => [...$styles, 'wallpaper_url' => '/media/wallpapers/other.jpg', 'wallpaper_y' => -1, 'wallpaper_mobile_zoom' => 301], 'wallpaper' => UploadedFile::fake()->create('file.txt', 1, 'text/plain')])
        ->assertSessionHasErrors(['styles', 'styles.wallpaper_y', 'styles.wallpaper_mobile_zoom', 'wallpaper']);
    expect(Storage::disk('local')->allFiles('profiles/wallpapers'))->toBeEmpty();
});
