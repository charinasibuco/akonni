<?php

use App\Models\DirectMessage;
use App\Models\Friendship;
use App\Models\SlamBookEntry;
use App\Models\SlamBookQuestion;
use App\Models\SocialPost;
use App\Models\Testimonial;
use App\Models\User;
use App\Services\ReactionCatalog;
use Database\Seeders\SlamBookQuestionSeeder;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    config(['reactions.expanded_enabled' => true]);
    $this->withHeader('X-Akonni-Reaction-Version', '1');
});

it('keeps the original reactions available when disabled and preserves saved emoji until removed', function () {
    $this->seed(SlamBookQuestionSeeder::class);
    [$owner, $friend] = User::factory()->count(2)->create(['profile_is_private' => false]);
    Friendship::factory()->create(['requester_id' => $friend->id, 'addressee_id' => $owner->id, 'status' => 'accepted']);
    $post = SocialPost::factory()->for($friend, 'author')->create();
    $comment = $post->comments()->create(['user_id' => $friend->id, 'body' => 'Example']);
    $message = DirectMessage::create(['sender_id' => $friend->id, 'recipient_id' => $owner->id, 'body' => 'Hello']);
    $note = Testimonial::factory()->create(['profile_user_id' => $owner->id, 'author_id' => $friend->id, 'status' => 'approved']);
    $entry = SlamBookEntry::create(['sender_id' => $friend->id, 'recipient_id' => $owner->id,
        'question_id' => SlamBookQuestion::where('type', 'friend')->firstOrFail()->id,
        'answer' => 'Sample', 'status' => 'approved', 'visibility' => 'friends']);
    $this->actingAs($owner);
    $surfaces = [
        [route('posts.react', $post), 'type'],
        [route('posts.comments.react', [$post, $comment->id]), 'type'],
        [route('messages.react', $message), 'type'],
        [route('testimonials.react', $note), 'reaction'],
        [route('slam-book.entries.react', $entry), 'reaction'],
    ];
    $emoji = '👩🏽‍💻';
    config(['reactions.expanded_enabled' => false]);
    foreach ($surfaces as [$url, $field]) {
        $this->postJson($url, [$field => 'sad'])->assertUnprocessable()->assertJsonValidationErrors($field);
        $this->postJson($url, [$field => $emoji])->assertUnprocessable()->assertJsonValidationErrors($field);
    }
    $this->assertDatabaseCount('post_reactions', 0);
    $this->assertDatabaseCount('comment_reactions', 0);
    expect($message->fresh()->recipient_reaction)->toBeNull()->and($note->fresh()->reaction)->toBeNull()->and($entry->fresh()->reaction)->toBeNull();

    config(['reactions.expanded_enabled' => true]);
    foreach ($surfaces as [$url, $field]) {
        $this->post($url, [$field => $emoji])->assertSessionHasNoErrors();
    }
    config(['reactions.expanded_enabled' => false]);
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn ($page) => $page
        ->where('expandedReactionsEnabled', false)
        ->where('profile.testimonials.0.reaction', $emoji)
        ->where('slamBook.entries.0.reaction', $emoji));
    $this->get(route('profiles.show', $friend->username))->assertInertia(fn ($page) => $page
        ->where('profile.posts.0.discussion.reaction', $emoji)
        ->where('profile.posts.0.discussion.thread.items.0.reaction', $emoji));
    $this->get(route('messages.show', $friend))->assertInertia(fn ($page) => $page->where('messages.0.reaction', $emoji));
    $this->getJson(route('posts.reactors', [$post, 'type' => $emoji]))->assertOk()->assertJsonPath('items.0.id', $owner->id);
    foreach ($surfaces as [$url, $field]) {
        $this->postJson($url, [$field => 'cry'])->assertUnprocessable();
        $this->post($url, [$field => $url === route('messages.react', $message) ? null : $emoji])->assertSessionHasNoErrors();
        $this->post($url, [$field => 'love'])->assertSessionHasNoErrors();
    }
    expect($post->reactions()->sole()->type)->toBe('love')
        ->and($comment->reactors()->sole()->pivot->type)->toBe('love')
        ->and($message->fresh()->recipient_reaction)->toBe('love')
        ->and($note->fresh()->reaction)->toBe('love')
        ->and($entry->fresh()->reaction)->toBe('love');
});

