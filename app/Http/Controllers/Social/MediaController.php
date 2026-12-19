<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\PlaylistTrack;
use App\Models\ProfilePhoto;
use App\Models\ProfileTheme;
use App\Models\User;
use App\Services\ProfileAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MediaController extends Controller
{
    public function avatar(Request $request, User $user, ProfileAccess $access): StreamedResponse
    {
        abort_unless($user->avatar_path && $access->canViewProfile($user, $request->user()), 404);

        return $this->fileResponse($user->avatar_path);
    }

    public function cover(Request $request, User $user, ProfileAccess $access): StreamedResponse
    {
        $path = $user->profile_cover['path'] ?? null;
        abort_unless($path && $access->canViewProfile($user, $request->user()), 404);

        return $this->fileResponse($path);
    }

    public function wallpaper(Request $request, string $filename, ProfileAccess $access): StreamedResponse
    {
        $theme = ProfileTheme::query()->with('user')
            ->where('styles->wallpaper_url', route('media.wallpaper', $filename, false))->firstOrFail();
        $path = 'profiles/wallpapers/'.$filename;
        abort_unless($request->user()?->is($theme->user) || ($theme->is_active && $access->canViewProfile($theme->user, $request->user())), 404);

        return $this->fileResponse($path);
    }

    public function audio(Request $request, PlaylistTrack $playlistTrack, ProfileAccess $access): StreamedResponse
    {
        $playlist = $playlistTrack->playlist;
        $path = $playlistTrack->audio_path;
        abort_unless($path && $access->canViewContent($playlist->user, $playlist->is_public ? 'public' : 'private', $request->user()), 404);

        return $this->fileResponse($path, ['Content-Type' => 'audio/mpeg']);
    }

    public function photo(Request $request, ProfilePhoto $profilePhoto, ProfileAccess $access): StreamedResponse
    {
        $profilePhoto->loadMissing('album.user');
        $album = $profilePhoto->album;
        $owner = $album->user;

        abort_unless(
            $access->canViewContent($owner, $album->visibility, $request->user()),
            404,
        );

        return $this->fileResponse($profilePhoto->path);
    }

    /**
     * @param  array<string, string>  $headers
     */
    private function fileResponse(string $path, array $headers = []): StreamedResponse
    {
        $disk = Storage::disk();
        abort_unless($disk->exists($path), 404);

        return $disk->response($path, headers: [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
            ...$headers,
        ]);
    }
}
