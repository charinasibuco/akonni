<?php

namespace App\Policies;

use App\Models\SlamBookEntry;
use App\Models\SlamBookPreference;
use App\Models\User;

class SlamBookEntryPolicy
{
    public function view(User $user, SlamBookEntry $entry): bool
    {
        return $entry->recipient_id === $user->id ||
            (! $entry->is_anonymous && $entry->sender_id === $user->id);
    }

    public function create(User $user, User $recipient): bool
    {
        return ! $user->is($recipient)
            && $user->isFriendWith($recipient)
            && ! $user->hasBlockedRelationshipWith($recipient)
            && (SlamBookPreference::query()->find($recipient->id)?->participates ?? true);
    }

    public function update(User $user, SlamBookEntry $entry): bool
    {
        return $entry->recipient_id === $user->id;
    }

    public function editAnswer(User $user, SlamBookEntry $entry): bool
    {
        return $entry->sender_id === $user->id
            && $user->isFriendWith($entry->recipient)
            && ! $user->hasBlockedRelationshipWith($entry->recipient);
    }

    public function react(User $user, SlamBookEntry $entry): bool
    {
        return $this->update($user, $entry)
            && $entry->status === 'approved'
            && $entry->visibility === 'friends'
            && $user->isFriendWith($entry->sender)
            && ! $user->hasBlockedRelationshipWith($entry->sender);
    }

    public function delete(User $user, SlamBookEntry $entry): bool
    {
        return $entry->recipient_id === $user->id || $entry->sender_id === $user->id;
    }
}
