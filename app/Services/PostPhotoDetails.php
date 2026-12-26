<?php

namespace App\Services;

use App\Models\SocialPost;
use Closure;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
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
    public static function attach(array $files, Closure $create): SocialPost
    {
        return DiscussionImage::attachMany($files, function (array $paths) use ($files, $create): SocialPost {
            $details = [];

            try {
                foreach ($paths as $index => $path) {
                    $details[] = self::inspect($files[$index], $path);
                }

                $post = $create($paths, $details);
                if (! $post->exists) {
                    throw new \RuntimeException('The post could not be saved.');
                }

                return $post;
            } catch (Throwable $exception) {
                Storage::disk()->delete(array_column($details, 'thumbnail'));

                throw $exception;
            }
        });
    }

    /** @return array{width?: int, height?: int, thumbnail?: string} */
    private static function inspect(UploadedFile $file, string $path): array
    {
        $localPath = $file->getRealPath();
        $size = $localPath ? @getimagesize($localPath, $segments) : false;
        if (! $size) {
            return [];
        }

        [$width, $height, $format] = $size;
        $orientation = 1;
        if ($format === IMAGETYPE_JPEG) {
            if (! function_exists('exif_read_data')) {
                return ['width' => $width, 'height' => $height];
            }
            $exif = @exif_read_data($localPath, 'IFD0');
            $orientation = $exif === false && str_starts_with($segments['APP1'] ?? '', "Exif\0\0")
                ? 0 : (int) ($exif['Orientation'] ?? 1);
        }

        $details = $orientation >= 5 && $orientation <= 8
            ? ['width' => $height, 'height' => $width]
            : ['width' => $width, 'height' => $height];

        $length = $file->getSize();
        $pixels = $width * $height;
        if (! in_array($format, [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)
            || $orientation < 1 || $orientation > 8 || $pixels < 1 || $pixels > self::MAX_PIXELS
            || ! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')
            || $length <= self::MIN_SAVINGS
            || (max($width, $height) <= self::MAX_EDGE && ($format === IMAGETYPE_WEBP || $length < self::MIN_REENCODE_BYTES))
            || ! self::hasMemory($pixels, $length)) {
            return $details;
        }

        try {
            $bytes = self::preview($file, $format, $orientation);
            if ($bytes === null || $length - strlen($bytes) < self::MIN_SAVINGS || strlen($bytes) > $length * 0.8) {
                return $details;
            }

            $thumbnail = $path.'.preview.webp';
            if (Storage::disk()->put($thumbnail, $bytes)) {
                $details['thumbnail'] = $thumbnail;

                return $details;
            }
        } catch (Throwable $exception) {
            report($exception);
        }

        if (isset($thumbnail)) {
            try {
                if (! Storage::disk()->delete($thumbnail)) {
                    report(new \RuntimeException('Could not clean up an incomplete post preview.'));
                }
            } catch (Throwable $exception) {
                report($exception);
            }
        }

        return $details;
    }

    private static function hasMemory(int $pixels, int $length): bool
    {
        // Allow for source and decoder buffers, compressed input, the bounded preview and encoder.
        $required = $pixels * 12 + $length * 2 + 32 * 1024 * 1024;
        $limit = ini_parse_quantity((string) ini_get('memory_limit'));
        $budget = $limit > 0 ? min($limit, 256 * 1024 * 1024) : 256 * 1024 * 1024;

        return memory_get_usage(true) + $required <= $budget;
    }

    private static function preview(UploadedFile $file, int $format, int $orientation): ?string
    {
        $contents = $file->get();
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
            || unpack('V', $bytes, 4)[1] + 8 !== strlen($bytes)) {
            return null;
        }

        return $bytes;
    }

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
