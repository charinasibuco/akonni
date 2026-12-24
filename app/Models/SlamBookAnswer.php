<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'question_id', 'answer', 'visibility'])]
class SlamBookAnswer extends Model
{
    public function question(): BelongsTo
    {
        return $this->belongsTo(SlamBookQuestion::class, 'question_id');
    }
}
