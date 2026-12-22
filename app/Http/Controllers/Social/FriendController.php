<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Friendship;
use App\Models\User;
use App\Models\UserBlock;
use App\Notifications\SocialActivityNotification;
use App\Services\FriendDirectory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class FriendController extends Controller
{
    public function presence(Request $request, FriendDirectory $directory): JsonResponse
    {
        return response()->json(
            $directory->presence($directory->friendIds($request->user())),
            200,
            ['Cache-Control' => 'private, no-store'],
        );
    }

    public function search(Request $request, FriendDirectory $directory): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required', 'string', 'max:80'],
            'page' => ['sometimes', 'integer', 'between:1,10000'],
            'friends_only' => ['sometimes', 'boolean'],
            'find_friends' => ['sometimes', 'boolean'],
        ]);
        $viewer = $request->user();
        $term = trim(ltrim($data['q'], '@'));
        if ($term === '') {
            return response()->json(['people' => [], 'more' => false]);
        }
        $pattern = '%'.strtr(mb_strtolower($term), ['!' => '!!', '%' => '!%', '_' => '!_']).'%';

        $friendIds = $directory->friendIds($viewer);
        $findFriends = $request->boolean('find_friends');
        $matches = $this->excludeOfficialAccount($directory->visibleUsers($viewer, $friendIds))
            ->where('id', '<>', $viewer->id)
            ->when($request->boolean('friends_only'), fn ($query) => $query->whereIn('id', $friendIds))
            ->when($findFriends, fn ($query) => $query
                ->whereNotIn('id', $viewer->sentFriendRequests()->select('addressee_id'))
                ->whereNotIn('id', $viewer->receivedFriendRequests()->select('requester_id')))
            ->where(fn ($query) => $query->whereRaw("lower(name) like ? escape '!'", [$pattern])
                ->orWhereRaw("lower(username) like ? escape '!'", [$pattern]))
            ->orderByRaw('case when lower(username) = ? then 0 when lower(name) = ? then 1 else 2 end', [mb_strtolower($term), mb_strtolower($term)])
            ->orderBy('name')->orderBy('id')
            ->simplePaginate(8, ['id', 'name', 'username', 'avatar_path']);

        return response()->json([
            'people' => $matches->getCollection()->map(fn (User $person): array => [
                ...($findFriends ? ['id' => $person->id] : []),
                'name' => $person->name,
                'username' => $person->username,
                'avatarUrl' => $person->avatar_path ? route('media.avatar', $person->username) : null,
            ]),
            'more' => $matches->hasMorePages(),
        ], 200, ['Cache-Control' => 'private, no-store']);
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $friendships = Friendship::query()
            ->with(['requester:id,name,username,avatar_path,last_active_at,show_online_status', 'addressee:id,name,username,avatar_path,last_active_at,show_online_status'])
            ->where('status', 'accepted')
            ->where(fn ($query) => $query
                ->where('requester_id', $user->id)
                ->orWhere('addressee_id', $user->id))
            ->latest('accepted_at')
            ->get();

        $featuredFriendIds = DB::table('featured_friends')
            ->where('user_id', $user->id)
            ->pluck('friend_id');
        $friends = $friendships
            ->map(function (Friendship $friendship) use ($user, $featuredFriendIds): array {
                $friend = $friendship->requester_id === $user->id ? $friendship->addressee : $friendship->requester;

                return [
                    ...$this->friendData($friend),
                    'friendshipId' => $friendship->id,
                    'isFeatured' => $featuredFriendIds->contains($friend->id),
                ];
            })->values();

        $incoming = $user->receivedFriendRequests()
            ->with('requester:id,name,username,avatar_path')
            ->where('status', 'pending')
            ->latest('id')
            ->get()
            ->map(fn (Friendship $friendship): array => [
                'requestId' => $friendship->id,
                ...$this->friendData($friendship->requester),
            ]);

        $outgoing = $user->sentFriendRequests()
            ->with('addressee:id,name,username,avatar_path')
            ->where('status', 'pending')
            ->latest('id')
            ->get()
            ->map(fn (Friendship $friendship): array => [
                'requestId' => $friendship->id,
                ...$this->friendData($friendship->addressee),
            ]);
        $friendIds = collect($friendships->map(fn (Friendship $friendship): int => $friendship->requester_id === $user->id
                ? $friendship->addressee_id
                : $friendship->requester_id,
        )->all());
        $blockedIds = UserBlock::query()
            ->where('blocker_id', $user->id)
            ->pluck('blocked_id');
        $blockedByIds = UserBlock::query()
            ->where('blocked_id', $user->id)
            ->pluck('blocker_id');

        $suggestions = $this->excludeOfficialAccount(User::query())
            ->where('id', '<>', $user->id)
            ->whereNotIn('id', $friendIds->merge($outgoing->pluck('id'))->merge($incoming->pluck('id'))->merge($blockedIds)->merge($blockedByIds)->unique())
            ->inRandomOrder()
            ->limit(12)
            ->get(['id', 'name', 'username', 'bio', 'avatar_path'])
            ->map(fn (User $suggestion): array => [
                ...$this->friendData($suggestion),
                'bio' => $suggestion->bio,
            ]);

        return Inertia::render('social/friends', [
            'friends' => $friends,
            'incomingRequests' => $incoming,
            'outgoingRequests' => $outgoing,
            'suggestions' => $suggestions,
        ]);
    }

    /**
     * @param  Builder<User>  $users
     * @return Builder<User>
     */
    private function excludeOfficialAccount(Builder $users): Builder
    {
        $accountId = (int) config('daily-dose.account_id');

        return $accountId
            ? $users->where('id', '<>', $accountId)
            : $users->whereRaw('lower(username) <> ?', ['akonni']);
    }

    public function store(Request $request, User $user): RedirectResponse
    {
        $requester = $request->user();
        abort_unless(! $requester->is($user), 422);
        abort_unless(! $requester->hasBlockedRelationshipWith($user), 404);

        $reverseRequest = $requester->receivedFriendRequests()->where('requester_id', $user->id)->first();
        if ($reverseRequest) {
            return $this->update($request, $reverseRequest);
        }

        $friendship = Friendship::query()->firstOrCreate(
            ['requester_id' => $requester->id, 'addressee_id' => $user->id],
            ['status' => 'pending'],
        );

        abort_if($friendship->status === 'accepted', 409);

        if ($friendship->wasRecentlyCreated) {
            $user->notify(new SocialActivityNotification(
                'friend_request',
                $requester,
                "{$requester->name} sent you a friend request.",
                route('profiles.show', $requester->username),
            ));
        }

        return back();
    }

    public function update(Request $request, Friendship $friendship): RedirectResponse
    {
        $user = $request->user();
        abort_unless($friendship->addressee_id === $user->id, 403);
        abort_if($user->hasBlockedRelationshipWith($friendship->requester), 404);

        $updated = Friendship::query()->whereKey($friendship->id)->where('status', 'pending')
            ->update(['status' => 'accepted', 'accepted_at' => now()]);
        abort_unless($updated, 404);
        $this->clearRequestNotification($friendship);
        $friendship->requester->notify(new SocialActivityNotification(
            'friend_request_accepted',
            $user,
            "{$user->name} accepted your friend request.",
            route('profiles.show', $user->username),
        ));

        return back();
    }

    public function cancel(Request $request, Friendship $friendship): RedirectResponse
    {
        abort_unless($friendship->requester_id === $request->user()->id, 403);

        return $this->dismiss($friendship);
    }

    public function decline(Request $request, Friendship $friendship): RedirectResponse
    {
        abort_unless($friendship->addressee_id === $request->user()->id, 403);

        return $this->dismiss($friendship);
    }

    private function dismiss(Friendship $friendship): RedirectResponse
    {
        $deleted = Friendship::query()->whereKey($friendship->id)->where('status', 'pending')->delete();
        abort_unless($deleted, 404);
        $this->clearRequestNotification($friendship);

        return back();
    }

    private function clearRequestNotification(Friendship $friendship): void
    {
        $friendship->addressee->notifications()
            ->where('data->activity', 'friend_request')
            ->where('data->actor_id', $friendship->requester_id)
            ->delete();
    }

    public function destroy(Request $request, Friendship $friendship): RedirectResponse
    {
        abort_unless(in_array($request->user()->id, [
            $friendship->requester_id,
            $friendship->addressee_id,
        ], true), 403);

        abort_unless($friendship->status === 'accepted', 404);
        $pair = [$friendship->requester_id, $friendship->addressee_id];
        DB::transaction(function () use ($friendship, $pair): void {
            $friendship->delete();
            DB::table('featured_friends')
                ->whereIn('user_id', $pair)
                ->whereIn('friend_id', $pair)
                ->delete();
        });

        $formerFriend = $friendship->requester_id === $request->user()->id
            ? $friendship->addressee
            : $friendship->requester;

        if ($formerFriend->profile_is_private) {
            return to_route('friends.index');
        }

        return back();
    }

    public function block(Request $request, User $user): RedirectResponse
    {
        $blocker = $request->user();
        abort_unless(! $blocker->is($user), 422);

        DB::transaction(function () use ($blocker, $user): void {
            UserBlock::query()->firstOrCreate([
                'blocker_id' => $blocker->id,
                'blocked_id' => $user->id,
            ]);

            Friendship::query()
                ->where(fn ($query) => $query
                    ->where('requester_id', $blocker->id)
                    ->where('addressee_id', $user->id))
                ->orWhere(fn ($query) => $query
                    ->where('requester_id', $user->id)
                    ->where('addressee_id', $blocker->id))
                ->delete();
        });

        return back();
    }

    public function unblock(Request $request, User $user): RedirectResponse
    {
        UserBlock::query()
            ->where('blocker_id', $request->user()->id)
            ->where('blocked_id', $user->id)
            ->delete();

        return back();
    }

    public function feature(Request $request, User $user): RedirectResponse
    {
        $owner = $request->user();
        abort_unless($owner->isFriendWith($user) && ! $owner->hasBlockedRelationshipWith($user), 403);

        DB::table('featured_friends')->insertOrIgnore([
            'user_id' => $owner->id,
            'friend_id' => $user->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return back();
    }

    public function unfeature(Request $request, User $user): RedirectResponse
    {
        DB::table('featured_friends')
            ->where('user_id', $request->user()->id)
            ->where('friend_id', $user->id)
            ->delete();

        return back();
    }

    /**
     * @return array{id: int, name: string, username: string, avatarUrl: ?string, online: bool, profileUrl: string}
     */
    private function friendData(User $friend): array
    {
        return [
            'id' => $friend->id,
            'name' => $friend->name,
            'username' => $friend->username,
            'avatarUrl' => $friend->avatarUrl(),
            'online' => $friend->show_online_status
                && $friend->last_active_at?->greaterThan(now()->subMinutes(5)),
            'profileUrl' => route('profiles.show', $friend->username),
        ];
    }
}
