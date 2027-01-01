<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Throwable;

final class RegistrationInvitations
{
    public static function enabled(): bool
    {
        return ! config('fortify.registration_enabled') && config('fortify.registration_invitations_enabled');
    }

    public static function issue(string $email): bool
    {
        if (! self::enabled() || User::query()->where('email', $email)->exists()) {
            return false;
        }

        $code = bin2hex(random_bytes(24));
        $invitation = [
            'email_hash' => self::emailHash($email),
            'token_hash' => hash('sha256', $code),
            'expires_at' => now()->addHours(24),
        ];
        DB::table('registration_invitations')->upsert([$invitation], ['email_hash'], ['token_hash', 'expires_at']);

        $link = rtrim(config('app.url'), '/').route('register', ['invite' => 1], false);
        if (self::send($email, 'Your AkonNi registration invitation', "Register at {$link}\n\nEnter this invitation code and the email address that received it:\n{$code}\n\nThis code expires in 24 hours. Do not share it.")) {
            return true;
        }

        DB::table('registration_invitations')->where('token_hash', $invitation['token_hash'])->delete();

        return false;
    }

    public static function revoke(string $email): bool
    {
        return DB::table('registration_invitations')->where('email_hash', self::emailHash($email))->delete() === 1;
    }

    public static function valid(mixed $email, #[\SensitiveParameter] mixed $code): bool
    {
        return self::enabled() && is_string($email) && is_string($code) && strlen($email) <= 255
            && preg_match('/\A[a-f0-9]{48}\z/', $code)
            && self::matching($email, $code)->exists();
    }

    public static function consume(string $email, #[\SensitiveParameter] mixed $code): bool
    {
        return self::enabled() && is_string($code) && self::matching($email, $code)->delete() === 1;
    }

    private static function matching(string $email, #[\SensitiveParameter] string $code): Builder
    {
        return DB::table('registration_invitations')
            ->where('email_hash', self::emailHash($email))
            ->where('token_hash', hash('sha256', $code))
            ->where('expires_at', '>', now());
    }

    private static function emailHash(string $email): string
    {
        return hash('sha256', Str::lower(trim($email)));
    }

    public static function sendVerification(User $user): bool
    {
        // Send only the proof, never a credential-bearing URL. The verifier rebuilds the path for the signed-in user.
        $url = URL::temporarySignedRoute('verification.verify', now()->addHour(), [
            'id' => $user->id,
            'hash' => sha1($user->getEmailForVerification()),
        ], false);
        parse_str(parse_url($url, PHP_URL_QUERY), $proof);
        $code = $proof['expires'].'.'.$proof['signature'];

        return self::send($user->email, 'Verify your AkonNi email address', "Enter this code on the AkonNi verification screen:\n{$code}\n\nIt expires in one hour. Do not share it.");
    }

    private static function send(string $email, string $subject, #[\SensitiveParameter] string $body): bool
    {
        $transport = config('mail.mailers.'.config('mail.default').'.transport');
        if ($transport !== 'resend' && ! ($transport === 'array' && app()->environment(['local', 'testing']))) {
            return false;
        }

        try {
            return Mail::raw($body, fn (Message $mail) => $mail->to($email)->subject($subject)) !== null;
        } catch (Throwable) {
            // Provider failures can include the message body. Return only a safe status.
            return false;
        }
    }
}
