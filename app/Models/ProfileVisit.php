<?php

namespace App\Models;

use Database\Factories\ProfileVisitFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['profile_user_id', 'visitor_user_id', 'visited_at'])]
class ProfileVisit extends Model
{
    /** @use HasFactory<ProfileVisitFactory> */
    use HasFactory;

    public $timestamps = false;

    public function profileUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profile_user_id');
    }

    public function visitorUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'visitor_user_id');
    }

    protected function casts(): array
    {
        return ['visited_at' => 'datetime'];
    }
}
