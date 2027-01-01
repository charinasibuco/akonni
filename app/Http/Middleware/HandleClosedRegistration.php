<?php

namespace App\Http\Middleware;

use App\Services\RegistrationInvitations;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class HandleClosedRegistration
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->routeIs('register.store')) {
            return $next($request);
        }

        if (config('fortify.registration_enabled')) {
            return $next($request);
        }

        if (! $request->query->has('invitation_code') && RegistrationInvitations::valid($request->input('email'), $request->input('invitation_code'))) {
            return $next($request);
        }

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Registration is temporarily closed.'], 403);
        }

        return Inertia::render('auth/registration-closed')->toResponse($request)->setStatusCode(403);
    }
}
