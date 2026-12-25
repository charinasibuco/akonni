<?php

use App\Models\TeamInvitation;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schedule;

Schedule::call(function () {
    TeamInvitation::query()
        ->whereNotNull('expires_at')
        ->where('expires_at', '<', now())
        ->delete();
})->daily()->description('Delete expired team invitations');

foreach (['00:00', '00:30'] as $time) {
    Schedule::command('akonni:publish-daily-dose')
        ->dailyAt($time)
        ->timezone('UTC')
        ->when(fn (): bool => filled(config('daily-dose.account_id')))
        ->createMutexNameUsing('schedule:akonni:publish-daily-dose')
        ->withoutOverlapping(10)
        ->onFailure(function () use ($time): void {
            Log::error("Daily Dose publication failed at the {$time} UTC check.", [
                'date' => now('UTC')->toDateString(),
                'recovery' => 'php artisan akonni:publish-daily-dose',
            ]);
        });
}
