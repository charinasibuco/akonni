<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\SocialPost;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\DiscussionImage;
use App\Services\PostPhotoDetails;
use App\Services\ProfileAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

class PostController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['nullable', 'required_without_all:image,images', 'string', 'max:1000'],
            'image' => ['nullable', 'prohibits:images', ...DiscussionImage::FILE_RULES],
            'images' => ['nullable', 'array', 'list', 'max:10', 'prohibits:image'],
            'images.*' => ['required', ...DiscussionImage::FILE_RULES],
            'visibility' => ['required', 'in:public,friends,private'],
        ]);

        $images = $validated['images'] ?? (isset($validated['image']) ? [$validated['image']] : []);
        if (array_sum(array_map(fn (UploadedFile $image): int => (int) $image->getSize(), $images)) > 6 * 1024 * 1024) {
            throw ValidationException::withMessages(['images' => 'The photos must be 6 MB or less combined.']);
        }

        PostPhotoDetails::attach($images, fn (array $paths, array $details): SocialPost => SocialPost::query()->create([
            'user_id' => $request->user()->id,
            'kind' => 'post',
            'visibility' => $validated['visibility'],
            'body' => $validated['body'] ?? '',
            'image_path' => $paths[0] ?? null,
            'extra_image_paths' => array_slice($paths, 1) ?: null,
            'photo_details' => $details ?: null,
        ]));

        return back();
    }

    public function shoutout(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:500'],
        ]);
        $author = $request->user();
        abort_unless($access->canMessage($author, $user), 403);

        SocialPost::query()->create([
            'user_id' => $author->id,
            'profile_user_id' => $user->id,
            'kind' => 'shoutout',
            'visibility' => 'friends',
            'body' => $validated['body'],
        ]);

        $user->notify(new SocialActivityNotification(
            'shoutout',
            $author,
            "{$author->name} left you a shoutout.",
            route('profiles.show', $user->username),
        ));

        return back();
    }

    public function update(Request $request, SocialPost $socialPost): RedirectResponse
    {
        abort_unless($socialPost->user_id === $request->user()->id && ! $socialPost->daily_dose_date, 403);
        abort_unless($socialPost->kind === 'post', 404);

        $validated = $request->validate([
            'body' => [$socialPost->image_path ? 'present' : 'required', 'nullable', 'string', 'max:1000'],
            'visibility' => ['required', 'in:public,friends,private'],
        ]);

        $socialPost->update([
            'body' => $validated['body'] ?? '',
            'visibility' => $validated['visibility'],
        ]);

        return back();
    }

    public function destroy(Request $request, SocialPost $socialPost): RedirectResponse
    {
        abort_unless($socialPost->user_id === $request->user()->id && ! $socialPost->daily_dose_date, 403);

        $socialPost->delete();

        return back();
    }
}
