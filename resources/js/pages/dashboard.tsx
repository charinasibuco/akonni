import { PostPhotos, type GalleryPhoto } from '@/components/post-photos';
import MentionText from '@/components/mention-text';
import PostActions from '@/components/post-actions';
import { DailyDoseMessage, type DailyDose } from '@/components/daily-dose';
import MobileShortcutsSheet from '@/components/mobile-shortcuts-sheet';
import { index as albumsIndex } from '@/routes/albums';
import { index as musicIndex } from '@/routes/music';
import { index as notificationsIndex } from '@/routes/notifications';
import { edit as customize } from '@/routes/profile-themes';
import { show } from '@/routes/profiles';
import { getFeedPostThemeStyle } from '@/lib/profile-theme';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    Bell,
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
                    Math.max(
                        1,
                        Math.min(188, window.innerWidth - 16, bounds.right - 8),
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
                                aria-label={
                                    `${playing ? 'Stop' : 'Play'} ${post.author.name}’s soundtrack`
                                }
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
                                        onPlaybackChange={
                                            setSoundtrackPlaying
                                        }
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

type Online = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profileUrl: string;
};
export default function Dashboard({
    pendingInvitations = [],
    activity = [],
    dailyDosePostId = null,
    onlineFriends = [],
    onlineFriendCount = onlineFriends.length,
    friendCount = 0,
    unreadNotifications = 0,
    hasCustomizedProfile = false,
}: {
    pendingInvitations?: DashboardInvitation[];
    activity?: Activity[];
    dailyDosePostId?: number | null;
    onlineFriends?: Online[];
    onlineFriendCount?: number;
    friendCount?: number;
    unreadNotifications?: number;
    hasCustomizedProfile?: boolean;
}) {
    const [showInvitations, setShowInvitations] = useState(
        pendingInvitations.length > 0,
    );
    const { auth } = usePage().props;
    const [playingPost, setPlayingPost] = useState<number | null>(null);
    const { muted } = useMessageSound(auth.user.id);
    const dailyDosePost = activity.find((post) => post.id === dailyDosePostId);

    useEffect(() => {
        if (muted) setPlayingPost(null);
    }, [muted]);

    const username = (auth.user as { username?: string }).username;
    return (
        <>
            <Head title="Home" />
            <PendingInvitationsModal
                invitations={pendingInvitations}
                open={pendingInvitations.length > 0 && showInvitations}
                onOpenChange={setShowInvitations}
            />
            <div className="akonni-home myvibe-social-content space-y-6">
                <section className="myvibe-panel myvibe-dashboard-heading rounded-[2rem] p-4 shadow-sm sm:p-7">
                    <p className="myvibe-muted text-xs font-bold tracking-widest">
                        WELCOME BACK TO YOUR SPACE
                    </p>
                    <h1 className="mt-2 text-3xl font-black sm:text-4xl">
                        Hey, {auth.user.name.split(' ')[0]}.
                    </h1>
                    <p className="myvibe-muted mt-2 hidden max-w-xl sm:block">
                        Catch up with your people, leave a shoutout, and make
                        your profile feel like you.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <Link
                            className="myvibe-primary rounded-full bg-[#ffcf70] px-5 py-2.5 text-sm font-bold text-[#302653]"
                            href="/friends"
                        >
                            Find friends
                        </Link>
                        <Link
                            className="myvibe-secondary dashboard-profile-link rounded-full border px-5 py-2.5 text-sm font-bold"
                            href={`/members/${username}`}
                        >
                            {hasCustomizedProfile
                                ? 'View your profile'
                                : 'Build your profile'}
                        </Link>
                    </div>
                    {dailyDosePost?.dailyDose && (
                        <section
                            aria-labelledby="daily-dose-heading"
                            className="myvibe-inset mt-5 w-full rounded-2xl p-4 wrap-anywhere"
                        >
                            <h2 id="daily-dose-heading" className="font-bold">
                                Daily Dose by Akonni
                            </h2>
                            <DailyDoseMessage
                                dose={dailyDosePost.dailyDose}
                                body={dailyDosePost.body}
                            />
                            <a
                                className="mt-2 inline-flex min-h-8 items-center text-sm font-bold underline underline-offset-2"
                                href={`#daily-dose-post-${dailyDosePost.id}`}
                            >
                                View post
                            </a>
                        </section>
                    )}
                </section>
                <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_.8fr]">
                    <div className="space-y-5">
                        <Card title="Share with your circle">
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
                    <aside className="space-y-5">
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
                                onlineFriends.map((f) => (
                                    <p key={f.id} className="py-1">
                                        <span className="mr-2 inline-block size-2 rounded-full bg-emerald-500" />
                                        <Person {...f} />
                                    </p>
                                ))
                            ) : (
                                <p className="text-sm text-slate-500">
                                    No friends online just now.
                                </p>
                            )}
                            {username &&
                                onlineFriendCount > onlineFriends.length && (
                                    <Link
                                        className="myvibe-link mt-2 inline-flex text-sm font-bold"
                                        href={show(username)}
                                    >
                                        See all in Profile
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
            </div>
        </>
    );
}
