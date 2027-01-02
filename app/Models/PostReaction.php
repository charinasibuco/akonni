<?php

namespace App\Models;

use Database\Factories\PostReactionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['user_id', 'type'])]
class PostReaction extends Model
{
    public const LEGACY_TYPES = ['love', 'happy', 'haha', 'wow', 'support'];

    public const TYPES = [...self::LEGACY_TYPES, 'sad', 'cry', 'angry'];

    /** @use HasFactory<PostReactionFactory> */
    use HasFactory;
}