it('blocks outdated reaction requests before reading private data, recording activity or writing', function () {
    [$owner, $friend] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $friend->id, 'addressee_id' => $owner->id, 'status' => 'accepted']);
    $post = SocialPost::factory()->for($friend, 'author')->create();
    $post->reactions()->create(['type' => '👍🏽', 'user_id' => $owner->id]);
    $message = DirectMessage::create(['sender_id' => $friend->id, 'recipient_id' => $owner->id, 'body' => 'Private', 'sender_reaction' => '👩‍💻']);
    $this->actingAs($owner)->withoutHeader('X-Akonni-Reaction-Version');
    $headers = ['X-Inertia' => 'true', 'X-Inertia-Version' => 'old-build'];
    foreach ([
        [route('dashboard'), ['X-Akonni-Post-User' => (string) $owner->id]],
        [route('profiles.show', $friend->username), ['X-Akonni-History-User' => (string) $owner->id]],
        [route('messages.show', $friend), ['X-Akonni-Poll-User' => (string) $owner->id, 'X-Inertia-Partial-Component' => 'social/messages']],
    ] as [$url, $extra]) {
        $this->get($url, [...$headers, ...$extra])->assertStatus(409)->assertHeader('X-Akonni-Reaction-Upgrade', '1')
            ->assertHeaderMissing('X-Inertia-Location')->assertJsonMissingPath('props')->assertDontSee('Private');
    }
    $this->getJson(route('posts.comments.index', $post))->assertStatus(409);
    $this->postJson(route('posts.react', $post), ['type' => 'love'])->assertStatus(409);
    $this->postJson(route('posts.comments.store', $post), ['body' => 'Draft'])->assertStatus(409);
    $this->postJson(route('messages.react', $message), ['type' => 'love'], ['X-Akonni-Reaction-Version' => '0'])->assertStatus(409);
    expect($post->reactions()->sole()->type)->toBe('👍🏽')->and($message->fresh()->read_at)->toBeNull()
        ->and($message->fresh()->recipient_reaction)->toBeNull()->and($post->comments()->count())->toBe(0);
    $this->get(route('messages.show', $friend), ['X-Akonni-Poll-User' => (string) $friend->id])
        ->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
    $this->get(route('profiles.show', $friend->username))->assertOk();
    $this->withHeader('X-Akonni-Reaction-Version', '1')->getJson(route('posts.comments.index', $post))->assertOk();
});

it('accepts named and compound reactions on posts and comments without duplicating them', function () {
    [$owner, $member] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $member->id, 'addressee_id' => $owner->id, 'status' => 'accepted']);
    $post = SocialPost::factory()->for($owner, 'author')->create();
    $comment = $post->comments()->create(['user_id' => $owner->id, 'body' => 'Example']);
    $this->actingAs($member);
    $last = null;
    foreach (['love', 'happy', 'haha', 'wow', 'support', 'sad', 'cry', 'angry', '👍🏽', '👨‍👩‍👧‍👦', '❤️‍🔥', '✌️', '👩🏽‍💻'] as $type) {
        foreach ([route('posts.react', $post), route('posts.comments.react', [$post, $comment->id])] as $url) {
            $result = $this->postJson($url, ['type' => $type])->assertOk()->assertJsonPath('reaction', $type);
            expect($result->json('counts')[$type])->toBe(1)
                ->and(array_sum($result->json('counts')))->toBe(1);
            if ($last && $last !== $type) {
                expect($result->json('counts')[$last] ?? 0)->toBe(0);
            }
        }
        $last = $type;
    }
    $this->assertDatabaseCount('post_reactions', 1);
    $this->assertDatabaseCount('comment_reactions', 1);
    expect($owner->notifications()->where('data->activity', 'post_reaction')->count())->toBe(1);
    $this->getJson(route('posts.reactors', [$post, 'type' => $last, 'comment_id' => $comment->id]))
        ->assertOk()->assertJsonPath('items.0.id', $member->id);
    foreach ([route('posts.react', $post), route('posts.comments.react', [$post, $comment->id])] as $url) {
        $this->postJson($url, ['type' => $last])->assertOk()->assertJsonPath('reaction', null);
    }
    $this->assertDatabaseCount('post_reactions', 0);
    $this->assertDatabaseCount('comment_reactions', 0);
});

