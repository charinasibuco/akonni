<?php

use App\Models\Friendship;
use App\Models\User;
use App\Models\UserBlock;
use Inertia\Testing\AssertableInertia as Assert;

it('counts every visible online friend and falls back to recent activity after five minutes', function () {
    $this->freezeSecond();
    $owner = User::factory()->create();
    $friends = User::factory()->count(14)->create(['last_active_at' => now(), 'show_online_status' => true]);
    foreach ($friends as $friend) {
        Friendship::factory()->create(['requester_id' => $owner->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    }
    $friends[0]->update(['last_active_at' => now()->subMinutes(8)]);
    $this->getJson(route('friends.presence'))->assertUnauthorized();
    $this->actingAs($owner)->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page
        ->has('onlineFriends', 13)->has('recentFriends', 0));
    $this->travel(6)->minutes();
    $this->getJson(route('friends.presence'))->assertOk()
        ->assertJsonCount(0, 'onlineFriends')->assertJsonCount(14, 'recentFriends')
        ->assertJsonPath('recentFriends.13.id', $friends[0]->id)
        ->assertJsonPath('recentFriends.13.lastActiveAt', now()->subMinutes(14)->timestamp);
    $friends[0]->update(['last_active_at' => now()]);
    $this->getJson(route('friends.presence'))->assertJsonCount(1, 'onlineFriends')
        ->assertJsonCount(0, 'recentFriends')->assertJsonPath('onlineFriends.0.id', $friends[0]->id);
});

it('orders recent friends and keeps hidden, absent, blocked and pending activity out of the list', function () {
    $this->freezeSecond();
    $owner = User::factory()->create();
    [$hidden,$absent,$blocked,$blocker,$pending,$day,$hour,$minute] = User::factory()->count(8)->create([
        'last_active_at' => now()->subMinutes(7), 'show_online_status' => true,
    ]);
    foreach ([$hidden, $absent, $blocked, $blocker, $pending, $day, $hour, $minute] as $friend) {
        Friendship::factory()->create(['requester_id' => $friend->id, 'addressee_id' => $owner->id, 'status' => $friend->is($pending) ? 'pending' : 'accepted']);
    }
    $hidden->update(['show_online_status' => false]);
    $absent->update(['last_active_at' => null]);
    $day->update(['last_active_at' => now()->subDay()]);
    $hour->update(['last_active_at' => now()->subHour()]);
    $minute->update(['last_active_at' => now()->subMinutes(8)]);
    UserBlock::factory()->create(['blocker_id' => $owner->id, 'blocked_id' => $blocked->id]);
    UserBlock::factory()->create(['blocker_id' => $blocker->id, 'blocked_id' => $owner->id]);
    $url = route('profiles.show', $owner->username);
    $this->actingAs($owner)->get($url)->assertInertia(fn (Assert $page) => $page
        ->has('onlineFriends', 0)->has('recentFriends', 3)
        ->where('recentFriends.0.id', $minute->id)
        ->where('recentFriends.1.id', $hour->id)
        ->where('recentFriends.2.id', $day->id));
    $viewer = User::factory()->create();
    $this->actingAs($viewer)->get($url)->assertInertia(fn (Assert $page) => $page->missing('recentFriends'));
    $this->getJson(route('friends.presence', ['user' => $owner->id]))->assertJsonCount(0, 'onlineFriends')->assertJsonCount(0, 'recentFriends');
});
