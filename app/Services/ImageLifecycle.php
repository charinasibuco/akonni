<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

final class ImageLifecycle
{
    public static function write(string $path, string $bytes): void
    {
        try {
            $disk = Storage::disk();
            if (self::managed($path) && ($disk->getConfig()['visibility'] ?? 'private') === 'private'
                && $disk->put($path, $bytes)) {
                $stream = $disk->readStream($path);
                if (is_resource($stream)) {
                    try {
                        if (stream_get_contents($stream, strlen($bytes) + 1) === $bytes) {
                            return;
                        }
                    } finally {
                        fclose($stream);
                    }
                }
            }
        } catch (Throwable) {
            // Storage exceptions can include private object keys or signed URLs.
        }

        throw new RuntimeException('The image could not be stored and verified.');
    }

    /** @param list<string> $paths */
    public static function release(array $paths, ?int $postId = null, ?int $themeId = null, ?int $userId = null, ?int $photoId = null): void
    {
        $paths = array_values(array_unique(array_filter($paths, self::managed(...))));
        if ($paths === []) {
            return;
        }
        try {
            // Wait for the original writer, including a commit whose acknowledgement was lost.
            $unreferenced = DB::transaction(function () use ($postId, $themeId, $userId, $photoId, $paths): array {
                if ($photoId !== null) {
                    DB::table('profile_photos')->useWritePdo()->lockForUpdate()->find($photoId, ['id']);
                }
                if ($userId !== null) {
                    DB::table('users')->useWritePdo()->lockForUpdate()->find($userId, ['id']);
                }
                if ($postId !== null) {
                    DB::table('social_posts')->useWritePdo()->lockForUpdate()->find($postId, ['id']);
                }
                if ($themeId !== null) {
                    DB::table('profile_themes')->useWritePdo()->lockForUpdate()->find($themeId, ['id']);
                }

                return ImageReferences::unreferenced($paths);
            });
        } catch (Throwable) {
            report(new RuntimeException('Image upload references could not be verified. Retained media for review.'));

            return;
        }

        // Keys are private, unique to a write and never accepted from clients for reuse.
        // Do not hold database locks during object storage operations.
        try {
            if ($unreferenced !== [] && ! Storage::disk()->delete($unreferenced)) {
                report(new RuntimeException('Unreferenced image cleanup failed.'));
            }
        } catch (Throwable) {
            report(new RuntimeException('Unreferenced image cleanup failed.'));
        }
    }

    private static function managed(mixed $path): bool
    {
        return is_string($path) && preg_match(
            '#\A(?:discussion/images|profiles/(?:avatars|covers|wallpapers|albums/[0-9]+|avatar-variants/[0-9]+)|messages/attachments|profile-audio/[0-9]+)/[a-zA-Z0-9_-][a-zA-Z0-9._-]*\z#',
            $path,
        ) === 1;
    }
}
