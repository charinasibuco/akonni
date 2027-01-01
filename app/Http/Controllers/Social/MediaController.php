<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Bulletin;
use App\Models\DirectMessage;
use App\Models\PlaylistTrack;
use App\Models\ProfilePhoto;
use App\Models\ProfileTheme;
use App\Models\SocialPost;
use App\Models\Testimonial;
use App\Models\User;
use App\Services\AlbumPhotoDelivery;
use App\Services\AudioDelivery;
use App\Services\AvatarVariants;
use App\Services\PostDiscussions;
use App\Services\ProfileAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MediaController extends Controller
{
    public function bulletinImage(Request $request, Bulletin $bulletin, ProfileAccess $access): StreamedResponse
    {
        abort_unless($access->canViewContent($bulletin->user, $bulletin->visibility, $request->user()), 404);

        return $this->discussionImage($bulletin->image_path);
    }

    public function postImage(Request $request, SocialPost $socialPost, PostDiscussions $discussions, int $index = 0): StreamedResponse
    {
        $discussions->authorize($socialPost);

        $path = $socialPost->imagePaths()[$index] ?? null;
        if ($path && $request->boolean('thumbnail')) {
            $thumbnail = $socialPost->photo_details[$index]['thumbnail'] ?? null;
            if (is_string($thumbnail) && str_starts_with($thumbnail, $path.'.preview.')
                && str_ends_with($thumbnail, '.webp') && ! str_contains(substr($thumbnail, strlen($path)), '/')
                && Storage::disk()->exists($thumbnail)) {
                return $this->fileResponse($thumbnail, verified: true);
            }
        }

        return $this->discussionImage($path);
    }

    public function commentImage(SocialPost $socialPost, int $comment, PostDiscussions $discussions): StreamedResponse
    {
        $discussions->authorize($socialPost);

        return $this->discussionImage($discussions->comment($socialPost, $comment)->image_path);
    }

    public function testimonialImage(Request $request, Testimonial $testimonial, ProfileAccess $access): StreamedResponse
    {
        $viewer = $request->user();
        $isParticipant = $viewer && ($viewer->id === $testimonial->profile_user_id || $viewer->id === $testimonial->author_id);
        abort_unless($isParticipant || ($testimonial->status === 'approved' && $access->canViewProfile($testimonial->profileUser, $viewer)), 404);

        return $this->discussionImage($testimonial->image_path);
    }

    private function discussionImage(?string $path): StreamedResponse
    {
        abort_unless($path, 404);

        return $this->fileResponse($path);
    }

    public function avatar(Request $request, User $user, ProfileAccess $access): Response
    {
        abort_unless($user->avatar_path && $access->canViewProfile($user, $request->user()), 404);

        if ($request->boolean('full')) {
            return $this->fileResponse($user->avatar_original_path ?? $user->avatar_path);
        }

        if (! str_ends_with(strtolower($user->avatar_path), '.gif')) {
            $size = $request->query('size') === 'profile' ? AvatarVariants::PROFILE : AvatarVariants::SMALL;
            $path = AvatarVariants::paths($user->id, $user->avatar_path)[$size];
            $bytes = AvatarVariants::readVariant($path, $size);
            if ($bytes !== null) {
                return response($bytes, 200, [
                    'Content-Type' => 'image/webp',
                    'Content-Length' => strlen($bytes),
                    'Cache-Control' => 'private, no-store',
                    'X-Content-Type-Options' => 'nosniff',
                ]);
            }
        }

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

    public function messageAttachment(Request $request, DirectMessage $directMessage, ProfileAccess $access): StreamedResponse
    {
        $viewer = $request->user();
        $path = $directMessage->attachment_path;
        abort_unless($viewer && $path, 404);

        $peer = match ($viewer->id) {
            $directMessage->sender_id => $directMessage->recipient,
            $directMessage->recipient_id => $directMessage->sender,
            default => null,
        };
        abort_unless($peer && $access->canMessage($viewer, $peer), 404);

        return $this->fileResponse($path);
    }

    public function audio(Request $request, PlaylistTrack $playlistTrack, ProfileAccess $access, AudioDelivery $delivery): Response
    {
        $playlist = $playlistTrack->playlist;
        $path = $playlistTrack->audio_path;
        abort_unless($path && $access->canViewContent($playlist->user, $playlist->is_public ? 'public' : 'private', $request->user()), 404);

        return $delivery->respond($request, $playlistTrack);
    }

    public function photo(Request $request, ProfilePhoto $profilePhoto, ProfileAccess $access, AlbumPhotoDelivery $delivery): StreamedResponse
    {
        $profilePhoto->loadMissing('album.user');
        $album = $profilePhoto->album;
        $owner = $album->user;

        abort_unless(
            $access->canViewContent($owner, $album->visibility, $request->user()),
            404,
        );

        $kind = $request->query('variant');
        $variant = is_string($kind) ? $profilePhoto->variantPath($kind) : null;

        return $delivery->respond($request, Storage::disk(), $profilePhoto->path, $variant);
    }

    /**
     * @param  array<string, string>  $headers
     */
    private function fileResponse(string $path, array $headers = [], bool $verified = false): StreamedResponse
    {
        $disk = Storage::disk();
        abort_unless($verified || $disk->exists($path), 404);

        return $disk->response($path, headers: [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
            ...$headers,
        ]);
    }
}
