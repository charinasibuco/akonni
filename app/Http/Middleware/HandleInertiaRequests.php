<?php

namespace App\Http\Middleware;

use App\Services\FriendDirectory;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Middleware;
use Laravel\Fortify\Features;
use Symfony\Component\HttpFoundation\Response;

class HandleInertiaRequests extends Middleware
{
    public function __construct(private FriendDirectory $friends) {}

    public function handle(Request $request, Closure $next): Response
    {
        $viewer = $request->user()?->id;
        $historyViewer = $request->header('X-Akonni-History-User');
        if ($historyViewer !== null && (string) ($viewer ?? 0) !== $historyViewer) {
            if ($viewer === null) {
                return response()->json(['message' => 'Sign in again.'], 401);
            }

            return response()->json(['message' => 'Account changed.'], 403)
                ->header('X-Akonni-Account-Changed', '1');
        }

        Inertia::encryptHistory($viewer !== null);
        if ($viewer !== null && Auth::guard('web')->viaRemember()) {
            Inertia::clearHistory();
        }

        if ($request->user()?->needsInvitationVerification() && ! $request->routeIs('registration-verification.*', 'logout', 'profile.destroy')) {
            if ($request->isMethod('GET') && ! $request->expectsJson() && ! $request->hasHeader('X-Akonni-History-User')) {
                return to_route('registration-verification.show');
            }

            return response()->json(['message' => 'Verify your email address first.'], 403)
                ->header('Cache-Control', 'private, no-store');
        }

        // A tab can outlive the account that opened it.
        $expectedUser = match (true) {
            $request->routeIs('messages.index', 'messages.show', 'notifications.counts', 'friends.presence') => $request->header('X-Akonni-Poll-User'),
            $request->routeIs('messages.store', 'messages.update', 'messages.destroy', 'messages.react') => $request->header('X-Akonni-Message-User'),
            $request->routeIs('dashboard', 'profiles.show') => $request->header('X-Akonni-Post-User'),
            default => null,
        };
        if ($expectedUser !== null && (string) $request->user()?->id !== $expectedUser) {
            return response()->json(['message' => 'Account changed.'], 403)
                ->header('X-Akonni-Account-Changed', '1');
        }

        // Verify a returning tab without loading counts or marking messages as read.
        if ($expectedUser !== null && $request->isMethod('HEAD') && $request->routeIs('notifications.counts')) {
            return response()->noContent()->header('Cache-Control', 'private, no-store');
        }

        if ($viewer !== null && $this->needsReactionUpgrade($request)) {
            return response()->json([
                'message' => 'This tab needs an update. Open AkonNi in a new tab to keep your draft here.',
            ], 409)->header('X-Akonni-Reaction-Upgrade', '1')
                ->header('Cache-Control', 'private, no-store');
        }

        $response = parent::handle($request, $next);

        // Fortify and account deletion invalidate the old session before redirecting.
        if ($request->routeIs('login.store', 'two-factor.login.store', 'register.store', 'logout', 'profile.destroy')
            && $viewer !== $request->user()?->id) {
            Inertia::clearHistory();
        }

        return $response;
    }

    private function needsReactionUpgrade(Request $request): bool
    {
        if (! $request->routeIs(
            'dashboard', 'profiles.show', 'profiles.preview', 'messages.show',
            'posts.reactors', 'posts.react', 'posts.comments.*', 'messages.react',
            'testimonials.react', 'slam-book.entries.react',
        )) {
            return false;
        }

        if ($request->header('X-Akonni-Reaction-Version') === '1') {
            return false;
        }

        // Full HTML visits boot the current bundle. Never redirect a background request
        // or a mutation to a new document, which would discard the caller's draft.
        return ! $request->isMethod('GET')
            || $request->routeIs('posts.reactors', 'posts.comments.*')
            || $request->ajax()
            || $request->expectsJson()
            || $request->header('Sec-Fetch-Dest') === 'empty'
            || $request->hasHeader('X-Inertia')
            || $request->hasHeader('X-Akonni-Reaction-Version')
            || $request->hasHeader('X-Akonni-History-User')
            || $request->hasHeader('X-Akonni-Poll-User')
            || $request->hasHeader('X-Akonni-Post-User');
    }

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
            'dashboard' => 'home',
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
            'expandedReactionsEnabled' => config('reactions.expanded_enabled'),
            'canRegister' => config('fortify.registration_enabled') && Features::enabled(Features::registration()),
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
            'slamBookEnabled' => (bool) config('slam-book.enabled'),
            'profilePanel' => fn () => $section && $user ? [
                'section' => $section,
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'avatarUrl' => $user->avatarUrl(),
                'avatarCrop' => $user->avatar_crop,
                'online' => $user->show_online_status,
                ...($section === 'home' ? [] : [
                    'cover' => $user->profileCover(),
                    'coverImages' => $user::COVER_IMAGES,
                    'bio' => $user->bio,
                    'location' => $user->location,
                    'onlineFriends' => $this->friends->online($this->friends->friendIds($user), 5),
                ]),
            ] : null,
            'activeTheme' => fn () => $request->routeIs('profiles.show', 'profiles.preview') ? null : $user?->profileThemes()
                ->where('is_active', true)
                ->select('id', 'name', 'styles')
                ->when($section === 'home', fn ($query) => $query->withCount('lovers'))
                ->first()
                ?->only($section === 'home' ? ['id', 'name', 'styles', 'lovers_count'] : ['id', 'name', 'styles']),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'currentTeam' => fn () => $user?->currentTeam ? $user->toUserTeam($user->currentTeam) : null,
            'teams' => fn () => $user?->toUserTeams(includeCurrent: true) ?? [],
        ];
    }
}
