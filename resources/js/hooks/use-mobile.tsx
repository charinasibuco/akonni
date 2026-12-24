import { useSyncExternalStore } from 'react';

const MOBILE_BREAKPOINT = 768;

function createBreakpoint(query: string) {
    const media =
        typeof window === 'undefined' ? undefined : window.matchMedia(query);
    return {
        subscribe: (callback: () => void) => {
            media?.addEventListener('change', callback);
            return () => media?.removeEventListener('change', callback);
        },
        getSnapshot: () => media?.matches ?? false,
    };
}

const mobile = createBreakpoint(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
const desktop = createBreakpoint('(min-width: 1024px)');
const getServerSnapshot = () => false;

export function useIsMobile(): boolean {
    return useSyncExternalStore(
        mobile.subscribe,
        mobile.getSnapshot,
        getServerSnapshot,
    );
}

export function useIsDesktop(): boolean {
    return useSyncExternalStore(
        desktop.subscribe,
        desktop.getSnapshot,
        getServerSnapshot,
    );
}
