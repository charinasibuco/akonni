import { useEffect, useRef, useState } from 'react';
import type { ProfileThemeStyles } from '@/lib/profile-theme';
import { preview } from '@/routes/profiles';

export default function ProfileThemePreview({
    styles,
    full = false,
    paused,
}: {
    styles: ProfileThemeStyles;
    full?: boolean;
    paused: boolean;
}) {
    const frame = useRef<HTMLIFrameElement>(null);
    const viewport = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);
    const [attempt, setAttempt] = useState(0);
    const [status, setStatus] = useState<'loading' | 'ready' | 'delayed'>(
        'loading',
    );

    useEffect(() => {
        if (status !== 'loading') return;
        const timer = window.setTimeout(() => setStatus('delayed'), 12000);
        return () => window.clearTimeout(timer);
    }, [status]);

    useEffect(() => {
        const container = viewport.current;
        if (!container || full) return;

        // Keep the desktop breakpoints of the actual profile inside the narrow editor column.
        const observer = new ResizeObserver(([entry]) => {
            const width = entry.contentRect.width;
            setScale(
                width > 0 && window.matchMedia('(min-width: 1024px)').matches
                    ? Math.min(1, width / 1280)
                    : 1,
            );
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [full]);

    useEffect(() => {
        function onApplied(event: MessageEvent) {
            if (
                event.origin === window.location.origin &&
                event.source === frame.current?.contentWindow &&
                event.data?.type === 'myvibe:preview-theme-applied'
            ) {
                setStatus('ready');
            }
        }

        window.addEventListener('message', onApplied);
        return () => window.removeEventListener('message', onApplied);
    }, []);

    useEffect(() => {
        function updatePreview() {
            frame.current?.contentWindow?.postMessage(
                { type: 'myvibe:preview-theme', styles, paused },
                window.location.origin,
            );
        }

        updatePreview();
        if (status !== 'loading') return;

        const timer = window.setInterval(updatePreview, 500);
        return () => window.clearInterval(timer);
    }, [styles, paused, status, attempt]);

    return (
        <div
            ref={viewport}
            className="myvibe-preview-viewport"
            aria-busy={status === 'loading'}
        >
            {status !== 'ready' && (
                <p
                    role="status"
                    className="absolute inset-0 grid place-items-center"
                >
                    {status === 'loading' ? (
                        'Loading your profile…'
                    ) : (
                        <button
                            type="button"
                            className="myvibe-editor-button"
                            onClick={() => {
                                setStatus('loading');
                                setAttempt((previous) => previous + 1);
                            }}
                        >
                            Retry loading profile
                        </button>
                    )}
                </p>
            )}
            <iframe
                key={attempt}
                ref={frame}
                title="Your profile preview"
                src={preview.url()}
                onLoad={() => {
                    setStatus('loading');
                }}
                aria-hidden={status !== 'ready'}
                tabIndex={status === 'ready' ? undefined : -1}
                className="absolute top-0 left-0 origin-top-left border-0"
                style={{
                    width: `${100 / scale}%`,
                    height: `${100 / scale}%`,
                    transform: `scale(${scale})`,
                    opacity: status === 'ready' ? 1 : 0,
                    pointerEvents: status === 'ready' ? undefined : 'none',
                }}
            />
        </div>
    );
}
