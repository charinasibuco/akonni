import { useForm } from '@inertiajs/react';
import { Camera } from 'lucide-react';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';
import { useEffect, useRef, useState } from 'react';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { photoAcceptWithGif, preparePhoto } from '@/lib/prepare-photo';
import { avatar } from '@/routes/profile-settings';

export type AvatarCrop = { x: number; y: number; zoom: number };
const initialCrop: AvatarCrop = { x: 50, y: 50, zoom: 1 };

export function fullAvatarUrl(url: string) {
    return url + (url.includes('?') ? '&' : '?') + 'full=1';
}

function clampPercent(value: number) {
    return Math.max(0, Math.min(100, value));
}

async function cropPicture(
    image: HTMLImageElement,
    size: number,
    x: number,
    y: number,
    limit: number,
) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not crop the photo.');

    try {
        canvas.width = canvas.height = Math.min(
            1024,
            Math.max(1, Math.round(size)),
        );
        context.drawImage(
            image,
            ((image.naturalWidth - size) * x) / 100,
            ((image.naturalHeight - size) * y) / 100,
            size,
            size,
            0,
            0,
            canvas.width,
            canvas.height,
        );
        const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/webp', 1),
        );
        if (!blob) throw new Error('The cropped picture could not be saved.');
        const suffix = blob.type === 'image/webp' ? 'webp' : 'png';
        return await preparePhoto(
            new File([blob], 'avatar.' + suffix, { type: blob.type }),
            limit,
        );
    } finally {
        canvas.width = canvas.height = 0;
    }
}

