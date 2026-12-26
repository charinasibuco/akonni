import { Form } from '@inertiajs/react';
import { ImagePlus, Pencil, Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { destroy, update } from '@/routes/posts';
import { MentionTextarea } from '@/pages/social/ui';
import PhotoEditor from '@/components/photo-editor';
import type { GalleryPhoto } from '@/components/post-photos';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { useIsMobile } from '@/hooks/use-mobile';
import { isDesktopSubmitKey } from '@/lib/text-input';
import { photoAccept, preparePostPhotos } from '@/lib/prepare-photo';
import {
    existingPostPhotos,
    fallbackPhotoTile,
    submissionPhotos,
    type EditPhoto,
} from '@/lib/post-editor-photos';

const iconButton =
    'myvibe-secondary grid size-10 shrink-0 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60';

export default function PostActions({
    post,
}: {
    post: {
        id: number;
        body: string;
        visibility: string;
        imageUrls: string[];
        photos?: GalleryPhoto[];
    };
}) {
    const isMobile = useIsMobile();
    const dialog = useRef<HTMLDialogElement>(null);
    const nextPhotoId = useRef(0);
    const [editing, setEditing] = useState(false);
    const [body, setBody] = useState(post.body);
    const [entries, setEntries] = useState<EditPhoto[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [photoError, setPhotoError] = useState('');
    const photos = usePhotoPreparation();
    const active = entries.find((entry) => entry.id === selected);

    function prepareEntries(next: EditPhoto[]) {
        if (next.length > 10) {
            setPhotoError('Choose up to 10 photos per post.');
            return;
        }
        setPhotoError('');
        const files = next.flatMap((entry) =>
            'file' in entry ? [entry.file] : [],
        );
        void photos.prepare(
            (report) => preparePostPhotos(files, photos.limits, report),
            (prepared) => {
                let index = 0;
                setEntries(
                    next.map((entry) =>
                        'file' in entry
                            ? { ...entry, file: prepared[index++] }
                            : entry,
                    ),
                );
            },
            { files },
        );
    }

    return (
        <div className="flex shrink-0 gap-1">
            <button
                type="button"
                aria-label="Edit post"
                aria-haspopup="dialog"
                title="Edit post"
                className={iconButton}
                onClick={() => {
                    setBody(post.body);
                    setEntries(existingPostPhotos(post));
                    setSelected(null);
                    setPhotoError('');
                    photos.reset();
                    setEditing(true);
                    dialog.current?.showModal();
                }}
            >
                <Pencil size={17} aria-hidden="true" />
            </button>
            <Form
                action={destroy(post.id)}
                options={{ preserveScroll: true }}
                onBefore={() => window.confirm('Delete this post?')}
            >
                {({ processing }) => (
                    <button
                        type="submit"
                        aria-label="Delete post"
                        title="Delete post"
                        className={iconButton}
                        disabled={processing}
                    >
                        <Trash2 size={17} aria-hidden="true" />
                    </button>
                )}
            </Form>
            <dialog
                ref={dialog}
                aria-label="Edit post"
                className="myvibe-panel m-auto max-h-[85dvh] w-[min(94vw,36rem)] overflow-auto p-4 text-start backdrop:bg-black/50 sm:p-5"
                onClose={() => {
                    setEditing(false);
                    setSelected(null);
                    photos.reset();
                }}
            >
                {editing && (
                    <Form
                        {...update.form(post.id)}
                        transform={(data) => ({
                            ...data,
                            ...submissionPhotos(entries),
                        })}
                        onBefore={() => !photos.pending && !selected}
                        options={{ preserveScroll: true }}
                        onSuccess={() => dialog.current?.close()}
                        className="grid gap-3"
                    >
                        {({ errors, processing, progress }) => (
                            <>
                                <h2 className="text-lg font-bold">Edit post</h2>
                                <label className="grid gap-1 text-sm font-semibold">
                                    Post text
                                    <MentionTextarea
                                        autoFocus
                                        name="body"
                                        value={body}
                                        onChange={setBody}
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
                                                !photos.pending &&
                                                !selected &&
                                                (body.trim() ||
                                                    entries.length) &&
                                                !event.repeat
                                            ) {
                                                event.currentTarget.form?.requestSubmit();
                                            }
                                        }}
                                        required={!entries.length}
                                        maxLength={1000}
                                        rows={5}
                                        className="w-full resize-none rounded-xl border p-2"
                                    />
                                </label>
                                <fieldset
                                    className="grid min-w-0 gap-2 text-sm font-semibold"
                                    disabled={processing || photos.pending}
                                >
                                    <legend>
                                        Photos ({entries.length}/10)
                                    </legend>
                                    <ul className="flex flex-wrap gap-3">
                                        {entries.map((entry, index) => (
                                            <li
                                                key={entry.id}
                                                className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-current/5"
                                            >
                                                <div className="absolute inset-0 overflow-hidden">
                                                    {'originalUrl' in entry ? (
                                                        <img
                                                            src={entry.tileUrl}
                                                            alt={
                                                                entry.tileUrl
                                                                    ? `Photo ${index + 1}`
                                                                    : `Photo ${index + 1} unavailable`
                                                            }
                                                            loading="lazy"
                                                            decoding="async"
                                                            onError={() =>
                                                                setEntries(
                                                                    (current) =>
                                                                        fallbackPhotoTile(
                                                                            current,
                                                                            entry,
                                                                        ),
                                                                )
                                                            }
                                                            className="absolute inset-0 size-full rounded-lg object-cover"
                                                        />
                                                    ) : (
                                                        <PhotoThumbnail
                                                            file={entry.file}
                                                            className="size-full"
                                                        />
                                                    )}
                                                </div>
                                                <>
                                                    <button
                                                        type="button"
                                                        aria-label={`Edit photo ${index + 1}`}
                                                        title="Edit photo"
                                                        className="absolute bottom-1 left-1 grid size-9 place-items-center rounded-full bg-slate-950/85 text-white focus-visible:outline-2 focus-visible:-outline-offset-2"
                                                        onClick={() =>
                                                            setSelected(
                                                                entry.id,
                                                            )
                                                        }
                                                    >
                                                        <Pencil
                                                            size={15}
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        aria-label={`Remove photo ${index + 1}`}
                                                        title="Remove photo"
                                                        className="absolute top-1 right-1 grid size-9 place-items-center rounded-full bg-slate-950/85 text-white focus-visible:outline-2 focus-visible:-outline-offset-2"
                                                        onClick={() =>
                                                            setEntries(
                                                                (current) =>
                                                                    current.filter(
                                                                        (
                                                                            photo,
                                                                        ) =>
                                                                            photo.id !==
                                                                            entry.id,
                                                                    ),
                                                            )
                                                        }
                                                    >
                                                        <X
                                                            size={15}
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </>
                                            </li>
                                        ))}
                                    </ul>
                                    <label className="myvibe-secondary inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl px-3 py-2">
                                        <ImagePlus
                                            size={17}
                                            aria-hidden="true"
                                        />{' '}
                                        Add photos
                                        <input
                                            type="file"
                                            accept={photoAccept}
                                            multiple
                                            className="sr-only"
                                            aria-label="Add photos"
                                            disabled={
                                                processing ||
                                                photos.pending ||
                                                entries.length >= 10
                                            }
                                            onChange={(event) => {
                                                const added = Array.from(
                                                    event.currentTarget.files ??
                                                        [],
                                                ).map((file) => ({
                                                    id:
                                                        'new-' +
                                                        nextPhotoId.current++,
                                                    file,
                                                }));
                                                event.currentTarget.value = '';
                                                if (added.length)
                                                    prepareEntries([
                                                        ...entries,
                                                        ...added,
                                                    ]);
                                            }}
                                        />
                                    </label>
                                </fieldset>
                                {active && (
                                    <PhotoEditor
                                        source={
                                            'originalUrl' in active
                                                ? active.originalUrl
                                                : active.file
                                        }
                                        onClose={() => setSelected(null)}
                                        onSave={(file) => {
                                            setSelected(null);
                                            prepareEntries(
                                                entries.map((entry) =>
                                                    entry.id === active.id
                                                        ? { id: entry.id, file }
                                                        : entry,
                                                ),
                                            );
                                        }}
                                    />
                                )}
                                <PhotoUploadFeedback
                                    message={
                                        photos.pending
                                            ? photos.message
                                            : undefined
                                    }
                                    uploading={processing}
                                    percentage={progress?.percentage}
                                />
                                <label className="grid gap-1 text-sm font-semibold">
                                    Who can see this post?
                                    <select
                                        name="visibility"
                                        defaultValue={post.visibility}
                                        className="w-fit rounded-xl border p-2"
                                    >
                                        <option value="public">Everyone</option>
                                        <option value="friends">Friends</option>
                                        <option value="private">Just me</option>
                                    </select>
                                </label>
                                {(photoError ||
                                    photos.error ||
                                    Object.values(errors)[0]) && (
                                    <p role="alert" className="text-sm">
                                        {photoError ||
                                            photos.error ||
                                            Object.values(errors)[0]}
                                    </p>
                                )}
                                <div className="flex flex-wrap justify-end gap-2">
                                    <button
                                        type="button"
                                        className="myvibe-secondary px-3 py-2 text-sm font-bold"
                                        disabled={processing}
                                        onClick={() => dialog.current?.close()}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="myvibe-primary px-3 py-2 text-sm font-bold disabled:opacity-60"
                                        disabled={
                                            processing ||
                                            photos.pending ||
                                            !(body.trim() || entries.length)
                                        }
                                    >
                                        Save changes
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}
            </dialog>
        </div>
    );
}
