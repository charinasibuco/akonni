<?php

namespace App\Models;

use Database\Factories\PostReactionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['user_id', 'type'])]
class PostReaction extends Model
{
    public const TYPES = ['love', 'happy', 'haha', 'wow', 'support'];

    /** @use HasFactory<PostReactionFactory> */
    use HasFactory;
}
