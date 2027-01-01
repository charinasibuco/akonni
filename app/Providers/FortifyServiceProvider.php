<?php

namespace App\Providers;

use App\Actions\Fortify\CreateNewUser;
use App\Actions\Fortify\ResetUserPassword;
use App\Http\Responses\LoginResponse;
use App\Http\Responses\PasswordResetLinkResponse;
use App\Http\Responses\RegisterResponse;
use App\Http\Responses\TwoFactorLoginResponse;
use App\Models\TeamInvitation;
use App\Models\User;
use App\Services\RegistrationInvitations;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Contracts\FailedPasswordResetLinkRequestResponse;
use Laravel\Fortify\Contracts\FailedPasswordResetResponse as FailedPasswordResetResponseContract;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;
use Laravel\Fortify\Contracts\SuccessfulPasswordResetLinkRequestResponse;
use Laravel\Fortify\Contracts\TwoFactorLoginResponse as TwoFactorLoginResponseContract;
use Laravel\Fortify\Features;
use Laravel\Fortify\Fortify;
use Laravel\Fortify\Http\Responses\FailedPasswordResetResponse;

class FortifyServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(
            LoginResponseContract::class,
            LoginResponse::class
        );

        $this->app->singleton(
            TwoFactorLoginResponseContract::class,
            TwoFactorLoginResponse::class
        );

        $this->app->singleton(
            RegisterResponseContract::class,
            RegisterResponse::class
        );

        $this->app->bind(SuccessfulPasswordResetLinkRequestResponse::class, PasswordResetLinkResponse::class);
        $this->app->bind(FailedPasswordResetLinkRequestResponse::class, PasswordResetLinkResponse::class);
        $this->app->bind(FailedPasswordResetResponseContract::class, fn () => new FailedPasswordResetResponse(Password::InvalidToken));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureActions();
        $this->configureViews();
        $this->configureRateLimiting();
    }

    /**
     * Configure Fortify actions.
     */
    private function configureActions(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::createUsersUsing(CreateNewUser::class);

        ResetPassword::createUrlUsing(fn (User $user, string $token): string => rtrim(config('app.url'), '/').route('password.reset', [
            'token' => $token,
            'email' => $user->getEmailForPasswordReset(),
        ], false));
    }

    /**
     * Configure Fortify views.
     */
    private function configureViews(): void
    {
        Fortify::registerView(function (Request $request): Response {
            $invitationOnly = RegistrationInvitations::enabled() && $request->query('invite') === '1';
            $invitation = $invitationOnly ? null : $this->teamInvitation($request);

            if (! $invitationOnly && ! config('fortify.registration_enabled')) {
                return Inertia::render('auth/registration-closed', ['teamInvitation' => $invitation]);
            }

            return Inertia::render('auth/register', [
                'invitationOnly' => $invitationOnly,
                'teamInvitation' => $invitation,
                'ageGateCountries' => array_map(static fn (array $country): array => [
                    ...$country,
                    'latest_birth_date' => today()->subYears($country['minimum_age'])->toDateString(),
                ], config('age_gate.countries')),
                'turnstileSiteKey' => config('services.turnstile.site_key'),
            ]);
        });

        Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
            'canResetPassword' => Features::enabled(Features::resetPasswords()),
            'status' => $request->session()->get('status'),
            'teamInvitation' => $this->teamInvitation($request),
            'turnstileSiteKey' => config('services.turnstile.site_key'),
        ]));

        Fortify::resetPasswordView(fn (Request $request) => Inertia::render('auth/reset-password', [
            'email' => $request->email,
            'token' => $request->route('token'),
        ]));

        Fortify::requestPasswordResetLinkView(fn (Request $request) => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));

        Fortify::twoFactorChallengeView(fn () => Inertia::render('auth/two-factor-challenge'));

    }

    /**
     * Configure rate limiting.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('two-factor', function (Request $request) {
            return Limit::perMinute(5)->by($request->session()->get('login.id'));
        });

        RateLimiter::for('login', function (Request $request) {
            $throttleKey = Str::transliterate(Str::lower($request->input(Fortify::username())).'|'.$request->ip());

            return Limit::perMinute(5)->by($throttleKey);
        });

        RateLimiter::for('turnstile-login', function (Request $request): Limit {
            return Limit::perMinute(30)->by('turnstile-login|'.$request->ip());
        });

        RateLimiter::for('registration', function (Request $request): Limit {
            return Limit::perMinute(5)->by('registration|'.$request->ip());
        });

        RateLimiter::for('password-reset', function (Request $request): array {
            $email = $request->input('email');
            $emailKey = is_string($email) ? hash('sha256', Str::lower($email)) : 'invalid';

            return [
                Limit::perMinute(3)->by('email|'.$emailKey.'|'.$request->ip()),
                Limit::perMinute(10)->by('ip|'.$request->ip()),
            ];
        });

    }

    /**
     * Get the pending team invitation context for auth pages.
     *
     * @return array{code: string}|null
     */
    private function teamInvitation(Request $request): ?array
    {
        $invitationCode = $request->query('invitation');

        if (! is_string($invitationCode)) {
            return null;
        }

        $invitation = TeamInvitation::query()
            ->where('code', $invitationCode)
            ->whereNull('accepted_at')
            ->where(fn ($query) => $query
                ->whereNull('expires_at')
                ->orWhere('expires_at', '>=', now()))
            ->first(['code']);

        if (! $invitation) {
            return null;
        }

        return [
            'code' => $invitation->code,
        ];
    }
}
