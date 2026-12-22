<?php

namespace App\Services;

use App\Models\Friendship;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class FriendDirectory
{
    /**
     * @param  Builder<User>  $users
     * @return Builder<User>
     */
    public function excludeOfficialAccount(Builder $users): Builder
    {
        $accountId = (int) config('daily-dose.account_id');

        return $accountId
            ? $users->where('id', '<>', $accountId)
            : $users->whereRaw('lower(username) <> ?', ['akonni']);
    }

    /**
     * @param  Collection<int, int>  $friendIds
     * @return Builder<User>
     */
    public function visibleUsers(?User $viewer, Collection $friendIds): Builder
    {
        $id = $viewer?->id;
        $users = User::query();
        if (! $id) {
            return $users->where('profile_is_private', false);
        }

        return $users->where(fn ($query) => $query->where('profile_is_private', false)
            ->orWhere('id', $id)->orWhereIn('id', $friendIds))
            ->whereNotIn('id', UserBlock::query()->select('blocked_id')->where('blocker_id', $id))
            ->whereNotIn('id', UserBlock::query()->select('blocker_id')->where('blocked_id', $id));
    }

    /** @return Collection<int, int> */
    public function friendIds(User $user): Collection
    {
        $friendships = Friendship::query()
            ->where('status', 'accepted')
            ->where(fn ($query) => $query
                ->where('requester_id', $user->id)
                ->orWhere('addressee_id', $user->id))
            ->get(['requester_id', 'addressee_id'])
            ->toBase();
        $friendIds = $friendships->map(fn (Friendship $friendship): int => $friendship->requester_id === $user->id
                ? $friendship->addressee_id
                : $friendship->requester_id,
        );
        $blockedIds = UserBlock::query()
            ->where(fn ($query) => $query
                ->where('blocker_id', $user->id)
                ->orWhere('blocked_id', $user->id))
            ->get(['blocker_id', 'blocked_id'])
            ->toBase()
            ->flatMap(fn (UserBlock $block): array => [$block->blocker_id, $block->blocked_id]);

        return $friendIds->diff($blockedIds)->unique()->values();
    }

    /**
     * @param  Collection<int, int>  $friendIds
     * @return Builder<User>
     */
    private function activeFriends(Collection $friendIds): Builder
    {
        return User::query()
            ->whereIn('id', $friendIds)
            ->where('show_online_status', true)
            ->whereNotNull('last_active_at')
            ->where('last_active_at', '<=', now());
    }

    /** @return array{id:int, name:string, username:string, profileUrl:string, avatarUrl:string|null} */
    private function identity(User $friend): array
    {
        return [
            'id' => $friend->id,
            'name' => $friend->name,
            'username' => $friend->username,
            'avatarUrl' => $friend->avatar_path ? route('media.avatar', $friend->username) : null,
            'profileUrl' => route('profiles.show', $friend->username),
        ];
    }

    /** @param Collection<int, int> $friendIds */
    public function onlineCount(Collection $friendIds): int
    {
        return $this->activeFriends($friendIds)->where('last_active_at', '>=', now()->subMinutes(5))->count();
    }

    /**
     * @param  Collection<int, int>  $friendIds
     * @return Collection<int, array{id:int, name:string, username:string, profileUrl:string, avatarUrl:string|null}>
     */
    public function online(Collection $friendIds, ?int $limit = 12): Collection
    {
        return $this->activeFriends($friendIds)
            ->where('last_active_at', '>=', now()->subMinutes(5))
            ->orderBy('name')
            ->orderBy('id')
            ->when($limit !== null, fn ($query) => $query->limit($limit))
            ->get(['id', 'name', 'username', 'avatar_path'])
            ->map(fn (User $friend): array => $this->identity($friend));
    }

    /**
     * @param  Collection<int, int>  $friendIds
     * @return array{onlineFriends:Collection, recentFriends:Collection, presenceTime:int}
     */
    public function presence(Collection $friendIds): array
    {
        $online = $this->online($friendIds, null);
        $recent = $online->isNotEmpty() ? collect() : $this->activeFriends($friendIds)
            ->where('last_active_at', '<', now()->subMinutes(5))
            ->latest('last_active_at')->orderBy('id')
            ->get(['id', 'name', 'username', 'avatar_path', 'last_active_at'])
            ->map(fn (User $friend): array => [
                ...$this->identity($friend),
                'lastActiveAt' => $friend->last_active_at->getTimestamp(),
            ]);

        return ['onlineFriends' => $online, 'recentFriends' => $recent, 'presenceTime' => now()->getTimestamp()];
    }
}
