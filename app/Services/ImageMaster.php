<?php

namespace App\Services;

use GdImage;
use Illuminate\Http\UploadedFile;
use InvalidArgumentException;
use Throwable;

final readonly class ImageMaster
{
    private const INVALID = 'Choose a complete, supported image.';

    private function __construct(
        public string $bytes,
        public string $extension,
        public int $format,
        public int $orientation,
        public GdImage $image,
        public bool $recoveredOrientation,
    ) {}

    public static function fromUpload(UploadedFile $upload, ImagePolicy $policy): self
    {
        $path = $upload->getRealPath();
        $length = $path ? filesize($path) : false;
        if (! $length || $length > $policy->maxBytes(IMAGETYPE_GIF)) {
            throw new InvalidArgumentException(self::INVALID);
        }
        $info = @getimagesize($path);
        if (! $info) {
            throw new InvalidArgumentException(self::INVALID);
        }
        [$width, $height, $format] = $info;
        $extension = match ($format) {
            IMAGETYPE_JPEG => 'jpg',
            IMAGETYPE_WEBP => 'webp',
            IMAGETYPE_PNG => 'png',
            IMAGETYPE_GIF => 'gif',
            default => throw new InvalidArgumentException(self::INVALID),
        };
        if ($policy->maxEdge($format) === 0 || $upload->getClientMimeType() !== $info['mime']) {
            throw new InvalidArgumentException(self::INVALID);
        }
        if ($length > $policy->maxBytes($format)) {
            throw new InvalidArgumentException('This image exceeds the master file size limit.');
        }
        if ($width < 1 || $height < 1 || max($width, $height) > $policy->maxEdge($format)
            || $width * $height > $policy->maxPixels()) {
            throw new InvalidArgumentException('This image exceeds the permitted dimensions or pixel count.');
        }
        if (! self::hasMemory($width * $height, $length)) {
            throw new InvalidArgumentException('This image needs more memory than is available. Choose a smaller copy.');
        }

        return self::readFile($path, $length, $width, $height, $format, $extension);
    }

    /** Existing album sources predate the compressed-master upload limits. */
    public static function fromStoredAlbum(string $path, bool $recoverLegacyOrientation = false, ?AlbumPhotoInspection $inspection = null): self
    {
        $length = filesize($path);
        $info = @getimagesize($path);
        if (! $length || $length > ImagePolicy::Album->maxBytes(IMAGETYPE_GIF) || ! $info) {
            throw new InvalidArgumentException(self::INVALID);
        }
        [$width, $height, $format] = $info;
        $extension = match ($format) {
            IMAGETYPE_JPEG => 'jpg',
            IMAGETYPE_WEBP => 'webp',
            IMAGETYPE_PNG => 'png',
            default => throw new InvalidArgumentException(self::INVALID),
        };
        $failure = match (true) {
            min($width, $height) < 1 => 'invalid_dimensions',
            max($width, $height) > 8192 => 'edge_limit',
            $width * $height > 13_000_000 => 'pixel_limit',
            ! self::hasMemory($width * $height, $length) => 'insufficient_memory',
            default => null,
        };
        if ($failure !== null) {
            if ($inspection) {
                $inspection->stage = $failure;
            }
            throw new InvalidArgumentException(self::INVALID);
        }

        return self::readFile($path, $length, $width, $height, $format, $extension, $recoverLegacyOrientation, $inspection);
    }

    private static function readFile(string $path, int $length, int $width, int $height, int $format, string $extension, bool $recoverLegacyOrientation = false, ?AlbumPhotoInspection $inspection = null): self
    {
        $bytes = file_get_contents($path, false, null, 0, $length + 1);
        if (! is_string($bytes) || strlen($bytes) !== $length) {
            throw new InvalidArgumentException(self::INVALID);
        }
        if ($inspection) {
            $inspection->stage = 'invalid_image_structure';
        }
        $orientation = 1;
        $recovered = false;
        switch ($format) {
            case IMAGETYPE_JPEG:
                if (! function_exists('exif_read_data') || ! str_ends_with($bytes, "\xff\xd9")) {
                    throw new InvalidArgumentException(self::INVALID);
                }
                if ($inspection) {
                    $inspection->stage = 'invalid_jpeg_orientation';
                }
                [$orientation, $recovered] = self::readJpegOrientation($path, $recoverLegacyOrientation ? $bytes : null);
                if ($orientation < 1 || $orientation > 8) {
                    throw new InvalidArgumentException('The JPEG orientation is invalid.');
                }
                break;
            case IMAGETYPE_PNG:
                self::validatePng($bytes);
                break;
            case IMAGETYPE_WEBP:
                self::validateWebp($bytes);
                break;
            case IMAGETYPE_GIF:
                self::validateGif($bytes, $width, $height);
                break;
        }

        if ($inspection) {
            $inspection->stage = 'image_decode_failed';
        }
        $image = self::decode($bytes);
        if (imagesx($image) !== $width || imagesy($image) !== $height) {
            throw new InvalidArgumentException(self::INVALID);
        }

        return new self($bytes, $extension, $format, $orientation, $image, $recovered);
    }

    public static function decode(string $bytes): GdImage
    {
        // GD can return a partially decoded image alongside a warning.
        set_error_handler(static fn (): never => throw new InvalidArgumentException(self::INVALID));
        try {
            $image = imagecreatefromstring($bytes);
        } catch (Throwable) {
            throw new InvalidArgumentException(self::INVALID);
        } finally {
            restore_error_handler();
        }
        if (! $image) {
            throw new InvalidArgumentException(self::INVALID);
        }

        return $image;
    }

    private static function validatePng(string $bytes): void
    {
        $size = strlen($bytes);
        if (! str_starts_with($bytes, "\x89PNG\r\n\x1a\n")) {
            throw new InvalidArgumentException(self::INVALID);
        }
        $hasData = false;
        for ($offset = 8; $offset + 12 <= $size;) {
            $length = unpack('N', $bytes, $offset)[1];
            $type = substr($bytes, $offset + 4, 4);
            $end = $offset + $length + 12;
            if ($end > $size || ($offset === 8 && ($type !== 'IHDR' || $length !== 13))
                || hash('crc32b', substr($bytes, $offset + 4, $length + 4), true) !== substr($bytes, $end - 4, 4)) {
                break;
            }
            if (in_array($type, ['acTL', 'fcTL', 'fdAT'], true)) {
                throw new InvalidArgumentException('Animated PNGs are not supported.');
            }
            if ($type === 'eXIf') {
                throw new InvalidArgumentException('Prepare the PNG with its orientation applied before uploading.');
            }
            if ($type === 'IDAT' && $length > 0) {
                $hasData = true;
            }
            if ($type === 'IEND' && $hasData && $length === 0 && $end === $size) {
                return;
            }
            $offset = $end;
        }

        throw new InvalidArgumentException(self::INVALID);
    }

    private static function validateWebp(string $bytes): void
    {
        $size = strlen($bytes);
        if ($size < 20 || substr($bytes, 0, 4) !== 'RIFF' || substr($bytes, 8, 4) !== 'WEBP'
            || unpack('V', $bytes, 4)[1] + 8 !== $size) {
            throw new InvalidArgumentException(self::INVALID);
        }
        $hasImage = false;
        for ($offset = 12; $offset + 8 <= $size;) {
            $type = substr($bytes, $offset, 4);
            $length = unpack('V', $bytes, $offset + 4)[1];
            $end = $offset + 8 + $length + $length % 2;
            if ($end > $size || ($type === 'VP8X' && $length !== 10)) {
                break;
            }
            if ($type === 'ANIM' || $type === 'ANMF' || ($type === 'VP8X' && (ord($bytes[$offset + 8]) & 2))) {
                throw new InvalidArgumentException('Animated WebP is not supported.');
            }
            if ($type === 'EXIF') {
                throw new InvalidArgumentException('Prepare the WebP with its orientation applied before uploading.');
            }
            if ($type === 'VP8 ' || $type === 'VP8L') {
                if ($hasImage || ! $length) {
                    break;
                }
                $hasImage = true;
            }
            $offset = $end;
        }
        if (! $hasImage || $offset !== $size) {
            throw new InvalidArgumentException(self::INVALID);
        }
    }

    private static function validateGif(string $bytes, int $width, int $height): void
    {
        $size = strlen($bytes);
        if ($size < 14 || ! in_array(substr($bytes, 0, 6), ['GIF87a', 'GIF89a'], true)) {
            throw new InvalidArgumentException(self::INVALID);
        }
        $paletteSize = static fn (int $flags): int => $flags & 128 ? 6 << ($flags & 7) : 0;
        $offset = 13 + $paletteSize(ord($bytes[10]));
        $frames = 0;
        while ($offset < $size) {
            $marker = ord($bytes[$offset++]);
            if ($marker === 0x3B && $offset === $size && $frames > 0) {
                return;
            }
            if ($marker === 0x2C && $offset + 10 <= $size) {
                $frame = unpack('vleft/vtop/vwidth/vheight/Cflags', $bytes, $offset);
                if (! $frame['width'] || ! $frame['height'] || $width < $frame['left'] + $frame['width']
                    || $height < $frame['top'] + $frame['height'] || ++$frames > 500
                    || $frames * $width * $height > 100_000_000) {
                    break;
                }
                $offset += 10 + $paletteSize($frame['flags']);
            } elseif ($marker === 0x21) {
                $offset++;
            } else {
                break;
            }
            while ($offset < $size && ($length = ord($bytes[$offset++])) !== 0) {
                $offset += $length;
            }
        }

        throw new InvalidArgumentException('The GIF is incomplete or exceeds the animation limits.');
    }

    public static function jpegOrientation(string $path): int
    {
        return self::readJpegOrientation($path)[0];
    }

    /** @return array{int, bool} Effective orientation and whether album recovery was used. */
    private static function readJpegOrientation(string $path, ?string $legacyJpeg = null): array
    {
        // Check the raw directory before PHP's EXIF reader can follow a bad pointer.
        $directory = self::jpegDirectory($path);
        if ($directory === null) {
            return [0, false];
        }
        if ($directory['invalidNext'] !== null) {
            if ($legacyJpeg === null || $directory['orientation'] !== 0
                || ! self::verifyLegacyZero($legacyJpeg, $directory['invalidNext'])) {
                return [0, false];
            }

            return [1, true];
        }

        $exif = @exif_read_data($path, 'IFD0');
        $decoded = $exif['Orientation'] ?? 1;
        if (! is_int($decoded) || $decoded < 0 || $decoded > 8
            || ($directory['orientation'] !== null && $exif === false)
            || ($directory['orientation'] ?? 1) !== $decoded) {
            return [0, false];
        }

        return [max(1, $decoded), false];
    }

    /** @return array{orientation: ?int, invalidNext: ?int}|null */
    private static function jpegDirectory(string $path): ?array
    {
        $file = @fopen($path, 'rb');
        if (! $file) {
            return null;
        }
        try {
            if (fread($file, 2) !== "\xff\xd8") {
                return null;
            }
            $directory = ['orientation' => null, 'invalidNext' => null];
            while (fgetc($file) === "\xff") {
                do {
                    $marker = fgetc($file);
                } while ($marker === "\xff");
                if ($marker === "\xda" || $marker === "\xd9") {
                    return $directory;
                }
                $length = fread($file, 2);
                if (strlen($length) !== 2) {
                    return null;
                }
                $size = unpack('n', $length)[1] - 2;
                if ($size < 0) {
                    return null;
                }
                if ($marker !== "\xe1") {
                    if (fseek($file, $size, SEEK_CUR) !== 0) {
                        return null;
                    }

                    continue;
                }
                $start = ftell($file);
                $segment = $size > 0 ? fread($file, $size) : '';
                if ($start === false || strlen($segment) !== $size) {
                    return null;
                }
                if (! str_starts_with($segment, 'Exif')) {
                    continue;
                }
                if ($directory['orientation'] !== null || ! str_starts_with($segment, "Exif\0\0")) {
                    return null;
                }
                $directory = self::ifdOrientation(substr($segment, 6), $start + 6);
                if ($directory === null) {
                    return null;
                }
            }

            return null;
        } finally {
            fclose($file);
        }
    }

    private static function verifyLegacyZero(string $bytes, int $pointer): bool
    {
        // Only the four bytes of the invalid link are cleared, in a disposable memory stream.
        // The original JPEG remains the input to GD and is never rewritten.
        if ($pointer < 0 || $pointer > strlen($bytes) - 4) {
            return false;
        }
        $stream = fopen('php://memory', 'w+b');
        if (! $stream) {
            return false;
        }
        try {
            if (fwrite($stream, substr_replace($bytes, "\0\0\0\0", $pointer, 4)) !== strlen($bytes)) {
                return false;
            }
            set_error_handler(static fn (): never => throw new InvalidArgumentException(self::INVALID));
            try {
                rewind($stream);
                $flat = exif_read_data($stream, 'IFD0');
                rewind($stream);
                $grouped = exif_read_data($stream, 'IFD0', true);

                return ($flat['Orientation'] ?? null) === 0 && ($grouped['IFD0']['Orientation'] ?? null) === 0;
            } finally {
                restore_error_handler();
            }
        } finally {
            fclose($stream);
        }
    }

    /** @return array{orientation: int, invalidNext: ?int}|null */
    private static function ifdOrientation(string $tiff, int $start): ?array
    {
        $order = substr($tiff, 0, 4);
        if (strlen($tiff) < 8 || ! in_array($order, ["II\x2a\0", "MM\0\x2a"], true)) {
            return null;
        }
        $short = $order[0] === 'I' ? 'v' : 'n';
        $long = $order[0] === 'I' ? 'V' : 'N';
        $offset = unpack($long, $tiff, 4)[1];
        if ($offset < 8 || $offset % 2 !== 0 || $offset > strlen($tiff) - 6) {
            return null;
        }
        $count = unpack($short, $tiff, $offset)[1];
        // Each entry occupies 12 bytes, followed by a four-byte next-directory offset.
        $end = $offset + 2 + $count * 12;
        if ($end + 4 > strlen($tiff)) {
            return null;
        }
        $next = unpack($long, $tiff, $end)[1];
        $invalidNext = $next !== 0 && ($next < 8 || $next % 2 !== 0 || $next > strlen($tiff) - 6
            || ($next >= $offset && $next < $end + 4));
        $orientation = null;
        for ($index = 0; $index < $count; $index++) {
            $entry = $offset + 2 + $index * 12;
            if ($invalidNext && ! self::validLegacyEntry($tiff, $entry, $short, $long, $offset, $end + 4)) {
                return null;
            }
            if (unpack($short, $tiff, $entry)[1] !== 0x0112) {
                continue;
            }
            $tag = unpack("{$short}type/{$long}count/{$short}value", $tiff, $entry + 2);
            if ($orientation !== null || $tag['type'] !== 3 || $tag['count'] !== 1) {
                return null;
            }
            $orientation = $tag['value'];
        }

        return ['orientation' => $orientation ?? 1, 'invalidNext' => $invalidNext ? $start + $end : null];
    }

    /** Reject a second structural fault even when PHP silently ignores the affected tag. */
    private static function validLegacyEntry(string $tiff, int $entry, string $short, string $long, int $directory, int $end): bool
    {
        $tag = unpack("{$short}id/{$short}type/{$long}count/{$long}value", $tiff, $entry);
        $width = match ($tag['type']) {
            1, 2, 6, 7 => 1,
            3, 8 => 2,
            4, 9, 11 => 4,
            5, 10, 12 => 8,
            default => 0,
        };
        if ($width === 0 || $tag['count'] === 0 || $tag['count'] > intdiv(strlen($tiff), $width)) {
            return false;
        }
        $length = $width * $tag['count'];
        if (in_array($tag['id'], [0x8769, 0x8825, 0x014A], true)) {
            if ($tag['type'] !== 4 || $tag['count'] !== 1 || $tag['value'] % 2 !== 0) {
                return false;
            }
            $length = 6;
        } elseif ($length <= 4) {
            return true;
        }

        $start = $tag['value'];

        return $start >= 8 && $start <= strlen($tiff) - $length
            && ($start + $length <= $directory || $start >= $end);
    }

    public static function hasMemory(int $pixels, int $length): bool
    {
        // Allow for source and decoder buffers, compressed input, the bounded preview and encoder.
        $required = $pixels * 12 + $length * 2 + 32 * 1024 * 1024;
        $limit = ini_parse_quantity((string) ini_get('memory_limit'));
        $budget = $limit > 0 ? min($limit, 256 * 1024 * 1024) : 256 * 1024 * 1024;

        return memory_get_usage(true) + $required <= $budget;
    }
}
