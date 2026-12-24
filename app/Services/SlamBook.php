<?php

namespace App\Services;

use App\Models\Friendship;
use App\Models\ProfileVisit;
use App\Models\SlamBookAnswer;
use App\Models\SlamBookEntry;
use App\Models\SlamBookPreference;
use App\Models\SlamBookQuestion;
use App\Models\SlamBookSuggestion;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Support\Collection;

class SlamBook
{
    /** @return array<string, mixed> */
    public function profile(User $owner, ?User $viewer, ProfileAccess $access): array
    {
        $isOwner = $viewer?->is($owner) ?? false;
        $questions = SlamBookQuestion::query()->where('type', 'personal')->where('is_active', true)
            ->orderBy('display_order')->get(['id', 'category', 'prompt']);
        $answers = SlamBookAnswer::query()->where('user_id', $owner->id)
            ->whereIn('question_id', $questions->pluck('id'))->get()->keyBy('question_id');
        $personal = $questions->filter(fn (SlamBookQuestion $question): bool => $isOwner ||
            ($answers->has($question->id) && $access->canViewContent($owner, $answers[$question->id]->visibility, $viewer)))
            ->map(function (SlamBookQuestion $question) use ($answers, $isOwner): array {
                $answer = $answers->get($question->id);

                return [
                    'id' => $question->id,
                    'answerId' => $isOwner ? $answer?->id : null,
                    'category' => $question->category,
                    'prompt' => $question->prompt,
                    'answer' => $answer?->answer,
                    'visibility' => $isOwner ? ($answer?->visibility ?? 'friends') : null,
                ];
            })->values();

        $allowedSenderIds = null;
        if (! $isOwner) {
            $blockedIds = UserBlock::query()->where('blocker_id', $owner->id)->orWhere('blocked_id', $owner->id)
                ->get(['blocker_id', 'blocked_id'])->flatMap(fn (UserBlock $block): array => [$block->blocker_id, $block->blocked_id]);
            $allowedSenderIds = Friendship::query()->where('status', 'accepted')
                ->where(fn ($query) => $query->where('requester_id', $owner->id)->orWhere('addressee_id', $owner->id))
                ->get(['requester_id', 'addressee_id'])
                ->map(fn (Friendship $friendship): int => $friendship->requester_id === $owner->id
                    ? $friendship->addressee_id : $friendship->requester_id)->diff($blockedIds);
        }
        $entries = SlamBookEntry::query()->with(['question:id,prompt', 'sender:id,name,username,avatar_path'])
            ->where('recipient_id', $owner->id)
            ->when(! $isOwner, fn ($query) => $query->where('status', 'approved')->where('visibility', 'friends'))
            ->latest('id')->limit(50)->get()
            ->filter(fn (SlamBookEntry $entry): bool => $isOwner ||
                ($allowedSenderIds->contains($entry->sender_id)
                    && $access->canViewContent($owner, $entry->visibility, $viewer)))
            ->map(function (SlamBookEntry $entry) use ($isOwner): array {
                $named = ! $entry->is_anonymous && $entry->sender !== null;

                return [
                    'id' => $entry->id,
                    'question' => str_replace('{friend}', 'me', $entry->question->prompt),
                    'answer' => $entry->answer,
                    'isAnonymous' => $entry->is_anonymous,
                    'reaction' => $entry->status === 'approved' && $entry->visibility === 'friends' ? $entry->reaction : null,
                    'status' => $isOwner ? $entry->status : null,
                    'visibility' => $isOwner ? $entry->visibility : null,
                    'author' => [
                        'name' => $named ? $entry->sender->name : 'A Secret Friend',
                        'avatarUrl' => $named ? $entry->sender->avatarUrl() : null,
                        'profileUrl' => $named ? route('profiles.show', $entry->sender->username) : null,
                    ],
                ];
            })->values();

        $preference = SlamBookPreference::query()->find($owner->id);
        $canSign = $viewer !== null && ! $isOwner && $viewer->isFriendWith($owner)
            && ! $viewer->hasBlockedRelationshipWith($owner) && ($preference?->participates ?? true);
        $friendQuestions = $canSign ? SlamBookQuestion::query()->where('type', 'friend')->where('is_active', true)
            ->whereNotIn('id', SlamBookEntry::query()->where('sender_id', $viewer->id)
                ->where('recipient_id', $owner->id)->select('question_id'))
            ->orderBy('display_order')->get(['id', 'prompt'])
            ->map(fn (SlamBookQuestion $question): array => [
                'id' => $question->id,
                'prompt' => str_replace('{friend}', $owner->name, $question->prompt),
            ])->values() : collect();

        return [
            'personal' => $personal,
            'entries' => $entries,
            'friendQuestions' => $friendQuestions,
            'preferences' => $isOwner ? [
                'participates' => $preference?->participates ?? true,
                'allowAnonymous' => $preference?->allow_anonymous ?? true,
                'showSuggestions' => $preference?->show_suggestions ?? true,
                'useVisitHistory' => $preference?->use_visit_history ?? true,
            ] : null,
            'canSign' => $canSign,
            'allowAnonymous' => $preference?->allow_anonymous ?? true,
        ];
    }

