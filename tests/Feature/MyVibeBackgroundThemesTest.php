<?php

use App\Models\ProfileThemePreset;
use App\Models\User;
use Database\Seeders\MyVibeBackgroundsBatchASeeder;
use Database\Seeders\MyVibeBackgroundsBatchBSeeder;
use Database\Seeders\MyVibeBackgroundsBatchCSeeder;
use Inertia\Testing\AssertableInertia as Assert;

it('seeds the ten supplied wallpapers idempotently without changing member themes', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $member = User::factory()->create();
    $preset = ProfileThemePreset::query()->where('slug', 'rock-rebel')->firstOrFail();
    $member->profileThemes()->create([
        'name' => 'My rock style',
        'styles' => [...$preset->styles, 'text' => '#ffffff'],
        'is_active' => true,
    ]);

    $this->seed(MyVibeBackgroundsBatchASeeder::class);

    expect(ProfileThemePreset::query()->count())->toBe(10)
        ->and($member->profileThemes()->where('is_active', true)->firstOrFail()->styles['text'])->toBe('#ffffff');

    foreach (ProfileThemePreset::query()->get() as $theme) {
        expect(is_file(public_path(ltrim($theme->styles['background_image'], '/'))))->toBeTrue();
    }
});

it('adds Batch B once and accepts each design in the theme editor', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $this->seed(MyVibeBackgroundsBatchBSeeder::class);
    $this->seed(MyVibeBackgroundsBatchBSeeder::class);
    $member = User::factory()->create();
    $this->actingAs($member)->get(route('profile-themes.edit'))
        ->assertInertia(fn (Assert $page) => $page->has('presets', 16));

    foreach (['broken-hearted', 'moving-on', 'in-love', 'skull-rebel', 'gothic-rose', 'moonlight-diary'] as $slug) {
        $preset = ProfileThemePreset::query()->where('slug', $slug)->firstOrFail();
        $this->post(route('profile-themes.store'), [
            'name' => $preset->name, 'styles' => $preset->styles, 'activate' => true,
        ])->assertSessionHasNoErrors()->assertRedirect(route('profile-themes.edit'));

        $active = $member->profileThemes()->where('is_active', true)->sole();
        expect($active->styles)->toMatchArray([
            'background_image' => "/images/themes/{$slug}.webp",
            'preset_slug' => $slug,
            'heading_font' => $preset->styles['heading_font'],
            'body_font' => $preset->styles['body_font'],
        ]);
    }
});

it('applies and preserves a customized theme for profile visitors', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $owner = User::factory()->create();
    $visitor = User::factory()->create();
    $preset = ProfileThemePreset::query()->where('slug', 'music-beat')->firstOrFail();

    $this->actingAs($owner)
        ->post(route('profile-themes.presets.apply', $preset->slug))
        ->assertRedirect(route('profile-themes.edit'));

    $theme = $owner->profileThemes()->where('is_active', true)->firstOrFail();
    $styles = [...$theme->styles, 'text' => '#ffffff'];

    $this->actingAs($owner)
        ->put(route('profile-themes.update', $theme), ['name' => 'My beat', 'styles' => $styles])
        ->assertSessionHasNoErrors();

    $this->actingAs($owner)
        ->post(route('profile-themes.presets.apply', $preset->slug))
        ->assertRedirect();

    expect($owner->profileThemes()->count())->toBe(1)
        ->and($owner->profileThemes()->where('is_active', true)->firstOrFail()->styles['background_image'])->toBe('/images/themes/music-beat.webp');

    $this->actingAs($visitor)
        ->get(route('profiles.show', $owner->username))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.theme.background_image', '/images/themes/music-beat.webp')
            ->where('profile.theme.text', '#ffffff'));

    $this->actingAs($owner)
        ->post(route('profile-themes.reset'))
        ->assertRedirect();

    expect($owner->profileThemes()->where('is_active', true)->count())->toBe(0)
        ->and($owner->profileThemes()->count())->toBe(1);
});

it('adds the five Batch C templates without replacing saved designs', function () {
    $this->seed(MyVibeBackgroundsBatchASeeder::class);
    $this->seed(MyVibeBackgroundsBatchBSeeder::class);
    $owner = User::factory()->create();
    $existing = $owner->profileThemes()->create(['name' => 'My saved colours', 'styles' => ['accent' => '#224466'], 'is_active' => true]);

    $this->seed(MyVibeBackgroundsBatchCSeeder::class);
    $this->seed(MyVibeBackgroundsBatchCSeeder::class);

    expect($existing->refresh()->styles)->toBe(['accent' => '#224466']);
    expect($existing->is_active)->toBeTrue();
    $this->actingAs($owner)->get(route('profile-themes.edit'))->assertInertia(fn (Assert $page) => $page->has('presets', 21));

    foreach ([
        'strawberry-daydream' => 'hearts',
        'rainy-blue-hour' => 'slow-rain',
        'nocturne-garden' => 'stars',
        'vinyl-sunset' => 'none',
        'electric-confetti' => 'sparks',
    ] as $slug => $effect) {
        $preset = ProfileThemePreset::query()->where('slug', $slug)->sole();
        expect($preset->styles['motion_effect'])->toBe($effect);
        $this->post(route('profile-themes.store'), [
            'name' => $preset->name, 'styles' => $preset->styles, 'activate' => true,
        ])->assertSessionHasNoErrors()->assertRedirect(route('profile-themes.edit'));
        $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page
            ->where('profile.theme.preset_slug', $slug)
            ->where('profile.theme.motion_effect', $effect));
    }
});
