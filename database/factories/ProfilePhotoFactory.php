<?php

namespace Database\Factories;

use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProfilePhoto>
 */
class ProfilePhotoFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'photo_album_id' => PhotoAlbum::factory(),
            'user_id' => User::factory(),
            'path' => 'profiles/test/photo.webp',
            'caption' => fake()->sentence(),
        ];
    }
}
