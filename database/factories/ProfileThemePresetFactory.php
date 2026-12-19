<?php

namespace Database\Factories;

use App\Models\ProfileThemePreset;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProfileThemePreset>
 */
class ProfileThemePresetFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'slug' => fake()->unique()->slug(2),
            'name' => fake()->words(2, true),
            'description' => fake()->sentence(8),
            'preview_image' => 'images/theme-previews/sweet-hearts.webp',
            'background_description' => fake()->sentence(),
            'styles' => [
                'background' => '#ffc1dc',
                'accent' => '#ff87b2',
                'text' => '#6b2143',
                'font' => 'sans',
                'heading_font' => 'Fredoka',
                'body_font' => 'Nunito',
                'panel' => '#fff5fa',
                'panel_border' => '#ffb6d2',
                'primary' => '#b91c65',
                'button_text' => '#ffffff',
                'link' => '#b91c65',
                'pattern' => 'hearts',
                'border' => 'soft',
                'transparency' => 96,
                'panel_radius' => 18,
                'border_width' => 1,
                'preset_slug' => 'sweet-hearts',
            ],
            'is_enabled' => true,
        ];
    }
}
