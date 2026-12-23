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
        const controller = new AbortController();
        let pending = false;
        async function refresh() {
            if (!userId || pending) return;
            pending = true;
            try {
                const response = await fetch(counts.url(), {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                    cache: 'no-store',
                });
                if (!response.ok) return;
                const inbox: Inbox = await response.json();
                if (controller.signal.aborted) return;
                const previous = latest.current;
                latest.current = { userId, id: inbox.latest };
                setSnapshot({ ...inbox, userId });
                if (
                    !document.hidden &&
                    displayedUnread !== undefined &&
                    displayedUnread !== inbox.messages
                ) {
                    router.reload({
                        only: ['threads', 'messages', 'contact', 'friends'],
                    });
                }
                if (
                    previous?.userId === userId &&
                    inbox.latest > previous.id &&
                    !muted &&
                    audio.current?.state === 'running'
                ) {
                    chime(audio.current);
                }
            } catch {
                // Keep the last known counts until the next successful refresh.
            } finally {
                pending = false;
            }
        }
        void refresh();
        const timer = window.setInterval(refresh, 10000);
        window.addEventListener('focus', refresh);
        window.addEventListener('akonni:inbox-refresh', refresh);
        return () => {
            controller.abort();
            window.clearInterval(timer);
            window.removeEventListener('focus', refresh);
            window.removeEventListener('akonni:inbox-refresh', refresh);
        };
    }, [userId, page, muted, displayedUnread]);

    return {
        inbox: snapshot?.userId === userId ? snapshot : undefined,
    };
}
