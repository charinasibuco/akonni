<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\SocialPost;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\DiscussionImage;
use App\Services\ImageLifecycle;
use App\Services\PostPhotoDetails;
use App\Services\PostSubmission;
use App\Services\ProfileAccess;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PostController extends Controller
{
    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $compressed = $this->compressedMasters($request);
        $submissionId = $request->header('X-Akonni-Submission-Id');
        abort_if($submissionId !== null && ! $compressed, 422, 'Invalid submission workflow.');
        foreach (array_merge([$request->file('image')], (array) $request->file('images')) as $file) {
            if ($file instanceof UploadedFile && $file->isValid() && (str_starts_with((string) $file->getMimeType(), 'video/')
                || str_starts_with($file->getClientMimeType(), 'video/'))) {
                throw ValidationException::withMessages(['images' => "Video uploads aren't supported yet. You can currently share photos in your posts."]);
            }
        }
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

        $userId = $request->user()->id;
        $body = $validated['body'] ?? '';
        $visibility = $validated['visibility'];
        $submission = $submissionId === null ? null : new PostSubmission($userId, $submissionId);
        $digest = $submission ? PostSubmission::digest($body, $visibility, $images) : null;
        if ($existing = $submission?->published($digest)) {
            return $this->postResult($existing);
        }
        try {
            $post = PostPhotoDetails::attach($images, function (array $paths, array $details) use ($userId, $body, $visibility, $submission, $digest): SocialPost {
                $attributes = [
                    'user_id' => $userId,
                    'kind' => 'post',
                    'visibility' => $visibility,
                    'body' => $body,
                    'image_path' => $paths[0] ?? null,
                    'extra_image_paths' => array_slice($paths, 1) ?: null,
                    'photo_details' => $details ?: null,
                ];

                return $submission ? $submission->publish($digest, $attributes) : SocialPost::query()->create($attributes);
            }, compressed: $compressed);
        } catch (UniqueConstraintViolationException $error) {
            // A competing request committed while this request was staging its own media.
            if (! $existing = $submission?->published($digest)) {
                throw $error;
            }

            return $this->postResult($existing);
        }

        if ($compressed && $request->expectsJson()) {
            return $this->postResult($post, 201);
        }

        return back();
    }

    public function submission(Request $request, string $submission): JsonResponse
    {
        abort_unless($this->compressedMasters($request), 422);
        $post = (new PostSubmission($request->user()->id, $submission))->published();
        abort_unless($post, 404);

        return $this->postResult($post);
    }

    public function cancelSubmission(Request $request, string $submission): JsonResponse
    {
        abort_unless($this->compressedMasters($request), 422);
        $post = (new PostSubmission($request->user()->id, $submission))->cancel();

        return $post ? $this->postResult($post) : response()->json(['cancelled' => true]);
    }

    private function postResult(SocialPost $post, int $status = 200): JsonResponse
    {
        return response()->json(['id' => $post->id, 'photos' => $post->galleryPhotos()], $status);
    }

    public function shoutout(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['nullable', 'required_without:image', 'string', 'max:500'],
            'image' => ['nullable', ...DiscussionImage::FILE_RULES],
        ]);
        $author = $request->user();
        abort_unless($access->canMessage($author, $user), 403);

        DiscussionImage::attach($validated['image'] ?? null, fn (?string $path): SocialPost => SocialPost::query()->create([
            'user_id' => $author->id,
            'profile_user_id' => $user->id,
            'kind' => 'shoutout',
            'visibility' => 'friends',
            'body' => $validated['body'] ?? '',
            'image_path' => $path,
        ]));

        $user->notify(new SocialActivityNotification(
            'shoutout',
            $author,
            "{$author->name} left you a shoutout.",
            route('profiles.show', $user->username),
        ));

        return back();
    }

    public function update(Request $request, SocialPost $socialPost): RedirectResponse|JsonResponse
    {
        abort_unless($socialPost->user_id === $request->user()->id && ! $socialPost->daily_dose_date, 403);
        abort_unless($socialPost->kind === 'post', 404);
        $compressed = $this->compressedMasters($request);

        $validated = $request->validate([
            'body' => [$socialPost->image_path && ! $request->boolean('manage_images') && ! $request->has('keep_images') ? 'present' : 'required_without_all:keep_images,images', 'nullable', 'string', 'max:1000'],
            'visibility' => ['required', 'in:public,friends,private'],
            'manage_images' => ['sometimes', 'boolean'],
            'keep_images' => ['sometimes', 'array', 'list', 'max:10'],
            'keep_images.*' => ['required', 'integer', 'min:0', 'distinct'],
            'images' => ['nullable', 'array', 'list', 'max:10'],
            'images.*' => ['required', ...DiscussionImage::FILE_RULES],
            'photo_order' => ['sometimes', 'array', 'list', 'max:10'],
            'photo_order.*' => ['required', 'integer', 'min:0', 'distinct'],
        ]);

        $paths = $socialPost->imagePaths();
        $keep = $request->boolean('manage_images') || array_key_exists('keep_images', $validated)
            ? ($validated['keep_images'] ?? [])
            : array_keys($paths);
        foreach ($keep as $index) {
            if (! array_key_exists($index, $paths)) {
                throw ValidationException::withMessages(['keep_images' => 'An existing photo has changed. Reopen the post editor and try again.']);
            }
        }
        $images = $validated['images'] ?? [];
        $count = count($keep) + count($images);
        if ($count > 10) {
            throw ValidationException::withMessages(['images' => 'Choose up to 10 photos per post.']);
        }
        if ($count === 0 && ! filled($validated['body'] ?? null)) {
            throw ValidationException::withMessages(['body' => 'Enter some text or add a photo.']);
        }
        $order = array_map('intval', $validated['photo_order'] ?? ($count ? range(0, $count - 1) : []));
        $sortedOrder = $order;
        sort($sortedOrder);
        if ($sortedOrder !== ($count ? range(0, $count - 1) : [])) {
            throw ValidationException::withMessages(['images' => 'The photo order is invalid.']);
        }
        if (array_sum(array_map(fn (UploadedFile $image): int => (int) $image->getSize(), $images)) > 6 * 1024 * 1024) {
            throw ValidationException::withMessages(['images' => 'The photos must be 6 MB or less combined.']);
        }

        $post = PostPhotoDetails::attach($images, function (array $newPaths, array $newDetails) use ($socialPost, $validated, $paths, $keep, $order): SocialPost {
            // A backfill may have published previews while the new photos were being prepared.
            $current = SocialPost::query()->lockForUpdate()->findOrFail($socialPost->id);
            if ($current->user_id !== $socialPost->user_id || $current->imagePaths() !== $paths) {
                throw ValidationException::withMessages(['keep_images' => 'An existing photo has changed. Reopen the post editor and try again.']);
            }
            $previous = $current->storedImagePaths();
            $allPaths = [...array_map(fn (int $index): string => $paths[$index], $keep), ...$newPaths];
            $allDetails = [...array_map(fn (int $index): array => $current->photo_details[$index] ?? [], $keep), ...$newDetails];
            $allPaths = array_map(fn (int $index): string => $allPaths[$index], $order);
            $allDetails = array_map(fn (int $index): array => $allDetails[$index], $order);
            $saved = $current->update([
                'body' => $validated['body'] ?? '',
                'visibility' => $validated['visibility'],
                'image_path' => $allPaths[0] ?? null,
                'extra_image_paths' => array_slice($allPaths, 1) ?: null,
                'photo_details' => $allDetails ?: null,
            ]);
            if (! $saved) {
                throw new \RuntimeException('The post could not be updated.');
            }
            $removed = array_diff($previous, $current->storedImagePaths());
            if ($removed !== []) {
                DB::afterCommit(fn () => ImageLifecycle::release($removed, $current->id));
            }

            return $current;
        }, editingPostId: $socialPost->id, compressed: $compressed);
        if ($compressed && $request->expectsJson()) {
            return response()->json(['id' => $post->id, 'photos' => $post->galleryPhotos()]);
        }

        return back();
    }

    public function destroy(Request $request, SocialPost $socialPost): RedirectResponse
    {
        abort_unless($socialPost->user_id === $request->user()->id && ! $socialPost->daily_dose_date, 403);

        $socialPost->delete();

        return back();
    }

    private function compressedMasters(Request $request): bool
    {
        $workflow = $request->header('X-Akonni-Image-Workflow');
        if ($workflow === null) {
            return false;
        }
        abort_unless($workflow === 'master-v1', 422, 'Unsupported image workflow.');
        abort_unless($request->header('X-Akonni-Post-User') === (string) $request->user()->id,
            403, 'Account changed.', ['X-Akonni-Account-Changed' => '1']);

        return true;
    }
}
