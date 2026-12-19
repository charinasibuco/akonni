import MemberAvatar from '@/components/member-avatar';
import { Form, http, Link, usePage } from '@inertiajs/react';
import {
    CircleAlert,
    Heart,
    MessageCircle,
    Plus,
    Send,
    Smile,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { store as report } from '@/routes/content-reports';
import { react } from '@/routes/posts';
import {
    destroy,
    index,
    store,
    update,
    react as reactToComment,
} from '@/routes/posts/comments';
import { show } from '@/routes/profiles';

const reactions = {
    love: { label: 'Love', icon: Heart },
    happy: { label: 'Happy', icon: Smile },
    wow: { label: 'Wow', icon: CircleAlert },
    support: { label: 'Support', icon: Plus },
};
type Reaction = keyof typeof reactions;
const ownActions = ['reply', 'edit', 'delete'] as const;
const visitorActions = ['reply', 'report'] as const;
const types = Object.keys(reactions) as Reaction[];

type ReactionState = Pick<Discussion, 'counts' | 'reaction'>;
type Comment = ReactionState & {
    id: number;
    author: { name: string; username: string; avatarUrl: string | null };
    createdAt: string;
    body: string;
    mine: boolean;
    replies: Thread;
};
type Thread = { items: Comment[]; more: boolean };
export type Discussion = {
    counts: Record<Reaction, number>;
    reaction: Reaction | null;
    commentCount: number;
    thread: Thread;
};

type Action = { id: number; mode: 'edit' | 'reply' | 'report' | 'delete' };
type Endpoint = { method: 'get' | 'post' | 'patch' | 'delete'; url: string };

function ReactionPicker({
    pickerId,
    busy,
    reaction,
    choose,
}: {
    pickerId: string;
    busy: boolean;
    reaction: Reaction | null;
    choose: (type: Reaction) => void;
}) {
    const picker = useRef<HTMLDivElement>(null);
    useEffect(() => {
        picker.current?.scrollIntoView({ block: 'nearest' });
    }, []);

    return (
        <div
            ref={picker}
            id={pickerId}
            className="discussion-picker"
            role="group"
            aria-label="Choose a reaction"
        >
            {types.map((type) => {
                const { label, icon: Icon } = reactions[type];
                return (
                    <button
                        type="button"
                        key={type}
                        disabled={busy}
                        onMouseDown={(event) => event.preventDefault()}
                        aria-pressed={reaction === type}
                        onClick={() => choose(type)}
                    >
                        <Icon size={19} aria-hidden />
                        {label}
                    </button>
                );
            })}
        </div>
    );
}

function CommentReactions({
    item,
    busy,
    choose,
    signedIn,
}: {
    item: Comment;
    busy: boolean;
    signedIn: boolean;
    choose: (type: Reaction) => void;
}) {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const pickerId = useId();
    const selected = item.reaction ? reactions[item.reaction] : null;
    const Icon = selected?.icon ?? Heart;
    function close() {
        setOpen(false);
        trigger.current?.focus();
    }
    return (
        <div
            className="flex min-w-0 flex-wrap items-center gap-x-2"
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    setOpen(false);
            }}
            onKeyDown={(event) => {
                if (event.key === 'Escape' && open) close();
            }}
        >
            {signedIn && (
                <button
                    type="button"
                    className="inline-flex items-center gap-1"
                    ref={trigger}
                    aria-expanded={open}
                    aria-controls={open ? pickerId : undefined}
                    aria-label={
                        'React to comment by ' +
                        item.author.name +
                        (selected ? ', ' + selected.label + ' selected' : '')
                    }
                    onClick={(event) => {
                        event.currentTarget.focus();
                        setOpen(!open);
                    }}
                >
                    <Icon size={14} aria-hidden />
                    {selected?.label ?? 'React'}
                </button>
            )}
            {types.map((type) => {
                const { icon: ReactionIcon, label } = reactions[type];
                return (
                    item.counts[type] > 0 && (
                        <span
                            key={type}
                            title={label}
                            className="inline-flex items-center gap-1"
                        >
                            <ReactionIcon size={14} aria-hidden />
                            <span className="sr-only">{label}</span>
                            {item.counts[type]}
                        </span>
                    )
                );
            })}
            {open && (
                <ReactionPicker
                    pickerId={pickerId}
                    busy={busy}
                    reaction={item.reaction}
                    choose={(type) => {
                        close();
                        choose(type);
                    }}
                />
            )}
        </div>
    );
}

