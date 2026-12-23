import { useMessageSound } from '@/hooks/use-message-sound';
import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { counts } from '@/routes/notifications';

type Inbox = {
    messages: number;
    notifications: number;
    latest: number;
    profileVisits: number;
};

function chime(context: AudioContext) {
    const start = context.currentTime;
    for (const [frequency, delay] of [
        [784, 0],
        [1175, 0.09],
    ]) {
        const tone = context.createOscillator();
        const volume = context.createGain();
        tone.frequency.value = frequency;
        volume.gain.setValueAtTime(0, start + delay);
        volume.gain.linearRampToValueAtTime(0.055, start + delay + 0.012);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.55);
        tone.connect(volume).connect(context.destination);
        tone.start(start + delay);
        tone.stop(start + delay + 0.56);
    }
}

export function useInbox(
    userId: number | undefined,
    page: object,
    displayedUnread?: number,
) {
    const [snapshot, setSnapshot] = useState<Inbox & { userId: number }>();
    const latest = useRef<{ userId: number; id: number } | null>(null);
    const audio = useRef<AudioContext | null>(null);
    const { muted } = useMessageSound(userId);
    const current = useRef({ page, displayedUnread, muted });
    current.current = { page, displayedUnread, muted };

    useEffect(() => {
        if (!userId || !window.AudioContext) return;
        const unlock = () => {
            try {
                audio.current ??= new AudioContext();
                if (audio.current.state === 'suspended') {
                    void audio.current.resume().catch(() => {});
                }
            } catch {
                // Badges still work when audio is unavailable.
            }
        };
        window.addEventListener('pointerup', unlock);
        window.addEventListener('keydown', unlock);
        return () => {
            window.removeEventListener('pointerup', unlock);
            window.removeEventListener('keydown', unlock);
            void audio.current?.close();
            audio.current = null;
        };
    }, [userId]);

    useEffect(() => {
        if (!userId) return;
        const activeUserId = userId;
        let controller: AbortController | null = null;
        let timer: number | undefined;
        let stopped = false;
        let failures = 0;
        let nextAttempt = 0;
        let refreshOnVisible = false;

        function schedule(delay: number) {
            window.clearTimeout(timer);
            if (!stopped && !document.hidden) {
                timer = window.setTimeout(refresh, delay);
            }
        }

        async function refresh() {
            if (
                stopped ||
                document.hidden ||
                controller ||
                Date.now() < nextAttempt
            )
                return;
            controller = new AbortController();
            const signal = controller.signal;
            try {
                const response = await fetch(counts.url(), {
                    signal,
                    headers: { Accept: 'application/json' },
                    cache: 'no-store',
                });
                if (
                    [401, 403].includes(response.status) ||
                    (response.redirected &&
                        new URL(response.url).pathname === '/login')
                ) {
                    stopped = true;
                    window.clearTimeout(timer);
                    return;
                }
                if (!response.ok) {
                    failures++;
                    const backoff = Math.min(
                        60_000 * 2 ** Math.min(failures - 1, 5),
                        30 * 60_000,
                    );
                    const retryAfter = response.headers.get('Retry-After');
                    const seconds =
                        retryAfter === null ? NaN : Number(retryAfter);
                    const date =
                        retryAfter === null ? NaN : Date.parse(retryAfter);
                    const retryDelay =
                        response.status === 429
                            ? Number.isFinite(seconds)
                                ? seconds * 1000
                                : date - Date.now()
                            : NaN;
                    nextAttempt =
                        Date.now() +
                        Math.max(
                            backoff,
                            Number.isFinite(retryDelay) ? retryDelay : 0,
                        );
                    return;
                }
                const inbox: Inbox = await response.json();
                if (signal.aborted || stopped) return;
                failures = 0;
                nextAttempt = 0;
                const previous = latest.current;
                const unread = current.current.displayedUnread;
                latest.current = { userId: activeUserId, id: inbox.latest };
                setSnapshot({ ...inbox, userId: activeUserId });
                if (
                    !document.hidden &&
                    unread !== undefined &&
                    unread !== inbox.messages
                ) {
                    router.reload({
                        only: ['threads', 'messages', 'contact', 'friends'],
                    });
                }
                if (
                    previous !== null &&
                    previous.userId === activeUserId &&
                    inbox.latest > previous.id &&
                    !current.current.muted &&
                    audio.current?.state === 'running'
                ) {
                    chime(audio.current);
                }
            } catch {
                if (!signal.aborted) {
                    failures++;
                    nextAttempt =
                        Date.now() +
                        Math.min(
                            60_000 * 2 ** Math.min(failures - 1, 5),
                            30 * 60_000,
                        );
                }
            } finally {
                if (controller?.signal === signal) controller = null;
                if (refreshOnVisible && !document.hidden) {
                    refreshOnVisible = false;
                    void refresh();
                } else {
                    schedule(Math.max(60_000, nextAttempt - Date.now()));
                }
            }
        }

        function onVisibilityChange() {
            if (document.hidden) {
                window.clearTimeout(timer);
                controller?.abort();
            } else {
                refreshOnVisible = controller !== null;
                void refresh();
            }
        }

        void refresh();
        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('akonni:inbox-refresh', refresh);
        return () => {
            stopped = true;
            controller?.abort();
            window.clearTimeout(timer);
            document.removeEventListener(
                'visibilitychange',
                onVisibilityChange,
            );
            window.removeEventListener('akonni:inbox-refresh', refresh);
        };
    }, [userId]);

    return {
        inbox: snapshot?.userId === userId ? snapshot : undefined,
    };
}
