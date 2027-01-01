<?php

use App\Actions\Fortify\CreateNewUser;
use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\Team;
use App\Models\User;
use App\Services\RegistrationInvitations;
use Illuminate\Auth\Events\Verified;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

beforeEach(function () {
    config(['fortify.registration_enabled' => false, 'fortify.registration_invitations_enabled' => true, 'mail.default' => 'array']);
    Http::preventStrayRequests();
});

function invitedRegistrationDetails(string $email, string $code): array
{
    $password = bin2hex(random_bytes(16));

    return [
        'name' => 'Test Member',
        'email' => $email,
        'invitation_code' => $code,
        'password' => $password,
        'password_confirmation' => $password,
        'country_code' => 'PH',
        'date_of_birth' => '2000-01-01',
        'age_attestation' => '1',
    ];
}

function registrationMailCode(string $email, string $format): string
{
    $message = Mail::mailer()->getSymfonyTransport()->messages()->last()->getOriginalMessage();
    expect($message->getTo()[0]->getAddress())->toBe($email);
    $body = $message->getTextBody();
    expect(preg_match($format, $body, $matches))->toBe(1);
    expect(str_contains($body, '?signature=') || str_contains($body, 'signature='))->toBeFalse();

    return $matches[0];
}

function issueRegistrationInvitation(string $email): string
{
    test()->artisan('akonni:registration-invitation', ['action' => 'issue', '--email' => $email])
        ->expectsOutput('Invitation sent.')->assertSuccessful();

    return registrationMailCode($email, '/\b[a-f0-9]{48}\b/');
}

it('blocks invitation issuance and redemption in closed mode, even for an outstanding invitation', function () {
    $email = 'invitee@example.invalid';
    $code = issueRegistrationInvitation($email);
    config(['fortify.registration_invitations_enabled' => false]);

    $this->get(route('register', ['invite' => 1]))->assertInertia(fn ($page) => $page
        ->component('auth/registration-closed')->where('canRegister', false));
    $this->artisan('akonni:registration-invitation', ['action' => 'issue', '--email' => 'other@example.invalid'])->assertFailed();
    $this->postJson(route('register.store'), invitedRegistrationDetails($email, $code))->assertForbidden();
    expect(fn () => app(CreateNewUser::class)->create(invitedRegistrationDetails($email, $code)))->toThrow(ValidationException::class);
    $this->assertDatabaseCount('users', 0);
    $this->assertDatabaseCount('registration_invitations', 1);
});

it('allows public registration without an invitation even if the invitation switch is on', function (bool $invitationsEnabled) {
    config(['fortify.registration_enabled' => true, 'fortify.registration_invitations_enabled' => $invitationsEnabled]);
    $email = 'member@example.invalid';
    $details = invitedRegistrationDetails($email, '');
    unset($details['invitation_code']);

    $this->get(route('register', ['invite' => 1]))->assertInertia(fn ($page) => $page
        ->component('auth/register')->where('canRegister', true)->where('invitationOnly', false));
    $this->artisan('akonni:registration-invitation', ['action' => 'issue', '--email' => $email])->assertFailed();
    $this->post(route('register.store'), $details)->assertRedirect();
    $this->assertAuthenticated();
    expect(User::query()->sole()->invitation_verification_required)->toBeFalse();
    $this->assertDatabaseCount('teams', 1);
})->with([false, true]);

it('keeps verification mandatory for an already invited account across registration mode changes', function () {
    $email = 'invitee@example.invalid';
    $this->post(route('register.store'), invitedRegistrationDetails($email, issueRegistrationInvitation($email)))->assertRedirect();
    foreach ([false, true] as $public) {
        config(['fortify.registration_enabled' => $public, 'fortify.registration_invitations_enabled' => false]);
        $this->getJson(route('friends.index'))->assertForbidden();
        $this->get(route('registration-verification.show'))->assertOk();
    }
    $this->post(route('registration-verification.verify'), ['verification_code' => registrationMailCode($email, '/\b[0-9]{10}\.[a-f0-9]{64}\b/')])
        ->assertRedirect();
    $this->get(route('friends.index'))->assertOk();
});

it('keeps public registration closed and uses the existing form for invited members', function () {
    $this->get(route('register'))->assertInertia(fn ($page) => $page->component('auth/registration-closed'));
    $this->get(route('register', ['invite' => 1]))->assertInertia(fn ($page) => $page
        ->component('auth/register')->where('invitationOnly', true)->where('canRegister', false)->missing('invitation_code'));
    $details = invitedRegistrationDetails('guest@example.invalid', '');
    unset($details['invitation_code']);
    $this->postJson(route('register.store'), $details)->assertForbidden();
    $this->assertDatabaseCount('users', 0);
});

