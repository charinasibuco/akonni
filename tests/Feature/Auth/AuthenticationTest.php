<?php

use App\Enums\TeamRole;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertOk();
});

test('login screen preserves the invitation code without exposing team details', function () {
    $owner = User::factory()->create();
    $team = Team::factory()->create(['name' => 'Laravel Team']);
    $team->members()->attach($owner, ['role' => TeamRole::Owner->value]);

    $invitation = TeamInvitation::factory()->create([
        'team_id' => $team->id,
        'email' => 'invited@example.com',
        'invited_by' => $owner->id,
    ]);

    $response = $this->get(route('login', ['invitation' => $invitation->code]));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('auth/login')
        ->where('teamInvitation.code', $invitation->code)
        ->missing('teamInvitation.teamName'),
    );
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    config()->set('services.turnstile.site_key', 'test-site-key');
    config()->set('services.turnstile.secret', 'test-secret-key');

    Http::preventStrayRequests();
    Http::fake([
        TURNSTILE_URL => Http::response([
            'success' => true,
            'action' => 'login',
            'hostname' => parse_url(config('app.url'), PHP_URL_HOST),
        ]),
    ]);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
        'cf-turnstile-response' => 'valid-turnstile-token',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard'));
    Http::assertSent(fn (Request $request): bool => $request->url() === TURNSTILE_URL
        && $request['secret'] === 'test-secret-key'
        && $request['response'] === 'valid-turnstile-token');
});

test('login rejects an invalid Turnstile token', function () {
    $user = User::factory()->create();

    config()->set('services.turnstile.site_key', 'test-site-key');
    config()->set('services.turnstile.secret', 'test-secret-key');

    Http::preventStrayRequests();
    Http::fake([
        TURNSTILE_URL => Http::response(['success' => false]),
    ]);

    $response = $this->from(route('login'))->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
        'cf-turnstile-response' => 'invalid-turnstile-token',
    ]);

    $response->assertRedirect(route('login'));
    $response->assertSessionHasErrors([
        'captcha' => 'Please complete the security check and try again.',
    ]);
    $this->assertGuest();
    Http::assertSent(fn (Request $request): bool => $request->url() === TURNSTILE_URL);
});

test('login rejects a token issued for another authentication action', function () {
    config()->set('services.turnstile.site_key', 'test-site-key');
    config()->set('services.turnstile.secret', 'test-secret-key');

    Http::preventStrayRequests();
    Http::fake([
        TURNSTILE_URL => Http::response([
            'success' => true,
            'action' => 'register',
            'hostname' => parse_url(config('app.url'), PHP_URL_HOST),
        ]),
    ]);

    $response = $this->from(route('login'))->post(route('login.store'), [
        'email' => 'user@example.com',
        'password' => 'password',
        'cf-turnstile-response' => 'registration-token',
    ]);

    $response->assertRedirect(route('login'));
    $response->assertSessionHasErrors('captcha');
    $this->assertGuest();
});

test('login rejects a missing Turnstile token without contacting Cloudflare', function () {
    config()->set('services.turnstile.site_key', 'test-site-key');
    config()->set('services.turnstile.secret', 'test-secret-key');

    Http::preventStrayRequests();

    $response = $this->from(route('login'))->post(route('login.store'), [
        'email' => 'user@example.com',
        'password' => 'password',
    ]);

    $response->assertRedirect(route('login'));
    $response->assertSessionHasErrors('captcha');
    Http::assertNothingSent();
});

test('login returns service unavailable when Turnstile cannot be reached', function () {
    config()->set('services.turnstile.site_key', 'test-site-key');
    config()->set('services.turnstile.secret', 'test-secret-key');

    Http::preventStrayRequests();
    Http::fake([
        TURNSTILE_URL => Http::failedConnection(),
    ]);

    $response = $this->post(route('login.store'), [
        'email' => 'user@example.com',
        'password' => 'password',
        'cf-turnstile-response' => 'valid-turnstile-token',
    ]);

    $response->assertServiceUnavailable();
    $this->assertGuest();
    Http::assertSent(fn (Request $request): bool => $request->url() === TURNSTILE_URL);
});

test('users with two factor enabled are redirected to two factor challenge', function () {
    if (! Features::canManageTwoFactorAuthentication()) {
        $this->markTestSkipped('Two-factor authentication is not enabled.');
    }

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $user = User::factory()->withTwoFactor()->create();

    $response = $this->post(route('login'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('two-factor.login'));
    $response->assertSessionHas('login.id', $user->id);
    $this->assertGuest();
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $this->assertGuest();
    $response->assertRedirect(route('home'));
});

test('users are rate limited', function () {
    $user = User::factory()->create();

    RateLimiter::increment(md5('login'.implode('|', [$user->email, '127.0.0.1'])), amount: 5);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $response->assertTooManyRequests();
});

test('login requests are limited before Turnstile verification', function () {
    config()->set('services.turnstile.site_key', 'test-site-key');
    config()->set('services.turnstile.secret', 'test-secret-key');

    RateLimiter::increment(md5('turnstile-loginturnstile-login|127.0.0.1'), amount: 30);
    Http::preventStrayRequests();

    $response = $this->post(route('login.store'), [
        'email' => 'user@example.com',
        'password' => 'password',
        'cf-turnstile-response' => 'valid-turnstile-token',
    ]);

    $response->assertTooManyRequests();
    Http::assertNothingSent();
});
