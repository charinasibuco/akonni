import { useMessageSound } from '@/hooks/use-message-sound';
import { fetchPoll, startPolling, type Activity } from '@/lib/polling';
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
    activity: Activity | null,
) {
    const [snapshot, setSnapshot] = useState<Inbox & { userId: number }>();
    const latest = useRef<{ userId: number; id: number } | null>(null);
    const audio = useRef<AudioContext | null>(null);
    const { muted } = useMessageSound(userId);
    const current = useRef(muted);
    current.current = muted;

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
        if (!userId || !activity) return;
        const poll = startPolling({
            activity,
            interval: 60_000,
            async request(signal) {
                const inbox = await fetchPoll<Inbox>(
                    counts.url(),
                    signal,
                    userId,
                );
                if (signal.aborted || !activity.check()) return;
                const previous = latest.current;
                latest.current = { userId, id: inbox.latest };
                setSnapshot({ ...inbox, userId });
                if (
                    previous !== null &&
                    previous.userId === userId &&
                    inbox.latest > previous.id &&
                    !current.current &&
                    audio.current?.state === 'running'
                ) {
                    chime(audio.current);
                }
            },
        });
        window.addEventListener('akonni:inbox-refresh', poll.refresh);
        return () => {
            window.removeEventListener('akonni:inbox-refresh', poll.refresh);
            poll.stop();
        };
    }, [userId, activity]);

    return {
        inbox: snapshot?.userId === userId ? snapshot : undefined,
    };
}
