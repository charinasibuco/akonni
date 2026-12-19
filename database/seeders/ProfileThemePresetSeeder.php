<?php

namespace Database\Seeders;

use App\Models\ProfileThemePreset;
use Illuminate\Database\Seeder;

class ProfileThemePresetSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ($this->presets() as $preset) {
            ProfileThemePreset::query()->updateOrCreate(
                ['slug' => $preset['slug']],
                $preset,
            );
        }
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function presets(): array
    {
        return [
            [
                'slug' => 'sweet-hearts',
                'name' => 'Sweet Hearts',
                'description' => 'Romantic, sweet and affectionate',
                'preview_image' => 'images/theme-previews/sweet-hearts.webp',
                'background_description' => 'Repeating small pink hearts over a soft blush background.',
                'styles' => [
                    'background' => '#ffc1dc', 'accent' => '#ff87b2', 'text' => '#6b2143',
                    'font' => 'sans', 'heading_font' => 'Fredoka', 'body_font' => 'Nunito',
                    'primary' => '#b91c65', 'panel' => '#fff5fa', 'panel_border' => '#ffb6d2',
                    'button_background' => '#b91c65', 'button_text' => '#ffffff', 'link' => '#b91c65',
                    'pattern' => 'hearts', 'border' => 'soft', 'transparency' => 96,
                    'panel_radius' => 18, 'border_width' => 1, 'preset_slug' => 'sweet-hearts',
                ],
                'is_enabled' => true,
            ],
            [
                'slug' => 'lavender-diary',
                'name' => 'Lavender Diary',
                'description' => 'Elegant, thoughtful and nostalgic',
                'preview_image' => 'images/theme-previews/lavender-diary.webp',
                'background_description' => 'Lavender paper texture with delicate lavender sprigs and scrapbook details.',
                'styles' => [
                    'background' => '#ece4ff', 'accent' => '#b89ce4', 'text' => '#443064',
                    'font' => 'serif', 'heading_font' => 'Playfair Display', 'body_font' => 'Nunito',
                    'primary' => '#6940a3', 'panel' => '#faf6ff', 'panel_border' => '#d8ccff',
                    'button_background' => '#6940a3', 'button_text' => '#ffffff', 'link' => '#6940a3',
                    'pattern' => 'lavender', 'border' => 'soft', 'transparency' => 96,
                    'panel_radius' => 14, 'border_width' => 1, 'preset_slug' => 'lavender-diary',
                ],
                'is_enabled' => true,
            ],
            [
                'slug' => 'sakura-bloom',
                'name' => 'Sakura Bloom',
                'description' => 'Floral, graceful and peaceful',
                'preview_image' => 'images/theme-previews/sakura-bloom.webp',
                'background_description' => 'Blush pink with cherry blossom branches and drifting petals.',
                'styles' => [
                    'background' => '#fff0f5', 'accent' => '#e66b98', 'text' => '#65334e',
                    'font' => 'sans', 'heading_font' => 'Nunito', 'body_font' => 'Nunito',
                    'primary' => '#a82e61', 'panel' => '#fff8fb', 'panel_border' => '#f6bfd3',
                    'button_background' => '#a82e61', 'button_text' => '#ffffff', 'link' => '#a82e61',
                    'pattern' => 'sakura', 'border' => 'soft', 'transparency' => 96,
                    'panel_radius' => 16, 'border_width' => 1, 'preset_slug' => 'sakura-bloom',
                ],
                'is_enabled' => true,
            ],
            [
                'slug' => 'bubble-pop',
                'name' => 'Bubble Pop',
                'description' => 'Energetic, cheerful and outgoing',
                'preview_image' => 'images/theme-previews/bubble-pop.webp',
                'background_description' => 'Mint backdrop with iridescent bubbles in pink, cyan and yellow.',
                'styles' => [
                    'background' => '#bdf9ef', 'accent' => '#20cbb9', 'text' => '#3d2752',
                    'font' => 'sans', 'heading_font' => 'Baloo 2', 'body_font' => 'Nunito',
                    'primary' => '#a91871', 'panel' => '#f4fffd', 'panel_border' => '#a3e6e1',
                    'button_background' => '#a91871', 'button_text' => '#ffffff', 'link' => '#a91871',
                    'pattern' => 'bubbles', 'border' => 'soft', 'transparency' => 96,
                    'panel_radius' => 22, 'border_width' => 1, 'preset_slug' => 'bubble-pop',
                ],
                'is_enabled' => true,
            ],
            [
                'slug' => 'dreamy-cloud',
                'name' => 'Dreamy Cloud',
                'description' => 'Calm, imaginative and dreamy',
                'preview_image' => 'images/theme-previews/dreamy-cloud.webp',
                'background_description' => 'Soft sky blue with fluffy white clouds, subtle stars and pastel rainbow accents.',
                'styles' => [
                    'background' => '#dff4ff', 'accent' => '#b89cff', 'text' => '#304773',
                    'font' => 'sans', 'heading_font' => 'Quicksand', 'body_font' => 'Nunito',
                    'primary' => '#2855ac', 'panel' => '#f5faff', 'panel_border' => '#c9e8ff',
                    'button_background' => '#2855ac', 'button_text' => '#ffffff', 'link' => '#2855ac',
                    'pattern' => 'clouds', 'border' => 'soft', 'transparency' => 96,
                    'panel_radius' => 20, 'border_width' => 1, 'preset_slug' => 'dreamy-cloud',
                ],
                'is_enabled' => true,
            ],
            [
                'slug' => 'kawaii-candy',
                'name' => 'Kawaii Candy',
                'description' => 'Cute, colourful and playful',
                'preview_image' => 'images/theme-previews/kawaii-candy.webp',
                'background_description' => 'Pastel diagonal stripes with candy, stars and hearts.',
                'styles' => [
                    'background' => '#ffe4f5', 'accent' => '#8de7ff', 'text' => '#543363',
                    'font' => 'sans', 'heading_font' => 'Fredoka', 'body_font' => 'Nunito',
                    'primary' => '#b51a70', 'panel' => '#fff9fd', 'panel_border' => '#ffd2ec',
                    'button_background' => '#b51a70', 'button_text' => '#ffffff', 'link' => '#b51a70',
                    'pattern' => 'candy', 'border' => 'soft', 'transparency' => 96,
                    'panel_radius' => 24, 'border_width' => 1, 'preset_slug' => 'kawaii-candy',
                ],
                'is_enabled' => true,
            ],
        ];
    }
}
