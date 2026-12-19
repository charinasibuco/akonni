<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('myvibe:moderator {email} {--revoke : Remove moderator access}')]
#[Description('Grant or revoke MyVibe moderation access for a member')]
class SetModerator extends Command
{
    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $user = User::query()->where('email', $this->argument('email'))->first();

        if (! $user) {
            $this->error('No member was found with that email address.');

            return self::FAILURE;
        }

        $isModerator = ! $this->option('revoke');
        $user->forceFill(['is_moderator' => $isModerator])->save();
        $this->info($isModerator ? 'Moderator access granted.' : 'Moderator access revoked.');

        return self::SUCCESS;
    }
}
