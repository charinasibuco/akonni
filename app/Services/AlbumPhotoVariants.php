<?php

namespace App\Services;

use App\Models\ProfilePhoto;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use League\Flysystem\UnableToReadFile;
use RuntimeException;
use Throwable;

final class AlbumPhotoVariants
{
    private const COVER = 480;

    private const VIEWER = 1600;

    private const MAX_VARIANT_BYTES = 1_000_000;

    /** @return array{generated: int, bytes: int, savings: int, reused: int, skipped: int, recovered: int} */
    public function process(ProfilePhoto $photo, bool $write, bool $recoverLegacyOrientation = false): array
    {
        [$result, $valid, $generated, $changed] = $this->inspect($photo, $recoverLegacyOrientation);
        if ($write && $changed) {
            $this->publish($photo, $valid, $generated);
        }

        return $result;
    }

    public function survey(ProfilePhoto $photo, bool $recoverLegacyOrientation = false): AlbumPhotoInspection
    {
        $inspection = new AlbumPhotoInspection;
        try {
            [$inspection->result] = $this->inspect($photo, $recoverLegacyOrientation, $inspection);
        } catch (RuntimeException|\InvalidArgumentException) {
            $inspection->failure = $inspection->stage;
        } catch (Throwable) {
            $inspection->failure = $inspection->stage === 'storage_unavailable' ? 'storage_unavailable' : 'unexpected_failure';
        }

        return $inspection;
    }

    /** @return array{array<string, int>, array<string, string>, array<string, array{source: int, bytes: string}>, bool} */
    private function inspect(ProfilePhoto $photo, bool $recoverLegacyOrientation, ?AlbumPhotoInspection $inspection = null): array
    {
        $current = $photo->image_variants ?? [];
        $pending = $current['pending'] ?? [];
        unset($current['pending']);
        if (! is_array($pending) || array_diff(array_keys($pending), ['cover', 'viewer'])) {
            throw new RuntimeException('Unexpected pending album metadata.');
        }
        foreach ($pending as $kind => $path) {
            if (! is_string($path) || ! $photo->isVariantPath($kind, $path)) {
                throw new RuntimeException('Unexpected pending album path.');
            }
        }
        $valid = [];
        foreach ($current as $kind => $path) {
            if ($inspection) {
                $inspection->stage = 'invalid_variant_metadata';
            }
            if (! is_string($path) || $photo->variantPath($kind) !== $path) {
                throw new RuntimeException('Unexpected album metadata.');
            }
            $bytes = $this->read($path, self::MAX_VARIANT_BYTES, $inspection);
            if ($inspection) {
                $inspection->stage = 'invalid_'.$kind.'_variant';
            }
            if ($bytes !== null && $this->valid($bytes, $kind)) {
                $valid[$kind] = $path;
            }
            unset($bytes);
        }

        $recovered = false;
        $generated = count($valid) === 2 ? [] : $this->generate($photo->path, $valid, $recoverLegacyOrientation, $recovered, $inspection);
        $result = [
            'generated' => count($generated),
            'bytes' => array_sum(array_map('strlen', array_column($generated, 'bytes'))),
            'savings' => 0,
            'reused' => count($valid),
            'skipped' => 2 - count($valid) - count($generated),
            'recovered' => (int) $recovered,
        ];
        foreach ($generated as $kind => $variant) {
            $size = strlen($variant['bytes']);
            $result['savings'] += $variant['source'] - $size;
            if ($inspection) {
                $inspection->estimates[$kind] = $size;
            }
        }

        return [$result, $valid, $generated, $generated !== [] || $pending !== [] || $valid !== $current];
    }

    private function read(string $path, int $limit, ?AlbumPhotoInspection $inspection): ?string
    {
        if ($inspection) {
            $inspection->stage = 'storage_unavailable';
        }
        $disk = Storage::disk();
        try {
            $stream = $disk->readStream($path);
        } catch (UnableToReadFile) {
            $stream = null;
        }
        if (! is_resource($stream)) {
            if ($disk->exists($path)) {
                if ($inspection) {
                    $inspection->stage = 'unreadable_object';
                }
                throw new RuntimeException('Album object is unreadable.');
            }

            return null;
        }
        try {
            $bytes = stream_get_contents($stream, $limit + 1);
            if (! is_string($bytes) || ! feof($stream) || strlen($bytes) > $limit) {
                if ($inspection && is_string($bytes)) {
                    $inspection->stage = 'incomplete_read';
                    if (strlen($bytes) > $limit) {
                        $inspection->stage = $limit === self::MAX_VARIANT_BYTES ? 'variant_size_limit' : 'source_size_limit';
                    }
                }
                throw new RuntimeException('Album object is incomplete or too large.');
            }

            return $bytes;
        } finally {
            fclose($stream);
        }
    }

    private function valid(string $bytes, string $kind): bool
    {
        $size = @getimagesizefromstring($bytes);
        if (! $size || $size[2] !== IMAGETYPE_WEBP || strlen($bytes) < 12 || unpack('V', $bytes, 4)[1] + 8 !== strlen($bytes)) {
            return false;
        }
        if (min($size[0], $size[1]) < 1 || ($kind === 'cover'
            ? ($size[0] !== $size[1] || $size[0] > self::COVER)
            : max($size[0], $size[1]) !== self::VIEWER)) {
            return false;
        }

        ImageMaster::decode($bytes);

        return true;
    }

