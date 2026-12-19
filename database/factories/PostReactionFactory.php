<?php

namespace Database\Factories;

use App\Models\PostReaction;
use App\Models\SocialPost;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PostReaction>
 */
class PostReactionFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'social_post_id' => SocialPost::factory(),
            'user_id' => User::factory(),
            'type' => fake()->randomElement(PostReaction::TYPES),
        ];
    }
}
