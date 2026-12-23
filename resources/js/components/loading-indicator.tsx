import { router } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function LoadingIndicator() {
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const pending = new Set<object>();
        let timer: number | undefined;

        const removeStart = router.on('start', ({ detail: { visit } }) => {
            if (!visit.showProgress || visit.prefetch) return;

            pending.add(visit);
            if (pending.size === 1) {
                timer = window.setTimeout(() => setLoading(true), 120);
            }
        });

        const removeFinish = router.on('finish', ({ detail: { visit } }) => {
            if (pending.delete(visit) && pending.size === 0) {
                window.clearTimeout(timer);
                setLoading(false);
            }
        });

        function preventRepeatClick(event: MouseEvent) {
            if (
                event.button === 0 &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.target instanceof Element &&
                event.target.closest('a[data-loading], button[data-loading]')
            ) {
                event.preventDefault();
                event.stopPropagation();
            }
        }

        document.addEventListener('click', preventRepeatClick, true);

        return () => {
            removeStart();
            removeFinish();
            window.clearTimeout(timer);
            document.removeEventListener('click', preventRepeatClick, true);
        };
    }, []);

    return (
        <div role="status">
            {loading && (
                <div className="pointer-events-none fixed inset-0 z-[1000] grid place-items-center bg-white/35 dark:bg-black/30">
                    <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2 text-sm font-semibold text-[#514a88] shadow-md dark:border-violet-800 dark:bg-[#292550] dark:text-violet-100">
                        <LoaderCircle
                            aria-hidden="true"
                            className="size-4 motion-safe:animate-spin"
                        />
                        Loading…
                    </span>
                </div>
            )}
        </div>
    );
}
