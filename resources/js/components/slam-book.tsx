import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import MemberAvatar from '@/components/member-avatar';
import ReactionIcon from '@/components/reaction-icon';
import { Form, Link, router, useForm, usePage } from '@inertiajs/react';
import { getProfileThemeStyle } from '@/lib/profile-theme';
import { reactions, reactionTypes, type Reaction } from '@/lib/reactions';
import {
    BookOpenText,
    BookMarked,
    Camera,
    CheckCircle2,
    ChevronDown,
    Clapperboard,
    Compass,
    Crown,
    Drama,
    Flower2,
    Handshake,
    Heart,
    MapPin,
    Mail,
    Mic2,
    Music2,
    Palette,
    Pencil,
    Plane,
    Quote,
    School,
    Shuffle,
    Smile,
    Sparkles,
    Star,
    Sun,
    Tags,
    Target,
    Utensils,
    UserRound,
    Users,
    WandSparkles,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    store as storeAnswer,
    destroy as destroyAnswer,
} from '@/routes/slam-book/answers';
import {
    store as storeEntry,
    update as updateEntry,
    destroy as destroyEntry,
    editAnswer as editEntryAnswer,
    react as reactToEntry,
} from '@/routes/slam-book/entries';
import { update as updatePreferences } from '@/routes/slam-book/preferences';
import { another, dismiss, restore } from '@/routes/slam-book/suggestion';

type Question = { id: number; prompt: string };
type Recipient = {
    id: number;
    name: string;
    avatarUrl: string | null;
    profileUrl?: string;
};
type CompletedAnswer = {
    id: number;
    answer: string;
    isAnonymous: boolean;
    status: string | null;
    visibility: string | null;
};
export type SlamBookSuggestion = {
    day: string;
    recipient: Recipient | null;
    question: Question | null;
    allowAnonymous: boolean;
    completed?: CompletedAnswer | null;
};
export type SlamBookData = {
    personal: (Question & {
        answerId: number | null;
        category: string;
        answer: string | null;
        visibility: 'public' | 'friends' | 'private' | null;
    })[];
    entries: {
        id: number;
        question: string;
        answer: string;
        isAnonymous: boolean;
        reaction: Reaction | null;
        status: 'pending' | 'approved' | 'hidden' | null;
        visibility: 'friends' | 'private' | null;
        author: {
            name: string;
            avatarUrl: string | null;
            profileUrl: string | null;
        };
    }[];
    friendQuestions: Question[];
    preferences: {
        participates: boolean;
        allowAnonymous: boolean;
        showSuggestions: boolean;
        useVisitHistory: boolean;
    } | null;
    canSign: boolean;
    allowAnonymous: boolean;
};

function useSlamBookDialogStyle() {
    const page = usePage();
    const profile = page.props.profile as
        | { theme?: Record<string, string | number | null> }
        | undefined;
    return getProfileThemeStyle(
        profile?.theme ?? page.props.activeTheme?.styles ?? null,
    );
}