it('counts two members choosing the same emoji once per person and once per type', function () {
    [$owner, $first, $second] = User::factory()->count(3)->create(['profile_is_private' => false]);
    $post = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'public']);
    $comment = $post->comments()->create(['user_id' => $owner->id, 'body' => 'Example']);
    foreach ([$first, $second] as $actor) {
        $this->actingAs($actor)->postJson(route('posts.comments.react', [$post, $comment->id]), ['type' => '👍🏽'])->assertOk();
    }
    $this->assertDatabaseCount('comment_reactions', 2);
    $this->postJson(route('posts.comments.react', [$post, $comment->id]), ['type' => 'sad'])
        ->assertJsonPath('counts.sad', 1)->assertJsonPath('counts.👍🏽', 1);
    $this->postJson(route('posts.comments.react', [$post, $comment->id]), ['type' => 'sad'])
        ->assertJsonPath('counts.sad', 0)->assertJsonPath('counts.👍🏽', 1);
    $this->assertDatabaseCount('comment_reactions', 1);
    $this->assertDatabaseHas('comment_reactions', ['post_comment_id' => $comment->id, 'user_id' => $first->id, 'type' => '👍🏽']);
});

it('rejects unsupported values and preserves message, note and entry authorization', function () {
    $this->seed(SlamBookQuestionSeeder::class);
    [$owner, $friend, $stranger] = User::factory()->count(3)->create();
    Friendship::factory()->create(['requester_id' => $friend->id, 'addressee_id' => $owner->id, 'status' => 'accepted']);
    $post = SocialPost::factory()->for($friend, 'author')->create();
    $comment = $post->comments()->create(['user_id' => $friend->id, 'body' => 'Example']);
    $message = DirectMessage::create(['sender_id' => $friend->id, 'recipient_id' => $owner->id, 'body' => 'Hello']);
    $note = Testimonial::factory()->create(['profile_user_id' => $owner->id, 'author_id' => $friend->id, 'status' => 'approved']);
    $entry = SlamBookEntry::create(['sender_id' => $friend->id, 'recipient_id' => $owner->id,
        'question_id' => SlamBookQuestion::where('type', 'friend')->firstOrFail()->id,
        'answer' => 'Sample', 'status' => 'approved', 'visibility' => 'friends']);
    $this->actingAs($owner);
    $urls = [route('posts.react', $post), route('posts.comments.react', [$post, $comment->id]), route('messages.react', $message)];
    $other = [route('testimonials.react', $note), route('slam-book.entries.react', $entry)];
    foreach (['arbitrary text', ' love ', '', '😢😢', '👍🏽🏽', '👩‍', '✌', '😱‍💻', ['love'], 1, str_repeat('a', 65)] as $invalid) {
        foreach ($urls as $url) {
            $this->postJson($url, ['type' => $invalid])->assertUnprocessable()->assertJsonValidationErrors('type');
        }
        foreach ($other as $url) {
            $this->postJson($url, ['reaction' => $invalid])->assertUnprocessable()->assertJsonValidationErrors('reaction');
        }
    }
    $this->travel(61)->seconds();
    foreach (['love', 'happy', 'haha', 'wow', 'support', 'sad', 'cry', 'angry'] as $type) {
        $this->post($urls[2], ['type' => $type])->assertSessionHasNoErrors();
        expect($message->fresh()->recipient_reaction)->toBe($type);
        foreach ($other as $url) {
            $this->post($url, ['reaction' => $type])->assertRedirect()->assertSessionHasNoErrors();
        }
        expect($entry->fresh()->reaction)->toBe($type)->and($note->fresh()->reaction)->toBe($type);
    }
    $this->post(route('messages.react', $message), ['type' => '👍🏽'])->assertSessionHasNoErrors();
    $this->post(route('messages.react', $message), ['type' => '❤️‍🔥'])->assertSessionHasNoErrors();
    expect($message->fresh()->recipient_reaction)->toBe('❤️‍🔥')
        ->and($friend->notifications()->where('data->activity', 'message_reaction')->count())->toBe(1);
    $this->post(route('messages.react', $message), ['type' => null])->assertSessionHasNoErrors();
    expect($message->fresh()->recipient_reaction)->toBeNull();
    foreach ($other as $url) {
        $this->post($url, ['reaction' => '👨‍👩‍👧‍👦'])->assertSessionHasNoErrors();
    }
    expect($entry->fresh()->reaction)->toBe('👨‍👩‍👧‍👦')->and($note->fresh()->reaction)->toBe('👨‍👩‍👧‍👦');
    foreach ($other as $url) {
        $this->post($url, ['reaction' => '👨‍👩‍👧‍👦'])->assertSessionHasNoErrors();
    }
    expect($entry->fresh()->reaction)->toBeNull()->and($note->fresh()->reaction)->toBeNull();
    $this->actingAs($stranger)->postJson($urls[2], ['type' => 'sad'])->assertNotFound();
    foreach ($other as $url) {
        $this->postJson($url, ['reaction' => 'sad'])->assertForbidden();
    }
});

