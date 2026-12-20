<?php

namespace App\Models;

use Database\Factories\ProfileThemePresetFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['slug', 'name', 'description', 'preview_image', 'background_description', 'styles', 'is_enabled'])]
class ProfileThemePreset extends Model
{
    public const WALLPAPER_SLUGS = [
        'sweet-hearts', 'lavender-diary', 'sakura-bloom', 'bubble-pop', 'dreamy-cloud',
        'kawaii-candy', 'emo-glow', 'rock-rebel', 'music-beat', 'blue-sadness',
        'broken-hearted', 'moving-on', 'in-love', 'skull-rebel', 'gothic-rose', 'moonlight-diary',
        'strawberry-daydream', 'rainy-blue-hour', 'nocturne-garden', 'vinyl-sunset', 'electric-confetti',
    ];

    public const HEADING_FONTS = ['Fredoka', 'Playfair Display', 'Nunito', 'Baloo 2', 'Quicksand', 'Instrument Sans', 'Oswald', 'Bebas Neue', 'Montserrat', 'Lora', 'Poppins', 'Cinzel', 'Cormorant Garamond', 'DM Sans', 'Sora', 'Space Grotesk'];

    public const BODY_FONTS = ['Nunito', 'Instrument Sans', 'Serif', 'Monospace', 'Lora', 'Inter', 'Barlow', 'Rajdhani', 'Quicksand'];

    /** @use HasFactory<ProfileThemePresetFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'styles' => 'array',
            'is_enabled' => 'boolean',
        ];
    }
}
