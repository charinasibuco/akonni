<?php

namespace App\Models;

use Database\Factories\SocialPostFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

#[Fillable(['user_id', 'profile_user_id', 'kind', 'visibility', 'body', 'approved_at', 'image_path', 'extra_image_paths'])]
class SocialPost extends Model
{
    /** @use HasFactory<SocialPostFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::deleting(function (SocialPost $post): void {
            $paths = $post->comments()->whereNotNull('image_path')->pluck('image_path');
            $paths = $paths->merge($post->imagePaths());
            if ($paths->isNotEmpty()) {
                Storage::disk()->delete($paths->all());
            }
        });
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? route('media.post-image', $this) : null;
    }

    /** @return list<string> */
    public function imagePaths(): array
    {
        return $this->image_path ? [$this->image_path, ...($this->extra_image_paths ?? [])] : [];
    }

    /** @return list<string> */
    public function imageUrls(): array
    {
        return array_map(fn (int $index): string => $index === 0
            ? route('media.post-image', $this)
            : route('media.post-image', [$this, $index]), array_keys($this->imagePaths()));
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function profileUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profile_user_id');
    }

    /** @return HasMany<PostComment, $this> */
    public function comments(): HasMany
    {
        return $this->hasMany(PostComment::class);
    }

    /** @return HasMany<PostReaction, $this> */
    public function reactions(): HasMany
    {
        return $this->hasMany(PostReaction::class);
    }

    protected function casts(): array
    {
        return ['approved_at' => 'datetime', 'extra_image_paths' => 'array'];
    }
}
