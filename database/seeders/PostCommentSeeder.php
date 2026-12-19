<?php

namespace Database\Seeders;

use App\Models\PostComment;
use Illuminate\Database\Seeder;

class PostCommentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $comment = PostComment::factory()->create();
        PostComment::factory()->count(2)->create(['social_post_id' => $comment->social_post_id, 'parent_id' => $comment->id]);
    }
}
