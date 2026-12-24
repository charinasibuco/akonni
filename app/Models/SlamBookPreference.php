<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['user_id', 'participates', 'allow_anonymous', 'show_suggestions', 'use_visit_history'])]
class SlamBookPreference extends Model
{
    protected $primaryKey = 'user_id';

    public $incrementing = false;

    protected function casts(): array
    {
        return [
            'participates' => 'boolean',
            'allow_anonymous' => 'boolean',
            'show_suggestions' => 'boolean',
            'use_visit_history' => 'boolean',
        ];
    }
}
