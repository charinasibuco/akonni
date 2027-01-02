<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Bulletin;
use App\Models\ContentReport;
use App\Models\DirectMessage;
use App\Models\Friendship;
use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\ProfileTheme;
use App\Models\ProfileVisit;
use App\Models\SocialPost;
use App\Models\Testimonial;
use App\Models\User;
use App\Models\UserBlock;
use App\Notifications\SocialActivityNotification;
use App\Services\AvatarVariants;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->withHeader('X-Akonni-Reaction-Version', '1');
});

it('gives registered members a unique username and requires login to view their profile', function () {
    $first = User::create([
        'name' => 'Vibe Member',
        'email' => 'first-vibe@example.com',
        'password' => 'password',
    ]);
    $second = User::create([
        'name' => 'Vibe Member',
        'email' => 'second-vibe@example.com',
        'password' => 'password',
    ]);

    expect($first->username)->toBe('vibe-member')
        ->and($second->username)->toBe('vibe-member-1');

    $url = route('profiles.show', $first->username);
    $this->get($url)->assertRedirect(route('login'))->assertSessionHas('url.intended', $url);
    $this->getJson($url)->assertUnauthorized();
    $this->get(route('profiles.show', 'unknown-member'))->assertRedirect(route('login'));

    $response = $this->actingAs($second)->get('http://myvibe-social.test'.route('profiles.show', $first->username, false))
        ->assertOk()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertInertia(fn (Assert $page) => $page
            ->component('profiles/show')
            ->where('profile.username', 'vibe-member'),
        );

    expect(strlen('Link: '.$response->headers->get('Link')))->toBeLessThan(8192);
});

it('requires login for direct member media, discussions and shared theme links', function () {
    $owner = User::factory()->create(['profile_is_private' => false]);
    $post = SocialPost::factory()->create(['user_id' => $owner->id, 'visibility' => 'public']);

    foreach ([
        route('media.avatar', $owner->username),
        route('media.cover', $owner->username),
        route('media.post-image', $post),
        route('posts.comments.index', $post),
        route('posts.reactors', $post),
        route('themes.show', 'shared-theme'),
    ] as $url) {
        $this->get($url)->assertRedirect(route('login'));
        $this->getJson($url)->assertUnauthorized();
    }
});

it('shows only visible active friends in the private sidebar of your own profile', function () {
    $owner = User::factory()->create();
    [$active, $hidden, $away, $blocked, $pending] = User::factory()->count(5)->create([
        'last_active_at' => now(),
        'show_online_status' => true,
    ]);
    $hidden->update(['show_online_status' => false]);
    $away->update(['last_active_at' => now()->subMinutes(6)]);
    foreach ([$active, $hidden, $away, $blocked] as $friend) {
        Friendship::factory()->create([
            'requester_id' => $friend->id, 'addressee_id' => $owner->id, 'status' => 'accepted',
        ]);
    }
    Friendship::factory()->create(['requester_id' => $owner->id, 'addressee_id' => $pending->id]);
    UserBlock::factory()->create(['blocker_id' => $blocked->id, 'blocked_id' => $owner->id]);

    $url = route('profiles.show', $owner->username);
    $this->actingAs($owner)->get($url)->assertInertia(fn (Assert $page) => $page
        ->has('onlineFriends', 1)
        ->where('onlineFriends.0.id', $active->id)
        ->where('profile.online', true));

    $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page
        ->where('profilePanel.section', 'profile-friends')
        ->where('profilePanel.username', $owner->username)
        ->has('profilePanel.onlineFriends', 1)
        ->where('profilePanel.onlineFriends.0.id', $active->id));
    $this->post(route('profiles.cover', $owner->username), ['source' => 'dreamy-cloud', 'x' => 28, 'y' => 72])
        ->assertSessionHasNoErrors();
    $this->actingAs($owner->refresh())->get(route('notifications.index'))->assertInertia(fn (Assert $page) => $page
        ->where('profilePanel.section', 'notifications')
        ->where('profilePanel.id', $owner->id)
        ->where('profilePanel.cover.url', '/images/themes/dreamy-cloud.webp')
        ->where('profilePanel.cover.x', 28)
        ->where('profilePanel.cover.y', 72));
    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('profilePanel.section', 'home')
        ->where('profilePanel.id', $owner->id)
        ->missing('profilePanel.onlineFriends')
        ->where('onlineFriends.0.id', $active->id));
    foreach (['profile.edit' => 'settings', 'appearance.edit' => 'settings', 'teams.index' => 'settings'] as $route => $section) {
        $this->get(route($route))->assertInertia(fn (Assert $page) => $page
            ->where('profilePanel.section', $section)
            ->where('profilePanel.id', $owner->id));
    }
    $this->get(route('profile-themes.edit'))->assertInertia(fn (Assert $page) => $page
        ->where('profilePanel', null));
    $this->actingAs($active)->get($url)->assertInertia(fn (Assert $page) => $page
        ->where('profilePanel', null)
        ->where('onlineFriends', []));
});

it('hides private profiles from non-friends and blocked members', function () {
    $owner = User::factory()->create(['profile_is_private' => true]);
    $visitor = User::factory()->create();

    $this->actingAs($visitor)->get(route('profiles.show', $owner->username))->assertNotFound();
    $owner->update(['profile_is_private' => false]);

    $this->actingAs($visitor)
        ->post(route('blocks.store', $owner))
        ->assertRedirect();

    $this->actingAs($visitor)
        ->get(route('profiles.show', $owner->username))
        ->assertNotFound();
});

it('creates friend requests and notifies the recipient before acceptance', function () {
    Notification::fake();
    $requester = User::factory()->create();
    $recipient = User::factory()->create();

    $this->actingAs($requester)
        ->post(route('friends.store', $recipient))
        ->assertRedirect();

    $friendship = Friendship::query()
        ->where('requester_id', $requester->id)
        ->where('addressee_id', $recipient->id)
        ->firstOrFail();

    expect($friendship->status)->toBe('pending');
    Notification::assertSentTo($recipient, SocialActivityNotification::class);

    $this->actingAs($recipient)
        ->patch(route('friend-requests.update', $friendship))
        ->assertRedirect();

    expect($friendship->fresh()->status)->toBe('accepted');
    Notification::assertSentTo($requester, SocialActivityNotification::class);
});

