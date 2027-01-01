<?php

namespace App\Services;

use App\Models\SocialPost;
use Closure;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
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
    public static function attach(array $files, Closure $create, ?int $editingPostId = null, bool $compressed = false): SocialPost
    {
        // Capture the row ID before commit so recovery can wait for an in-flight insert.
        $publish = static function (array $paths, array $details) use ($create, &$editingPostId): SocialPost {
            return DB::transaction(function () use ($create, $paths, $details, &$editingPostId): SocialPost {
                $post = $create($paths, $details);
                if (! $post->exists) {
                    throw new RuntimeException('The post could not be saved.');
                }
                $editingPostId = $post->id;

                return $post;
            });
        };
        if ($compressed) {
            return self::attachMasters($files, $publish, $editingPostId);
        }
        $details = [];

        return DiscussionImage::attachMany(
            $files,
            function (array $paths) use ($files, $publish, &$details): SocialPost {
                foreach ($paths as $index => $path) {
                    $details[] = self::inspect($files[$index], $path);
                }

                return $publish($paths, $details);
            },
            function (array $paths) use (&$details, &$editingPostId): void {
                $candidates = [...$paths, ...array_column($details, 'thumbnail')];
                ImageLifecycle::release($candidates, $editingPostId);
            },
        );
    }

    /**
     * @param  list<UploadedFile>  $files
     * @param  Closure(list<string>, list<array{width?: int, height?: int, thumbnail?: string}>): SocialPost  $create
     */
    private static function attachMasters(array $files, Closure $publish, ?int &$editingPostId): SocialPost
    {
        $paths = $details = $candidates = [];
        try {
            foreach ($files as $index => $file) {
                try {
                    $master = ImageMaster::fromUpload($file, ImagePolicy::Post);
                } catch (InvalidArgumentException $exception) {
                    throw ValidationException::withMessages(["images.{$index}" => $exception->getMessage()]);
                }
                $path = 'discussion/images/'.Str::random(40).'.'.$master->extension;
                $paths[] = $path;
                $candidates[] = $path;
                ImageLifecycle::write($path, $master->bytes);
                $result = self::generate($file->getRealPath(), strlen($master->bytes), $master);
                $details[$index] = $result['details'];
                if (isset($result['bytes'])) {
                    $thumbnail = $path.'.preview.webp';
                    $candidates[] = $thumbnail;
                    ImageLifecycle::write($thumbnail, $result['bytes']);
                    $details[$index]['thumbnail'] = $thumbnail;
                }
                unset($master, $result);
            }

            return $publish($paths, $details);
        } catch (Throwable $exception) {
            ImageLifecycle::release($candidates, $editingPostId);
            throw $exception;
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
    public static function generate(string $localPath, int $length, ?ImageMaster $master = null): array
    {
        $size = $master ? [imagesx($master->image), imagesy($master->image), $master->format] : @getimagesize($localPath);
        if (! $size) {
            return ['details' => [], 'reason' => 'invalid image', 'failed' => true];
        }

        [$width, $height, $format] = $size;
        $orientation = 1;
        if ($format === IMAGETYPE_JPEG) {
            if (! function_exists('exif_read_data')) {
                return ['details' => ['width' => $width, 'height' => $height], 'reason' => 'EXIF unavailable', 'failed' => true];
            }
            $orientation = $master?->orientation ?? ImageMaster::jpegOrientation($localPath);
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
        if (! $master && ! ImageMaster::hasMemory($pixels, $length)) {
            return ['details' => $details, 'reason' => 'insufficient memory', 'failed' => true];
        }

        $image = $master?->image ?? self::readImage($localPath, $format);
        $bytes = $image ? self::preview($image, $format, $orientation) : null;
        if ($bytes === null) {
            return ['details' => $details, 'reason' => 'decode or encode failed', 'failed' => true];
        }
        if ($length - strlen($bytes) < self::MIN_SAVINGS || strlen($bytes) > $length * 0.8) {
            return ['details' => $details, 'reason' => 'insufficient savings'];
        }

        return ['details' => $details, 'bytes' => $bytes];
    }

    private static function readImage(string $localPath, int $format): ?GdImage
    {
        $contents = file_get_contents($localPath);
        if (! is_string($contents) || ($format === IMAGETYPE_JPEG && ! str_ends_with($contents, "\xff\xd9"))) {
            return null;
        }
        try {
            return ImageMaster::decode($contents);
        } catch (InvalidArgumentException) {
            return null;
        }
    }

    public static function preview(GdImage $image, int $format, int $orientation, int $edge = self::MAX_EDGE, int $quality = 86, bool $square = false, bool $area = false): ?string
    {
        $width = imagesx($image);
        $height = imagesy($image);
        if ($square) {
            $side = min($width, $height);
            $size = min($edge, $side);
            $crop = imagecreatetruecolor($size, $size);
            imagealphablending($crop, false);
            if (! imagecopyresampled($crop, $image, 0, 0, intdiv($width - $side, 2), intdiv($height - $side, 2), $size, $size, $side, $side)) {
                return null;
            }
            $image = $crop;
        } elseif (max($width, $height) > $edge) {
            $scale = $edge / max($width, $height);
            $targetWidth = max(1, (int) round($width * $scale));
            $targetHeight = max(1, (int) round($height * $scale));
            $image = self::resize($image, $format, $targetWidth, $targetHeight, $area);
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
            $encoded = @imagewebp($image, null, $quality);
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
    private static function resize(GdImage $image, int $format, int $width, int $height, bool $area): GdImage|false
    {
        if ($format === IMAGETYPE_JPEG && ! $area) {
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
