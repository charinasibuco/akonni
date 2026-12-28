<?php

namespace App\Services;

enum ImagePolicy
{
    case Post;
    case Album;
    case Avatar;
    case AvatarSource;
    case Cover;
    case Wallpaper;
    case Discussion;
    case Message;

    public function maxEdge(int $format): int
    {
        if ($format === IMAGETYPE_GIF) {
            return match ($this) {
                self::Avatar, self::Album => 8192,
                default => 0,
            };
        }

        return match ($this) {
            self::Avatar => 1024,
            self::Discussion, self::Message => 1600,
            self::Cover, self::Wallpaper, self::AvatarSource => 2048,
            self::Post => $format === IMAGETYPE_PNG ? 2560 : 2048,
            self::Album => $format === IMAGETYPE_PNG ? 2560 : 1920,
        };
    }

    public function maxPixels(): int
    {
        return $this === self::Avatar || $this === self::Album ? 16_000_000 : 12_000_000;
    }

    public function maxBytes(int $format): int
    {
        return $format === IMAGETYPE_GIF ? 5 * 1024 * 1024 : 1_000_000;
    }
}
