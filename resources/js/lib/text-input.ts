import type { KeyboardEvent } from 'react';

export function isDesktopSubmitKey(event: KeyboardEvent<HTMLTextAreaElement>, mobile: boolean): boolean {
    return !mobile && !window.matchMedia('(pointer: coarse)').matches && event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.nativeEvent.isComposing;
}
