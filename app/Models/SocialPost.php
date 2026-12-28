<?php

namespace App\Models;

use App\Services\ImageLifecycle;
use Database\Factories\SocialPostFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

#[Fillable(['user_id', 'profile_user_id', 'kind', 'visibility', 'body', 'approved_at', 'image_path', 'extra_image_paths', 'photo_details', 'daily_dose_date', 'daily_dose_source'])]
class SocialPost extends Model
{
    /** @use HasFactory<SocialPostFactory> */
    use HasFactory;

    public function delete(): ?bool
    {
        return DB::transaction(function (): ?bool {
            // Read the current gallery under the same lock used by edits and backfills.
            $current = static::query()->lockForUpdate()->find($this->id, ['id', 'image_path', 'extra_image_paths', 'photo_details']);
            if (! $current) {
                return null;
            }
            $paths = $current->comments()->whereNotNull('image_path')->pluck('image_path')
                ->merge($current->storedImagePaths())->all();
            $deleted = parent::delete();
            if ($deleted && $paths !== []) {
                DB::afterCommit(fn () => ImageLifecycle::release($paths, $current->id));
            }

            return $deleted;
        });
    }

    public function imageUrl(): ?string
    {
        return $this->imageUrls()[0] ?? null;
    }

    /** @return list<string> */
    public function imagePaths(): array
    {
        return $this->image_path ? [$this->image_path, ...($this->extra_image_paths ?? [])] : [];
    }

    /** @return list<string> */
    public function imageUrls(): array
    {
        $paths = $this->imagePaths();

        return array_map(fn (int $index): string => route('media.post-image', [
            $this, 'index' => $index ?: null, 'v' => substr(sha1($paths[$index]), 0, 12),
        ]), array_keys($paths));
    }

    /** @return list<array{url: string, thumbnailUrl: string|null, width: int|null, height: int|null}> */
    public function galleryPhotos(): array
    {
        return array_map(function (string $url, int $index): array {
            $details = $this->photo_details[$index] ?? [];

            return [
                'url' => $url,
                'thumbnailUrl' => isset($details['thumbnail'])
                    ? route('media.post-image', [$this, 'index' => $index, 'thumbnail' => 1, 'v' => substr(sha1($details['thumbnail']), 0, 12)]) : null,
                'width' => $details['width'] ?? null,
                'height' => $details['height'] ?? null,
            ];
        }, $this->imageUrls(), array_keys($this->imagePaths()));
    }

    /** @return list<string> */
    public function storedImagePaths(): array
    {
        return [...$this->imagePaths(), ...array_column($this->photo_details ?? [], 'thumbnail')];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function profileUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'profile_user_id');
    }

    /** @return HasMany<PostComment, $this> */
    public function comments(): HasMany
    {
        return $this->hasMany(PostComment::class);
    }

    /** @return HasMany<PostReaction, $this> */
    public function reactions(): HasMany
    {
        return $this->hasMany(PostReaction::class);
    }

    /** @return array{category: string, author: string|null, attribution: string, sourceUrl: string|null}|null */
    public function dailyDoseCredit(): ?array
    {
        $source = $this->daily_dose_source;

        return $source ? [
            'category' => $source['category'],
            'author' => $source['author'],
            'attribution' => $source['attribution'],
            'sourceUrl' => $source['source_url'],
        ] : null;
    }

    protected function casts(): array
    {
        return ['approved_at' => 'datetime', 'extra_image_paths' => 'array', 'photo_details' => 'array', 'daily_dose_source' => 'array'];
    }
}
