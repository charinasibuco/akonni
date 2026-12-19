import type { Cover } from '@/components/profile-cover';
import AvatarEditor from '@/components/avatar-editor';
import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    Images,
    Pause,
    Play,
    Mail,
    Settings,
    MessageSquareQuote,
    Music2,
    Palette,
    UserRound,
    Users,
} from 'lucide-react';

import { index as albums } from '@/routes/albums';
import { index as friends } from '@/routes/friends';
import { index as messages, show as conversation } from '@/routes/messages';
import { index as music } from '@/routes/music';
import { edit } from '@/routes/profile-settings';
import { edit as customize } from '@/routes/profile-themes';

import { show } from '@/routes/profiles';

export type ProfileIdentity = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    online: boolean;
};
export type ProfilePanel = ProfileIdentity & {
    section?: string;
    cover?: Cover;
    coverImages?: Record<string, string>;
    bio?: string | null;
    location?: string | null;

    hasTestimonials: boolean;
    hasMusic?: boolean;
    onlineFriends: {
        id: number;
        name: string;
        avatarUrl: string | null;
        profileUrl: string;
    }[];
};

export function ProfileAvatar({ profile }: { profile: ProfileIdentity }) {
    return profile.avatarUrl ? (
        <img
            src={profile.avatarUrl}
            alt={`${profile.name}'s profile picture`}
            className="myvibe-profile-avatar"
        />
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
    isOwner,
    motion,
}: {
    profile: ProfilePanel;
    isOwner: boolean;
    motion?: { paused: boolean; toggle: () => void };
}) {
    const { onlineFriends } = profile;
    const [activeSection, setActiveSection] = useState('profile-top');
    const [expanded, setExpanded] = useState(false);
    const sections = [
        {
            id: 'profile-top',
            label: isOwner ? 'My Profile' : 'Profile',
            icon: UserRound,
        },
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
        ...(profile.hasTestimonials
            ? [
                  {
                      id: 'profile-testimonials',
                      label: 'Testimonials',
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

    const mobileSections = [
        'profile-top',
        'profile-friends',
        'profile-media',
        'profile-music',
    ];

    function renderSection(
        { id, label, icon: Icon, route }: (typeof sections)[number],
        showIcon = true,
    ) {
        const content = (
            <>
                {showIcon && <Icon size={19} aria-hidden="true" />} {label}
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
                >
                    {content}
                </Link>
            );
        }
        return (
            <a
                key={id}
                href={hash}
                aria-current={activeSection === id ? 'location' : undefined}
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
                        {isOwner && <AvatarEditor />}
                    </div>
                    {!profile.section ? (
                        <h1>{profile.name}</h1>
                    ) : (
                        <h2>{profile.name}</h2>
                    )}
                    <ProfileStatus profile={profile} />
                    <p className="myvibe-muted">@{profile.username}</p>
                    {isOwner && (
                        <Link
                            href={customize()}
                            className="myvibe-primary akonni-customize-profile"
                            aria-label="Customize profile"
                            title="Customize profile"
                        >
                            <Palette size={21} aria-hidden="true" />
                        </Link>
                    )}
                </div>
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
                        .filter(({ id }) => mobileSections.includes(id))
                        .map((section) => renderSection(section, false))}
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
            {isOwner && profile.section && (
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
