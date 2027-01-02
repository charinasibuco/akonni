<?php

use App\Models\ContentReport;
use App\Models\Friendship;
use App\Models\ProfileVisit;
use App\Models\SlamBookAnswer;
use App\Models\SlamBookEntry;
use App\Models\SlamBookPreference;
use App\Models\SlamBookQuestion;
use App\Models\SlamBookSuggestion;
use App\Models\User;
use App\Models\UserBlock;
use App\Services\ProfileAccess;
use App\Services\SlamBook;
use Database\Seeders\SlamBookQuestionSeeder;
use Illuminate\Support\Facades\Log;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->withHeader('X-Akonni-Reaction-Version', '1');
});

beforeEach(function (): void {
    $this->seed(SlamBookQuestionSeeder::class);
});

it('offers a personal question when there is no usable visit history', function (): void {
    [$user, $friend] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $user->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $suggestion = app(SlamBook::class)->suggestion($user);

    expect($suggestion['recipient'])->toBeNull()
        ->and($suggestion['question']['prompt'])->toBeString();
});

it('keeps a visited friend suggestion stable and offers another eligible friend', function (): void {
    [$user, $first, $second] = User::factory()->count(3)->create();
    $user->forceFill(['share_profile_visits_from' => now()->subDays(30)])->save();
    foreach ([$first, $second] as $friend) {
        Friendship::factory()->create(['requester_id' => $user->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
        ProfileVisit::factory()->create(['visitor_user_id' => $user->id, 'profile_user_id' => $friend->id, 'visited_at' => now()->subHours(2)]);
    }
    $service = app(SlamBook::class);
    $selected = $service->suggestion($user);
    expect($selected['recipient']['id'])->toBeIn([$first->id, $second->id])
        ->and($service->suggestion($user)['recipient']['id'])->toBe($selected['recipient']['id']);
    $service->another($user);
    expect($service->suggestion($user)['recipient']['id'])->not->toBe($selected['recipient']['id']);
    expect(SlamBookSuggestion::query()->where('user_id', $user->id)->count())->toBe(1);
});

it('does not suggest a completed question or a blocked friend', function (): void {
    [$user, $friend] = User::factory()->count(2)->create();
    $user->forceFill(['share_profile_visits_from' => now()->subDays(30)])->save();
    Friendship::factory()->create(['requester_id' => $user->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    ProfileVisit::factory()->create(['visitor_user_id' => $user->id, 'profile_user_id' => $friend->id, 'visited_at' => now()->subHours(2)]);
    $questions = SlamBookQuestion::query()->where('type', 'friend')->get();
    foreach ($questions as $question) {
        SlamBookEntry::query()->create(['sender_id' => $user->id, 'recipient_id' => $friend->id, 'question_id' => $question->id, 'answer' => 'A good memory.', 'status' => 'pending', 'visibility' => 'private']);
    }
    expect(app(SlamBook::class)->suggestion($user)['recipient'])->toBeNull();
    SlamBookEntry::query()->delete();
    SlamBookSuggestion::query()->delete();
    UserBlock::query()->create(['blocker_id' => $user->id, 'blocked_id' => $friend->id]);
    expect(app(SlamBook::class)->suggestion($user)['recipient'])->toBeNull();
});

it('keeps anonymous entries private and sends a notification with no sender identity', function (): void {
    [$sender, $recipient, $other] = User::factory()->count(3)->create();
    foreach ([$sender, $other] as $friend) {
        Friendship::factory()->create(['requester_id' => $friend->id, 'addressee_id' => $recipient->id, 'status' => 'accepted']);
    }
    $question = SlamBookQuestion::query()->where('type', 'friend')->firstOrFail();
    $this->actingAs($sender)->post(route('slam-book.entries.store', $recipient), [
        'question_id' => $question->id, 'answer' => 'You make people smile.', 'is_anonymous' => true,
    ])->assertRedirect();
    $entry = SlamBookEntry::query()->sole();
    expect($entry->status)->toBe('pending')
        ->and($entry->visibility)->toBe('private')
        ->and($entry->sender_id)->toBe($sender->id);
    $notification = $recipient->notifications()->firstOrFail()->data;
    expect(json_encode($notification))->not->toContain($sender->name)
        ->and($notification)->not->toHaveKey('actor_id');

    $this->actingAs($other)->get(route('profiles.show', $recipient->username))
        ->assertInertia(fn (Assert $page) => $page->has('slamBook.entries', 0));
    $this->actingAs($recipient)->get(route('profiles.show', $recipient->username))
        ->assertInertia(fn (Assert $page) => $page->has('slamBook.entries', 1)
            ->where('slamBook.entries.0.author.name', 'A Secret Friend')
            ->where('slamBook.entries.0.author.profileUrl', null));
    $this->patch(route('slam-book.entries.update', $entry), ['status' => 'approved', 'visibility' => 'friends'])->assertRedirect();
    $this->actingAs($other)->get(route('profiles.show', $recipient->username))
        ->assertInertia(fn (Assert $page) => $page->has('slamBook.entries', 1)
            ->where('slamBook.entries.0.author.name', 'A Secret Friend')
            ->where('slamBook.entries.0.author.profileUrl', null));
    UserBlock::query()->create(['blocker_id' => $recipient->id, 'blocked_id' => $sender->id]);
    $this->actingAs($other)->get(route('profiles.show', $recipient->username))
        ->assertInertia(fn (Assert $page) => $page->has('slamBook.entries', 0));
});

it('rejects duplicate signatures, blocked senders and disabled anonymous entries', function (): void {
    [$sender, $recipient] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $sender->id, 'addressee_id' => $recipient->id, 'status' => 'accepted']);
    $question = SlamBookQuestion::query()->where('type', 'friend')->firstOrFail();
    $data = ['question_id' => $question->id, 'answer' => 'A good friend.', 'is_anonymous' => false];
    $this->actingAs($sender)->post(route('slam-book.entries.store', $recipient), $data)->assertRedirect();
    $this->post(route('slam-book.entries.store', $recipient), $data)->assertSessionHasErrors('question_id');
    expect($recipient->notifications()->count())->toBe(1);
    SlamBookPreference::query()->create(['user_id' => $recipient->id, 'allow_anonymous' => false]);
    $next = SlamBookQuestion::query()->where('type', 'friend')->whereKeyNot($question->id)->firstOrFail();
    $this->post(route('slam-book.entries.store', $recipient), ['question_id' => $next->id, 'answer' => 'Nice.', 'is_anonymous' => true])->assertForbidden();
    UserBlock::query()->create(['blocker_id' => $recipient->id, 'blocked_id' => $sender->id]);
    $this->post(route('slam-book.entries.store', $recipient), ['question_id' => $next->id, 'answer' => 'Nice.', 'is_anonymous' => false])->assertForbidden();
});

it('allows personal answers with visibility and hides unanswered questions from visitors', function (): void {
    [$owner, $friend] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $owner->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $question = SlamBookQuestion::query()->where('type', 'personal')->firstOrFail();
    $this->actingAs($owner)->post(route('slam-book.answers.store'), ['question_id' => $question->id, 'answer' => 'Sunshine.', 'visibility' => 'private'])->assertRedirect();
    expect(SlamBookAnswer::query()->sole()->answer)->toBe('Sunshine.');
    $data = app(SlamBook::class)->profile($owner, $friend, app(ProfileAccess::class));
    expect($data['personal'])->toHaveCount(0);
    $this->post(route('slam-book.answers.store'), ['question_id' => $question->id, 'answer' => 'Sunshine.', 'visibility' => 'friends'])->assertRedirect();
    $data = app(SlamBook::class)->profile($owner, $friend, app(ProfileAccess::class));
    expect($data['personal'])->toHaveCount(1);
});

it('restricts anonymous sender lookup to moderators and audits access', function (): void {
    [$sender, $recipient, $moderator] = User::factory()->count(3)->create();
    $moderator->forceFill(['is_moderator' => true])->save();
    $question = SlamBookQuestion::query()->where('type', 'friend')->firstOrFail();
    $entry = SlamBookEntry::query()->create([
        'sender_id' => $sender->id,
        'recipient_id' => $recipient->id,
        'question_id' => $question->id,
        'answer' => 'A good friend.',
        'is_anonymous' => true,
        'status' => 'pending',
        'visibility' => 'private',
    ]);
    ContentReport::query()->create([
        'reporter_id' => $recipient->id,
        'target_type' => 'slam_book_entry',
        'target_id' => $entry->id,
        'reason' => 'harassment',
        'status' => 'pending',
    ]);
    $url = route('moderation.slam-book.sender', $entry);
    $this->actingAs($recipient)->getJson($url)->assertForbidden();
    Log::spy();
    $this->actingAs($moderator)->getJson($url)->assertOk()
        ->assertJson(['name' => $sender->name, 'username' => $sender->username]);
    Log::shouldHaveReceived('info')->once();
});

it('honours suggestion dismissal and visit-based personalisation settings', function (): void {
    [$user, $friend] = User::factory()->count(2)->create();
    $user->forceFill(['share_profile_visits_from' => now()->subDays(30)])->save();
    Friendship::factory()->create(['requester_id' => $user->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    ProfileVisit::factory()->create(['visitor_user_id' => $user->id, 'profile_user_id' => $friend->id, 'visited_at' => now()->subHours(2)]);
    expect(app(SlamBook::class)->suggestion($user)['recipient']['id'])->toBe($friend->id);
    $this->actingAs($user)->patch(route('slam-book.preferences.update'), [
        'participates' => true,
        'allow_anonymous' => true,
        'show_suggestions' => true,
        'use_visit_history' => false,
    ])->assertRedirect();
    expect(app(SlamBook::class)->suggestion($user)['recipient'])->toBeNull();
    $this->post(route('slam-book.suggestion.dismiss'))->assertRedirect();
    expect(app(SlamBook::class)->suggestion($user))->toBeNull();
});

it('restores only the signed-in member’s current daily suggestion and starts fresh tomorrow', function (): void {
    [$user, $other] = User::factory()->count(2)->create();
    $book = app(SlamBook::class);
    $today = $book->suggestion($user);
    $this->actingAs($user)->post(route('slam-book.suggestion.dismiss'))->assertRedirect();
    $this->actingAs($other)->post(route('slam-book.suggestion.restore'))->assertRedirect();
    expect($book->suggestion($user))->toBeNull();
    $this->actingAs($user)->post(route('slam-book.suggestion.restore'))->assertRedirect();
    expect($book->suggestion($user))->toBe($today);
    $this->post(route('slam-book.suggestion.dismiss'))->assertRedirect();
    $this->travel(1)->day();
    expect($book->suggestion($user)['day'])->not->toBe($today['day']);
    $this->post(route('slam-book.suggestion.restore'))->assertRedirect();
    expect(SlamBookSuggestion::query()->where('user_id', $user->id)->where('hidden', true)->count())->toBe(1);
});

it('keeps a saved friend answer on the card and permits an authorised edit', function (): void {
    [$sender, $recipient] = User::factory()->count(2)->create();
    $sender->forceFill(['share_profile_visits_from' => now()->subDays(30)])->save();
    Friendship::factory()->create(['requester_id' => $sender->id, 'addressee_id' => $recipient->id, 'status' => 'accepted']);
    ProfileVisit::factory()->create(['visitor_user_id' => $sender->id, 'profile_user_id' => $recipient->id, 'visited_at' => now()->subHours(2)]);
    $service = app(SlamBook::class);
    $suggestion = $service->suggestion($sender);
    $this->actingAs($sender)->post(route('slam-book.entries.store', $recipient), [
        'question_id' => $suggestion['question']['id'], 'answer' => 'Our first day at school.', 'is_anonymous' => false,
    ])->assertRedirect();
    $entry = SlamBookEntry::query()->sole();
    expect($service->suggestion($sender)['completed']['answer'])->toBe('Our first day at school.');
    $this->actingAs($recipient)->patch(route('slam-book.entries.update', $entry), ['status' => 'approved', 'visibility' => 'friends'])->assertRedirect();
    $this->post(route('slam-book.entries.react', $entry), ['reaction' => 'happy'])->assertRedirect();
    $this->actingAs($sender)->patch(route('slam-book.entries.edit-answer', $entry), [
        'answer' => 'A lovely school memory.', 'is_anonymous' => true,
    ])->assertRedirect();
    $entry->refresh();
    expect($entry->status)->toBe('pending')
        ->and($entry->visibility)->toBe('private')
        ->and($entry->is_anonymous)->toBeTrue()
        ->and($entry->reaction)->toBeNull()
        ->and($service->suggestion($sender)['completed']['answer'])->toBe('A lovely school memory.')
        ->and($recipient->notifications()->count())->toBe(1);
});

it('allows only the recipient to react to an approved entry and clears the reaction on hiding', function (): void {
    [$sender, $owner, $friend] = User::factory()->count(3)->create();
    foreach ([$sender, $friend] as $member) {
        Friendship::factory()->create(['requester_id' => $member->id, 'addressee_id' => $owner->id, 'status' => 'accepted']);
    }
    $this->actingAs($sender)->post(route('slam-book.entries.store', $owner), [
        'question_id' => SlamBookQuestion::query()->where('type', 'friend')->firstOrFail()->id,
        'answer' => 'A wonderful friend.',
        'is_anonymous' => true,
    ])->assertRedirect();
    $entry = SlamBookEntry::sole();
    $url = route('slam-book.entries.react', $entry);
    $this->actingAs($owner)->post($url, ['reaction' => 'love'])->assertForbidden();
    $this->patch(route('slam-book.entries.update', $entry), ['status' => 'approved', 'visibility' => 'friends'])->assertRedirect();
    $this->post($url, ['reaction' => 'invalid'])->assertSessionHasErrors('reaction');
    $this->post($url, ['reaction' => 'love'])->assertRedirect();
    $this->actingAs($sender)->post($url, ['reaction' => 'wow'])->assertForbidden();
    $this->actingAs($friend)->post($url, ['reaction' => 'wow'])->assertForbidden();
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page
        ->where('slamBook.entries.0.reaction', 'love')
        ->where('slamBook.entries.0.author.name', 'A Secret Friend')
        ->missing('slamBook.entries.0.sender_id'));
    $this->actingAs($owner)->post($url, ['reaction' => 'wow'])->assertRedirect();
    expect($entry->refresh()->reaction)->toBe('wow');
    $this->post($url, ['reaction' => 'wow'])->assertRedirect();
    expect($entry->refresh()->reaction)->toBeNull();
    $this->post($url, ['reaction' => 'happy'])->assertRedirect();
    $this->patch(route('slam-book.entries.update', $entry), ['status' => 'hidden', 'visibility' => 'private'])->assertRedirect();
    expect($entry->refresh()->reaction)->toBeNull();
    $this->post($url, ['reaction' => 'love'])->assertForbidden();
});
