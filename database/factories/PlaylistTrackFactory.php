<?php

namespace Database\Factories;

use App\Models\Playlist;
use App\Models\PlaylistTrack;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PlaylistTrack>
 */
class PlaylistTrackFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'playlist_id' => Playlist::factory(),
            'title' => fake()->sentence(3),
            'artist' => fake()->name(),
            'url' => 'https://cdn.example.test/audio.mp3',
            'position' => fake()->numberBetween(0, 20),
        ];
    }
}
