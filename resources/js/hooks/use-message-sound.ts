import { useSyncExternalStore } from 'react';

const sessionMuted = new Map<string, boolean>();

function subscribe(sync: () => void) {
    window.addEventListener('storage', sync);
    window.addEventListener('akonni:sound', sync);
    return () => {
        window.removeEventListener('storage', sync);
        window.removeEventListener('akonni:sound', sync);
    };
}

export function useMessageSound(userId?: number) {
    const key = `akonni.message-muted.${userId}`;
    const muted = useSyncExternalStore(
        subscribe,
        () => {
            if (!userId) return true;
            if (sessionMuted.has(key)) return sessionMuted.get(key)!;
            try {
                return localStorage.getItem(key) === 'true';
            } catch {
                return false;
            }
        },
        () => false,
    );
    function toggleSound() {
        if (!userId) return;
        try {
            localStorage.setItem(key, String(!muted));
            sessionMuted.delete(key);
        } catch {
            sessionMuted.set(key, !muted);
        }
        window.dispatchEvent(new Event('akonni:sound'));
    }
    return { muted, toggleSound };
}
