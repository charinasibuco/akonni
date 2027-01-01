<?php

namespace Tests\Feature\Auth;

use App\Enums\TeamRole;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    private const TURNSTILE_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    protected function setUp(): void
    {
        parent::setUp();

        // Closed-registration cases explicitly override this setting.
        config(['fortify.registration_enabled' => true]);
    }

    public function test_registration_links_follow_the_flag_on_home_and_login(): void
    {
        foreach ([false, true] as $enabled) {
            config(['fortify.registration_enabled' => $enabled]);

            foreach (['home', 'login'] as $route) {
                $this->get(route($route))->assertOk()
                    ->assertInertia(fn (Assert $page) => $page->where('canRegister', $enabled));
            }
        }
    }

    public function test_closed_registration_shows_the_notice_and_keeps_the_invitation_for_login(): void
    {
        config(['fortify.registration_enabled' => false]);
        $invitation = TeamInvitation::factory()->create();

        $this->get(route('register', ['invitation' => $invitation->code]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('auth/registration-closed')
                ->where('canRegister', false)
                ->where('teamInvitation.code', $invitation->code)
                ->missing('teamInvitation.teamName')
                ->missing('ageGateCountries')
                ->missing('turnstileSiteKey'));
    }

    public function test_closed_registration_rejects_direct_and_invited_posts_before_turnstile(): void
    {
        config([
            'fortify.registration_enabled' => false,
            'services.turnstile.site_key' => 'test-site-key',
            'services.turnstile.secret' => 'test-secret-key',
        ]);
        Http::fake();
        $invitation = TeamInvitation::factory()->create();
        $users = User::count();
        $teams = Team::count();
        $details = [
            'name' => 'Test User',
            'email' => $invitation->email,
            'password' => 'password',
            'password_confirmation' => 'password',
            'country_code' => 'FR',
            'date_of_birth' => '2000-01-01',
            'age_attestation' => '1',
            'cf-turnstile-response' => 'valid-turnstile-token',
        ];

        $this->post(route('register.store'), $details)->assertForbidden()
            ->assertInertia(fn (Assert $page) => $page->component('auth/registration-closed'));
        $this->postJson(route('register.store', ['invitation' => $invitation->code]), $details)
            ->assertForbidden()->assertJsonPath('message', 'Registration is temporarily closed.');
        $this->post(route('invitations.accept', $invitation))->assertRedirect(route('login'));

        $this->assertGuest();
        $this->assertDatabaseCount('users', $users);
        $this->assertDatabaseCount('teams', $teams);
        $this->assertNull($invitation->fresh()->accepted_at);
        Http::assertNothingSent();
    }

    public function test_existing_accounts_can_log_in_verify_email_log_out_and_request_a_reset_while_closed(): void
    {
        config([
            'fortify.registration_enabled' => false,
            'services.turnstile.site_key' => null,
            'services.turnstile.secret' => null,
        ]);
        Notification::fake();
        $user = User::factory()->unverified()->create();

        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])->assertRedirect();
        $this->assertAuthenticatedAs($user);
        $this->postJson(route('verification.send'))->assertAccepted();
        Notification::assertSentTo($user, VerifyEmail::class);
        $this->get(URL::temporarySignedRoute('verification.verify', now()->addMinutes(10), [
            'id' => $user->id,
            'hash' => sha1($user->email),
        ]))->assertRedirect();
        $this->assertTrue($user->fresh()->hasVerifiedEmail());

        $this->post(route('logout'))->assertRedirect();
        $this->assertGuest();
        $this->post(route('password.email'), ['email' => $user->email])->assertRedirect();
        Notification::assertSentTo($user, ResetPassword::class);
    }

    public function test_registration_screen_can_be_rendered()
    {
        $this->travelTo(now()->setDate(2026, 7, 14)->startOfDay());

        $this->get(route('register'))->assertInertia(fn (Assert $page) => $page
            ->component('auth/register')
            ->where('ageGateCountries.PH.name', 'Philippines')
            ->where('ageGateCountries.PH.minimum_age', 16)
            ->where('ageGateCountries.PH.latest_birth_date', '2010-07-14')
            ->where('ageGateCountries.GB.minimum_age', 16)
            ->where('ageGateCountries.OTHER.minimum_age', 16)
            ->where('ageGateCountries.DE.latest_birth_date', '2010-07-14')
            ->where('ageGateCountries.FR.latest_birth_date', '2011-07-14'));
    }

    public function test_registration_screen_preserves_the_invitation_code_without_exposing_team_details()
    {
        $owner = User::factory()->create();
        $team = Team::factory()->create(['name' => 'Laravel Team']);
        $team->members()->attach($owner, ['role' => TeamRole::Owner->value]);

        $invitation = TeamInvitation::factory()->create([
            'team_id' => $team->id,
            'email' => 'invited@example.com',
            'invited_by' => $owner->id,
        ]);

        $response = $this->get(route('register', ['invitation' => $invitation->code]));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('auth/register')
            ->where('teamInvitation.code', $invitation->code)
            ->missing('teamInvitation.teamName'),
        );
    }

    public function test_new_users_can_register()
    {
        $stranger = User::factory()->create(['username' => 'existing-member']);
        config()->set('services.turnstile.site_key', 'test-site-key');
        config()->set('services.turnstile.secret', 'test-secret-key');

        Http::preventStrayRequests();
        Http::fake([
            self::TURNSTILE_URL => Http::response([
                'success' => true,
                'action' => 'register',
                'hostname' => parse_url(config('app.url'), PHP_URL_HOST),
            ]),
        ]);

        $response = $this->post(route('register.store'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'country_code' => 'FR',
            'date_of_birth' => '2000-01-01',
            'age_attestation' => '1',
            'cf-turnstile-response' => 'valid-turnstile-token',
        ]);

        $this->assertAuthenticated();

        $user = User::where('email', 'test@example.com')->first();
        $response->assertRedirect(route('dashboard'));
        $this->assertNotNull($user);
        $this->get(route('friends.index'))->assertInertia(fn (Assert $page) => $page
            ->missing('suggestions')->has('friends', 0)->has('incomingRequests', 0)->has('outgoingRequests', 0))
            ->assertDontSee($stranger->username);
        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->missing('suggestions')->where('friendCount', 0)->has('onlineFriends', 0))
            ->assertDontSee($stranger->username);
        Http::assertSent(fn (Request $request): bool => $request->url() === self::TURNSTILE_URL
            && $request['secret'] === 'test-secret-key'
            && $request['response'] === 'valid-turnstile-token');
    }

    public function test_registration_rejects_users_below_their_country_threshold(): void
    {
        $this->travelTo(now()->setDate(2026, 7, 14)->startOfDay());

        $response = $this->from(route('register'))->post(route('register.store'), [
            'name' => 'Underage User',
            'email' => 'underage@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'country_code' => 'DE',
            'date_of_birth' => '2010-07-15',
            'age_attestation' => '1',
        ]);

        $response->assertRedirect(route('register'));
        $response->assertSessionHasErrors([
            'date_of_birth' => 'You must be at least 16 years old to create an account from this country.',
        ]);
        $response->assertSessionHas('_old_input', fn (array $input): bool => ! array_key_exists('date_of_birth', $input));
        $this->assertGuest();
        $this->assertDatabaseMissing('users', ['email' => 'underage@example.com']);
    }

    public function test_registration_accepts_a_user_on_the_country_age_threshold(): void
    {
        $this->travelTo(now()->setDate(2026, 7, 14)->startOfDay());

        $response = $this->post(route('register.store'), [
            'name' => 'Eligible User',
            'email' => 'eligible@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'country_code' => 'FR',
            'date_of_birth' => '2011-07-14',
            'age_attestation' => '1',
        ]);

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();
        $this->assertDatabaseHas('users', ['email' => 'eligible@example.com']);
    }

    public function test_philippine_registration_requires_the_sixteenth_birthday(): void
    {
        $this->travelTo(now()->setDate(2026, 7, 14)->startOfDay());
        $details = [
            'name' => 'Philippine User',
            'email' => 'philippines@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'country_code' => 'PH',
            'age_attestation' => '1',
        ];

        $this->post(route('register.store'), [...$details, 'date_of_birth' => '2010-07-15'])
            ->assertSessionHasErrors('date_of_birth');
        $this->assertGuest();
        $this->assertDatabaseMissing('users', ['email' => $details['email']]);

        $this->post(route('register.store'), [...$details, 'date_of_birth' => '2010-07-14'])
            ->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();
    }

    public function test_registration_requires_the_age_attestation(): void
    {
        $response = $this->from(route('register'))->post(route('register.store'), [
            'name' => 'Unconfirmed User',
            'email' => 'unconfirmed@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'country_code' => 'FR',
            'date_of_birth' => '2000-01-01',
        ]);

        $response->assertRedirect(route('register'));
        $response->assertSessionHasErrors('age_attestation');
        $this->assertDatabaseMissing('users', ['email' => 'unconfirmed@example.com']);
    }

    public function test_registration_requests_are_rate_limited_per_ip(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->post(route('register.store'), [])->assertSessionHasErrors();
        }

        $this->post(route('register.store'), [])->assertTooManyRequests();
    }
}
