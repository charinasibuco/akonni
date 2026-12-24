import type { Cover } from '@/components/profile-cover';
import AvatarEditor, {
    fullAvatarUrl,
    type AvatarCrop,
} from '@/components/avatar-editor';
import FriendRequestActions from '@/components/friend-request-actions';
import UnfriendButton from '@/components/unfriend-button';
import { Form, Link } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import {
    Eye,
    Hand,
    Heart,
    Home,
    BookOpenText,
    Images,
    Megaphone,
    Pause,
    Play,
    Mail,
    Settings,
    MessageSquareQuote,
    Music2,
    Palette,
    UserRound,
    Users,
    X,
} from 'lucide-react';
import MobileShortcutsSheet from '@/components/mobile-shortcuts-sheet';
import { profileSectionFromHash } from '@/lib/profile-sections';

import { index as albums } from '@/routes/albums';
import { index as friends, store as addFriend } from '@/routes/friends';
import { index as messages, show as conversation } from '@/routes/messages';
import { index as music } from '@/routes/music';
import { edit } from '@/routes/profile-settings';
import { edit as customize } from '@/routes/profile-themes';

import { poke, show, themeLove } from '@/routes/profiles';

export type ProfileIdentity = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    avatarCrop?: AvatarCrop | null;
    online: boolean;
};
export type ProfilePanel = ProfileIdentity & {
    section?: string;
    cover?: Cover;
    coverImages?: Record<string, string>;
    bio?: string | null;
    location?: string | null;

    hasTestimonials?: boolean;
    hasMusic?: boolean;
    onlineFriends?: {
        id: number;
        name: string;
        avatarUrl: string | null;
        profileUrl: string;
    }[];
};

export function ProfileAvatar({ profile }: { profile: ProfileIdentity }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [opened, setOpened] = useState(false);
    const [failedPhoto, setFailedPhoto] = useState(false);
    const fullPhoto = profile.avatarUrl && fullAvatarUrl(profile.avatarUrl);

    return profile.avatarUrl ? (
        <>
            <button
                type="button"
                aria-label={`View ${profile.name}'s profile picture`}
                aria-haspopup="dialog"
                className="myvibe-avatar-shape block size-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2"
                onClick={() => {
                    setOpened(true);
                    dialog.current?.showModal();
                }}
            >
                <img
                    src={profile.avatarUrl + '&size=profile'}
                    alt=""
                    className="myvibe-profile-avatar"
                />
            </button>
            <dialog
                ref={dialog}
                aria-label={`${profile.name}'s profile picture`}
                className="myvibe-panel m-auto max-h-[92dvh] w-[min(94vw,48rem)] overflow-auto p-3 text-start backdrop:bg-black/70"
                onClose={() => {
                    setOpened(false);
                    setFailedPhoto(false);
                }}
                onClick={(event) => {
                    if (event.target === event.currentTarget)
                        dialog.current?.close();
                }}
            >
                <div className="flex items-center justify-between gap-3 pb-2">
                    <strong className="min-w-0 wrap-anywhere">
                        {profile.name}
                    </strong>
                    <button
                        type="button"
                        autoFocus
                        className="myvibe-secondary grid size-11 shrink-0 place-items-center"
                        aria-label="Close profile picture"
                        onClick={() => dialog.current?.close()}
                    >
                        <X size={20} aria-hidden />
                    </button>
                </div>
                {opened &&
                    (failedPhoto ? (
                        <p role="status">
                            This profile picture couldn’t be loaded.
                        </p>
                    ) : (
                        <img
                            src={fullPhoto ?? profile.avatarUrl}
                            alt={`${profile.name}'s profile picture`}
                            className="mx-auto max-h-[76dvh] max-w-full object-contain"
                            onError={() => setFailedPhoto(true)}
                        />
                    ))}
            </dialog>
        </>
    ) : (
        <div className="myvibe-profile-avatar myvibe-badge" aria-hidden="true">
            {profile.name.slice(0, 1).toUpperCase()}
        </div>
    );
}
export function ProfileStatus({ profile }: { profile: ProfileIdentity }) {
    return (
        profile.online && (
            <p className="myvibe-online">
                <span /> Online now
            </p>
        )
    );
}

