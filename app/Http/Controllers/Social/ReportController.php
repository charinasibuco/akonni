<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Bulletin;
use App\Models\ContentReport;
use App\Models\DirectMessage;
use App\Models\PostComment;
use App\Models\ProfilePhoto;
use App\Models\SlamBookEntry;
use App\Models\Testimonial;
use App\Models\User;
use App\Services\PostDiscussions;
use App\Services\ProfileAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function store(Request $request, ProfileAccess $access, PostDiscussions $discussions): RedirectResponse
    {
        $validated = $request->validate([
            'target_type' => ['required', 'in:profile,post,comment,photo,testimonial,bulletin,message,slam_book_entry'],
            'target_id' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'in:harassment,spam,sexual_content,impersonation,other'],
            'details' => ['nullable', 'string', 'max:1000'],
        ]);
        $targetType = $validated['target_type'];
        $targetId = (int) $validated['target_id'];
        $targetOwner = match ($targetType) {
            'profile' => User::query()->findOrFail($targetId),
            'post' => $discussions->posts()->with('author')->findOrFail($targetId)->author,
            'comment' => PostComment::query()->whereIn('social_post_id', $discussions->posts()->select('id'))
                ->with('author')->findOrFail($targetId)->author,
            'photo' => $this->photoOwner($request, $targetId, $access),
            'testimonial' => Testimonial::query()->with('profileUser')->findOrFail($targetId)->profileUser,
            'bulletin' => Bulletin::query()->with('user')->findOrFail($targetId)->user,
            'message' => $this->messageRecipient($request, $targetId),
            'slam_book_entry' => $this->slamBookRecipient($request, $targetId),
        };

        abort_unless($targetType === 'slam_book_entry' || ! $targetOwner->is($request->user()), 422);
        if ($targetType !== 'photo') {
            abort_unless($access->canViewProfile($targetOwner, $request->user()), 404);
        }

        ContentReport::query()->firstOrCreate(
            [
                'reporter_id' => $request->user()->id,
                'target_type' => $targetType,
                'target_id' => $targetId,
                'status' => 'pending',
            ],
            [
                'reason' => $validated['reason'],
                'details' => $validated['details'] ?? null,
            ],
        );

        return back();
    }

    private function photoOwner(Request $request, int $photoId, ProfileAccess $access): User
    {
        $album = ProfilePhoto::query()->with('album.user')->findOrFail($photoId)->album;
        abort_unless($access->canViewContent($album->user, $album->visibility, $request->user()), 404);

        return $album->user;
    }

    private function messageRecipient(Request $request, int $messageId): User
    {
        $message = DirectMessage::query()->findOrFail($messageId);
        abort_unless(in_array($request->user()->id, [
            $message->sender_id,
            $message->recipient_id,
        ], true), 404);

        return $message->sender_id === $request->user()->id
            ? $message->recipient
            : $message->sender;
    }

    private function slamBookRecipient(Request $request, int $entryId): User
    {
        $entry = SlamBookEntry::query()->with('recipient')->findOrFail($entryId);
        abort_unless($entry->recipient_id === $request->user()->id ||
            ($entry->status === 'approved' && $entry->visibility === 'friends'
                && $request->user()->isFriendWith($entry->recipient)), 404);

        return $entry->recipient;
    }
}
