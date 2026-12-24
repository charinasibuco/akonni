<?php

use App\Enums\TeamRole;
use App\Models\Friendship;
use App\Models\SocialPost;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $user = User::factory()->create();
    $team = $user->currentTeam;

    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $team = $user->currentTeam;

    $response = $this
        ->actingAs($user)
        ->get(route('dashboard'));

    $response->assertOk()->assertHeader('Cache-Control', 'no-store, private');
});

test('dashboard counts and lists only friends, never the signed-in member', function () {
    $member = User::factory()->create();
    $friend = User::factory()->create([
        'show_online_status' => true,
        'last_active_at' => now(),
    ]);
    Friendship::factory()->create([
        'requester_id' => $member->id,
        'addressee_id' => $friend->id,
        'status' => 'accepted',
        'accepted_at' => now(),
    ]);

    $this->actingAs($member)
        ->get(route('dashboard', $member->currentTeam->slug))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('friendCount', 1)
            ->has('onlineFriends', 1)
            ->where('onlineFriends.0.username', $friend->username)
            ->where('onlineFriendCount', 1)
            ->has('recentFriends', 0)
            ->has('presenceTime'),
        );
});

test('home sidebar uses the owners identity, privacy settings and active theme likes', function () {
    [$owner, $friend] = User::factory()->count(2)->create();
    $owner->forceFill(['show_online_status' => false, 'avatar_path' => 'avatars/owner.webp'])->save();
    $owner->profileThemes()->create(['name' => 'Old', 'is_active' => false, 'styles' => []]);
    $active = $owner->profileThemes()->create(['name' => 'Current', 'is_active' => true, 'styles' => ['primary' => '#7354b8']]);
    $active->lovers()->attach($friend);
    config(['slam-book.enabled' => false]);

    $this->actingAs($owner)->get(route('dashboard', $owner->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page
            ->where('profilePanel.section', 'home')
            ->where('profilePanel.name', $owner->name)
            ->where('profilePanel.username', $owner->username)
            ->where('profilePanel.avatarUrl', $owner->avatarUrl())
            ->where('profilePanel.online', false)
            ->where('activeTheme.id', $active->id)
            ->where('activeTheme.lovers_count', 1)
            ->where('slamBookEnabled', false)
            ->missing('profilePanel.onlineFriends'));
});

test('dashboard includes recently online friends for the floating presence panel when no one is online', function () {
    $member = User::factory()->create();
    $recent = User::factory()->create(['show_online_status' => true, 'last_active_at' => now()->subMinutes(12)]);
    $hidden = User::factory()->create(['show_online_status' => false, 'last_active_at' => now()]);
    User::factory()->create(['show_online_status' => true, 'last_active_at' => now()]);

    foreach ([$recent, $hidden] as $friend) {
        Friendship::factory()->create(['requester_id' => $member->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    }

    $this->actingAs($member)->get(route('dashboard', $member->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page->component('dashboard')
            ->has('onlineFriends', 0)
            ->where('onlineFriendCount', 0)
            ->has('recentFriends', 1)
            ->where('recentFriends.0.id', $recent->id)
            ->has('recentFriends.0.lastActiveAt')
            ->has('presenceTime'));
});

test('dashboard includes pending invitations for the authenticated user', function () {
    $owner = User::factory()->create(['name' => 'Taylor Otwell']);
    $invitedUser = User::factory()->create(['email' => 'invited@example.com']);
    $team = Team::factory()->create(['name' => 'Laravel Team']);

    $team->members()->attach($owner, ['role' => TeamRole::Owner->value]);

    $invitation = TeamInvitation::factory()->create([
        'team_id' => $team->id,
        'email' => 'invited@example.com',
        'invited_by' => $owner->id,
    ]);

    $response = $this
        ->actingAs($invitedUser)
        ->get(route('dashboard'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->has('pendingInvitations', 1)
        ->where('pendingInvitations.0.code', $invitation->code)
        ->where('pendingInvitations.0.inviterName', 'Taylor Otwell')
        ->where('pendingInvitations.0.team.name', 'Laravel Team')
        ->where('pendingInvitations.0.team.slug', $team->slug)
        ->missing('pendingInvitations.0.teamName'),
    );
});

test('dashboard does not include accepted invitations', function () {
    $owner = User::factory()->create();
    $invitedUser = User::factory()->create(['email' => 'invited@example.com']);
    $team = Team::factory()->create();

    $team->members()->attach($owner, ['role' => TeamRole::Owner->value]);

    TeamInvitation::factory()->accepted()->create([
        'team_id' => $team->id,
        'email' => 'invited@example.com',
        'invited_by' => $owner->id,
    ]);

    $response = $this
        ->actingAs($invitedUser)
        ->get(route('dashboard'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->has('pendingInvitations', 0),
    );
});

test('dashboard excludes expired invitations without deleting them', function () {
    $owner = User::factory()->create();
    $invitedUser = User::factory()->create(['email' => 'invited@example.com']);
    $team = Team::factory()->create();

    $team->members()->attach($owner, ['role' => TeamRole::Owner->value]);

    $invitation = TeamInvitation::factory()->expired()->create([
        'team_id' => $team->id,
        'email' => 'invited@example.com',
        'invited_by' => $owner->id,
    ]);

    $response = $this
        ->actingAs($invitedUser)
        ->get(route('dashboard'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->has('pendingInvitations', 0),
    );

    $this->assertDatabaseHas('team_invitations', [
        'id' => $invitation->id,
    ]);
});

test('dashboard does not include or delete other users invitations', function () {
    $owner = User::factory()->create();
    $invitedUser = User::factory()->create(['email' => 'invited@example.com']);
    $team = Team::factory()->create();

    $team->members()->attach($owner, ['role' => TeamRole::Owner->value]);

    $invitation = TeamInvitation::factory()->expired()->create([
        'team_id' => $team->id,
        'email' => 'someone@example.com',
        'invited_by' => $owner->id,
    ]);

    $response = $this
        ->actingAs($invitedUser)
        ->get(route('dashboard'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->has('pendingInvitations', 0),
    );

    $this->assertDatabaseHas('team_invitations', [
        'id' => $invitation->id,
    ]);
});

test('home feed uses the active author theme and offers only public soundtracks with autoplay off', function () {
    $viewer = User::factory()->create();
    $author = User::factory()->create();
    Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $author->id, 'status' => 'accepted']);
    $wallpaper = route('media.wallpaper', str_repeat('a', 40).'.webp', false);
    $author->profileThemes()->create(['name' => 'Night', 'is_active' => true, 'styles' => [
        'background' => '#201044', 'text' => '#ffffff', 'wallpaper_url' => $wallpaper,
        'motion_effect' => 'snowflakes',
    ]]);
    $playlist = $author->playlists()->create(['name' => 'Night music', 'is_public' => true]);
    $track = $playlist->tracks()->create(['title' => 'Daybreak', 'url' => '/audio/daybreak.wav', 'position' => 0]);
    $author->forceFill(['soundtrack' => [
        'playlistId' => $playlist->id, 'trackId' => $track->id, 'autoplay' => true, 'volume' => 40, 'repeat' => false,
    ]])->save();
    SocialPost::factory()->create(['user_id' => $author->id, 'visibility' => 'public', 'kind' => 'post']);

    $this->actingAs($viewer)->get(route('dashboard', $viewer->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page
            ->where('hasCustomizedProfile', false)
            ->where('activity.0.theme.background', '#201044')
            ->where('activity.0.theme.wallpaper_url', $wallpaper)
            ->missing('activity.0.theme.motion_effect')
            ->where('activity.0.soundtrack.autoplay', false)
            ->where('activity.0.soundtrack.tracks.0.title', 'Daybreak'));

    $playlist->update(['is_public' => false]);
    $viewer->update(['bio' => 'My corner of the internet']);
    $this->actingAs($viewer->refresh())->get(route('dashboard', $viewer->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page
            ->where('hasCustomizedProfile', true)
            ->where('activity.0.soundtrack', null));
});
