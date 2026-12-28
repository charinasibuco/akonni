import { useForm, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { PostPhotoPreview } from '@/components/post-photos';
import PhotoEditor from '@/components/photo-editor';
import { usePostUploads } from '@/components/post-upload-provider';
import { EmojiPicker } from '@/components/discussion-input-tools';
import { useIsMobile } from '@/hooks/use-mobile';
import { photoAccept, preparePhoto } from '@/lib/prepare-photo';
import {
    photoKey,
    selectPostPhotos,
    type PhotoIssue,
} from '@/lib/post-selection';
import {
    maxSourceBytes,
    maxSourceEdge,
    maxSourcePixels,
} from '@/lib/photo-inspection';
import {
    maxPostBytes,
    maxPostPhotos,
    photoPolicy,
    type PostPhotoMode,
} from '@/lib/photo-policy';
import { store as storePost } from '@/routes/posts';
import { search } from '@/routes/people';
import {
    findMentionQuery,
    parseMentions,
    selectMention,
    updateMentionText,
    type MentionQuery,
} from '@/lib/mentions';
import { isDesktopSubmitKey } from '@/lib/text-input';
import MemberAvatar from '@/components/member-avatar';
import { Head, Link } from '@inertiajs/react';
import type { ReactNode, Ref, TextareaHTMLAttributes } from 'react';

export function SocialPage({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <>
            <Head title={title} />
            <div className="myvibe-social-content mx-auto w-full max-w-5xl min-w-0 space-y-5 rounded-3xl p-4 sm:p-6">
                <header className="myvibe-profile-heading">
                    <h1
                        className="text-2xl font-black sm:text-3xl"
                        style={{
                            color: 'var(--myvibe-text-color, #292550)',
                            fontFamily: 'var(--myvibe-heading-font, inherit)',
                        }}
                    >
                        {title}
                    </h1>
                </header>
                {children}
            </div>
        </>
    );
}

export function Card({
    title,
    action,
    children,
    id,
}: {
    title: string;
    children: ReactNode;
    id?: string;
    action?: ReactNode;
}) {
    return (
        <section
            id={id}
            className="myvibe-panel rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6"
            style={{
                backgroundColor:
                    'color-mix(in srgb, var(--myvibe-panel-color, white) var(--myvibe-panel-transparency, 100%), transparent)',
                borderColor:
                    'var(--myvibe-panel-border, var(--myvibe-accent-color, #e0e7ff))',
                borderWidth: 'var(--myvibe-panel-border-width, 1px)',
                borderStyle: 'var(--myvibe-panel-border-style, solid)',
                borderRadius: 'var(--myvibe-panel-radius, 1.5rem)',
                color: 'var(--myvibe-text-color, #26213f)',
            }}
        >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2
                    className="text-lg font-extrabold"
                    style={{
                        fontFamily: 'var(--myvibe-heading-font, inherit)',
                    }}
                >
                    {title}
                </h2>
                {action}
            </div>
            {children}
        </section>
    );
}

export function Field({
    label,
    name,
    type = 'text',
    required = false,
    defaultValue,
    ...props
}: {
    label: string;
    name: string;
    type?: string;
    required?: boolean;
    defaultValue?: string | number;
    [key: string]: unknown;
}) {
    return (
        <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
            {label}
            <input
                name={name}
                type={type}
                required={required}
                defaultValue={defaultValue}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                {...props}
            />
        </label>
    );
}

export function Submit({
    children = 'Save',
    disabled = false,
}: {
    children?: ReactNode;
    disabled?: boolean;
}) {
    return (
        <button
            type="submit"
            disabled={disabled}
            className="myvibe-primary rounded-full bg-[#514a88] px-5 py-2.5 text-sm font-bold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {children}
        </button>
    );
}

export function MentionTextarea({
    value,
    onChange,
    ref,
    name,
    onKeyDown,
    ...props
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & {
    value: string;
    onChange: (value: string) => void;
    ref?: Ref<HTMLTextAreaElement>;
}) {
    const field = useRef<HTMLTextAreaElement>(null);
    const [matches, setMatches] = useState<
        { name: string; username: string; avatarUrl?: string | null }[]
    >([]);
    const [token, setToken] = useState<MentionQuery | null>(null);
    const [highlighted, setHighlighted] = useState(-1);
    const [limitReached, setLimitReached] = useState(false);
    const { text } = parseMentions(value);

    useEffect(() => {
        if (!token?.query) return;
        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            fetch(search.url({ query: { q: token.query, friends_only: 1 } }), {
                signal: controller.signal,
                headers: { Accept: 'application/json' },
            })
                .then((response) =>
                    response.ok ? response.json() : { people: [] },
                )
                .then((result) => {
                    if (!controller.signal.aborted)
                        setMatches(result.people ?? []);
                })
                .catch(() => {
                    if (!controller.signal.aborted) setMatches([]);
                });
        }, 180);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [token]);

    function closeSuggestions() {
        setToken(null);
        setMatches([]);
        setHighlighted(-1);
    }

    function tag(person: { name: string; username: string }) {
        if (!token) return;
        const selected = selectMention(value, token, person);
        if (
            props.maxLength !== undefined &&
            selected.value.length > props.maxLength
        ) {
            setLimitReached(true);
            closeSuggestions();
            return;
        }
        onChange(selected.value);
        closeSuggestions();
        requestAnimationFrame(() => {
            field.current?.focus();
            field.current?.setSelectionRange(selected.cursor, selected.cursor);
        });
    }

    return (
        <div
            className="relative grid gap-1"
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    closeSuggestions();
            }}
        >
            {name && (
                <input
                    type="hidden"
                    name={name}
                    value={value}
                    disabled={props.disabled}
                />
            )}
            <textarea
                {...props}
                maxLength={
                    props.maxLength === undefined
                        ? undefined
                        : Math.max(
                              0,
                              props.maxLength - (value.length - text.length),
                          )
                }
                ref={(element) => {
                    field.current = element;
                    if (typeof ref === 'function') ref(element);
                    else if (ref) ref.current = element;
                }}
                value={text}
                onChange={(event) => {
                    const cursor = event.currentTarget.selectionStart;
                    const next = updateMentionText(
                        value,
                        event.currentTarget.value,
                        cursor,
                    );
                    if (
                        props.maxLength !== undefined &&
                        next.length > props.maxLength
                    )
                        return;
                    onChange(next);
                    setLimitReached(false);
                    setMatches([]);
                    setHighlighted(-1);
                    setToken(findMentionQuery(next, cursor));
                }}
                onKeyDown={(event) => {
                    if (
                        token &&
                        matches.length &&
                        !event.nativeEvent.isComposing
                    ) {
                        if (
                            event.key === 'ArrowDown' ||
                            event.key === 'ArrowUp'
                        ) {
                            event.preventDefault();
                            setHighlighted((index) =>
                                event.key === 'ArrowDown'
                                    ? (index + 1) % matches.length
                                    : index <= 0
                                      ? matches.length - 1
                                      : index - 1,
                            );
                            return;
                        }
                        if (
                            event.key === 'Enter' &&
                            !event.shiftKey &&
                            highlighted >= 0
                        ) {
                            event.preventDefault();
                            tag(matches[highlighted]);
                            return;
                        }
                        if (event.key === 'Escape') {
                            event.preventDefault();
                            closeSuggestions();
                            return;
                        }
                    }
                    onKeyDown?.(event);
                }}
            />
            {limitReached && (
                <p role="alert" className="myvibe-muted px-2 text-xs">
                    There is not enough room for this tag.
                </p>
            )}
            {text && matches.length > 0 && token && (
                <ul
                    role="listbox"
                    aria-label="Friends to mention"
                    className="myvibe-panel absolute top-full z-20 max-h-48 w-full overflow-auto rounded-xl border p-1 shadow-lg"
                >
                    {matches.map((person, index) => (
                        <li key={person.username}>
                            <button
                                type="button"
                                role="option"
                                aria-selected={highlighted === index}
                                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-current/10 ${highlighted === index ? 'bg-current/10' : ''}`}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => tag(person)}
                            >
                                <MemberAvatar
                                    name={person.name}
                                    avatarUrl={person.avatarUrl}
                                />
                                <span className="min-w-0">
                                    <span className="block font-semibold">
                                        {person.name}
                                    </span>
                                    <span className="myvibe-muted block text-xs">
                                        @{person.username}
                                    </span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export function Person({
    avatarUrl,
    name,
    username,
    url,
}: {
    name: string;
    username: string;
    url?: string;
    avatarUrl?: string | null;
}) {
    return (
        <Link
            href={url ?? `/members/${username}`}
            className="myvibe-link inline-flex max-w-full items-center gap-2 align-middle font-bold hover:underline"
            style={{ color: 'var(--myvibe-link-color, #5b21b6)' }}
        >
            <MemberAvatar name={name} avatarUrl={avatarUrl} />
            <span className="min-w-0 wrap-anywhere">
                {name}
                <span className="myvibe-muted ml-2 text-sm font-normal text-slate-500">
                    @{username}
                </span>
            </span>
        </Link>
    );
}

export function PostForm() {
    const uploads = usePostUploads();
    if (uploads.manager.isClosed())
        return <p role="status">Sign in again to share an update.</p>;
    return <PostComposer {...uploads} />;
}

function PostComposer({ manager, jobs }: ReturnType<typeof usePostUploads>) {
    const isMobile = useIsMobile();
    const field = useRef<HTMLTextAreaElement>(null);
    const page = usePage();
    const { photoLimits } = page.props;
    const [mode, setMode] = useState<PostPhotoMode>('post');
    const [checking, setChecking] = useState(false);
    const [large, setLarge] = useState(new Set<File>());
    const selection = useRef(0);
    const focusFrame = useRef<number | undefined>(undefined);
    useEffect(
        () => () => {
            selection.current++;
            if (focusFrame.current !== undefined)
                cancelAnimationFrame(focusFrame.current);
        },
        [],
    );
    const [photoError, setPhotoError] = useState('');
    const [issues, setIssues] = useState<PhotoIssue[]>([]);
    const [editingPhoto, setEditingPhoto] = useState<{
        index: number;
        file: File;
    } | null>(null);
    const form = useForm({
        body: '',
        visibility: 'public',
        images: [] as File[],
    });

    const uploadError = Object.entries(form.errors).find(
        ([key]) => key === 'images' || key.startsWith('images.'),
    )?.[1];
    const composerError = photoError || uploadError || form.errors.body;
    const busy = checking || form.processing || editingPhoto !== null;
    const canSubmit =
        !busy && !!(form.data.body.trim() || form.data.images.length);
    const restoring = jobs.find((job) => job.restoring)?.id;
    useEffect(() => {
        if (!restoring || busy) return;
        const draft = manager.restore(
            restoring,
            !!(form.data.body || form.data.images.length),
            () => window.confirm('Replace your unsaved post with this draft?'),
        );
        if (!draft) return;
        form.setData({
            body: draft.body,
            visibility: draft.visibility,
            images: draft.images,
        });
        form.clearErrors();
        setMode(draft.mode);
        setLarge(new Set(draft.large));
        setPhotoError('');
        setIssues([]);
        if (
            page.component === 'profiles/show' &&
            !field.current?.getClientRects().length
        )
            window.location.hash = 'profile-composer';
        if (focusFrame.current !== undefined)
            cancelAnimationFrame(focusFrame.current);
        focusFrame.current = requestAnimationFrame(() => {
            focusFrame.current = requestAnimationFrame(() => {
                field.current?.focus({ preventScroll: true });
                field.current
                    ?.closest('section')
                    ?.scrollIntoView({ block: 'start', behavior: 'instant' });
            });
        });
    }, [restoring, busy, form, manager, page.component]);

    async function addPhotos(files: File[], replace?: number) {
        if (checking || form.processing || !files.length) return;
        const request = ++selection.current;
        setChecking(true);
        const current = form.data.images;
        const result = await selectPostPhotos(
            replace === undefined
                ? current
                : current.filter((_, index) => index !== replace),
            files,
        );
        if (request !== selection.current) return;
        setChecking(false);
        setPhotoError('');
        setIssues(result.issues);
        form.clearErrors();
        if (replace !== undefined) {
            if (result.images.length !== current.length) return;
            result.images.splice(replace, 0, result.images.pop()!);
        }
        setLarge(
            new Set(
                [...large, ...result.large].filter((file) =>
                    result.images.includes(file),
                ),
            ),
        );
        form.setData('images', result.images);
    }

    async function editPhoto(file: File, index: number) {
        if (!/heic|heif/i.test(file.type) && !/\.hei[cf]$/i.test(file.name)) {
            setEditingPhoto({ file, index });
            return;
        }
        const request = ++selection.current;
        setChecking(true);
        try {
            const converted = await preparePhoto(
                file,
                photoPolicy('detail').maxBytes,
            );
            if (request === selection.current)
                setEditingPhoto({ file: converted, index });
        } catch {
            if (request === selection.current)
                setPhotoError(
                    'This HEIC photo could not be opened for editing. Try a JPG or PNG copy.',
                );
        } finally {
            if (request === selection.current) setChecking(false);
        }
    }

    function resetComposer() {
        form.reset('body', 'images');
        form.clearErrors();
        setLarge(new Set());
        setMode('post');
        setPhotoError('');
        setIssues([]);
    }

    return (
        <form
            className="grid gap-3"
            onDragOver={(event) => {
                if (event.dataTransfer.types.includes('Files'))
                    event.preventDefault();
            }}
            onDrop={(event) => {
                if (!event.dataTransfer.files.length) return;
                event.preventDefault();
                if (!busy) void addPhotos(Array.from(event.dataTransfer.files));
            }}
            onSubmit={(event) => {
                event.preventDefault();
                if (!canSubmit) return;
                if (form.data.images.length) {
                    const error = manager.enqueue({
                        ...form.data,
                        large: [...large],
                        mode,
                        attachment: photoLimits.attachment,
                        postTotal: photoLimits.postTotal,
                    });
                    if (error) {
                        setIssues([]);
                        setPhotoError(error);
                    } else resetComposer();
                    return;
                }
                form.submit(storePost(), {
                    preserveScroll: true,
                    onSuccess: resetComposer,
                });
            }}
        >
            <div className="flex min-w-0 flex-col rounded-2xl border border-(--myvibe-panel-border,#e2e8f0) bg-(--myvibe-input-background,white) focus-within:outline-2 focus-within:outline-(--myvibe-focus-ring,#7354b8)">
                <MentionTextarea
                    ref={field}
                    name="body"
                    aria-label="Share an update"
                    value={form.data.body}
                    onChange={(value) => {
                        const next = updateMentionText(form.data.body, value);
                        if (next.length <= 1000) form.setData('body', next);
                    }}
                    onKeyDown={(event) => {
                        if (!isDesktopSubmitKey(event, isMobile)) return;

                        event.preventDefault();
                        if (canSubmit && !event.repeat) {
                            event.currentTarget.form?.requestSubmit();
                        }
                    }}
                    maxLength={1000}
                    rows={2}
                    placeholder="What’s your vibe today?"
                    className="min-h-20 w-full flex-1 resize-none border-0 bg-transparent p-3 outline-none!"
                />
                {!!form.data.images.length && (
                    <ul
                        aria-label="Selected photos"
                        className="flex shrink-0 gap-2 overflow-x-auto px-3 py-2"
                    >
                        {form.data.images.map((file, index) => (
                            <PostPhotoPreview
                                key={photoKey(file)}
                                file={file}
                                showImage={!large.has(file)}
                                remove={
                                    busy
                                        ? undefined
                                        : () => {
                                              setPhotoError('');
                                              setIssues([]);
                                              form.clearErrors();
                                              setLarge(
                                                  new Set(
                                                      [...large].filter(
                                                          (item) =>
                                                              item !== file,
                                                      ),
                                                  ),
                                              );
                                              form.setData(
                                                  'images',
                                                  form.data.images.filter(
                                                      (image) => image !== file,
                                                  ),
                                              );
                                          }
                                }
                                edit={
                                    busy
                                        ? undefined
                                        : () => void editPhoto(file, index)
                                }
                            />
                        ))}
                    </ul>
                )}
                {checking && (
                    <span
                        role="status"
                        className="myvibe-muted px-3 pb-2 text-sm"
                    >
                        Checking photos…
                    </span>
                )}
                {issues.length > 0 && (
                    <ul role="alert" className="grid gap-1 px-3 pb-2 text-sm">
                        {issues.map(({ message, count }) => (
                            <li key={message}>
                                {count > 1 && <strong>{count} files · </strong>}
                                {message}
                            </li>
                        ))}
                    </ul>
                )}
                {composerError && (
                    <p role="alert" className="shrink-0 px-3 pb-2 text-sm">
                        {composerError}
                    </p>
                )}
            </div>
            {editingPhoto && (
                <PhotoEditor
                    source={editingPhoto.file}
                    onClose={() => setEditingPhoto(null)}
                    onSave={(file) => {
                        setEditingPhoto(null);
                        void addPhotos([file], editingPhoto.index);
                    }}
                />
            )}
            <div className="post-composer-actions flex min-w-0 flex-wrap items-center gap-2">
                <EmojiPicker
                    field={field}
                    onChange={(value) => form.setData('body', value)}
                />
                <label
                    className="myvibe-secondary relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg focus-within:outline-2 focus-within:outline-offset-2"
                    title={'Add up to ' + maxPostPhotos + ' photos'}
                >
                    <ImagePlus size={19} aria-hidden="true" />
                    <input
                        type="file"
                        className="absolute inset-0 size-full cursor-pointer opacity-0!"
                        aria-label="Add photos"
                        accept={photoAccept}
                        multiple
                        disabled={busy}
                        onChange={(event) => {
                            void addPhotos(
                                Array.from(event.currentTarget.files ?? []),
                            );
                            event.currentTarget.value = '';
                        }}
                    />
                </label>
                <select
                    name="visibility"
                    aria-label="Post visibility"
                    value={form.data.visibility}
                    onChange={(event) =>
                        form.setData('visibility', event.currentTarget.value)
                    }
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 sm:max-w-44"
                >
                    <option value="public">Everyone</option>
                    <option value="friends">Friends</option>
                    <option value="private">Just me</option>
                </select>
                <button
                    type="submit"
                    className="myvibe-primary ml-auto min-h-10 shrink-0 rounded-full bg-[#514a88] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={!canSubmit}
                >
                    Share update
                </button>
            </div>
            <div className="myvibe-muted text-xs leading-relaxed">
                Up to {maxPostPhotos} photos per post · JPG, PNG, WebP and HEIC.
                Photos are automatically optimized for faster sharing.
                <details className="mt-1">
                    <summary className="myvibe-link cursor-pointer font-semibold">
                        Photo limits and quality
                    </summary>
                    <p className="my-1">
                        Originals can be up to {maxSourceBytes / 1024 ** 2} MB
                        each, {maxSourcePixels / 1_000_000} megapixels and{' '}
                        {maxSourceEdge} pixels per side. After optimization,
                        each photo must fit within{' '}
                        {photoPolicy('post').maxBytes / 1_000_000} MB and the
                        post within{' '}
                        {Math.min(maxPostBytes, photoLimits.postTotal) /
                            1024 ** 2}{' '}
                        MB.
                    </p>
                    <label className="flex flex-wrap items-center gap-2">
                        Photo quality
                        <select
                            value={mode}
                            onChange={(event) =>
                                setMode(event.target.value as PostPhotoMode)
                            }
                            className="rounded-lg border border-current/20 bg-(--myvibe-input-background,white) p-1 text-(--myvibe-text-color,#292550)"
                        >
                            <option value="post">Standard</option>
                            <option value="detail">Higher detail</option>
                            <option value="screenshot">
                                Keep PNG screenshots sharp
                            </option>
                        </select>
                    </label>
                    <p>
                        Choose screenshot mode for PNGs with text or fine lines.
                        Other formats use standard quality.
                    </p>
                </details>
            </div>
        </form>
    );
}
