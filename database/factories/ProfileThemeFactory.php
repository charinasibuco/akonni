<?php

namespace Database\Factories;

use App\Models\ProfileTheme;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProfileTheme>
 */
class ProfileThemeFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => fake()->words(2, true),
            'share_code' => null,
            'is_public' => false,
            'is_active' => true,
            'styles' => [
                'background' => '#f6f2ff',
                'accent' => '#7354b8',
                'text' => '#26213f',
                'font' => 'sans',
                'pattern' => 'none',
                'border' => 'soft',
                'transparency' => 100,
            ],
        ];
    }
}
