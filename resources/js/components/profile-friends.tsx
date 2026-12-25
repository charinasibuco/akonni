import { Link } from '@inertiajs/react';
import { ChevronUp, MessageCircle, Search, X } from 'lucide-react';
import { useContext, useEffect, useRef, useState } from 'react';
import { PollingContext } from '@/hooks/use-polling-activity';
import { fetchPoll, startPolling } from '@/lib/polling';
import { useInitials } from '@/hooks/use-initials';
import { lastOnline } from '@/lib/friend-activity';
import { index, presence } from '@/routes/friends';
import { show as conversation } from '@/routes/messages';

type Friend = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profileUrl: string;
    lastActiveAt?: number;
};
export type Presence = {
    onlineFriends: Friend[];
    recentFriends: Friend[];
    presenceTime: number;
};

function usePresence(initial: Presence, preview: boolean) {
    const { activity } = useContext(PollingContext);
    const [snapshot, setSnapshot] = useState(initial);
    const [elapsed, setElapsed] = useState(0);
    const [unavailable, setUnavailable] = useState(false);
    const poll = useRef<ReturnType<typeof startPolling> | null>(null);
    useEffect(() => {
        if (preview || !activity) return;
        let clock: number | undefined;
        function startClock() {
            const received = Date.now();
            window.clearInterval(clock);
            setElapsed(0);
            clock = window.setInterval(
                () => setElapsed(Math.floor((Date.now() - received) / 1000)),
                10_000,
            );
        }
        function markStale() {
            window.clearInterval(clock);
            setUnavailable(true);
        }
        if (activity.check()) startClock();
        else markStale();
        poll.current = startPolling({
            activity,
            interval: 30_000,
            immediate: false,
            onPause: markStale,
            onFailure: markStale,
            async request(signal) {
                const data = await fetchPoll<Presence>(
                    presence.url(),
                    signal,
                    activity.userId,
                );
                if (signal.aborted || !activity.check()) return;
                setSnapshot(data);
                setUnavailable(false);
                startClock();
            },
        });
        return () => {
            window.clearInterval(clock);
            poll.current?.stop();
            poll.current = null;
        };
    }, [preview, activity]);
    return {
        ...snapshot,
        now: snapshot.presenceTime + elapsed,
        unavailable,
        refresh: () => poll.current?.refreshIfStale(),
    };
}

function Avatar({ friend }: { friend: Friend }) {
    const initials = useInitials();
    return friend.avatarUrl ? (
        <img
            alt=""
            className="size-full object-cover"
            loading="lazy"
            src={friend.avatarUrl}
        />
    ) : (
        <span className="grid size-full place-items-center text-xs font-bold">
            {initials(friend.name)}
        </span>
    );
}

function FriendRow({
    friend,
    online,
    now,
}: {
    friend: Friend;
    online: boolean;
    now: number;
}) {
    return (
        <li>
            <Link className="presence-person" href={friend.profileUrl}>
                <span className="relative shrink-0">
                    <span className="presence-avatar">
                        <Avatar friend={friend} />
                    </span>
                    {online && <span className="presence-dot" aria-hidden />}
                </span>
                <span className="min-w-0">
                    <span
                        className="block truncate font-bold"
                        title={friend.name}
                    >
                        {friend.name}
                    </span>
                    {!online && friend.lastActiveAt != null && (
                        <time
                            className="myvibe-muted block text-xs"
                            dateTime={new Date(
                                friend.lastActiveAt * 1000,
                            ).toISOString()}
                        >
                            {lastOnline(friend.lastActiveAt, now)}
                        </time>
                    )}
                </span>
            </Link>
            <Link
                href={conversation(friend.id)}
                className="myvibe-secondary presence-message"
                aria-label={'Message ' + friend.name}
                title={'Message ' + friend.name}
            >
                <MessageCircle size={16} aria-hidden />
                <span>Message</span>
            </Link>
        </li>
    );
}

