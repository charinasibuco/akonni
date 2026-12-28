import { Head, Link, router } from '@inertiajs/react';
import { MessageCircle, Search, SquarePen, X } from 'lucide-react';
import { useContext, useEffect, useRef, useState } from 'react';
import { PollingContext } from '@/hooks/use-polling-activity';
import { startMessagePolling } from '@/lib/polling';
import MemberAvatar from '@/components/member-avatar';
import { index as friendsIndex } from '@/routes/friends';
import { show } from '@/routes/messages';
import Conversation, { type Contact, type Message } from './conversation';

type Thread = {
    user: Contact;
    lastMessage: string;
    isMine: boolean;
    createdAt: string | null;
    unread: number;
};

export default function Messages({
    threads,
    friends,
    contact,
    messages,
}: {
    threads: Thread[];
    friends: Contact[];
    contact: Contact | null;
    messages: Message[];
}) {
    const [query, setQuery] = useState('');
    const [composing, setComposing] = useState(false);
    const [drafts, setDrafts] = useState<Record<number, string>>({});
    const { activity, inbox } = useContext(PollingContext);
    const guarded = useRef(false);
    const poll = useRef<ReturnType<typeof startMessagePolling> | null>(null);
    const contactId = contact?.id;
    const unread = threads.reduce((sum, thread) => sum + thread.unread, 0);
    useEffect(() => {
        if (!activity) return;
        poll.current = startMessagePolling(
            activity,
            router,
            contactId !== undefined,
            () => guarded.current,
        );
        return () => {
            poll.current?.stop();
            poll.current = null;
        };
    }, [activity, contactId]);
    useEffect(() => {
        if (inbox) poll.current?.reconcile(unread, inbox.messages);
    }, [inbox]);
    const search = useRef<HTMLInputElement>(null);
    const term = query.trim().replace(/^@/, '').toLowerCase();
    const searching = composing || query.length > 0;
    const matches = friends.filter(
        (friend) =>
            friend.name.toLowerCase().includes(term) ||
            friend.username.toLowerCase().includes(term),
    );
    function start() {
        setComposing(true);
        search.current?.focus();
    }
    function clear() {
        setQuery('');
        setComposing(false);
    }
    function row(friend: Contact, thread?: Thread) {
        const selected = friend.id === contact?.id;
        return (
            <li key={friend.id}>
                <Link
                    href={show(friend.id)}
                    preserveState
                    preserveScroll
                    onSuccess={clear}
                    aria-current={selected ? 'page' : undefined}
                    className="inbox-row flex min-w-0 items-center gap-3 p-3"
                >
                    <MemberAvatar {...friend} />
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate font-bold">
                                {friend.name}
                            </span>
                            {!!thread?.unread && (
                                <span className="myvibe-primary px-2 py-0.5 text-xs">
                                    {thread.unread}
                                    <span className="sr-only"> unread</span>
                                </span>
                            )}
                        </div>
                        {thread ? (
                            <>
                                <p
                                    className={
                                        'truncate text-sm ' +
                                        (thread.unread
                                            ? 'font-semibold'
                                            : 'myvibe-muted')
                                    }
                                >
                                    {thread.isMine ? 'You: ' : ''}
                                    {thread.lastMessage}
                                </p>
                                <p className="myvibe-muted mt-1 text-xs">
                                    {thread.createdAt}
                                </p>
                            </>
                        ) : (
                            <p className="myvibe-muted truncate text-sm">
                                @{friend.username}
                            </p>
                        )}
                    </div>
                </Link>
            </li>
        );
    }
    return (
        <>
            <Head title={contact ? contact.name + ' · Messages' : 'Messages'} />
            <div
                data-unsaved-draft={
                    Object.values(drafts).some(Boolean) || undefined
                }
                className="message-workspace grid min-w-0 grid-cols-1 grid-rows-1 gap-4 lg:grid-cols-[minmax(16rem,34%)_minmax(0,1fr)]"
            >
                <section
                    aria-label="Inbox"
                    className={
                        'myvibe-panel min-h-0 min-w-0 flex-col overflow-hidden ' +
                        (contact ? 'hidden lg:flex' : 'flex')
                    }
                >
                    <div className="space-y-3 p-4">
                        <div className="flex items-center justify-between gap-2">
                            <h1 className="text-xl font-extrabold">Messages</h1>
                            <button
                                type="button"
                                className="myvibe-primary p-2.5"
                                title="New message"
                                aria-label="New message"
                                onClick={start}
                            >
                                <SquarePen size={18} />
                            </button>
                        </div>
                        <div className="relative">
                            <Search
                                size={16}
                                aria-hidden
                                className="myvibe-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
                            />
                            <input
                                type="search"
                                aria-label="Search friends"
                                placeholder="Search friends"
                                value={query}
                                ref={search}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                                onKeyDown={(event) => {
                                    if (event.key === 'Escape') clear();
                                }}
                                className="w-full border py-2 pr-9 pl-9 text-sm [&::-webkit-search-cancel-button]:hidden"
                            />
                            {searching && (
                                <button
                                    type="button"
                                    className="absolute top-1/2 right-1 -translate-y-1/2 p-2"
                                    aria-label="Show inbox"
                                    onClick={clear}
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </div>
                        <h2 className="myvibe-muted text-xs font-bold tracking-wide uppercase">
                            {searching ? 'New message' : 'Inbox'}
                        </h2>
                    </div>
                    <div
                        key={searching ? 'search' : 'inbox'}
                        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3"
                    >
                        {searching ? (
                            matches.length ? (
                                <ul>{matches.map((friend) => row(friend))}</ul>
                            ) : (
                                <p role="status" className="p-3 text-sm">
                                    {friends.length
                                        ? 'No matching friends.'
                                        : 'No friends to message yet.'}
                                </p>
                            )
                        ) : threads.length ? (
                            <ul>
                                {threads.map((thread) =>
                                    row(thread.user, thread),
                                )}
                            </ul>
                        ) : (
                            <p className="myvibe-muted p-3 text-sm">
                                No conversations yet. Search for a friend to
                                send your first message.
                            </p>
                        )}
                        {!friends.length && (
                            <Link
                                className="myvibe-link inline-block px-3 text-sm font-bold"
                                href={friendsIndex()}
                            >
                                Find friends
                            </Link>
                        )}
                    </div>
                </section>
                {contact ? (
                    <Conversation
                        key={contact.id}
                        guarded={guarded}
                        contact={contact}
                        messages={messages}
                        draft={drafts[contact.id] ?? ''}
                        onDraft={(value) =>
                            setDrafts((current) => ({
                                ...current,
                                [contact.id]: value,
                            }))
                        }
                    />
                ) : (
                    <section className="myvibe-panel hidden place-content-center justify-items-center gap-3 p-6 text-center lg:grid">
                        <MessageCircle
                            className="myvibe-icon"
                            size={40}
                            aria-hidden
                        />
                        <h2 className="text-xl font-bold">
                            Your conversations
                        </h2>
                        <p className="myvibe-muted max-w-xs text-sm">
                            Choose a chat from your inbox or start a
                            conversation with a friend.
                        </p>
                        <button
                            type="button"
                            className="myvibe-primary mt-2 flex items-center gap-2 px-4 py-2 text-sm"
                            onClick={start}
                        >
                            <SquarePen size={16} aria-hidden />
                            New message
                        </button>
                    </section>
                )}
            </div>
        </>
    );
}
