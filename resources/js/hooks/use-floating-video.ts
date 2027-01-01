import {
    useLayoutEffect,
    useRef,
    type KeyboardEvent,
    type PointerEvent,
    type RefObject,
} from 'react';
import {
    audioControlsPosition,
    collapsedDiskPosition,
    place,
    playerPosition,
    type Gesture,
    playerArea,
    playerSize,
    type Point,
    type Size,
} from '@/lib/floating-video';
import { usePostUploads } from '@/components/post-upload-provider';

type Action = Gesture['action'];

export function useFloatingVideo(
    open: boolean,
    close: () => void,
    preferred: RefObject<Size>,
    host: HTMLElement | null,
    audioExpanded?: boolean,
    hasPresence = false,
) {
    const panel = useRef<HTMLElement>(null);
    const disk = useRef<HTMLElement>(null);
    const audioControls = useRef<HTMLDivElement>(null);
    const preferredDisk = useRef<Point | null>(null);
    const preferredOffset = useRef<number | undefined>(undefined);

    const drag = useRef<{
        id: number;
        start: Point;
        gesture: Gesture;
        moved: boolean;
    } | null>(null);
    const suppressClick = useRef(false);
    const move = useRef<(gesture?: Gesture, delta?: Point) => void>(() => {});
    const { jobs } = usePostUploads();
    const hasUploads = jobs.length > 0;

    useLayoutEffect(() => {
        const record = disk.current;
        const player = panel.current;
        const audio = audioControls.current;
        const controls = audio?.hidden ? null : audio;

        if (!record || !host) return;
        const viewport = window.visualViewport;
        const header = document.querySelector('.myvibe-site-header');
        const presence = document.querySelector(
            '.myvibe-profile-arrangement > .profile-presence',
        );
        const navigation = document.querySelector('.akonni-bottom-nav');
        const uploads = document.querySelector('[aria-label="Photo uploads"]');

        move.current = (gesture, delta = { x: 0, y: 0 }) => {
            const visible = {
                x: viewport?.offsetLeft ?? 0,
                y: viewport?.offsetTop ?? 0,
                width: Math.min(
                    viewport?.width ?? window.innerWidth,
                    document.documentElement.getBoundingClientRect().width,
                ),
                height: viewport?.height ?? window.innerHeight,
            };
            const safe = getComputedStyle(host);
            const left = parseFloat(safe.paddingLeft);
            const right = parseFloat(safe.paddingRight);
            const top = parseFloat(safe.paddingTop);
            const bottom = parseFloat(safe.paddingBottom);
            visible.x += left;
            visible.y += top;
            visible.width -= left + right;
            visible.height -= top + bottom;
            const nav = navigation?.getBoundingClientRect();
            const recordBox = record.getBoundingClientRect();
            const friends = presence?.getBoundingClientRect();
            const expanded = !!player || !!controls;
            const topInset = Math.max(
                0,
                (header?.getBoundingClientRect().bottom ?? 0) - visible.y,
            );
            const bottomInset = nav?.height
                ? Math.max(0, visible.y + visible.height - nav.top)
                : 0;
            const upload = uploads?.getBoundingClientRect();
            const area = playerArea(
                visible,
                topInset,
                bottomInset,
                recordBox,
                upload,
                !!player,
                expanded ? friends : undefined,
                controls?.offsetWidth,
                preferredDisk.current ?? recordBox,
            );

            const resizing = gesture?.action === 'resize';
            if (player) {
                const size = playerSize(
                    resizing
                        ? {
                              width: gesture.origin.width + delta.x,
                              height: gesture.origin.height + delta.y,
                          }
                        : preferred.current,
                    area,
                    recordBox,
                );
                if (!size) {
                    close();
                    return;
                }
                if (resizing) preferred.current = size;
                player.style.width = `${size.width}px`;
                player.style.height = `${size.height}px`;
            }
            const panelBox = player?.getBoundingClientRect();
            const size = {
                width:
                    panelBox?.width ??
                    (gesture?.action === 'player' && controls
                        ? controls.offsetWidth
                        : recordBox.width),
                height: recordBox.height + (panelBox?.height ?? 0),
            };
            const anchor = {
                width: recordBox.width,
                height: recordBox.height,
                ...(preferredDisk.current ?? {
                    x: recordBox.x,
                    y: recordBox.y,
                }),
            };
            const next = expanded
                ? playerPosition(anchor, size, area, gesture, delta)
                : collapsedDiskPosition(
                      gesture?.origin ?? anchor,
                      area,
                      friends,
                      delta,
                  );
            // The panel must fit above Online Friends, but the disk can
            // continue down beside the centred toggle on mobile.
            if (expanded && nav?.height && friends?.height && !resizing) {
                const diskArea = playerArea(
                    visible,
                    topInset,
                    bottomInset,
                    recordBox,
                    upload,
                    false,
                );
                const origin = gesture?.origin ?? anchor;
                const target = collapsedDiskPosition(
                    { ...anchor, x: next.x, y: origin.y },
                    diskArea,
                    friends,
                    { x: 0, y: delta.y },
                );
                next.y = Math.max(next.y, target.y);
            }
            if (gesture || !preferredDisk.current) preferredDisk.current = next;
            if (gesture) preferredOffset.current = gesture.offset;
            const offset = preferredOffset.current;
            if (player && panelBox) {
                const frame = place(
                    {
                        x:
                            next.x -
                            Math.min(
                                offset ?? size.width - recordBox.width,
                                size.width - recordBox.width,
                            ),
                        y: next.y - panelBox.height,
                    },
                    panelBox,
                    area,
                );
                player.style.bottom = `calc(100% + 1px + ${next.y - panelBox.height - frame.y}px)`;
                player.style.right = 'auto';
                player.style.left = `${frame.x - next.x - record.clientLeft}px`;
            }
            record.style.left = `${next.x}px`;
            record.style.top = `${next.y}px`;
            record.style.right = 'auto';
            record.style.bottom = 'auto';
            if (controls) {
                controls.style.maxWidth = `${area.width}px`;
                const placement = audioControlsPosition(
                    {
                        ...next,
                        width: recordBox.width,
                        height: recordBox.height,
                    },
                    {
                        width: controls.offsetWidth,
                        height:
                            controls.scrollHeight +
                            controls.offsetHeight -
                            controls.clientHeight,
                    },
                    area,
                    offset,
                );
                controls.style.maxHeight = `${placement.maxHeight}px`;
                controls.style.left = `${placement.x - next.x - record.clientLeft}px`;
                controls.style.top = `${placement.y - next.y - record.clientTop}px`;
            }
        };
        function fit() {
            move.current();
        }
        function stopIfHidden() {
            if (document.hidden && open) close();
        }
        fit();
        const observer = new ResizeObserver(fit);
        for (const element of [
            record,
            controls,
            header,
            navigation,
            uploads,
            presence,
        ]) {
            if (element) observer.observe(element);
        }
        window.addEventListener('resize', fit);
        viewport?.addEventListener('resize', fit);
        viewport?.addEventListener('scroll', fit);
        document.addEventListener('visibilitychange', stopIfHidden);
        stopIfHidden();
        return () => {
            drag.current = null;
            observer.disconnect();
            window.removeEventListener('resize', fit);
            viewport?.removeEventListener('resize', fit);
            viewport?.removeEventListener('scroll', fit);
            document.removeEventListener('visibilitychange', stopIfHidden);
        };
    }, [open, close, hasUploads, preferred, host, audioExpanded, hasPresence]);

    function startGesture(action: Action): Gesture | undefined {
        const element = action === 'resize' ? panel.current : disk.current;
        if (!element) return;
        const bounds = element.getBoundingClientRect();
        const content =
            action === 'resize'
                ? element
                      .querySelector('[data-video-slot]')
                      ?.getBoundingClientRect()
                : bounds;
        if (!content) return;
        const frame = (
            panel.current ??
            (audioControls.current?.hidden ? null : audioControls.current)
        )?.getBoundingClientRect();
        const record = disk.current?.getBoundingClientRect();
        const distance = frame && record ? record.x - frame.x : undefined;
        const offset =
            distance !== undefined &&
            frame &&
            record &&
            distance >= 0 &&
            distance < frame.width - record.width - 1
                ? distance
                : undefined;
        return {
            action,
            offset,
            origin: {
                x: bounds.x,
                y: bounds.y,
                width: content.width,
                height: content.height,
            },
        };
    }

    function handle(action: Action, audioPanel = false) {
        return {
            onPointerDown(event: PointerEvent<HTMLElement>) {
                if (
                    event.button !== 0 ||
                    !event.isPrimary ||
                    (audioPanel
                        ? !(event.target instanceof Element) ||
                          !!event.target.closest(
                              'button, input, a, select, textarea, [role="button"], [role="slider"]',
                          )
                        : action === 'player' &&
                          event.target !== event.currentTarget)
                )
                    return;
                const gesture = startGesture(action);
                if (!gesture) return;
                // Moving the disk off the pointer can start a native drag on a
                // link underneath it, cancelling capture before the next move.
                if (action !== 'disk' || event.pointerType === 'mouse')
                    event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                // A pointer crossing the iframe before capture takes effect can
                // otherwise lose its first move and release to the embedded page.
                if (panel.current) panel.current.dataset.dragging = '';
                suppressClick.current = false;
                drag.current = {
                    id: event.pointerId,
                    start: { x: event.clientX, y: event.clientY },
                    gesture,
                    moved: false,
                };
            },
            onPointerMove(event: PointerEvent<HTMLElement>) {
                const state = drag.current;
                // The resize button is nested in the draggable frame.
                if (
                    state?.id !== event.pointerId ||
                    state.gesture.action !== action
                )
                    return;
                const dx = event.clientX - state.start.x;
                const dy = event.clientY - state.start.y;
                if (!state.moved && Math.hypot(dx, dy) < 5) return;
                state.moved = true;
                suppressClick.current = action === 'disk';
                move.current(state.gesture, { x: dx, y: dy });
            },
            onPointerCancel() {
                drag.current = null;
                suppressClick.current = true;
                panel.current?.removeAttribute('data-dragging');
            },
            onPointerUp() {
                panel.current?.removeAttribute('data-dragging');
            },
            onLostPointerCapture() {
                drag.current = null;
                panel.current?.removeAttribute('data-dragging');
            },
            onKeyDown(event: KeyboardEvent<HTMLElement>) {
                if (action === 'player' && event.target !== event.currentTarget)
                    return;
                const gesture = startGesture(action);
                if (!gesture || !event.key.startsWith('Arrow')) return;
                event.preventDefault();
                const x =
                    event.key === 'ArrowLeft'
                        ? -1
                        : event.key === 'ArrowRight'
                          ? 1
                          : 0;
                const y =
                    event.key === 'ArrowUp'
                        ? -1
                        : event.key === 'ArrowDown'
                          ? 1
                          : 0;
                move.current(gesture, {
                    x: x * 16,
                    y: y * 16,
                });
            },
        };
    }

    return {
        panel,
        disk,
        audioControls,
        frame: handle('player'),
        audioFrame: handle('player', true),
        resize: handle('resize'),
        record: {
            ...handle('disk'),
            onPointerUp(event: PointerEvent<HTMLElement>) {
                panel.current?.removeAttribute('data-dragging');
                const state = drag.current;
                if (
                    event.pointerType !== 'touch' ||
                    state?.id !== event.pointerId ||
                    state.moved
                )
                    return;
                // Browsers can drop the native click on a tap directly after a swipe.
                // Use the button's existing action and ignore a subsequent compatibility click.
                suppressClick.current = true;
                event.currentTarget.click();
            },
            onClickCapture(event: React.MouseEvent<HTMLElement>) {
                if (suppressClick.current && event.detail > 0) {
                    event.preventDefault();
                    event.stopPropagation();
                }
            },
        },
    };
}