    /** @param array<string, string> $valid
     * @return array<string, array{source: int, bytes: string}>
     */
    private function generate(string $path, array $valid, bool $recoverLegacyOrientation, bool &$recovered, ?AlbumPhotoInspection $inspection): array
    {
        $bytes = $this->read($path, ImagePolicy::Album->maxBytes(IMAGETYPE_GIF), $inspection);
        if ($inspection) {
            $inspection->stage = 'missing_original';
            $inspection->bytes = $bytes === null ? null : strlen($bytes);
        }
        if ($bytes === null) {
            throw new RuntimeException('Album original is missing.');
        }
        if ($inspection) {
            $inspection->stage = 'invalid_header';
        }
        $info = @getimagesizefromstring($bytes);
        if (! $info) {
            throw new RuntimeException('Invalid album original.');
        }
        [$width, $height, $format] = $info;
        if ($inspection) {
            $inspection->format = $info['mime'];
            $inspection->width = $width;
            $inspection->height = $height;
        }
        if ($format === IMAGETYPE_GIF || strlen($bytes) <= 16 * 1024) {
            return [];
        }
        $cover = ! isset($valid['cover']) && max($width, $height) > self::COVER;
        $viewer = ! isset($valid['viewer']) && max($width, $height) > self::VIEWER;
        if (! $cover && ! $viewer) {
            return [];
        }

        if ($inspection) {
            $inspection->stage = 'temporary_storage_failure';
        }
        $file = tmpfile();
        if (! $file) {
            throw new RuntimeException('Album processing needs temporary storage.');
        }
        try {
            if (fwrite($file, $bytes) !== strlen($bytes) || ! fflush($file)) {
                throw new RuntimeException('Album source copy was incomplete.');
            }
            if ($inspection && ! in_array($format, [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
                $inspection->stage = 'unsupported_format';
            }
            $master = ImageMaster::fromStoredAlbum(stream_get_meta_data($file)['uri'], $recoverLegacyOrientation, $inspection);
            $recovered = $master->recoveredOrientation;
            unset($bytes);
        } finally {
            fclose($file);
        }

        $variants = [];
        $length = strlen($master->bytes);
        foreach (['cover' => $cover, 'viewer' => $viewer] as $kind => $needed) {
            if (! $needed) {
                continue;
            }
            if ($inspection) {
                $inspection->stage = $kind.'_encoding_failed';
            }
            $square = $kind === 'cover';
            $preview = PostPhotoDetails::preview($master->image, $format, $master->orientation,
                $square ? self::COVER : self::VIEWER, $square ? 82 : 86, square: $square, area: true);
            if ($preview === null) {
                throw new RuntimeException('Album variant encoding failed.');
            }
            if (strlen($preview) > self::MAX_VARIANT_BYTES) {
                continue;
            }
            if ($inspection) {
                $inspection->stage = $kind.'_validation_failed';
            }
            if (! $this->valid($preview, $kind)) {
                throw new RuntimeException('Album variant did not pass validation.');
            }
            if ($length - strlen($preview) >= 16 * 1024
                && strlen($preview) <= $length * 0.8) {
                $variants[$kind] = ['source' => $length, 'bytes' => $preview];
            }
        }

        return $variants;
    }

    /** @param array<string, string> $valid
     * @param  array<string, array{source: int, bytes: string}>  $generated
     */
    private function publish(ProfilePhoto $photo, array $valid, array $generated): void
    {
        $candidates = [];
        foreach ($generated as $kind => $variant) {
            $candidates[$kind] = "profiles/albums/{$photo->user_id}/variant-{$photo->id}-{$kind}-".str_replace('-', '', (string) Str::uuid()).'.webp';
        }
        $previous = $photo->image_variants;
        $reserved = array_diff_key($previous ?? [], ['pending' => true]) + ['pending' => $candidates];
        $this->replace($photo, $previous, $reserved);
        if (! empty($previous['pending'])) {
            ImageLifecycle::release(array_values($previous['pending']), photoId: $photo->id);
        }
        try {
            foreach ($generated as $kind => $variant) {
                ImageLifecycle::write($candidates[$kind], $variant['bytes']);
            }
            $this->replace($photo, $reserved, ($valid + $candidates) ?: null);
        } catch (Throwable $failure) {
            // A lost commit acknowledgement must never cause a live variant to be removed.
            try {
                $this->replace($photo, $reserved, array_diff_key($previous ?? [], ['pending' => true]) ?: null);
            } finally {
                ImageLifecycle::release(array_values($candidates), photoId: $photo->id);
            }
            throw $failure;
        }

        $old = $previous ?? [];
        unset($old['pending']);
        ImageLifecycle::release(array_values(array_diff($old, $valid)), photoId: $photo->id);
    }

    /** @param array<string, mixed>|null $expected
     * @param  array<string, mixed>|null  $next
     */
    private function replace(ProfilePhoto $photo, ?array $expected, ?array $next): void
    {
        DB::transaction(function () use ($photo, $expected, $next): void {
            $current = ProfilePhoto::query()->lockForUpdate()->findOrFail($photo->id);
            // MySQL JSON can reorder object keys, but a missing record of variants differs from an empty object.
            $sameMetadata = $expected === null ? $current->image_variants === null
                : is_array($current->image_variants) && $current->image_variants == $expected;
            if ($current->path !== $photo->path || $current->user_id !== $photo->user_id
                || $current->photo_album_id !== $photo->photo_album_id || ! $sameMetadata) {
                throw new RuntimeException('Album photo changed during processing.');
            }
            $current->timestamps = false;
            $current->image_variants = $next;
            if (! $current->save()) {
                throw new RuntimeException('Album metadata could not be saved.');
            }
        });
    }
}
