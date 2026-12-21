<?php

namespace App\Console\Commands;

use App\Services\DailyDosePublisher;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('akonni:publish-daily-dose')]
#[Description('Publish the Daily Dose for the current date')]
class PublishDailyDose extends Command
{
    public function handle(DailyDosePublisher $publisher): int
    {
        $post = $publisher->publish();
        $this->info($post->wasRecentlyCreated ? "Published Daily Dose post #{$post->id}." : "Daily Dose post #{$post->id} already exists.");

        return self::SUCCESS;
    }
}
