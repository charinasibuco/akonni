<?php

namespace App\Services;

use App\Models\SocialPost;
use Closure;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class PostPhotoDetails
{
    private const MAX_EDGE = 960;

    private const MAX_PIXELS = 12_000_000;

    private const MIN_REENCODE_BYTES = 128 * 1024;

    private const MIN_SAVINGS = 16 * 1024;

    /**
     * @param  list<UploadedFile>  $files
     * @param  Closure(list<string>, list<array{width?: int, height?: int, thumbnail?: string}>): SocialPost  $create
     */
    public static function attach(array $files, Closure $create, ?int $editingPostId = null): SocialPost
    {
        $details = [];

        return DiscussionImage::attachMany(
            $files,
            function (array $paths) use ($files, $create, &$details): SocialPost {
                foreach ($paths as $index => $path) {
                    $details[] = self::inspect($files[$index], $path);
                }

                $post = $create($paths, $details);
                if (! $post->exists) {
                    throw new RuntimeException('The post could not be saved.');
                }

                return $post;
            },
            function (array $paths) use (&$details, $editingPostId): void {
                $candidates = [...$paths, ...array_column($details, 'thumbnail')];
                // A failed original upload never reaches the post save callback.
                if ($editingPostId !== null && $candidates !== [] && count($details) === count($paths)) {
                    $candidates = self::unreferencedUploads($editingPostId, $candidates);
                }
                if ($candidates !== []) {
                    Storage::disk()->delete($candidates);
                }
            },
        );
    }

    /**
     * @param  list<string>  $candidates
     * @return list<string>
     */
    private static function unreferencedUploads(int $postId, array $candidates): array
    {
        try {
            // Wait for any in-flight commit and check the writer before removing either file.
            $post = DB::transaction(fn () => SocialPost::query()->useWritePdo()->lockForUpdate()
                ->find($postId, ['id', 'image_path', 'extra_image_paths', 'photo_details']));

            if ($post && (($post->getRawOriginal('photo_details') !== null && $post->photo_details === null)
                || ($post->getRawOriginal('extra_image_paths') !== null && $post->extra_image_paths === null))) {
                throw new RuntimeException('Unreadable post image metadata.');
            }

            return array_values(array_diff($candidates, $post?->storedImagePaths() ?? []));
        } catch (Throwable) {
            report(new RuntimeException("Post {$postId}: upload references could not be verified. Retained new media for review."));

            return [];
        }
    }

    /** @return array{width?: int, height?: int, thumbnail?: string} */
    private static function inspect(UploadedFile $file, string $path): array
    {
        $localPath = $file->getRealPath();
        if (! $localPath) {
            return [];
        }

        $details = [];
        try {
            $result = self::generate($localPath, $file->getSize());
            $details = $result['details'];
            if (! isset($result['bytes'])) {
                return $details;
            }

            $thumbnail = $path.'.preview.webp';
            if (Storage::disk()->put($thumbnail, $result['bytes'])) {
                $details['thumbnail'] = $thumbnail;

                return $details;
            }
        } catch (Throwable $exception) {
            report($exception);
        }

        if (isset($thumbnail)) {
            try {
                if (! Storage::disk()->delete($thumbnail)) {
                    report(new RuntimeException('Could not clean up an incomplete post preview.'));
                }
            } catch (Throwable $exception) {
                report($exception);
            }
        }

        return $details;
    }

    /**
     * Inspect a local source without writing files or changing the post.
     *
     * @return array{details: array{width?: int, height?: int}, bytes?: string, reason?: string, failed?: bool}
     */
    public static function generate(string $localPath, int $length): array
    {
        $size = @getimagesize($localPath, $segments);
        if (! $size) {
            return ['details' => [], 'reason' => 'invalid image', 'failed' => true];
        }

        [$width, $height, $format] = $size;
        $orientation = 1;
        if ($format === IMAGETYPE_JPEG) {
            if (! function_exists('exif_read_data')) {
                return ['details' => ['width' => $width, 'height' => $height], 'reason' => 'EXIF unavailable', 'failed' => true];
            }
            $exif = @exif_read_data($localPath, 'IFD0');
            $orientation = $exif === false && str_starts_with($segments['APP1'] ?? '', "Exif\0\0")
                ? 0 : (int) ($exif['Orientation'] ?? 1);
        }

        $details = $orientation >= 5 && $orientation <= 8
            ? ['width' => $height, 'height' => $width]
            : ['width' => $width, 'height' => $height];

        $pixels = $width * $height;
        if (! in_array($format, [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
            return ['details' => $details, 'reason' => 'unsupported format'];
        }
        if ($orientation < 1 || $orientation > 8 || $pixels < 1) {
            return ['details' => $details, 'reason' => 'invalid dimensions or orientation', 'failed' => true];
        }
        if ($pixels > self::MAX_PIXELS) {
            return ['details' => $details, 'reason' => 'pixel limit'];
        }
        if ($length <= self::MIN_SAVINGS || (max($width, $height) <= self::MAX_EDGE && $length < self::MIN_REENCODE_BYTES)) {
            return ['details' => $details, 'reason' => 'small file'];
        }
        if (max($width, $height) <= self::MAX_EDGE && $format === IMAGETYPE_WEBP) {
            return ['details' => $details, 'reason' => 'existing WebP'];
        }
        if (! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')) {
            return ['details' => $details, 'reason' => 'GD or WebP unavailable', 'failed' => true];
        }
        if (! self::hasMemory($pixels, $length)) {
            return ['details' => $details, 'reason' => 'insufficient memory', 'failed' => true];
        }

        $bytes = self::preview($localPath, $format, $orientation);
        if ($bytes === null) {
            return ['details' => $details, 'reason' => 'decode or encode failed', 'failed' => true];
        }
        if ($length - strlen($bytes) < self::MIN_SAVINGS || strlen($bytes) > $length * 0.8) {
            return ['details' => $details, 'reason' => 'insufficient savings'];
        }

        return ['details' => $details, 'bytes' => $bytes];
    }

    private static function hasMemory(int $pixels, int $length): bool
    {
        // Allow for source and decoder buffers, compressed input, the bounded preview and encoder.
        $required = $pixels * 12 + $length * 2 + 32 * 1024 * 1024;
        $limit = ini_parse_quantity((string) ini_get('memory_limit'));
        $budget = $limit > 0 ? min($limit, 256 * 1024 * 1024) : 256 * 1024 * 1024;

        return memory_get_usage(true) + $required <= $budget;
    }

    private static function preview(string $localPath, int $format, int $orientation): ?string
    {
        $contents = file_get_contents($localPath);
        if (! is_string($contents) || ($format === IMAGETYPE_JPEG && ! str_ends_with($contents, "\xff\xd9"))) {
            return null;
        }
        // GD can return a partially decoded JPEG after warning about truncated data.
        set_error_handler(static fn (): never => throw new \UnexpectedValueException('Invalid post image data.'), E_WARNING | E_NOTICE);
        try {
            $image = imagecreatefromstring($contents);
        } catch (\UnexpectedValueException) {
            return null;
        } finally {
            restore_error_handler();
            unset($contents);
        }
        if (! $image) {
            return null;
        }

        $width = imagesx($image);
        $height = imagesy($image);
        if (max($width, $height) > self::MAX_EDGE) {
            $scale = self::MAX_EDGE / max($width, $height);
            $targetWidth = max(1, (int) round($width * $scale));
            $targetHeight = max(1, (int) round($height * $scale));
            $image = self::resize($image, $format, $targetWidth, $targetHeight);
            if (! $image) {
                return null;
            }
        } elseif (! imageistruecolor($image) && ! imagepalettetotruecolor($image)) {
            return null;
        }

        // Rotate only the bounded preview, keeping the whole rectangle.
        $image = self::orient($image, $orientation);
        if (! $image) {
            return null;
        }

        imagesavealpha($image, true);
        ob_start();
        try {
            $encoded = @imagewebp($image, null, 86);
        } finally {
            $bytes = ob_get_clean();
        }

        if (! $encoded || ! is_string($bytes) || strlen($bytes) < 12 || substr($bytes, 8, 4) !== 'WEBP'
            || (unpack('V', $bytes, 4)[1] ?? 0) + 8 !== strlen($bytes)) {
            return null;
        }

        return $bytes;
    }

    /**
     * @param  positive-int  $width
     * @param  positive-int  $height
     */
    private static function resize(GdImage $image, int $format, int $width, int $height): GdImage|false
    {
        if ($format === IMAGETYPE_JPEG) {
            return imagescale($image, $width, $height);
        }

        $resized = imagecreatetruecolor($width, $height);
        imagealphablending($resized, false);

        return imagecopyresampled($resized, $image, 0, 0, 0, 0, $width, $height, imagesx($image), imagesy($image))
            ? $resized : false;
    }

    private static function orient(GdImage $image, int $orientation): GdImage|false
    {
        if (in_array($orientation, [2, 4, 5, 7], true)
            && ! imageflip($image, $orientation === 4 ? IMG_FLIP_VERTICAL : IMG_FLIP_HORIZONTAL)) {
            return false;
        }

        return match ($orientation) {
            3 => imagerotate($image, 180, 0),
            5, 8 => imagerotate($image, 90, 0),
            6, 7 => imagerotate($image, -90, 0),
            default => $image,
        };
    }
}
