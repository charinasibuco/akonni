<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['sender_id', 'recipient_id', 'question_id', 'answer', 'is_anonymous', 'status', 'visibility', 'reaction'])]
class SlamBookEntry extends Model
{
    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_id');
    }

    public function question(): BelongsTo
    {
        return $this->belongsTo(SlamBookQuestion::class, 'question_id');
    }

    protected function casts(): array
    {
        return ['is_anonymous' => 'boolean'];
    }
}
