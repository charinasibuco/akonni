<?php

use App\Models\Friendship;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('shows the request ID and the correct actions to each member', function () {
    User::factory()->create();
    [$sender,$recipient] = User::factory()->count(2)->create();
    $this->actingAs($sender)->post(route('friends.store', $recipient))->assertRedirect();
    $request = Friendship::sole();
    $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page
        ->where('outgoingRequests.0.requestId', $request->id)
        ->where('outgoingRequests.0.id', $recipient->id)
        ->has('incomingRequests', 0));
    $this->get(route('profiles.show', $recipient->username))->assertInertia(fn (Assert $page) => $page
        ->where('pendingFriendRequest.incoming', false)
        ->where('pendingFriendRequest.requestId', $request->id));
    $this->actingAs($recipient)->get(route('profiles.show', $sender->username))->assertInertia(fn (Assert $page) => $page
        ->where('pendingFriendRequest.incoming', true)
        ->where('pendingFriendRequest.requestId', $request->id));
    $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page
        ->where('incomingRequests.0.requestId', $request->id)
        ->where('incomingRequests.0.id', $sender->id)
        ->has('outgoingRequests', 0));
    $this->get(route('notifications.index'))->assertInertia(fn (Assert $page) => $page
        ->where('notifications.0.requestId', $request->id));
    $this->patch(route('friend-requests.update', $request))->assertRedirect();
    expect($recipient->isFriendWith($sender))->toBeTrue()
        ->and($recipient->unreadNotifications()->where('data->activity', 'friend_request')->count())->toBe(0)
        ->and($sender->notifications()->where('data->activity', 'friend_request_accepted')->exists())->toBeTrue();
    $this->actingAs($sender)->delete(route('friend-requests.cancel', $request))->assertNotFound();
    expect($recipient->isFriendWith($sender))->toBeTrue();
});

it('limits confirmation and dismissal to the right member and allows a new request after cancellation', function () {
    [$sender,$recipient,$other] = User::factory()->count(3)->create();
    $this->actingAs($sender)->post(route('friends.store', $recipient))->assertRedirect();
    $request = Friendship::sole();
    $confirm = route('friend-requests.update', $request);
    $cancel = route('friend-requests.cancel', $request);
    $decline = route('friend-requests.decline', $request);
    $this->patch($confirm)->assertForbidden();
    $this->delete($decline)->assertForbidden();
    $this->actingAs($recipient)->delete($cancel)->assertForbidden();
    $this->actingAs($other)->delete($cancel)->assertForbidden();
    $this->patch($confirm)->assertForbidden();
    $this->actingAs($sender)->delete($cancel)->assertRedirect();
    $this->assertModelMissing($request);
    expect($recipient->notifications()->count())->toBe(0);
    $this->actingAs($recipient)->patch($confirm)->assertNotFound();
    $this->actingAs($sender)->post(route('friends.store', $recipient))->assertRedirect();
    $this->actingAs($recipient)->delete(route('friend-requests.decline', Friendship::sole()))->assertRedirect();
    $this->assertDatabaseCount('friendships', 0);
    expect($recipient->notifications()->count())->toBe(0);
});
