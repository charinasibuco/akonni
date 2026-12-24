<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class SlamBookSignedNotification extends Notification
{
    use Queueable;

    public function __construct(
        public int $entryId,
        public string $recipientUsername,
        public bool $anonymous,
        public ?string $senderName,
    ) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /** @return array<string, mixed> */
    public function toDatabase(object $notifiable): array
    {
        return [
            'activity' => 'slam_book',
            'message' => $this->anonymous
                ? 'Someone signed your Slam Book anonymously! ♡'
                : $this->senderName.' signed your Slam Book!',
            'url' => route('profiles.show', $this->recipientUsername).'#slam-book-entry-'.$this->entryId,
        ];
    }
}
