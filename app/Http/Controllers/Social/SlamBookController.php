<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\SlamBookAnswer;
use App\Models\SlamBookEntry;
use App\Models\SlamBookPreference;
use App\Models\SlamBookSuggestion;
use App\Models\User;
use App\Notifications\SlamBookSignedNotification;
use App\Services\ReactionCatalog;
use App\Services\SlamBook;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class SlamBookController extends Controller
{
    public function answer(Request $request): RedirectResponse
    {
        $this->ensureEnabled();
        $validated = $request->validate([
            'question_id' => ['required', 'integer', Rule::exists('slam_book_questions', 'id')->where('type', 'personal')->where('is_active', true)],
            'answer' => ['required', 'string', 'min:1', 'max:500'],
            'visibility' => ['required', Rule::in(['public', 'friends', 'private'])],
        ]);
        SlamBookAnswer::query()->updateOrCreate(
            ['user_id' => $request->user()->id, 'question_id' => $validated['question_id']],
            ['answer' => $validated['answer'], 'visibility' => $validated['visibility']],
        );

        return back();
    }

    public function removeAnswer(Request $request, SlamBookAnswer $answer): RedirectResponse
    {
        $this->ensureEnabled();
        abort_unless($answer->user_id === $request->user()->id, 404);
        $answer->delete();

        return back();
    }

    public function sign(Request $request, User $recipient): RedirectResponse
    {
        $this->ensureEnabled();
        Gate::authorize('create', [SlamBookEntry::class, $recipient]);
        $validated = $request->validate([
            'question_id' => ['required', 'integer', Rule::exists('slam_book_questions', 'id')->where('type', 'friend')->where('is_active', true)],
            'answer' => ['required', 'string', 'min:1', 'max:500'],
            'is_anonymous' => ['required', 'boolean'],
        ]);
        $anonymous = (bool) $validated['is_anonymous'];
        abort_if($anonymous && ! (SlamBookPreference::query()->find($recipient->id)?->allow_anonymous ?? true), 403);
        $entry = SlamBookEntry::query()->firstOrCreate(
            [
                'sender_id' => $request->user()->id,
                'recipient_id' => $recipient->id,
                'question_id' => $validated['question_id'],
            ],
            [
                'answer' => $validated['answer'],
                'is_anonymous' => $anonymous,
                'status' => 'pending',
                'visibility' => 'private',
            ],
        );
        if (! $entry->wasRecentlyCreated) {
            return back()->withErrors(['question_id' => 'You have already answered this question for this friend.']);
        }
        $recipient->notify(new SlamBookSignedNotification(
            $entry->id,
            $recipient->username,
            $anonymous,
            $anonymous ? null : $request->user()->name,
        ));

        return back();
    }

    public function updateEntry(Request $request, SlamBookEntry $entry): RedirectResponse
    {
        $this->ensureEnabled();
        Gate::authorize('update', $entry);
        $validated = $request->validate([
            'status' => ['required', Rule::in(['approved', 'hidden'])],
            'visibility' => ['required', Rule::in(['friends', 'private'])],
        ]);
        if ($validated['status'] === 'approved' && $validated['visibility'] === 'friends') {
            abort_unless($entry->sender?->isFriendWith($request->user()) &&
                ! $entry->sender->hasBlockedRelationshipWith($request->user()), 403);
        }
        if ($validated['status'] !== 'approved' || $validated['visibility'] !== 'friends') {
            $validated['reaction'] = null;
        }
        $entry->update($validated);

        return back();
    }

    public function react(Request $request, SlamBookEntry $entry): RedirectResponse
    {
        $this->ensureEnabled();
        $validated = $request->validate([
            'reaction' => ['required', 'string', Rule::in(ReactionCatalog::types())],
        ]);
        DB::transaction(function () use ($entry, $validated): void {
            $current = SlamBookEntry::query()->lockForUpdate()->findOrFail($entry->id);
            Gate::authorize('react', $current);
            $next = $current->reaction === $validated['reaction'] ? null : $validated['reaction'];
            if ($next !== null) {
                ReactionCatalog::ensureWritable($next, 'reaction');
            }
            $current->update(['reaction' => $next]);
        });

        return back();
    }

    public function editEntry(Request $request, SlamBookEntry $entry): RedirectResponse
    {
        $this->ensureEnabled();
        Gate::authorize('editAnswer', $entry);
        $validated = $request->validate([
            'answer' => ['required', 'string', 'min:1', 'max:500'],
            'is_anonymous' => ['required', 'boolean'],
        ]);
        $anonymous = (bool) $validated['is_anonymous'];
        abort_if($anonymous && ! (SlamBookPreference::query()->find($entry->recipient_id)?->allow_anonymous ?? true), 403);
        $entry->update([
            'answer' => $validated['answer'],
            'is_anonymous' => $anonymous,
            'status' => 'pending',
            'visibility' => 'private',
            'reaction' => null,
        ]);

        return back();
    }

    public function removeEntry(Request $request, SlamBookEntry $entry): RedirectResponse
    {
        $this->ensureEnabled();
        Gate::authorize('delete', $entry);
        $entry->delete();

        return back();
    }

    public function preferences(Request $request): RedirectResponse
    {
        $this->ensureEnabled();
        $validated = $request->validate([
            'participates' => ['required', 'boolean'],
            'allow_anonymous' => ['required', 'boolean'],
            'show_suggestions' => ['required', 'boolean'],
            'use_visit_history' => ['required', 'boolean'],
        ]);
        SlamBookPreference::query()->updateOrCreate(['user_id' => $request->user()->id], $validated);
        if (! $validated['use_visit_history']) {
            SlamBookSuggestion::query()->where('user_id', $request->user()->id)
                ->whereDate('suggested_on', now()->toDateString())->delete();
        }

        return back();
    }

    public function another(Request $request, SlamBook $slamBook): RedirectResponse
    {
        $this->ensureEnabled();
        $slamBook->another($request->user());

        return back();
    }

    public function dismiss(Request $request): RedirectResponse
    {
        $this->ensureEnabled();
        $this->setSuggestionHidden($request, true);

        return back();
    }

    public function restore(Request $request): RedirectResponse
    {
        $this->ensureEnabled();
        $this->setSuggestionHidden($request, false);

        return back();
    }

    private function setSuggestionHidden(Request $request, bool $hidden): void
    {
        SlamBookSuggestion::query()->where('user_id', $request->user()->id)
            ->whereDate('suggested_on', now()->toDateString())
            ->update(['hidden' => $hidden]);
    }

    private function ensureEnabled(): void
    {
        abort_unless(config('slam-book.enabled'), 404);
    }
}
