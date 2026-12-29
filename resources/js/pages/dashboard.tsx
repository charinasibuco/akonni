import { PostPhotos, type GalleryPhoto } from '@/components/post-photos';
import MentionText from '@/components/mention-text';
import PostActions from '@/components/post-actions';
import { DailyDoseMessage, type DailyDose } from '@/components/daily-dose';
import MobileShortcutsSheet from '@/components/mobile-shortcuts-sheet';
import ProfileFriends, { type Presence } from '@/components/profile-friends';
import { index as albumsIndex } from '@/routes/albums';
import { index as friendsIndex } from '@/routes/friends';
import { create as createFriendNote } from '@/routes/testimonials';
import { index as musicIndex } from '@/routes/music';
import { index as messagesIndex } from '@/routes/messages';
import { index as notificationsIndex } from '@/routes/notifications';
import { edit as customize } from '@/routes/profile-themes';
import { show } from '@/routes/profiles';
import {
    getFeedPostThemeStyle,
    getProfileThemeStyle,
} from '@/lib/profile-theme';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUp,
    Bell,
    ChevronRight,
    Eye,
    Heart,
    Images,
    Music2,
    Palette,
    Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PendingInvitationsModal from '@/components/pending-invitations-modal';
import PostDiscussion, { type Discussion } from '@/components/post-discussion';
import SoundtrackPlayer, {
    SoundtrackRecordGlyph,
    type Soundtrack,
} from '@/components/soundtrack-player';
import { useMessageSound } from '@/hooks/use-message-sound';
import { Card, Person, PostForm } from '@/pages/social/ui';
import {
    SlamBookSurprise,
    type SlamBookSuggestion,
} from '@/components/slam-book';
import type { DashboardInvitation } from '@/types';
type Activity = {
    imageUrls: string[];
    photos: GalleryPhoto[];
    soundtrack: Soundtrack | null;
    theme: Record<string, string | number | null> | null;
    id: number;
    discussion: Discussion;
    body: string;
    dailyDose: DailyDose | null;
    visibility: string;
    canManage: boolean;
    createdAt: string | null;
    author: {
        name: string;
        username: string;
        avatarUrl: string | null;
        profileUrl: string;
    };
};
function BackToTop() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const welcome = document.getElementById('home-welcome');
        if (!welcome) return;
        const root = welcome.closest('[data-profile-scroll]');
        const observer = new IntersectionObserver(
            ([entry]) => {
                setVisible(
                    !entry.isIntersecting &&
                        entry.boundingClientRect.bottom <=
                            (entry.rootBounds?.top ?? 0),
                );
            },
            { root },
        );
        observer.observe(welcome);
        return () => observer.disconnect();
    }, []);

    if (!visible) return null;

    return (
        <button
            type="button"
            aria-label="Back to top"
            title="Back to top"
            className="myvibe-primary home-back-to-top grid size-11 shrink-0 place-items-center rounded-full shadow-md"
            onClick={() => {
                document
                    .getElementById('home-greeting')
                    ?.focus({ preventScroll: true });
                const scroller =
                    document
                        .getElementById('home-welcome')
                        ?.closest('[data-profile-scroll]') ?? window;
                scroller.scrollTo({
                    top: 0,
                    behavior: window.matchMedia(
                        '(prefers-reduced-motion: reduce)',
                    ).matches
                        ? 'instant'
                        : 'smooth',
                });
            }}
        >
            <ArrowUp size={21} aria-hidden />
        </button>
    );
}

