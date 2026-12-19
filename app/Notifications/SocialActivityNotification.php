<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class SocialActivityNotification extends Notification
{
    use Queueable;

    public function __construct(
        public string $activity,
        public User $actor,
        public string $message,
        public ?string $url = null,
    ) {}

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toDatabase(object $notifiable): array
    {
        return [
            'activity' => $this->activity,
            'actor_id' => $this->actor->id,
            'actor_name' => $this->actor->name,
            'message' => $this->message,
            'url' => $this->url,
        ];
    }
}
