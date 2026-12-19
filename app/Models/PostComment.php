<?php

namespace App\Models;

use Database\Factories\PostCommentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

#[Fillable(['user_id', 'parent_id', 'body', 'image_path'])]
class PostComment extends Model
{
    /** @use HasFactory<PostCommentFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::deleted(function (PostComment $comment): void {
            if ($comment->image_path) {
                Storage::disk()->delete($comment->image_path);
            }
        });
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? route('media.comment-image', [$this->social_post_id, $this->id]) : null;
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function post(): BelongsTo
    {
        return $this->belongsTo(SocialPost::class, 'social_post_id');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function reactors(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'comment_reactions')->withPivot('type')->withTimestamps();
    }

    public function replies(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }
}
