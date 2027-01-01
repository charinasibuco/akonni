<?php

namespace App\Models;

use Database\Factories\ProfilePhotoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['photo_album_id', 'user_id', 'path', 'caption'])]
class ProfilePhoto extends Model
{
    /** @use HasFactory<ProfilePhotoFactory> */
    use HasFactory;

    /** @return array{id: int, caption: ?string, url: string} */
    public function galleryItem(): array
    {
        return [
            'id' => $this->id,
            'caption' => $this->caption,
            'url' => route('media.photos.show', $this),
        ];
    }

    public function album(): BelongsTo
    {
        return $this->belongsTo(PhotoAlbum::class, 'photo_album_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
