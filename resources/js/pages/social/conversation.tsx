import { Form, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    CheckCheck,
    EllipsisVertical,
    FileAudio,
    ImagePlus,
    Paperclip,
    Pencil,
    Send,
    Trash2,
    X,
} from 'lucide-react';
import {
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    type RefObject,
} from 'react';
import MemberAvatar from '@/components/member-avatar';
import MentionText from '@/components/mention-text';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { PollingContext } from '@/hooks/use-polling-activity';
import { photoAccept, preparePhoto } from '@/lib/prepare-photo';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';
import { destroy, index, react, store, update } from '@/routes/messages';
import { show } from '@/routes/profiles';
import { reactions, reactionTypes, type Reaction } from '@/lib/reactions';
import ReactionIcon from '@/components/reaction-icon';
import { useIsMobile } from '@/hooks/use-mobile';
import { isDesktopSubmitKey } from '@/lib/text-input';

export type Contact = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
};
type AttachmentType = 'image' | 'audio';

export type Message = {
    attachment?: { type: AttachmentType; url: string } | null;
    id: number;
    body: string;
    isMine: boolean;
    createdAt: string | null;
    reaction: Reaction | null;
    contactReaction: Reaction | null;
    readAt: string | null;
};

export default function Conversation({
    contact,
    messages,
    draft,
    onDraft,
    guarded,
}: {
    contact: Contact;
    messages: Message[];
    draft: string;
    onDraft: (value: string) => void;
    guarded: RefObject<boolean>;
}) {
    const isMobile = useIsMobile();
    const { sessionIssue } = useContext(PollingContext);
    const { user, avatarUrl } = usePage().props.auth;
    const messageHeaders = { 'X-Akonni-Message-User': String(user.id) };
    const history = useRef<HTMLOListElement>(null);
    const input = useRef<HTMLTextAreaElement>(null);
    const tools = useRef<HTMLDetailsElement>(null);
    const photo = usePhotoPreparation();
    const [editing, setEditing] = useState<number | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [reacting, setReacting] = useState(false);
    const [reactionError, setReactionError] = useState('');
    const actions = useRef<HTMLDivElement>(null);
    const keyboardOpen = useRef(false);
    const press = useRef<{ timer: number; x: number; y: number } | null>(null);
    const moved = useRef(false);
    const selected = messages.find((message) => message.id === selectedId);

    function cancelPress() {
        if (press.current) window.clearTimeout(press.current.timer);
        press.current = null;
    }

    useEffect(() => () => cancelPress(), []);
    useLayoutEffect(() => {
        const popup = actions.current;
        const row = history.current?.querySelector<HTMLElement>(
            `[data-message-id="${selectedId}"]`,
        );
        const anchor = row?.querySelector<HTMLButtonElement>(
            '[data-message-options]',
        );
        if (!popup || !row || !anchor || !selected) return;

        if (!popup.matches(':popover-open')) popup.showPopover();

        function position() {
            if (!popup || !anchor) return;
            const bounds = anchor.getBoundingClientRect();
            const left = Math.max(
                8,
                Math.min(
                    bounds.left,
                    window.innerWidth - popup.offsetWidth - 8,
                ),
            );
            const above = bounds.top - popup.offsetHeight - 6;
            const top = above >= 8 ? above : bounds.bottom + 6;
            popup.style.left = `${left}px`;
            popup.style.top = `${Math.max(8, Math.min(top, window.innerHeight - popup.offsetHeight - 8))}px`;
        }

        function dismissOutside(event: PointerEvent) {
            if (
                !popup?.contains(event.target as Node) &&
                !row?.contains(event.target as Node)
            ) {
                setSelectedId(null);
            }
        }

        function dismissEscape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setSelectedId(null);
                anchor?.focus({ preventScroll: true });
            }
        }

        position();
        if (keyboardOpen.current) {
            popup
                .querySelector<HTMLButtonElement>('button')
                ?.focus({ preventScroll: true });
            keyboardOpen.current = false;
        }
        window.addEventListener('resize', position);
        document.addEventListener('pointerdown', dismissOutside);
        document.addEventListener('keydown', dismissEscape);
        return () => {
            window.removeEventListener('resize', position);
            document.removeEventListener('pointerdown', dismissOutside);
            document.removeEventListener('keydown', dismissEscape);
            if (popup.matches(':popover-open')) popup.hidePopover();
        };
    }, [selectedId, selected]);

    function openActions(id: number, keyboard = false) {
        if (sessionIssue) return;
        cancelPress();
        keyboardOpen.current = keyboard;
        setReactionError('');
        setSelectedId(id);
    }

    function chooseReaction(type: Reaction) {
        if (!selected || reacting || sessionIssue) return;
        setReacting(true);
        setReactionError('');
        router.post(
            react.url(selected.id),
            {
                type: selected.reaction === type ? null : type,
            },
            {
                headers: messageHeaders,
                preserveScroll: true,
                onSuccess: () =>
                    setSelectedId((id) => (id === selected.id ? null : id)),
                onError: () =>
                    setReactionError(
                        'Could not save your reaction. Try again.',
                    ),
                onFinish: () => setReacting(false),
            },
        );
    }

    useLayoutEffect(() => {
        guarded.current =
            selectedId !== null ||
            editing !== null ||
            photo.pending ||
            reacting;
        return () => {
            guarded.current = false;
        };
    }, [guarded, selectedId, editing, photo.pending, reacting]);
    const [attachment, setAttachment] = useState<{
        file: File;
        type: AttachmentType;
    } | null>(null);
    const [thumbnail, setThumbnail] = useState<{ file: File; url: string }>();
    useEffect(() => {
        if (attachment?.type !== 'image') return;
        const url = URL.createObjectURL(attachment.file);
        setThumbnail({ file: attachment.file, url });
        return () => URL.revokeObjectURL(url);
    }, [attachment]);
    const newest = messages.at(-1)?.id;
    useEffect(() => {
        const list = history.current;
        if (list) list.scrollTop = list.scrollHeight;
    }, [newest, contact.id]);

    return (
        <section
            className="myvibe-panel flex min-h-0 min-w-0 flex-col overflow-hidden"
            aria-label={'Conversation with ' + contact.name}
        >
            <header className="flex shrink-0 items-center gap-3 border-b border-(--myvibe-panel-border) p-2.5 sm:p-4">
                <Link
                    href={index()}
                    preserveState
                    preserveScroll
                    aria-label="Back to inbox"
                    className="myvibe-link p-1 lg:hidden"
                >
                    <ArrowLeft size={20} />
                </Link>
                <Link
                    className="flex min-w-0 items-center gap-3"
                    href={show(contact.username)}
                >
                    <MemberAvatar {...contact} />
                    <div className="min-w-0">
                        <h2 className="truncate font-bold">{contact.name}</h2>
                        <p className="myvibe-muted truncate text-xs">
                            @{contact.username}
                        </p>
                    </div>
                </Link>
            </header>
            <ol
                ref={history}
                aria-label="Message history"
                aria-live="polite"
                className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4"
                onScroll={() => {
                    if (press.current) moved.current = true;
                    cancelPress();
                    setSelectedId(null);
                }}
            >
                {messages.length === 0 && (
                    <li className="myvibe-muted py-8 text-center text-sm">
                        Send a message to start your conversation.
                    </li>
                )}
                {messages.map((message) => (
                    <li
                        key={message.id}
                        data-message-id={message.id}
                        data-message-attachment={message.attachment?.type}
                        onPointerDown={(event) => {
                            moved.current = false;
                            cancelPress();
                            if (
                                editing === message.id ||
                                !event.isPrimary ||
                                event.button !== 0 ||
                                (event.target as Element).closest(
                                    'button, audio, textarea, input, form',
                                )
                            )
                                return;
                            if (
                                event.pointerType === 'touch' ||
                                event.pointerType === 'pen'
                            ) {
                                press.current = {
                                    x: event.clientX,
                                    y: event.clientY,
                                    timer: window.setTimeout(
                                        () => openActions(message.id),
                                        500,
                                    ),
                                };
                            }
                        }}
                        onPointerMove={(event) => {
                            if (
                                press.current &&
                                Math.hypot(
                                    event.clientX - press.current.x,
                                    event.clientY - press.current.y,
                                ) > 10
                            ) {
                                moved.current = true;
                                cancelPress();
                            }
                        }}
                        onPointerUp={cancelPress}
                        onPointerLeave={cancelPress}
                        onPointerCancel={() => {
                            moved.current = true;
                            cancelPress();
                        }}
                        onContextMenu={(event) => {
                            if (
                                editing === message.id ||
                                (event.target as Element).closest(
                                    'audio, textarea, input, form',
                                )
                            )
                                return;
                            event.preventDefault();
                            if (!moved.current) openActions(message.id);
                        }}
                        onClick={(event) => {
                            if (
                                editing === message.id ||
                                moved.current ||
                                (event.target as Element).closest(
                                    'button, a, audio, textarea, input, form',
                                )
                            )
                                return;
                            if (!window.getSelection()?.toString())
                                openActions(message.id);
                        }}
                        className={`flex w-fit max-w-full touch-pan-y items-center gap-1 ${message.isMine ? 'ml-auto' : 'flex-row-reverse'}`}
                    >
                        {editing !== message.id && (
                            <button
                                type="button"
                                data-message-options
                                disabled={!!sessionIssue}
                                title="Message options"
                                aria-label="Message options"
                                aria-expanded={selectedId === message.id}
                                aria-controls="message-options"
                                onClick={(event) =>
                                    selectedId === message.id
                                        ? setSelectedId(null)
                                        : openActions(
                                              message.id,
                                              event.detail === 0,
                                          )
                                }
                                className="myvibe-muted grid size-7 shrink-0 place-items-center rounded-full border border-current/20 hover:bg-current/10 focus-visible:outline-2"
                            >
                                <EllipsisVertical
                                    size={17}
                                    aria-hidden="true"
                                />
                            </button>
                        )}
                        <div
                            className={`min-w-0 ${message.attachment?.type === 'audio' ? 'flex-1' : ''} rounded-(--myvibe-panel-radius) px-3 py-2 text-sm wrap-anywhere sm:px-4 ${message.isMine ? 'bg-(--myvibe-button-background) text-(--myvibe-button-text)' : 'myvibe-secondary'}`}
                        >
                            <span className="sr-only">
                                {message.isMine ? 'You' : contact.name}{' '}
                            </span>
                            {message.isMine && editing === message.id ? (
                                <Form
                                    action={update(message.id)}
                                    headers={messageHeaders}
                                    onBefore={() => !sessionIssue}
                                    options={{ preserveScroll: true }}
                                    onSuccess={() => setEditing(null)}
                                    className="grid gap-2"
                                >
                                    {({ processing, errors }) => (
                                        <>
                                            <textarea
                                                autoFocus
                                                name="body"
                                                aria-label="Edit message text"
                                                defaultValue={message.body}
                                                required={!message.attachment}
                                                maxLength={2000}
                                                rows={3}
                                                onKeyDown={(event) => {
                                                    if (
                                                        !isDesktopSubmitKey(
                                                            event,
                                                            isMobile,
                                                        )
                                                    )
                                                        return;
                                                    event.preventDefault();
                                                    if (
                                                        !processing &&
                                                        !event.repeat
                                                    ) {
                                                        event.currentTarget.form?.requestSubmit();
                                                    }
                                                }}
                                                className="myvibe-panel w-full min-w-40 resize-none rounded-lg border p-2 text-sm"
                                            />
                                            {errors.body && (
                                                <p role="alert">
                                                    {errors.body}
                                                </p>
                                            )}
                                            <div className="flex flex-wrap justify-end gap-2">
                                                <button
                                                    type="button"
                                                    disabled={processing}
                                                    onClick={() =>
                                                        setEditing(null)
                                                    }
                                                    className="myvibe-secondary rounded-lg px-3 py-1"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={
                                                        processing ||
                                                        !!sessionIssue
                                                    }
                                                    className="myvibe-secondary rounded-lg px-3 py-1 font-bold"
                                                >
                                                    Save
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </Form>
                            ) : (
                                message.body && (
                                    <p className="cursor-pointer whitespace-pre-wrap select-none sm:select-text">
                                        <MentionText text={message.body} />
                                    </p>
                                )
                            )}
                            {message.attachment?.type === 'image' && (
                                <a
                                    href={message.attachment.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Open attached photo"
                                >
                                    <img
                                        src={message.attachment.url}
                                        alt="Photo attached to message"
                                        className="max-h-64 max-w-full rounded-lg object-contain"
                                        loading="lazy"
                                    />
                                </a>
                            )}
                            {message.attachment?.type === 'audio' && (
                                <audio
                                    controls
                                    preload="none"
                                    src={message.attachment.url}
                                    className="w-full max-w-full"
                                    aria-label="Audio message"
                                />
                            )}
                            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                                <small className="text-xs opacity-85">
                                    {message.createdAt}
                                </small>
                                {message.isMine && (
                                    <span
                                        className="inline-flex items-center gap-0.5 text-xs opacity-90"
                                        title={
                                            message.readAt
                                                ? 'Read by recipient'
                                                : 'Sent'
                                        }
                                    >
                                        {message.readAt ? (
                                            <CheckCheck
                                                size={15}
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Check
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        )}
                                        {message.readAt ? 'Read' : 'Sent'}
                                    </span>
                                )}
                                {(message.reaction ||
                                    message.contactReaction) && (
                                    <div className="flex items-center gap-1">
                                        {[
                                            {
                                                type: message.reaction,
                                                who: 'You',
                                                id: 'mine',
                                            },
                                            {
                                                type: message.contactReaction,
                                                who: contact.name,
                                                id: 'contact',
                                            },
                                        ].map(({ type, who, id }) => {
                                            if (!type) return null;
                                            const { label } = reactions[type];
                                            return (
                                                <span
                                                    key={id}
                                                    role="img"
                                                    title={`${who}: ${label}`}
                                                    aria-label={`${who}: ${label}`}
                                                    className="grid size-6 place-items-center"
                                                >
                                                    <ReactionIcon type={type} />
                                                </span>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                        <span
                            className="shrink-0 self-end"
                            title={message.isMine ? user.name : contact.name}
                        >
                            <MemberAvatar
                                name={message.isMine ? user.name : contact.name}
                                avatarUrl={
                                    message.isMine
                                        ? avatarUrl
                                        : contact.avatarUrl
                                }
                            />
                        </span>
                    </li>
                ))}
            </ol>
            <div
                ref={actions}
                id="message-options"
                popover="manual"
                role="group"
                aria-label="Message options"
                className="myvibe-panel fixed inset-auto m-0 w-max max-w-[calc(100vw-1rem)] rounded-2xl border p-1.5 text-start shadow-lg"
            >
                {selected && (
                    <div className="grid gap-1">
                        <div className="flex flex-wrap items-center gap-1">
                            <div
                                className="flex items-center gap-0.5"
                                role="group"
                                aria-label="React to message"
                            >
                                {reactionTypes.map((type) => {
                                    const { label } = reactions[type];
                                    return (
                                        <button
                                            key={type}
                                            type="button"
                                            disabled={
                                                reacting || !!sessionIssue
                                            }
                                            aria-pressed={
                                                selected.reaction === type
                                            }
                                            aria-label={
                                                selected.reaction === type
                                                    ? `Remove ${label} reaction`
                                                    : `React with ${label}`
                                            }
                                            title={
                                                selected.reaction === type
                                                    ? `Remove ${label} reaction`
                                                    : label
                                            }
                                            onClick={() => chooseReaction(type)}
                                            className={`grid size-9 place-items-center rounded-full disabled:opacity-50 ${selected.reaction === type ? 'myvibe-secondary ring-2 ring-current' : 'hover:bg-current/5'}`}
                                        >
                                            <ReactionIcon
                                                type={type}
                                                size={24}
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                            {selected.isMine && (
                                <div className="flex items-center gap-0.5 border-l border-current/15 pl-1">
                                    <button
                                        type="button"
                                        disabled={reacting || !!sessionIssue}
                                        aria-label="Edit message"
                                        title="Edit message"
                                        className="grid size-9 place-items-center rounded-full hover:bg-current/10"
                                        onClick={() => {
                                            setEditing(selected.id);
                                            setSelectedId(null);
                                        }}
                                    >
                                        <Pencil size={17} aria-hidden="true" />
                                    </button>
                                    <Form
                                        action={destroy(selected.id)}
                                        headers={messageHeaders}
                                        options={{ preserveScroll: true }}
                                        onBefore={() =>
                                            !sessionIssue &&
                                            window.confirm(
                                                'Delete this message for everyone?',
                                            )
                                        }
                                        onSuccess={() =>
                                            setSelectedId((id) =>
                                                id === selected.id ? null : id,
                                            )
                                        }
                                    >
                                        {({ processing }) => (
                                            <button
                                                type="submit"
                                                disabled={
                                                    processing ||
                                                    reacting ||
                                                    !!sessionIssue
                                                }
                                                aria-label="Delete message"
                                                title="Delete message"
                                                className="grid size-9 place-items-center rounded-full text-rose-600 hover:bg-current/10"
                                            >
                                                <Trash2
                                                    size={17}
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        )}
                                    </Form>
                                </div>
                            )}
                        </div>
                        {reactionError && (
                            <p role="alert" className="max-w-60 px-1 text-xs">
                                {reactionError}
                            </p>
                        )}
                    </div>
                )}
            </div>
            <Form
                action={store(contact.id)}
                headers={messageHeaders}
                data-unsaved-draft={
                    !!attachment ||
                    photo.pending ||
                    editing !== null ||
                    undefined
                }
                onBefore={() => !photo.pending && !sessionIssue}
                options={{ preserveScroll: true }}
                transform={(data) =>
                    attachment
                        ? { ...data, [attachment.type]: attachment.file }
                        : data
                }
                onSuccess={() => {
                    onDraft('');
                    setAttachment(null);
                    input.current?.focus();
                }}
                className="message-composer shrink-0 border-t border-(--myvibe-panel-border) p-2.5 sm:p-3"
            >
                {({ processing, progress, errors }) => (
                    <>
                        <div className="flex items-end gap-2">
                            <details
                                ref={tools}
                                className="relative shrink-0"
                                onKeyDown={(event) => {
                                    if (
                                        event.key === 'Escape' &&
                                        tools.current?.open
                                    ) {
                                        tools.current.open = false;
                                        tools.current
                                            .querySelector('summary')
                                            ?.focus();
                                    }
                                }}
                            >
                                <summary
                                    aria-label="Attach a file"
                                    title="Attach a file"
                                    className="myvibe-secondary grid size-11 cursor-pointer list-none place-items-center rounded-lg [&::-webkit-details-marker]:hidden"
                                >
                                    <Paperclip size={18} aria-hidden="true" />
                                </summary>
                                <div className="myvibe-panel absolute bottom-full left-0 z-10 mb-1 w-44 rounded-lg border p-1 shadow-lg">
                                    {(
                                        [
                                            {
                                                type: 'image',
                                                icon: ImagePlus,
                                                label: 'Attach photo',
                                                accept: photoAccept,
                                            },
                                            {
                                                type: 'audio',
                                                icon: FileAudio,
                                                label: 'Attach audio',
                                                accept: '.mp3,.wav,.ogg,.oga',
                                            },
                                        ] as const
                                    ).map(
                                        ({
                                            type,
                                            icon: Icon,
                                            label,
                                            accept,
                                        }) => (
                                            <label
                                                key={type}
                                                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 font-semibold focus-within:outline-2"
                                            >
                                                <Icon
                                                    size={17}
                                                    aria-hidden="true"
                                                />
                                                {label}
                                                <input
                                                    type="file"
                                                    aria-label={label}
                                                    disabled={
                                                        processing ||
                                                        photo.pending
                                                    }
                                                    className="sr-only"
                                                    accept={accept}
                                                    onChange={(event) => {
                                                        const file =
                                                            event.currentTarget
                                                                .files?.[0];
                                                        event.currentTarget.value =
                                                            '';
                                                        if (tools.current)
                                                            tools.current.open = false;
                                                        if (!file) return;
                                                        if (type === 'image') {
                                                            void photo.prepare(
                                                                (report) =>
                                                                    preparePhoto(
                                                                        file,
                                                                        photo
                                                                            .limits
                                                                            .attachment,
                                                                        false,
                                                                        report,
                                                                    ),
                                                                (prepared) => {
                                                                    setAttachment(
                                                                        {
                                                                            file: prepared,
                                                                            type,
                                                                        },
                                                                    );
                                                                },
                                                                {
                                                                    files: [
                                                                        file,
                                                                    ],
                                                                },
                                                            );
                                                        } else {
                                                            photo.reset();
                                                            setAttachment({
                                                                file,
                                                                type,
                                                            });
                                                        }
                                                    }}
                                                />
                                            </label>
                                        ),
                                    )}
                                </div>
                            </details>
                            <textarea
                                name="body"
                                ref={input}
                                value={draft}
                                onChange={(event) =>
                                    onDraft(event.target.value)
                                }
                                onKeyDown={(event) => {
                                    if (!isDesktopSubmitKey(event, isMobile))
                                        return;
                                    event.preventDefault();
                                    if (
                                        !processing &&
                                        !sessionIssue &&
                                        !photo.pending &&
                                        (draft.trim() || attachment) &&
                                        !event.repeat
                                    ) {
                                        event.currentTarget.form?.requestSubmit();
                                    }
                                }}
                                readOnly={processing}
                                rows={2}
                                maxLength={2000}
                                aria-label={'Message ' + contact.name}
                                placeholder="Write a message…"
                                className="min-w-0 flex-1 resize-none border p-2 text-sm sm:p-3"
                            />
                            <button
                                type="submit"
                                className="myvibe-primary flex items-center gap-2 px-4 py-3 text-sm disabled:opacity-60"
                                aria-label="Send message"
                                disabled={
                                    processing ||
                                    !!sessionIssue ||
                                    photo.pending ||
                                    !(draft.trim() || attachment)
                                }
                            >
                                <Send size={17} aria-hidden />
                                <span className="hidden sm:inline">
                                    {processing ? 'Sending…' : 'Send'}
                                </span>
                            </button>
                        </div>
                        {attachment && (
                            <div className="myvibe-inset mt-2 flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-xs">
                                {attachment.type === 'image' &&
                                thumbnail?.file === attachment.file ? (
                                    <img
                                        src={thumbnail.url}
                                        alt="Selected photo"
                                        className="size-8 rounded object-cover"
                                    />
                                ) : (
                                    <FileAudio size={19} aria-hidden="true" />
                                )}
                                <span className="min-w-0 flex-1 truncate">
                                    {attachment.type === 'image'
                                        ? 'Photo ready to send'
                                        : attachment.file.name}
                                </span>
                                <button
                                    type="button"
                                    className="grid size-8 shrink-0 place-items-center"
                                    aria-label="Remove attachment"
                                    disabled={processing || photo.pending}
                                    onClick={() => setAttachment(null)}
                                >
                                    <X size={17} aria-hidden="true" />
                                </button>
                            </div>
                        )}
                        {(photo.pending ||
                            (processing && attachment?.type === 'image')) && (
                            <div className="flex items-center gap-2">
                                {photo.previews.map(({ file, image }) => (
                                    <PhotoThumbnail
                                        key={file.name}
                                        file={file}
                                        image={image}
                                    />
                                ))}
                                <PhotoUploadFeedback
                                    message={photo.message}
                                    uploading={processing}
                                    percentage={progress?.percentage}
                                />
                            </div>
                        )}
                        {(photo.error ||
                            errors.body ||
                            errors.image ||
                            errors.audio) && (
                            <p role="alert" className="mt-2 text-sm">
                                {photo.error ||
                                    errors.body ||
                                    errors.image ||
                                    errors.audio}
                            </p>
                        )}
                    </>
                )}
            </Form>
        </section>
    );
}
