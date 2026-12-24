<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'type', 'category', 'prompt', 'display_order', 'is_active'])]
class SlamBookQuestion extends Model
{
    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }
}
