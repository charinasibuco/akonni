<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Rules\ProfileBio;
use App\Services\AvatarVariants;
use App\Services\ImageLifecycle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ProfileSettingsController extends Controller
{
    private const AVATAR_RULES = ['bail', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120', 'dimensions:max_width=8192,max_height=8192'];

    public function updateVisitSharing(Request $request): RedirectResponse
    {
        $request->validate(['share_profile_visits' => ['required', 'boolean']]);

        $user = $request->user();
        $user->forceFill([
            'share_profile_visits_from' => $request->boolean('share_profile_visits') ? ($user->share_profile_visits_from ?? now()) : null,
        ])->save();

        return back();
    }

    public function updateAvatar(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'avatar' => ['required', ...self::AVATAR_RULES],
            'avatar_original' => ['sometimes', 'required', ...self::AVATAR_RULES],
            'avatar_version' => ['sometimes', 'required', 'string', 'size:12', 'alpha_num:ascii', 'prohibits:avatar_original'],
            'avatar_crop' => ['sometimes', 'required', 'array:x,y,zoom', 'required_array_keys:x,y,zoom'],
            'avatar_crop.x' => ['numeric', 'between:0,100'],
            'avatar_crop.y' => ['numeric', 'between:0,100'],
            'avatar_crop.zoom' => ['numeric', 'between:1,3'],
        ]);
        $this->saveProfile($request->user(), $validated);

        return back();
    }

    public function updateCover(Request $request, User $user): RedirectResponse
    {
        abort_unless($request->user()->is($user), 403);

        $oldPath = $user->profile_cover['path'] ?? null;
        $data = $request->validate([
            'source' => ['required', 'string', Rule::in(['default', 'upload', ...array_keys(User::COVER_IMAGES)])],
            'image' => [
                'prohibited_unless:source,upload',
                Rule::requiredIf(! $oldPath && $request->input('source') === 'upload'),
                'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120',
            ],
            'x' => ['required', 'integer', 'between:0,100'],
            'y' => ['required', 'integer', 'between:0,100'],
            'zoom' => ['sometimes', 'numeric', 'between:1,3'],
            'fit' => ['sometimes', Rule::in(['contain', 'cover'])],
        ]);

        $path = $data['source'] === 'upload' ? $oldPath : null;
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('profiles/covers');
            if (! $path) {
                throw ValidationException::withMessages(['image' => 'The cover could not be saved. Please try again.']);
            }
        }

        $user->profile_cover = [
            'source' => $data['source'],
            'path' => $path,
            'x' => (int) $data['x'],
            'y' => (int) $data['y'],
            'zoom' => (float) ($data['zoom'] ?? (
                $data['source'] === ($user->profile_cover['source'] ?? 'default') && ! $request->hasFile('image')
                    ? ($user->profile_cover['zoom'] ?? 1)
                    : 1
            )),
            'fit' => $data['source'] === 'upload'
                ? ($data['fit'] ?? $user->profile_cover['fit'] ?? 'contain')
                : 'cover',
        ];
        $user->save();

        if ($oldPath && $oldPath !== $path) {
            Storage::disk()->delete($oldPath);
        }

        return back();
    }

    public function edit(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('social/profile-settings', [
            'profile' => [
                'name' => $user->name,
                'username' => $user->username,
                'bio' => $user->bio,
                'location' => $user->location,
                'avatarUrl' => $user->avatarUrl(),
                'avatarCrop' => $user->avatar_crop,
                'isPrivate' => $user->profile_is_private,
                'showOnlineStatus' => $user->show_online_status,
                'allowProfileVisits' => $user->allow_profile_visits,
                'showProfileVisits' => $user->show_profile_visits,
            ],
        ]);
    }

    public function updateAbout(Request $request): RedirectResponse
    {
        $request->user()->update($request->validate([
            'bio' => ['bail', 'present', 'nullable', 'string', new ProfileBio],
            'location' => ['present', 'nullable', 'string', 'max:120'],
        ]));

        return back();
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'username' => [
                'required',
                'string',
                'alpha_dash:ascii',
                'min:3',
                'max:30',
                Rule::unique('users', 'username')->ignore($user->id),
            ],
            'bio' => ['bail', 'nullable', 'string', new ProfileBio],
            'location' => ['nullable', 'string', 'max:120'],
            'profile_is_private' => ['required', 'boolean'],
            'show_online_status' => ['required', 'boolean'],
            'allow_profile_visits' => ['required', 'boolean'],
            'show_profile_visits' => ['required', 'boolean'],
            'avatar' => ['nullable', ...self::AVATAR_RULES],
        ]);

        $this->saveProfile($user, $validated);
        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile saved.')]);

        return to_route('profile-settings.edit');
    }

    /** @return array<int, string> */
    private function processAvatar(UploadedFile $file, string $field): array
    {
        try {
            $bytes = $file->get();
            if ($bytes === false) {
                throw new \InvalidArgumentException('Unable to read the uploaded picture.');
            }

            return AvatarVariants::generate($bytes, $field === 'avatar_original');
        } catch (\InvalidArgumentException $exception) {
            throw ValidationException::withMessages([$field => $exception->getMessage()]);
        } catch (Throwable $exception) {
            report($exception);

            throw ValidationException::withMessages([$field => 'The picture could not be processed. Please try again.']);
        }
    }

    /** @param array<string, mixed> $validated */
    private function saveProfile(User $user, array $validated): void
    {
        $avatar = $validated['avatar'] ?? null;
        $original = $validated['avatar_original'] ?? null;
        $version = $validated['avatar_version'] ?? null;
        $crop = isset($validated['avatar_crop']) ? array_map(floatval(...), $validated['avatar_crop']) : null;
        unset($validated['avatar'], $validated['avatar_original'], $validated['avatar_version'], $validated['avatar_crop']);
        if (! $avatar) {
            $user->fill($validated)->save();

            return;
        }

        $variants = $this->processAvatar($avatar, 'avatar');
        if ($original) {
            $this->processAvatar($original, 'avatar_original');
        }

        $stored = [];
        try {
            foreach (array_filter(['avatar_path' => $avatar, 'avatar_original_path' => $original]) as $field => $image) {
                $path = $image->store('profiles/avatars');
                if (! is_string($path)) {
                    throw ValidationException::withMessages([
                        'avatar' => 'The uploaded image could not be saved. Please try again.',
                    ]);
                }
                $stored[$field] = $path;
            }

            $paths = AvatarVariants::paths($user->id, $stored['avatar_path']);
            foreach ($variants as $size => $bytes) {
                $stored[] = $paths[$size];
                if (! Storage::disk()->put($paths[$size], $bytes)) {
                    throw ValidationException::withMessages(['avatar' => 'The picture could not be saved. Please try again.']);
                }
            }

            $previous = DB::transaction(function () use ($user, $validated, $stored, $version, $crop): array {
                $record = User::query()->lockForUpdate()->findOrFail($user->id);
                if ($version !== null && $version !== $record->avatarVersion()) {
                    throw ValidationException::withMessages([
                        'avatar' => 'Your profile picture changed. Reopen the editor to adjust the latest picture.',
                    ]);
                }
                $originalPath = $version !== null
                    ? $record->avatar_original_path ?? $record->avatar_path
                    : ($stored['avatar_original_path'] ?? null);
                $previous = array_filter(
                    [$record->avatar_path, $record->avatar_original_path],
                    fn (?string $path): bool => $path !== null && $path !== $originalPath,
                );
                if ($record->avatar_path) {
                    $previous = [...$previous, ...AvatarVariants::paths($record->id, $record->avatar_path)];
                }
                $record->fill($validated)->forceFill([
                    'avatar_path' => $stored['avatar_path'],
                    'avatar_original_path' => $originalPath,
                    'avatar_crop' => $crop,
                ])->saveOrFail();

                return $previous;
            });
        } catch (Throwable $exception) {
            // A failed acknowledgement can follow a successful commit. Check the
            // locked writer record before releasing any newly uploaded files.
            ImageLifecycle::release(array_values($stored), userId: $user->id);
            if ($exception instanceof \ValueError) {
                report($exception);

                throw ValidationException::withMessages([
                    'avatar' => 'The uploaded image could not be read. Please try uploading it again.',
                ]);
            }
            throw $exception;
        }

        DB::afterCommit(fn () => ImageLifecycle::release($previous, userId: $user->id));
    }
}
