import { useForm } from '@inertiajs/react';
import { Camera, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ProfileAbout from '@/components/profile-about';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { photoAccept, preparePhoto } from '@/lib/prepare-photo';
import { cover } from '@/routes/profiles';

export type Cover = {
    source: string;
    url: string | null;
    x: number;
    y: number;
    fit?: 'contain' | 'cover';
};

type Props = {
    saved: Cover;
    bio: string | null;
    location: string | null;
    username: string;
    images: Record<string, string>;
    isOwner: boolean;
};

export default function ProfileCover({
    saved,
    bio,
    location,
    username,
    images,
    isOwner,
}: Props) {
    const [editing, setEditing] = useState(false);
    const [preview, setPreview] = useState<string>();
    const [defaultUrl, setDefaultUrl] = useState<string>();
    const [axis, setAxis] = useState<'x' | 'y'>('y');
    const dialog = useRef<HTMLDialogElement>(null);
    const surface = useRef<HTMLDivElement>(null);
    const image = useRef<HTMLImageElement>(null);
    const drag = useRef<{
        id: number;
        start: number;
        position: number;
        overflow: number;
    }>(null);
    const photo = usePhotoPreparation();
    const { data, setData, post, processing, progress, errors, clearErrors } =
        useForm({
            source: saved.source,
            image: null as File | null,
            x: saved.x,
            y: saved.y,
            fit: saved.fit ?? 'contain',
        });
    const url =
        data.source === 'default'
            ? defaultUrl
            : data.source === 'upload'
              ? data.image
                  ? preview
                  : saved.url
              : `/images/themes/${data.source}.webp`;

    useEffect(() => {
        if (!data.image) return;
        const objectUrl = URL.createObjectURL(data.image);
        setPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [data.image]);

    useEffect(() => {
        const element = image.current;
        if (!editing || !element) return;
        function measure() {
            if (!element) return;
            setAxis(
                element.naturalWidth * element.height >
                    element.naturalHeight * element.width
                    ? 'x'
                    : 'y',
            );
        }
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        measure();
        element.addEventListener('load', measure);
        return () => {
            observer.disconnect();
            element.removeEventListener('load', measure);
        };
    }, [editing, url]);

    function clearDraft() {
        photo.reset();
        setEditing(false);
        setPreview(undefined);
        drag.current = null;
        setData('image', null);
        clearErrors();
    }

    return (
        <>
            <div
                ref={surface}
                className="myvibe-profile-cover relative"
                style={{ backgroundPosition: `${saved.x}% ${saved.y}%` }}
            >
                {saved.url && (
                    <img
                        alt=""
                        src={saved.url}
                        className={`absolute inset-0 size-full object-cover ${saved.source === 'upload' && saved.fit !== 'cover' ? 'bg-(--myvibe-panel-color) md:object-contain' : ''}`}
                        style={{
                            objectPosition: `${saved.x}% ${saved.y}%`,
                        }}
                    />
                )}
                <div className="cover-caption" id="profile-about">
                    <ProfileAbout
                        bio={bio}
                        location={location}
                        isOwner={isOwner}
                    />
                    {isOwner && (
                        <button
                            type="button"
                            className="myvibe-secondary myvibe-profile-action cover-edit shadow-sm"
                            aria-haspopup="dialog"
                            onClick={() => {
                                const fallback =
                                    surface.current &&
                                    getComputedStyle(
                                        surface.current,
                                    ).getPropertyValue(
                                        '--myvibe-default-cover',
                                    );
                                setDefaultUrl(
                                    fallback?.match(
                                        /url\("(\/images\/themes\/[a-z0-9-]+\.webp)"\)/i,
                                    )?.[1],
                                );
                                setData({
                                    source: saved.source,
                                    image: null,
                                    x: saved.x,
                                    y: saved.y,
                                    fit: saved.fit ?? 'contain',
                                });
                                setEditing(true);
                                dialog.current?.showModal();
                            }}
                        >
                            <Camera size={16} /> Edit cover
                        </button>
                    )}
                </div>
            </div>
            {isOwner && (
                <dialog
                    ref={dialog}
                    aria-label="Edit cover"
                    className="myvibe-panel m-auto max-h-[90dvh] w-[min(94vw,42rem)] overflow-auto p-0 backdrop:bg-black/50"
                    onClose={clearDraft}
                    onCancel={(event) => {
                        if (processing) event.preventDefault();
                    }}
                >
                    {editing && (
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                if (photo.pending || processing) return;
                                post(cover.url(username), {
                                    preserveScroll: true,
                                    onSuccess: () => dialog.current?.close(),
                                });
                            }}
                        >
                            <fieldset
                                disabled={processing || photo.pending}
                                className="grid min-w-0 gap-4 bg-(--myvibe-panel-color) p-4 text-sm"
                            >
                                <h2 className="text-lg font-bold">
                                    Edit cover
                                </h2>
                                <div
                                    className={`myvibe-profile-cover relative rounded-xl ${url ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
                                    onPointerDown={(event) => {
                                        const element = image.current;
                                        if (
                                            element &&
                                            getComputedStyle(element)
                                                .objectFit === 'contain'
                                        )
                                            return;
                                        if (
                                            !element?.naturalWidth ||
                                            event.button !== 0 ||
                                            drag.current ||
                                            processing ||
                                            photo.pending
                                        )
                                            return;
                                        const frame = event.currentTarget;
                                        const scale = Math.max(
                                            frame.clientWidth /
                                                element.naturalWidth,
                                            frame.clientHeight /
                                                element.naturalHeight,
                                        );
                                        const overflow =
                                            axis === 'x'
                                                ? element.naturalWidth * scale -
                                                  frame.clientWidth
                                                : element.naturalHeight *
                                                      scale -
                                                  frame.clientHeight;
                                        if (overflow < 1) return;
                                        frame.setPointerCapture(
                                            event.pointerId,
                                        );
                                        drag.current = {
                                            id: event.pointerId,
                                            start:
                                                axis === 'x'
                                                    ? event.clientX
                                                    : event.clientY,
                                            position: data[axis],
                                            overflow,
                                        };
                                    }}
                                    onPointerMove={(event) => {
                                        const start = drag.current;
                                        if (start?.id !== event.pointerId)
                                            return;
                                        const pointer =
                                            axis === 'x'
                                                ? event.clientX
                                                : event.clientY;
                                        setData(
                                            axis,
                                            Math.max(
                                                0,
                                                Math.min(
                                                    100,
                                                    Math.round(
                                                        start.position -
                                                            (100 *
                                                                (pointer -
                                                                    start.start)) /
                                                                start.overflow,
                                                    ),
                                                ),
                                            ),
                                        );
                                    }}
                                    onLostPointerCapture={() => {
                                        drag.current = null;
                                    }}
                                >
                                    {url && (
                                        <img
                                            ref={image}
                                            alt="Cover crop preview"
                                            src={url}
                                            className={`pointer-events-none absolute inset-0 size-full object-cover ${data.source === 'upload' && data.fit === 'contain' ? 'bg-(--myvibe-panel-color) md:object-contain' : ''}`}
                                            draggable={false}
                                            style={{
                                                objectPosition: `${data.x}% ${data.y}%`,
                                            }}
                                        />
                                    )}
                                </div>
                                {data.source === 'upload' && (
                                    <label className="flex flex-wrap items-center gap-3">
                                        Desktop cover
                                        <select
                                            value={data.fit}
                                            onChange={(event) =>
                                                setData(
                                                    'fit',
                                                    event.currentTarget
                                                        .value === 'cover'
                                                        ? 'cover'
                                                        : 'contain',
                                                )
                                            }
                                            className="rounded-lg border p-2"
                                        >
                                            <option value="contain">
                                                Show whole photo
                                            </option>
                                            <option value="cover">
                                                Fill and crop
                                            </option>
                                        </select>
                                    </label>
                                )}
                                {url && (
                                    <label
                                        className={`flex flex-wrap items-center gap-3 ${data.source === 'upload' && data.fit === 'contain' ? 'md:hidden' : ''}`}
                                    >
                                        {axis === 'x'
                                            ? 'Horizontal position'
                                            : 'Vertical position'}
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            className="min-w-0 flex-1 accent-(--myvibe-accent-color)"
                                            value={data[axis]}
                                            onChange={(event) =>
                                                setData(
                                                    axis,
                                                    event.target.valueAsNumber,
                                                )
                                            }
                                        />
                                        <span aria-hidden="true">
                                            {data[axis]}%
                                        </span>
                                    </label>
                                )}
                                <details>
                                    <summary className="cursor-pointer font-bold">
                                        Change cover image
                                    </summary>
                                    <div className="mt-3 flex flex-wrap items-end gap-3">
                                        {Object.entries({
                                            default: 'Default',
                                            ...images,
                                        }).map(([source, name]) => (
                                            <button
                                                key={source}
                                                type="button"
                                                aria-pressed={
                                                    data.source === source
                                                }
                                                className="grid w-24 gap-1 text-xs aria-pressed:font-bold"
                                                onClick={() => {
                                                    photo.reset();
                                                    clearErrors();
                                                    setData({
                                                        source,
                                                        image: null,
                                                        x: 50,
                                                        y: 50,
                                                        fit: 'contain',
                                                    });
                                                }}
                                            >
                                                <span
                                                    className="myvibe-cover-choice"
                                                    style={
                                                        source === 'default'
                                                            ? undefined
                                                            : {
                                                                  backgroundImage: `url(/images/themes/${source}.webp)`,
                                                              }
                                                    }
                                                />
                                                {name}
                                            </button>
                                        ))}
                                        <label className="myvibe-secondary myvibe-profile-action relative cursor-pointer focus-within:outline-2">
                                            <Upload size={16} /> Upload image
                                            <input
                                                type="file"
                                                className="absolute inset-0 size-full cursor-pointer opacity-0!"
                                                accept={photoAccept}
                                                onChange={(event) => {
                                                    const file =
                                                        event.target.files?.[0];
                                                    if (!file) return;
                                                    clearErrors();
                                                    event.target.value = '';
                                                    void photo.prepare(
                                                        (report) =>
                                                            preparePhoto(
                                                                file,
                                                                photo.limits
                                                                    .profile,
                                                                false,
                                                                report,
                                                            ),
                                                        (prepared) => {
                                                            setData({
                                                                source: 'upload',
                                                                image: prepared,
                                                                x: 50,
                                                                y: 50,
                                                                fit: 'contain',
                                                            });
                                                        },
                                                        { files: [file] },
                                                    );
                                                }}
                                            />
                                        </label>
                                    </div>
                                    <p className="myvibe-muted mt-2">
                                        JPEG, PNG or WebP. Large photos are
                                        resized automatically.
                                    </p>
                                </details>
                                {(photo.pending ||
                                    (processing && data.image)) && (
                                    <div className="flex items-center gap-2">
                                        {photo.previews.map(
                                            ({ file, image }) => (
                                                <PhotoThumbnail
                                                    key={file.name}
                                                    file={file}
                                                    image={image}
                                                />
                                            ),
                                        )}
                                        <PhotoUploadFeedback
                                            message={photo.message}
                                            uploading={processing}
                                            percentage={progress?.percentage}
                                        />
                                    </div>
                                )}
                                {photo.error && (
                                    <p role="alert">{photo.error}</p>
                                )}
                                {Object.values(errors).map((message) => (
                                    <p role="alert" key={message}>
                                        {message}
                                    </p>
                                ))}
                                <div className="flex justify-end gap-2">
                                    <button
                                        className="myvibe-secondary myvibe-profile-action"
                                        type="button"
                                        onClick={() => dialog.current?.close()}
                                    >
                                        Cancel
                                    </button>
                                    <button className="myvibe-primary myvibe-profile-action">
                                        {processing ? 'Saving…' : 'Save cover'}
                                    </button>
                                </div>
                            </fieldset>
                        </form>
                    )}
                </dialog>
            )}
        </>
    );
}
