<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\DirectMessage;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\FriendDirectory;
use App\Services\ProfileAccess;
use App\Services\ReactionCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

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

        return $this->inbox($viewer, $user, markRead: ! $request->hasHeader('X-Akonni-History-User'));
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

    private function inbox(User $viewer, ?User $contact = null, bool $markRead = true): Response
    {
        $messages = collect();
        if ($contact) {
            $messages = DirectMessage::query()
                ->where(fn ($query) => $query->where('sender_id', $viewer->id)->where('recipient_id', $contact->id))
                ->orWhere(fn ($query) => $query->where('sender_id', $contact->id)->where('recipient_id', $viewer->id))
                ->latest('id')->limit(100)->get()->reverse()->values();

            if ($markRead && $messages->isNotEmpty()) {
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
                'lastMessage' => $message->body !== '' ? $message->body : ($message->attachment_type === 'audio' ? 'Audio message' : 'Photo'),
                'isMine' => $message->sender_id === $viewer->id,
                'createdAt' => $message->created_at?->diffForHumans(),
                'unread' => (int) $message->unread,
            ]),
            'contact' => $contact ? $this->identity($contact) : null,
            'messages' => $messages->map(fn (DirectMessage $message): array => [
                'id' => $message->id,
                'body' => $message->body,
                'attachment' => $message->attachment(),
                'isMine' => $message->sender_id === $viewer->id,
                'reaction' => $message->sender_id === $viewer->id ? $message->sender_reaction : $message->recipient_reaction,
                'contactReaction' => $message->sender_id === $viewer->id ? $message->recipient_reaction : $message->sender_reaction,
                'readAt' => $message->sender_id === $viewer->id ? $message->read_at?->toISOString() : null,
                'createdAt' => $message->created_at?->diffForHumans(),
            ]),
        ]);
    }

    public function store(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $sender = $request->user();
        abort_unless($access->canMessage($sender, $user), 403);

        $validated = $request->validate([
            'body' => ['nullable', 'required_without_all:image,audio', 'string', 'max:2000'],
            'image' => ['nullable', 'prohibits:audio', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=8192,max_height=8192'],
            'audio' => ['nullable', 'prohibits:image', 'file', 'mimes:mp3,wav,ogg,oga', 'mimetypes:audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/vnd.wave,audio/ogg,application/ogg', 'max:2048'],
        ]);

        $type = $request->hasFile('image') ? 'image' : ($request->hasFile('audio') ? 'audio' : null);
        $path = $type ? $request->file($type)->store('messages/attachments') : null;
        if ($type && ! $path) {
            throw ValidationException::withMessages([$type => 'The attachment could not be saved.']);
        }

        try {
            DirectMessage::query()->create([
                'sender_id' => $sender->id,
                'recipient_id' => $user->id,
                'body' => $validated['body'] ?? '',
                'attachment_path' => $path,
                'attachment_type' => $type,
            ]);
        } catch (Throwable $exception) {
            if ($path) {
                Storage::disk()->delete($path);
            }

            throw $exception;
        }

        $user->notify(new SocialActivityNotification(
            'message',
            $sender,
            "{$sender->name} sent you a message.",
            route('messages.show', $sender),
        ));

        return to_route('messages.show', $user);
    }

    public function update(Request $request, DirectMessage $directMessage): RedirectResponse
    {
        abort_unless($directMessage->sender_id === $request->user()->id, 403);

        $validated = $request->validate([
            'body' => [$directMessage->attachment_path ? 'present' : 'required', 'nullable', 'string', 'max:2000'],
        ]);

        $directMessage->update(['body' => $validated['body'] ?? '']);

        return back();
    }

    public function destroy(Request $request, DirectMessage $directMessage): RedirectResponse
    {
        abort_unless($directMessage->sender_id === $request->user()->id, 403);

        $directMessage->delete();

        return back();
    }

    public function react(Request $request, DirectMessage $directMessage, ProfileAccess $access): RedirectResponse
    {
        $viewer = $request->user();
        $isSender = $directMessage->sender_id === $viewer->id;
        abort_unless($isSender || $directMessage->recipient_id === $viewer->id, 404);
        $contact = $isSender ? $directMessage->recipient : $directMessage->sender;
        abort_unless($access->canMessage($viewer, $contact), 403);

        $validated = $request->validate([
            'type' => ['present', Rule::requiredIf($request->input('type') !== null), 'nullable', 'string', Rule::in(ReactionCatalog::types())],
        ]);

        DB::transaction(function () use ($directMessage, $isSender, $validated, $viewer, $contact): void {
            $message = DirectMessage::query()->lockForUpdate()->findOrFail($directMessage->id);
            $column = $isSender ? 'sender_reaction' : 'recipient_reaction';
            $isNewReaction = $message->{$column} === null && $validated['type'] !== null;

            if ($validated['type'] !== null) {
                ReactionCatalog::ensureWritable($validated['type']);
            }
            $message->update([$column => $validated['type']]);

            if ($isNewReaction) {
                $reaction = ucfirst($validated['type']);
                $target = $isSender ? 'a message in your conversation' : 'your message';

                $contact->notify(new SocialActivityNotification(
                    'message_reaction',
                    $viewer,
                    "{$viewer->name} reacted to {$target} ({$reaction}).",
                    route('messages.show', $viewer),
                ));
            }
        });

        return back();
    }
}
