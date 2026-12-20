<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Rules\ProfileBio;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileSettingsController extends Controller
{
    private const AVATAR_RULES = ['image', 'mimes:jpg,jpeg,png,webp,gif', 'max:5120'];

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
        $validated = $request->validate(['avatar' => ['required', ...self::AVATAR_RULES]]);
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

    /** @param array<string, mixed> $validated */
    private function saveProfile(User $user, array $validated): void
    {
        $avatar = $validated['avatar'] ?? null;
        unset($validated['avatar']);
        $oldAvatarPath = $user->avatar_path;

        if ($avatar) {
            try {
                $avatarPath = $avatar->store('profiles/avatars');
            } catch (\ValueError $exception) {
                report($exception);

                throw ValidationException::withMessages([
                    'avatar' => 'The uploaded image could not be read. Please try uploading it again.',
                ]);
            }

            if (! is_string($avatarPath)) {
                throw ValidationException::withMessages([
                    'avatar' => 'The uploaded image could not be saved. Please try again.',
                ]);
            }

            $validated['avatar_path'] = $avatarPath;
        }

        $user->fill($validated)->save();

        if ($avatar && $oldAvatarPath) {
            Storage::disk()->delete($oldAvatarPath);
        }

    }
}
