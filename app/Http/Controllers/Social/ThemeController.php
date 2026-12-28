<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\ProfileTheme;
use App\Models\ProfileThemePreset;
use App\Services\ImageLifecycle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ThemeController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('social/customize', [
            'themes' => $request->user()->profileThemes()
                ->latest('id')
                ->get(['id', 'name', 'share_code', 'is_public', 'is_active', 'styles']),
            'presets' => ProfileThemePreset::query()
                ->where('is_enabled', true)
                ->orderBy('id')
                ->get(['slug', 'name', 'description', 'preview_image', 'background_description', 'styles']),
            'defaults' => $this->defaultStyles(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        return $this->saveTheme($request);
    }

    public function update(Request $request, ProfileTheme $profileTheme): RedirectResponse
    {
        abort_unless($profileTheme->user_id === $request->user()->id, 403);

        return $this->saveTheme($request, $profileTheme);
    }

    private function saveTheme(Request $request, ?ProfileTheme $theme = null): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'activate' => ['sometimes', 'boolean'],
            'wallpaper' => ['sometimes', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=8192,max_height=8192'],
            'remove_wallpaper' => ['sometimes', 'boolean'],
            ...$this->styleRules(),
        ]);
        $styles = $this->normalizeStyles($validated['styles']);
        $activate = $request->boolean('activate', true);
        $previous = $theme?->styles['wallpaper_url'] ?? null;
        $themeId = $theme?->id;
        $url = $request->boolean('remove_wallpaper') ? null : $previous;

        try {
            if ($request->hasFile('wallpaper')) {
                $file = $request->file('wallpaper');
                $path = 'profiles/wallpapers/'.$file->hashName();
                ImageLifecycle::write($path, $file->get());
                $url = route('media.wallpaper', basename($path), false);
            }
            if ($url) {
                $styles['wallpaper_url'] = $url;
            }
            DB::transaction(function () use ($request, $theme, $validated, $styles, $activate, $previous, &$themeId): void {
                $record = $theme
                    ? $request->user()->profileThemes()->lockForUpdate()->findOrFail($theme->id)
                    : $request->user()->profileThemes()->make();
                if (($record->styles['wallpaper_url'] ?? null) !== $previous) {
                    throw ValidationException::withMessages(['wallpaper' => 'The wallpaper changed. Reopen the theme and try again.']);
                }
                $active = $activate || $record->is_active;
                if ($activate) {
                    $request->user()->profileThemes()->where('is_active', true)->when($theme, fn ($query) => $query->whereKeyNot($theme->id))->update(['is_active' => false]);
                }
                if (! $record->fill(['name' => $validated['name'], 'styles' => $styles, 'is_active' => $active])->save()) {
                    throw new \RuntimeException('The theme could not be saved.');
                }
                $themeId = $record->id;
            });
        } catch (\Throwable $error) {
            if (isset($path)) {
                ImageLifecycle::release([$path], themeId: $themeId);
            }
            throw $error;
        }

        if ($previous && $previous !== $url) {
            DB::afterCommit(fn () => ImageLifecycle::release(['profiles/wallpapers/'.basename($previous)], themeId: $themeId));
        }

        return to_route('profile-themes.edit');
    }

    public function activate(Request $request, ProfileTheme $profileTheme): RedirectResponse
    {
        abort_unless($profileTheme->user_id === $request->user()->id, 403);

        DB::transaction(function () use ($request, $profileTheme): void {
            $request->user()->profileThemes()->where('is_active', true)->update(['is_active' => false]);
            $request->user()->profileThemes()->whereKey($profileTheme->id)->update(['is_active' => true]);
        });

        return to_route('profile-themes.edit');
    }

    public function applyPreset(Request $request, ProfileThemePreset $profileThemePreset): RedirectResponse
    {
        abort_unless($profileThemePreset->is_enabled, 404);

        DB::transaction(function () use ($request, $profileThemePreset): void {
            $user = $request->user();
            $styles = [...$profileThemePreset->styles, 'preset_slug' => $profileThemePreset->slug];
            $savedTheme = $user->profileThemes()
                ->where('styles->preset_slug', $profileThemePreset->slug)
                ->get()
                ->first(fn (ProfileTheme $theme): bool => array_key_exists('background_image', $theme->styles));

            $user->profileThemes()->where('is_active', true)->update(['is_active' => false]);

            if ($savedTheme) {
                $user->profileThemes()->whereKey($savedTheme->id)->update(['is_active' => true]);
            } else {
                $user->profileThemes()->create([
                    'name' => $profileThemePreset->name,
                    'styles' => $styles,
                    'is_active' => true,
                ]);
            }
        });

        return to_route('profile-themes.edit');
    }

    public function reset(Request $request): RedirectResponse
    {
        $request->user()->profileThemes()
            ->where('is_active', true)
            ->update(['is_active' => false]);

        return to_route('profile-themes.edit');
    }

    public function share(Request $request, ProfileTheme $profileTheme): RedirectResponse
    {
        abort_unless($profileTheme->user_id === $request->user()->id, 403);

        $profileTheme->update([
            'share_code' => Str::random(24),
            'is_public' => true,
        ]);

        return back();
    }

    public function destroy(Request $request, ProfileTheme $profileTheme): RedirectResponse
    {
        abort_unless($profileTheme->user_id === $request->user()->id, 403);

        DB::transaction(function () use ($request, $profileTheme): void {
            $current = $request->user()->profileThemes()->lockForUpdate()->findOrFail($profileTheme->id);
            if ($current->delete() && ($url = $current->styles['wallpaper_url'] ?? null)) {
                DB::afterCommit(fn () => ImageLifecycle::release(['profiles/wallpapers/'.basename($url)], themeId: $current->id));
            }
        });

        return to_route('profile-themes.edit');
    }

    public function show(string $shareCode): Response
    {
        $theme = ProfileTheme::query()
            ->with('user:id,name,username,avatar_path')
            ->where('share_code', $shareCode)
            ->where('is_public', true)
            ->firstOrFail();

        return Inertia::render('social/shared-theme', [
            'theme' => [
                'name' => $theme->name,
                'styles' => $this->sharedStyles($theme),
                'author' => [
                    'name' => $theme->user->name,
                    'avatarUrl' => $theme->user->avatarUrl(),
                    'username' => $theme->user->username,
                ],
            ],
        ]);
    }

    public function apply(Request $request, string $shareCode): RedirectResponse
    {
        $theme = ProfileTheme::query()
            ->where('share_code', $shareCode)
            ->where('is_public', true)
            ->firstOrFail();

        DB::transaction(function () use ($request, $theme): void {
            $user = $request->user();
            $activeTheme = $user->profileThemes()->where('is_active', true)->first();

            if (isset($activeTheme->styles['wallpaper_url'])) {
                $activeTheme->update(['is_active' => false]);
                $activeTheme = null;
            }
            if ($activeTheme) {
                $activeTheme->update([
                    'name' => 'Copy of '.$theme->name,
                    'styles' => $this->sharedStyles($theme),
                ]);

                return;
            }

            $user->profileThemes()->create([
                'name' => 'Copy of '.$theme->name,
                'styles' => $this->sharedStyles($theme),
                'is_active' => true,
            ]);
        });

        return to_route('profile-themes.edit');
    }

    /** @return array<string, mixed> */
    private function sharedStyles(ProfileTheme $theme): array
    {
        return array_filter($theme->styles, fn (string $key): bool => ! str_starts_with($key, 'wallpaper_'), ARRAY_FILTER_USE_KEY);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function styleRules(): array
    {
        return [
            'styles' => ['required', 'array:background,background_image,wallpaper_x,wallpaper_y,wallpaper_zoom,wallpaper_mobile_x,wallpaper_mobile_y,wallpaper_mobile_zoom,motion_effect,motion_intensity,motion_speed,appearance,accent,text,muted_text,font,heading_font,body_font,primary,primary_hover,panel,panel_border,button_background,button_text,button_radius,button_weight,button_gradient,secondary_background,secondary_text,secondary_border,input_background,input_text,focus_ring,link,pattern,border,transparency,panel_radius,border_width,panel_shadow,preset_slug'],
            'styles.wallpaper_x' => ['sometimes', 'integer', 'between:0,100'],
            'styles.wallpaper_y' => ['sometimes', 'integer', 'between:0,100'],
            'styles.wallpaper_zoom' => ['sometimes', 'integer', 'between:100,300'],
            'styles.wallpaper_mobile_x' => ['sometimes', 'integer', 'between:0,100'],
            'styles.wallpaper_mobile_y' => ['sometimes', 'integer', 'between:0,100'],
            'styles.wallpaper_mobile_zoom' => ['sometimes', 'integer', 'between:100,300'],
            'styles.background' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.accent' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.text' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.font' => ['required', 'in:sans,serif,mono'],
            'styles.heading_font' => ['required', Rule::in(ProfileThemePreset::HEADING_FONTS)],
            'styles.body_font' => ['required', Rule::in(ProfileThemePreset::BODY_FONTS)],
            'styles.background_image' => ['nullable', Rule::in(array_map(fn (string $slug): string => '/images/themes/'.$slug.'.webp', ProfileThemePreset::WALLPAPER_SLUGS))],
            'styles.motion_effect' => ['sometimes', 'required', 'string', Rule::in(ProfileTheme::MOTION_EFFECTS)],
            'styles.motion_intensity' => ['sometimes', 'required', 'string', 'in:gentle,full'],
            'styles.motion_speed' => ['sometimes', 'required', 'string', 'in:slow,normal,fast'],
            'styles.appearance' => ['nullable', 'in:light,dark'],
            'styles.muted_text' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.primary_hover' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.input_background' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.input_text' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.focus_ring' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.secondary_background' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.secondary_text' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.secondary_border' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.button_radius' => ['nullable', 'integer', 'between:4,999'],
            'styles.button_weight' => ['nullable', 'integer', 'in:500,600,700'],
            'styles.button_gradient' => ['nullable', 'in:dreamy-cloud,music-beat,moving-on,in-love'],
            'styles.panel_shadow' => ['nullable', 'in:soft,dark,glow,industrial'],
            'styles.primary' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.panel' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.panel_border' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.button_background' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.button_text' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.link' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'styles.pattern' => ['required', 'in:none,stars,grid,hearts,floral,sparkles,checker,lavender,sakura,bubbles,clouds,candy'],
            'styles.border' => ['required', 'in:soft,solid,dashed'],
            'styles.transparency' => ['required', 'integer', 'between:55,100'],
            'styles.panel_radius' => ['required', 'integer', 'between:4,32'],
            'styles.border_width' => ['required', 'integer', 'between:1,3'],
            'styles.preset_slug' => ['nullable', Rule::in(ProfileThemePreset::WALLPAPER_SLUGS)],
        ];
    }

    /**
     * @param  array<string, mixed>  $styles
     * @return array<string, mixed>
     */
    private function normalizeStyles(array $styles): array
    {
        foreach (['wallpaper_x', 'wallpaper_y', 'wallpaper_zoom', 'wallpaper_mobile_x', 'wallpaper_mobile_y', 'wallpaper_mobile_zoom', 'transparency', 'panel_radius', 'border_width', 'button_radius', 'button_weight'] as $key) {
            if (isset($styles[$key])) {
                $styles[$key] = (int) $styles[$key];
            }
        }

        return $styles + ProfileTheme::MOTION_DEFAULTS;
    }

    /**
     * @return array<string, string|int|null>
     */
    private function defaultStyles(): array
    {
        return [
            ...ProfileTheme::MOTION_DEFAULTS,
            'background' => '#f6f2ff',
            'accent' => '#7354b8',
            'text' => '#26213f',
            'font' => 'sans',
            'heading_font' => 'Instrument Sans',
            'body_font' => 'Nunito',
            'primary' => '#7354b8',
            'panel' => '#ffffff',
            'panel_border' => '#e0e7ff',
            'button_background' => '#514a88',
            'button_text' => '#ffffff',
            'link' => '#514a88',
            'pattern' => 'none',
            'border' => 'soft',
            'transparency' => 100,
            'panel_radius' => 24,
            'border_width' => 1,
            'preset_slug' => null,
        ];
    }
}
