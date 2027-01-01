<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\RegistrationInvitations;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class RegistrationVerificationController extends Controller
{
    public function show(Request $request): Response|RedirectResponse
    {
        if (! $request->user()->needsInvitationVerification()) {
            return to_route('dashboard');
        }

        return Inertia::render('auth/registration-verification', ['status' => $request->session()->get('status')]);
    }

    public function resend(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->needsInvitationVerification(), 403);

        return back()->with('status', RegistrationInvitations::sendVerification($user) ? 'sent' : 'failed');
    }

    public function verify(Request $request): RedirectResponse
    {
        abort_if($request->query->has('verification_code'), 403);
        $data = $request->validate(['verification_code' => ['required', 'string', 'regex:/\A[0-9]{10}\.[a-f0-9]{64}\z/']]);
        [$expires, $signature] = explode('.', $data['verification_code']);

        $user = DB::transaction(function () use ($request, $expires, $signature): User {
            $user = User::query()->lockForUpdate()->findOrFail($request->user()->id);
            abort_unless($user->needsInvitationVerification(), 403);

            $path = route('verification.verify', ['id' => $user->id, 'hash' => sha1($user->getEmailForVerification())], false);
            $proof = Request::create("{$path}?expires={$expires}&signature={$signature}");
            if (! URL::hasValidRelativeSignature($proof)) {
                throw ValidationException::withMessages(['verification_code' => 'This code is invalid or expired. Request a new one.']);
            }

            abort_unless($user->markEmailAsVerified(), 500);

            return $user;
        });

        $request->user()->refresh();
        event(new Verified($user));

        return to_route('dashboard');
    }
}
