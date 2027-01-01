<?php

namespace App\Models;

use Database\Factories\ProfilePhotoFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['photo_album_id', 'user_id', 'path', 'caption'])]
#[Hidden(['image_variants'])]
class ProfilePhoto extends Model
{
    /** @use HasFactory<ProfilePhotoFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return ['image_variants' => 'array'];
    }

    /** @return list<string> */
    public function storedImagePaths(): array
    {
        $paths = [$this->path];
        foreach (['cover', 'viewer'] as $kind) {
            foreach ([$this->image_variants[$kind] ?? null, $this->image_variants['pending'][$kind] ?? null] as $path) {
                if (is_string($path) && $this->isVariantPath($kind, $path)) {
                    $paths[] = $path;
                }
            }
        }

        return $paths;
    }

    public function variantPath(string $kind): ?string
    {
        $path = $this->image_variants[$kind] ?? null;

        return is_string($path) && $this->isVariantPath($kind, $path) ? $path : null;
    }

    public function isVariantPath(string $kind, string $path): bool
    {
        return in_array($kind, ['cover', 'viewer'], true) && preg_match("#\\Aprofiles/albums/{$this->user_id}/variant-{$this->id}-{$kind}-[a-f0-9]{32}\\.webp\\z#", $path) === 1;
    }

    public function displayUrl(string $kind): string
    {
        return route('media.photos.show', ['profilePhoto' => $this, 'variant' => $this->variantPath($kind) ? $kind : null]);
    }

    /** @return array{id: int, caption: ?string, url: string, original?: string} */
    public function galleryItem(): array
    {
        return [
            'id' => $this->id,
            'caption' => $this->caption,
            'url' => $this->displayUrl('viewer'),
            ...($this->variantPath('viewer') ? ['original' => route('media.photos.show', $this)] : []),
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
