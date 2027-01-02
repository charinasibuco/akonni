<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\DirectMessage;
use App\Models\Friendship;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

test('authenticated history is encrypted and login and logout rotate the history key', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('dashboard'));
    $page = $this->get(route('profile.edit'))->assertInertia(fn ($page) => $page
        ->where('auth.user.id', $user->id))->inertiaPage();
    expect($page)->toMatchArray(['encryptHistory' => true, 'clearHistory' => true]);
    $next = $this->get(route('notifications.index'))->inertiaPage();
    expect($next)->toMatchArray(['encryptHistory' => true])->not->toHaveKey('clearHistory');

    $this->post(route('logout'))->assertRedirect(route('home'));
    $guest = $this->get(route('home'))->assertInertia(fn ($page) => $page->where('auth.user', null))->inertiaPage();
    expect($guest)->toMatchArray(['clearHistory' => true]);
});

test('the history key rotates after completing two factor authentication', function () {
    $user = User::factory()->withTwoFactor()->create();
    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('two-factor.login'));
    $this->assertGuest();

    $this->post(route('two-factor.login.store'), ['recovery_code' => $user->recoveryCodes()[0]])
        ->assertRedirect(route('dashboard'));

    expect($this->get(route('profile.edit'))->inertiaPage())->toMatchArray(['encryptHistory' => true, 'clearHistory' => true]);
    $this->assertAuthenticatedAs($user);
});

test('account deletion invalidates encrypted history after the session is destroyed', function () {
    $user = User::factory()->create();

    $this->actingAs($user)->delete(route('profile.destroy'), ['password' => 'password'])
        ->assertRedirect(route('home'));

    $this->assertGuest();
    expect($this->get(route('home'))->inertiaPage())->toMatchArray(['clearHistory' => true]);
});

test('history requests reject expired and switched sessions without returning private props', function () {
    [$owner, $other] = User::factory()->count(2)->create();
    $headers = ['X-Akonni-History-User' => (string) $owner->id, 'X-Inertia' => 'true'];

    $this->get(route('profile.edit'), $headers)->assertUnauthorized()->assertJsonMissingPath('props');
    $this->actingAs($other)->get(route('profile.edit'), $headers)
        ->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1')->assertJsonMissingPath('props');
});

test('login history redirects to the verified dashboard and fresh Home uses the current session', function () {
    [$owner, $other] = User::factory()->count(2)->create();
    $headers = [
        'X-Akonni-History-User' => (string) $owner->id,
        'X-Inertia' => 'true',
        'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(Request::create(route('login'))),
        'X-Akonni-Reaction-Version' => '1',
    ];

    $this->actingAs($owner)->get(route('login'), $headers)->assertRedirect(route('dashboard'));
    $this->get(route('dashboard'), $headers)->assertJsonPath('component', 'dashboard')->assertJsonPath('props.auth.user.id', $owner->id);

    $this->actingAs($other)->get(route('dashboard'), $headers)
        ->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1')->assertJsonMissingPath('props');
    $this->get(route('login'))->assertRedirect(route('dashboard'));
    $this->get(route('dashboard'))->assertInertia(fn ($page) => $page
        ->component('dashboard')->where('auth.user.id', $other->id));
});

test('remembered authentication rechecks the member and rotates history after session loss', function () {
    $user = User::factory()->create();
    $name = Auth::guard('web')->getRecallerName();
    $login = $this->post(route('login.store'), [
        'email' => $user->email, 'password' => 'password', 'remember' => 'on',
    ])->assertCookie($name);
    $this->flushSession();
    Auth::forgetGuards();

    $page = $this->withUnencryptedCookie($name, $login->getCookie($name, false)->getValue())
        ->get(route('profile.edit'), ['X-Akonni-History-User' => (string) $user->id])->inertiaPage();

    expect($page)->toMatchArray(['encryptHistory' => true, 'clearHistory' => true]);
    $this->assertAuthenticatedAs($user);
    expect(Auth::guard('web')->viaRemember())->toBeTrue();
});

test('history reruns profile and conversation permissions without recording visits or reading messages', function () {
    $viewer = User::factory()->create(['share_profile_visits_from' => now()]);
    $owner = User::factory()->create(['profile_is_private' => true, 'allow_profile_visits' => true]);
    $friendship = Friendship::factory()->create([
        'requester_id' => $viewer->id, 'addressee_id' => $owner->id, 'status' => 'accepted',
    ]);
    $message = DirectMessage::factory()->create([
        'sender_id' => $owner->id, 'recipient_id' => $viewer->id, 'read_at' => null,
    ]);
    $headers = ['X-Akonni-History-User' => (string) $viewer->id, 'X-Akonni-Reaction-Version' => '1'];
    $profile = route('profiles.show', $owner->username);
    $conversation = route('messages.show', $owner);

    $this->actingAs($viewer)->get($profile, $headers)->assertOk();
    $this->get($conversation, $headers)->assertOk();

    $this->assertDatabaseMissing('profile_visits', ['user_id' => $owner->id, 'visitor_user_id' => $viewer->id]);
    $this->assertDatabaseHas('direct_messages', ['id' => $message->id, 'read_at' => null]);
    $friendship->delete();
    $this->get($profile, $headers)->assertNotFound();
    $this->get($conversation, $headers)->assertForbidden();

    $document = ['Sec-Fetch-Dest' => 'document', 'Accept' => 'text/html'];
    $this->get($conversation, $document)->assertForbidden()
        ->assertSee('Go to Home')->assertSee(route('login'))->assertDontSee($owner->name);
    $this->get($profile, $document)->assertNotFound()->assertSee('Go to Home');
    $this->get($conversation, $document + $headers)->assertForbidden()->assertDontSee('Go to Home');
});