function SlamBookSignDialog({
    open,
    onOpenChange,
    recipient,
    question,
    allowAnonymous,
    existing,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    recipient: Recipient;
    question: Question;
    allowAnonymous: boolean;
    existing?: CompletedAnswer | null;
}) {
    const themeStyle = useSlamBookDialogStyle();
    const form = useForm({
        question_id: question.id,
        answer: existing?.answer ?? '',
        is_anonymous: allowAnonymous && (existing?.isAnonymous ?? false),
    });
    const [submitted, setSubmitted] = useState(false);
    function close() {
        form.reset();
        setSubmitted(false);
        onOpenChange(false);
    }
    return (
        <Dialog
            open={open}
            onOpenChange={(value) => (value ? onOpenChange(true) : close())}
        >
            <DialogContent
                style={themeStyle}
                className="slam-book-dialog max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-md"
            >
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl font-black">
                        <BookOpenText className="size-5" /> Slam Book
                    </DialogTitle>
                </DialogHeader>
                {submitted ? (
                    <div className="grid justify-items-center gap-3 text-center">
                        <CheckCircle2 className="size-16" aria-hidden />
                        <p className="font-bold">
                            Your answer was sent to {recipient.name}'s Slam
                            Book.
                        </p>
                        <p className="myvibe-muted text-sm">
                            It stays private until they choose to share it.
                        </p>
                        <button
                            type="button"
                            className="slam-book-primary rounded-full px-5 py-2 font-bold"
                            onClick={close}
                        >
                            Done
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center gap-3">
                            {recipient.avatarUrl && (
                                <img
                                    src={recipient.avatarUrl}
                                    alt=""
                                    className="size-12 rounded-full object-cover"
                                />
                            )}
                            <p className="font-bold">
                                A question for {recipient.name}
                            </p>
                        </div>
                        <p className="myvibe-inset rounded-2xl p-4 font-bold">
                            <QuestionLabel prompt={question.prompt} />
                        </p>
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                const options = {
                                    preserveScroll: true,
                                    onSuccess: () => {
                                        form.reset();
                                        setSubmitted(true);
                                    },
                                };
                                if (existing)
                                    form.patch(
                                        editEntryAnswer.url(existing.id),
                                        options,
                                    );
                                else
                                    form.post(
                                        storeEntry.url(recipient.id),
                                        options,
                                    );
                            }}
                            className="grid gap-3"
                        >
                            <label
                                htmlFor="slam-book-answer"
                                className="font-semibold"
                            >
                                Your answer
                            </label>
                            <textarea
                                id="slam-book-answer"
                                value={form.data.answer}
                                onChange={(event) =>
                                    form.setData('answer', event.target.value)
                                }
                                maxLength={500}
                                required
                                rows={4}
                                className="slam-book-page w-full"
                                placeholder="Write your answer here..."
                            />
                            <span className="myvibe-muted text-right text-xs">
                                {form.data.answer.length}/500
                            </span>
                            {form.errors.answer && (
                                <p
                                    role="alert"
                                    className="text-sm text-red-600"
                                >
                                    {form.errors.answer}
                                </p>
                            )}
                            {form.errors.question_id && (
                                <p
                                    role="alert"
                                    className="text-sm text-red-600"
                                >
                                    {form.errors.question_id}
                                </p>
                            )}
                            <fieldset className="grid gap-2 text-sm">
                                <legend className="mb-2 font-semibold">
                                    How would you like to sign your entry?
                                </legend>
                                <label className="flex items-center gap-2">
                                    <input
                                        type="radio"
                                        checked={!form.data.is_anonymous}
                                        onChange={() =>
                                            form.setData('is_anonymous', false)
                                        }
                                    />{' '}
                                    Sign with my name
                                </label>
                                {allowAnonymous && (
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="radio"
                                            checked={form.data.is_anonymous}
                                            onChange={() =>
                                                form.setData(
                                                    'is_anonymous',
                                                    true,
                                                )
                                            }
                                        />{' '}
                                        Sign anonymously
                                    </label>
                                )}
                            </fieldset>
                            {form.data.is_anonymous ? (
                                <p className="myvibe-inset rounded-xl p-3 text-xs">
                                    Your name will not be shown to the recipient
                                    or other users. Akonni may identify the
                                    sender when investigating reported abuse.
                                    Your entry stays private until the recipient
                                    approves it.
                                </p>
                            ) : (
                                <p className="myvibe-muted text-xs">
                                    Your entry stays private until{' '}
                                    {recipient.name} approves it for friends.
                                </p>
                            )}
                            <div className="flex flex-wrap gap-2">
                                <button
                                    disabled={
                                        form.processing ||
                                        !form.data.answer.trim()
                                    }
                                    className="slam-book-primary rounded-full px-5 py-2 font-bold disabled:opacity-50"
                                >
                                    {existing
                                        ? 'Save changes'
                                        : 'Sign Slam Book'}
                                </button>
                                <button
                                    type="button"
                                    onClick={close}
                                    className="rounded-full border px-5 py-2 font-semibold"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

function SlamBookPersonalDialog({
    open,
    onOpenChange,
    question,
    existing,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    question: Question;
    existing?: CompletedAnswer | null;
}) {
    const themeStyle = useSlamBookDialogStyle();
    const form = useForm({
        question_id: question.id,
        answer: existing?.answer ?? '',
        visibility: existing?.visibility ?? 'friends',
    });
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                style={themeStyle}
                className="slam-book-dialog rounded-3xl sm:max-w-md"
            >
                <DialogHeader>
                    <DialogTitle>My Slam Book</DialogTitle>
                </DialogHeader>
                <span
                    className="slam-book-artwork block size-20"
                    aria-hidden="true"
                />
                <p className="font-bold">
                    <QuestionLabel prompt={question.prompt} />
                </p>
                <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(storeAnswer.url(), {
                            preserveScroll: true,
                            onSuccess: () => {
                                form.reset();
                                onOpenChange(false);
                            },
                        });
                    }}
                >
                    <label
                        htmlFor="slam-book-personal-answer"
                        className="sr-only"
                    >
                        Your answer
                    </label>
                    <textarea
                        id="slam-book-personal-answer"
                        required
                        maxLength={500}
                        rows={4}
                        value={form.data.answer}
                        onChange={(event) =>
                            form.setData('answer', event.target.value)
                        }
                        className="slam-book-page w-full"
                        placeholder="Write your answer here..."
                    />
                    <div className="flex items-center justify-between gap-2">
                        <select
                            aria-label="Answer visibility"
                            value={form.data.visibility}
                            onChange={(event) =>
                                form.setData('visibility', event.target.value)
                            }
                            className="myvibe-input rounded-xl border p-2 text-sm"
                        >
                            <option value="public">Public</option>
                            <option value="friends">Friends only</option>
                            <option value="private">Private</option>
                        </select>
                        <span className="myvibe-muted text-xs">
                            {form.data.answer.length}/500
                        </span>
                    </div>
                    <p className="myvibe-muted text-xs">
                        You can edit or remove this answer from My Slam Book
                        later.
                    </p>
                    {form.errors.answer && (
                        <p role="alert" className="text-sm text-red-600">
                            {form.errors.answer}
                        </p>
                    )}
                    <div className="flex gap-2">
                        <button
                            disabled={
                                form.processing || !form.data.answer.trim()
                            }
                            className="slam-book-primary rounded-full px-4 py-2 font-bold disabled:opacity-50"
                        >
                            {existing ? 'Save changes' : 'Save answer'}
                        </button>
                        <button
                            type="button"
                            onClick={() => onOpenChange(false)}
                            className="rounded-full border px-4 py-2"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function SlamBookSurprise({
    suggestion,
    profileUrl,
}: {
    suggestion: SlamBookSuggestion | null;
    profileUrl: string;
}) {
    const [open, setOpen] = useState(false);
    const storageKey = `akonni.slam-book-collapsed.${usePage().props.auth.user.id}`;
    const day = suggestion?.day;
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(storageKey) === day;
        } catch {
            return false;
        }
    });
    if (!suggestion) return null;
    function toggleCollapsed() {
        setCollapsed(!collapsed);
        try {
            if (collapsed) localStorage.removeItem(storageKey);
            else if (day) localStorage.setItem(storageKey, day);
        } catch {
            // The card can still be toggled when browser storage is unavailable.
        }
    }

    function closeForToday() {
        router.post(
            dismiss.url(),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast('Slam Book hidden for today', {
                        duration: 8000,
                        position: 'top-center',
                        action: {
                            label: 'Undo',
                            onClick: () =>
                                router.post(
                                    restore.url(),
                                    {},
                                    { preserveScroll: true },
                                ),
                        },
                    });
                },
            },
        );
    }
    const recipient = suggestion.recipient;
    const completed = suggestion.completed;
    if (!suggestion.question)
        return (
            <section className="slam-book-surprise mt-3 rounded-2xl p-3 text-sm">
                <strong>My Slam Book is ready ♡</strong>{' '}
                <Link
                    href={`${profileUrl}#profile-slam-book`}
                    className="myvibe-link ml-2 font-bold underline"
                >
                    View My Slam Book
                </Link>
            </section>
        );
    return (
        <section
            aria-labelledby="slam-book-surprise-heading"
            className="slam-book-surprise relative mt-3 overflow-hidden rounded-2xl p-3 sm:p-4"
        >
            <div
                className="slam-book-invitation grid items-center gap-2"
                data-collapsed={collapsed}
            >
                {collapsed ? (
                    <button
                        type="button"
                        aria-label="Expand Slam Book Surprise"
                        onClick={toggleCollapsed}
                        className="slam-book-artwork block w-full"
                    />
                ) : (
                    <span
                        className="slam-book-artwork block w-full"
                        aria-hidden="true"
                    />
                )}
                <div className="slam-book-heading flex min-w-0 items-center justify-between gap-1">
                    <h2 id="slam-book-surprise-heading" className="min-w-0">
                        <button
                            type="button"
                            onClick={toggleCollapsed}
                            aria-expanded={!collapsed}
                            className="slam-book-badge inline-flex min-h-8 items-center justify-center gap-1 rounded-full px-2 py-1 text-center text-xs font-bold sm:px-3 sm:text-sm"
                        >
                            <Star
                                className="size-3 shrink-0 fill-current"
                                aria-hidden
                            />
                            {completed
                                ? 'Signed in the Slam Book'
                                : 'Slam Book Surprise'}
                            <ChevronDown
                                className={`size-4 shrink-0 ${collapsed ? '' : 'rotate-180'}`}
                                aria-hidden
                            />
                        </button>
                    </h2>
                    <button
                        type="button"
                        aria-label="Hide Slam Book for today"
                        title="Hide for today"
                        onClick={closeForToday}
                        className="slam-book-dismiss grid size-9 shrink-0 place-items-center rounded-full"
                    >
                        <X className="size-5" aria-hidden />
                    </button>
                </div>
                {!collapsed && (
                    <>
                        <div className="min-w-0">
                            {recipient ? (
                                <div className="flex items-center gap-2">
                                    <MemberAvatar
                                        name={recipient.name}
                                        avatarUrl={recipient.avatarUrl}
                                    />
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold wrap-anywhere">
                                            {completed
                                                ? `${recipient.name.split(' ')[0]}'s Slam Book`
                                                : `Featuring ${recipient.name.split(' ')[0]} today!`}
                                        </p>
                                        {!completed && (
                                            <p className="text-xs leading-snug">
                                                Remember the questions we used
                                                to answer in slam books?
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                !completed && (
                                    <p className="text-sm font-bold">
                                        A little more about you…
                                    </p>
                                )
                            )}
                            <p className="slam-book-question mt-2 rounded-lg px-3 py-2 text-sm leading-snug font-bold wrap-anywhere">
                                {suggestion.question.prompt}
                            </p>
                        </div>
                        {completed && (
                            <div
                                role="status"
                                className="slam-book-saved flex min-w-0 items-start gap-2 rounded-xl p-2 text-sm wrap-anywhere"
                            >
                                <CheckCircle2
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <div>
                                    <strong>
                                        {recipient
                                            ? `Saved for ${recipient.name.split(' ')[0]}`
                                            : 'Saved to My Slam Book'}
                                    </strong>
                                    <p className="mt-1 line-clamp-2 whitespace-pre-wrap">
                                        {completed.answer}
                                    </p>
                                    {recipient && (
                                        <p className="mt-1 text-xs">
                                            {completed.status === 'approved'
                                                ? 'Visible to their friends'
                                                : 'Private until they approve it'}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                        <div className="slam-book-actions flex flex-wrap items-center justify-center gap-2">
                            <button
                                type="button"
                                onClick={() => setOpen(true)}
                                className="slam-book-primary inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold"
                            >
                                <Pencil className="size-4" aria-hidden="true" />{' '}
                                {completed ? 'Edit answer' : 'Answer question'}
                            </button>
                            {completed && (
                                <Link
                                    href={`${recipient?.profileUrl ?? profileUrl}#profile-slam-book`}
                                    className="slam-book-secondary inline-flex min-h-9 items-center rounded-full px-4 py-2 text-sm font-semibold"
                                >
                                    {recipient
                                        ? `View ${recipient.name.split(' ')[0]}'s Slam Book`
                                        : 'View My Slam Book'}
                                </Link>
                            )}
                            {recipient && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        router.post(
                                            another.url(),
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                    className="slam-book-secondary inline-flex min-h-9 items-center justify-center gap-1 rounded-full px-3 py-2 text-sm font-semibold"
                                >
                                    <Shuffle className="size-4" aria-hidden />{' '}
                                    Another friend
                                </button>
                            )}
                        </div>
                        {!completed && (
                            <div className="slam-book-options flex flex-wrap items-center justify-center gap-x-2 text-xs">
                                {recipient && suggestion.allowAnonymous && (
                                    <span className="inline-flex items-center gap-1">
                                        <Drama className="size-4" aria-hidden />
                                        Anonymous option available
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={closeForToday}
                                    className="px-1 py-2 font-semibold hover:underline"
                                >
                                    Maybe later
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
            {recipient && open && (
                <SlamBookSignDialog
                    key={`${recipient.id}-${suggestion.question.id}`}
                    open={open}
                    onOpenChange={setOpen}
                    recipient={recipient}
                    question={suggestion.question}
                    allowAnonymous={suggestion.allowAnonymous}
                    existing={completed}
                />
            )}
            {!recipient && open && (
                <SlamBookPersonalDialog
                    key={suggestion.question.id}
                    open={open}
                    onOpenChange={setOpen}
                    question={suggestion.question}
                    existing={completed}
                />
            )}
        </section>
    );
}

const questionIcons = [
    [/nickname/i, Tags],
    [/three words/i, Quote],
    [/zodiac/i, Star],
    [/hobbies|colour/i, Palette],
    [/talent|special/i, Sparkles],
    [/happy/i, Sun],
    [/food/i, Utensils],
    [/song/i, Music2],
    [/singer/i, Mic2],
    [/movie|cartoon/i, Clapperboard],
    [/flower/i, Flower2],
    [/place/i, MapPin],
    [/friendship|meet|in a friend/i, Handshake],
    [/love|crush|partner/i, Heart],
    [/school subject/i, School],
    [/memory|never forget/i, Camera],
    [/embarrassing|emoji/i, Smile],
    [/destination/i, Plane],
    [/ambition/i, Target],
    [/wish/i, WandSparkles],
    [/inspiration|admire/i, Crown],
    [/motto|dream/i, Compass],
    [/quotation/i, Quote],
    [/message|tell/i, Mail],
    [/first impression/i, BookMarked],
] as const;

const categoryIcons: Record<string, typeof Star> = {
    'All About Me': UserRound,
    'My Favourites': Star,
    'Love and Friendship': Heart,
    'Childhood and Memories': Camera,
    'Dreams and Wishes': WandSparkles,
    'Words to Remember': Quote,
};

function EntryReaction({
    entry,
    isOwner,
}: {
    entry: SlamBookData['entries'][number];
    isOwner: boolean;
}) {
    if (!isOwner) {
        if (!entry.reaction) return null;
        const { label } = reactions[entry.reaction];
        return (
            <p className="slam-book-secondary mt-3 inline-flex items-center gap-1 px-3 py-1 text-xs font-bold">
                <ReactionIcon type={entry.reaction} />
                {label}
            </p>
        );
    }
    if (entry.status !== 'approved' || entry.visibility !== 'friends')
        return null;
    return (
        <div
            role="group"
            aria-label="React to this entry"
            className="mt-3 flex flex-wrap gap-1.5"
        >
            {reactionTypes.map((type) => {
                const { label } = reactions[type];
                const active = entry.reaction === type;
                return (
                    <button
                        key={type}
                        type="button"
                        aria-pressed={active}
                        title={label}
                        onClick={() =>
                            router.post(
                                reactToEntry.url(entry.id),
                                { reaction: type },
                                { preserveScroll: true },
                            )
                        }
                        className={`inline-flex min-h-8 items-center gap-1 px-2 text-xs font-semibold ${active ? 'slam-book-primary' : 'slam-book-secondary'}`}
                    >
                        <ReactionIcon type={type} />
                        <span
                            className={active ? '' : 'sr-only sm:not-sr-only'}
                        >
                            {label}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}

function QuestionLabel({ prompt }: { prompt: string }) {
    const Icon =
        questionIcons.find(([pattern]) => pattern.test(prompt))?.[1] ??
        BookOpenText;
    return (
        <span className="flex items-center gap-2 wrap-anywhere">
            <span className="slam-book-topic grid size-8 shrink-0 place-items-center rounded-full">
                <Icon className="size-4" aria-hidden />
            </span>
            {prompt}
        </span>
    );
}

function PersonalQuestion({
    item,
}: {
    item: SlamBookData['personal'][number];
}) {
    const form = useForm({
        question_id: item.id,
        answer: item.answer ?? '',
        visibility: item.visibility ?? 'friends',
    });
    const [editing, setEditing] = useState(false);
    return (
        <article className="myvibe-inset rounded-xl p-3">
            <h4 className="font-bold">
                <QuestionLabel prompt={item.prompt} />
            </h4>
            {!editing && item.answer && (
                <p className="slam-book-page mt-2 text-sm whitespace-pre-wrap">
                    {item.answer}
                </p>
            )}
            {!editing && (
                <button
                    type="button"
                    className="myvibe-link mt-2 inline-flex items-center gap-1 text-sm font-bold"
                    onClick={() => setEditing(true)}
                >
                    <Pencil className="size-3.5" aria-hidden />
                    {item.answer ? 'Edit answer' : 'Answer question'}
                </button>
            )}
            {editing && (
                <form
                    data-unsaved-draft={form.isDirty || undefined}
                    className="mt-2 grid gap-2"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(storeAnswer.url(), {
                            preserveScroll: true,
                            onSuccess: () => setEditing(false),
                        });
                    }}
                >
                    <textarea
                        required
                        maxLength={500}
                        rows={3}
                        value={form.data.answer}
                        onChange={(event) =>
                            form.setData('answer', event.target.value)
                        }
                        aria-label={item.prompt}
                        placeholder="Write your answer here…"
                        className="slam-book-page w-full text-sm"
                    />
                    <div className="flex items-center justify-between gap-2">
                        <select
                            aria-label="Answer visibility"
                            value={form.data.visibility}
                            onChange={(event) =>
                                form.setData(
                                    'visibility',
                                    event.target.value as
                                        | 'public'
                                        | 'friends'
                                        | 'private',
                                )
                            }
                            className="myvibe-input rounded-lg border p-1 text-sm"
                        >
                            <option value="public">Public</option>
                            <option value="friends">Friends only</option>
                            <option value="private">Private</option>
                        </select>
                        <span className="myvibe-muted text-xs">
                            {form.data.answer.length}/500
                        </span>
                    </div>
                    {form.errors.answer && (
                        <p role="alert" className="text-xs text-red-600">
                            {form.errors.answer}
                        </p>
                    )}
                    <div className="flex gap-2">
                        <button
                            disabled={form.processing}
                            className="slam-book-primary rounded-full px-3 py-1 text-sm font-bold"
                        >
                            Save
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                form.reset();
                                form.clearErrors();
                                setEditing(false);
                            }}
                            className="text-sm"
                        >
                            Cancel
                        </button>
                        {item.answerId && (
                            <button
                                type="button"
                                className="ml-auto text-sm text-red-600"
                                onClick={() =>
                                    router.delete(
                                        destroyAnswer.url(item.answerId!),
                                        {
                                            preserveScroll: true,
                                            onSuccess: () => setEditing(false),
                                        },
                                    )
                                }
                            >
                                Remove
                            </button>
                        )}
                    </div>
                </form>
            )}
        </article>
    );
}

export function SlamBookProfile({
    data,
    owner,
    isOwner,
}: {
    data: SlamBookData;
    owner: Recipient;
    isOwner: boolean;
}) {
    const [question, setQuestion] = useState<Question | null>(null);
    const [signOpen, setSignOpen] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const preferences = useForm({
        participates: data.preferences?.participates ?? true,
        allow_anonymous: data.preferences?.allowAnonymous ?? true,
        show_suggestions: data.preferences?.showSuggestions ?? true,
        use_visit_history: data.preferences?.useVisitHistory ?? true,
    });
    const categories = [...new Set(data.personal.map((item) => item.category))];
    return (
        <section
            id="profile-slam-book"
            className="myvibe-panel slam-book-paper min-w-0 rounded-3xl p-4 shadow-sm sm:p-6"
            aria-labelledby="slam-book-heading"
        >
            <div className="flex flex-wrap items-center gap-3">
                <span
                    className="slam-book-artwork block size-12"
                    aria-hidden="true"
                />
                <div>
                    <h2
                        id="slam-book-heading"
                        className="flex items-center gap-2 text-xl font-black"
                    >
                        {isOwner ? 'My Slam Book' : `${owner.name}'s Slam Book`}
                    </h2>
                </div>
                {isOwner && (
                    <button
                        type="button"
                        className="myvibe-link ml-auto text-sm font-bold"
                        onClick={() => setShowSettings(!showSettings)}
                    >
                        Slam Book settings
                    </button>
                )}
            </div>
            {isOwner && showSettings && (
                <form
                    className="myvibe-inset mt-4 grid gap-2 rounded-xl p-4 text-sm"
                    onSubmit={(event) => {
                        event.preventDefault();
                        preferences.patch(updatePreferences.url(), {
                            preserveScroll: true,
                        });
                    }}
                >
                    <label>
                        <input
                            type="checkbox"
                            checked={preferences.data.participates}
                            onChange={(event) =>
                                preferences.setData(
                                    'participates',
                                    event.target.checked,
                                )
                            }
                        />{' '}
                        Let friends sign my Slam Book
                    </label>
                    <label>
                        <input
                            type="checkbox"
                            checked={preferences.data.allow_anonymous}
                            onChange={(event) =>
                                preferences.setData(
                                    'allow_anonymous',
                                    event.target.checked,
                                )
                            }
                        />{' '}
                        Allow anonymous entries
                    </label>
                    <label>
                        <input
                            type="checkbox"
                            checked={preferences.data.show_suggestions}
                            onChange={(event) =>
                                preferences.setData(
                                    'show_suggestions',
                                    event.target.checked,
                                )
                            }
                        />{' '}
                        Show Slam Book Surprise on my homepage
                    </label>
                    <label>
                        <input
                            type="checkbox"
                            checked={preferences.data.use_visit_history}
                            onChange={(event) =>
                                preferences.setData(
                                    'use_visit_history',
                                    event.target.checked,
                                )
                            }
                        />{' '}
                        Use my recent profile interactions to personalise
                        suggestions
                    </label>
                    <p className="myvibe-muted text-xs">
                        Recent profile interactions can help choose a friend to
                        suggest. Visit counts and reasons are never shown to
                        others.
                    </p>
                    <button
                        disabled={preferences.processing}
                        className="slam-book-primary w-fit rounded-full px-4 py-2 font-bold"
                    >
                        Save settings
                    </button>
                </form>
            )}
            {data.canSign && data.friendQuestions.length > 0 && (
                <div className="myvibe-inset mt-4 rounded-2xl p-4">
                    <h3 className="font-bold">A question for {owner.name}</h3>
                    <select
                        aria-label="Choose a Slam Book question"
                        value={question?.id ?? ''}
                        onChange={(event) =>
                            setQuestion(
                                data.friendQuestions.find(
                                    (item) =>
                                        item.id === Number(event.target.value),
                                ) ?? null,
                            )
                        }
                        className="myvibe-input mt-2 w-full rounded-xl border p-2 text-sm"
                    >
                        <option value="">Choose a question</option>
                        {data.friendQuestions.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.prompt}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        disabled={!question}
                        onClick={() => setSignOpen(true)}
                        className="slam-book-primary mt-2 rounded-full px-4 py-2 text-sm font-bold disabled:opacity-50"
                    >
                        Answer question
                    </button>
                    {question && (
                        <SlamBookSignDialog
                            key={question.id}
                            open={signOpen}
                            onOpenChange={setSignOpen}
                            recipient={owner}
                            question={question}
                            allowAnonymous={data.allowAnonymous}
                        />
                    )}
                </div>
            )}
            <div className="mt-5 grid gap-5">
                <div>
                    <h3 className="mb-3 flex items-center gap-2 text-lg font-black">
                        <BookOpenText className="size-5" aria-hidden /> About Me
                    </h3>
                    {categories.length ? (
                        categories.map((category) => {
                            const Icon =
                                categoryIcons[category] ?? BookOpenText;
                            return (
                                <details
                                    key={category}
                                    name="slam-book-categories"
                                    className="group border-b border-current/15"
                                >
                                    <summary className="flex cursor-pointer items-center justify-between gap-2 py-3 text-sm font-bold">
                                        <span className="slam-book-topic grid size-8 shrink-0 place-items-center rounded-full">
                                            <Icon
                                                className="size-4"
                                                aria-hidden
                                            />
                                        </span>
                                        <span className="mr-auto">
                                            {category}
                                        </span>
                                        <ChevronDown
                                            className="size-4 group-open:rotate-180"
                                            aria-hidden
                                        />
                                    </summary>
                                    <div className="mb-3 grid gap-3">
                                        {data.personal
                                            .filter(
                                                (item) =>
                                                    item.category === category,
                                            )
                                            .map((item) =>
                                                isOwner ? (
                                                    <PersonalQuestion
                                                        key={`${item.id}-${item.answerId}-${item.answer}`}
                                                        item={item}
                                                    />
                                                ) : (
                                                    <article
                                                        key={item.id}
                                                        className="myvibe-inset rounded-xl p-3"
                                                    >
                                                        <h5 className="font-bold">
                                                            <QuestionLabel
                                                                prompt={
                                                                    item.prompt
                                                                }
                                                            />
                                                        </h5>
                                                        <p className="slam-book-page mt-2 text-sm whitespace-pre-wrap">
                                                            {item.answer}
                                                        </p>
                                                    </article>
                                                ),
                                            )}
                                    </div>
                                </details>
                            );
                        })
                    ) : (
                        <p className="myvibe-muted text-sm">
                            No answers shared yet.
                        </p>
                    )}
                </div>
                <div>
                    <h3 className="mb-3 flex items-center gap-2 text-lg font-black">
                        <Users className="size-5" aria-hidden />
                        Friends' Entries
                    </h3>
                    {data.entries.length ? (
                        <div className="grid gap-3">
                            {data.entries.map((entry) => (
                                <article
                                    id={`slam-book-entry-${entry.id}`}
                                    key={entry.id}
                                    className="myvibe-inset rounded-xl p-4"
                                >
                                    <div className="flex items-center gap-2">
                                        {entry.isAnonymous ? (
                                            <Mail
                                                className="size-9"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            entry.author.avatarUrl && (
                                                <img
                                                    src={entry.author.avatarUrl}
                                                    alt=""
                                                    loading="lazy"
                                                    className="size-9 rounded-full object-cover"
                                                />
                                            )
                                        )}
                                        <strong>
                                            {entry.author.profileUrl ? (
                                                <Link
                                                    href={
                                                        entry.author.profileUrl
                                                    }
                                                >
                                                    {entry.author.name}
                                                </Link>
                                            ) : (
                                                entry.author.name
                                            )}
                                        </strong>
                                        {isOwner && (
                                            <span className="myvibe-muted ml-auto text-xs">
                                                {entry.status} ·{' '}
                                                {entry.visibility}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-2 text-sm font-semibold">
                                        <QuestionLabel
                                            prompt={entry.question}
                                        />
                                    </p>
                                    <p className="slam-book-page mt-2 text-sm whitespace-pre-wrap">
                                        “{entry.answer}”
                                    </p>
                                    <EntryReaction
                                        entry={entry}
                                        isOwner={isOwner}
                                    />
                                    {isOwner && (
                                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                                            {entry.status !== 'approved' && (
                                                <button
                                                    type="button"
                                                    className="slam-book-primary rounded-full px-3 py-1"
                                                    onClick={() =>
                                                        router.patch(
                                                            updateEntry.url(
                                                                entry.id,
                                                            ),
                                                            {
                                                                status: 'approved',
                                                                visibility:
                                                                    'friends',
                                                            },
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    Approve for friends
                                                </button>
                                            )}
                                            {entry.status === 'approved' && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.patch(
                                                            updateEntry.url(
                                                                entry.id,
                                                            ),
                                                            {
                                                                status: 'hidden',
                                                                visibility:
                                                                    'private',
                                                            },
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    Hide
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="text-red-600"
                                                onClick={() =>
                                                    router.delete(
                                                        destroyEntry.url(
                                                            entry.id,
                                                        ),
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                Delete
                                            </button>
                                            <Form
                                                action="/content-reports"
                                                method="post"
                                                className="flex items-center"
                                            >
                                                <input
                                                    type="hidden"
                                                    name="target_type"
                                                    value="slam_book_entry"
                                                />
                                                <input
                                                    type="hidden"
                                                    name="target_id"
                                                    value={entry.id}
                                                />
                                                <input
                                                    type="hidden"
                                                    name="reason"
                                                    value="harassment"
                                                />
                                                <button className="inline-flex items-center py-1">
                                                    Report
                                                </button>
                                            </Form>
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    ) : (
                        <p className="myvibe-muted text-sm">No entries yet.</p>
                    )}
                </div>
            </div>
        </section>
    );
}
