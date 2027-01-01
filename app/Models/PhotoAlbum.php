<?php

namespace App\Models;

use Database\Factories\PhotoAlbumFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['user_id', 'name', 'description', 'visibility'])]
class PhotoAlbum extends Model
{
    /** @use HasFactory<PhotoAlbumFactory> */
    use HasFactory;

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function cover(): HasOne
    {
        return $this->hasOne(ProfilePhoto::class)->latestOfMany();
    }

    /** @return array{items: list<array{id: int, name: string, photoCount: int, cover: string}>, next: ?int} */
    public static function coverPage(User $owner, User $viewer, bool $isFriend, ?int $after = null): array
    {
        $limit = $after === null ? 4 : 24;
        $albums = $owner->photoAlbums()
            ->when(! $viewer->is($owner), fn ($query) => $query->whereIn('visibility', $isFriend ? ['public', 'friends'] : ['public']))
            ->when($after !== null, fn ($query) => $query->where('id', '<', $after))
            ->has('photos')
            ->select(['id', 'name'])
            ->withCount('photos')
            ->latest('id')
            ->limit($limit + 1)
            ->get();
        $page = $albums->take($limit)->load('cover:id,photo_album_id,user_id,image_variants');

        return [
            'items' => $page->filter(fn (PhotoAlbum $album): bool => $album->cover !== null)
                ->values()
                ->map(fn (PhotoAlbum $album): array => [
                    'id' => $album->id,
                    'name' => $album->name,
                    'photoCount' => $album->photos_count,
                    'cover' => $album->cover->displayUrl('cover'),
                ])->all(),
            'next' => $albums->count() > $limit ? $page->last()->id : null,
        ];
    }

    public function photos(): HasMany
    {
        return $this->hasMany(ProfilePhoto::class);
    }
}