    /** @return array<string, mixed>|null */
    public function suggestion(User $user): ?array
    {
        if (! config('slam-book.enabled')) {
            return null;
        }
        $preference = SlamBookPreference::query()->find($user->id);
        if (! ($preference?->show_suggestions ?? true)) {
            return null;
        }
        $today = now()->toDateString();
        $suggestion = SlamBookSuggestion::query()->where('user_id', $user->id)
            ->whereDate('suggested_on', $today)->first();
        if (! $suggestion) {
            $suggestion = $this->chooseSuggestion($user, $preference, $today);
        }
        if ($suggestion->hidden || ($suggestion->question && ! $suggestion->question->is_active)) {
            return null;
        }
        if (! $suggestion->question) {
            return ['day' => $today, 'recipient' => null, 'question' => null, 'allowAnonymous' => false];
        }
        if ($suggestion->recipient && (! $user->isFriendWith($suggestion->recipient)
            || $user->hasBlockedRelationshipWith($suggestion->recipient)
            || ! (SlamBookPreference::query()->find($suggestion->recipient_id)?->participates ?? true))) {
            return null;
        }
        $completed = $suggestion->recipient
            ? SlamBookEntry::query()->where('sender_id', $user->id)->where('recipient_id', $suggestion->recipient_id)
                ->where('question_id', $suggestion->question_id)->first(['id', 'answer', 'is_anonymous', 'status'])
            : SlamBookAnswer::query()->where('user_id', $user->id)
                ->where('question_id', $suggestion->question_id)->first(['id', 'answer', 'visibility']);

        return [
            'day' => $today,
            'recipient' => $suggestion->recipient ? [
                'id' => $suggestion->recipient->id,
                'name' => $suggestion->recipient->name,
                'avatarUrl' => $suggestion->recipient->avatarUrl(),
                'profileUrl' => route('profiles.show', $suggestion->recipient->username),
            ] : null,
            'question' => [
                'id' => $suggestion->question->id,
                'prompt' => $suggestion->recipient
                    ? str_replace('{friend}', $suggestion->recipient->name, $suggestion->question->prompt)
                    : $suggestion->question->prompt,
            ],
            'allowAnonymous' => $suggestion->recipient
                ? (SlamBookPreference::query()->find($suggestion->recipient_id)?->allow_anonymous ?? true) : false,
            'completed' => $completed ? [
                'id' => $completed->id,
                'answer' => $completed->answer,
                'isAnonymous' => $suggestion->recipient ? $completed->is_anonymous : false,
                'status' => $suggestion->recipient ? $completed->status : null,
                'visibility' => $suggestion->recipient ? null : $completed->visibility,
            ] : null,
        ];
    }