export default function ProfileSidebar({
    profile,
    homeUrl,
    hasSlamBook,
    isOwner,
    motion,
    visitorActions,
    themeReaction,
    extras,
    canViewProfileVisitors = false,
    profileVisitCount = 0,
}: {
    profile: ProfilePanel;
    homeUrl?: string;
    hasSlamBook: boolean;
    isOwner: boolean;
    motion?: { paused: boolean; toggle: () => void };
    visitorActions?: {
        friendshipId?: number | null;
        pending?: { requestId: number; incoming: boolean } | null;
        recentlyPoked?: boolean;
    };
    themeReaction?: {
        count: number;
        loved: boolean;
        canReact: boolean;
    } | null;
    extras?: {
        bulletinsCount: number;
        featuredFriendsCount: number;
        soundtrackTitle?: string | null;
        hasMusic: boolean;
    } | null;
    canViewProfileVisitors?: boolean;
    profileVisitCount?: number;
}) {
    const { onlineFriends = [] } = profile;
    const [activeSection, setActiveSection] = useState('profile-top');
    const [expanded, setExpanded] = useState(false);
    const sections = [
        ...(homeUrl
            ? [{ id: 'home', label: 'Home', icon: Home, route: homeUrl }]
            : []),
        {
            id: 'profile-top',
            label: isOwner ? 'My Profile' : 'Profile',
            icon: UserRound,
        },
        ...(isOwner && hasSlamBook
            ? [
                  {
                      id: 'profile-slam-book',
                      label: 'My Slam Book',
                      icon: BookOpenText,
                  },
              ]
            : []),
        {
            id: 'profile-friends',
            label: 'Friends',
            icon: Users,
            route: isOwner ? friends() : undefined,
        },
        ...(isOwner
            ? [
                  {
                      id: 'messages',
                      label: 'Messages',
                      icon: Mail,
                      route: messages(),
                  },
              ]
            : []),
        {
            id: 'profile-media',
            label: isOwner ? 'Photos' : 'Media',
            icon: Images,
            route: isOwner ? albums() : undefined,
        },
        ...(profile.hasTestimonials || isOwner
            ? [
                  {
                      id: 'profile-testimonials',
                      label: 'Friend Notes',
                      icon: MessageSquareQuote,
                  },
              ]
            : []),
        ...(isOwner || profile.hasMusic
            ? [
                  {
                      id: 'profile-music',
                      label: 'Music',
                      icon: Music2,
                      route: isOwner ? music() : undefined,
                  },
              ]
            : []),
        ...(isOwner
            ? [
                  {
                      id: 'settings',
                      label: 'Settings',
                      icon: Settings,
                      route: edit(),
                  },
                  ...(canViewProfileVisitors
                      ? [
                            {
                                id: 'profile-visitors',
                                label: 'Profile visitors',
                                icon: Eye,
                            },
                        ]
                      : []),
                  {
                      id: 'customize',
                      label: 'Customize Profile',
                      icon: Palette,
                      route: customize(),
                  },
              ]
            : []),
    ];

    useEffect(() => {
        if (profile.section) return;
        function syncSection(): void {
            const id = window.location.hash.slice(1);
            setActiveSection(id || 'profile-top');
            if (id.startsWith('profile-')) {
                document.getElementById(id)?.scrollIntoView({ block: 'start' });
            }
        }
        syncSection();
        window.addEventListener('hashchange', syncSection);
        return () => window.removeEventListener('hashchange', syncSection);
    }, [profile.id, profile.section]);

    const activeContent = profileSectionFromHash(activeSection);
    const extrasActive =
        ['music', 'bulletins', 'visitors', 'options'].includes(activeContent) ||
        (isOwner && activeContent === 'friends');
    const visitBadge =
        profileVisitCount > 0 ? (
            <span className="myvibe-unread" aria-hidden="true">
                {profileVisitCount > 99 ? '99+' : profileVisitCount}
            </span>
        ) : null;
    const visitLabel =
        profileVisitCount > 0
            ? `Who viewed my profile, ${profileVisitCount} new visits`
            : 'Who viewed my profile';

    function renderSection(
        { id, label, icon: Icon, route }: (typeof sections)[number],
        showIcon = true,
    ) {
        const content = (
            <>
                {showIcon && <Icon size={19} aria-hidden="true" />} {label}
                {id === 'profile-visitors' && visitBadge}
            </>
        );
        const hash = '#' + id;
        if (route || profile.section) {
            return (
                <Link
                    key={id}
                    href={
                        route ??
                        show.url(profile.username) +
                            (id === 'profile-top' ? '' : hash)
                    }
                    aria-current={profile.section === id ? 'page' : undefined}
                    aria-label={
                        id === 'profile-visitors' ? visitLabel : undefined
                    }
                >
                    {content}
                </Link>
            );
        }
        return (
            <a
                key={id}
                href={hash}
                aria-current={
                    activeSection === id ||
                    (id === 'profile-slam-book' &&
                        activeContent === 'slam-book') ||
                    (showIcon &&
                        id === 'profile-top' &&
                        activeSection === 'profile-updates') ||
                    (!showIcon &&
                        id === 'profile-top' &&
                        (activeContent === 'updates' ||
                            activeContent === 'notes' ||
                            activeContent === 'slam-book')) ||
                    (!showIcon &&
                        id === 'profile-media' &&
                        activeContent === 'photos')
                        ? 'location'
                        : undefined
                }
                aria-label={id === 'profile-visitors' ? visitLabel : undefined}
            >
                {content}
            </a>
        );
    }

    return (
        <aside
            className="myvibe-profile-sidebar"
            data-section-page={!!profile.section || undefined}
        >
            <div
                className="myvibe-panel myvibe-profile-menu"
                data-profile-page={!profile.section || undefined}
            >
                <div className="myvibe-profile-identity">
                    <div className="profile-picture">
                        <ProfileAvatar profile={profile} />
                        {isOwner && (
                            <AvatarEditor
                                savedUrl={profile.avatarUrl}
                                savedCrop={profile.avatarCrop}
                            />
                        )}
                    </div>
                    {!profile.section ? (
                        <h1>{profile.name}</h1>
                    ) : (
                        <h2>{profile.name}</h2>
                    )}
                    <ProfileStatus profile={profile} />
                    <p className="myvibe-muted">@{profile.username}</p>
                    {isOwner && (
                        <div className="akonni-profile-identity-actions">
                            <Link
                                href={customize()}
                                className="myvibe-primary akonni-customize-profile"
                                aria-label="Customize profile"
                                title="Customize profile"
                            >
                                <Palette size={21} aria-hidden="true" />
                            </Link>
                            {canViewProfileVisitors &&
                                (profile.section ? (
                                    <Link
                                        href={`${show.url(profile.username)}#profile-visitors`}
                                        className="myvibe-secondary akonni-profile-visitors"
                                        aria-label={visitLabel}
                                        title="Who viewed my profile"
                                    >
                                        <Eye size={21} aria-hidden="true" />
                                        {visitBadge}
                                    </Link>
                                ) : (
                                    <a
                                        href="#profile-visitors"
                                        className="myvibe-secondary akonni-profile-visitors"
                                        aria-label={visitLabel}
                                        title="Who viewed my profile"
                                    >
                                        <Eye size={21} aria-hidden="true" />
                                        {visitBadge}
                                    </a>
                                ))}
                        </div>
                    )}
                </div>
                {visitorActions && (
                    <div className="myvibe-profile-visitor-actions">
                        {visitorActions.friendshipId ? (
                            <>
                                <Link
                                    href={conversation(profile.id)}
                                    className="myvibe-secondary myvibe-profile-action"
                                >
                                    Message
                                </Link>
                                <UnfriendButton
                                    friendshipId={visitorActions.friendshipId}
                                    name={profile.name}
                                />
                            </>
                        ) : visitorActions.pending ? (
                            <FriendRequestActions {...visitorActions.pending} />
                        ) : (
                            <Form
                                action={addFriend(profile.id)}
                                options={{ preserveScroll: true }}
                            >
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        className="myvibe-primary myvibe-profile-action"
                                        disabled={processing}
                                    >
                                        Add friend
                                    </button>
                                )}
                            </Form>
                        )}
                        <Form
                            action={poke(profile.username)}
                            options={{ preserveScroll: true }}
                        >
                            {({ processing }) => (
                                <button
                                    type="submit"
                                    className="myvibe-secondary myvibe-profile-action inline-flex items-center justify-center gap-1.5"
                                    disabled={
                                        processing ||
                                        visitorActions.recentlyPoked
                                    }
                                >
                                    <Hand size={16} aria-hidden="true" />
                                    {visitorActions.recentlyPoked
                                        ? 'Poked!'
                                        : 'Poke'}
                                </button>
                            )}
                        </Form>
                    </div>
                )}
                {themeReaction && (
                    <div className="mt-2 flex justify-center">
                        {themeReaction.canReact ? (
                            <Form
                                action={themeLove(profile.username)}
                                options={{ preserveScroll: true }}
                            >
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        aria-pressed={themeReaction.loved}
                                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                                            themeReaction.loved
                                                ? 'myvibe-primary'
                                                : 'myvibe-secondary'
                                        }`}
                                    >
                                        <Heart
                                            size={14}
                                            aria-hidden="true"
                                            fill={
                                                themeReaction.loved
                                                    ? 'currentColor'
                                                    : 'none'
                                            }
                                        />
                                        <span>
                                            {themeReaction.loved
                                                ? 'Loved this theme'
                                                : 'Love this theme'}
                                        </span>
                                        <span className="tabular-nums opacity-80">
                                            {themeReaction.count}
                                        </span>
                                    </button>
                                )}
                            </Form>
                        ) : (
                            themeReaction.count > 0 && (
                                <p className="myvibe-muted inline-flex items-center gap-1 text-xs font-semibold">
                                    <Heart
                                        size={13}
                                        aria-hidden="true"
                                        fill="currentColor"
                                    />
                                    <span className="tabular-nums">
                                        {themeReaction.count}{' '}
                                        {themeReaction.count === 1
                                            ? 'person loves'
                                            : 'people love'}{' '}
                                        your theme
                                    </span>
                                </p>
                            )
                        )}
                    </div>
                )}
                <nav
                    aria-label="Profile navigation"
                    className="myvibe-profile-side-nav"
                >
                    {sections.map((section) => renderSection(section))}
                </nav>
                <nav
                    aria-label="Profile sections"
                    className="akonni-profile-tabs"
                >
                    {sections
                        .filter(({ id }) =>
                            [
                                'profile-top',
                                'profile-friends',
                                'profile-media',
                            ].includes(id),
                        )
                        .map((section) => renderSection(section, false))}
                    {extras && (
                        <MobileShortcutsSheet
                            variant="tab"
                            triggerLabel="More"
                            title="More profile sections"
                            active={extrasActive}
                            items={[
                                ...(isOwner || extras.bulletinsCount
                                    ? [
                                          {
                                              label: 'Bulletins',
                                              detail: extras.bulletinsCount
                                                  ? `${extras.bulletinsCount} posted`
                                                  : 'Post a bulletin',
                                              href: '#profile-bulletins',
                                              icon: Megaphone,
                                          },
                                      ]
                                    : []),
                                ...(extras.hasMusic || isOwner
                                    ? [
                                          {
                                              label: 'Profile soundtrack',
                                              detail:
                                                  extras.soundtrackTitle ??
                                                  'Choose a song',
                                              href: '#profile-music',
                                              icon: Music2,
                                          },
                                      ]
                                    : []),
                                {
                                    label: 'Featured friends',
                                    detail: `${extras.featuredFriendsCount} featured`,
                                    href: '#profile-friends',
                                    icon: Users,
                                },
                                ...(isOwner && canViewProfileVisitors
                                    ? [
                                          {
                                              label: 'Recent visitors',
                                              href: '#profile-visitors',
                                              icon: Eye,
                                          },
                                      ]
                                    : []),
                                ...(!isOwner
                                    ? [
                                          {
                                              label: 'Profile options',
                                              href: '#profile-options',
                                              icon: Settings,
                                          },
                                      ]
                                    : []),
                            ]}
                        />
                    )}
                </nav>

                {motion && (
                    <div className="mt-2 text-center">
                        <button
                            type="button"
                            className="myvibe-secondary mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                            onClick={motion.toggle}
                        >
                            {motion.paused ? (
                                <Play size={13} aria-hidden />
                            ) : (
                                <Pause size={13} aria-hidden />
                            )}
                            {motion.paused ? 'Play motion' : 'Pause motion'}
                        </button>
                    </div>
                )}
            </div>
            {isOwner && profile.section && profile.section !== 'home' && (
                <section className="myvibe-panel p-4 text-sm">
                    <h2 className="hidden text-base font-bold md:block">
                        Online Friends
                    </h2>
                    <button
                        className="flex w-full items-center justify-between font-bold md:hidden"
                        aria-expanded={expanded}
                        aria-controls="online-friends"
                        onClick={() => setExpanded(!expanded)}
                    >
                        Online Friends <span>{expanded ? 'Hide' : 'Show'}</span>
                    </button>
                    <div
                        id="online-friends"
                        className={expanded ? 'block' : 'hidden md:block'}
                    >
                        {onlineFriends.length ? (
                            <ul className="mt-2 grid gap-2">
                                {onlineFriends.map((friend) => (
                                    <li
                                        key={friend.id}
                                        className="flex items-center gap-2"
                                    >
                                        <Link
                                            href={friend.profileUrl}
                                            className="flex min-w-0 flex-1 items-center gap-2 font-semibold"
                                        >
                                            <span className="relative shrink-0">
                                                {friend.avatarUrl ? (
                                                    <img
                                                        alt=""
                                                        src={friend.avatarUrl}
                                                        className="size-8 rounded-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="myvibe-badge grid size-8 place-items-center">
                                                        {friend.name
                                                            .slice(0, 1)
                                                            .toUpperCase()}
                                                    </span>
                                                )}
                                                <span className="absolute right-0 bottom-0 size-2.5 rounded-full border border-(--myvibe-panel-color) bg-emerald-500" />
                                            </span>
                                            <span className="truncate">
                                                {friend.name}
                                            </span>
                                        </Link>
                                        <Link
                                            className="p-1"
                                            href={conversation(friend.id)}
                                            aria-label={`Message ${friend.name}`}
                                        >
                                            <Mail size={17} />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="myvibe-muted mt-2">
                                No friends online just now.
                            </p>
                        )}
                        <Link
                            href={friends()}
                            className="mt-3 inline-block font-bold"
                        >
                            View all friends
                        </Link>
                    </div>
                </section>
            )}
        </aside>
    );
}