function FeedPost({
    post,
    playing,
    muted,
    toggle,
    stop,
}: {
    post: Activity;
    playing: boolean;
    muted: boolean;
    toggle: () => void;
    stop: () => void;
}) {
    const soundtrackTrigger = useRef<HTMLButtonElement>(null);
    const soundtrackPopup = useRef<HTMLDivElement>(null);
    const [soundtrackPlaying, setSoundtrackPlaying] = useState(false);
    const [popupSide, setPopupSide] = useState<'above' | 'below'>('below');
    const [popupWidth, setPopupWidth] = useState(188);

    useEffect(() => {
        if (!playing) setSoundtrackPlaying(false);
    }, [playing]);

    useEffect(() => {
        if (!playing) return;
        const trigger = soundtrackTrigger.current;
        const popup = soundtrackPopup.current;
        if (!trigger || !popup) return;

        function stopIfHidden() {
            if (document.hidden) stop();
        }

        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => !entry.isIntersecting)) stop();
        });
        observer.observe(trigger);
        observer.observe(popup);
        document.addEventListener('visibilitychange', stopIfHidden);
        stopIfHidden();
        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', stopIfHidden);
        };
    }, [playing, stop]);

    function toggleSoundtrack() {
        if (!playing) {
            const bounds = soundtrackTrigger.current?.getBoundingClientRect();
            if (bounds) {
                const roomAbove = bounds.top;
                const roomBelow = window.innerHeight - bounds.bottom;
                const requiredSpace = Math.min(320, window.innerHeight * 0.7);
                setPopupWidth(
                    post.soundtrack?.tracks[0]?.youtubeId
                        ? 208
                        : Math.max(
                              1,
                              Math.min(
                                  188,
                                  window.innerWidth - 16,
                                  bounds.right - 8,
                              ),
                          ),
                );
                setPopupSide(
                    roomBelow >= requiredSpace || roomBelow >= roomAbove
                        ? 'below'
                        : 'above',
                );
            }
        }
        toggle();
    }

    return (
        <li
            id={post.dailyDose ? `daily-dose-post-${post.id}` : undefined}
            tabIndex={post.dailyDose ? -1 : undefined}
            className={`myvibe-inset min-w-0 rounded-2xl bg-[#faf9ff] p-4 wrap-anywhere ${
                playing ? 'relative z-50' : ''
            }`}
            data-author-theme={post.theme ? true : undefined}
            style={getFeedPostThemeStyle(post.theme)}
        >
            <div className="flex flex-wrap items-start justify-between gap-2">
                <Person {...post.author} />
                <div className="ml-auto flex items-center gap-1">
                    {post.soundtrack && (
                        <div className="relative">
                            <button
                                ref={soundtrackTrigger}
                                type="button"
                                className="myvibe-secondary feed-soundtrack-toggle grid size-9 shrink-0 place-items-center rounded-lg"
                                aria-label={`${playing ? 'Stop' : 'Play'} ${post.author.name}’s soundtrack`}
                                aria-pressed={playing}
                                title={
                                    muted
                                        ? 'Turn sound on in the navigation first'
                                        : playing
                                          ? 'Stop soundtrack'
                                          : 'Play soundtrack for this post'
                                }
                                disabled={muted}
                                onClick={toggleSoundtrack}
                            >
                                <span
                                    className="profile-record"
                                    data-playing={
                                        soundtrackPlaying ? '' : undefined
                                    }
                                    aria-hidden="true"
                                >
                                    <SoundtrackRecordGlyph size={18} />
                                </span>
                            </button>
                            {playing && post.soundtrack && (
                                <div
                                    ref={soundtrackPopup}
                                    style={{ width: `${popupWidth}px` }}
                                    className={`myvibe-panel feed-soundtrack-popup absolute right-0 z-40 max-h-[70dvh] max-w-[calc(100vw-1rem)] min-w-0 overflow-y-auto p-[3px] ${
                                        popupSide === 'above'
                                            ? 'bottom-full mb-2'
                                            : 'top-full mt-2'
                                    }`}
                                >
                                    <SoundtrackPlayer
                                        key={post.id}
                                        song={post.soundtrack}
                                        preview={false}
                                        compact
                                        label={`${post.author.name}'s soundtrack`}
                                        startOnMount
                                        onPlaybackChange={setSoundtrackPlaying}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                    {post.canManage && <PostActions post={post} />}
                </div>
            </div>
            {post.dailyDose ? (
                <div className="mt-2">
                    <h3 className="text-sm font-bold">Daily Dose by Akonni</h3>
                    <DailyDoseMessage dose={post.dailyDose} body={post.body} />
                </div>
            ) : (
                <p className="my-2 whitespace-pre-wrap">
                    <MentionText text={post.body} />
                </p>
            )}
            <PostPhotos photos={post.photos} urls={post.imageUrls} />
            <small className="myvibe-muted text-slate-400">
                {post.createdAt}
            </small>
            <PostDiscussion postId={post.id} initial={post.discussion} />
        </li>
    );
}

export default function Dashboard({
    pendingInvitations = [],
    activity = [],
    dailyDosePostId = null,
    onlineFriends = [],
    recentFriends = [],
    presenceTime = Math.floor(Date.now() / 1000),
    onlineFriendCount = onlineFriends.length,
    friendCount = 0,
    unreadNotifications = 0,
    slamBookSuggestion = null,
}: {
    pendingInvitations?: DashboardInvitation[];
    activity?: Activity[];
    dailyDosePostId?: number | null;
    onlineFriends?: Presence['onlineFriends'];
    recentFriends?: Presence['recentFriends'];
    presenceTime?: number;
    onlineFriendCount?: number;
    friendCount?: number;
    unreadNotifications?: number;
    slamBookSuggestion?: SlamBookSuggestion | null;
}) {
    const [showInvitations, setShowInvitations] = useState(
        pendingInvitations.length > 0,
    );
    const { auth, activeTheme } = usePage().props;
    const [playingPost, setPlayingPost] = useState<number | null>(null);
    const { muted } = useMessageSound(auth.user.id);
    const dailyDosePost = activity.find((post) => post.id === dailyDosePostId);

    useEffect(() => {
        if (muted) setPlayingPost(null);
    }, [muted]);

    const username = (auth.user as { username?: string }).username;
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 60_000);
        return () => window.clearInterval(timer);
    }, []);
    const hour = now.getHours();
    const timeOfDay =
        hour < 5
            ? 'night'
            : hour < 11
              ? 'morning'
              : hour < 17
                ? 'afternoon'
                : hour < 20
                  ? 'evening'
                  : 'night';
    const greetings = {
        morning: [
            'A fresh morning for you',
            'Make this lovely day yours',
            'Here comes a little sunshine',
        ],
        afternoon: [
            'Make this afternoon yours',
            'A little time for your world',
            'There is magic in the little moments',
        ],
        evening: [
            'Set the mood for this evening',
            'Time to unwind',
            'Make room for a little joy',
        ],
        night: [
            'The night is yours',
            'A quiet moment under the stars',
            'Let your world glow tonight',
        ],
    };
    const dailyIndex = Math.floor(
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000,
    );
    const greeting =
        greetings[timeOfDay][dailyIndex % greetings[timeOfDay].length];
    return (
        <>
            <Head title="Home" />
            <PendingInvitationsModal
                invitations={pendingInvitations}
                open={pendingInvitations.length > 0 && showInvitations}
                onOpenChange={setShowInvitations}
            />
            <div className="akonni-home myvibe-social-content space-y-6">
                <section
                    id="home-welcome"
                    className="myvibe-panel myvibe-dashboard-heading rounded-[2rem] p-4 shadow-sm sm:p-7"
                >
                    <div
                        className="welcome-sky relative grid min-h-40 grid-cols-[minmax(0,1fr)_auto] items-center overflow-hidden rounded-2xl px-4 py-4 sm:min-h-48 sm:px-7"
                        data-time={timeOfDay}
                    >
                        <div className="relative z-10 min-w-0 py-2">
                            <h1
                                id="home-greeting"
                                tabIndex={-1}
                                className="max-w-lg text-xl leading-tight font-black sm:text-4xl"
                            >
                                {greeting}, {auth.user.name.split(' ')[0]}.
                            </h1>
                            <p className="mt-2 max-w-md text-sm leading-relaxed sm:text-base">
                                A little music, a little love, a moment to make
                                your own.
                            </p>
                        </div>
                        <span
                            className="welcome-illustration welcome-sky-art"
                            data-art={timeOfDay}
                            aria-hidden="true"
                        />
                    </div>
                    <SlamBookSurprise
                        key={`${auth.user.id}-${slamBookSuggestion?.day}`}
                        suggestion={slamBookSuggestion}
                        profileUrl={
                            username ? show.url(username) : '/profile/settings'
                        }
                    />
                    <nav
                        aria-label="Things to do today"
                        className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5"
                    >
                        <a
                            href="#home-share"
                            className="welcome-action welcome-action-primary col-span-full flex min-h-20 items-center gap-3 rounded-xl px-3 py-1.5 sm:px-5 lg:col-span-1 lg:flex-col lg:justify-center lg:gap-1 lg:px-2 lg:py-2 lg:text-center"
                        >
                            <span
                                className="welcome-illustration welcome-art size-[4.5rem] shrink-0 sm:size-20"
                                data-art="share"
                                aria-hidden="true"
                            />
                            <span className="font-bold sm:text-lg lg:text-sm lg:leading-tight">
                                Share your vibe today
                            </span>
                            <ChevronRight
                                className="ml-auto size-5 shrink-0 lg:hidden"
                                aria-hidden="true"
                            />
                        </a>
                        {[
                            {
                                label: 'Customize your profile',
                                href: customize.url(),
                                art: 'palette',
                            },
                            {
                                label: 'Add a soundtrack',
                                href: musicIndex.url(),
                                art: 'headphones',
                            },
                            {
                                label: 'Write a Friend Note',
                                href: createFriendNote.url(),
                                art: 'notebook',
                            },
                            {
                                label: 'Message a friend',
                                href: messagesIndex.url(),
                                art: 'message',
                            },
                        ].map(({ label, href, art }) => (
                            <Link
                                key={label}
                                href={href}
                                className="welcome-action flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-sm leading-tight font-bold sm:min-h-32"
                            >
                                <span
                                    className="welcome-illustration welcome-art size-16 shrink-0 sm:size-20"
                                    data-art={art}
                                    aria-hidden="true"
                                />
                                <span>{label}</span>
                            </Link>
                        ))}
                    </nav>
                    {dailyDosePost?.dailyDose && (
                        <section
                            aria-labelledby="daily-dose-heading"
                            className="myvibe-inset mt-5 w-full rounded-2xl p-4 wrap-anywhere lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-3"
                        >
                            <div className="flex items-center gap-2.5">
                                <span
                                    className="welcome-illustration welcome-art size-12 shrink-0"
                                    data-art="daily-dose"
                                    aria-hidden="true"
                                />
                                <h2
                                    id="daily-dose-heading"
                                    className="font-bold"
                                >
                                    Daily Dose by Akonni
                                </h2>
                            </div>
                            <div className="lg:col-span-full">
                                <DailyDoseMessage
                                    dose={dailyDosePost.dailyDose}
                                    body={dailyDosePost.body}
                                />
                            </div>
                            <a
                                className="mt-2 inline-flex min-h-8 items-center text-sm font-bold underline underline-offset-2 lg:col-start-2 lg:row-start-1 lg:mt-0"
                                href={`#daily-dose-post-${dailyDosePost.id}`}
                            >
                                View post
                            </a>
                        </section>
                    )}
                </section>
                <div className="grid items-start gap-6">
                    <div className="space-y-5">
                        <Card id="home-share" title="Share with your circle">
                            <PostForm />
                        </Card>
                        <MobileShortcutsSheet
                            title="Your space"
                            items={[
                                {
                                    label: 'Online friends',
                                    detail: `${onlineFriendCount} online`,
                                    href: '#home-online-friends',
                                    icon: Users,
                                },
                                ...(username
                                    ? [
                                          {
                                              label: 'Recent visitors',
                                              href:
                                                  show.url(username) +
                                                  '#profile-visitors',
                                              icon: Eye,
                                          },
                                      ]
                                    : []),
                                {
                                    label: 'Notifications',
                                    detail: `${unreadNotifications} unread`,
                                    href: notificationsIndex.url(),
                                    icon: Bell,
                                },
                                {
                                    label: 'Customize profile',
                                    href: customize.url(),
                                    icon: Palette,
                                },
                                {
                                    label: 'Photo albums',
                                    href: albumsIndex.url(),
                                    icon: Images,
                                },
                                {
                                    label: 'Music',
                                    href: musicIndex.url(),
                                    icon: Music2,
                                },
                            ]}
                        />
                        <Card title="Latest from your people">
                            {activity.length ? (
                                <ul className="space-y-4">
                                    {activity.map((post) => (
                                        <FeedPost
                                            key={post.id}
                                            post={post}
                                            playing={
                                                !muted &&
                                                playingPost === post.id
                                            }
                                            muted={muted}
                                            toggle={() =>
                                                setPlayingPost((current) =>
                                                    current === post.id
                                                        ? null
                                                        : post.id,
                                                )
                                            }
                                            stop={() =>
                                                setPlayingPost((current) =>
                                                    current === post.id
                                                        ? null
                                                        : current,
                                                )
                                            }
                                        />
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-500">
                                    Your feed is ready for its first update. Add
                                    a friend or say hello above.
                                </p>
                            )}
                        </Card>
                    </div>
                    <aside className="dashboard-details space-y-5 lg:hidden">
                        <Card title="Your AkonNi">
                            <p className="flex items-center gap-2">
                                <Users className="size-4" /> {friendCount}{' '}
                                friends
                            </p>
                            <Link
                                className="mt-3 block text-sm font-bold text-violet-800"
                                href={`/members/${(auth.user as { username?: string }).username}`}
                            >
                                View your profile
                            </Link>
                            <Link
                                className="mt-2 block text-sm font-bold text-violet-800"
                                href="/profile/settings"
                            >
                                Edit profile
                            </Link>
                        </Card>
                        <Card id="home-online-friends" title="Online friends">
                            {onlineFriends.length ? (
                                onlineFriends.slice(0, 12).map((f) => (
                                    <p
                                        key={f.id}
                                        className="flex min-w-0 items-center gap-2 py-1"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="size-2 shrink-0 rounded-full bg-emerald-500"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <Person {...f} />
                                        </span>
                                    </p>
                                ))
                            ) : (
                                <p className="text-sm text-slate-500">
                                    No friends online just now.
                                </p>
                            )}
                            {onlineFriendCount > 12 && (
                                <Link
                                    className="myvibe-link mt-2 inline-flex text-sm font-bold"
                                    href={friendsIndex()}
                                >
                                    View all friends
                                </Link>
                            )}
                        </Card>
                        <Card title="Your notifications">
                            <p className="flex items-center gap-2">
                                <Bell className="size-4" />
                                {unreadNotifications} unread
                            </p>
                            <Link
                                className="mt-3 inline-block text-sm font-bold text-violet-800"
                                href="/notifications"
                            >
                                Open notifications
                            </Link>
                        </Card>
                        <Card title="Make it yours">
                            <p className="text-sm text-slate-600">
                                Add photos, music and colours to your page.
                            </p>
                            <Link
                                className="mt-3 inline-block text-sm font-bold text-violet-800"
                                href="/profile/customize"
                            >
                                Customize your profile
                            </Link>
                            <p className="mt-2">
                                <Link
                                    className="text-sm font-bold text-violet-800"
                                    href="/albums"
                                >
                                    Manage photo albums
                                </Link>
                            </p>
                            <p className="mt-2">
                                <Link
                                    className="text-sm font-bold text-violet-800"
                                    href="/music"
                                >
                                    Build a playlist
                                </Link>
                            </p>
                        </Card>
                        <Card title="The good old days">
                            <p className="flex items-center gap-2 text-sm text-rose-700">
                                <Heart className="size-4 fill-current" /> Your
                                corner of the internet is yours.
                            </p>
                        </Card>
                    </aside>
                </div>
                <div
                    className="myvibe-theme-scope home-presence"
                    style={{
                        ...getProfileThemeStyle(activeTheme?.styles ?? {}),
                        backgroundColor: 'transparent',
                    }}
                >
                    <ProfileFriends
                        key={auth.user.id}
                        initial={{ onlineFriends, recentFriends, presenceTime }}
                        preview={false}
                    />
                    <BackToTop />
                </div>
            </div>
        </>
    );
}