export default function ProfileFriends({
    initial,
    preview,
}: {
    initial: Presence;
    preview: boolean;
}) {
    const { onlineFriends, recentFriends, now, unavailable, refresh } =
        usePresence(initial, preview);
    const [query, setQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const search = useRef<HTMLInputElement>(null);
    const [collapsed, setCollapsed] = useState(false);
    const [narrow, setNarrow] = useState(false);
    const minimize = useRef<HTMLButtonElement>(null);
    const drawer = useRef<HTMLDialogElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    const count = onlineFriends.length;
    const people = count ? onlineFriends : recentFriends;
    const term = query.trim().replace(/^@/, '').toLowerCase();
    const matches = people.filter(
        (friend) =>
            friend.name.toLowerCase().includes(term) ||
            friend.username.toLowerCase().includes(term),
    );

    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 1024px)');
        const resize = () => {
            drawer.current?.close();
            setNarrow(!desktop.matches);
        };
        resize();
        desktop.addEventListener('change', resize);
        return () => desktop.removeEventListener('change', resize);
    }, []);

    function collapse() {
        setCollapsed(true);
        requestAnimationFrame(() => toggle.current?.focus());
    }

    const content = (
        <>
            <div className="flex items-center justify-between gap-2">
                <h2
                    id={narrow ? 'friends-drawer-title' : 'friends-card-title'}
                    className="flex flex-wrap items-center gap-1 text-lg font-bold"
                    aria-live="polite"
                >
                    {unavailable || count
                        ? 'Online Friends'
                        : 'Recently online'}
                    {!unavailable && (
                        <span
                            className="presence-count"
                            aria-label={count + ' online'}
                        >
                            · {count || '0 online'}
                        </span>
                    )}
                </h2>
                <div className="flex shrink-0">
                    {!narrow && !unavailable && people.length > 0 && (
                        <button
                            type="button"
                            className="presence-close"
                            aria-label="Search friends"
                            aria-expanded={searching}
                            onClick={() => {
                                setSearching(!searching);
                                if (searching) setQuery('');
                                else
                                    requestAnimationFrame(() =>
                                        search.current?.focus(),
                                    );
                            }}
                        >
                            <Search size={15} aria-hidden />
                        </button>
                    )}
                    <button
                        type="button"
                        ref={minimize}
                        className="presence-close"
                        aria-label={
                            narrow
                                ? 'Close online friends'
                                : 'Minimize online friends'
                        }
                        onClick={() => {
                            if (narrow) drawer.current?.close();
                            else collapse();
                        }}
                    >
                        <X size={18} aria-hidden />
                    </button>
                </div>
            </div>
            {unavailable ? (
                <p role="status">Friend activity is unavailable.</p>
            ) : !people.length ? (
                <p className="myvibe-muted py-2">No friends to show yet</p>
            ) : (
                <>
                    {(narrow || searching) && (
                        <div className="relative">
                            <Search
                                className="myvibe-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                                size={16}
                                aria-hidden
                            />
                            <input
                                ref={search}
                                type="search"
                                className="w-full border py-2 pr-2 pl-9"
                                aria-label="Search friends"
                                placeholder="Search friends"
                                value={query}
                                onChange={(event) => {
                                    setSearching(true);
                                    setQuery(event.target.value);
                                }}
                            />
                        </div>
                    )}
                    {matches.length ? (
                        <ul
                            className="presence-list"
                            aria-label={
                                count
                                    ? 'Online friends'
                                    : 'Recently online friends'
                            }
                        >
                            {matches.map((friend) => (
                                <FriendRow
                                    key={friend.id}
                                    friend={friend}
                                    online={count > 0}
                                    now={now}
                                />
                            ))}
                        </ul>
                    ) : (
                        <p role="status" className="myvibe-muted py-2">
                            No matching friends
                        </p>
                    )}
                </>
            )}
            {(narrow || !people.length || unavailable) && (
                <Link href={index()} className="presence-all">
                    View all friends
                </Link>
            )}
        </>
    );

    return (
        <aside
            className="profile-presence"
            aria-label="Friend activity"
            onKeyDown={(event) => {
                if (!narrow && !collapsed && event.key === 'Escape') collapse();
            }}
        >
            {!collapsed && !narrow && (
                <section
                    id="friends-card"
                    aria-labelledby="friends-card-title"

                    className="myvibe-panel presence-card"
                >
                    {content}
                </section>
            )}
            <button
                ref={toggle}
                type="button"
                className="myvibe-primary presence-toggle"
                aria-haspopup={narrow ? 'dialog' : undefined}
                aria-expanded={narrow ? undefined : !collapsed}
                aria-controls={
                    !narrow && !collapsed ? 'friends-card' : undefined
                }
                onClick={() => {
                    if (!narrow) {
                        setCollapsed(!collapsed);
                        if (!collapsed) return;
                        requestAnimationFrame(() => minimize.current?.focus());
                    } else drawer.current?.showModal();
                    refresh();
                }}
            >
                Online Friends{!unavailable && ' · ' + count}
                {!unavailable && count > 0 && (
                    <span
                        className="presence-faces flex -space-x-1"
                        aria-hidden
                    >
                        {onlineFriends.slice(0, 4).map((friend) => (
                            <span key={friend.id} className="relative">
                                <span className="presence-avatar">
                                    <Avatar friend={friend} />
                                </span>
                                <span className="presence-dot" />
                            </span>
                        ))}
                    </span>
                )}
                <span className="presence-chevron">
                    <ChevronUp size={16} aria-hidden />
                </span>
            </button>
            {narrow && (
                <dialog
                    ref={drawer}
                    aria-labelledby="friends-drawer-title"
                    className="myvibe-panel presence-drawer"
                >
                    {content}
                </dialog>
            )}
        </aside>
    );
}
