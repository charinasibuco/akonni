import { edit as socialProfileEdit } from '@/routes/profile-settings';
import { index as musicIndex } from '@/routes/music';
import MemberAvatar from '@/components/member-avatar';
import ProfileCover from '@/components/profile-cover';
import { index as friendsIndex } from '@/routes/friends';
import MessageSoundSwitch from '@/components/message-sound-switch';
import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    ChevronDown,
    Home,
    Image,
    MessageCircle,
    Menu,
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
import { useInbox } from '@/hooks/use-inbox';
import { useInitials } from '@/hooks/use-initials';
import { useProfilePreview } from '@/hooks/use-profile-preview';
import { useProfileMotion } from '@/hooks/use-profile-motion';
import { backgroundMotion, getProfileThemeStyle } from '@/lib/profile-theme';
import { dashboard, logout } from '@/routes';
import { index as albumsIndex } from '@/routes/albums';
import { index as messagesIndex } from '@/routes/messages';
import { index as notificationsIndex } from '@/routes/notifications';
import { edit as profileEdit } from '@/routes/profile';
import { index as teamsIndex } from '@/routes/teams';
import type { AppLayoutProps } from '@/types';

export default function MyVibeLayout({ children }: AppLayoutProps) {
    const page = usePage<{
        profile?: ProfileIdentity & {
            theme?: Record<string, string | number | null>;
            testimonials: unknown[];
            playlists: unknown[];
        };
        profilePanel?: ProfilePanel | null;
        onlineFriends?: ProfilePanel['onlineFriends'];
        isOwner?: boolean;
        friendshipId?: number | null;
        pendingFriendRequest?: { requestId: number; incoming: boolean } | null;
        threads?: { unread: number }[];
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
    const inAccountSettings = inSection('/settings');
    const isProfilePage = page.component === 'profiles/show';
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
            : profilePanel;
    const previewing = isProfilePage && page.props.previewing === true;
    const { inbox } = useInbox(
        previewing ? undefined : user?.id,
        page.props,
        page.component === 'social/messages'
            ? page.props.threads?.reduce(
                  (sum, thread) => sum + thread.unread,
                  0,
              )
            : undefined,
    );

    const draft = useProfilePreview(previewing);
    const playback = useProfileMotion();
    const selected = isProfilePage
        ? (draft?.styles ?? profile?.theme)
        : page.props.activeTheme?.styles;
    const motion = backgroundMotion(isProfilePage ? selected : null);
    const paused = previewing ? (draft?.paused ?? true) : playback.paused;
    const theme = getProfileThemeStyle(selected ?? (panel ? {} : null));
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
            unread: inbox?.notifications,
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
                                  editingProfile ||
                                  inAccountSettings ||
                                  inSection(albumsIndex.url()) ||
                                  inSection(musicIndex.url()),
                          }
                        : link,
                ),
        ),
    ];
    const mobileNavigation = Boolean(user && !previewing);

    return (
        <div
            style={theme}
            className={`${mobileNavigation ? 'akonni-mobile-layout ' : ''}${previewing ? 'akonni-preview-layout ' : ''}min-h-screen bg-[#f7f5ff] text-[#20213d]${selected ? ' myvibe-site-theme' : ''}${panel ? ' myvibe-profile-layout' : ''}${isEditorPage ? ' myvibe-editor-layout' : ''}`}
        >
            <a
                inert={previewing}
                href="#main-content"
                className="sr-only z-50 rounded-md bg-white p-3 text-indigo-900 focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
            >
                Skip to content
            </a>
            <header className="myvibe-site-header" inert={previewing}>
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
                                aria-label="Account and page menu"
                                data-active={
                                    editingProfile ||
                                    inAccountSettings ||
                                    undefined
                                }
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
                                <Menu
                                    className="akonni-account-hamburger"
                                    size={23}
                                    aria-hidden="true"
                                />
                            </summary>
                            <div className="myvibe-account-dropdown">
                                {[
                                    {
                                        href: notificationsIndex(),
                                        name: 'Notifications',
                                        Icon: Bell,
                                        count: inbox?.notifications ?? 0,
                                    },
                                    {
                                        href: messagesIndex(),
                                        name: 'Messages',
                                        Icon: MessageCircle,
                                        count: inbox?.messages ?? 0,
                                    },
                                ].map(({ href, name, Icon, count }) => (
                                    <Link
                                        key={name}
                                        className="akonni-mobile-only"
                                        href={href}
                                        aria-current={
                                            path === href.url
                                                ? 'page'
                                                : inSection(href.url)
                                                  ? 'location'
                                                  : undefined
                                        }
                                    >
                                        <Icon size={16} aria-hidden="true" />
                                        {name}
                                        <span className="myvibe-menu-count">
                                            {count > 99 ? '99+' : count}
                                            <span className="sr-only">
                                                {' '}
                                                unread
                                            </span>
                                        </span>
                                    </Link>
                                ))}
                                <Link
                                    href={socialProfileEdit()}
                                    aria-current={
                                        editingProfile ? 'page' : undefined
                                    }
                                >
                                    <UserRound size={16} aria-hidden="true" />{' '}
                                    Edit profile
                                </Link>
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
                                <Link
                                    href={teamsIndex()}
                                    className="akonni-desktop-only"
                                    aria-current={
                                        inSection(teamsIndex.url())
                                            ? path === teamsIndex.url()
                                                ? 'page'
                                                : 'location'
                                            : undefined
                                    }
                                >
                                    <Users size={16} aria-hidden="true" /> Teams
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
                            <Link
                                href="/register"
                                className="rounded-full bg-[#ffcf70] px-4 py-2 text-sm font-bold text-[#292550]"
                            >
                                Join AkonNi
                            </Link>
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
                        <div className="myvibe-profile-content myvibe-profile-arrangement mx-auto">
                            {!isProfilePage && profilePanel?.cover && (
                                <div className="myvibe-profile-hero akonni-shared-cover">
                                    <ProfileCover
                                        key={profilePanel.id}
                                        saved={profilePanel.cover}
                                        bio={profilePanel.bio ?? null}
                                        location={profilePanel.location ?? null}
                                        username={profilePanel.username}
                                        images={profilePanel.coverImages ?? {}}
                                        isOwner
                                    />
                                </div>
                            )}
                            <ProfileSidebar
                                key={panel.id}
                                profile={panel}
                                motion={
                                    motion.motion_effect !== 'none'
                                        ? { paused, toggle: playback.toggle }
                                        : undefined
                                }
                                isOwner={isProfilePage ? !!isOwner : true}
                                visitorActions={
                                    isProfilePage && !isOwner
                                        ? {
                                              friendshipId:
                                                  page.props.friendshipId,
                                              pending:
                                                  page.props
                                                      .pendingFriendRequest,
                                          }
                                        : undefined
                                }
                            />
                            {children}
                        </div>
                    </div>
                ) : (
                    children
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
}
