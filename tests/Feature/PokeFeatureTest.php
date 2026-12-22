<?php

use App\Models\User;
use App\Models\UserBlock;
use Inertia\Testing\AssertableInertia as Assert;

it('notifies the recipient when poked and avoids duplicate spam within a minute', function () {
    [$poker, $target] = User::factory()->count(2)->create();

    $this->actingAs($poker)
        ->post(route('profiles.poke', $target->username))
        ->assertRedirect();

    expect($target->unreadNotifications()->where('data->activity', 'poke')->count())->toBe(1);

    $this->actingAs($poker)
        ->post(route('profiles.poke', $target->username))
        ->assertRedirect();

    expect($target->unreadNotifications()->where('data->activity', 'poke')->count())->toBe(1);

    $this->actingAs($poker)
        ->get(route('profiles.show', $target->username))
        ->assertInertia(fn (Assert $page) => $page->where('recentlyPoked', true));

    $this->actingAs($target)
        ->get(route('notifications.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('notifications.0.data.activity', 'poke')
            ->where('notifications.0.data.message', "{$poker->name} poked you!")
            ->where('notifications.0.actorUsername', $poker->username));

    $this->actingAs($target)
        ->post(route('profiles.poke', $poker->username))
        ->assertRedirect();

    expect($poker->unreadNotifications()->where('data->activity', 'poke')->count())->toBe(1);
});

it('prevents poking yourself, blocked users, or private profiles you cannot view', function () {
    [$viewer, $privateOwner, $blocked] = User::factory()->count(3)->create();
    $privateOwner->forceFill(['profile_is_private' => true])->save();

    UserBlock::query()->create([
        'blocker_id' => $blocked->id,
        'blocked_id' => $viewer->id,
    ]);

    $this->actingAs($viewer)
        ->post(route('profiles.poke', $viewer->username))
        ->assertForbidden();

    $this->actingAs($viewer)
        ->post(route('profiles.poke', $privateOwner->username))
        ->assertForbidden();

    $this->actingAs($viewer)
        ->post(route('profiles.poke', $blocked->username))
        ->assertForbidden();

    expect($privateOwner->notifications()->count())->toBe(0)
        ->and($blocked->notifications()->count())->toBe(0)
        ->and($viewer->notifications()->count())->toBe(0);
});
