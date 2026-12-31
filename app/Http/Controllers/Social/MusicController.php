<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Playlist;
use App\Models\PlaylistTrack;
use App\Services\ImageLifecycle;
use App\Services\Mp3Optimizer;
use App\Services\ProfileSoundtrack;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class MusicController extends Controller
{
    private const MAX_AUDIO_KB = 15360;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $playlists = ProfileSoundtrack::playlists($user, true);

        return Inertia::render('social/music', [
            'playlists' => $playlists,
            'soundtrack' => ProfileSoundtrack::resolve($user, $playlists),
            'library' => ProfileSoundtrack::LIBRARY,
            'maxBytes' => min(self::MAX_AUDIO_KB * 1024, UploadedFile::getMaxFilesize()),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'is_public' => ['required', 'boolean'],
        ]);

        $request->user()->playlists()->create($validated);

        return back();
    }

    public function soundtrack(Request $request): RedirectResponse
    {
        $user = $request->user();
        $request->validate([
            'playlist_id' => ['present', 'nullable', 'integer', 'min:1'],
            'track_id' => ['nullable', 'integer', 'min:1'],
            'autoplay' => ['sometimes', 'boolean'],
            'repeat' => ['sometimes', 'boolean'],
            'volume' => ['sometimes', 'integer', 'between:0,100'],
        ]);

        $settings = null;
        if ($request->filled('playlist_id')) {
            $playlist = $user->playlists()->where('is_public', true)->findOrFail($request->integer('playlist_id'));
            $track = $request->filled('track_id') ? $playlist->tracks()->findOrFail($request->integer('track_id')) : null;
            if (! $track && ! $playlist->tracks()->get()->contains(fn (PlaylistTrack $item): bool => ! ProfileSoundtrack::youtubeId($item->url))) {
                throw ValidationException::withMessages(['playlist_id' => 'Choose an individual video or a playlist with audio tracks.']);
            }
            $settings = [
                'playlistId' => $playlist->id,
                'trackId' => $track?->id,
                'autoplay' => $request->boolean('autoplay', true),
                'repeat' => $request->boolean('repeat'),
                'volume' => $request->integer('volume', 35),
            ];
        }
        $user->forceFill(['soundtrack' => $settings])->save();
        Inertia::flash('toast', ['type' => 'success', 'message' => $settings ? 'Profile soundtrack saved.' : 'Profile soundtrack turned off.']);

        return back();
    }

    public function storeTrack(Request $request, Mp3Optimizer $optimizer, ?Playlist $playlist = null): RedirectResponse
    {
        $user = $request->user();
        abort_if($playlist && $playlist->user_id !== $user->id, 403);
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'artist' => ['nullable', 'string', 'max:120'],
            'url' => ['required_without_all:audio,library', 'nullable', 'string', 'max:2048', 'url:https', 'prohibits:audio,library'],
            'audio' => ['nullable', 'file', 'extensions:mp3', 'mimetypes:audio/mpeg,audio/mp3', 'max:'.self::MAX_AUDIO_KB, 'prohibits:library'],
            'library' => ['nullable', 'string', Rule::in(array_keys(ProfileSoundtrack::LIBRARY))],
            'use_as_song' => ['sometimes', 'boolean'],
        ]);
        if ($request->boolean('use_as_song') && $playlist && ! $playlist->is_public) {
            throw ValidationException::withMessages(['use_as_song' => 'Choose a public playlist for your profile song.']);
        }

        $url = match (true) {
            isset($data['library']) => '/audio/'.$data['library'].'.wav',
            isset($data['audio']) => '',
            default => ProfileSoundtrack::validatedUrl($data['url']),
        };
        $path = isset($data['audio']) ? $optimizer->store($data['audio'], $user->id) : null;
        abort_if($path === false, 500);

        try {
            DB::transaction(function () use ($playlist, $user, $request, $data, $url, $path): void {
                if ($path) {
                    $user->newQuery()->lockForUpdate()->findOrFail($user->id);
                }
                $playlist ??= $user->playlists()->firstOrCreate(['name' => 'Profile Soundtrack', 'is_public' => true]);
                $track = $playlist->tracks()->create([
                    'title' => $data['title'],
                    'artist' => $data['artist'] ?? null,
                    'url' => $url,
                    'audio_path' => $path,
                    'position' => $playlist->tracks()->count(),
                ]);
                if ($request->boolean('use_as_song')) {
                    $user->forceFill(['soundtrack' => [
                        'playlistId' => $playlist->id,
                        'trackId' => $track->id,
                        'autoplay' => true,
                        'repeat' => false,
                        'volume' => 35,
                    ]])->save();
                }
            });
        } catch (Throwable $exception) {
            if ($path) {
                ImageLifecycle::release([$path], userId: $user->id);
            }
            throw $exception;
        }

        return back();
    }

    public function destroy(Request $request, Playlist $playlist): RedirectResponse
    {
        $user = $request->user();
        abort_unless($playlist->user_id === $user->id, 403);
        $paths = $playlist->tracks()->whereNotNull('audio_path')->pluck('audio_path');
        $playlist->delete();
        if (($user->soundtrack['playlistId'] ?? null) === $playlist->id) {
            $user->forceFill(['soundtrack' => null])->save();
        }
        Storage::disk()->delete($paths->all());

        return back();
    }

    public function destroyTrack(Request $request, PlaylistTrack $playlistTrack): RedirectResponse
    {
        $user = $request->user();
        abort_unless($playlistTrack->playlist->user_id === $user->id, 403);
        $playlistTrack->delete();
        if (($user->soundtrack['trackId'] ?? null) === $playlistTrack->id) {
            $user->forceFill(['soundtrack' => null])->save();
        }
        if ($playlistTrack->audio_path) {
            Storage::disk()->delete($playlistTrack->audio_path);
        }

        return back();
    }
}
