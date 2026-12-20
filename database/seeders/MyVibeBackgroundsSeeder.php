<?php

namespace Database\Seeders;

use App\Models\ProfileThemePreset;
use Illuminate\Database\Seeder;

abstract class MyVibeBackgroundsSeeder extends Seeder
{
    protected function importPresets(string $filename): void
    {
        $themes = json_decode(
            file_get_contents(database_path('seeders/'.$filename)),
            true,
            flags: JSON_THROW_ON_ERROR,
        );

        foreach ($themes as $theme) {
            $colors = $theme['colors'];
            $panel = $theme['panel'];
            $button = $theme['button'];
            $slug = $theme['slug'];

            ProfileThemePreset::query()->updateOrCreate(['slug' => $slug], [
                'name' => $theme['name'],
                'description' => $theme['description'],
                'preview_image' => ltrim($theme['background']['suggested_public_url'], '/'),
                'background_description' => $theme['style_notes'],
                'is_enabled' => true,
                'styles' => [
                    'preset_slug' => $slug,
                    'background' => $theme['background']['color'],
                    'background_image' => $theme['background']['suggested_public_url'],
                    'appearance' => $theme['appearance'],
                    'font' => $theme['fonts']['body'] === 'Lora' ? 'serif' : 'sans',
                    'heading_font' => $theme['fonts']['heading'],
                    'body_font' => $theme['fonts']['body'],
                    'text' => $colors['text'],
                    'muted_text' => $colors['muted_text'],
                    'primary' => $colors['primary'],
                    'primary_hover' => $colors['primary_hover'],
                    'accent' => $colors['accent'],
                    'link' => $colors['link'],
                    'focus_ring' => $colors['focus_ring'],
                    'panel' => $colors['surface'],
                    'panel_border' => $colors['border'],
                    'input_background' => $colors['input_background'],
                    'input_text' => $colors['input_text'],
                    'button_background' => $button['background'],
                    'button_text' => $button['text'],
                    'button_radius' => $button['radius_px'],
                    'button_weight' => $button['font_weight'],
                    'secondary_background' => $button['secondary_background'],
                    'secondary_text' => $button['secondary_text'],
                    'secondary_border' => $button['secondary_border'],
                    'button_gradient' => isset($button['gradient']) ? $slug : null,
                    'panel_radius' => $panel['radius_px'],
                    'border_width' => $panel['border_width_px'],
                    'transparency' => (int) round($panel['opacity'] * 100),
                    'panel_shadow' => $panel['shadow_style'] ?? match ($slug) {
                        'rock-rebel' => 'industrial',
                        'emo-glow', 'music-beat' => 'glow',
                        'blue-sadness' => 'dark',
                        default => 'soft',
                    },
                    ...isset($theme['motion_effect']) ? [
                        'motion_effect' => $theme['motion_effect'],
                        'motion_intensity' => 'gentle',
                        'motion_speed' => 'normal',
                    ] : [],
                    'pattern' => 'none',
                    'border' => 'solid',
                ],
            ]);
        }
    }
}
