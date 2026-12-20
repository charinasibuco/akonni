import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { ProfileThemeStyles } from '@/lib/profile-theme';

export function useProfilePreview(enabled: boolean) {
    const [draft, setDraft] = useState<{
        styles: ProfileThemeStyles;
        paused: boolean;
    } | null>(null);

    useEffect(() => {
        if (typeof BroadcastChannel === 'undefined') return;

        const channel = new BroadcastChannel('myvibe:profile-updates');
        if (enabled) {
            channel.onmessage = () => {
                if (document.visibilityState === 'visible') router.reload();
            };
            return () => channel.close();
        }

        const unsubscribe = router.on('finish', ({ detail: { visit } }) => {
            if (visit.method !== 'get' && visit.completed) {
                channel.postMessage('refresh');
            }
        });
        return () => {
            unsubscribe();
            channel.close();
        };
    }, [enabled]);

    useEffect(() => {
        if (!enabled || window.parent === window) return;

        function receive(event: MessageEvent) {
            if (
                event.origin === window.location.origin &&
                event.source === window.parent &&
                event.data?.type === 'myvibe:preview-theme'
            ) {
                setDraft({
                    styles: event.data.styles,
                    paused: event.data.paused !== false,
                });
                window.parent.postMessage(
                    { type: 'myvibe:preview-theme-applied' },
                    window.location.origin,
                );
            }
        }

        function refreshProfile() {
            if (document.visibilityState === 'visible') {
                router.reload();
            }
        }

        window.addEventListener('message', receive);
        document.addEventListener('visibilitychange', refreshProfile);
        return () => {
            window.removeEventListener('message', receive);
            document.removeEventListener('visibilitychange', refreshProfile);
        };
    }, [enabled]);

    return enabled ? draft : null;
}
