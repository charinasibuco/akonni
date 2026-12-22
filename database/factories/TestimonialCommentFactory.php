<?php

namespace Database\Factories;

use App\Models\Testimonial;
use App\Models\TestimonialComment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TestimonialComment>
 */
class TestimonialCommentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'testimonial_id' => Testimonial::factory(),
            'user_id' => fn (array $attributes) => Testimonial::findOrFail($attributes['testimonial_id'])->profile_user_id,
            'body' => fake()->sentence(),
        ];
    }
}
