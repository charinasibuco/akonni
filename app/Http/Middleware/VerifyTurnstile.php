<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class VerifyTurnstile
{
    private const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $routeName = $request->route()?->getName();

        if (! in_array($routeName, ['login.store', 'register.store'], true)) {
            return $next($request);
        }

        $siteKey = config('services.turnstile.site_key');
        $secret = config('services.turnstile.secret');

        if (! is_string($siteKey) || trim($siteKey) === '' || ! is_string($secret) || trim($secret) === '') {
            if (app()->environment(['local', 'testing']) && blank($siteKey) && blank($secret)) {
                return $next($request);
            }

            Log::error('Turnstile is not configured for an authentication request.');

            return response('Security verification is unavailable. Please try again later.', 503);
        }

        $token = $request->input('cf-turnstile-response');

        if (! is_string($token) || trim($token) === '' || strlen($token) > 2048) {
            return $this->reject($request);
        }

        $action = $routeName === 'login.store' ? 'login' : 'register';

        try {
            $result = Http::asForm()
                ->connectTimeout(3)
                ->timeout(5)
                ->post(self::SITEVERIFY_URL, [
                    'secret' => $secret,
                    'response' => $token,
                ])
                ->throw()
                ->json();
        } catch (ConnectionException|RequestException $exception) {
            Log::warning('Turnstile verification request failed.', [
                'exception' => $exception::class,
            ]);

            return response('Security verification is temporarily unavailable. Please try again later.', 503);
        }

        $expectedHost = parse_url((string) config('app.url'), PHP_URL_HOST);

        if (! is_array($result) || ! is_string($expectedHost)) {
            Log::warning('Turnstile returned an invalid verification response or the application URL is invalid.');

            return response('Security verification is temporarily unavailable. Please try again later.', 503);
        }

        if (
            ($result['success'] ?? false) !== true
            || ($result['action'] ?? null) !== $action
            || ! is_string($result['hostname'] ?? null)
            || strtolower($result['hostname']) !== strtolower($expectedHost)
        ) {
            return $this->reject($request);
        }

        return $next($request);
    }

    private function reject(Request $request): Response
    {
        return back()
            ->withErrors(['captcha' => 'Please complete the security check and try again.'])
            ->withInput($request->except([
                'password',
                'password_confirmation',
                'date_of_birth',
                'cf-turnstile-response',
                'invitation_code',
                'verification_code',
            ]));
    }
}
