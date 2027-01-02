import { edit as socialProfileEdit } from '@/routes/profile-settings';
import { index as musicIndex } from '@/routes/music';
import MemberAvatar from '@/components/member-avatar';
import { PostUploadProvider } from '@/components/post-upload-provider';
import { index as friendsIndex } from '@/routes/friends';
import MessageSoundSwitch from '@/components/message-sound-switch';
import { Link, usePage } from '@inertiajs/react';
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';
import { recoverPrivatePage, recoveryCard } from '@/lib/history-privacy';
import {
    Bell,
    ChevronDown,
    Home,
    Image,
    MessageCircle,
    LogOut,
    Settings,
    UserRound,
    Users,
} from 'lucide-react';
import AkonNiLogo from '@/components/myvibe-logo';
import PeopleSearch from '@/components/people-search';
import ProfileSidebar, {
    type ProfileIdentity,
    type ProfilePanel,
} from '@/components/profile-sidebar';
import ProfileWallpaper from '@/components/profile-wallpaper';
import {
    ProfileSoundtrackContext,
    ProfileSoundtrackDock,
    type Soundtrack,
} from '@/components/soundtrack-player';
import { selectProfileSection } from '@/lib/profile-sections';
import { useInbox } from '@/hooks/use-inbox';
import { useMessageSound } from '@/hooks/use-message-sound';
import {
    PollingContext,
    usePollingActivity,
} from '@/hooks/use-polling-activity';
import { useIsDesktop } from '@/hooks/use-mobile';
import { useInitials } from '@/hooks/use-initials';
import { useProfilePreview } from '@/hooks/use-profile-preview';
import { useProfileMotion } from '@/hooks/use-profile-motion';
import { backgroundMotion, getProfileThemeStyle } from '@/lib/profile-theme';
import { dashboard, login, logout, register } from '@/routes';
import { index as albumsIndex } from '@/routes/albums';
import { index as messagesIndex } from '@/routes/messages';
import { index as notificationsIndex } from '@/routes/notifications';
import { edit as profileEdit } from '@/routes/profile';
import type { AppLayoutProps } from '@/types';

function subscribeRecovery(listener: () => void) {
    window.addEventListener('akonni:recovery', listener);
    return () => window.removeEventListener('akonni:recovery', listener);
}

function SessionRecovery({
    activity,
    sessionIssue,
}: ReturnType<typeof usePollingActivity>) {
    const recovery = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        if (!sessionIssue || !recovery.current) return;
        const home = { href: login.url(), label: 'Go to Home' };
        let card: HTMLElement;
        if (sessionIssue === 'expired') {
            card = recoveryCard(
                undefined,
                [{ href: login.url(), label: 'Sign in again (new tab)' }],
                ['Your session expired.', 'Sign in again to continue.'],
            );
            const link = card.querySelector('a')!;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            const resume = document.createElement('button');
            resume.type = 'button';
            resume.textContent = 'Continue after signing in';
            resume.onclick = () =>
                activity && recoverPrivatePage(activity.resumeVerifiedSession);
            link.after(resume);
        } else if (sessionIssue === 'changed') {
            card = recoveryCard(
                undefined,
                [home],
                [
                    'Your account has changed.',
                    'Open Home to continue with your current account.',
                ],
            );
        } else if (sessionIssue === 'checking') {
            card = recoveryCard(
                undefined,
                [],
                ['Checking your account…', 'Please wait a moment.'],
            );
        } else {
            card = recoveryCard(
                undefined,
                [{ href: window.location.href, label: 'Try again' }, home],
                [
                    'Access could not be verified.',
                    'Try opening this page again or return Home.',
                ],
            );
        }
        recovery.current.replaceChildren(card);
        document.title = 'AkonNi';
        return () => card.remove();
    }, [activity, sessionIssue]);
    return <div ref={recovery} role="status" />;
}

