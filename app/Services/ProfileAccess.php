<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserBlock;

class ProfileAccess
{
    public function canViewProfile(User $profile, ?User $viewer): bool
    {
        if (! $viewer) {
            return false;
        }

        if ($viewer->is($profile)) {
            return true;
        }

        if ($this->hasBlockBetween($profile, $viewer)) {
            return false;
        }

        if ($profile->profile_is_private) {
            return $profile->isFriendWith($viewer);
        }

        return true;
    }

    public function canViewContent(User $owner, string $visibility, ?User $viewer): bool
    {
        if ($viewer?->is($owner)) {
            return true;
        }

        if (! $this->canViewProfile($owner, $viewer)) {
            return false;
        }

        return match ($visibility) {
            'public' => true,
            'friends' => $viewer !== null && $owner->isFriendWith($viewer),
            default => false,
        };
    }

    public function canMessage(User $sender, User $recipient): bool
    {
        return ! $sender->is($recipient)
            && ! $this->hasBlockBetween($sender, $recipient)
            && $sender->isFriendWith($recipient);
    }

    public function hasBlockBetween(User $first, User $second): bool
    {
        return UserBlock::query()
            ->where(fn ($query) => $query
                ->where('blocker_id', $first->id)
                ->where('blocked_id', $second->id))
            ->orWhere(fn ($query) => $query
                ->where('blocker_id', $second->id)
                ->where('blocked_id', $first->id))
            ->exists();
    }
}
