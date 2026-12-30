<?php

namespace App\Http\Controllers;

use App\Models\Playlist;
use App\Models\ProfileTheme;
use App\Models\SocialPost;
use App\Models\TeamInvitation;
use App\Services\FriendDirectory;
use App\Services\PostDiscussions;
use App\Services\ProfileSoundtrack;
use App\Services\SlamBook;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, FriendDirectory $friends, PostDiscussions $discussions, SlamBook $slamBook): Response
    {
        $user = $request->user();
        $feedOnly = $request->hasHeader('X-Akonni-Post-User')
            && $request->header('X-Inertia-Partial-Component') === 'dashboard'
            && $request->header('X-Inertia-Partial-Data') === 'activity';
        if (! $feedOnly && ! $request->hasHeader('X-Akonni-History-User')) {
            $user->forceFill(['last_active_at' => now()])->save();
        }
        $friendIds = $discussions->friendIds();
        $feedUserIds = $friendIds->concat([$user->id])->unique()->values();

        $visiblePosts = $discussions->posts()
            ->with('author:id,name,username,avatar_path,soundtrack')
            ->where('kind', 'post');
        $latestDose = (clone $visiblePosts)->whereNotNull('daily_dose_date')
            ->whereIn('daily_dose_source->category', ['motivation', 'quote'])
            ->latest('daily_dose_date')->first();
        $posts = $visiblePosts
            ->where(fn ($query) => $query->whereIn('user_id', $feedUserIds)->orWhereNotNull('daily_dose_date'))
            ->latest('id')
            ->limit(30)
            ->get();
        if ($latestDose && ! $posts->contains($latestDose)) {
            $posts->push($latestDose);
        }
        $discussions->load($posts);
        $themes = ProfileTheme::query()->where('is_active', true)
            ->whereIn('user_id', $posts->pluck('user_id')->unique())
            ->get(['user_id', 'styles'])->keyBy('user_id');
        $playlists = Playlist::query()
            ->where('is_public', true)
            ->whereIn('id', $posts->pluck('author.soundtrack.playlistId')->filter()->unique())
            ->with('tracks')->get()->keyBy('id');

        $activity = $posts->map(function (SocialPost $post) use ($user, $themes, $playlists, $discussions): array {
            $playlist = $playlists->get($post->author->soundtrack['playlistId'] ?? 0);
            $soundtrack = $playlist && $playlist->user_id === $post->user_id
                ? ProfileSoundtrack::resolve($post->author, collect([ProfileSoundtrack::serializePlaylist($playlist)]))
                : null;

            return [
                'id' => $post->id,
                'canManage' => $post->user_id === $user->id && ! $post->daily_dose_date,
                'discussion' => $discussions->discussion($post),
                'body' => $post->body,
                'dailyDose' => $post->dailyDoseCredit(),
                'imageUrls' => $post->imageUrls(),
                'photos' => $post->galleryPhotos(),
                'soundtrack' => $soundtrack ? [...$soundtrack, 'autoplay' => false] : null,
                'theme' => isset($themes[$post->user_id]) ? Arr::only($themes[$post->user_id]->styles, [
                    'background_image', 'wallpaper_url', 'wallpaper_x', 'wallpaper_y',
                    'appearance', 'background', 'text', 'muted_text', 'panel', 'panel_border', 'primary', 'accent', 'link',
                    'heading_font', 'body_font', 'panel_radius', 'button_radius', 'button_background', 'button_text',
                    'secondary_background', 'secondary_text', 'secondary_border', 'input_background', 'input_text',
                ]) : null,
                'createdAt' => $post->created_at?->diffForHumans(),
                'visibility' => $post->visibility,
                'author' => [
                    'name' => $post->author->name,
                    'username' => $post->author->username,
                    'avatarUrl' => $post->author->avatarUrl(),
                    'profileUrl' => route('profiles.show', $post->author->username),
                ],
            ];
        });

        if ($feedOnly) {
            return Inertia::render('dashboard', ['activity' => $activity]);
        }

        $presence = $friends->presence($friendIds);
        $pendingInvitations = TeamInvitation::query()
            ->with(['inviter', 'team'])
            ->whereRaw('LOWER(email) = ?', [strtolower($user->email)])
            ->whereNull('accepted_at')
            ->where(fn ($query) => $query
                ->whereNull('expires_at')
                ->orWhere('expires_at', '>=', now()))
            ->latest()
            ->get()
            ->map(fn (TeamInvitation $invitation) => [
                'code' => $invitation->code,
                'inviterName' => $invitation->inviter->name,
                'team' => [
                    'name' => $invitation->team->name,
                    'slug' => $invitation->team->slug,
                ],
            ]);

        return Inertia::render('dashboard', [
            'pendingInvitations' => $pendingInvitations,
            'hasCustomizedProfile' => filled($user->avatar_path) || filled($user->bio) || filled($user->soundtrack)
                || ($user->profile_cover['source'] ?? 'default') !== 'default'
                || $user->profileThemes()->where('is_active', true)->exists(),
            'activity' => $activity,
            'dailyDosePostId' => $latestDose?->id,
            ...$presence,
            'onlineFriendCount' => $presence['onlineFriends']->count(),
            'friendCount' => $friendIds->count(),
            'unreadNotifications' => $user->unreadNotifications()->count(),
            'slamBookSuggestion' => $slamBook->suggestion($user),
        ]);
    }
}
