<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'recipient_id', 'question_id', 'suggested_on', 'hidden', 'skipped_recipient_ids'])]
class SlamBookSuggestion extends Model
{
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
        return ['suggested_on' => 'date', 'hidden' => 'boolean', 'skipped_recipient_ids' => 'array'];
    }
}