export default function AvatarEditor({
    inline = false,
    savedUrl,
    savedCrop,
}: {
    inline?: boolean;
    savedUrl: string | null;
    savedCrop?: AvatarCrop | null;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const image = useRef<HTMLImageElement>(null);
    const drag = useRef<{
        id: number;
        left: number;
        top: number;
        x: number;
        y: number;
    }>(null);
    const [open, setOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [usingSaved, setUsingSaved] = useState(false);
    const [preview, setPreview] = useState<{ file: File; url: string }>();
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const [crop, setCrop] = useState(initialCrop);
    const photo = usePhotoPreparation();
    const form = useForm<{
        avatar: File | null;
        avatar_original?: File;
        avatar_version?: string;
        avatar_crop?: AvatarCrop;
    }>({
        avatar: null,
    });
    const busy = photo.pending || form.processing;
    const animated =
        file?.type === 'image/gif' || !!file?.name.match(/\.gif$/i);
    const size = Math.min(dimensions.width, dimensions.height) / crop.zoom;
    const canAdjust = !animated && size > 0;
    const startingCrop = savedCrop ?? initialCrop;
    const changed =
        !usingSaved ||
        crop.x !== startingCrop.x ||
        crop.y !== startingCrop.y ||
        crop.zoom !== startingCrop.zoom;
    const overflowX = canAdjust ? dimensions.width / size - 1 : 0;
    const overflowY = canAdjust ? dimensions.height / size - 1 : 0;

    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        setPreview({ file, url });
        return () => URL.revokeObjectURL(url);
    }, [file]);

    function openEditor() {
        setOpen(true);
        dialog.current?.showModal();
        if (!savedUrl) return;

        void photo.prepare(
            async () => {
                const response = await fetch(fullAvatarUrl(savedUrl));
                if (!response.ok)
                    throw new Error(
                        'Your saved picture could not be loaded. Reopen the editor to try again.',
                    );
                const blob = await response.blob();
                return new File([blob], 'saved-avatar', { type: blob.type });
            },
            (original) => {
                setUsingSaved(true);
                setCrop(startingCrop);
                setFile(original);
            },
        );
    }

    return (
        <>
            <button
                type="button"
                className={
                    inline
                        ? 'myvibe-secondary mt-2 inline-flex items-center gap-2 px-3 py-2 text-sm font-bold'
                        : 'myvibe-primary absolute right-[6%] bottom-[6%] grid size-9 place-items-center shadow-md max-md:-right-2 max-md:-bottom-1 max-md:size-7'
                }
                aria-label="Edit profile picture"
                title="Edit profile picture"
                aria-haspopup="dialog"
                onClick={openEditor}
            >
                <Camera size={17} aria-hidden />
                {inline && 'Edit profile picture'}
            </button>
            <dialog
                ref={dialog}
                aria-label="Edit profile picture"
                className="myvibe-panel m-auto max-h-[88dvh] w-[min(94vw,27rem)] overflow-auto p-4 text-start text-sm backdrop:bg-black/50 sm:p-5"
                onCancel={(event) => {
                    if (form.processing) event.preventDefault();
                }}
                onClose={() => {
                    setOpen(false);
                    setFile(null);
                    setUsingSaved(false);
                    setPreview(undefined);
                    setDimensions({ width: 0, height: 0 });
                    setCrop(initialCrop);
                    drag.current = null;
                    photo.reset();
                    form.clearErrors();
                }}
            >
                {open && (
                    <form
                        className="grid min-w-0 gap-3"
                        onSubmit={(event) => {
                            event.preventDefault();
                            if (
                                !file ||
                                busy ||
                                !changed ||
                                (!animated && !canAdjust)
                            )
                                return;
                            const source = image.current;
                            function save(avatarFile: File, original?: File) {
                                const version =
                                    usingSaved && savedUrl
                                        ? new URL(
                                              savedUrl,
                                              window.location.origin,
                                          ).searchParams.get('v')
                                        : null;
                                form.transform(() => ({
                                    avatar: avatarFile,
                                    ...(version
                                        ? { avatar_version: version }
                                        : original
                                          ? { avatar_original: original }
                                          : {}),
                                    ...(animated ? {} : { avatar_crop: crop }),
                                }));
                                form.submit(avatar(), {
                                    preserveScroll: true,
                                    onSuccess: () => dialog.current?.close(),
                                });
                            }
                            if (animated) save(file);
                            else if (source) {
                                const limit = Math.min(
                                    photo.limits.profile,
                                    photo.limits.postTotal -
                                        (usingSaved ? 0 : file.size),
                                );
                                void photo.prepare(
                                    () =>
                                        cropPicture(
                                            source,
                                            size,
                                            crop.x,
                                            crop.y,
                                            limit,
                                        ),
                                    (result) => save(result, file),
                                );
                            }
                        }}
                    >
                        <strong className="text-lg">
                            Edit profile picture
                        </strong>
                        {preview && preview.file === file && (
                            <div
                                className={`myvibe-avatar-shape relative mx-auto size-[min(57vw,13rem)] overflow-hidden border border-current/20 bg-current/5 ${canAdjust ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
                                onPointerDown={(event) => {
                                    if (
                                        !canAdjust ||
                                        busy ||
                                        event.button !== 0 ||
                                        drag.current
                                    )
                                        return;
                                    event.currentTarget.setPointerCapture(
                                        event.pointerId,
                                    );
                                    drag.current = {
                                        id: event.pointerId,
                                        left: event.clientX,
                                        top: event.clientY,
                                        x: crop.x,
                                        y: crop.y,
                                    };
                                }}
                                onPointerMove={(event) => {
                                    const start = drag.current;
                                    if (busy || start?.id !== event.pointerId)
                                        return;
                                    const frame = event.currentTarget;
                                    setCrop((current) => ({
                                        ...current,
                                        x:
                                            overflowX > 0.001
                                                ? clampPercent(
                                                      start.x -
                                                          (100 *
                                                              (event.clientX -
                                                                  start.left)) /
                                                              (overflowX *
                                                                  frame.clientWidth),
                                                  )
                                                : current.x,
                                        y:
                                            overflowY > 0.001
                                                ? clampPercent(
                                                      start.y -
                                                          (100 *
                                                              (event.clientY -
                                                                  start.top)) /
                                                              (overflowY *
                                                                  frame.clientHeight),
                                                  )
                                                : current.y,
                                    }));
                                }}
                                onLostPointerCapture={() => {
                                    drag.current = null;
                                }}
                            >
                                <img
                                    key={preview.url}
                                    ref={image}
                                    src={preview.url}
                                    alt="Profile picture crop preview"
                                    draggable={false}
                                    onLoad={(event) =>
                                        setDimensions({
                                            width: event.currentTarget
                                                .naturalWidth,
                                            height: event.currentTarget
                                                .naturalHeight,
                                        })
                                    }
                                    className={
                                        canAdjust
                                            ? 'pointer-events-none absolute max-w-none'
                                            : 'size-full object-cover'
                                    }
                                    style={
                                        canAdjust
                                            ? {
                                                  width: `${(1 + overflowX) * 100}%`,
                                                  height: `${(1 + overflowY) * 100}%`,
                                                  left: `${crop.x}%`,
                                                  top: `${crop.y}%`,
                                                  transform: `translate(-${crop.x}%, -${crop.y}%)`,
                                              }
                                            : undefined
                                    }
                                />
                            </div>
                        )}
                        {canAdjust && (
                            <fieldset disabled={busy} className="grid gap-1">
                                <legend className="mb-1">
                                    Drag the photo or use the controls to frame
                                    it.
                                </legend>
                                <label className="grid grid-cols-[7.5rem_1fr] items-center gap-2">
                                    Zoom
                                    <input
                                        type="range"
                                        min="1"
                                        max="3"
                                        step="0.05"
                                        value={crop.zoom}
                                        onChange={(event) =>
                                            setCrop({
                                                ...crop,
                                                zoom: event.currentTarget
                                                    .valueAsNumber,
                                            })
                                        }
                                    />
                                </label>
                                <label className="grid grid-cols-[7.5rem_1fr] items-center gap-2">
                                    Horizontal position
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        disabled={overflowX < 0.001}
                                        value={crop.x}
                                        onChange={(event) =>
                                            setCrop({
                                                ...crop,
                                                x: event.currentTarget
                                                    .valueAsNumber,
                                            })
                                        }
                                    />
                                </label>
                                <label className="grid grid-cols-[7.5rem_1fr] items-center gap-2">
                                    Vertical position
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        disabled={overflowY < 0.001}
                                        value={crop.y}
                                        onChange={(event) =>
                                            setCrop({
                                                ...crop,
                                                y: event.currentTarget
                                                    .valueAsNumber,
                                            })
                                        }
                                    />
                                </label>
                            </fieldset>
                        )}
                        {animated && (
                            <p>
                                GIFs keep their animation and use the centred
                                frame.
                            </p>
                        )}
                        <label className="grid min-w-0 gap-2">
                            {savedUrl
                                ? 'Replace picture'
                                : 'Choose a new picture'}
                            <input
                                type="file"
                                className="w-full min-w-0 file:mr-2 file:cursor-pointer file:font-bold"
                                accept={photoAcceptWithGif}
                                disabled={busy}
                                onChange={(event) => {
                                    const selected =
                                        event.currentTarget.files?.[0];
                                    event.currentTarget.value = '';
                                    if (!selected) return;
                                    form.clearErrors();
                                    const isGif =
                                        selected.type === 'image/gif' ||
                                        /\.gif$/i.test(selected.name);
                                    const reserve = Math.floor(
                                        Math.min(
                                            1024 * 1024,
                                            photo.limits.postTotal / 3,
                                        ),
                                    );
                                    const limit = Math.min(
                                        photo.limits.profile,
                                        photo.limits.postTotal -
                                            (isGif ? 0 : reserve),
                                    );
                                    void photo.prepare(
                                        (report) =>
                                            preparePhoto(
                                                selected,
                                                limit,
                                                true,
                                                report,
                                            ),
                                        (prepared) => {
                                            setUsingSaved(false);
                                            setCrop(initialCrop);
                                            setDimensions({
                                                width: 0,
                                                height: 0,
                                            });
                                            setFile(prepared);
                                        },
                                        { files: [selected] },
                                    );
                                }}
                            />
                        </label>
                        {file && (
                            <p className="myvibe-muted text-xs">
                                People who can see your profile can open the
                                full picture.
                            </p>
                        )}
                        {(photo.pending || form.processing) && (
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
                                    uploading={form.processing}
                                    percentage={form.progress?.percentage}
                                />
                            </div>
                        )}
                        {(photo.error ||
                            form.errors.avatar ||
                            form.errors.avatar_original) && (
                            <p role="alert">
                                {photo.error ||
                                    form.errors.avatar ||
                                    form.errors.avatar_original}
                            </p>
                        )}
                        <div className="flex flex-wrap justify-end gap-3">
                            <button
                                type="button"
                                disabled={form.processing}
                                onClick={() => dialog.current?.close()}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="myvibe-primary px-4 py-2 font-bold disabled:opacity-60"
                                disabled={
                                    !file ||
                                    busy ||
                                    !changed ||
                                    (!animated && !canAdjust)
                                }
                            >
                                {form.processing ? 'Saving…' : 'Save picture'}
                            </button>
                        </div>
                    </form>
                )}
            </dialog>
        </>
    );
}
