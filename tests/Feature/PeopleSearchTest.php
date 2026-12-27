<?php

use App\Models\Friendship;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

it('omits the member directory for empty and short discovery queries before looking up friends', function () {
    $viewer = User::factory()->create();
    User::factory()->create(['name' => 'Jo Brown', 'username' => 'jo-brown']);
    $queries = [];
    DB::listen(function (QueryExecuted $query) use (&$queries): void {
        $queries[] = $query->sql;
    });

    $this->actingAs($viewer);
    foreach ([null, '', '  ', "\t\n", "\u{00A0}", 'j', 'jo', ' @jo ', '@@jo', 'j o', "j\u{200B}o"] as $term) {
        foreach ([[], ['find_friends' => 1]] as $options) {
            $this->getJson(route('people.search', ['q' => $term, ...$options]))
                ->assertOk()->assertExactJson(['people' => [], 'more' => false]);
        }
    }

    expect(collect($queries)->contains(fn (string $sql): bool => str_contains($sql, 'friendships')))->toBeFalse();
});

it('limits short mention searches to accepted friends and keeps the inbox friend-only', function () {
    $viewer = User::factory()->create();
    [$friend, $pending] = User::factory()->count(2)->create(['name' => 'Jo']);
    User::factory()->create(['name' => 'Jo']);
    Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $pending->id, 'status' => 'pending']);

    $this->actingAs($viewer)->getJson(route('people.search', ['q' => 'jo', 'friends_only' => 1]))
        ->assertOk()->assertJsonCount(1, 'people')->assertJsonPath('people.0.username', $friend->username);
    $this->getJson(route('people.search', ['q' => ' ', 'friends_only' => 1]))->assertJsonCount(0, 'people');
    $this->getJson(route('people.search', ['q' => 'jo', 'friends_only' => 1, 'find_friends' => 1]))->assertJsonCount(0, 'people');
    $this->get(route('messages.index'))->assertInertia(fn (Assert $page) => $page
        ->has('friends', 1)->where('friends.0.id', $friend->id));
    $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page
        ->has('friends', 1)->where('friends.0.id', $friend->id)
        ->has('outgoingRequests', 1)->where('outgoingRequests.0.id', $pending->id)
        ->missing('suggestions'));
});

it('finds people by partial display name and handle without sharing private fields', function () {
    $viewer = User::factory()->create(['name' => 'Morgan Viewer']);
    User::factory()->create(['name' => 'Morgan Lee', 'username' => 'sunbeam']);
    $url = route('people.search');
    $this->getJson($url.'?q=morgan')->assertUnauthorized();
    $this->actingAs($viewer);
    foreach (['mOrGa', '@SUNbeam', 'beam'] as $term) {
        $this->getJson($url.'?q='.$term)->assertExactJson([
            'people' => [['name' => 'Morgan Lee', 'username' => 'sunbeam', 'avatarUrl' => null]],
            'more' => false,
        ]);
    }
    foreach (['%', '_', '@', '%%%', '___', '!!!'] as $term) {
        $this->getJson($url.'?q='.urlencode($term))->assertJsonCount(0, 'people');
    }
    $this->getJson($url.'?q='.str_repeat('a', 81))->assertInvalid('q');
});

it('hides private strangers and blocks in either direction but shows private friends', function () {
    $viewer = User::factory()->create();
    [$friend, $stranger, $blocked, $blocker] = User::factory()->count(4)->create(['name' => 'Search Match']);
    $friend->update(['profile_is_private' => true]);
    $stranger->update(['profile_is_private' => true]);
    Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    UserBlock::factory()->create(['blocker_id' => $viewer->id, 'blocked_id' => $blocked->id]);
    UserBlock::factory()->create(['blocker_id' => $blocker->id, 'blocked_id' => $viewer->id]);
    $this->actingAs($viewer)->getJson(route('people.search', ['q' => 'Match']))
        ->assertOk()->assertJsonCount(1, 'people')->assertJsonPath('people.0.username', $friend->username);
});

it('ranks an exact handle first and pages through matching people', function () {
    User::factory()->count(8)->create(['name' => 'Alex Brown']);
    User::factory()->create(['name' => 'Zoe', 'username' => 'alex']);
    $this->actingAs(User::factory()->create());
    $url = route('people.search', ['q' => 'alex']);
    $first = $this->getJson($url)->assertJsonCount(8, 'people')->assertJsonPath('people.0.username', 'alex')->assertJsonPath('more', true)->json('people');
    $last = $this->getJson($url.'&page=2')->assertJsonCount(1, 'people')->assertJsonPath('more', false)->json('people.0');
    expect($first)->not->toContain($last);
});

it('finds people eligible for a new friend request', function () {
    $viewer = User::factory()->create(['name' => 'Finder Match']);
    [$friend, $incoming, $outgoing, $blocked, $private, $available] = User::factory()->count(6)->create(['name' => 'Finder Match']);
    Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    Friendship::factory()->create(['requester_id' => $incoming->id, 'addressee_id' => $viewer->id, 'status' => 'pending']);
    Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $outgoing->id, 'status' => 'pending']);
    UserBlock::factory()->create(['blocker_id' => $blocked->id, 'blocked_id' => $viewer->id]);
    $private->update(['profile_is_private' => true]);

    $url = route('people.search', ['q' => 'Finder Match', 'find_friends' => 1]);
    $this->actingAs($viewer)->getJson($url)->assertOk()->assertJsonCount(1, 'people')
        ->assertJsonPath('people.0.id', $available->id);
    $this->post(route('friends.store', $available))->assertRedirect();
    $this->getJson($url)->assertOk()->assertJsonCount(0, 'people');
});

it('keeps the official Akonni account out of search', function () {
    $viewer = User::factory()->create();
    $official = User::factory()->create(['name' => 'Akonni', 'username' => 'official-akonni']);
    $member = User::factory()->create(['name' => 'Akonni Fan', 'username' => 'akonni-fan']);
    config(['daily-dose.account_id' => $official->id]);

    $this->actingAs($viewer)->getJson(route('people.search', ['q' => 'akonni']))
        ->assertOk()->assertJsonCount(1, 'people')->assertJsonPath('people.0.username', $member->username);
    $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page
        ->missing('suggestions')->has('friends', 0));

    Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $official->id, 'status' => 'accepted']);
    $this->getJson(route('people.search', ['q' => 'akonni', 'friends_only' => true]))
        ->assertOk()->assertJsonCount(0, 'people');
    $this->get(route('profiles.show', $official->username))->assertOk();
});

it('hides the Akonni handle when the official account ID is unset', function () {
    config(['daily-dose.account_id' => null]);
    User::factory()->create(['name' => 'Akonni', 'username' => 'AkonNi']);
    $this->actingAs(User::factory()->create())->getJson(route('people.search', ['q' => 'akonni']))
        ->assertOk()->assertJsonCount(0, 'people');
    $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page
        ->missing('suggestions'));
});
