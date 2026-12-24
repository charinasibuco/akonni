<?php

namespace App\Services;

use GdImage;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use League\Flysystem\UnableToReadFile;
use RuntimeException;

class AvatarVariants
{
    public const SMALL = 128;

    public const PROFILE = 512;

    private const MAX_BYTES = 5 * 1024 * 1024;

    private const MAX_VARIANT_BYTES = 1024 * 1024;

    /** @return array<int, string> */
    public static function paths(int $userId, string $avatarPath): array
    {
        $base = 'profiles/avatar-variants/'.$userId.'/'.hash('sha256', $avatarPath);

        return [
            self::SMALL => $base.'.128.webp',
            self::PROFILE => $base.'.512.webp',
        ];
    }

    /** @return array<int, string> WebP bytes by size, or an empty array for GIFs and validation-only calls. */
    public static function generate(string $bytes, bool $validateOnly = false): array
    {
        if (strlen($bytes) > self::MAX_BYTES || ! ($info = @getimagesizefromstring($bytes))) {
            throw new InvalidArgumentException('Cannot read this avatar or it exceeds 5 MB.');
        }

        [$width, $height, $type] = $info;
        if (! in_array($type, [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP, IMAGETYPE_GIF], true)
            || $width < 1 || $height < 1 || max($width, $height) > 8192 || $width * $height > 16_000_000) {
            throw new InvalidArgumentException('Use a JPG, PNG, WebP or GIF up to 16 megapixels and 8192 pixels per side.');
        }

        if (! function_exists('imagecreatefromstring') || ! function_exists('imagewebp') ||
            ($type === IMAGETYPE_JPEG && ! function_exists('exif_read_data'))) {
            throw new RuntimeException('Avatar processing requires GD with WebP and EXIF support.');
        }

        // Allow for the decoded image, rotation and decoder buffers on a 512 MiB worker.
        $required = $width * $height * 12 + 24 * 1024 * 1024;
        $limit = ini_parse_quantity((string) ini_get('memory_limit'));
        if ($limit > 0 && memory_get_usage(true) + $required > $limit) {
            throw new InvalidArgumentException('This avatar is too large to process. Choose a smaller image.');
        }

        $image = self::decode($bytes);
        if ($type === IMAGETYPE_GIF) {
            if (! str_ends_with($bytes, ';')) {
                throw new InvalidArgumentException('The GIF is incomplete.');
            }

            return [];
        }

        if ($validateOnly) {
            return [];
        }

        if ($type === IMAGETYPE_JPEG) {
            $image = self::orientJpeg($image, $bytes);
        }

        // The editor already applied its crop. Only uncropped, rectangular uploads need centering.
        $side = min(imagesx($image), imagesy($image));
        $left = intdiv(imagesx($image) - $side, 2);
        $top = intdiv(imagesy($image) - $side, 2);
        $variants = [];
        foreach ([self::SMALL, self::PROFILE] as $size) {
            $dimension = min($side, $size);
            $preview = imagecreatetruecolor($dimension, $dimension);
            imagealphablending($preview, false);
            imagesavealpha($preview, true);
            imagecopyresampled($preview, $image, 0, 0, $left, $top, $dimension, $dimension, $side, $side);

            ob_start();
            try {
                $encoded = imagewebp($preview, null, 88);
            } finally {
                $output = ob_get_clean();
            }
            if (! $encoded || ! is_string($output) || ! self::validVariant($output, $size)) {
                throw new RuntimeException('Unable to encode the avatar as WebP.');
            }
            $variants[$size] = $output;
        }

        return $variants;
    }

    private static function decode(string $bytes): GdImage
    {
        // GD can return a partially decoded image alongside a warning.
        set_error_handler(static function (): never {
            throw new InvalidArgumentException('The avatar is damaged or incomplete.');
        });
        try {
            $image = imagecreatefromstring($bytes);
        } finally {
            restore_error_handler();
        }
        if (! $image) {
            throw new InvalidArgumentException('The avatar could not be decoded.');
        }

        return $image;
    }

    private static function orientJpeg(GdImage $image, string $bytes): GdImage
    {
        $file = tmpfile();
        if (! $file) {
            throw new RuntimeException('Cannot read avatar orientation.');
        }
        try {
            if (fwrite($file, $bytes) !== strlen($bytes)) {
                throw new RuntimeException('Cannot read avatar orientation.');
            }
            $exif = @exif_read_data($file, 'IFD0');
            $orientation = $exif ? (int) ($exif['Orientation'] ?? 1) : 1;
        } finally {
            fclose($file);
        }

        if (in_array($orientation, [2, 4, 5, 7], true)) {
            imageflip($image, $orientation === 4 ? IMG_FLIP_VERTICAL : IMG_FLIP_HORIZONTAL);
        }
        $degrees = match ($orientation) {
            3 => 180,
            5, 8 => 90,
            6, 7 => -90,
            default => 0,
        };

        if (! $degrees) {
            return $image;
        }

        return imagerotate($image, $degrees, 0) ?: throw new RuntimeException('Unable to rotate the avatar.');
    }

    public static function readSource(string $path): string
    {
        return self::read($path, self::MAX_BYTES) ?? throw new RuntimeException('Avatar missing, unreadable or larger than 5 MB.');
    }

    public static function readVariant(string $path, int $size): ?string
    {
        $bytes = self::read($path, self::MAX_VARIANT_BYTES);

        return $bytes !== null && self::validVariant($bytes, $size) ? $bytes : null;
    }

    private static function validVariant(string $bytes, int $size): bool
    {
        if (strlen($bytes) > self::MAX_VARIANT_BYTES) {
            return false;
        }

        $info = @getimagesizefromstring($bytes);
        if (! $info || $info[2] !== IMAGETYPE_WEBP || $info[0] !== $info[1] || $info[0] > $size) {
            return false;
        }

        $length = unpack('V', $bytes, 4);

        return $length && strlen($bytes) === $length[1] + 8;
    }

    private static function read(string $path, int $limit): ?string
    {
        try {
            $stream = Storage::disk()->readStream($path);
            if (! is_resource($stream)) {
                return null;
            }
            try {
                $bytes = stream_get_contents($stream, $limit + 1);
            } finally {
                fclose($stream);
            }

            return is_string($bytes) && strlen($bytes) <= $limit ? $bytes : null;
        } catch (UnableToReadFile) {
            return null;
        }
    }
}
