<?php

use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SetTeamUrlDefaults;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        // Trimming can remove a trailing joiner and turn a broken emoji into an allowed one.
        $reactionRequest = fn (Request $request): bool => $request->is(
            'posts/*/reaction', 'posts/*/reactions', 'messages/*/reaction',
            'testimonials/*/reaction', 'slam-book/entries/*/reaction',
        );
        $middleware->trimStrings(except: [$reactionRequest]);
        $middleware->convertEmptyStringsToNull(except: [$reactionRequest]);

        $middleware->web(append: [
            'cache.headers:private;no_store',
            HandleAppearance::class,
            HandleInertiaRequests::class,
            // Keep the Link header below Apache FastCGI's response line limit.
            AddLinkHeadersForPreloadedAssets::using(20),
            SetTeamUrlDefaults::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontFlash([
            'current_password',
            'password',
            'password_confirmation',
            'date_of_birth',
            'cf-turnstile-response',
            'invitation_code',
            'verification_code',
        ]);

        $exceptions->respond(function (Response $response, Throwable $exception, Request $request): Response {
            $status = $response->getStatusCode();
            $inertia = $request->hasHeader('X-Inertia');
            if (! in_array($status, [401, 403, 404, 419, 429, 500], true)
                || (! $inertia && $request->header('Sec-Fetch-Dest') !== 'document')
                || $request->isMethod('HEAD')
                || $request->is('api/*')
                || $request->expectsJson()
                || $request->hasHeader('X-Inertia-Partial-Component')
                || $request->header('Purpose') === 'prefetch'
                || $request->hasHeader('X-Akonni-History-User')
                || $request->hasHeader('X-Akonni-Poll-User')
                || $request->hasHeader('X-Akonni-Post-User')
                || $request->hasHeader('X-Akonni-Music-User')
                || $response->headers->has('X-Akonni-Policy-Required')
                || $response->headers->has('X-Akonni-Account-Changed')) {
                return $response;
            }

            $response->setContent(view('errors.unavailable', ['status' => $status])->render());
            $response->headers->set('Content-Type', 'text/html; charset=UTF-8');
            $response->headers->set('Cache-Control', 'private, no-store');
            if ($inertia) {
                $response->headers->set('X-Akonni-Recovery', '1');
            }

            return $response;
        });

        $exceptions->shouldRenderJsonWhen(
            fn (Request $request, Throwable $exception): bool => $request->is('api/*')
                || $request->expectsJson()
                || ($exception instanceof AuthenticationException
                    && $request->isMethod('GET')
                    && $request->hasHeader('X-Akonni-History-User'))
                || ($exception instanceof AuthenticationException
                    && $request->isMethod('GET')
                    && $request->routeIs('messages.index', 'messages.show')
                    && $request->hasHeader('X-Akonni-Poll-User')),
        );
    })->create();
