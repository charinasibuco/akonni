<?php

namespace App\Models;

use Database\Factories\BulletinFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

#[Fillable(['user_id', 'title', 'body', 'visibility', 'image_path'])]
class Bulletin extends Model
{
    /** @use HasFactory<BulletinFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::deleted(function (Bulletin $bulletin): void {
            if ($bulletin->image_path) {
                Storage::disk()->delete($bulletin->image_path);
            }
        });
    }

    public function imageUrl(): ?string
    {
        return $this->image_path ? route('media.bulletin-image', [$this, 'v' => substr(sha1($this->image_path), 0, 12)]) : null;
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
