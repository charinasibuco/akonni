import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function PostPhotoPreview({
    file,
    remove,
}: {
    file: File;
    remove: () => void;
}) {
    const [url, setUrl] = useState('');

    useEffect(() => {
        const previewUrl = URL.createObjectURL(file);
        setUrl(previewUrl);
        return () => URL.revokeObjectURL(previewUrl);
    }, [file]);

    return (
        <li className="relative size-11 shrink-0">
            {url && (
                <img
                    src={url}
                    alt="Selected photo"
                    className="size-full rounded-lg border border-current/15 object-contain"
                />
            )}
            <button
                type="button"
                className="absolute top-0 right-0 grid size-6 place-items-center rounded-full bg-slate-950/85 text-white focus-visible:outline-2 focus-visible:-outline-offset-2"
                aria-label={`Remove ${file.name}`}
                title="Remove photo"
                onClick={remove}
            >
                <X size={14} aria-hidden="true" />
            </button>
        </li>
    );
}

export function PostPhotos({ urls }: { urls: string[] }) {
    const gallery = useRef<HTMLDialogElement>(null);
    const swipeStart = useRef<{ x: number; y: number } | null>(null);
    const [active, setActive] = useState<number | null>(null);
    const [failedUrl, setFailedUrl] = useState<string>();
    const selected =
        active === null ? null : urls[Math.min(active, urls.length - 1)];
    const multiple = urls.length > 1;

    function step(offset: number) {
        if (multiple) {
            setActive((current) =>
                current === null
                    ? null
                    : (current + offset + urls.length) % urls.length,
            );
        }
    }

    if (!urls.length) return null;

    return (
        <div
            className={
                multiple
                    ? `my-2 grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-(--myvibe-panel-border,#e0dbea) bg-(--myvibe-panel-color,white) p-1.5 ${urls.length === 2 ? 'aspect-[8/3]' : 'aspect-[4/3] grid-rows-2'}`
                    : 'my-2'
            }
        >
            {urls.map((url, index) => (
                <button
                    key={url}
                    type="button"
                    className={
                        multiple
                            ? `block min-h-0 min-w-0 cursor-zoom-in overflow-hidden rounded-lg border border-(--myvibe-panel-border,#e0dbea) ${urls.length === 3 && index === 0 ? 'row-span-2' : ''}`
                            : 'block cursor-zoom-in rounded-xl'
                    }
                    aria-label={`Open photo ${index + 1}`}
                    aria-haspopup="dialog"
                    onClick={() => {
                        setFailedUrl(undefined);
                        setActive(index);
                        gallery.current?.showModal();
                    }}
                >
                    <img
                        src={url}
                        alt={`Photo ${index + 1} attached to post`}
                        loading="lazy"
                        className={
                            multiple
                                ? 'size-full object-contain'
                                : 'max-h-[34rem] max-w-full rounded-xl object-contain'
                        }
                    />
                </button>
            ))}
            <dialog
                ref={gallery}
                aria-label="Post photos"
                className="myvibe-panel m-auto w-[min(94vw,60rem)] max-w-none overflow-hidden rounded-xl border border-(--myvibe-panel-border,#e0dbea) bg-(--myvibe-panel-color,white) text-(--myvibe-text-color,#292550) shadow-xl backdrop:bg-black/70"
                onClose={() => {
                    swipeStart.current = null;
                    setActive(null);
                }}
                onClick={(event) => {
                    if (event.target === event.currentTarget)
                        gallery.current?.close();
                }}
                onKeyDown={(event) => {
                    if (!multiple) return;
                    if (
                        [
                            'ArrowLeft',
                            'ArrowUp',
                            'ArrowRight',
                            'ArrowDown',
                        ].includes(event.key)
                    ) {
                        event.preventDefault();
                        step(
                            event.key === 'ArrowLeft' || event.key === 'ArrowUp'
                                ? -1
                                : 1,
                        );
                    }
                }}
            >
                <div className="flex items-center justify-between gap-3 px-3 py-1.5 sm:px-4">
                    <p aria-live="polite" className="text-sm font-bold">
                        {multiple
                            ? `Photo ${(active ?? 0) + 1} of ${urls.length}`
                            : 'Post photo'}
                    </p>
                    <button
                        autoFocus
                        type="button"
                        aria-label="Close photos"
                        className="myvibe-secondary grid size-11 shrink-0 place-items-center rounded-full"
                        onClick={() => gallery.current?.close()}
                    >
                        <X size={21} aria-hidden="true" />
                    </button>
                </div>
                {selected && (
                    <div
                        className="relative grid h-[min(68dvh,44rem)] touch-pan-y grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden bg-slate-950 text-white"
                        onTouchStart={(event) => {
                            const finger = event.touches[0];
                            swipeStart.current =
                                event.touches.length === 1
                                    ? { x: finger.clientX, y: finger.clientY }
                                    : null;
                        }}
                        onTouchEnd={(event) => {
                            const start = swipeStart.current;
                            swipeStart.current = null;
                            const finger = event.changedTouches[0];
                            if (!start || !finger || event.touches.length > 0)
                                return;
                            const x = finger.clientX - start.x;
                            const y = finger.clientY - start.y;
                            if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y))
                                step(x < 0 ? 1 : -1);
                        }}
                        onTouchCancel={() => {
                            swipeStart.current = null;
                        }}
                    >
                        {failedUrl === selected ? (
                            <p
                                role="status"
                                className="p-4 text-center text-sm"
                            >
                                This photo couldn’t be loaded.
                            </p>
                        ) : (
                            <img
                                src={selected}
                                alt={`Photo ${(active ?? 0) + 1} attached to post`}
                                draggable={false}
                                className="size-full min-h-0 min-w-0 object-contain"
                                onError={() => setFailedUrl(selected)}
                            />
                        )}
                        {multiple && (
                            <>
                                <button
                                    type="button"
                                    aria-label="Previous photo"
                                    onClick={() => step(-1)}
                                    className="absolute left-2 grid size-11 place-items-center rounded-full bg-slate-950/85 text-white outline outline-1 outline-white/40 hover:bg-slate-800 focus-visible:outline-2 sm:left-4"
                                >
                                    <ChevronLeft size={25} aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    aria-label="Next photo"
                                    onClick={() => step(1)}
                                    className="absolute right-2 grid size-11 place-items-center rounded-full bg-slate-950/85 text-white outline outline-1 outline-white/40 hover:bg-slate-800 focus-visible:outline-2 sm:right-4"
                                >
                                    <ChevronRight
                                        size={25}
                                        aria-hidden="true"
                                    />
                                </button>
                            </>
                        )}
                    </div>
                )}
            </dialog>
        </div>
    );
}
