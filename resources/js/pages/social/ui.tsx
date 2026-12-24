import { useForm } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { PostPhotoPreview } from '@/components/post-photos';
import PhotoEditor from '@/components/photo-editor';
import { PhotoUploadFeedback } from '@/components/photo-upload-feedback';
import { EmojiPicker } from '@/components/discussion-input-tools';
import { useIsMobile } from '@/hooks/use-mobile';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { photoAccept, preparePostPhotos } from '@/lib/prepare-photo';
import { store as storePost } from '@/routes/posts';
import { search } from '@/routes/people';
import { findMentionQuery, parseMentions, selectMention, updateMentionText, type MentionQuery } from '@/lib/mentions';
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
    const [matches, setMatches] = useState<{ name: string; username: string; avatarUrl?: string | null }[]>([]);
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
                .then((response) => response.ok ? response.json() : { people: [] })
                .then((result) => {
                    if (!controller.signal.aborted) setMatches(result.people ?? []);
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
        if (props.maxLength !== undefined && selected.value.length > props.maxLength) {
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
        <div className="relative grid gap-1" onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) closeSuggestions();
        }}>
            {name && <input type="hidden" name={name} value={value} disabled={props.disabled} />}
            <textarea
                {...props}
                maxLength={props.maxLength === undefined ? undefined : Math.max(0, props.maxLength - (value.length - text.length))}
                ref={(element) => {
                    field.current = element;
                    if (typeof ref === 'function') ref(element);
                    else if (ref) ref.current = element;
                }}
                value={text}
                onChange={(event) => {
                    const cursor = event.currentTarget.selectionStart;
                    const next = updateMentionText(value, event.currentTarget.value, cursor);
                    if (props.maxLength !== undefined && next.length > props.maxLength) return;
                    onChange(next);
                    setLimitReached(false);
                    setMatches([]);
                    setHighlighted(-1);
                    setToken(findMentionQuery(next, cursor));
                }}
                onKeyDown={(event) => {
                    if (token && matches.length && !event.nativeEvent.isComposing) {
                        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                            event.preventDefault();
                            setHighlighted((index) => event.key === 'ArrowDown' ? (index + 1) % matches.length : index <= 0 ? matches.length - 1 : index - 1);
                            return;
                        }
                        if (event.key === 'Enter' && !event.shiftKey && highlighted >= 0) {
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
            {limitReached && <p role="alert" className="myvibe-muted px-2 text-xs">There is not enough room for this tag.</p>}
            {text && matches.length > 0 && token && (
                <ul role="listbox" aria-label="Friends to mention" className="myvibe-panel absolute top-full z-20 max-h-48 w-full overflow-auto rounded-xl border p-1 shadow-lg">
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
                                <MemberAvatar name={person.name} avatarUrl={person.avatarUrl} />
                                <span className="min-w-0"><span className="block font-semibold">{person.name}</span><span className="myvibe-muted block text-xs">@{person.username}</span></span>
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
    const isMobile = useIsMobile();
    const field = useRef<HTMLTextAreaElement>(null);
    const originals = useRef<File[]>([]);
    const photos = usePhotoPreparation();
    const [photoError, setPhotoError] = useState('');
    const [editingPhoto, setEditingPhoto] = useState<number | null>(null);
    const form = useForm({
        body: '',
        visibility: 'public',
        images: [] as File[],
    });

    const uploadError = Object.entries(form.errors).find(
        ([key]) => key === 'images' || key.startsWith('images.'),
    )?.[1];
    const composerError =
        photoError || photos.error || uploadError || form.errors.body;
    const canSubmit =
        !photos.pending &&
        !form.processing &&
        editingPhoto === null &&
        !!(form.data.body.trim() || form.data.images.length);

    function photoKey(file: File) {
        return JSON.stringify([file.name, file.size, file.lastModified]);
    }

    function addPhotos(files: File[]) {
        const next = [
            ...new Map(
                [...originals.current, ...files].map((file) => [
                    photoKey(file),
                    file,
                ]),
            ).values(),
        ];
        if (next.length > 10) {
            setPhotoError('Choose up to 10 photos per post.');
            return;
        }
        setPhotoError('');
        void photos.prepare(
            (report) => preparePostPhotos(next, photos.limits, report),
            (prepared) => {
                form.clearErrors();
                originals.current = next;
                form.setData('images', prepared);
            },
            { files: next },
        );
    }

    return (
        <form
            className="grid gap-3"
            onSubmit={(event) => {
                event.preventDefault();
                if (!canSubmit) return;
                form.submit(storePost(), {
                    preserveScroll: true,
                    onSuccess: () => {
                        form.reset('body', 'images');
                        originals.current = [];
                        photos.reset();
                        setPhotoError('');
                    },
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
                {(photos.previews.length > 0 ||
                    form.data.images.length > 0) && (
                    <ul
                        aria-label="Selected photos"
                        className="flex shrink-0 gap-2 overflow-x-auto px-3 py-2"
                    >
                        {photos.pending
                            ? photos.previews.map(({ file, image }) => (
                                  <PostPhotoPreview
                                      key={photoKey(file)}
                                      file={file}
                                      image={image}
                                  />
                              ))
                            : form.data.images.map((file, index) => (
                                  <PostPhotoPreview
                                      key={photoKey(file)}
                                      file={file}
                                      remove={() => {
                                          photos.reset();
                                          originals.current =
                                              originals.current.filter(
                                                  (_, position) =>
                                                      position !== index,
                                              );
                                          setPhotoError('');
                                          form.clearErrors();
                                          form.setData(
                                              'images',
                                              form.data.images.filter(
                                                  (image) => image !== file,
                                              ),
                                          );
                                      }}
                                      edit={
                                          form.processing
                                              ? undefined
                                              : () => setEditingPhoto(index)
                                      }
                                  />
                              ))}
                    </ul>
                )}
                {(photos.pending ||
                    (form.processing && form.data.images.length > 0)) && (
                    <div className="shrink-0 px-3 pb-1">
                        <PhotoUploadFeedback
                            message={
                                photos.pending ? photos.message : undefined
                            }
                            uploading={form.processing}
                            percentage={form.progress?.percentage}
                        />
                    </div>
                )}
                {composerError && (
                    <p
                        role="alert"
                        className="max-h-10 shrink-0 overflow-y-auto px-3 pb-2 text-sm"
                    >
                        {composerError}
                    </p>
                )}
            </div>
            {editingPhoto !== null && form.data.images[editingPhoto] && (
                <PhotoEditor
                    source={form.data.images[editingPhoto]}
                    onClose={() => setEditingPhoto(null)}
                    onSave={(file) => {
                        const next = originals.current.map((original, index) =>
                            index === editingPhoto ? file : original,
                        );
                        setEditingPhoto(null);
                        void photos.prepare(
                            (report) =>
                                preparePostPhotos(next, photos.limits, report),
                            (prepared) => {
                                originals.current = next;
                                form.setData('images', prepared);
                            },
                            { files: next },
                        );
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
                    title="Add up to 10 photos"
                >
                    <ImagePlus size={19} aria-hidden="true" />
                    <input
                        type="file"
                        className="absolute inset-0 size-full cursor-pointer opacity-0!"
                        aria-label="Add photos"
                        accept={photoAccept}
                        multiple
                        disabled={photos.pending || form.processing}
                        onChange={(event) => {
                            addPhotos(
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
        </form>
    );
}