it('shares the discussion reaction system across wall shoutouts, Daily Dose posts and nested replies', function () {
    [$owner, $member] = User::factory()->count(2)->create(['profile_is_private' => false]);
    $shoutout = SocialPost::factory()->for($member, 'author')->create(['kind' => 'shoutout', 'profile_user_id' => $owner->id, 'visibility' => 'public']);
    $dose = SocialPost::factory()->for($owner, 'author')->create(['daily_dose_date' => '2027-01-02', 'daily_dose_source' => ['category' => 'quote', 'author' => null, 'attribution' => 'Sample', 'source_url' => null], 'visibility' => 'public']);
    $this->actingAs($member);
    foreach ([$shoutout, $dose] as $post) {
        $this->postJson(route('posts.react', $post), ['type' => '❤️‍🔥'])->assertOk()->assertJsonPath('reaction', '❤️‍🔥');
        $parent = $post->comments()->create(['user_id' => $owner->id, 'body' => 'Parent']);
        $reply = $post->comments()->create(['user_id' => $owner->id, 'body' => 'Reply', 'parent_id' => $parent->id]);
        $this->postJson(route('posts.comments.react', [$post, $reply->id]), ['type' => '👍🏽'])->assertOk()->assertJsonPath('reaction', '👍🏽');
        $this->getJson(route('posts.comments.index', $post))->assertJsonPath('items.0.replies.items.0.reaction', '👍🏽');
    }
});

it('loads grouped reaction counts once per table regardless of emoji variety', function () {
    $owner = User::factory()->create();
    $posts = SocialPost::factory()->for($owner, 'author')->count(3)->create(['visibility' => 'public']);
    foreach ($posts as $post) {
        $post->reactions()->create(['user_id' => $owner->id, 'type' => '👍🏽']);
        $comment = $post->comments()->create(['user_id' => $owner->id, 'body' => 'Example']);
        $comment->reactors()->attach($owner->id, ['type' => '👩‍💻']);
    }
    DB::enableQueryLog();
    $this->actingAs($owner)->get(route('profiles.show', $owner->username))->assertOk();
    $queries = collect(DB::getQueryLog())->pluck('query')->filter(fn (string $sql) => str_contains($sql, 'group by'));
    foreach (['post_reactions', 'comment_reactions'] as $table) {
        expect($queries->filter(fn (string $sql) => str_contains($sql, $table)))->toHaveCount(1);
    }
});

it('keeps catalog values distinct and within the storage budget', function () {
    $types = ReactionCatalog::types();
    expect(array_unique($types))->toHaveCount(count($types));
    foreach ($types as $type) {
        expect(mb_strlen($type))->toBeLessThanOrEqual(64);
    }
});
