import { EmojiPicker, ImagePicker } from '@/components/discussion-input-tools';
import MemberAvatar from '@/components/member-avatar';
import MentionText from '@/components/mention-text';
import ReactionIcon from '@/components/reaction-icon';
import { Form, http, Link, usePage } from '@inertiajs/react';
import { Heart, MessageCircle, Send, X } from 'lucide-react';
import {
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type RefObject,
} from 'react';
import { store as report } from '@/routes/content-reports';
import { react, reactors as listReactors } from '@/routes/posts';
import {
    destroy,
    index,
    store,
    update,
    react as reactToComment,
} from '@/routes/posts/comments';
import { show } from '@/routes/profiles';
import {
    reactions,
    reactionPickerPosition,
    reactionTypes as types,
    summarizeReactions,
    type Reaction,
} from '@/lib/reactions';
import { useIsMobile } from '@/hooks/use-mobile';
import { isDesktopSubmitKey } from '@/lib/text-input';

const ownActions = ['reply', 'edit', 'delete'] as const;
const visitorActions = ['reply', 'report'] as const;

type ReactionState = Pick<Discussion, 'counts' | 'reaction'>;
type Comment = ReactionState & {
    id: number;
    author: { name: string; username: string; avatarUrl: string | null };
    createdAt: string;
    body: string;
    imageUrl?: string | null;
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

type ReactorPage = {
    items: {
        id: number;
        name: string;
        username: string;
        avatarUrl: string | null;
    }[];
    next: number | null;
};

function ReactionTotals({
    counts,
    summary,
    postId,
    commentId,
}: {
    counts: Discussion['counts'];
    summary: ReturnType<typeof summarizeReactions>;
    postId: number;
    commentId?: number;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const opener = useRef<HTMLButtonElement>(null);
    const request = useRef<AbortController | null>(null);
    const headingId = useId();
    const [type, setType] = useState<Reaction | null>(null);
    const [page, setPage] = useState<ReactorPage>({ items: [], next: null });
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => () => request.current?.abort(), []);

    async function load(reaction: Reaction, after?: number) {
        request.current?.abort();
        const controller = new AbortController();
        request.current = controller;
        setLoading(true);
        setFailed(false);
        try {
            const response = await fetch(
                listReactors.url(postId, {
                    query: { type: reaction, comment_id: commentId, after },
                }),
                {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                },
            );
            if (!response.ok) throw new Error('Reaction list unavailable');
            const result = (await response.json()) as ReactorPage;
            if (controller.signal.aborted) return;
            setPage((current) => ({
                items: after
                    ? [...current.items, ...result.items]
                    : result.items,
                next: result.next,
            }));
        } catch {
            if (!controller.signal.aborted) setFailed(true);
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }

    function selectReaction(reaction: Reaction) {
        setType(reaction);
        setPage({ items: [], next: null });
        void load(reaction);
    }

    if (!summary.total) return null;
    const label = `${summary.total} ${summary.total === 1 ? 'reaction' : 'reactions'}`;

    return (
        <>
            <button
                ref={opener}
                type="button"
                aria-haspopup="dialog"
                aria-label={`View ${label}`}
                className="inline-flex min-h-8 items-center gap-1.5 rounded px-1 font-semibold hover:underline"
                onClick={() => {
                    dialog.current?.showModal();
                    selectReaction(summary.ranked[0]);
                }}
            >
                <span className="flex -space-x-1">
                    {summary.ranked.slice(0, 3).map((reaction) => (
                        <ReactionIcon
                            key={reaction}
                            type={reaction}
                            size={16}
                        />
                    ))}
                </span>
                {summary.total}
            </button>
            <dialog
                ref={dialog}
                aria-labelledby={headingId}
                className="reaction-members-dialog fixed inset-0 m-auto max-h-[75dvh] w-[calc(100%_-_2rem)] max-w-sm overflow-y-auto p-4 backdrop:bg-black/50"
                onClose={() => {
                    request.current?.abort();
                    opener.current?.focus({ preventScroll: true });
                }}
            >
                <div className="flex items-center justify-between gap-3">
                    <h3 id={headingId} className="font-bold">
                        {label}
                    </h3>
                    <button
                        autoFocus
                        type="button"
                        aria-label="Close reactions"
                        className="grid size-9 place-items-center rounded-lg hover:underline"
                        onClick={() => dialog.current?.close()}
                    >
                        <X size={18} aria-hidden />
                    </button>
                </div>
                <div
                    role="group"
                    aria-label="Filter by reaction"
                    className="mb-3 flex flex-wrap gap-1.5"
                >
                    {summary.ranked.map((reaction) => (
                        <button
                            key={reaction}
                            type="button"
                            aria-pressed={type === reaction}
                            aria-label={`${reactions[reaction].label}: ${counts[reaction]}`}
                            title={reactions[reaction].label}
                            className={`inline-flex min-h-9 items-center gap-1 rounded-full border border-current/15 px-2 text-sm font-semibold ${type === reaction ? 'myvibe-primary' : 'myvibe-secondary'}`}
                            onClick={() => selectReaction(reaction)}
                        >
                            <ReactionIcon type={reaction} />
                            {counts[reaction]}
                        </button>
                    ))}
                </div>
                <ul className="grid gap-1">
                    {page.items.map((member) => (
                        <li key={member.id}>
                            <Link
                                href={show.url(member.username)}
                                className="flex min-h-10 items-center gap-2 rounded-lg wrap-anywhere hover:underline"
                                onClick={() => dialog.current?.close()}
                            >
                                <MemberAvatar
                                    name={member.name}
                                    avatarUrl={member.avatarUrl}
                                />
                                <span>{member.name}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
                {loading && (
                    <p role="status" className="mt-2">
                        Loading reactions…
                    </p>
                )}
                {failed && (
                    <p role="alert" className="mt-2">
                        Couldn’t load reactions.
                    </p>
                )}
                {!loading && !failed && page.items.length === 0 && (
                    <p className="mt-2">No visible reactions.</p>
                )}
                {(page.next || failed) && type && (
                    <button
                        type="button"
                        disabled={loading}
                        className="myvibe-secondary mt-3 rounded-lg px-3 py-2"
                        onClick={() => void load(type, page.next ?? undefined)}
                    >
                        {failed ? 'Try again' : 'Load more'}
                    </button>
                )}
            </dialog>
        </>
    );
}

function ReactionPicker({
    trigger,
    pickerId,
    busy,
    reaction,
    choose,
    setOpen,
}: {
    trigger: RefObject<HTMLButtonElement | null>;
    pickerId: string;
    busy: boolean;
    reaction: Reaction | null;
    choose: (type: Reaction) => void;
    setOpen: (open: boolean) => void;
}) {
    const picker = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const popup = picker.current;
        const anchor = trigger.current;
        if (!popup || !anchor) return;
        const viewport = window.visualViewport;
        popup.showPopover();

        function position() {
            if (!popup || !anchor) return;
            const width = viewport?.width ?? window.innerWidth;
            const height = viewport?.height ?? window.innerHeight;
            popup.style.maxWidth = `${width - 16}px`;
            popup.style.maxHeight = `${height - 16}px`;
            const { left, top, visible } = reactionPickerPosition(
                anchor.getBoundingClientRect(),
                popup.getBoundingClientRect(),
                {
                    left: viewport?.offsetLeft ?? 0,
                    top: viewport?.offsetTop ?? 0,
                    width,
                    height,
                },
            );
            popup.style.left = `${left}px`;
            popup.style.top = `${top}px`;
            popup.style.visibility = visible ? 'visible' : 'hidden';
        }

        function dismissOutside(event: PointerEvent) {
            if (!(event.target instanceof Node)) return;
            if (
                !popup?.contains(event.target) &&
                !anchor?.contains(event.target)
            ) {
                setOpen(false);
            }
        }

        position();
        document.addEventListener('pointerdown', dismissOutside, true);
        window.addEventListener('resize', position);
        window.addEventListener('scroll', position, true);
        viewport?.addEventListener('resize', position);
        viewport?.addEventListener('scroll', position);
        return () => {
            document.removeEventListener('pointerdown', dismissOutside, true);
            window.removeEventListener('resize', position);
            window.removeEventListener('scroll', position, true);
            viewport?.removeEventListener('resize', position);
            viewport?.removeEventListener('scroll', position);
            if (popup.matches(':popover-open')) popup.hidePopover();
        };
    }, [trigger, setOpen]);

    return (
        <div
            ref={picker}
            id={pickerId}
            className="discussion-picker"
            popover="manual"
            role="group"
            aria-label="Choose a reaction"
        >
            {types.map((type) => {
                const { label } = reactions[type];
                return (
                    <button
                        type="button"
                        key={type}
                        disabled={busy}
                        onMouseDown={(event) => event.preventDefault()}
                        aria-pressed={reaction === type}
                        onClick={() => choose(type)}
                    >
                        <ReactionIcon type={type} size={26} />
                        <span>{label}</span>
                    </button>
                );
            })}
        </div>
    );
}

function CommentReactions({
    item,
    postId,
    busy,
    choose,
    signedIn,
}: {
    item: Comment;
    postId: number;
    busy: boolean;
    signedIn: boolean;
    choose: (type: Reaction) => void;
}) {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const pickerId = useId();
    const selected = item.reaction ? reactions[item.reaction] : null;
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
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => {
                        event.currentTarget.focus({ preventScroll: true });
                        setOpen(!open);
                    }}
                >
                    {item.reaction ? (
                        <ReactionIcon type={item.reaction} size={16} />
                    ) : (
                        <Heart size={14} aria-hidden />
                    )}
                    {selected?.label ?? 'React'}
                </button>
            )}
            <ReactionTotals
                counts={item.counts}
                summary={summarizeReactions(item.counts)}
                postId={postId}
                commentId={item.id}
            />
            {open && (
                <ReactionPicker
                    trigger={trigger}
                    setOpen={setOpen}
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
    editing = false,
    hasImage = false,
    busy,
    onSend,
    onCancel,
    inputRef,
}: {
    label: string;
    initial?: string;
    busy: boolean;
    onSend: (text: string, image: File | null) => Promise<boolean>;
    editing?: boolean;
    hasImage?: boolean;
    onCancel?: () => void;
    inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
    const isMobile = useIsMobile();
    const [text, setText] = useState(initial);
    const [file, setFile] = useState<File | null>(null);
    const [imagePending, setImagePending] = useState(false);
    const localField = useRef<HTMLTextAreaElement>(null);
    const field = inputRef ?? localField;
    const canSend = Boolean(text.trim() || file || hasImage);
    return (
        <form
            data-unsaved-draft={!!text || !!file || imagePending || undefined}
            className="mt-2 flex flex-wrap items-center gap-2"
            onSubmit={async (event) => {
                event.preventDefault();
                if (
                    !imagePending &&
                    canSend &&
                    (await onSend(text.trim(), file))
                ) {
                    setText('');
                    setFile(null);
                }
            }}
        >
            <textarea
                ref={field}
                aria-label={label}
                placeholder={label}
                rows={1}
                maxLength={1000}
                disabled={busy}
                autoFocus={!!onCancel}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                    if (!isDesktopSubmitKey(event, isMobile)) return;
                    event.preventDefault();
                    if (!busy && !imagePending && canSend && !event.repeat) {
                        event.currentTarget.form?.requestSubmit();
                    }
                }}
                className="min-w-0 flex-1 resize-none rounded-xl border p-2.5 text-sm"
            />
            <div className="flex w-full flex-wrap items-center gap-2">
                <EmojiPicker field={field} onChange={setText} />
                {!editing && (
                    <ImagePicker
                        file={file}
                        onChange={setFile}
                        onPreparing={setImagePending}
                    />
                )}
                <button
                    type="submit"
                    className="myvibe-primary grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
                    aria-label={
                        editing
                            ? 'Save changes'
                            : onCancel
                              ? 'Send reply'
                              : 'Send comment'
                    }
                    disabled={busy || imagePending || !canSend}
                >
                    <Send size={17} aria-hidden />
                </button>
                {onCancel && (
                    <button type="button" onClick={onCancel}>
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );
}

export default function PostDiscussion({
    postId,
    initial,
    initiallyExpanded = false,
}: {
    postId: number;
    initial: Discussion;
    initiallyExpanded?: boolean;
}) {
    const signedIn = !!usePage().props.auth.user;
    const [discussion, setDiscussion] = useState(initial);
    const [previous, setPrevious] = useState(initial);
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState(initiallyExpanded);
    const conversationId = useId();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [action, setAction] = useState<Action | null>(null);
    const [reported, setReported] = useState<number[]>([]);
    const composer = useRef<HTMLTextAreaElement>(null);
    const focusComposer = useRef(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const pickerId = useId();
    if (previous !== initial) {
        setPrevious(initial);
        setDiscussion(initial);
    }
    const summary = summarizeReactions(discussion.counts);
    const selected = discussion.reaction
        ? reactions[discussion.reaction]
        : null;
    function toggleConversation() {
        setOpen(false);
        focusComposer.current = !expanded;
        setExpanded(!expanded);
    }

    useEffect(() => {
        if (expanded && focusComposer.current) {
            composer.current?.focus({ preventScroll: true });
            focusComposer.current = false;
        }
    }, [expanded]);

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
        } catch (error) {
            const response = (
                error as { response?: { status: number; data: string } }
            ).response;
            if (response?.status === 422) {
                try {
                    const { message } = JSON.parse(response.data) as {
                        message?: string;
                    };
                    if (message) {
                        setError(message);
                        return false;
                    }
                } catch {
                    // Fall back to the general message.
                }
            }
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

    function add(body: string, parent: number | null, image: File | null) {
        const data = new FormData();
        data.set('body', body);
        if (parent !== null) data.set('parent_id', String(parent));
        if (image) data.set('image', image);
        return send<Comment>(store(postId), data, (item) => {
            setDiscussion({
                ...discussion,
                commentCount: discussion.commentCount + 1,
                thread: changeThread(discussion.thread, parent, (page) => ({
                    ...page,
                    items: [item, ...page.items],
                })),
            });
            setAction(null);
        });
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
                                            <MentionText text={item.body} />
                                        </p>
                                        {item.imageUrl && (
                                            <img
                                                src={item.imageUrl}
                                                alt="Image attached to comment"
                                                className="mt-2 max-h-80 max-w-full rounded-lg object-contain"
                                                loading="lazy"
                                            />
                                        )}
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
                                                postId={postId}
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
                                    onSend={(body, image) =>
                                        add(body, item.id, image)
                                    }
                                    onCancel={() => setAction(null)}
                                />
                            )}
                            {mode === 'edit' && (
                                <Composer
                                    label="Edit comment"
                                    initial={item.body}
                                    editing
                                    hasImage={!!item.imageUrl}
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
                    if (event.key === 'Escape' && open) {
                        setOpen(false);
                        trigger.current?.focus();
                    }
                }}
            >
                {(summary.total > 0 || discussion.commentCount > 0) && (
                    <div
                        className="discussion-totals flex flex-wrap items-center gap-x-3 gap-y-1 py-1 text-xs"
                        aria-live="polite"
                    >
                        <ReactionTotals
                            counts={discussion.counts}
                            summary={summary}
                            postId={postId}
                        />
                        {discussion.commentCount > 0 && (
                            <button
                                type="button"
                                className="ml-auto min-h-8 rounded px-1 font-semibold hover:underline"
                                aria-expanded={expanded}
                                aria-controls={conversationId}
                                onClick={toggleConversation}
                            >
                                {discussion.commentCount}{' '}
                                {discussion.commentCount === 1
                                    ? 'comment'
                                    : 'comments'}
                            </button>
                        )}
                    </div>
                )}
                {signedIn && (
                    <>
                        <button
                            type="button"
                            ref={trigger}
                            aria-disabled={busy}
                            aria-expanded={open}
                            aria-controls={open ? pickerId : undefined}
                            className={selected ? 'myvibe-secondary' : ''}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={(event) => {
                                if (!busy) {
                                    event.currentTarget.focus({
                                        preventScroll: true,
                                    });
                                    setOpen(!open);
                                }
                            }}
                        >
                            {discussion.reaction ? (
                                <ReactionIcon type={discussion.reaction} />
                            ) : (
                                <Heart size={17} aria-hidden />
                            )}
                            {selected?.label ?? 'React'}
                        </button>
                        {open && (
                            <ReactionPicker
                                trigger={trigger}
                                setOpen={setOpen}
                                pickerId={pickerId}
                                busy={busy}
                                reaction={discussion.reaction}
                                choose={choose}
                            />
                        )}
                    </>
                )}
                <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={conversationId}
                    onClick={toggleConversation}
                >
                    <MessageCircle size={17} aria-hidden />
                    {signedIn ? 'Comment' : 'Comments'}
                </button>
            </div>
            <p
                role="status"
                className={busy ? 'myvibe-muted mt-2 text-xs' : 'sr-only'}
            >
                {busy ? 'Updating discussion…' : ''}
            </p>
            {error && (
                <p role="alert" className="mt-2">
                    {error}
                </p>
            )}
            <div id={conversationId} hidden={!expanded}>
                <h3 className="mt-3 font-bold">Conversation</h3>
                {discussion.commentCount === 0 && (
                    <p className="myvibe-muted my-2 text-sm">
                        No comments yet.
                    </p>
                )}
                {renderThread(discussion.thread)}
                {signedIn && (
                    <Composer
                        inputRef={composer}
                        label="Join the conversation…"
                        busy={busy}
                        onSend={(body, image) => add(body, null, image)}
                    />
                )}
            </div>
        </section>
    );
}
