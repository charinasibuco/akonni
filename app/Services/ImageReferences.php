<?php

namespace App\Services;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

final class ImageReferences
{
    /** @param list<string> $paths
     * @return list<string>
     */
    public static function unreferenced(array $paths): array
    {
        $pending = array_fill_keys($paths, true);
        foreach ([
            'post_comments' => 'image_path',
            'testimonials' => 'image_path',
            'bulletins' => 'image_path',
            'profile_photos' => 'path',
            'direct_messages' => 'attachment_path',
            'playlist_tracks' => 'audio_path',
        ] as $table => $column) {
            $matches = DB::table($table)->useWritePdo()->whereIn($column, $paths)->distinct()->pluck($column);
            foreach ($matches as $path) {
                unset($pending[$path]);
            }
        }

        if (array_filter($paths, fn (string $path): bool => str_starts_with($path, 'profiles/albums/'))) {
            $photos = DB::table('profile_photos')->useWritePdo()->select('id', 'image_variants')->whereNotNull('image_variants');
            foreach ($photos->lazyById(100) as $photo) {
                $variants = self::metadata($photo->image_variants);
                $reserved = $variants['pending'] ?? [];
                unset($variants['pending']);
                if (! is_array($reserved)) {
                    throw new RuntimeException('Invalid album reference.');
                }
                foreach ([...array_values($variants), ...array_values($reserved)] as $path) {
                    if (! is_string($path)) {
                        throw new RuntimeException('Invalid album reference.');
                    }
                    unset($pending[$path]);
                }
            }
        }

        // JSON arrays of objects have different containment semantics on SQLite and MySQL.
        // Read only the relevant columns in bounded batches, failing closed on invalid JSON.
        $posts = DB::table('social_posts')->useWritePdo()->select('id', 'image_path', 'extra_image_paths', 'photo_details')
            ->where(fn (Builder $query) => $query->whereIn('image_path', $paths)->orWhereNotNull('extra_image_paths')->orWhereNotNull('photo_details'));
        foreach ($posts->lazyById(100) as $post) {
            unset($pending[$post->image_path]);
            foreach (self::metadata($post->extra_image_paths) as $path) {
                if (! is_string($path)) {
                    throw new RuntimeException('Invalid gallery reference.');
                }
                unset($pending[$path]);
            }
            foreach (self::metadata($post->photo_details) as $detail) {
                if ($detail !== null && ! is_array($detail)) {
                    throw new RuntimeException('Invalid gallery detail.');
                }
                if (isset($detail['thumbnail'])) {
                    if (! is_string($detail['thumbnail'])) {
                        throw new RuntimeException('Invalid thumbnail reference.');
                    }
                    unset($pending[$detail['thumbnail']]);
                }
            }
        }
        $checkVariants = array_filter($paths, fn (string $path): bool => str_starts_with($path, 'profiles/avatar-variants/'));
        $users = DB::table('users')->useWritePdo()->select('id', 'avatar_path', 'avatar_original_path', 'profile_cover')
            ->where(fn (Builder $query) => $query->whereIn('avatar_path', $paths)->orWhereIn('avatar_original_path', $paths)
                ->orWhereIn('profile_cover->path', $paths)->when($checkVariants, fn (Builder $query) => $query->orWhereNotNull('avatar_path')));
        foreach ($users->lazyById(100) as $user) {
            unset($pending[$user->avatar_path], $pending[$user->avatar_original_path]);
            if ($user->avatar_path) {
                foreach (AvatarVariants::paths($user->id, $user->avatar_path) as $variant) {
                    unset($pending[$variant]);
                }
            }
            $cover = self::metadata($user->profile_cover);
            if (isset($cover['path']) && ! is_string($cover['path'])) {
                throw new RuntimeException('Invalid cover reference.');
            }
            if (isset($cover['path'])) {
                unset($pending[$cover['path']]);
            }
        }
        $wallpapers = DB::table('profile_themes')->useWritePdo()->whereNotNull('styles->wallpaper_url')
            ->select('id', 'styles');
        foreach ($wallpapers->lazyById(100) as $theme) {
            $url = self::metadata($theme->styles)['wallpaper_url'] ?? null;
            if (! is_string($url) || ! str_starts_with($url, '/media/wallpapers/')) {
                throw new RuntimeException('Invalid wallpaper reference.');
            }
            unset($pending['profiles/wallpapers/'.basename($url)]);
        }

        return array_keys($pending);
    }

    /** @return array<array-key, mixed> */
    private static function metadata(?string $json): array
    {
        if ($json === null) {
            return [];
        }
        $value = json_decode($json, true, flags: JSON_THROW_ON_ERROR);
        if (! is_array($value)) {
            throw new RuntimeException('Invalid image metadata.');
        }

        return $value;
    }
}
