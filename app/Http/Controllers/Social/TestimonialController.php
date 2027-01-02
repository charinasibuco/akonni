<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\DiscussionImage;
use App\Services\FriendDirectory;
use App\Services\ProfileAccess;
use App\Services\ReactionCatalog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TestimonialController extends Controller
{
    public function create(Request $request, FriendDirectory $directory): Response
    {
        $viewer = $request->user();
        $friendIds = $directory->friendIds($viewer);

        $friends = $directory->excludeOfficialAccount(User::query())
            ->whereIn('id', $friendIds)
            ->where('id', '<>', $viewer->id)
            ->orderBy('name')
            ->orderBy('id')
            ->get(['id', 'name', 'username', 'avatar_path'])
            ->map(fn (User $friend): array => [
                'id' => $friend->id,
                'name' => $friend->name,
                'username' => $friend->username,
                'avatarUrl' => $friend->avatarUrl(),
            ]);

        return Inertia::render('social/friend-notes', ['friends' => $friends]);
    }

    public function store(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['nullable', 'required_without:image', 'string', 'max:1000'],
            'prompt' => ['nullable', 'string', Rule::in(Testimonial::PROMPTS)],
            'image' => ['nullable', ...DiscussionImage::FILE_RULES],
        ]);
        $author = $request->user();
        abort_unless($access->canMessage($author, $user), 403);

        DiscussionImage::attach($validated['image'] ?? null, fn (?string $path): Testimonial => Testimonial::query()->create([
            'author_id' => $author->id,
            'profile_user_id' => $user->id,
            'body' => $validated['body'] ?? '',
            'prompt' => $validated['prompt'] ?? null,
            'image_path' => $path,
        ]));

        $user->notify(new SocialActivityNotification(
            'testimonial',
            $author,
            "{$author->name} wrote you a Friend Note to review.",
            route('profiles.show', $user->username),
        ));

        return back();
    }

    public function update(Request $request, Testimonial $testimonial): RedirectResponse
    {
        $actor = $request->user();

        if ($testimonial->profile_user_id === $actor->id) {
            $validated = $request->validate([
                'status' => ['required', 'in:approved,rejected'],
            ]);
            $wasApproved = $testimonial->status === 'approved';
            $testimonial->update([
                'status' => $validated['status'],
                'approved_at' => $validated['status'] === 'approved' ? now() : null,
            ]);

            if ($validated['status'] === 'approved' && ! $wasApproved) {
                $testimonial->author?->notify(new SocialActivityNotification(
                    'testimonial_approved',
                    $actor,
                    "{$actor->name} approved your Friend Note!",
                    route('profiles.show', $actor->username).'#profile-testimonials',
                ));
            }

            return back();
        }

        abort_unless($testimonial->author_id === $actor->id && $testimonial->status === 'pending' && ! $request->has('status'), 403);

        $validated = $request->validate([
            'body' => ['nullable', 'string', 'max:1000'],
            'prompt' => ['nullable', 'string', Rule::in(Testimonial::PROMPTS)],
            'image' => ['nullable', ...DiscussionImage::FILE_RULES],
            'remove_image' => ['sometimes', 'boolean'],
        ]);

        $removeImage = $request->boolean('remove_image');
        $hasImageAfter = isset($validated['image']) || ($testimonial->image_path && ! $removeImage);

        if (! filled($validated['body'] ?? null) && ! $hasImageAfter) {
            return back()->withErrors(['body' => 'Write a note or attach a photo.']);
        }

        $oldImage = $testimonial->image_path;
        DiscussionImage::attach($validated['image'] ?? null, function (?string $newPath) use ($testimonial, $validated, $removeImage): Testimonial {
            $testimonial->update([
                'body' => $validated['body'] ?? '',
                'prompt' => $validated['prompt'] ?? null,
                'image_path' => $newPath ?? ($removeImage ? null : $testimonial->image_path),
            ]);

            return $testimonial;
        });

        if ($oldImage && (isset($validated['image']) || $removeImage)) {
            Storage::disk()->delete($oldImage);
        }

        return back();
    }

    public function react(Request $request, Testimonial $testimonial): RedirectResponse
    {
        $actor = $request->user();
        abort_unless($testimonial->profile_user_id === $actor->id, 403);

        $validated = $request->validate([
            'reaction' => ['present', Rule::requiredIf($request->input('reaction') !== null), 'nullable', 'string', Rule::in(ReactionCatalog::types())],
        ]);

        DB::transaction(function () use ($validated, $actor, $testimonial): void {
            $testimonial = Testimonial::query()->lockForUpdate()->findOrFail($testimonial->id);
            $next = $validated['reaction'] ?? null;
            if ($next !== null && $testimonial->reaction === $next) {
                $next = null;
            }

            if ($next !== null) {
                ReactionCatalog::ensureWritable($next, 'reaction');
            }

            $previous = $testimonial->reaction;
            $testimonial->update(['reaction' => $next]);

            if ($next !== null && $next !== $previous) {
                $testimonial->author?->notify(new SocialActivityNotification(
                    'testimonial_reaction',
                    $actor,
                    "{$actor->name} reacted {$next} to your Friend Note!",
                    route('profiles.show', $actor->username).'#profile-testimonials',
                ));
            }

        });

        return back();
    }

    public function comment(Request $request, Testimonial $testimonial, ProfileAccess $access): RedirectResponse
    {
        $actor = $request->user();
        abort_unless(in_array($actor->id, [$testimonial->profile_user_id, $testimonial->author_id], true)
            && in_array($testimonial->status, ['pending', 'approved'], true), 403);

        $testimonial->loadMissing(['author', 'profileUser']);
        abort_unless($access->canViewProfile($testimonial->profileUser, $actor)
            && ! $access->hasBlockBetween($testimonial->profileUser, $testimonial->author), 403);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:1000'],
        ]);

        $testimonial->comments()->create([
            'user_id' => $actor->id,
            'body' => $validated['body'],
        ]);

        $recipient = $actor->id === $testimonial->profile_user_id ? $testimonial->author : $testimonial->profileUser;
        if ($access->canViewProfile($testimonial->profileUser, $recipient)) {
            $recipient->notify(new SocialActivityNotification(
                'testimonial_comment',
                $actor,
                "{$actor->name} commented on your Friend Note.",
                route('profiles.show', $testimonial->profileUser->username).'#profile-testimonials',
            ));
        }

        return back();
    }

    public function destroy(Request $request, Testimonial $testimonial): RedirectResponse
    {
        abort_unless(in_array($request->user()->id, [
            $testimonial->profile_user_id,
            $testimonial->author_id,
        ], true), 403);

        $imagePath = $testimonial->image_path;
        $testimonial->delete();
        if ($imagePath) {
            Storage::disk()->delete($imagePath);
        }

        return back();
    }
}
