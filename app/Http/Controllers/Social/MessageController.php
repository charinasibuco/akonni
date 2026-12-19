<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\DirectMessage;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\FriendDirectory;
use App\Services\ProfileAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MessageController extends Controller
{
    public function __construct(private FriendDirectory $friends) {}

    public function index(Request $request): Response
    {
        return $this->inbox($request->user());
    }

    public function show(Request $request, User $user, ProfileAccess $access): Response
    {
        $viewer = $request->user();
        abort_unless($access->canMessage($viewer, $user), 403);

        return $this->inbox($viewer, $user);
    }

    /** @return array{id:int, name:string, username:string, avatarUrl:?string} */
    private function identity(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'avatarUrl' => $user->avatarUrl(),
        ];
    }

    private function inbox(User $viewer, ?User $contact = null): Response
    {
        $messages = collect();
        if ($contact) {
            $messages = DirectMessage::query()
                ->where(fn ($query) => $query->where('sender_id', $viewer->id)->where('recipient_id', $contact->id))
                ->orWhere(fn ($query) => $query->where('sender_id', $contact->id)->where('recipient_id', $viewer->id))
                ->latest('id')->limit(100)->get()->reverse()->values();

            if ($messages->isNotEmpty()) {
                DirectMessage::query()
                    ->where('sender_id', $contact->id)
                    ->where('recipient_id', $viewer->id)
                    ->where('id', '<=', $messages->last()->id)
                    ->whereNull('read_at')
                    ->update(['read_at' => now()]);
            }
        }

        $contacts = User::query()->whereKey($this->friends->friendIds($viewer)->all())
            ->orderBy('name')->orderBy('id')
            ->get(['id', 'name', 'username', 'avatar_path'])
            ->map(fn (User $friend): array => $this->identity($friend))->keyBy('id');

        $summaries = DirectMessage::query()
            ->where(fn ($query) => $query->where('sender_id', $viewer->id)->whereIn('recipient_id', $contacts->keys()))
            ->orWhere(fn ($query) => $query->where('recipient_id', $viewer->id)->whereIn('sender_id', $contacts->keys()))
            ->selectRaw('case when sender_id = ? then recipient_id else sender_id end as contact_id', [$viewer->id])
            ->selectRaw('max(id) as latest_id, sum(case when recipient_id = ? and read_at is null then 1 else 0 end) as unread', [$viewer->id])
            ->groupBy('contact_id');

        $latest = DirectMessage::query()
            ->joinSub($summaries, 'inbox', 'inbox.latest_id', '=', 'direct_messages.id')
            ->latest('direct_messages.id')->get();

        return Inertia::render('social/messages', [
            'friends' => $contacts->values(),
            'threads' => $latest->map(fn (DirectMessage $message): array => [
                'user' => $contacts->get($message->contact_id),
                'lastMessage' => $message->body,
                'isMine' => $message->sender_id === $viewer->id,
                'createdAt' => $message->created_at?->diffForHumans(),
                'unread' => (int) $message->unread,
            ]),
            'contact' => $contact ? $this->identity($contact) : null,
            'messages' => $messages->map(fn (DirectMessage $message): array => [
                'id' => $message->id,
                'body' => $message->body,
                'isMine' => $message->sender_id === $viewer->id,
                'createdAt' => $message->created_at?->diffForHumans(),
            ]),
        ]);
    }

    public function store(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);
        $sender = $request->user();
        abort_unless($access->canMessage($sender, $user), 403);

        DirectMessage::query()->create([
            'sender_id' => $sender->id,
            'recipient_id' => $user->id,
            'body' => $validated['body'],
        ]);
        $user->notify(new SocialActivityNotification(
            'message',
            $sender,
            "{$sender->name} sent you a message.",
            route('messages.show', $sender),
        ));

        return to_route('messages.show', $user);
    }
}
