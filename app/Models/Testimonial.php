<?php

namespace App\Models;

use Database\Factories\TestimonialFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['author_id', 'profile_user_id', 'body', 'prompt', 'reaction', 'image_path', 'status', 'approved_at'])]
class Testimonial extends Model
{
    public const REACTIONS = [
        'love',
        'happy',
        'haha',
        'wow',
        'support',
    ];

    public const PROMPTS = [
        'core_memory',
        'three_words',
        'how_we_met',
        'best_laugh',
        'our_song',
        'favorite_trait',
        'inside_joke',
        'future_plan',
    ];

    /** @use HasFactory<TestimonialFactory> */
    use HasFactory;

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function profileUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profile_user_id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(TestimonialComment::class)->oldest('id');
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? route('media.testimonial-image', $this) : null;
    }

    protected function casts(): array
    {
        return ['approved_at' => 'datetime'];
    }
}