function changeThread(
    thread: Thread,
    parent: number | null,
    change: (page: Thread) => Thread,
): Thread {
    if (parent === null) return change(thread);
    return {
        ...thread,
        items: thread.items.map((item) => ({
            ...item,
            replies:
                item.id === parent
                    ? change(item.replies)
                    : changeThread(item.replies, parent, change),
        })),
    };
}

function Composer({
    label,
    initial = '',
    busy,
    onSend,
    onCancel,
    inputRef,
}: {
    label: string;
    initial?: string;
    busy: boolean;
    onSend: (text: string) => Promise<boolean>;
    onCancel?: () => void;
    inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
    const [text, setText] = useState(initial);
    return (
        <form
            className="mt-2 flex flex-wrap items-center gap-2"
            onSubmit={async (event) => {
                event.preventDefault();
                if (text.trim() && (await onSend(text.trim()))) setText('');
            }}
        >
            <textarea
                ref={inputRef}
                aria-label={label}
                placeholder={label}
                rows={1}
                maxLength={1000}
                required
                disabled={busy}
                autoFocus={!!onCancel}
                value={text}
                onChange={(event) => setText(event.target.value)}
                className="min-w-0 flex-1 resize-y rounded-xl border p-2.5 text-sm"
            />
            <button
                type="submit"
                className="myvibe-primary grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
                aria-label={
                    initial
                        ? 'Save changes'
                        : onCancel
                          ? 'Send reply'
                          : 'Send comment'
                }
                disabled={busy || !text.trim()}
            >
                <Send size={17} aria-hidden />
            </button>
            {onCancel && (
                <button type="button" onClick={onCancel}>
                    Cancel
                </button>
            )}
        </form>
    );
}

export default function PostDiscussion({
    postId,
    initial,
}: {
    postId: number;
    initial: Discussion;
}) {
    const signedIn = !!usePage().props.auth.user;
    const [discussion, setDiscussion] = useState(initial);
    const [previous, setPrevious] = useState(initial);
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [action, setAction] = useState<Action | null>(null);
    const [reported, setReported] = useState<number[]>([]);
    const composer = useRef<HTMLTextAreaElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const pickerId = useId();
    if (previous !== initial) {
        setPrevious(initial);
        setDiscussion(initial);
    }
    const selected = discussion.reaction
        ? reactions[discussion.reaction]
        : null;
    const ReactionIcon = selected?.icon ?? Heart;

    async function send<T>(
        endpoint: Endpoint,
        data: object | undefined,
        success: (result: T) => void,
    ) {
        if (busy) return false;
        setBusy(true);
        setError('');
        try {
            const response = await http.getClient().request({
                ...endpoint,
                data,
                headers: { Accept: 'application/json' },
            });
            success(JSON.parse(response.data) as T);
            return true;
        } catch {
            setError(
                'Could not update this conversation. Check your connection or refresh to confirm you still have access.',
            );
            return false;
        } finally {
            setBusy(false);
        }
    }

    function choose(type: Reaction) {
        setOpen(false);
        trigger.current?.focus();
        void send<Discussion>(react(postId), { type }, (result) => {
            setDiscussion({ ...result, thread: discussion.thread });
        });
    }

    function add(body: string, parent: number | null) {
        return send<Comment>(
            store(postId),
            { body, parent_id: parent },
            (item) => {
                setDiscussion({
                    ...discussion,
                    commentCount: discussion.commentCount + 1,
                    thread: changeThread(discussion.thread, parent, (page) => ({
                        ...page,
                        items: [item, ...page.items],
                    })),
                });
                setAction(null);
            },
        );
    }

    function updateThread(
        parent: number | null,
        change: (page: Thread) => Thread,
    ) {
        setDiscussion((current) => ({
            ...current,
            thread: changeThread(current.thread, parent, change),
        }));
    }

    function edit(id: number, parent: number | null, body: string) {
        return send<{ body: string }>(
            update([postId, id]),
            { body },
            (result) => {
                updateThread(parent, (page) => ({
                    ...page,
                    items: page.items.map((comment) =>
                        comment.id === id
                            ? { ...comment, body: result.body }
                            : comment,
                    ),
                }));
                setAction(null);
            },
        );
    }

    function loadMore(parent: number | null, before?: number) {
        void send<Thread>(
            index(postId, { query: { parent_id: parent, before } }),
            undefined,
            (result) => {
                updateThread(parent, (page) => ({
                    items: [...page.items, ...result.items],
                    more: result.more,
                }));
            },
        );
    }

    function renderThread(
        thread: Thread,
        parent: number | null = null,
        depth = 0,
    ): React.ReactNode {
        return (
            <>
                {thread.items.map((item) => {
                    const mode = action?.id === item.id ? action.mode : null;
                    const time = new Date(item.createdAt);
                    return (
                        <div key={item.id} className="mt-3 min-w-0">
                            <div className="flex items-start gap-2">
                                <MemberAvatar {...item.author} />
                                <div className="min-w-0 flex-1">
                                    <div className="discussion-bubble wrap-anywhere">
                                        <div className="flex flex-wrap items-baseline gap-x-2">
                                            <Link
                                                href={show(
                                                    item.author.username,
                                                )}
                                                className="font-bold hover:underline"
                                            >
                                                {item.author.name}
                                            </Link>
                                            <time
                                                className="myvibe-muted text-xs"
                                                dateTime={item.createdAt}
                                            >
                                                {time.toLocaleString(
                                                    undefined,
                                                    {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: 'numeric',
                                                        minute: '2-digit',
                                                    },
                                                )}
                                            </time>
                                        </div>
                                        <p className="mt-1 whitespace-pre-wrap">
                                            {item.body}
                                        </p>
                                    </div>
                                    {(signedIn ||
                                        types.some(
                                            (type) => item.counts[type] > 0,
                                        )) && (
                                        <fieldset
                                            disabled={busy}
                                            className="discussion-links flex flex-wrap items-center gap-x-3"
                                        >
                                            <CommentReactions
                                                item={item}
                                                signedIn={signedIn}
                                                busy={busy}
                                                choose={(type) => {
                                                    void send<ReactionState>(
                                                        reactToComment([
                                                            postId,
                                                            item.id,
                                                        ]),
                                                        { type },
                                                        (result) =>
                                                            updateThread(
                                                                parent,
                                                                (page) => ({
                                                                    ...page,
                                                                    items: page.items.map(
                                                                        (
                                                                            comment,
                                                                        ) =>
                                                                            comment.id ===
                                                                            item.id
                                                                                ? {
                                                                                      ...comment,
                                                                                      ...result,
                                                                                  }
                                                                                : comment,
                                                                    ),
                                                                }),
                                                            ),
                                                    );
                                                }}
                                            />
                                            {signedIn &&
                                                (item.mine
                                                    ? ownActions
                                                    : visitorActions
                                                ).map((option) =>
                                                    option === 'report' &&
                                                    reported.includes(
                                                        item.id,
                                                    ) ? (
                                                        <span key={option}>
                                                            Reported
                                                        </span>
                                                    ) : (
                                                        <button
                                                            key={option}
                                                            type="button"
                                                            onClick={() =>
                                                                setAction({
                                                                    id: item.id,
                                                                    mode: option,
                                                                })
                                                            }
                                                        >
                                                            {option[0].toUpperCase() +
                                                                option.slice(1)}
                                                        </button>
                                                    ),
                                                )}
                                        </fieldset>
                                    )}
                                </div>
                            </div>
                            {mode === 'reply' && (
                                <Composer
                                    label={`Reply to ${item.author.name}`}
                                    busy={busy}
                                    onSend={(body) => add(body, item.id)}
                                    onCancel={() => setAction(null)}
                                />
                            )}
                            {mode === 'edit' && (
                                <Composer
                                    label="Edit comment"
                                    initial={item.body}
                                    busy={busy}
                                    onCancel={() => setAction(null)}
                                    onSend={(body) =>
                                        edit(item.id, parent, body)
                                    }
                                />
                            )}
                            {mode === 'delete' && (
                                <div className="flex flex-wrap items-center gap-3 text-sm">
                                    Delete this comment?
                                    <button
                                        disabled={busy}
                                        className="myvibe-link font-bold"
                                        onClick={() =>
                                            void send<Discussion>(
                                                destroy([postId, item.id]),
                                                undefined,
                                                (result) => {
                                                    setDiscussion(result);
                                                    setAction(null);
                                                },
                                            )
                                        }
                                    >
                                        Confirm delete
                                    </button>
                                    <button onClick={() => setAction(null)}>
                                        Cancel
                                    </button>
                                </div>
                            )}
                            {mode === 'report' && (
                                <Form
                                    action={report()}
                                    options={{ preserveScroll: true }}
                                    className="flex flex-wrap items-center gap-2"
                                    onSuccess={() => {
                                        setReported([...reported, item.id]);
                                        setAction(null);
                                    }}
                                >
                                    <input
                                        type="hidden"
                                        name="target_type"
                                        value="comment"
                                    />
                                    <input
                                        type="hidden"
                                        name="target_id"
                                        value={item.id}
                                    />
                                    <select
                                        name="reason"
                                        aria-label="Report reason"
                                        className="rounded border p-2"
                                    >
                                        <option value="harassment">
                                            Harassment
                                        </option>
                                        <option value="spam">Spam</option>
                                        <option value="sexual_content">
                                            Sexual content
                                        </option>
                                        <option value="impersonation">
                                            Impersonation
                                        </option>
                                        <option value="other">Other</option>
                                    </select>
                                    <button
                                        type="submit"
                                        className="myvibe-link font-bold"
                                    >
                                        Send report
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAction(null)}
                                    >
                                        Cancel
                                    </button>
                                </Form>
                            )}
                            {(item.replies.items.length > 0 ||
                                item.replies.more) && (
                                <div
                                    className={
                                        depth < 3 ? 'discussion-replies' : ''
                                    }
                                >
                                    {renderThread(
                                        item.replies,
                                        item.id,
                                        depth + 1,
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
                {thread.more && (
                    <button
                        className="myvibe-link mt-2 py-2 text-sm font-bold"
                        disabled={busy}
                        onClick={() =>
                            loadMore(parent, thread.items.at(-1)?.id)
                        }
                    >
                        {parent
                            ? thread.items.length
                                ? 'Load more replies'
                                : 'View replies'
                            : 'Load more comments'}
                    </button>
                )}
            </>
        );
    }

    return (
        <section
            className="post-discussion mt-4 text-sm"
            aria-label="Post discussion"
        >
            <div
                className="discussion-actions"
                onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget))
                        setOpen(false);
                }}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        setOpen(false);
                        trigger.current?.focus();
                    }
                }}
            >
                <div
                    className="discussion-totals flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-xs"
                    aria-live="polite"
                >
                    {types.map((type) => {
                        const { label, icon: Icon } = reactions[type];
                        return (
                            <span
                                key={type}
                                title={label}
                                className="inline-flex items-center gap-1"
                            >
                                <Icon
                                    className="myvibe-icon"
                                    size={16}
                                    aria-hidden
                                />
                                <span className="sr-only">{label} </span>
                                {discussion.counts[type]}
                            </span>
                        );
                    })}
                    <span className="ml-auto">
                        {discussion.commentCount}{' '}
                        {discussion.commentCount === 1 ? 'comment' : 'comments'}
                    </span>
                </div>
                {signedIn && (
                    <>
                        <button
                            type="button"
                            ref={trigger}
                            aria-disabled={busy}
                            aria-expanded={open}
                            aria-controls={open ? pickerId : undefined}
                            className={selected ? 'myvibe-secondary' : ''}
                            onClick={(event) => {
                                if (!busy) {
                                    event.currentTarget.focus();
                                    setOpen(!open);
                                }
                            }}
                        >
                            <ReactionIcon size={17} aria-hidden />
                            {selected?.label ?? 'React'}
                        </button>
                        {open && (
                            <ReactionPicker
                                pickerId={pickerId}
                                busy={busy}
                                reaction={discussion.reaction}
                                choose={choose}
                            />
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                setOpen(false);
                                composer.current?.focus();
                            }}
                        >
                            <MessageCircle size={17} aria-hidden />
                            Comment
                        </button>
                    </>
                )}
            </div>
            {error && (
                <p role="alert" className="mt-2">
                    {error}
                </p>
            )}
            <h3 className="mt-3 font-bold">Conversation</h3>
            {discussion.commentCount === 0 && (
                <p className="myvibe-muted my-2 text-sm">No comments yet.</p>
            )}
            {renderThread(discussion.thread)}
            {signedIn && (
                <Composer
                    inputRef={composer}
                    label="Join the conversation…"
                    busy={busy}
                    onSend={(body) => add(body, null)}
                />
            )}
        </section>
    );
}
