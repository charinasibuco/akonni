import { Form } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronUp,
    MessageCircle,
    NotebookPen,
    Pencil,
    Trash2,
} from 'lucide-react';
import {
    useRef,
    useState,
    type RefObject,
    type TextareaHTMLAttributes,
} from 'react';
import { ImagePicker } from '@/components/discussion-input-tools';
import { useIsMobile } from '@/hooks/use-mobile';
import {
    defaultNotebookBackground,
    findFriendNotePrompt,
    friendNotePrompts,
    switchFriendNoteDraft,
    type FriendNotePrompt,
    type FriendNotePromptKey,
} from '@/lib/friend-notes';
import { reactions, reactionTypes, type Reaction } from '@/lib/reactions';
import {
    comment as commentOnNote,
    react as reactToNote,
    store as storeFriendNote,
} from '@/routes/testimonials';
import { isDesktopSubmitKey } from '@/lib/text-input';
import { Person, Submit } from '@/pages/social/ui';
import MentionText from '@/components/mention-text';

export type FriendNote = {
    id: number;
    body: string;
    prompt: string | null;
    reaction?: Reaction | null;
    imageUrl: string | null;
    status: string;
    isAuthor?: boolean;
    canComment: boolean;
    author: { name: string; username: string; avatarUrl: string | null };
    comments: {
        id: number;
        body: string;
        author: { name: string; username: string; avatarUrl: string | null };
        createdAt: string | null;
    }[];
};

function usePromptDraft(
    initialBody = '',
    initialPrompt: FriendNotePromptKey | null = null,
) {
    const [body, setBody] = useState(initialBody);
    const [selectedPrompt, setSelectedPrompt] = useState(initialPrompt);
    const drafts = useRef<
        Partial<Record<FriendNotePromptKey | 'free', string>>
    >({});

    function pickPrompt(key: FriendNotePromptKey) {
        const next = switchFriendNoteDraft(
            drafts.current,
            selectedPrompt,
            body,
            key,
        );
        drafts.current = next.drafts;
        setSelectedPrompt(next.selectedPrompt);
        setBody(next.body);
    }

    function reset(
        nextBody = '',
        nextPrompt: FriendNotePromptKey | null = null,
    ) {
        drafts.current = {};
        setSelectedPrompt(nextPrompt);
        setBody(nextBody);
    }

    return { body, setBody, selectedPrompt, pickPrompt, reset };
}

function focusNoteField(field: RefObject<HTMLTextAreaElement | null>) {
    requestAnimationFrame(() => {
        field.current?.focus();
        const length = field.current?.value.length ?? 0;
        field.current?.setSelectionRange(length, length);
    });
}

function NoteTextarea({
    field,
    prompt,
    body,
    setBody,
    ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
    field: RefObject<HTMLTextAreaElement | null>;
    prompt: FriendNotePrompt | null;
    body: string;
    setBody: (body: string) => void;
}) {
    const hasStarterOnly = prompt && body.trim() === prompt.starter.trim();
    const showSuggestion = prompt && (hasStarterOnly || !body);

    return (
        <div className="relative min-w-0">
            <textarea
                {...props}
                placeholder={showSuggestion ? undefined : props.placeholder}
                ref={field}
                value={body}
                onChange={(event) => setBody(event.target.value)}
            />
            {showSuggestion && (
                <div className="pointer-events-none absolute inset-x-[13px] top-[13px] bottom-[13px] overflow-hidden text-sm leading-7">
                    {hasStarterOnly && (
                        <span
                            aria-hidden="true"
                            className="invisible block wrap-anywhere whitespace-pre-wrap"
                        >
                            {prompt.starter.trimEnd()}
                        </span>
                    )}
                    <button
                        type="button"
                        title="Use this suggestion"
                        aria-label={`Use suggestion: ${prompt.placeholder}`}
                        onClick={() => {
                            setBody(
                                `${hasStarterOnly ? `${prompt.starter.trimEnd()}\n` : ''}${prompt.placeholder}`,
                            );
                            focusNoteField(field);
                        }}
                        className="myvibe-muted pointer-events-auto block text-left leading-7 italic opacity-75 hover:opacity-100"
                    >
                        {prompt.placeholder}
                    </button>
                </div>
            )}
        </div>
    );
}