it('sends an email-bound invitation, creates a personal team and requires verification before social access', function () {
    $email = 'invitee@example.invalid';
    $code = issueRegistrationInvitation($email);
    $this->assertDatabaseHas('registration_invitations', ['token_hash' => hash('sha256', $code)]);
    $this->assertDatabaseMissing('registration_invitations', ['token_hash' => $code]);
    $details = invitedRegistrationDetails($email, $code);
    $this->post(route('register.store'), $details)->assertRedirect(route('registration-verification.show'));
    $user = User::query()->sole();
    expect(Hash::check($details['password'], $user->password))->toBeTrue();
    expect($user->personalTeam()->is_personal)->toBeTrue();
    expect($user->needsInvitationVerification())->toBeTrue();
    $this->assertDatabaseCount('registration_invitations', 0);
    $this->assertAuthenticatedAs($user);
    $proof = registrationMailCode($email, '/\b[0-9]{10}\.[a-f0-9]{64}\b/');
    $this->get(route('registration-verification.show'))->assertInertia(fn ($page) => $page
        ->component('auth/registration-verification')->where('status', 'sent')->missing('verification_code')
        ->missing('auth.user.invitation_verification_required'));
    $this->get(route('dashboard', $user->currentTeam->slug))->assertRedirect(route('registration-verification.show'));
    $this->getJson(route('profiles.show', $user->username))->assertForbidden();
    $album = PhotoAlbum::factory()->for($user)->create();
    $photo = ProfilePhoto::factory()->for($user)->for($album, 'album')->create();
    $this->getJson(route('media.photos.show', $photo))->assertForbidden();
    $this->getJson(route('notifications.counts'))->assertForbidden();
    $this->get(route('friends.index'), ['X-Akonni-History-User' => (string) $user->id])->assertForbidden();
    $this->postJson(route('verification.send'))->assertForbidden();
    $this->postJson(route('posts.store'), ['body' => 'Blocked', 'visibility' => 'private'])->assertForbidden();
    $this->assertDatabaseCount('social_posts', 0);
    Event::fake([Verified::class]);
    $this->post(route('registration-verification.verify'), ['verification_code' => $proof])
        ->assertRedirect(route('dashboard', $user->currentTeam->slug));
    Event::assertDispatched(Verified::class);
    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
    $this->get(route('dashboard', $user->currentTeam->slug))->assertOk();
    $this->patch(route('profile.update'), ['name' => $user->name, 'email' => 'changed@example.invalid'])->assertRedirect();
    $this->getJson(route('friends.index'))->assertForbidden();
    $this->post(route('logout'))->assertRedirect();
    $this->postJson(route('register.store'), $details)->assertForbidden();
    $this->assertDatabaseCount('users', 1);
    $this->assertDatabaseCount('teams', 1);
});

it('rejects invalid, mismatched, expired, revoked and replaced codes', function (string $case) {
    $email = 'invitee@example.invalid';
    $code = issueRegistrationInvitation($email);
    if ($case === 'revoked') {
        $this->artisan('akonni:registration-invitation', ['action' => 'revoke', '--email' => $email])->assertSuccessful();
    } elseif ($case === 'expired') {
        $this->travel(24)->hours();
    } elseif ($case === 'replaced') {
        issueRegistrationInvitation($email);
    } elseif ($case === 'wrong email') {
        $email = 'other@example.invalid';
    } else {
        $code = bin2hex(random_bytes(24));
    }

    $this->postJson(route('register.store'), invitedRegistrationDetails($email, $code))->assertForbidden();
    $this->assertGuest();
    $this->assertDatabaseCount('users', 0);
    $this->assertDatabaseCount('teams', 0);
})->with(['invalid', 'wrong email', 'expired', 'revoked', 'replaced']);

it('keeps a valid invitation after validation or Turnstile failure without flashing credentials', function () {
    $email = 'invitee@example.invalid';
    $code = issueRegistrationInvitation($email);
    $details = invitedRegistrationDetails($email, $code);
    $this->from(route('register', ['invite' => 1]))->post(route('register.store'), ['age_attestation' => '0'] + $details)
        ->assertSessionHasErrors('age_attestation')->assertSessionMissing('_old_input.invitation_code')
        ->assertSessionMissing('_old_input.password')->assertSessionMissing('_old_input.date_of_birth');

    config(['services.turnstile.site_key' => 'test-site', 'services.turnstile.secret' => 'test-secret']);
    Http::fake(['challenges.cloudflare.com/*' => Http::response(['success' => false])]);
    $this->post(route('register.store'), ['cf-turnstile-response' => 'test-response'] + $details)
        ->assertSessionHasErrors('captcha')->assertSessionMissing('_old_input.invitation_code')
        ->assertSessionMissing('_old_input.cf-turnstile-response');
    Http::assertSentCount(1);
    $this->assertDatabaseCount('registration_invitations', 1);
    $this->assertDatabaseCount('users', 0);
});

it('rate limits invalid codes without consuming the invitation', function () {
    $email = 'invitee@example.invalid';
    $code = issueRegistrationInvitation($email);
    for ($i = 0; $i < 5; $i++) {
        $this->postJson(route('register.store'), invitedRegistrationDetails($email, bin2hex(random_bytes(24))))->assertForbidden();
    }
    $this->postJson(route('register.store'), invitedRegistrationDetails($email, $code))->assertTooManyRequests();
    expect(RegistrationInvitations::valid($email, $code))->toBeTrue();
    $this->assertDatabaseCount('users', 0);
});

