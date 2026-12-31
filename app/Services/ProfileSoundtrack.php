<?php

namespace App\Services;

use App\Models\Playlist;
use App\Models\PlaylistTrack;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class ProfileSoundtrack
{
    public const LIBRARY = [
        'daybreak' => 'Daybreak',
        'blue-hour' => 'Blue Hour',
    ];

    public static function youtubeId(string $url): ?string
    {
        $parts = parse_url($url);
        $host = strtolower($parts['host'] ?? '');
        $path = $parts['path'] ?? '';
        if (($parts['scheme'] ?? '') !== 'https' || isset($parts['user']) || isset($parts['port'])) {
            return null;
        }
        if ($host === 'youtu.be') {
            $id = substr($path, 1);
        } elseif (in_array($host, ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'], true)) {
            if ($path === '/watch') {
                parse_str($parts['query'] ?? '', $query);
                $id = $query['v'] ?? null;
            } else {
                preg_match('~^/(?:embed|shorts|live)/([^/]+)$~', $path, $matches);
                $id = $matches[1] ?? null;
            }
        }

        return is_string($id ?? null) && preg_match('/^[a-zA-Z0-9_-]{11}$/D', $id) ? $id : null;
    }

    public static function validatedUrl(string $url): string
    {
        if ($id = self::youtubeId($url)) {
            return 'https://www.youtube.com/watch?v='.$id;
        }
        if (! preg_match('/\.(mp3|ogg|wav|m4a|aac)$/i', parse_url($url, PHP_URL_PATH) ?? '')) {
            throw ValidationException::withMessages(['url' => 'Use a YouTube video link or a direct HTTPS audio file.']);
        }

        return $url;
    }

    /** @return Collection<int, array<string, mixed>> */
    public static function playlists(User $user, bool $owner): Collection
    {
        return $user->playlists()->with('tracks')
            ->when(! $owner, fn ($query) => $query->where('is_public', true))
            ->latest('id')->get()->map(self::serializePlaylist(...));
    }

    /** @return array<string, mixed> */
    public static function serializePlaylist(Playlist $playlist): array
    {
        return [
            'id' => $playlist->id,
            'name' => $playlist->name,
            'description' => $playlist->description,
            'isPublic' => $playlist->is_public,
            'tracks' => $playlist->tracks->map(fn (PlaylistTrack $track): array => [
                'id' => $track->id,
                'title' => $track->title,
                'artist' => $track->artist,
                'url' => $track->audio_path
                    ? route('media.audio', ['playlistTrack' => $track, 'v' => $track->audioVersion()])
                    : $track->url,
                'youtubeId' => self::youtubeId($track->url),
                'position' => $track->position,
            ]),
        ];
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $playlists
     * @return array<string, mixed>|null
     */
    public static function resolve(User $user, Collection $playlists): ?array
    {
        $settings = $user->soundtrack;
        if (! $settings) {
            return null;
        }

        $playlist = $playlists->firstWhere('id', $settings['playlistId']);
        if (! $playlist || ! $playlist['isPublic']) {
            return null;
        }

        $tracks = $settings['trackId']
            ? $playlist['tracks']->where('id', $settings['trackId'])
            : $playlist['tracks']->whereNull('youtubeId');

        return $tracks->isEmpty() ? null : [
            ...$settings,
            'autoplay' => (bool) ($settings['autoplay'] ?? true),
            'tracks' => $tracks->values(),
        ];
    }
}
