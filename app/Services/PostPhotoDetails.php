<?php

namespace App\Services;

use App\Models\SocialPost;
use Closure;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Throwable;

class PostPhotoDetails
{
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

                return $create($paths, $details);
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
        $size = $localPath ? @getimagesize($localPath) : false;
        if (! $size) {
            return [];
        }

        [$width, $height, $format] = $size;
        $orientation = $format === IMAGETYPE_JPEG && function_exists('exif_read_data')
            ? (int) (@exif_read_data($localPath, 'IFD0')['Orientation'] ?? 1)
            : 1;
        $details = $orientation >= 5 && $orientation <= 8
            ? ['width' => $height, 'height' => $width]
            : ['width' => $width, 'height' => $height];

        if ($orientation !== 1 || max($width, $height) <= 960 || $width * $height > 12_000_000 ||
            ! function_exists('imagewebp') || ($format === IMAGETYPE_JPEG && ! function_exists('exif_read_data'))) {
            return $details;
        }

        $contents = $file->get();
        $image = is_string($contents) ? @imagecreatefromstring($contents) : false;
        if (! $image) {
            return $details;
        }

        $scale = 960 / max($width, $height);
        $preview = imagescale($image, max(1, (int) round($width * $scale)), max(1, (int) round($height * $scale)));
        if (! $preview) {
            return $details;
        }

        imagealphablending($preview, false);
        imagesavealpha($preview, true);
        ob_start();
        try {
            $encoded = imagewebp($preview, null, 86);
        } finally {
            $bytes = ob_get_clean();
        }

        if ($encoded && is_string($bytes) && $bytes !== '' && strlen($bytes) < strlen($contents)) {
            $thumbnail = $path.'.preview.webp';
            try {
                if (Storage::disk()->put($thumbnail, $bytes)) {
                    $details['thumbnail'] = $thumbnail;
                }
            } catch (Throwable $exception) {
                report($exception);
            }
        }

        return $details;
    }
}
