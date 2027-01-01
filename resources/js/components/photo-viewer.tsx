import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import {
    playbackAllowed,
    subscribePlaybackAccess,
} from '@/lib/history-privacy';

type Props = {
    opener: HTMLButtonElement;
    title?: string;
    photo?: { url: string; caption?: string | null; original?: string };
    index: number;
    total: number;
    onStep: (offset: number) => void;
    onClose: () => void;
    canPrevious?: boolean;
    canNext?: boolean;
    pending?: boolean;
    message?: string;
};

export default function PhotoViewer({
    opener,
    title,
    photo: selected,
    index,
    total,
    onStep,
    onClose,
    canPrevious = true,
    canNext = true,
    pending = false,
    message,
}: Props) {
    const gallery = useRef<HTMLDialogElement>(null);
    const swipeStart = useRef<{ x: number; y: number } | null>(null);
    const [failedUrl, setFailedUrl] = useState<string>();
    const [fullSize, setFullSize] = useState(false);
    const url =
        fullSize && selected?.original ? selected.original : selected?.url;
    const multiple = total > 1;

    useLayoutEffect(() => {
        const dialog = gallery.current!;
        dialog.showModal();
        return () => {
            dialog.close();
            if (playbackAllowed() && opener.isConnected)
                opener.focus({ preventScroll: true });
        };
    }, [opener]);

    useLayoutEffect(() => {
        function lock() {
            // A modal can outlive its hidden parent in the browser's top layer.
            gallery.current?.querySelector('img')?.removeAttribute('src');
            gallery.current?.close();
            onClose();
        }
        const unsubscribe = subscribePlaybackAccess(() => {
            if (!playbackAllowed()) lock();
        });
        window.addEventListener('akonni:lock-private-page', lock);
        return () => {
            unsubscribe();
            window.removeEventListener('akonni:lock-private-page', lock);
        };
    }, [onClose]);

    function step(offset: number) {
        if (!multiple || pending || (offset < 0 ? !canPrevious : !canNext))
            return;
        setFailedUrl(undefined);
        setFullSize(false);
        onStep(offset);
    }

    return (
        <dialog
            ref={gallery}
            aria-label={title ? `Album: ${title}` : 'Post photos'}
            className="post-photo-viewer fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-slate-950 p-0 text-white backdrop:bg-slate-950 open:flex open:flex-col"
            onCancel={onClose}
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
            <div className="flex shrink-0 items-center justify-between gap-3 px-3 pt-[max(0.375rem,env(safe-area-inset-top))] pb-1.5 sm:px-4">
                <p aria-live="polite" className="min-w-0 text-sm font-bold">
                    {title && <span className="block truncate">{title}</span>}
                    Photo {index + 1} of {total}
                </p>
                {selected?.original && (
                    <button
                        type="button"
                        className="ml-auto min-h-11 shrink-0 rounded-full bg-white/10 px-3 text-xs font-bold focus-visible:outline-2"
                        disabled={pending}
                        onClick={() => {
                            setFailedUrl(undefined);
                            setFullSize(!fullSize);
                        }}
                    >
                        {fullSize ? 'Optimized' : 'Full size'}
                    </button>
                )}
                <button
                    autoFocus
                    type="button"
                    aria-label="Close photos"
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 focus-visible:outline-2"
                    onClick={onClose}
                >
                    <X size={21} aria-hidden="true" />
                </button>
            </div>
            {selected && (
                <div
                    className="relative grid min-h-0 flex-1 touch-pan-y grid-rows-[minmax(0,1fr)] place-items-center overflow-hidden pb-[env(safe-area-inset-bottom)]"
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
                    {failedUrl === url ? (
                        <p role="status" className="p-4 text-center text-sm">
                            This photo couldn’t be loaded.
                        </p>
                    ) : (
                        <img
                            key={url}
                            src={url}
                            alt={
                                title
                                    ? selected.caption ||
                                      `Photo ${index + 1} in ${title}`
                                    : `Photo ${index + 1} attached to post`
                            }
                            draggable={false}
                            className="size-full min-h-0 min-w-0 object-contain"
                            onError={() => setFailedUrl(url)}
                        />
                    )}
                    {multiple && (
                        <>
                            <button
                                type="button"
                                aria-label="Previous photo"
                                disabled={pending || !canPrevious}
                                onClick={() => step(-1)}
                                className="absolute left-2 grid size-11 place-items-center rounded-full bg-slate-950/85 text-white outline outline-1 outline-white/40 hover:bg-slate-800 focus-visible:outline-2 disabled:opacity-40 sm:left-4"
                            >
                                <ChevronLeft size={25} aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                aria-label="Next photo"
                                disabled={pending || !canNext}
                                onClick={() => step(1)}
                                className="absolute right-2 grid size-11 place-items-center rounded-full bg-slate-950/85 text-white outline outline-1 outline-white/40 hover:bg-slate-800 focus-visible:outline-2 disabled:opacity-40 sm:right-4"
                            >
                                <ChevronRight size={25} aria-hidden="true" />
                            </button>
                        </>
                    )}
                </div>
            )}
            {message && (
                <p role="status" className="shrink-0 p-2 text-center text-sm">
                    {message}
                </p>
            )}
            {selected?.caption && failedUrl !== url && (
                <p className="max-h-[22dvh] shrink-0 overflow-y-auto px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-sm break-words">
                    {selected.caption}
                </p>
            )}
        </dialog>
    );
}
