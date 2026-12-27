<?php

use App\Models\User;
use GuzzleHttp\Client as HttpClient;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\Psr7\Response;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Mail\Transport\ResendTransport;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Laravel\Fortify\Features;
use Resend\Client;
use Resend\Transporters\HttpTransporter;
use Resend\ValueObjects\Transporter\BaseUri;
use Resend\ValueObjects\Transporter\Headers;

beforeEach(function () {
    $this->skipUnlessFortifyHas(Features::resetPasswords());
});

test('reset password link screen can be rendered', function () {
    $response = $this->get(route('password.request'));

    $response->assertOk();
});

test('reset password link can be requested', function () {
    Notification::fake();

    $user = User::factory()->create();

    $this->post(route('password.email'), ['email' => $user->email]);

    Notification::assertSentTo($user, ResetPassword::class);
});

test('the native Resend mailer sends a reset link synchronously to the configured application domain', function () {
    config([
        'app.url' => 'https://akonni.link/',
        'mail.default' => 'resend',
        'mail.from' => ['address' => 'no-reply@mail.akonni.link', 'name' => 'AkonNi'],
        'services.resend.key' => 'test-only',
        'queue.default' => 'database',
    ]);
    $user = User::factory()->create(['email' => 'reset+test@example.com']);
    $mailer = Mail::mailer();
    expect($mailer->getSymfonyTransport())->toBeInstanceOf(ResendTransport::class);

    $http = new MockHandler([
        new Response(200, ['Content-Type' => 'application/json'], '{"id":"test-message"}'),
    ]);
    $transport = new HttpTransporter(
        new HttpClient(['handler' => $http]),
        BaseUri::from('resend.invalid'),
        new Headers([]),
    );
    $mailer->setSymfonyTransport(new ResendTransport(new Client($transport)));

    $this->post('http://alternate.example.com/forgot-password', ['email' => $user->email])
        ->assertSessionHasNoErrors();

    $request = $http->getLastRequest();
    expect($request->getMethod())->toBe('POST')
        ->and($request->getUri()->getPath())->toBe('/emails');
    $message = json_decode((string) $request->getBody(), true, flags: JSON_THROW_ON_ERROR);
    expect($message['from'])->toContain('no-reply@mail.akonni.link')
        ->and($message['to'])->toBe([$user->email])
        ->and($message['subject'])->toBe('Reset your password');
    $link = 'https://akonni.link/reset-password/';
    foreach ([$message['html'], $message['text']] as $body) {
        expect(str_contains($body, $link))->toBeTrue()
            ->and(str_contains($body, 'alternate.example.com'))->toBeFalse()
            ->and(str_contains($body, 'email=reset%2Btest%40example.com'))->toBeTrue();
    }
    $this->assertDatabaseCount('jobs', 0);
});

test('known, unknown and recently requested accounts receive the same reset response', function () {
    Notification::fake();
    $user = User::factory()->create();
    $message = 'If an account exists for this email address, you will receive a password reset link shortly.';

    $emails = [$user->email, 'unknown@example.com', $user->email];
    foreach ($emails as $email) {
        $this->from(route('password.request'))->post(route('password.email'), ['email' => $email])
            ->assertRedirect(route('password.request'))
            ->assertSessionHasNoErrors()
            ->assertSessionHas('status', $message);
    }

    $this->withServerVariables(['REMOTE_ADDR' => '192.0.2.10']);
    foreach ($emails as $email) {
        $this->postJson(route('password.email'), ['email' => $email])
            ->assertOk()->assertExactJson(['message' => $message]);
    }

    Notification::assertSentToOnce($user, ResetPassword::class);
    $this->assertDatabaseCount('password_reset_tokens', 1);
});

test('password reset link requests are limited by email and client address', function () {
    Notification::fake();

    $user = User::factory()->create();

    for ($attempt = 0; $attempt < 3; $attempt++) {
        $this->post(route('password.email'), ['email' => $user->email]);
    }

    $this->post(route('password.email'), ['email' => $user->email])
        ->assertTooManyRequests();
});

test('reset password screen can be rendered', function () {
    Notification::fake();

    $user = User::factory()->create();

    $this->post(route('password.email'), ['email' => $user->email]);

    Notification::assertSentTo($user, ResetPassword::class, function ($notification) {
        $response = $this->get(route('password.reset', $notification->token));

        $response->assertOk();

        return true;
    });
});

test('password can be reset with valid token', function () {
    Notification::fake();

    $user = User::factory()->create();

    $this->post(route('password.email'), ['email' => $user->email]);

    Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
        $response = $this->post(route('password.update'), [
            'token' => $notification->token,
            'email' => $user->email,
            'password' => 'new-test-password',
            'password_confirmation' => 'new-test-password',
        ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('login'));

        expect(Hash::check('new-test-password', $user->fresh()->password))->toBeTrue();
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);

        return true;
    });
});

test('password cannot be reset with invalid token', function () {
    $user = User::factory()->create();
    $originalPassword = $user->password;

    $response = $this->post(route('password.update'), [
        'token' => 'invalid-token',
        'email' => $user->email,
        'password' => 'newpassword123',
        'password_confirmation' => 'newpassword123',
    ]);

    $response->assertSessionHasErrors('email');
    expect($user->fresh()->password === $originalPassword)->toBeTrue();
});

test('expired reset links cannot change the password', function () {
    $user = User::factory()->create();
    $originalPassword = $user->password;
    $token = Password::createToken($user);
    $this->travel(61)->minutes();

    $this->post(route('password.update'), [
        'email' => $user->email,
        'token' => $token,
        'password' => 'new-test-password',
        'password_confirmation' => 'new-test-password',
    ])->assertSessionHasErrors(['email' => __('passwords.token')]);

    expect($user->fresh()->password === $originalPassword)->toBeTrue();
});

test('invalid reset submissions do not distinguish unknown accounts', function () {
    $user = User::factory()->create();

    foreach ([$user->email, 'unknown@example.com'] as $email) {
        $this->postJson(route('password.update'), [
            'email' => $email,
            'token' => 'invalid-token',
            'password' => 'new-test-password',
            'password_confirmation' => 'new-test-password',
        ])->assertUnprocessable()->assertJsonPath('errors.email.0', __('passwords.token'));
    }
});
