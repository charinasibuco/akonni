<?php

namespace App\Services;

/** Per-photo diagnostics only. Never retain storage keys, original bytes or exception messages. */
final class AlbumPhotoInspection
{
    public ?int $bytes = null;

    public ?string $format = null;

    public ?int $width = null;

    public ?int $height = null;

    public ?string $failure = null;

    public string $stage = 'invalid_variant_metadata';

    /** @var array<string, int> */
    public array $estimates = [];

    /** @var array<string, int> */
    public array $result = [];

    public function describeSource(): string
    {
        if ($this->bytes === null) {
            return 'source=not_read';
        }
        if ($this->width === null || $this->height === null) {
            return "bytes={$this->bytes}";
        }

        return sprintf('format=%s bytes=%d width=%d height=%d megapixels=%.4f',
            $this->format, $this->bytes, $this->width, $this->height, $this->width * $this->height / 1_000_000);
    }
}
