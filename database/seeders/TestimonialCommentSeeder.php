<?php

namespace Database\Seeders;

use App\Models\TestimonialComment;
use Illuminate\Database\Seeder;

class TestimonialCommentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $comment = TestimonialComment::factory()->create();
        TestimonialComment::factory()->create([
            'testimonial_id' => $comment->testimonial_id,
            'user_id' => $comment->testimonial->author_id,
        ]);
    }
}