it('keeps an account pending after failed verification delivery and lets the invited member sign back in to retry', function () {
    $email = 'invitee@example.invalid';
    $details = invitedRegistrationDetails($email, issueRegistrationInvitation($email));
    config(['mail.default' => 'log']);
    $this->post(route('register.store'), $details)->assertRedirect(route('registration-verification.show'))->assertSessionHas('status', 'failed');
    $this->post(route('logout'))->assertRedirect();
    $this->post(route('login.store'), ['email' => $email, 'password' => $details['password']])->assertRedirect();
    $this->get(route('friends.index'))->assertRedirect(route('registration-verification.show'));
    config(['mail.default' => 'array']);
    $this->post(route('registration-verification.resend'))->assertSessionHas('status', 'sent');
    $this->post(route('registration-verification.verify'), ['verification_code' => registrationMailCode($email, '/\b[0-9]{10}\.[a-f0-9]{64}\b/')])
        ->assertRedirect();
    expect(User::query()->sole()->hasVerifiedEmail())->toBeTrue();
});

it('rolls back consumption when personal-team creation fails', function () {
    $email = 'invitee@example.invalid';
    $code = issueRegistrationInvitation($email);
    Team::creating(fn () => throw new RuntimeException('Simulated team failure'));
    $this->postJson(route('register.store'), invitedRegistrationDetails($email, $code))->assertServerError();
    $this->assertDatabaseCount('users', 0);
    $this->assertDatabaseCount('teams', 0);
    expect(RegistrationInvitations::valid($email, $code))->toBeTrue();
});

it('rejects a stale second claim even after a successful preliminary check', function () {
    $email = 'invitee@example.invalid';
    $code = issueRegistrationInvitation($email);
    expect(RegistrationInvitations::valid($email, $code))->toBeTrue();
    expect(RegistrationInvitations::consume($email, $code))->toBeTrue();
    expect(RegistrationInvitations::consume($email, $code))->toBeFalse();
    expect(fn () => app(CreateNewUser::class)->create(invitedRegistrationDetails($email, $code)))->toThrow(ValidationException::class);
    $this->assertDatabaseCount('users', 0);
});

it('rejects another account’s proof, a tampered proof and an expired proof before accepting a resend', function () {
    $email = 'invitee@example.invalid';
    $this->post(route('register.store'), invitedRegistrationDetails($email, issueRegistrationInvitation($email)))->assertRedirect();
    $user = User::query()->sole();
    $proof = registrationMailCode($email, '/\b[0-9]{10}\.[a-f0-9]{64}\b/');
    $other = User::factory()->unverified()->create();
    $other->forceFill(['invitation_verification_required' => true])->save();
    $this->actingAs($other)->post(route('registration-verification.verify'), ['verification_code' => $proof])
        ->assertSessionHasErrors('verification_code')->assertSessionMissing('_old_input.verification_code');
    $this->actingAs($user)->post(route('registration-verification.verify'), ['verification_code' => substr($proof, 0, 11).str_repeat('0', 64)])
        ->assertSessionHasErrors('verification_code');
    $this->travel(61)->minutes();
    $this->post(route('registration-verification.verify'), ['verification_code' => $proof])->assertSessionHasErrors('verification_code');
    expect($user->fresh()->hasVerifiedEmail())->toBeFalse();
    $this->post(route('registration-verification.resend'))->assertSessionHas('status', 'sent');
    $this->post(route('registration-verification.verify'), ['verification_code' => registrationMailCode($email, '/\b[0-9]{10}\.[a-f0-9]{64}\b/')])
        ->assertRedirect();
    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
});

it('keeps existing unverified members eligible and prevents clients setting the verification flag', function () {
    $user = User::factory()->unverified()->create();
    $this->actingAs($user)->get(route('dashboard', $user->currentTeam->slug))->assertOk();
    $this->post(route('registration-verification.resend'))->assertForbidden();
    expect($user->isFillable('invitation_verification_required'))->toBeFalse();
    $this->artisan('akonni:registration-invitation', ['action' => 'issue', '--email' => $user->email])->assertFailed();
    $this->assertDatabaseCount('registration_invitations', 0);
});

it('fails closed on logging mailers or delivery failure and never leaves a usable invitation', function () {
    $email = 'invitee@example.invalid';
    config(['mail.default' => 'log']);
    $this->artisan('akonni:registration-invitation', ['action' => 'issue', '--email' => $email])->assertFailed();
    config(['mail.default' => 'array']);
    Event::listen(MessageSending::class, fn () => throw new RuntimeException('Simulated delivery failure'));
    $this->artisan('akonni:registration-invitation', ['action' => 'issue', '--email' => $email])
        ->expectsOutput('Invitation could not be processed.')->assertFailed();
    $this->assertDatabaseCount('registration_invitations', 0);
});
