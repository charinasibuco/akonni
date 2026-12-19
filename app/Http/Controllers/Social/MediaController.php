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
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class MediaController extends Controller
{
    public function avatar(Request $request, User $user, ProfileAccess $access): BinaryFileResponse
    {
        abort_unless($user->avatar_path && $access->canViewProfile($user, $request->user()), 404);

        return response()->file(Storage::disk('local')->path($user->avatar_path));
    }

    public function cover(Request $request, User $user, ProfileAccess $access): BinaryFileResponse
    {
        $path = $user->profile_cover['path'] ?? null;
        abort_unless($path && $access->canViewProfile($user, $request->user()) && Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function wallpaper(Request $request, string $filename, ProfileAccess $access): BinaryFileResponse
    {
        $theme = ProfileTheme::query()->with('user')
            ->where('styles->wallpaper_url', route('media.wallpaper', $filename, false))->firstOrFail();
        $path = 'profiles/wallpapers/'.$filename;
        abort_unless($request->user()?->is($theme->user) || ($theme->is_active && $access->canViewProfile($theme->user, $request->user())), 404);
        abort_unless(Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function audio(Request $request, PlaylistTrack $playlistTrack, ProfileAccess $access): BinaryFileResponse
    {
        $playlist = $playlistTrack->playlist;
        $path = $playlistTrack->audio_path;
        abort_unless($path && $access->canViewContent($playlist->user, $playlist->is_public ? 'public' : 'private', $request->user()) && Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Content-Type' => 'audio/mpeg',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function photo(Request $request, ProfilePhoto $profilePhoto, ProfileAccess $access): BinaryFileResponse
    {
        $profilePhoto->loadMissing('album.user');
        $album = $profilePhoto->album;
        $owner = $album->user;

        abort_unless(
            $access->canViewContent($owner, $album->visibility, $request->user()),
            404,
        );

        return response()->file(Storage::disk('local')->path($profilePhoto->path));
    }
}
