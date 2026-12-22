<?php

namespace App\Models;

use Database\Factories\ProfileThemeFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['user_id', 'name', 'share_code', 'is_public', 'is_active', 'styles'])]
class ProfileTheme extends Model
{
    public const MOTION_EFFECTS = [
        'none', 'drifting-snow', 'snowflakes', 'slow-rain', 'fast-rain', 'petals',
        'hearts', 'fireflies', 'stars', 'clouds', 'leaves', 'sparks',
    ];

    public const MOTION_DEFAULTS = [
        'motion_effect' => 'none',
        'motion_intensity' => 'gentle',
        'motion_speed' => 'normal',
    ];

    /** @use HasFactory<ProfileThemeFactory> */
    use HasFactory;

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function lovers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'profile_theme_reactions')
            ->withTimestamps();
    }

    protected function casts(): array
    {
        return ['is_public' => 'boolean', 'is_active' => 'boolean', 'styles' => 'array'];
    }
}