it('publishes a post to the home feed without exposing private posts to strangers', function () {
    $author = User::factory()->create();
    $stranger = User::factory()->create();

    $this->actingAs($author)
        ->post(route('posts.store'), [
            'body' => 'A hello from MyVibe.',
            'visibility' => 'public',
        ])
        ->assertRedirect();

    $publicPost = SocialPost::query()->where('body', 'A hello from MyVibe.')->firstOrFail();
    $this->actingAs($stranger)
        ->get(route('profiles.show', $author->username))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.posts.0.body', 'A hello from MyVibe.'),
        );

    $this->actingAs($author)
        ->post(route('posts.store'), [
            'body' => 'Only my friends can see this.',
            'visibility' => 'friends',
        ])
        ->assertRedirect();

    expect($publicPost->visibility)->toBe('public');
    $this->actingAs($stranger)
        ->get(route('profiles.show', $author->username))
        ->assertDontSee('Only my friends can see this.');
});

it('rejects custom theme keys outside the approved design controls', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('profile-themes.store'), [
            'name' => 'My theme',
            'styles' => [
                'background' => '#ffffff',
                'custom_css' => 'body { display: none; }',
            ],
        ])
        ->assertSessionHasErrors('styles');

    expect(ProfileTheme::query()->where('user_id', $user->id)->exists())->toBeFalse();
});

it('allows theme owners to delete their themes and forbids deleting another members theme', function () {
    $owner = User::factory()->create();
    $otherMember = User::factory()->create();
    $ownedTheme = ProfileTheme::factory()->create([
        'user_id' => $owner->id,
        'is_active' => true,
    ]);
    $otherTheme = ProfileTheme::factory()->create([
        'user_id' => $otherMember->id,
    ]);

    $this->actingAs($owner)
        ->delete(route('profile-themes.destroy', $ownedTheme))
        ->assertRedirect(route('profile-themes.edit'));

    $this->assertModelMissing($ownedTheme);

    $this->actingAs($owner)
        ->delete(route('profile-themes.destroy', $otherTheme))
        ->assertForbidden();

    $this->assertModelExists($otherTheme);
});

it('counts only incoming unread messages and keeps notification reads separate', function () {
    $this->getJson(route('notifications.counts'))->assertUnauthorized();
    $recipient = User::factory()->create();
    $sender = User::factory()->create();
    Friendship::factory()->create([
        'requester_id' => $sender->id,
        'addressee_id' => $recipient->id,
        'status' => 'accepted',
        'accepted_at' => now(),
    ]);

    $this->actingAs($sender)->post(route('messages.store', $recipient), ['body' => 'Hello'])->assertRedirect();
    $this->get(route('messages.show', $recipient))->assertInertia(fn (Assert $page) => $page
        ->where('messages.0.isMine', true)->where('messages.0.readAt', null));
    $this->getJson(route('notifications.counts'))->assertExactJson(['messages' => 0, 'latest' => 0, 'notifications' => 0, 'profileVisits' => 0]);
    $recipient->notify(new SocialActivityNotification('friend_request', $sender, 'New request'));
    $this->actingAs($recipient)->getJson(route('notifications.counts'))->assertExactJson([
        'messages' => 1,
        'latest' => DirectMessage::query()->sole()->id,
        'notifications' => 2,
        'profileVisits' => 0,
    ]);
    $this->get(route('messages.show', $sender))->assertOk();
    $this->getJson(route('notifications.counts'))->assertExactJson(['messages' => 0, 'latest' => 0, 'notifications' => 2, 'profileVisits' => 0]);
    $this->patch(route('notifications.read'))->assertRedirect();
    $this->getJson(route('notifications.counts'))->assertExactJson(['messages' => 0, 'latest' => 0, 'notifications' => 0, 'profileVisits' => 0]);
    $message = DirectMessage::query()->sole();
    expect($message->read_at)->not->toBeNull();
    $this->actingAs($sender)->get(route('messages.show', $recipient))->assertInertia(fn (Assert $page) => $page
        ->where('messages.0.isMine', true)->where('messages.0.readAt', $message->read_at->toISOString()));
});

it('returns the authoritative total on the notifications page after marking all fourteen as read', function () {
    [$recipient, $sender] = User::factory()->count(2)->create();
    foreach (range(1, 14) as $number) {
        $recipient->notify(new SocialActivityNotification('message', $sender, "Notice {$number}"));
    }

    $this->actingAs($recipient)->get(route('notifications.index'))
        ->assertInertia(fn (Assert $page) => $page->where('unreadCount', 14));
    $this->from(route('notifications.index'))->patch(route('notifications.read'))
        ->assertRedirect(route('notifications.index'));
    $this->get(route('notifications.index'))
        ->assertInertia(fn (Assert $page) => $page->where('unreadCount', 0));

    // A notification arriving between the write and its redirected GET must survive.
    $recipient->notify(new SocialActivityNotification('message', $sender, 'New notice'));
    $this->get(route('notifications.index'))
        ->assertInertia(fn (Assert $page) => $page->where('unreadCount', 1));
});

it('includes a notification arriving during an individual read in the returned total', function () {
    [$recipient, $sender] = User::factory()->count(2)->create();
    $recipient->notify(new SocialActivityNotification('message', $sender, 'Original'));
    $notice = $recipient->notifications()->sole();
    $arrived = false;
    DB::listen(function ($query) use ($recipient, $sender, &$arrived): void {
        if (! $arrived && preg_match('/^update ["`]?notifications\b/i', $query->sql)) {
            $arrived = true;
            $recipient->notify(new SocialActivityNotification('message', $sender, 'New notice'));
        }
    });

    $this->actingAs($recipient)->patchJson(route('notifications.read-one', $notice->id))
        ->assertOk()->assertJsonPath('unreadCount', 1);
    expect($recipient->unreadNotifications()->sole()->data['message'])->toBe('New notice');
});

it('marks only the selected notification as read when opened', function () {
    [$recipient, $sender, $other] = User::factory()->count(3)->create();
    $destination = route('profiles.show', $recipient->username).'#profile-testimonials';
    $recipient->notify(new SocialActivityNotification('testimonial_comment', $sender, 'New comment', $destination));
    $recipient->notify(new SocialActivityNotification('poke', $sender, 'New poke'));
    $notice = $recipient->notifications()->where('data->activity', 'testimonial_comment')->sole();
    $url = route('notifications.read-one', $notice->id);

    $this->patchJson($url)->assertUnauthorized();
    $this->actingAs($other)->patchJson($url)->assertNotFound();
    $this->actingAs($recipient)->getJson(route('notifications.counts'))->assertJsonPath('notifications', 2);

    $this->patchJson($url)->assertOk()->assertJsonPath('unreadCount', 1);
    $notice->refresh();
    expect($notice->read_at)->not->toBeNull()
        ->and($notice->data['url'])->toBe($destination);
    $this->getJson(route('notifications.counts'))->assertJsonPath('notifications', 1);
    expect($recipient->unreadNotifications()->sole()->data['activity'])->toBe('poke');

    $this->travel(1)->minute();
    $this->patchJson($url)->assertOk()->assertJsonPath('readAt', $notice->read_at->toIso8601String())->assertJsonPath('unreadCount', 1);
    $this->getJson(route('notifications.counts'))->assertJsonPath('notifications', 1);
});

