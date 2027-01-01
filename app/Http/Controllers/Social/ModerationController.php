<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Bulletin;
use App\Models\ContentReport;
use App\Models\DirectMessage;
use App\Models\PostComment;
use App\Models\ProfilePhoto;
use App\Models\SlamBookEntry;
use App\Models\SocialPost;
use App\Models\Testimonial;
use App\Models\User;
use App\Services\ImageLifecycle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class ModerationController extends Controller
{
    public function index(): Response
    {
        $reports = ContentReport::query()
            ->with('reporter:id,name,username')
            ->where('status', 'pending')
            ->latest('id')
            ->limit(100)
            ->get()
            ->map(fn (ContentReport $report): array => [
                'id' => $report->id,
                'targetType' => $report->target_type,
                'targetId' => $report->target_id,
                'reason' => $report->reason,
                'details' => $report->details,
                'summary' => $this->targetSummary($report),
                'reporter' => [
                    'name' => $report->reporter->name,
                    'username' => $report->reporter->username,
                ],
                'createdAt' => $report->created_at?->diffForHumans(),
            ]);

        return Inertia::render('social/moderation', ['reports' => $reports]);
    }

    public function update(Request $request, ContentReport $contentReport): RedirectResponse
    {
        abort_unless($contentReport->status === 'pending', 404);
        $validated = $request->validate([
            'status' => ['required', 'in:resolved,dismissed'],
        ]);

        $review = [
            'status' => $validated['status'],
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ];

        if ($contentReport->target_type === 'photo') {
            $this->reviewPhoto($contentReport, $review);

            return back();
        }

        if ($validated['status'] === 'resolved') {
            $this->removeReportedContent($contentReport);
        }

        $contentReport->update($review);

        return back();
    }

    public function slamBookSender(Request $request, SlamBookEntry $entry): JsonResponse
    {
        abort_unless(ContentReport::query()->where('target_type', 'slam_book_entry')
            ->where('target_id', $entry->id)->exists(), 404);
        Log::info('Slam Book sender identity accessed for moderation', [
            'moderator_id' => $request->user()->id,
            'entry_id' => $entry->id,
        ]);

        return response()->json([
            'name' => $entry->sender->name,
            'username' => $entry->sender->username,
        ])->header('Cache-Control', 'private, no-store');
    }

    private function targetSummary(ContentReport $report): string
    {
        return match ($report->target_type) {
            'profile' => User::query()->find($report->target_id)?->name ?? 'Deleted profile',
            'post' => SocialPost::query()->find($report->target_id)?->body ?? 'Deleted post',
            'comment' => PostComment::query()->find($report->target_id)?->body ?? 'Deleted comment',
            'photo' => ProfilePhoto::query()->find($report->target_id)?->caption ?? 'Photo',
            'testimonial' => Testimonial::query()->find($report->target_id)?->body ?? 'Deleted testimonial',
            'bulletin' => Bulletin::query()->find($report->target_id)?->body ?? 'Deleted bulletin',
            'message' => DirectMessage::query()->find($report->target_id)?->body ?? 'Deleted message',
            'slam_book_entry' => SlamBookEntry::query()->find($report->target_id)?->answer ?? 'Deleted Slam Book entry',
            default => 'Unavailable content',
        };
    }

    private function removeReportedContent(ContentReport $report): void
    {
        match ($report->target_type) {
            'profile' => User::query()->whereKey($report->target_id)->update(['profile_is_private' => true]),
            'post' => SocialPost::query()->find($report->target_id)?->delete(),
            'comment' => PostComment::query()->find($report->target_id)?->delete(),

            'testimonial' => Testimonial::query()->whereKey($report->target_id)->delete(),
            'bulletin' => Bulletin::query()->find($report->target_id)?->delete(),
            'message' => DirectMessage::query()->find($report->target_id)?->delete(),
            'slam_book_entry' => SlamBookEntry::query()->find($report->target_id)?->delete(),
            default => null,
        };
    }

    /** @param array{status: string, reviewed_by: int, reviewed_at: Carbon} $review */
    private function reviewPhoto(ContentReport $contentReport, array $review): void
    {
        DB::transaction(function () use ($contentReport, $review): void {
            $report = ContentReport::query()->lockForUpdate()->findOrFail($contentReport->id);
            abort_unless($report->status === 'pending', 404);

            if ($review['status'] === 'resolved') {
                $photo = ProfilePhoto::query()->lockForUpdate()->find($report->target_id);
                if ($photo) {
                    abort_unless($photo->delete(), 500);
                    DB::afterCommit(fn () => ImageLifecycle::release($photo->storedImagePaths()));
                }
            }

            abort_unless($report->update($review), 500);
        });
    }
}
