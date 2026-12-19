import { useForm } from '@inertiajs/react';
import { Camera, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ProfileAbout from '@/components/profile-about';
import { cover } from '@/routes/profiles';

export type Cover = {
    source: string;
    url: string | null;
    x: number;
    y: number;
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
    const [axis, setAxis] = useState<'x' | 'y'>('y');
    const dialog = useRef<HTMLDialogElement>(null);
    const image = useRef<HTMLImageElement>(null);
    const { data, setData, post, processing, errors, clearErrors } = useForm({
        source: saved.source,
        image: null as File | null,
        x: saved.x,
        y: saved.y,
    });
    const url =
        data.source === 'default'
            ? null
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
        element.addEventListener('load', measure);
        return () => {
            observer.disconnect();
            element.removeEventListener('load', measure);
        };
    }, [editing, url]);

    function clearDraft() {
        setEditing(false);
        setPreview(undefined);
        setData('image', null);
        clearErrors();
    }

    return (
        <>
            <div className="myvibe-profile-cover relative">
                {saved.url && (
                    <img
                        alt=""
                        src={saved.url}
                        className="absolute inset-0 size-full object-cover"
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
                                setData({
                                    source: saved.source,
                                    image: null,
                                    x: saved.x,
                                    y: saved.y,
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
                                post(cover.url(username), {
                                    preserveScroll: true,
                                    onSuccess: () => dialog.current?.close(),
                                });
                            }}
                        >
                            <fieldset
                                disabled={processing}
                                className="grid min-w-0 gap-4 bg-(--myvibe-panel-color) p-4 text-sm"
                            >
                                <h2 className="text-lg font-bold">
                                    Edit cover
                                </h2>
                                <div className="myvibe-profile-cover relative rounded-xl">
                                    {url && (
                                        <img
                                            ref={image}
                                            alt="Cover crop preview"
                                            src={url}
                                            className="absolute inset-0 size-full object-cover"
                                            style={{
                                                objectPosition: `${data.x}% ${data.y}%`,
                                            }}
                                        />
                                    )}
                                </div>
                                <div className="flex flex-wrap items-end gap-3">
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
                                                clearErrors();
                                                setData({
                                                    source,
                                                    image: null,
                                                    x: 50,
                                                    y: 50,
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
                                            className="sr-only"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={(event) => {
                                                const file =
                                                    event.target.files?.[0];
                                                if (!file) return;
                                                clearErrors();
                                                setData({
                                                    source: 'upload',
                                                    image: file,
                                                    x: 50,
                                                    y: 50,
                                                });
                                                event.target.value = '';
                                            }}
                                        />
                                    </label>
                                </div>
                                <p className="myvibe-muted">
                                    JPEG, PNG or WebP up to 5 MB. Saving a
                                    different cover replaces your previous
                                    image.
                                </p>
                                {url && (
                                    <label className="flex flex-wrap items-center gap-3">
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
                                        {data[axis]}%
                                    </label>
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
