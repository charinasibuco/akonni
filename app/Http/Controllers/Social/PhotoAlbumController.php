<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\User;
use App\Services\ImageLifecycle;
use App\Services\ProfileAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PhotoAlbumController extends Controller
{
    public function covers(Request $request, User $user, ProfileAccess $access): JsonResponse
    {
        $viewer = $request->user();
        abort_unless($access->canViewProfile($user, $viewer), 404);

        $data = $request->validate(['after' => ['required', 'integer', 'min:1']]);

        return response()->json(PhotoAlbum::coverPage($user, $viewer, ! $viewer->is($user) && $user->isFriendWith($viewer), (int) $data['after']));
    }

    public function uploadChoices(Request $request): JsonResponse
    {
        return response()->json($request->user()->photoAlbums()->latest('id')->get(['id', 'name', 'visibility']));
    }

    public function gallery(Request $request, User $user, PhotoAlbum $photoAlbum, ProfileAccess $access): JsonResponse
    {
        abort_unless($access->canViewContent($user, $photoAlbum->visibility, $request->user()), 404);

        $data = $request->validate(['after' => ['nullable', 'integer', 'min:1']]);
        $photos = $photoAlbum->photos()
            ->when(isset($data['after']), fn ($query) => $query->where('id', '<', $data['after']))
            ->latest('id')
            ->limit(25)
            ->get(['id', 'caption', 'user_id', 'image_variants']);

        $page = $photos->take(24);

        return response()->json([
            'items' => $page->map(fn (ProfilePhoto $photo): array => $photo->galleryItem()),
            'next' => $photos->count() > 24 ? $page->last()->id : null,
        ]);
    }

    public function index(Request $request): Response
    {
        return Inertia::render('social/photos', [
            'albums' => $request->user()->photoAlbums()
                ->with('photos')
                ->withCount('photos')
                ->latest('id')
                ->get()
                ->map(fn (PhotoAlbum $album): array => [
                    'id' => $album->id,
                    'name' => $album->name,
                    'description' => $album->description,
                    'visibility' => $album->visibility,
                    'photoCount' => $album->photos_count,
                    'photos' => $album->photos->map(fn (ProfilePhoto $photo): array => [
                        'id' => $photo->id,
                        'caption' => $photo->caption,
                        'url' => $photo->displayUrl('cover'),
                    ]),
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:1000'],
            'visibility' => ['required', 'in:public,friends,private'],
        ]);

        $request->user()->photoAlbums()->create($validated);

        return back();
    }

    public function storePhoto(Request $request, PhotoAlbum $photoAlbum): RedirectResponse
    {
        abort_unless($photoAlbum->user_id === $request->user()->id, 403);
        $validated = $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'],
            'caption' => ['nullable', 'string', 'max:180'],
        ]);
        try {
            $path = $validated['photo']->store('profiles/albums/'.$request->user()->id);
        } catch (\ValueError $exception) {
            report($exception);

            throw ValidationException::withMessages([
                'photo' => 'The uploaded photo could not be read. Please try uploading it again.',
            ]);
        }

        if (! is_string($path)) {
            throw ValidationException::withMessages([
                'photo' => 'The uploaded photo could not be saved. Please try again.',
            ]);
        }

        $photoAlbum->photos()->create([
            'user_id' => $request->user()->id,
            'path' => $path,
            'caption' => $validated['caption'] ?? null,
        ]);

        return back();
    }

    public function destroy(Request $request, PhotoAlbum $photoAlbum): RedirectResponse
    {
        abort_unless($photoAlbum->user_id === $request->user()->id, 403);

        DB::transaction(function () use ($photoAlbum): void {
            $album = PhotoAlbum::query()->lockForUpdate()->findOrFail($photoAlbum->id);
            $paths = $album->photos()->lockForUpdate()->get(['id', 'user_id', 'path', 'image_variants'])
                ->flatMap(fn (ProfilePhoto $photo) => $photo->storedImagePaths())->all();
            if ($album->delete()) {
                DB::afterCommit(fn () => ImageLifecycle::release($paths));
            }
        });

        return back();
    }

    public function destroyPhoto(Request $request, ProfilePhoto $profilePhoto): RedirectResponse
    {
        abort_unless($profilePhoto->user_id === $request->user()->id, 403);

        DB::transaction(function () use ($profilePhoto): void {
            $photo = ProfilePhoto::query()->lockForUpdate()->findOrFail($profilePhoto->id);
            if ($photo->delete()) {
                DB::afterCommit(fn () => ImageLifecycle::release($photo->storedImagePaths()));
            }
        });

        return back();
    }
}