it('rejects expired background reads without redirecting the composer and keeps normal login redirects', function () {
    $member = User::factory()->create();
    $headers = [
        'X-Inertia' => 'true',
        'X-Inertia-Partial-Component' => 'social/messages',
        'X-Inertia-Partial-Data' => 'threads,messages',
        'Accept' => 'text/html, application/xhtml+xml',
        'X-Akonni-Poll-User' => (string) $member->id,
    ];

    foreach ([route('messages.index'), route('messages.show', $member)] as $url) {
        $this->get($url, $headers)->assertUnauthorized()->assertHeaderMissing('Location')
            ->assertHeaderMissing('X-Inertia');
        $this->get($url)->assertRedirect(route('login'));
    }
});

it('verifies a returning tab without exposing counts or redirecting on expiry', function () {
    [$member, $other] = User::factory()->count(2)->create();
    $url = route('notifications.counts');
    $headers = ['Accept' => 'application/json', 'X-Akonni-Poll-User' => (string) $member->id];

    $this->head($url, $headers)->assertUnauthorized()->assertHeaderMissing('Location');
    $this->actingAs($member)->head($url, $headers)->assertNoContent()->assertHeader('Cache-Control', 'no-store, private');
    $this->actingAs($other)->head($url, $headers)->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
});

it('isolates background reads by account and retains conversation and attachment permissions', function () {
    [$member, $friend, $other] = User::factory()->count(3)->create();
    Friendship::factory()->create(['requester_id' => $member->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $message = DirectMessage::factory()->create([
        'sender_id' => $friend->id, 'recipient_id' => $member->id, 'read_at' => null,
        'attachment_path' => 'messages/private.jpg', 'attachment_type' => 'image',
    ]);
    $headers = ['X-Akonni-Poll-User' => (string) $member->id];
    $this->actingAs($other);
    foreach ([route('messages.index'), route('messages.show', $friend), route('notifications.counts'), route('friends.presence')] as $url) {
        $this->get($url, $headers)->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
    }
    $this->get(route('messages.show', $friend), ['X-Akonni-Poll-User' => (string) $other->id])->assertForbidden();
    $this->get(route('media.message-attachment', $message), $headers)->assertNotFound();
    expect($message->refresh()->read_at)->toBeNull();

    $this->actingAs($member)->get(route('messages.show', $friend), $headers + [
        'X-Inertia' => 'true',
        'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
        'X-Inertia-Partial-Component' => 'social/messages',
        'X-Inertia-Partial-Data' => 'threads,messages',
    ])->assertOk()->assertHeader('X-Inertia', 'true')->assertJsonPath('props.messages.0.id', $message->id);
});

it('denies background reads after explicit logout and never sends an unsent message', function () {
    [$member, $friend] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $member->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $headers = ['X-Akonni-Poll-User' => (string) $member->id, 'X-Inertia' => 'true'];
    $this->actingAs($member)->post(route('logout'))->assertRedirect(route('home'));
    $this->assertGuest();
    foreach ([route('messages.index'), route('messages.show', $friend)] as $url) {
        $this->get($url, $headers)->assertUnauthorized()->assertHeaderMissing('Location');
    }
    $this->postJson(route('messages.store', $friend), ['body' => 'Unsent draft'], $headers)->assertUnauthorized();
    $this->assertDatabaseCount('direct_messages', 0);
});

it('rejects stale conversation writes even when the new account can message the same friend', function () {
    [$previous, $current, $friend] = User::factory()->count(3)->create();
    Friendship::factory()->create(['requester_id' => $current->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $message = DirectMessage::factory()->create([
        'sender_id' => $current->id, 'recipient_id' => $friend->id, 'body' => 'Original',
    ]);
    $headers = ['X-Akonni-Message-User' => (string) $previous->id];
    $this->actingAs($current);
    $this->post(route('messages.store', $friend), ['body' => 'Stale draft'], $headers)
        ->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
    $this->patch(route('messages.update', $message), ['body' => 'Edited'], $headers)->assertForbidden();
    $this->post(route('messages.react', $message), ['type' => 'love'], $headers)->assertForbidden();
    $this->delete(route('messages.destroy', $message), [], $headers)->assertForbidden();
    $this->assertDatabaseCount('direct_messages', 1);
    expect($message->refresh()->body)->toBe('Original')->and($message->sender_reaction)->toBeNull();
    $this->post(route('messages.store', $friend), ['body' => 'Current draft'], [
        'X-Akonni-Message-User' => (string) $current->id,
    ])->assertRedirect(route('messages.show', $friend));
});

it('keeps the inbox visible while reading one chat and only offers eligible friends', function () {
    $member = User::factory()->create();
    [$first, $second, $new, $blocked, $stranger] = User::factory()->count(5)->create();
    foreach ([$first, $second, $new, $blocked] as $friend) {
        Friendship::factory()->create(['requester_id' => $friend->id, 'addressee_id' => $member->id, 'status' => 'accepted']);
    }
    UserBlock::factory()->create(['blocker_id' => $blocked->id, 'blocked_id' => $member->id]);
    foreach ([$first, $second, $second, $blocked, $stranger] as $sender) {
        DirectMessage::factory()->create(['sender_id' => $sender->id, 'recipient_id' => $member->id]);
    }
    DirectMessage::factory()->create(['sender_id' => $member->id, 'recipient_id' => $first->id, 'body' => 'Latest']);
    $this->actingAs($member)->get(route('messages.index'))->assertInertia(fn (Assert $page) => $page
        ->component('social/messages')->has('friends', 3)
        ->where('friends', fn ($friends): bool => $friends->pluck('id')->sort()->values()->all() === [$first->id, $second->id, $new->id])
        ->where('contact', null)->has('threads', 2)->where('threads.0.lastMessage', 'Latest')
        ->where('threads.0.unread', 1)->where('threads.1.unread', 2));
    $this->get(route('messages.show', $first))->assertInertia(fn (Assert $page) => $page
        ->component('social/messages')->where('contact.id', $first->id)->has('messages', 2)
        ->where('threads.0.unread', 0)->where('threads.1.unread', 2));
    $this->getJson(route('notifications.counts'))->assertJsonPath('messages', 2);
    $this->get(route('messages.show', $new))->assertInertia(fn (Assert $page) => $page
        ->where('contact.id', $new->id)->has('messages', 0)->has('threads', 2));
    $this->post(route('messages.store', $new), ['body' => 'Hello'])->assertRedirect(route('messages.show', $new));
    $this->get(route('messages.show', $new))->assertInertia(fn (Assert $page) => $page
        ->has('threads', 3)->where('threads.0.user.id', $new->id)->where('messages.0.body', 'Hello'));
    foreach ([$blocked, $stranger] as $excluded) {
        $this->get(route('messages.show', $excluded))->assertForbidden();
        $this->post(route('messages.store', $excluded), ['body' => 'Hello'])->assertForbidden();
    }
});

it('allows only the sender to edit and delete a direct message', function () {
    [$sender, $recipient, $other] = User::factory()->count(3)->create();
    $message = DirectMessage::factory()->create([
        'sender_id' => $sender->id,
        'recipient_id' => $recipient->id,
        'body' => 'Original message',
    ]);
    $update = route('messages.update', $message);
    $delete = route('messages.destroy', $message);

    $this->patch($update, ['body' => 'Edited'])->assertRedirect(route('login'));
    $this->delete($delete)->assertRedirect(route('login'));
    foreach ([$recipient, $other] as $user) {
        $this->actingAs($user)->patch($update, ['body' => 'Edited'])->assertForbidden();
        $this->delete($delete)->assertForbidden();
    }
    expect($message->fresh()->body)->toBe('Original message');

    $this->actingAs($sender)->patch($update, ['body' => ''])->assertInvalid('body');
    $this->patch($update, ['body' => 'Edited'])->assertSessionHasNoErrors();
    expect($message->fresh()->body)->toBe('Edited');
    $this->delete($delete)->assertRedirect();
    $this->assertModelMissing($message);
});

it('allows editing a message caption and removes its attachment when deleted', function () {
    Storage::fake();
    $message = DirectMessage::factory()->create([
        'body' => 'Caption',
        'attachment_path' => UploadedFile::fake()->image('photo.png')->store('messages/attachments'),
        'attachment_type' => 'image',
    ]);

    $this->actingAs($message->sender)->patch(route('messages.update', $message), ['body' => ''])->assertSessionHasNoErrors();
    expect($message->fresh()->body)->toBe('');
    Storage::assertExists($message->attachment_path);
    $this->delete(route('messages.destroy', $message))->assertRedirect();
    Storage::assertMissing($message->attachment_path);
});

it('allows conversation participants to add, change and remove their own message reactions', function () {
    [$sender, $recipient, $other] = User::factory()->count(3)->create();
    Friendship::factory()->create(['requester_id' => $sender->id, 'addressee_id' => $recipient->id, 'status' => 'accepted']);
    $message = DirectMessage::factory()->create([
        'sender_id' => $sender->id,
        'recipient_id' => $recipient->id,
    ]);
    $url = route('messages.react', $message);

    $this->post($url, ['type' => 'love'])->assertRedirect(route('login'));
    $this->actingAs($other)->post($url, ['type' => 'love'])->assertNotFound();
    $this->actingAs($sender)->post($url, ['type' => 'invalid'])->assertInvalid('type');
    $this->post($url, [])->assertInvalid('type');
    $this->post($url, ['type' => 'love'])->assertSessionHasNoErrors();
    $this->actingAs($recipient)->post($url, ['type' => 'haha'])->assertSessionHasNoErrors();
    expect($message->fresh()->sender_reaction)->toBe('love')
        ->and($message->fresh()->recipient_reaction)->toBe('haha');

    $this->get(route('messages.show', $sender))->assertInertia(fn (Assert $page) => $page
        ->where('messages.0.reaction', 'haha')->where('messages.0.contactReaction', 'love'));
    $this->actingAs($sender)->get(route('messages.show', $recipient))->assertInertia(fn (Assert $page) => $page
        ->where('messages.0.reaction', 'love')->where('messages.0.contactReaction', 'haha'));
    $this->post($url, ['type' => 'support'])->assertSessionHasNoErrors();
    $this->post($url, ['type' => null])->assertSessionHasNoErrors();
    expect($message->fresh()->sender_reaction)->toBeNull()
        ->and($message->fresh()->recipient_reaction)->toBe('haha');

    UserBlock::factory()->create(['blocker_id' => $recipient->id, 'blocked_id' => $sender->id]);
    $this->post($url, ['type' => 'wow'])->assertForbidden();
    expect($message->fresh()->sender_reaction)->toBeNull();
});

it('notifies the other conversation participant when a new message reaction is added', function () {
    [$sender, $recipient, $other] = User::factory()->count(3)->create();
    Friendship::factory()->create(['requester_id' => $sender->id, 'addressee_id' => $recipient->id, 'status' => 'accepted']);
    $message = DirectMessage::factory()->create(['sender_id' => $sender->id, 'recipient_id' => $recipient->id]);
    $url = route('messages.react', $message);

    $this->actingAs($other)->post($url, ['type' => 'love'])->assertNotFound();
    $this->actingAs($recipient)->post($url, ['type' => 'invalid'])->assertInvalid('type');
    expect($sender->notifications()->count())->toBe(0);

    $this->post($url, ['type' => 'love'])->assertSessionHasNoErrors();
    expect($sender->unreadNotifications()->sole()->data)->toMatchArray([
        'activity' => 'message_reaction',
        'actor_id' => $recipient->id,
        'message' => "{$recipient->name} reacted to your message (Love).",
        'url' => route('messages.show', $recipient),
    ])->and($recipient->notifications()->count())->toBe(0);

    $this->post($url, ['type' => 'love'])->assertSessionHasNoErrors();
    $this->post($url, ['type' => 'happy'])->assertSessionHasNoErrors();
    $this->post($url, ['type' => null])->assertSessionHasNoErrors();
    expect($sender->notifications()->count())->toBe(1);

    $this->actingAs($sender)->getJson(route('notifications.counts'))
        ->assertExactJson(['messages' => 0, 'latest' => 0, 'notifications' => 1, 'profileVisits' => 0]);
    $this->get(route('notifications.index'))->assertInertia(fn (Assert $page) => $page
        ->where('notifications.0.data.activity', 'message_reaction')
        ->where('notifications.0.data.url', route('messages.show', $recipient)));

    $this->post($url, ['type' => 'support'])->assertSessionHasNoErrors();
    expect($recipient->unreadNotifications()->sole()->data)->toMatchArray([
        'activity' => 'message_reaction',
        'actor_id' => $sender->id,
        'message' => "{$sender->name} reacted to a message in your conversation (Support).",
        'url' => route('messages.show', $sender),
    ]);

    UserBlock::factory()->create(['blocker_id' => $recipient->id, 'blocked_id' => $sender->id]);
    $this->actingAs($recipient)->post($url, ['type' => 'wow'])->assertForbidden();
    expect($sender->notifications()->count())->toBe(1);
});

it('allows only friends to exchange private messages', function () {
    Notification::fake();
    $sender = User::factory()->create();
    $recipient = User::factory()->create();

    $this->actingAs($sender)
        ->post(route('messages.store', $recipient), ['body' => 'Hi there!'])
        ->assertForbidden();

    expect(DirectMessage::query()->count())->toBe(0);

    $friendship = Friendship::factory()->create([
        'requester_id' => $sender->id,
        'addressee_id' => $recipient->id,
        'status' => 'accepted',
        'accepted_at' => now(),
    ]);

    $this->actingAs($sender)
        ->post(route('messages.store', $recipient), ['body' => 'Hi there!'])
        ->assertRedirect();

    $message = DirectMessage::query()->firstOrFail();
    expect($message->body)->toBe('Hi there!');
    Notification::assertSentTo($recipient, SocialActivityNotification::class);
});

it('counts visible characters and protects legacy bios through both editors', function () {
    $legacy = str_repeat('Long bio ', 30);
    $member = User::factory()->create(['bio' => $legacy]);
    $this->actingAs($member)->get(route('profiles.show', $member->username))
        ->assertInertia(fn (Assert $page) => $page->where('profile.bio', $legacy));
    $settings = [
        'username' => 'bio-test', 'location' => 'London', 'profile_is_private' => false,
        'show_online_status' => true, 'allow_profile_visits' => true, 'show_profile_visits' => true,
    ];
    $this->post(route('profile-settings.update'), $settings)->assertSessionHasNoErrors();
    expect($member->refresh()->bio)->toBe($legacy);
    $valid = str_repeat("👩🏽‍💻🇮🇪e\u{0301}👨‍👩‍👧‍👦", 30);
    foreach (['about' => 'patch', 'update' => 'post'] as $action => $method) {
        $url = route('profile-settings.'.$action);
        $before = $member->bio;
        foreach ([$valid.'x', '<b>Hi</b>', ['text']] as $invalid) {
            $this->{$method}($url, [...$settings, 'bio' => $invalid])->assertSessionHasErrors('bio');
            expect($member->refresh()->bio)->toBe($before);
        }
        $this->{$method}($url, [...$settings, 'bio' => $valid])->assertSessionHasNoErrors();
        expect($member->refresh()->bio)->toBe($valid);
    }
});

it('edits only the signed-in member’s about details from the profile', function () {
    $member = User::factory()->create(['profile_is_private' => true]);
    $other = User::factory()->create(['bio' => 'Original']);
    $url = route('profile-settings.about');
    $this->patchJson($url)->assertUnauthorized();
    $this->actingAs($member)->patch($url, [
        'bio' => str_repeat('a', 501), 'location' => str_repeat('a', 121),
    ])->assertSessionHasErrors(['bio', 'location']);
    $this->patch($url, [
        'user_id' => $other->id, 'profile_is_private' => false,
        'bio' => 'Hello there', 'location' => 'London',
    ])->assertRedirect()->assertSessionHasNoErrors();
    expect($member->refresh()->bio)->toBe('Hello there')
        ->and($member->location)->toBe('London')
        ->and($member->profile_is_private)->toBeTrue()
        ->and($other->refresh()->bio)->toBe('Original');
    $this->patch($url, ['bio' => '', 'location' => ''])->assertSessionHasNoErrors();
    expect($member->refresh()->bio)->toBeNull()->and($member->location)->toBeNull();
});

it('stores photos privately and rejects unsupported image formats', function () {
    config(['filesystems.default' => 's3']);
    Storage::fake('s3');
    $owner = User::factory()->create();
    $album = PhotoAlbum::factory()->create(['user_id' => $owner->id, 'visibility' => 'private']);

    $this->actingAs($owner)
        ->post(route('albums.photos.store', $album), [
            'photo' => UploadedFile::fake()->create('script.svg', 2, 'image/svg+xml'),
        ])
        ->assertSessionHasErrors('photo');

    $this->actingAs($owner)
        ->post(route('albums.photos.store', $album), [
            'photo' => UploadedFile::fake()->image('summer.webp'),
            'caption' => 'Summer afternoon',
        ])
        ->assertRedirect();

    $photo = ProfilePhoto::query()->firstOrFail();
    Storage::disk('s3')->assertExists($photo->path);
    $media = route('media.photos.show', $photo);
    $this->actingAs($owner)->get($media)
        ->assertOk()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertStreamedContent(Storage::disk('s3')->get($photo->path));
    $this->actingAs(User::factory()->create())->get($media)->assertNotFound();
});

it('stores profile avatars and updates the member avatar path', function () {
    Storage::fake('local');
    $member = User::factory()->create(['username' => 'avatar-member']);

    $this->actingAs($member)
        ->post(route('profile-settings.update'), [
            'username' => $member->username,
            'bio' => 'A little about me.',
            'location' => 'London',
            'profile_is_private' => false,
            'show_online_status' => true,
            'allow_profile_visits' => true,
            'show_profile_visits' => true,
            'avatar' => UploadedFile::fake()->image('avatar.png'),
        ])
        ->assertRedirect(route('profile-settings.edit'));

    $member->refresh();

    expect($member->avatar_path)->not->toBeNull()
        ->and(Storage::disk('local')->exists($member->avatar_path))->toBeTrue();
    Storage::disk('local')->assertExists(AvatarVariants::paths($member->id, $member->avatar_path));
});

it('shows protected avatar links for friend posts, comments and recent visitors', function () {
    $member = User::factory()->create(['allow_profile_visits' => true, 'show_profile_visits' => true]);
    $friend = User::factory()->create(['avatar_path' => 'profiles/avatars/example.jpg', 'share_profile_visits_from' => now()->subMinute()]);
    Friendship::factory()->create(['requester_id' => $member->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $post = SocialPost::factory()->for($friend, 'author')->create(['kind' => 'post', 'visibility' => 'friends']);
    $post->comments()->create(['user_id' => $friend->id, 'body' => 'Hi']);
    $this->actingAs($friend)->get(route('profiles.show', $member->username))->assertOk();
    $avatar = $friend->avatarUrl();
    expect($avatar)->toStartWith(route('media.avatar', $friend->username))->not->toContain('example.jpg');
    $this->actingAs($member)->get(route('dashboard', $member->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page
            ->where('activity.0.author.avatarUrl', $avatar)
            ->where('activity.0.discussion.thread.items.0.author.avatarUrl', $avatar));
    $this->get(route('profiles.show', $member->username))
        ->assertInertia(fn (Assert $page) => $page->where('visitors.0.avatarUrl', $avatar));
});

it('keeps new testimonials pending until the profile owner approves them', function () {
    $author = User::factory()->create();
    $profileOwner = User::factory()->create();
    Friendship::factory()->create([
        'requester_id' => $author->id,
        'addressee_id' => $profileOwner->id,
        'status' => 'accepted',
        'accepted_at' => now(),
    ]);

    $this->actingAs($author)
        ->post(route('testimonials.store', $profileOwner), [
            'body' => 'A lovely friend.',
        ])
        ->assertRedirect();

    $testimonial = Testimonial::query()->firstOrFail();
    expect($testimonial->status)->toBe('pending');

    $this->actingAs($author)
        ->patch(route('testimonials.update', $testimonial), ['status' => 'approved'])
        ->assertForbidden();

    $this->actingAs($profileOwner)
        ->patch(route('testimonials.update', $testimonial), ['status' => 'approved'])
        ->assertRedirect();

    expect($testimonial->fresh()->status)->toBe('approved');
});

it('lets members report content while reserving the moderation queue for moderators', function () {
    $reporter = User::factory()->create();
    $reported = User::factory()->create();

    $this->actingAs($reporter)
        ->post(route('content-reports.store'), [
            'target_type' => 'profile',
            'target_id' => $reported->id,
            'reason' => 'harassment',
            'details' => 'Repeated unwanted contact.',
        ])
        ->assertRedirect();

    $report = ContentReport::query()->firstOrFail();
    expect($report->status)->toBe('pending');

    $this->actingAs($reporter)
        ->get(route('moderation.reports.index'))
        ->assertForbidden();

    $moderator = User::factory()->create();
    $moderator->forceFill(['is_moderator' => true])->save();
    $this->actingAs($moderator)
        ->get(route('moderation.reports.index'))
        ->assertOk();

    $this->actingAs($moderator)
        ->patch(route('moderation.reports.update', $report), ['status' => 'dismissed'])
        ->assertRedirect();

    expect($report->fresh()->status)->toBe('dismissed');
});

it('lets members feature friends on their public profile', function () {
    $member = User::factory()->create();
    $friend = User::factory()->create();
    Friendship::factory()->create([
        'requester_id' => $member->id,
        'addressee_id' => $friend->id,
        'status' => 'accepted',
        'accepted_at' => now(),
    ]);

    $this->actingAs($member)
        ->post(route('friends.feature', $friend))
        ->assertRedirect();

    $this->get(route('profiles.show', $member->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('featuredFriends.0.username', $friend->username),
        );

    $this->actingAs($member)
        ->delete(route('friends.unfeature', $friend))
        ->assertRedirect();

    expect(DB::table('featured_friends')
        ->where('user_id', $member->id)
        ->where('friend_id', $friend->id)
        ->exists())->toBeFalse();
});

it('replaces only the signed-in member picture and stays on the current page', function () {
    Storage::fake('local');
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/old.jpg', 'bio' => 'Keep me']);
    $other = User::factory()->create();
    Storage::disk('local')->put($owner->avatar_path, 'old');
    $url = route('profile-settings.avatar');
    $this->post($url)->assertRedirect(route('login'));
    $this->actingAs($owner)->post($url, ['avatar' => UploadedFile::fake()->create('file.txt', 10, 'text/plain')])->assertSessionHasErrors('avatar');
    Storage::disk('local')->assertExists($owner->avatar_path);
    $this->from(route('notifications.index'))->post($url, [
        'avatar' => UploadedFile::fake()->image('photo.png'),
        'user_id' => $other->id,
        'bio' => 'Ignore me',
    ])->assertSessionHasNoErrors()->assertRedirect(route('notifications.index'));
    Storage::disk('local')->assertMissing('profiles/avatars/old.jpg');
    Storage::disk('local')->assertExists($owner->refresh()->avatar_path);
    expect($owner->bio)->toBe('Keep me')->and($other->refresh()->avatar_path)->toBeNull();
    $this->get(route('notifications.index'))->assertInertia(fn (Assert $page) => $page
        ->where('profilePanel.avatarUrl', $owner->avatarUrl())
        ->where('auth.avatarUrl', $owner->avatarUrl()));
});

it('serves the avatar crop and full picture with the same profile permissions', function () {
    Storage::fake();
    $owner = User::factory()->create(['profile_is_private' => true]);
    $friend = User::factory()->create();
    $stranger = User::factory()->create();
    Friendship::factory()->create(['requester_id' => $owner->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $edit = route('profile-settings.avatar');
    $thumbnail = route('media.avatar', $owner->username);
    $full = route('media.avatar', [$owner->username, 'full' => 1]);

    $this->actingAs($owner)->post($edit, [
        'avatar' => UploadedFile::fake()->image('crop.png', 100, 100),
        'avatar_original' => UploadedFile::fake()->image('photo.png', 200, 100),
    ])->assertSessionHasNoErrors();
    $owner->refresh();
    $cropPath = $owner->avatar_path;
    $originalPath = $owner->avatar_original_path;
    expect($cropPath)->not->toBe($originalPath);

    $this->post($edit, [
        'avatar' => UploadedFile::fake()->image('crop.png'),
        'avatar_original' => UploadedFile::fake()->create('file.txt'),
    ])->assertInvalid('avatar_original');
    expect($owner->fresh()->avatar_original_path)->toBe($originalPath);

    $this->actingAs($friend)->get($thumbnail)->assertOk()
        ->assertHeader('Content-Type', 'image/webp')
        ->assertHeader('Cache-Control', 'no-store, private');
    $this->get($full)->assertOk()->assertStreamedContent(Storage::get($originalPath));
    $this->actingAs($stranger)->get($full)->assertNotFound();

    $this->actingAs($owner)->post($edit, [
        'avatar' => UploadedFile::fake()->image('legacy.png'),
    ])->assertSessionHasNoErrors();
    expect($owner->fresh()->avatar_original_path)->toBeNull();
    Storage::assertMissing([$cropPath, $originalPath]);
    $this->get($full)->assertOk()->assertStreamedContent(Storage::get($owner->fresh()->avatar_path));
});

it('reframes a saved avatar without reuploading the full picture', function () {
    Storage::fake();
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/existing.png']);
    Storage::put($owner->avatar_path, 'original photo');
    $edit = route('profile-settings.avatar');
    $version = $owner->avatarVersion();
    $original = $owner->avatar_path;
    $crop = ['x' => 80, 'y' => 20, 'zoom' => 1.5];
    $newAvatar = fn () => UploadedFile::fake()->image('crop.png', 100, 100);

    $this->actingAs($owner)->post($edit, [
        'avatar' => $newAvatar(), 'avatar_version' => $version, 'avatar_crop' => [...$crop, 'zoom' => 6],
    ])->assertInvalid('avatar_crop.zoom');

    $this->post($edit, [
        'avatar' => $newAvatar(), 'avatar_version' => $version, 'avatar_crop' => $crop,
    ])->assertSessionHasNoErrors();
    $owner->refresh();
    expect($owner->avatar_path)->not->toBe($original)
        ->and($owner->avatar_original_path)->toBe($original);
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page
        ->where('profile.avatarCrop.zoom', 1.5)->where('profile.avatarCrop.x', 80));
    $this->get(route('media.avatar', [$owner->username, 'full' => 1]))->assertStreamedContent('original photo');

    $this->post($edit, [
        'avatar' => $newAvatar(), 'avatar_version' => $version, 'avatar_crop' => $crop,
    ])->assertInvalid('avatar');
    expect($owner->fresh()->avatar_path)->toBe($owner->avatar_path);
    expect(Storage::allFiles('profiles/avatars'))->toHaveCount(2);
});

it('allows either friend to unfriend and clears both featured entries', function () {
    [$requester, $friend, $stranger] = User::factory()->count(3)->create();
    $friendship = Friendship::factory()->create([
        'requester_id' => $requester->id, 'addressee_id' => $friend->id, 'status' => 'accepted',
    ]);
    $profile = route('profiles.show', $requester->username);
    $remove = route('friendships.destroy', $friendship);
    DB::table('featured_friends')->insert([
        ['user_id' => $requester->id, 'friend_id' => $friend->id],
        ['user_id' => $friend->id, 'friend_id' => $requester->id],
    ]);
    $this->actingAs($stranger)->delete($remove)->assertForbidden();
    $this->actingAs($friend)->get($profile)->assertInertia(fn (Assert $page) => $page
        ->where('friendshipId', $friendship->id));
    $this->from($profile)->delete($remove)->assertRedirect($profile);
    expect($friend->isFriendWith($requester))->toBeFalse()
        ->and(DB::table('featured_friends')->count())->toBe(0);
    $this->get($profile)->assertInertia(fn (Assert $page) => $page
        ->where('friendshipId', null)->where('isFriend', false));

    $friend->update(['profile_is_private' => true]);
    $privateFriendship = Friendship::factory()->create([
        'requester_id' => $requester->id, 'addressee_id' => $friend->id, 'status' => 'accepted',
    ]);
    $this->actingAs($requester)->delete(route('friendships.destroy', $privateFriendship))
        ->assertRedirect(route('friends.index'));
});

it('sends private photos and audio in conversations and denies attachment access outside the friendship', function () {
    Storage::fake();
    [$sender, $recipient, $other] = User::factory()->count(3)->create();
    Friendship::factory()->create(['requester_id' => $sender->id, 'addressee_id' => $recipient->id, 'status' => 'accepted']);
    $url = route('messages.store', $recipient);
    $this->actingAs($sender)->post($url, [])->assertSessionHasErrors('body');
    $this->post($url, ['audio' => UploadedFile::fake()->create('invalid.txt', 1, 'text/plain')])->assertSessionHasErrors('audio');
    $this->post($url, ['image' => UploadedFile::fake()->image('photo.png')])->assertRedirect(route('messages.show', $recipient))->assertSessionHasNoErrors();
    $this->post($url, ['body' => 'Listen to this', 'audio' => UploadedFile::fake()->create('voice.mp3', 1, 'audio/mpeg')])->assertRedirect(route('messages.show', $recipient))->assertSessionHasNoErrors();

    [$photo, $audio] = DirectMessage::query()->where('sender_id', $sender->id)->orderBy('id')->get();
    expect($photo->body)->toBe('');
    Storage::assertExists([$photo->attachment_path, $audio->attachment_path]);
    $this->get(route('messages.show', $recipient))->assertInertia(fn (Assert $page) => $page
        ->where('messages.0.attachment.type', 'image')
        ->where('messages.1.attachment.type', 'audio')
        ->where('messages.1.body', 'Listen to this'));

    $photoUrl = route('media.message-attachment', $photo);
    $audioUrl = route('media.message-attachment', $audio);
    $this->actingAs($recipient)->get($photoUrl)->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->get($audioUrl)->assertOk();
    $this->actingAs($other)->get($photoUrl)->assertNotFound();
    UserBlock::factory()->create(['blocker_id' => $recipient->id, 'blocked_id' => $sender->id]);
    $this->actingAs($sender)->get($audioUrl)->assertNotFound();
    $this->post($url, ['image' => UploadedFile::fake()->image('blocked.png')])->assertForbidden();
    $photo->delete();
    Storage::assertMissing($photo->attachment_path);
});

it('lets bulletin owners revise visibility and remove their bulletins', function () {
    $owner = User::factory()->create();
    $visitor = User::factory()->create();
    $profile = route('profiles.show', $owner->username);
    $this->actingAs($owner)->from($profile)->post(route('bulletins.store'), [
        'title' => 'My plans', 'body' => 'An update for everyone.', 'visibility' => 'public',
    ])->assertSessionHasNoErrors();
    $bulletin = Bulletin::query()->sole();
    $change = ['title' => 'Revised plans', 'body' => 'An update for myself.', 'visibility' => 'private'];

    $this->actingAs($visitor)->patch(route('bulletins.update', $bulletin), $change)->assertForbidden();
    $this->delete(route('bulletins.destroy', $bulletin))->assertForbidden();
    $this->actingAs($owner)->patch(route('bulletins.update', $bulletin), [...$change, 'visibility' => 'invalid'])->assertSessionHasErrors('visibility');
    $this->from($profile)->patch(route('bulletins.update', $bulletin), $change)->assertSessionHasNoErrors()->assertRedirect($profile);
    $this->get($profile)->assertInertia(fn (Assert $page) => $page
        ->where('profile.bulletins.0.title', 'Revised plans')->where('profile.bulletins.0.visibility', 'private'));
    $this->actingAs($visitor)->get($profile)->assertInertia(fn (Assert $page) => $page->has('profile.bulletins', 0));

    $this->actingAs($owner)->delete(route('bulletins.destroy', $bulletin))->assertRedirect();
    $this->assertModelMissing($bulletin);
});

it('protects bulletin photos and lets the owner replace or remove them', function () {
    Storage::fake();
    [$owner, $viewer] = User::factory()->count(2)->create();
    $profile = route('profiles.show', $owner->username);

    $this->actingAs($owner)->from($profile)->post(route('bulletins.store'), [
        'title' => 'Photo bulletin', 'visibility' => 'private',
        'image' => UploadedFile::fake()->image('photo.png'),
    ])->assertSessionHasNoErrors();

    $bulletin = Bulletin::query()->sole();
    $first = $bulletin->image_path;
    $imageUrl = $bulletin->imageUrl();
    $this->get($imageUrl)->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->actingAs($viewer)->get($imageUrl)->assertNotFound();
    $update = route('bulletins.update', $bulletin);
    $this->post($update, ['_method' => 'patch', 'image' => UploadedFile::fake()->image('fake.png')])->assertForbidden();

    $this->actingAs($owner)->post($update, [
        '_method' => 'patch', 'title' => 'Replaced photo', 'visibility' => 'public',
        'image' => UploadedFile::fake()->image('replacement.jpg'),
    ])->assertSessionHasNoErrors();
    $second = $bulletin->refresh()->image_path;
    Storage::assertMissing($first);
    Storage::assertExists($second);

    $this->actingAs($viewer)->get($imageUrl)->assertOk();
    $this->actingAs($owner)->patch($update, [
        'title' => 'Text only', 'body' => 'Photo removed.', 'visibility' => 'public', 'remove_image' => true,
    ])->assertSessionHasNoErrors();
    Storage::assertMissing($second);
    $this->get($imageUrl)->assertNotFound();
});

it('shares visits by default for a new account', function () {
    [$owner, $viewer] = User::factory()->count(2)->create();

    $this->actingAs($viewer)->get(route('profiles.show', $owner->username))->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('auth.sharesProfileVisits', true));

    expect($viewer->refresh()->share_profile_visits_from)->not->toBeNull();
    $this->assertDatabaseHas('profile_visits', ['profile_user_id' => $owner->id, 'visitor_user_id' => $viewer->id]);
    expect($owner->notifications()->sole()->data['activity'])->toBe('profile_visit');
});

it('counts new profile visits and clears only those notifications when visitors are opened', function () {
    $this->patchJson(route('notifications.profile-visits.read'))->assertUnauthorized();
    [$owner, $viewer, $anotherVisitor] = User::factory()->count(3)->create();
    $owner->refresh();
    $profile = route('profiles.show', $owner->username);

    $this->actingAs($viewer)->get($profile)->assertOk();
    $this->actingAs($anotherVisitor)->get($profile)->assertOk();
    $owner->notify(new SocialActivityNotification('friend_request', $viewer, 'A separate notification'));

    $this->actingAs($owner)->getJson(route('notifications.counts'))
        ->assertJsonPath('profileVisits', 2)
        ->assertJsonPath('notifications', 3);

    $this->from($profile)->patch(route('notifications.profile-visits.read'))->assertRedirect($profile);
    $this->getJson(route('notifications.counts'))
        ->assertJsonPath('profileVisits', 0)
        ->assertJsonPath('notifications', 1);
    expect($owner->unreadNotifications()->sole()->data['activity'])->toBe('friend_request');
    $this->assertDatabaseCount('profile_visits', 2);

    $this->travel(6)->minutes();
    $this->actingAs($viewer)->get($profile)->assertOk();
    $this->actingAs($owner)->getJson(route('notifications.counts'))->assertJsonPath('profileVisits', 1);
    $owner->update(['show_profile_visits' => false]);
    $this->actingAs($owner->fresh())->getJson(route('notifications.counts'))->assertJsonPath('profileVisits', 0);
    $this->actingAs($anotherVisitor)->patch(route('notifications.profile-visits.read'))->assertRedirect();
    expect($owner->unreadNotifications()->where('data->activity', 'profile_visit')->count())->toBe(1);
});

it('respects disabled visit sharing and skips background previews', function () {
    $owner = User::factory()->create(['show_profile_visits' => true]);
    $viewer = User::factory()->create(['share_profile_visits_from' => null]);
    $profile = route('profiles.show', $owner->username);
    $setting = route('profile-settings.visit-sharing');
    $getVisitors = fn () => $this->actingAs($owner)->get($profile);

    expect($viewer->refresh()->share_profile_visits_from)->toBeNull();
    $this->actingAs($viewer)->get($profile)->assertOk();
    $this->assertDatabaseMissing('profile_visits', ['visitor_user_id' => $viewer->id]);
    expect($owner->notifications()->count())->toBe(0);
    ProfileVisit::factory()->create([
        'profile_user_id' => $owner->id, 'visitor_user_id' => $viewer->id, 'visited_at' => now()->subDay(),
    ]);

    $this->from(route('profile-settings.edit'))->patch($setting, ['share_profile_visits' => true])->assertSessionHasNoErrors();
    $getVisitors()->assertInertia(fn (Assert $page) => $page->has('visitors', 0));

    $this->actingAs($viewer->fresh())->withHeaders(['Purpose' => 'prefetch'])->get($profile)->assertOk();
    $getVisitors()->assertInertia(fn (Assert $page) => $page->has('visitors', 0));
    expect($owner->notifications()->count())->toBe(0);
    $this->flushHeaders();
    $this->actingAs($viewer->fresh())->get($profile)->assertOk();
    $getVisitors()->assertInertia(fn (Assert $page) => $page->where('visitors.0.username', $viewer->username));
    $this->get(route('notifications.index'))->assertInertia(fn (Assert $page) => $page
        ->where('unreadCount', 1)
        ->where('notifications.0.data.activity', 'profile_visit')
        ->where('notifications.0.data.actor_id', $viewer->id)
        ->where('notifications.0.data.message', $viewer->name.' visited your profile.')
        ->where('notifications.0.data.url', route('profiles.show', $viewer->username)));
    $this->getJson(route('notifications.counts'))->assertOk()->assertJsonPath('notifications', 1)->assertJsonPath('profileVisits', 1);
    expect($viewer->notifications()->count())->toBe(0);

    $this->actingAs($viewer->fresh())->patch($setting, ['share_profile_visits' => false])->assertSessionHasNoErrors();
    $this->travel(6)->minutes();
    $this->actingAs($viewer->fresh())->get($profile)->assertOk();
    $getVisitors()->assertInertia(fn (Assert $page) => $page->has('visitors', 0));
    expect($owner->notifications()->count())->toBe(1);
    $this->getJson(route('notifications.counts'))->assertJsonPath('profileVisits', 0);
});

it('groups quick repeat profile visits and respects the profile owner’s privacy', function () {
    $owner = User::factory()->create(['allow_profile_visits' => false]);
    $viewer = User::factory()->create(['share_profile_visits_from' => now()->subMinute()]);
    $profile = route('profiles.show', $owner->username);

    $this->actingAs($viewer)->get($profile)->assertOk();
    expect($owner->notifications()->count())->toBe(0);
    $owner->update(['allow_profile_visits' => true, 'profile_is_private' => true]);
    $this->get($profile)->assertNotFound();
    expect($owner->notifications()->count())->toBe(0);

    $owner->update(['profile_is_private' => false]);
    $this->head($profile)->assertOk();
    expect($owner->notifications()->count())->toBe(0);
    $this->get($profile)->assertOk();
    $this->travel(2)->minutes();
    $this->get($profile)->assertOk();
    expect($owner->notifications()->count())->toBe(1);

    $this->travel(6)->minutes();
    $this->get($profile)->assertOk();
    expect($owner->notifications()->count())->toBe(2);
    expect(ProfileVisit::query()->where('profile_user_id', $owner->id)->count())->toBe(1);
});
