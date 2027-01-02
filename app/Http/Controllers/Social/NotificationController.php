<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\DirectMessage;
use App\Models\ProfileVisit;
use App\Models\User;
use App\Services\FriendDirectory;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function counts(Request $request, FriendDirectory $friends): JsonResponse
    {
        $user = $request->user();
        $inbox = DirectMessage::query()
            ->where('recipient_id', $user->id)
            ->whereIn('sender_id', $friends->friendIds($user))
            ->whereNull('read_at')
            ->selectRaw('count(*) as total, max(id) as latest')
            ->firstOrFail();

        return response()->json([
            'messages' => (int) $inbox->total,
            'latest' => (int) $inbox->latest,
            'notifications' => $user->unreadNotifications()->count(),
            'profileVisits' => $user->show_profile_visits
                ? $this->unreadProfileVisits($user)->count()
                : 0,
        ])->header('Cache-Control', 'private, no-store');
    }

    public function index(Request $request): Response
    {
        $pending = $request->user()->receivedFriendRequests()->where('status', 'pending')->pluck('id', 'requester_id');

        $notifications = $request->user()->notifications()->latest('created_at')->limit(100)->get();
        $actors = User::query()->whereKey($notifications->pluck('data.actor_id')->filter()->unique()->values()->all())
            ->get(['id', 'username', 'avatar_path'])->keyBy('id');

        return Inertia::render('social/notifications', [
            'notifications' => $notifications->map(fn ($notification): array => [
                'id' => $notification->id,
                'data' => $notification->data,
                'actorUsername' => $actors->get($notification->data['actor_id'] ?? null)?->username,
                'avatarUrl' => $actors->get($notification->data['actor_id'] ?? null)?->avatarUrl(),
                'requestId' => ($notification->data['activity'] ?? null) === 'friend_request'
                    ? $pending->get($notification->data['actor_id'] ?? null) : null,
                'readAt' => $notification->read_at?->toIso8601String(),
                'createdAt' => $notification->created_at?->diffForHumans(),
            ]),
            'unreadCount' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return back();
    }

    public function markRead(Request $request, string $notification): JsonResponse
    {
        $notice = $request->user()->notifications()->whereKey($notification)->firstOrFail();
        $notice->markAsRead();

        return response()->json([
            'readAt' => $notice->read_at->toIso8601String(),
            'unreadCount' => $request->user()->unreadNotifications()->count(),
        ])->header('Cache-Control', 'private, no-store');
    }

    public function markProfileVisitsRead(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user->show_profile_visits) {
            $this->unreadProfileVisits($user)->update(['read_at' => now()]);
        }

        return back();
    }

    private function unreadProfileVisits(User $user): MorphMany
    {
        return $user->unreadNotifications()
            ->where('data->activity', 'profile_visit')
            ->whereIn('data->actor_id', ProfileVisit::visibleFor($user)->select('visitor_user_id'));
    }
}
