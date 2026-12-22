<?php

namespace App\Http\Middleware;

use App\Models\Testimonial;
use App\Services\FriendDirectory;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    public function __construct(private FriendDirectory $friends) {}

    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $uploadLimit = ini_parse_quantity((string) ini_get('upload_max_filesize'));
        $requestLimit = ini_parse_quantity((string) ini_get('post_max_size'));
        $postPhotoLimit = $requestLimit > 0
            ? max(0, min(6 * 1024 * 1024, $requestLimit - 64 * 1024))
            : 6 * 1024 * 1024;
        $photoLimit = $uploadLimit > 0 ? min($uploadLimit, $postPhotoLimit) : $postPhotoLimit;
        $section = match ($request->route()?->getName()) {
            'notifications.index' => 'notifications',
            'friends.index' => 'profile-friends',
            'messages.index', 'messages.show' => 'messages',
            'albums.index' => 'profile-media',
            'music.index' => 'profile-music',
            'profile-settings.edit', 'profile.edit', 'security.edit', 'appearance.edit', 'teams.index', 'teams.edit' => 'settings',
            'moderation.reports.index', 'themes.show' => 'other',
            default => null,
        };

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'photoLimits' => [
                'profile' => min(5 * 1024 * 1024, $photoLimit),
                'attachment' => min(2 * 1024 * 1024, $photoLimit),
                'postTotal' => $postPhotoLimit,
            ],
            'auth' => [
                'user' => $user,
                'avatarUrl' => $user?->avatarUrl(),
                'sharesProfileVisits' => $user?->share_profile_visits_from !== null,
                'showsProfileVisits' => $user?->show_profile_visits ?? false,
            ],
            'profilePanel' => fn () => $section && $user ? [
                'section' => $section,
                'cover' => $user->profileCover(),
                'coverImages' => $user::COVER_IMAGES,
                'bio' => $user->bio,
                'location' => $user->location,
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'avatarUrl' => $user->avatarUrl(),
                'avatarCrop' => $user->avatar_crop,
                'online' => $user->show_online_status,
                'hasTestimonials' => Testimonial::query()->where('profile_user_id', $user->id)
                    ->whereIn('status', ['approved', 'pending'])->exists(),
                'onlineFriends' => $this->friends->online($this->friends->friendIds($user), 5),
            ] : null,
            'activeTheme' => fn () => $request->routeIs('profiles.show', 'profiles.preview') ? null : $user?->profileThemes()
                ->where('is_active', true)
                ->first(['id', 'name', 'styles'])
                ?->only(['id', 'name', 'styles']),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'currentTeam' => fn () => $user?->currentTeam ? $user->toUserTeam($user->currentTeam) : null,
            'teams' => fn () => $user?->toUserTeams(includeCurrent: true) ?? [],
        ];
    }
}
