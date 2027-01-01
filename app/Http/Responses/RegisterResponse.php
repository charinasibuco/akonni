<?php

namespace App\Http\Responses;

use App\Http\Responses\Concerns\RedirectsToCurrentTeam;
use App\Services\RegistrationInvitations;
use Illuminate\Http\JsonResponse;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;
use Laravel\Fortify\Fortify;
use Symfony\Component\HttpFoundation\Response;

class RegisterResponse implements RegisterResponseContract
{
    use RedirectsToCurrentTeam;

    public function toResponse($request): Response
    {
        $user = $request->user();
        if ($user->needsInvitationVerification()) {
            $sent = RegistrationInvitations::sendVerification($user);

            return $request->wantsJson()
                ? new JsonResponse(['verification_required' => true, 'sent' => $sent], 201)
                : to_route('registration-verification.show')->with('status', $sent ? 'sent' : 'failed');
        }

        return $request->wantsJson()
            ? new JsonResponse(['two_factor' => false], 201)
            : redirect()->intended($this->redirectPathForCurrentTeam($request, Fortify::redirects('register')));
    }
}
