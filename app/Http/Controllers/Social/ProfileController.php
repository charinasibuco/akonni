<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Bulletin;
use App\Models\Friendship;
use App\Models\ProfileVisit;
use App\Models\SocialPost;
use App\Models\Testimonial;
use App\Models\TestimonialComment;
use App\Models\User;
use App\Models\UserBlock;
use App\Notifications\SocialActivityNotification;
use App\Services\FriendDirectory;
use App\Services\PostDiscussions;
use App\Services\ProfileAccess;
use App\Services\ProfileSoundtrack;
use App\Services\SlamBook;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class ProfileController extends Controller
{
    public function preview(Request $request, ProfileAccess $access, FriendDirectory $friends, PostDiscussions $discussions, SlamBook $slamBook): HttpResponse
    {
        $response = $this->show($request, $request->user(), $access, $friends, $discussions, $slamBook)
            ->toResponse($request);

        $response->headers->set('Content-Security-Policy', "frame-ancestors 'self'", false);

        return $response;
    }

    public function show(Request $request, User $user, ProfileAccess $access, FriendDirectory $friends, PostDiscussions $discussions, SlamBook $slamBook): Response
    {
        $viewer = $request->user();
        abort_unless($access->canViewProfile($user, $viewer), 404);

        $isOwner = $viewer?->is($user) ?? false;
        $previewing = $request->routeIs('profiles.preview');
        $updatesOnly = $isOwner && $request->hasHeader('X-Akonni-Post-User')
            && $request->header('X-Inertia-Partial-Component') === 'profiles/show'
            && $request->header('X-Inertia-Partial-Data') === 'profile.posts,profile.postCount';
        if (! $updatesOnly && $viewer && $request->isMethod('GET') && ! $previewing && ! $request->prefetch()
            && ! $request->hasHeader('X-Akonni-History-User')) {
            $activeUser = $isOwner ? $user : $viewer;
            $activeUser->forceFill(['last_active_at' => now()])->save();

            if (! $isOwner && $user->allow_profile_visits && $viewer->share_profile_visits_from !== null) {
                $this->recordSharedVisit($user, $viewer);
            }
        }

        $relationship = $viewer && ! $isOwner
            ? Friendship::query()->whereIn('status', ['accepted', 'pending'])
                ->whereIn('requester_id', [$viewer->id, $user->id])
                ->whereIn('addressee_id', [$viewer->id, $user->id])
                ->whereColumn('requester_id', '!=', 'addressee_id')
                ->orderBy('status')
                ->first()
            : null;
        $isFriend = $relationship?->status === 'accepted';
        $focusedPostId = $request->integer('post');
        $visiblePosts = $discussions->posts()
            ->with('author:id,name,username,avatar_path')
            ->where(fn ($query) => $query
                ->where('user_id', $user->id)
                ->orWhere('profile_user_id', $user->id));
        $posts = (clone $visiblePosts)
            ->latest('created_at')
            ->latest('id')
            ->limit(40)
            ->get();
        $postCount = $posts->count() < 40 ? $posts->count() : $visiblePosts->count();
        if ($focusedPostId > 0 && $postCount > $posts->count() && ! $posts->contains($focusedPostId)) {
            // Keep older permalinks reachable without promoting them above newer updates.
            $focused = $visiblePosts->find($focusedPostId);
            if ($focused) {
                $posts->pop();
                $posts->push($focused);
            }
        }
        $discussions->load($posts);
        $posts = $posts
            ->map(fn (SocialPost $post): array => [
                'id' => $post->id,
                'focused' => $post->id === $focusedPostId,
                'canManage' => $post->kind === 'post' && $post->user_id === $viewer?->id && ! $post->daily_dose_date,
                'discussion' => $discussions->discussion($post),
                'visibility' => $post->visibility,
                'kind' => $post->kind,
                'body' => $post->body,
                'dailyDose' => $post->dailyDoseCredit(),
                'imageUrls' => $post->imageUrls(),
                'photos' => $post->galleryPhotos(),
                'createdAt' => $post->created_at?->toIso8601String(),
                'author' => [
                    'name' => $post->author->name,
                    'username' => $post->author->username,
                    'avatarUrl' => $post->author->avatarUrl(),
                ],
            ])
            ->values();

        if ($updatesOnly) {
            return Inertia::render('profiles/show', ['profile' => compact('posts', 'postCount')]);
        }

        $bulletins = Bulletin::query()
            ->where('user_id', $user->id)
            ->latest('id')
            ->limit(20)
            ->get()
            ->filter(fn (Bulletin $bulletin): bool => $access->canViewContent(
                $user,
                $bulletin->visibility,
                $viewer,
            ))
            ->map(fn (Bulletin $bulletin): array => [
                'id' => $bulletin->id,
                'title' => $bulletin->title,
                'body' => $bulletin->body,
                'imageUrl' => $bulletin->imageUrl(),
                'visibility' => $bulletin->visibility,
                'createdAt' => $bulletin->created_at?->toIso8601String(),
            ])
            ->values();

        $blockedNoteAuthors = $isOwner ? UserBlock::query()
            ->where(fn ($query) => $query->where('blocker_id', $user->id)->orWhere('blocked_id', $user->id))
            ->get(['blocker_id', 'blocked_id'])
            ->flatMap(fn (UserBlock $block): array => [$block->blocker_id, $block->blocked_id]) : collect();

        $testimonials = Testimonial::query()
            ->with(['author:id,name,username,avatar_path', 'comments.author:id,name,username,avatar_path'])
            ->where('profile_user_id', $user->id)
            ->where(fn ($query) => $query
                ->where('status', 'approved')
                ->when($isOwner, fn ($pendingQuery) => $pendingQuery->orWhere('status', 'pending'))
                ->when($viewer && ! $isOwner, fn ($authorQuery) => $authorQuery->orWhere(fn ($ownPending) => $ownPending
                    ->where('status', 'pending')
                    ->where('author_id', $viewer->id))))
            ->latest('id')
            ->limit(12)
            ->get()
            ->map(fn (Testimonial $testimonial): array => [
                'id' => $testimonial->id,
                'body' => $testimonial->body,
                'prompt' => $testimonial->prompt,
                'reaction' => $testimonial->reaction,
                'imageUrl' => $testimonial->imageUrl(),
                'status' => $testimonial->status,
                'isAuthor' => $viewer !== null && $testimonial->author_id === $viewer->id,
                'canComment' => ($isOwner && ! $blockedNoteAuthors->contains($testimonial->author_id))
                    || ($viewer !== null && $testimonial->author_id === $viewer->id),
                'comments' => $testimonial->comments->map(fn (TestimonialComment $comment): array => [
                    'id' => $comment->id,
                    'body' => $comment->body,
                    'author' => [
                        'name' => $comment->author->name,
                        'username' => $comment->author->username,
                        'avatarUrl' => $comment->author->avatarUrl(),
                    ],
                    'createdAt' => $comment->created_at?->diffForHumans(),
                ]),
                'author' => [
                    'name' => $testimonial->author->name,
                    'username' => $testimonial->author->username,
                    'avatarUrl' => $testimonial->author->avatarUrl(),
                ],
            ]);

        $albums = $user->photoAlbums()
            ->withCount('photos')
            ->latest('id')
            ->get()
            ->filter(fn ($album): bool => $access->canViewContent(
                $user,
                $album->visibility,
                $viewer,
            ))
            ->map(fn ($album): array => [
                'id' => $album->id,
                'name' => $album->name,
                'description' => $album->description,
                'photoCount' => $album->photos_count,
                'visibility' => $album->visibility,
                'photos' => $album->photos()
                    ->latest('id')
                    ->limit(6)
                    ->get()
                    ->map(fn ($photo): array => [
                        'id' => $photo->id,
                        'caption' => $photo->caption,
                        'url' => route('media.photos.show', $photo),
                    ]),
            ])
            ->values();

        $playlists = ProfileSoundtrack::playlists($user, $isOwner);

        $activeTheme = $user->profileThemes()->where('is_active', true)->first();
        $themeLove = $activeTheme ? [
            'count' => $activeTheme->lovers()->count(),
            'loved' => $viewer && ! $isOwner
                ? $activeTheme->lovers()->where('user_id', $viewer->id)->exists()
                : false,
            'canReact' => $viewer !== null && ! $isOwner,
        ] : null;
        $pendingFriendRequest = $isFriend ? null : $relationship;

        return Inertia::render('profiles/show', [
            'coverImages' => $isOwner ? User::COVER_IMAGES : [],
            'slamBook' => config('slam-book.enabled') ? $slamBook->profile($user, $viewer, $access) : null,
            'profile' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'bio' => $user->bio,
                'location' => $user->location,
                'avatarUrl' => $user->avatarUrl(),
                'avatarCrop' => $isOwner ? $user->avatar_crop : null,
                'cover' => $user->profileCover(),
                'isPrivate' => $user->profile_is_private,
                'online' => $user->show_online_status
                    && ($isOwner || $user->last_active_at?->greaterThan(now()->subMinutes(5))),
                'posts' => $posts,
                'postCount' => $postCount,
                'bulletins' => $bulletins,
                'testimonials' => $testimonials,
                'albums' => $albums,
                'playlists' => $playlists,
                'soundtrack' => ProfileSoundtrack::resolve($user, $playlists),
                'theme' => $activeTheme?->styles,
            ],
            'isOwner' => $isOwner,
            'previewing' => $previewing,
            ...($isOwner ? $friends->presence($discussions->friendIds()) : ['onlineFriends' => []]),
            'isFriend' => $isFriend,
            'friendshipId' => $isFriend ? $relationship->id : null,
            'pendingFriendRequest' => $pendingFriendRequest ? [
                'requestId' => $pendingFriendRequest->id,
                'incoming' => $pendingFriendRequest->addressee_id === $viewer->id,
            ] : null,
            'canLeaveTestimonial' => $viewer !== null && $isFriend && ! $isOwner,
            'pendingTestimonialsCount' => $isOwner
                ? Testimonial::query()
                    ->where('profile_user_id', $user->id)
                    ->where('status', 'pending')
                    ->count()
                : 0,
            'approvedTestimonialsCount' => Testimonial::query()
                ->where('profile_user_id', $user->id)
                ->where('status', 'approved')
                ->count(),
            'themeLove' => $themeLove,
            'recentlyPoked' => $viewer && ! $isOwner
                ? $user->notifications()
                    ->where('data->activity', 'poke')
                    ->where('data->actor_id', $viewer->id)
                    ->where('created_at', '>=', now()->subMinute())
                    ->exists()
                : false,
            'featuredFriends' => User::query()
                ->join('featured_friends', 'users.id', '=', 'featured_friends.friend_id')
                ->where('featured_friends.user_id', $user->id)
                ->orderBy('featured_friends.created_at')
                ->limit(12)
                ->get(['users.id', 'users.name', 'users.username', 'users.avatar_path'])
                ->map(fn (User $friend): array => [
                    'id' => $friend->id,
                    'name' => $friend->name,
                    'username' => $friend->username,
                    'avatarUrl' => $friend->avatarUrl(),
                ]),
            'visitors' => $isOwner && $user->show_profile_visits
                ? ProfileVisit::visibleFor($user)
                    ->with('visitorUser:id,name,username,avatar_path')
                    ->latest('visited_at')
                    ->limit(12)
                    ->get()
                    ->map(fn (ProfileVisit $visit): array => [
                        'name' => $visit->visitorUser->name,
                        'username' => $visit->visitorUser->username,
                        'avatarUrl' => $visit->visitorUser->avatarUrl(),
                        'visitedAt' => $visit->visited_at->diffForHumans(),
                    ])
                : [],
        ]);
    }

    private function recordSharedVisit(User $owner, User $viewer): void
    {
        DB::transaction(function () use ($owner, $viewer): void {
            $members = User::query()->whereKey([$owner->id, $viewer->id])
                ->orderBy('id')->lockForUpdate()
                ->get(['id', 'allow_profile_visits', 'share_profile_visits_from'])->keyBy('id');
            if (! $members->get($owner->id)?->allow_profile_visits ||
                $members->get($viewer->id)?->share_profile_visits_from === null) {
                return;
            }

            $now = now();
            $visit = ProfileVisit::query()->firstOrNew([
                'profile_user_id' => $owner->id,
                'visitor_user_id' => $viewer->id,
            ]);
            $newVisit = ! $visit->exists || $visit->visited_at->lte($now->copy()->subMinutes(5));
            $visit->visited_at = $now;
            $visit->save();

            if ($newVisit) {
                $owner->notify(new SocialActivityNotification(
                    'profile_visit',
                    $viewer,
                    $viewer->name.' visited your profile.',
                    route('profiles.show', $viewer->username),
                ));
            }
        }, attempts: 3);
    }
}
