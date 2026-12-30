<?php

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;
use Illuminate\Testing\TestResponse;
use Laravel\Fortify\Features;
use Tests\TestCase;

function rememberedLogin(TestCase $test, User $user): TestResponse
{
    return $test->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
        'remember' => 'on',
    ]);
}

function forgetLoginSession(TestCase $test): void
{
    // Feature requests share a session and a cached guard within the same test.
    $test->flushSession();
    Auth::forgetGuards();
}

function revisitWithRememberCookie(TestCase $test, string $cookie): TestResponse
{
    forgetLoginSession($test);

    // Replay the encrypted response value without encrypting it a second time.
    return $test->withUnencryptedCookie(Auth::guard('web')->getRecallerName(), $cookie)
        ->get(route('dashboard'));
}

test('checking remember me creates a persistent cookie and stores a new token', function () {
    $user = User::factory()->create(['remember_token' => null]);
    $name = Auth::guard('web')->getRecallerName();

    $response = rememberedLogin($this, $user);

    $response->assertRedirect(route('dashboard'))->assertCookieNotExpired($name);
    $this->assertAuthenticatedAs($user);
    expect($user->refresh()->getRememberToken())->not->toBeEmpty();
    expect($response->getCookie($name, false)->getExpiresTime())->toBeGreaterThan(0);
    expect($response->getCookie($name, false)->isHttpOnly())->toBeTrue();
});

test('a valid remember cookie restores authentication after session loss', function () {
    $user = User::factory()->create();
    $guard = Auth::guard('web');
    $login = rememberedLogin($this, $user)->assertCookie($guard->getRecallerName());
    $cookie = $login->getCookie($guard->getRecallerName(), false);

    $response = revisitWithRememberCookie($this, $cookie->getValue());

    $response->assertOk()->assertSessionHas($guard->getName(), $user->getKey());
    $this->assertAuthenticatedAs($user);
    expect(Auth::guard('web')->viaRemember())->toBeTrue();
});

test('two factor authentication issues the remember cookie only after a successful challenge', function () {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());
    $user = User::factory()->withTwoFactor()->create();
    $name = Auth::guard('web')->getRecallerName();

    rememberedLogin($this, $user)
        ->assertRedirect(route('two-factor.login'))
        ->assertCookieMissing($name);
    $this->assertGuest();

    $response = $this->post(route('two-factor.login.store'), [
        'recovery_code' => $user->recoveryCodes()[0],
    ]);

    $response->assertRedirect(route('dashboard'))->assertCookieNotExpired($name);
    $this->assertAuthenticatedAs($user);
    revisitWithRememberCookie($this, $response->getCookie($name, false)->getValue())->assertOk();
    $this->assertAuthenticatedAs($user);
    expect(Auth::guard('web')->viaRemember())->toBeTrue();
});

test('a tampered remember cookie cannot restore authentication', function () {
    $user = User::factory()->create();
    $name = Auth::guard('web')->getRecallerName();
    $login = rememberedLogin($this, $user)->assertCookie($name);
    $cookie = $login->getCookie($name, false)->getValue();

    $response = revisitWithRememberCookie($this, 'invalid'.$cookie);

    $response->assertRedirect(route('login'));
    $this->assertGuest();
});

test('logout rotates the remember token and rejects the previous cookie', function () {
    $user = User::factory()->create();
    $name = Auth::guard('web')->getRecallerName();
    $login = rememberedLogin($this, $user)->assertCookie($name);
    $cookie = $login->getCookie($name, false)->getValue();
    $previousToken = $user->refresh()->getRememberToken();

    $this->withUnencryptedCookie($name, $cookie)
        ->post(route('logout'))
        ->assertRedirect(route('home'))
        ->assertCookieExpired($name);

    $this->assertGuest();
    expect($user->refresh()->getRememberToken())->not->toBe($previousToken);
    revisitWithRememberCookie($this, $cookie)->assertRedirect(route('login'));
    $this->assertGuest();
});

test('a password reset rotates the remember token and rejects the previous cookie', function () {
    $this->skipUnlessFortifyHas(Features::resetPasswords());
    $user = User::factory()->create();
    $name = Auth::guard('web')->getRecallerName();
    $login = rememberedLogin($this, $user)->assertCookie($name);
    $cookie = $login->getCookie($name, false)->getValue();
    $previousToken = $user->refresh()->getRememberToken();
    forgetLoginSession($this);

    $this->post(route('password.update'), [
        'email' => $user->email,
        'token' => Password::createToken($user),
        'password' => 'new-test-password',
        'password_confirmation' => 'new-test-password',
    ])->assertSessionHasNoErrors()->assertRedirect(route('login'));

    expect($user->refresh()->getRememberToken())->not->toBe($previousToken);
    revisitWithRememberCookie($this, $cookie)->assertRedirect(route('login'));
    $this->assertGuest();
});

test('leaving remember me unchecked signs in only for the current session', function () {
    $user = User::factory()->create(['remember_token' => null]);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('dashboard'))->assertCookieMissing(Auth::guard('web')->getRecallerName());
    $this->assertAuthenticatedAs($user);
    $this->assertDatabaseHas('users', ['id' => $user->id, 'remember_token' => null]);

    forgetLoginSession($this);
    $this->get(route('dashboard'))->assertRedirect(route('login'));
    $this->assertGuest();
});
