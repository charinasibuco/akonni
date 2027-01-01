<?php

namespace App\Console\Commands;

use App\Services\RegistrationInvitations;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Throwable;

#[Signature('akonni:registration-invitation {action : issue or revoke} {--email= : Recipient address for non-interactive consoles}')]
#[Description('Send or revoke an individual AkonNi registration invitation')]
class ManageRegistrationInvitation extends Command
{
    public function handle(): int
    {
        $action = $this->argument('action');
        $email = Str::lower(trim((string) ($this->option('email') ?? $this->secret('Recipient email address'))));
        if (! in_array($action, ['issue', 'revoke'], true)
            || Validator::make(['email' => $email], ['email' => ['required', 'email', 'max:255']])->fails()) {
            $this->error('Provide issue or revoke and a valid email address.');

            return self::FAILURE;
        }

        try {
            $success = $action === 'issue'
                ? RegistrationInvitations::issue($email)
                : RegistrationInvitations::revoke($email);
        } catch (Throwable) {
            $this->error('Invitation status could not be confirmed. Check before retrying.');

            return self::FAILURE;
        }

        if (! $success) {
            $this->error('Invitation could not be processed.');

            return self::FAILURE;
        }

        $this->info($action === 'issue' ? 'Invitation sent.' : 'Invitation revoked.');

        return self::SUCCESS;
    }
}