export function NotebookBinding({ count = 9 }: { count?: number }) {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none flex items-center justify-around px-4 pt-1 pb-2"
        >
            {Array.from({ length: count }).map((_, index) => (
                <span
                    key={index}
                    className="relative flex flex-col items-center"
                >
                    <span className="-mt-4 block h-5 w-2 rounded-full border-2 border-current/45 bg-(--myvibe-panel-color,white) shadow-xs" />
                    <span className="mt-0.5 block size-2 rounded-full bg-current/20" />
                </span>
            ))}
        </div>
    );
}

export function FriendNoteComposer({
    profileId,
    profileName,
    defaultPrompt = null,
    onSent,
}: {
    profileId?: number;
    profileName?: string;
    defaultPrompt?: FriendNotePromptKey | null;
    onSent?: () => void;
}) {
    const isMobile = useIsMobile();
    const field = useRef<HTMLTextAreaElement>(null);
    const initialPrompt = findFriendNotePrompt(defaultPrompt);
    const initialBody = initialPrompt
        ? `${initialPrompt.starter.trimEnd()}\n`
        : '';
    const {
        body,
        setBody,
        selectedPrompt,
        pickPrompt: selectPrompt,
        reset,
    } = usePromptDraft(initialBody, initialPrompt?.key ?? null);
    const [showMore, setShowMore] = useState(false);
    const [image, setImage] = useState<File | null>(null);
    const [imagePending, setImagePending] = useState(false);

    const activePrompt = findFriendNotePrompt(selectedPrompt);
    const hasNoteText =
        body.trim() !== '' && body.trim() !== activePrompt?.starter.trim();
    const canSend = Boolean(
        profileId && (hasNoteText || image) && !imagePending,
    );
    const visiblePrompts = showMore
        ? friendNotePrompts
        : friendNotePrompts.filter((prompt) => prompt.featured);

    function pickPrompt(key: FriendNotePromptKey) {
        selectPrompt(key);
        focusNoteField(field);
    }

    return (
        <section
            className="myvibe-panel relative mt-3 rounded-2xl border border-current/15 bg-(--myvibe-panel-color,white) px-4 pb-4 shadow-sm sm:px-5 sm:pb-5"
            style={{
                color: 'var(--myvibe-discussion-text, var(--myvibe-text-color, #26213f))',
            }}
        >
            <NotebookBinding count={10} />
            <div className="mb-3 flex items-center gap-2">
                <span className="myvibe-badge grid size-8 shrink-0 place-items-center rounded-lg">
                    <NotebookPen size={17} aria-hidden="true" />
                </span>
                <div>
                    <h2 className="text-base leading-tight font-bold">
                        Friend Note
                    </h2>
                    <p className="myvibe-muted text-xs">
                        {profileName ? (
                            <>
                                Pinned on {profileName}&rsquo;s profile after
                                approval
                            </>
                        ) : (
                            'Choose or search for a friend to send your note.'
                        )}
                    </p>
                </div>
            </div>

            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                {visiblePrompts.map((prompt) => {
                    const active = selectedPrompt === prompt.key;
                    return (
                        <button
                            key={prompt.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => pickPrompt(prompt.key)}
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                                active
                                    ? 'myvibe-primary border-transparent'
                                    : 'myvibe-secondary border-current/15 hover:brightness-95'
                            }`}
                        >
                            {prompt.label}
                        </button>
                    );
                })}
                <button
                    type="button"
                    aria-expanded={showMore}
                    onClick={() => setShowMore((open) => !open)}
                    className="myvibe-link inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-xs font-bold"
                >
                    {showMore ? (
                        <>
                            Less <ChevronUp size={13} aria-hidden="true" />
                        </>
                    ) : (
                        <>
                            More <ChevronDown size={13} aria-hidden="true" />
                        </>
                    )}
                </button>
            </div>

            <Form
                action={profileId ? storeFriendNote(profileId) : undefined}
                method="post"
                transform={(data) => ({
                    ...data,
                    ...(selectedPrompt ? { prompt: selectedPrompt } : {}),
                    ...(image ? { image } : {}),
                })}
                onBefore={() => canSend}
                options={{ preserveScroll: true }}
                onSuccess={() => {
                    reset(initialBody, initialPrompt?.key ?? null);
                    setImage(null);
                    onSent?.();
                }}
                className="grid gap-3"
            >
                {({ processing, errors }) => (
                    <>
                        <NoteTextarea
                            field={field}
                            prompt={activePrompt}
                            name="body"
                            aria-label="Write a Friend Note"
                            body={body}
                            setBody={setBody}
                            maxLength={1000}
                            rows={4}
                            required={!image}
                            onKeyDown={(event) => {
                                if (
                                    !profileId ||
                                    !isDesktopSubmitKey(event, isMobile)
                                )
                                    return;
                                event.preventDefault();
                                if (!processing && canSend && !event.repeat) {
                                    event.currentTarget.form?.requestSubmit();
                                }
                            }}
                            placeholder={
                                activePrompt?.placeholder ??
                                `Pick a prompt above or write a note for ${profileName ?? 'your friend'}…`
                            }
                            style={
                                activePrompt?.background ??
                                defaultNotebookBackground
                            }
                            className="friend-note-input block min-h-28 w-full resize-none rounded-xl border border-current/20 p-3 text-sm leading-7 transition-colors"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <ImagePicker
                                file={image}
                                onChange={setImage}
                                onPreparing={setImagePending}
                            />
                            <Submit disabled={!canSend || processing}>
                                Send note
                            </Submit>
                        </div>
                        {(errors.body || errors.image || errors.prompt) && (
                            <p role="alert" className="text-sm">
                                {errors.body || errors.image || errors.prompt}
                            </p>
                        )}
                    </>
                )}
            </Form>
        </section>
    );
}

export function FriendNoteCard({
    note,
    isOwner,
}: {
    note: FriendNote;
    isOwner: boolean;
}) {
    const isMobile = useIsMobile();
    const editField = useRef<HTMLTextAreaElement>(null);
    const [editing, setEditing] = useState(false);
    const [commentsOpen, setCommentsOpen] = useState(false);
    const {
        body,
        setBody,
        selectedPrompt,
        pickPrompt: selectPrompt,
        reset,
    } = usePromptDraft(
        note.body,
        findFriendNotePrompt(note.prompt)?.key ?? null,
    );
    const [showMore, setShowMore] = useState(false);
    const [image, setImage] = useState<File | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    const [imagePending, setImagePending] = useState(false);

    const prompt = findFriendNotePrompt(editing ? selectedPrompt : note.prompt);
    const canEdit =
        !isOwner && Boolean(note.isAuthor) && note.status === 'pending';
    const visiblePrompts = showMore
        ? friendNotePrompts
        : friendNotePrompts.filter((item) => item.featured);

    function pickEditPrompt(key: FriendNotePromptKey) {
        selectPrompt(key);
        focusNoteField(editField);
    }

    function startEditing() {
        reset(note.body, findFriendNotePrompt(note.prompt)?.key ?? null);
        setImage(null);
        setRemoveImage(false);
        setShowMore(false);
        setEditing(true);
    }

    return (
        <article
            style={{
                ...(prompt?.background ?? defaultNotebookBackground),
                color: 'var(--myvibe-discussion-text, var(--myvibe-text-color, #26213f))',
            }}
            className="relative mt-2 rounded-2xl border border-current/15 bg-(--myvibe-panel-color,white) px-3.5 pb-3.5 shadow-sm"
        >
            <NotebookBinding count={7} />
            <div className="mb-2 flex flex-wrap items-center gap-2">
                {prompt && !editing && (
                    <span
                        className="rounded-full border border-current/15 px-2.5 py-0.5 text-xs font-bold"
                        style={{ color: prompt.accentColor }}
                    >
                        {prompt.label}
                    </span>
                )}
                {note.status === 'pending' && isOwner && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 uppercase">
                        Awaiting approval
                    </span>
                )}
                {note.status === 'pending' && canEdit && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        Pending approval · Only you &amp; them can see this
                    </span>
                )}
            </div>

            {editing ? (
                <Form
                    action={`/testimonials/${note.id}`}
                    method="patch"
                    transform={(data) => ({
                        ...data,
                        ...(selectedPrompt ? { prompt: selectedPrompt } : {}),
                        ...(image ? { image } : {}),
                        ...(removeImage ? { remove_image: 1 } : {}),
                    })}
                    onBefore={() => !imagePending}
                    options={{ preserveScroll: true }}
                    onSuccess={() => {
                        setEditing(false);
                        setImage(null);
                        setRemoveImage(false);
                    }}
                    className="grid gap-2.5"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {visiblePrompts.map((item) => {
                                    const active = selectedPrompt === item.key;
                                    return (
                                        <button
                                            key={item.key}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() =>
                                                pickEditPrompt(item.key)
                                            }
                                            className={`rounded-full border px-2 py-0.5 text-xs font-semibold transition ${
                                                active
                                                    ? 'myvibe-primary border-transparent'
                                                    : 'myvibe-secondary border-current/15'
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    aria-expanded={showMore}
                                    onClick={() => setShowMore((open) => !open)}
                                    className="myvibe-link inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs font-bold"
                                >
                                    {showMore ? 'Less' : 'More'}
                                </button>
                            </div>
                            <NoteTextarea
                                field={editField}
                                prompt={prompt}
                                name="body"
                                aria-label="Edit Friend Note"
                                body={body}
                                setBody={setBody}
                                maxLength={1000}
                                rows={4}
                                required={
                                    !image && !(note.imageUrl && !removeImage)
                                }
                                onKeyDown={(event) => {
                                    if (!isDesktopSubmitKey(event, isMobile))
                                        return;
                                    event.preventDefault();
                                    if (
                                        !processing &&
                                        !imagePending &&
                                        !event.repeat
                                    ) {
                                        event.currentTarget.form?.requestSubmit();
                                    }
                                }}
                                placeholder={
                                    prompt?.placeholder ?? 'Update your note…'
                                }
                                className="friend-note-input block min-h-24 w-full resize-none rounded-xl border border-current/20 bg-transparent p-3 text-sm leading-7"
                            />
                            {!image && note.imageUrl && !removeImage && (
                                <div className="flex items-center gap-2">
                                    <img
                                        src={note.imageUrl}
                                        alt="Attached note photo"
                                        className="size-12 rounded-lg object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setRemoveImage(true)}
                                        className="myvibe-secondary rounded-full px-2.5 py-1 text-xs font-bold"
                                    >
                                        Remove photo
                                    </button>
                                </div>
                            )}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <ImagePicker
                                    file={image}
                                    onChange={(nextFile) => {
                                        setImage(nextFile);
                                        if (nextFile) setRemoveImage(false);
                                    }}
                                    onPreparing={setImagePending}
                                />
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => setEditing(false)}
                                        className="myvibe-secondary rounded-full px-3 py-1.5 text-xs font-bold"
                                    >
                                        Cancel
                                    </button>
                                    <Submit>Save</Submit>
                                </div>
                            </div>
                            {(errors.body || errors.image || errors.prompt) && (
                                <p role="alert" className="text-xs">
                                    {errors.body ||
                                        errors.image ||
                                        errors.prompt}
                                </p>
                            )}
                        </>
                    )}
                </Form>
            ) : (
                <>
                    {note.imageUrl && (
                        <img
                            src={note.imageUrl}
                            alt={`Photo from ${note.author.name}`}
                            className="mb-2.5 max-h-64 w-full rounded-xl bg-current/5 object-contain"
                        />
                    )}
                    {note.body && (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">
                            “{note.body}”
                        </p>
                    )}
                    {(isOwner ||
                        note.reaction ||
                        note.canComment ||
                        note.comments.length > 0) && (
                        <div className="friend-note-discussion mt-2.5">
                            <div className="flex flex-wrap items-center gap-1">
                                {isOwner ? (
                                    <div className="flex flex-wrap items-center gap-1">
                                        {reactionTypes.map((type) => {
                                            const { label, icon: Icon } =
                                                reactions[type];
                                            const active =
                                                note.reaction === type;
                                            return (
                                                <Form
                                                    key={type}
                                                    action={reactToNote(
                                                        note.id,
                                                    )}
                                                    options={{
                                                        preserveScroll: true,
                                                    }}
                                                >
                                                    <input
                                                        type="hidden"
                                                        name="reaction"
                                                        value={type}
                                                    />
                                                    <button
                                                        type="submit"
                                                        aria-label={label}
                                                        aria-pressed={active}
                                                        title={label}
                                                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold transition ${
                                                            active
                                                                ? 'myvibe-primary border-transparent'
                                                                : 'myvibe-secondary border-current/15'
                                                        }`}
                                                    >
                                                        <Icon
                                                            size={13}
                                                            aria-hidden="true"
                                                        />
                                                        <span className="sr-only sm:not-sr-only">
                                                            {label}
                                                        </span>
                                                    </button>
                                                </Form>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    note.reaction &&
                                    reactions[note.reaction] &&
                                    (() => {
                                        const { label, icon: Icon } =
                                            reactions[note.reaction];
                                        return (
                                            <p className="myvibe-inset inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold">
                                                <Icon
                                                    size={13}
                                                    aria-hidden="true"
                                                />
                                                {label}
                                            </p>
                                        );
                                    })()
                                )}
                                {(note.canComment ||
                                    note.comments.length > 0) && (
                                    <button
                                        type="button"
                                        aria-expanded={commentsOpen}
                                        onClick={() =>
                                            setCommentsOpen((open) => !open)
                                        }
                                        className="myvibe-secondary inline-flex items-center gap-1 rounded-full border border-current/15 px-2.5 py-1 text-xs font-semibold"
                                    >
                                        <MessageCircle
                                            size={14}
                                            aria-hidden="true"
                                        />
                                        Comment
                                        {note.comments.length > 0 &&
                                            ` (${note.comments.length})`}
                                    </button>
                                )}
                            </div>
                            {commentsOpen && (
                                <div className="mt-3 grid gap-2 border-t border-current/10 pt-3">
                                    {note.comments.map((comment) => (
                                        <div
                                            key={comment.id}
                                            className="myvibe-inset min-w-0 rounded-xl px-3 py-2 text-sm"
                                        >
                                            <Person {...comment.author} />
                                            <p className="mt-1 wrap-anywhere whitespace-pre-wrap">
                                                <MentionText
                                                    text={comment.body}
                                                />
                                            </p>
                                            <p className="myvibe-muted mt-1 text-xs">
                                                {comment.createdAt}
                                            </p>
                                        </div>
                                    ))}
                                    {note.canComment && (
                                        <Form
                                            action={commentOnNote(note.id)}
                                            options={{ preserveScroll: true }}
                                            resetOnSuccess
                                            className="grid gap-2"
                                        >
                                            {({ processing, errors }) => (
                                                <>
                                                    <textarea
                                                        name="body"
                                                        aria-label="Write a comment"
                                                        placeholder="Write a comment…"
                                                        rows={2}
                                                        maxLength={1000}
                                                        required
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
                                                            )
                                                                event.currentTarget.form?.requestSubmit();
                                                        }}
                                                        className="w-full resize-none rounded-xl border border-current/20 p-2.5 text-sm"
                                                    />
                                                    {errors.body && (
                                                        <p
                                                            role="alert"
                                                            className="text-xs"
                                                        >
                                                            {errors.body}
                                                        </p>
                                                    )}
                                                    <div className="flex justify-end">
                                                        <Submit>Comment</Submit>
                                                    </div>
                                                </>
                                            )}
                                        </Form>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                    <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-current/10 pt-2.5 text-sm">
                        <Person {...note.author} />
                        <span className="flex items-center gap-2">
                            {isOwner &&
                                note.status === 'pending' &&
                                (['approved', 'rejected'] as const).map(
                                    (status) => (
                                        <Form
                                            key={status}
                                            action={`/testimonials/${note.id}`}
                                            method="patch"
                                            options={{ preserveScroll: true }}
                                        >
                                            <input
                                                type="hidden"
                                                name="status"
                                                value={status}
                                            />
                                            <button
                                                type="submit"
                                                className="myvibe-secondary rounded-full px-3 py-1 text-xs font-bold"
                                            >
                                                {status === 'approved'
                                                    ? 'Approve'
                                                    : 'Reject'}
                                            </button>
                                        </Form>
                                    ),
                                )}
                            {canEdit && (
                                <>
                                    <button
                                        type="button"
                                        onClick={startEditing}
                                        className="myvibe-secondary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
                                    >
                                        <Pencil size={13} aria-hidden="true" />
                                        Edit
                                    </button>
                                    <Form
                                        action={`/testimonials/${note.id}`}
                                        method="delete"
                                        options={{ preserveScroll: true }}
                                        onBefore={() =>
                                            window.confirm(
                                                'Delete this pending note?',
                                            )
                                        }
                                    >
                                        {({ processing }) => (
                                            <button
                                                type="submit"
                                                disabled={processing}
                                                aria-label="Delete pending note"
                                                title="Delete pending note"
                                                className="myvibe-secondary inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
                                            >
                                                <Trash2
                                                    size={13}
                                                    aria-hidden="true"
                                                />
                                                Delete
                                            </button>
                                        )}
                                    </Form>
                                </>
                            )}
                        </span>
                    </footer>
                </>
            )}
        </article>
    );
}