export default function MyVibeLayout({ children }: AppLayoutProps) {
    const header = useRef<HTMLElement>(null);
    useEffect(() => {
        const element = header.current;
        if (!element) return;
        const root = document.documentElement;
        const observer = new ResizeObserver(() => {
            root.style.setProperty(
                '--site-header-height',
                `${element.offsetHeight}px`,
            );
        });
        observer.observe(element);
        return () => {
            observer.disconnect();
            root.style.removeProperty('--site-header-height');
        };
    }, []);

    const page = usePage<{
        profile?: ProfileIdentity & {
            theme?: Record<string, string | number | null>;
            testimonials: unknown[];
            bulletins: unknown[];
            playlists: unknown[];
            soundtrack?: Soundtrack | null;
        };
        soundtrack?: Soundtrack | null;
        profilePanel?: ProfilePanel | null;
        onlineFriends?: ProfilePanel['onlineFriends'];
        isOwner?: boolean;
        friendshipId?: number | null;
        pendingFriendRequest?: { requestId: number; incoming: boolean } | null;
        themeLove?: { count: number; loved: boolean; canReact: boolean };
        featuredFriends?: unknown[];
    }>();
    const { auth, currentTeam } = page.props;
    const initials = useInitials();
    const user = (
        auth as
            | { user?: { id: number; name: string; username?: string } | null }
            | undefined
    )?.user;
    const profileUrl = user?.username ? `/members/${user.username}` : null;
    const home = currentTeam ? dashboard(currentTeam.slug) : '/';
    const homePath = typeof home === 'string' ? home : home.url;
    const path = page.url.split(/[?#]/)[0];
    const inSection = (section: string) =>
        path === section || path.startsWith(section + '/');
    const editingProfile = path === socialProfileEdit.url();
    const inAccountSettings = editingProfile || inSection('/settings');
    const isProfilePage = page.component === 'profiles/show';
    const desktop = useIsDesktop();
    const isHome = page.component === 'dashboard';
    const isEditorPage = page.component === 'social/customize';
    const { profile, profilePanel, onlineFriends, isOwner } = page.props;
    const panel =
        isProfilePage && profile
            ? {
                  ...profile,
                  hasTestimonials: profile.testimonials.length > 0,
                  hasMusic: profile.playlists.length > 0,
                  onlineFriends: onlineFriends ?? [],
              }
            : isHome && !desktop
              ? null
              : profilePanel;
    const previewing = isProfilePage && page.props.previewing === true;
    const userId = previewing ? undefined : user?.id;
    const { activity, sessionIssue } = usePollingActivity(userId);
    const { inbox, unreadNotifications, syncUnreadNotifications } = useInbox(
        userId,
        activity,
    );
    const { muted: soundOff } = useMessageSound(userId);
    const denied = useSyncExternalStore(
        subscribeRecovery,
        () => document.documentElement.hasAttribute('data-recovery'),
        () => false,
    );
    const musicSettings = page.component === 'social/music';
    const ownerId = isProfilePage
        ? profile?.id
        : musicSettings
          ? userId
          : undefined;
    const song = isProfilePage
        ? profile?.soundtrack
        : musicSettings
          ? page.props.soundtrack
          : null;
    const soundtrackKey =
        userId && ownerId && song && !sessionIssue && !denied
            ? JSON.stringify([
                  userId,
                  ownerId,
                  song.playlistId,
                  song.trackId,
                  song.tracks.map((track) => [
                      track.id,
                      track.url,
                      track.youtubeId,
                  ]),
              ])
            : null;
    const previousKey = useRef<string | null>(null);
    const activeKey =
        isProfilePage || previousKey.current === soundtrackKey
            ? soundtrackKey
            : null;
    useLayoutEffect(() => {
        previousKey.current = activeKey;
    }, [activeKey]);
    const [dockChoice, setDockChoice] = useState<{
        key: string;
        expanded: boolean;
    } | null>(null);
    const choice = dockChoice?.key === activeKey ? dockChoice : null;
    if (soundOff && activeKey && choice?.expanded !== false) {
        // Remember the collapse even when the video would normally autoplay.
        setDockChoice({ key: activeKey, expanded: false });
    } else if (dockChoice && !choice) {
        setDockChoice(null);
    }
    const expanded =
        !soundOff &&
        (choice?.expanded ?? (!!song?.tracks[0]?.youtubeId && !!song.autoplay));
    const setExpanded = useCallback(
        (next: boolean) => {
            if (activeKey && !soundOff)
                setDockChoice({ key: activeKey, expanded: next });
        },
        [activeKey, soundOff],
    );

    const draft = useProfilePreview(previewing);
    const playback = useProfileMotion();
    const selected = isProfilePage
        ? (draft?.styles ?? profile?.theme)
        : page.props.activeTheme?.styles;
    const motion = backgroundMotion(isProfilePage ? selected : null);
    const paused = previewing ? (draft?.paused ?? true) : playback.paused;
    const theme = getProfileThemeStyle(selected ?? (panel ? {} : null));
    const homeTheme = page.props.activeTheme;
    const links = [
        {
            label: 'Home',
            href: homePath,
            icon: Home,
            active: path === homePath || path.endsWith('/dashboard'),
        },
        ...(profileUrl
            ? [
                  {
                      label: 'My Profile',
                      href: profileUrl,
                      icon: UserRound,
                      active: path === profileUrl || isEditorPage,
                  },
              ]
            : []),
        {
            label: 'Notifications',
            unread: unreadNotifications,
            href: notificationsIndex.url(),
            icon: Bell,
            active: inSection(notificationsIndex.url()),
        },
        {
            label: 'Messages',
            unread: inbox?.messages,
            href: messagesIndex.url(),
            icon: MessageCircle,
            active: inSection(messagesIndex.url()),
        },
        {
            label: 'Photos',
            href: albumsIndex.url(),
            icon: Image,
            active: path === albumsIndex.url(),
        },
    ];

    const mobileLinks = [
        links[0],
        {
            label: 'Friends',
            href: friendsIndex.url(),
            icon: Users,
            active: inSection(friendsIndex.url()),
            unread: undefined,
        },
        ...['Messages', 'Notifications', 'My Profile'].flatMap((label) =>
            links
                .filter((link) => link.label === label)
                .map((link) =>
                    link.label === 'My Profile'
                        ? {
                              ...link,
                              active:
                                  isProfilePage ||
                                  isEditorPage ||
                                  inSection(albumsIndex.url()) ||
                                  inSection(musicIndex.url()),
                          }
                        : link,
                ),
        ),
    ];
    const mobileNavigation = Boolean(user && !previewing);
    const content = (
        <PollingContext.Provider
            key={userId}
            value={{
                activity,
                inbox,
                sessionIssue,
                unreadNotifications,
                syncUnreadNotifications,
            }}
        >
            <ProfileSoundtrackContext.Provider
                value={{ expanded, setExpanded }}
            >
                {children}
                {activeKey && song && (
                    <ProfileSoundtrackDock
                        key={activeKey}
                        song={song}
                        expanded={expanded}
                        soundOff={soundOff}
                        manuallyOpened={choice?.expanded === true}
                        hasPresence={
                            isProfilePage && !!isOwner && !!onlineFriends
                        }
                        onExpandedChange={setExpanded}
                    />
                )}
            </ProfileSoundtrackContext.Provider>
        </PollingContext.Provider>
    );

    const verifying = !!sessionIssue;
    const recovery = sessionIssue && (
        <SessionRecovery activity={activity} sessionIssue={sessionIssue} />
    );
    if (sessionIssue === 'changed') return recovery;
    const layout = (
        <div
            style={verifying ? { display: 'none' } : theme}
            inert={verifying}
            className={`${mobileNavigation ? 'akonni-mobile-layout ' : ''}${previewing ? 'akonni-preview-layout ' : ''}min-h-screen bg-[#f7f5ff] text-[#20213d]${selected ? ' myvibe-site-theme' : ''}${panel ? ' myvibe-profile-layout' : ''}${isEditorPage ? ' myvibe-editor-layout' : ''}`}
            onClickCapture={(event) => {
                const link =
                    event.target instanceof Element
                        ? event.target.closest<HTMLAnchorElement>(
                              'a[href^="#"]',
                          )
                        : null;
                if (!link?.hash) return;
                if (
                    isProfilePage &&
                    !previewing &&
                    link.hash.startsWith('#profile-') &&
                    event.button === 0 &&
                    !event.ctrlKey &&
                    !event.metaKey &&
                    !event.shiftKey &&
                    !event.altKey &&
                    !link.target &&
                    link.hash !== window.location.hash
                ) {
                    event.preventDefault();
                    selectProfileSection(link.hash);
                    return;
                }
                if (link.hash !== window.location.hash) return;
                const section = document.getElementById(link.hash.slice(1));
                if (
                    !section ||
                    getComputedStyle(section).animationName !==
                        'myvibe-section-jump'
                )
                    return;

                const animation = section.style.animation;
                section.style.animation = 'none';
                void section.offsetHeight;
                section.style.animation = animation;
            }}
        >
            <a
                inert={previewing}
                href="#main-content"
                className="sr-only z-50 rounded-md bg-white p-3 text-indigo-900 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
            >
                Skip to content
            </a>
            <header
                ref={header}
                className="myvibe-site-header"
                inert={previewing}
            >
                <div className="myvibe-site-header-inner">
                    <Link
                        href={home}
                        aria-label="AkonNi home"
                        className="myvibe-site-logo"
                    >
                        <AkonNiLogo
                            className="h-auto w-full"
                            useBrandColors={!selected}
                        />
                    </Link>
                    {user && (
                        <nav
                            aria-label="Main navigation"
                            className="myvibe-site-nav"
                        >
                            {links.map(
                                ({
                                    label,
                                    href,
                                    icon: Icon,
                                    active,
                                    unread,
                                }) => (
                                    <Link
                                        key={label}
                                        href={href}
                                        aria-current={
                                            active ? 'page' : undefined
                                        }
                                    >
                                        <span className="relative">
                                            <Icon
                                                size={18}
                                                aria-hidden="true"
                                            />
                                            {!!unread && (
                                                <span
                                                    className="myvibe-unread"
                                                    aria-hidden="true"
                                                >
                                                    {unread > 99
                                                        ? '99+'
                                                        : unread}
                                                </span>
                                            )}
                                        </span>
                                        <span>{label}</span>
                                        <span
                                            className="sr-only"
                                            aria-live="polite"
                                        >
                                            {unread ? `, ${unread} unread` : ''}
                                        </span>
                                    </Link>
                                ),
                            )}
                        </nav>
                    )}
                    {user && <PeopleSearch key={`people-search:${path}`} />}
                    {user ? (
                        <details
                            key={`account-menu:${path}`}
                            className="myvibe-account-menu"
                        >
                            <summary
                                aria-label="Account menu"
                                data-active={inAccountSettings || undefined}
                            >
                                <span className="myvibe-account-avatar">
                                    {initials(user.name)}
                                    {auth.avatarUrl && (
                                        <img src={auth.avatarUrl} alt="" />
                                    )}
                                </span>
                                <span className="myvibe-account-name">
                                    {user.name}
                                </span>
                                <ChevronDown
                                    className="akonni-account-chevron"
                                    size={16}
                                    aria-hidden="true"
                                />
                            </summary>
                            <div className="myvibe-account-dropdown">
                                <Link
                                    href={profileEdit()}
                                    aria-current={
                                        path === profileEdit.url()
                                            ? 'page'
                                            : inAccountSettings
                                              ? 'location'
                                              : undefined
                                    }
                                >
                                    <Settings size={16} aria-hidden="true" />{' '}
                                    Account settings
                                </Link>
                                <Link href={logout()} method="post" as="button">
                                    <LogOut size={16} aria-hidden="true" /> Sign
                                    out
                                </Link>
                            </div>
                        </details>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link
                                href="/login"
                                className="rounded-full px-3 py-2 text-sm font-semibold"
                            >
                                Sign in
                            </Link>
                            {page.props.canRegister && (
                                <Link
                                    href={register()}
                                    className="rounded-full bg-[#ffcf70] px-4 py-2 text-sm font-bold text-[#292550]"
                                >
                                    Join AkonNi
                                </Link>
                            )}
                        </div>
                    )}
                    {user && <MessageSoundSwitch compact />}
                </div>
            </header>
            <div className="myvibe-welcome-strip">
                <span>Welcome to your corner of the internet</span>
                {currentTeam && (
                    <span className="ml-auto">{currentTeam.name}</span>
                )}
            </div>
            {((isProfilePage && !previewing) || activeKey) && (
                <div
                    id="profile-soundtrack-dock"
                    className="myvibe-theme-scope"
                />
            )}
            <main
                id="main-content"
                className={
                    isEditorPage
                        ? 'myvibe-editor-main'
                        : panel
                          ? 'myvibe-profile-scroll'
                          : `mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8${theme ? ' myvibe-theme-scope myvibe-social-content' : ''}`
                }
                scroll-region={panel ? '' : undefined}
                data-profile-scroll={panel ? '' : undefined}
                tabIndex={previewing ? 0 : undefined}
            >
                {panel ? (
                    <div
                        inert={previewing}
                        className="myvibe-theme-scope myvibe-themed-profile myvibe-profile-canvas"
                    >
                        <ProfileWallpaper motion={motion} paused={paused} />
                        <div
                            className={`myvibe-profile-content myvibe-profile-arrangement mx-auto ${inAccountSettings ? 'myvibe-account-settings' : ''}`}
                        >
                            {!inAccountSettings && (
                                <ProfileSidebar
                                    key={`profile-sidebar:${panel.id}`}
                                    profile={panel}
                                    homeUrl={
                                        user && !previewing
                                            ? homePath
                                            : undefined
                                    }
                                    hasSlamBook={page.props.slamBookEnabled}
                                    motion={
                                        motion.motion_effect !== 'none'
                                            ? {
                                                  paused,
                                                  toggle: playback.toggle,
                                              }
                                            : undefined
                                    }
                                    isOwner={isProfilePage ? !!isOwner : true}
                                    canViewProfileVisitors={
                                        !previewing &&
                                        auth.showsProfileVisits === true &&
                                        (!isProfilePage || !!isOwner)
                                    }
                                    profileVisitCount={
                                        inbox?.profileVisits ?? 0
                                    }
                                    visitorActions={
                                        isProfilePage && !isOwner
                                            ? {
                                                  friendshipId:
                                                      page.props.friendshipId,
                                                  pending:
                                                      page.props
                                                          .pendingFriendRequest,
                                                  recentlyPoked: Boolean(
                                                      page.props.recentlyPoked,
                                                  ),
                                              }
                                            : undefined
                                    }
                                    themeReaction={
                                        isProfilePage
                                            ? (page.props.themeLove ?? null)
                                            : isHome && homeTheme
                                              ? {
                                                    count:
                                                        homeTheme.lovers_count ??
                                                        0,
                                                    loved: false,
                                                    canReact: false,
                                                }
                                              : null
                                    }
                                    extras={
                                        isProfilePage && !previewing
                                            ? {
                                                  bulletinsCount:
                                                      page.props.profile
                                                          ?.bulletins?.length ??
                                                      0,
                                                  featuredFriendsCount:
                                                      page.props.featuredFriends
                                                          ?.length ?? 0,
                                                  soundtrackTitle:
                                                      page.props.profile
                                                          ?.soundtrack
                                                          ?.tracks?.[0]
                                                          ?.title ?? null,
                                                  hasMusic: Boolean(
                                                      page.props.profile
                                                          ?.soundtrack ||
                                                      page.props.profile
                                                          ?.playlists?.length,
                                                  ),
                                              }
                                            : null
                                    }
                                />
                            )}
                            {content}
                        </div>
                    </div>
                ) : (
                    content
                )}
            </main>
            {mobileNavigation && (
                <nav
                    aria-label="Mobile navigation"
                    className="akonni-bottom-nav"
                >
                    {mobileLinks.map(
                        ({ label, href, icon: Icon, active, unread }) => (
                            <Link
                                key={label}
                                href={href}
                                aria-current={
                                    active
                                        ? path === href
                                            ? 'page'
                                            : 'location'
                                        : undefined
                                }
                                className={
                                    label === 'My Profile'
                                        ? 'akonni-bottom-profile'
                                        : undefined
                                }
                            >
                                <span
                                    className={
                                        label === 'My Profile'
                                            ? 'akonni-bottom-avatar'
                                            : 'relative'
                                    }
                                >
                                    {label === 'My Profile' && user ? (
                                        <MemberAvatar
                                            name={user.name}
                                            avatarUrl={auth.avatarUrl}
                                        />
                                    ) : (
                                        <Icon size={21} aria-hidden="true" />
                                    )}
                                    {!!unread && (
                                        <span
                                            className="myvibe-unread"
                                            aria-hidden="true"
                                        >
                                            {unread > 99 ? '99+' : unread}
                                        </span>
                                    )}
                                </span>
                                <span>
                                    {label === 'My Profile' ? 'Profile' : label}
                                </span>
                                {!!unread && (
                                    <span className="sr-only">
                                        , {unread} unread
                                    </span>
                                )}
                            </Link>
                        ),
                    )}
                </nav>
            )}
            {!panel && !isEditorPage && (
                <footer className="mx-auto max-w-7xl px-4 pb-8 text-center text-xs text-indigo-950/45 sm:px-6 lg:px-8">
                    AkonNi is just getting started. Make yourself at home.
                </footer>
            )}
        </div>
    );

    return (
        <PostUploadProvider
            key={user?.id}
            theme={theme}
            userId={user?.id ?? 0}
            username={user?.username ?? ''}
            activity={activity}
            concealed={verifying}
        >
            {recovery}
            {layout}
        </PostUploadProvider>
    );
}
