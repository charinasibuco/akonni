<?php

namespace App\Models;

use Database\Factories\DirectMessageFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

#[Fillable(['sender_id', 'recipient_id', 'body', 'read_at', 'attachment_path', 'attachment_type', 'sender_reaction', 'recipient_reaction'])]
class DirectMessage extends Model
{
    /** @use HasFactory<DirectMessageFactory> */
    use HasFactory;

    protected static function booted(): void
    {
        static::deleted(function (DirectMessage $message): void {
            if ($message->attachment_path) {
                Storage::disk()->delete($message->attachment_path);
            }
        });
    }

    /** @return array{type: string, url: string}|null */
    public function attachment(): ?array
    {
        return $this->attachment_path && $this->attachment_type
            ? ['type' => $this->attachment_type, 'url' => route('media.message-attachment', $this)]
            : null;
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recipient_id');
    }

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }
}