    public function another(User $user): void
    {
        $today = now()->toDateString();
        $current = SlamBookSuggestion::query()->where('user_id', $user->id)
            ->whereDate('suggested_on', $today)->first();
        if (! $current || $current->hidden) {
            return;
        }
        $skipped = $current->skipped_recipient_ids ?? [];
        if ($current->recipient_id) {
            $skipped[] = $current->recipient_id;
        }
        $this->chooseSuggestion($user, SlamBookPreference::query()->find($user->id), $today, array_unique($skipped));
    }

    /** @param array<int, int> $skipped */
    private function chooseSuggestion(User $user, ?SlamBookPreference $preference, string $today, array $skipped = []): SlamBookSuggestion
    {
        $questionIds = SlamBookQuestion::query()->where('type', 'friend')->where('is_active', true)
            ->orderBy('display_order')->pluck('id');
        $friendIds = Friendship::query()->where('status', 'accepted')
            ->where(fn ($query) => $query->where('requester_id', $user->id)->orWhere('addressee_id', $user->id))
            ->get(['requester_id', 'addressee_id'])->toBase()
            ->map(fn (Friendship $friendship): int => $friendship->requester_id === $user->id
                ? $friendship->addressee_id : $friendship->requester_id)->unique()->values();
        $blockedIds = UserBlock::query()->where('blocker_id', $user->id)->orWhere('blocked_id', $user->id)
            ->get(['blocker_id', 'blocked_id'])->flatMap(fn (UserBlock $block): array => [$block->blocker_id, $block->blocked_id]);
        $disabledIds = SlamBookPreference::query()->whereIn('user_id', $friendIds)->where('participates', false)->pluck('user_id');
        $recentIds = SlamBookSuggestion::query()->where('user_id', $user->id)
            ->whereNotNull('recipient_id')
            ->where('suggested_on', '>=', now()->subDays(7)->toDateString())->pluck('recipient_id');
        $eligibleIds = $friendIds->diff($blockedIds)->diff($disabledIds)->diff($recentIds)->diff($skipped)->values();
        $answered = SlamBookEntry::query()->where('sender_id', $user->id)
            ->whereIn('recipient_id', $eligibleIds)->get(['recipient_id', 'question_id'])
            ->groupBy('recipient_id')->map(fn (Collection $entries): Collection => $entries->pluck('question_id'));
        $eligibleIds = $eligibleIds->filter(fn (int $id): bool => $questionIds->diff($answered->get($id, collect()))->isNotEmpty())->values();

        $recipientId = null;
        if ($eligibleIds->isNotEmpty() && ($preference?->use_visit_history ?? true)
            && $user->share_profile_visits_from !== null) {
            $recentVisits = ProfileVisit::query()->where('visitor_user_id', $user->id)->whereIn('profile_user_id', $eligibleIds)
                ->where('visited_at', '>=', now()->subDays(config('slam-book.visit_window_days')))
                ->where('visited_at', '>=', $user->share_profile_visits_from)
                ->where('visited_at', '<', now()->subHour())
                ->orderByDesc('visited_at')->pluck('profile_user_id');
            if ($recentVisits->isNotEmpty()) {
                $useVisits = random_int(1, 100) <= config('slam-book.visit_preference_percent');
                $recipientId = $useVisits ? $recentVisits->take(5)->random() : $eligibleIds->random();
            }
        }

        $questionId = $recipientId
            ? $questionIds->diff($answered->get($recipientId, collect()))->random()
            : SlamBookQuestion::query()->where('type', 'personal')->where('is_active', true)
                ->whereNotIn('id', SlamBookAnswer::query()->where('user_id', $user->id)->select('question_id'))
                ->inRandomOrder()->value('id');

        $suggestion = SlamBookSuggestion::query()->where('user_id', $user->id)
            ->whereDate('suggested_on', $today)->first();
        if ($suggestion) {
            $suggestion->update(['recipient_id' => $recipientId, 'question_id' => $questionId, 'skipped_recipient_ids' => $skipped]);

            return $suggestion;
        }

        return SlamBookSuggestion::query()->create([
            'user_id' => $user->id,
            'suggested_on' => $today,
            'recipient_id' => $recipientId,
            'question_id' => $questionId,
            'skipped_recipient_ids' => $skipped,
        ]);
    }
}
