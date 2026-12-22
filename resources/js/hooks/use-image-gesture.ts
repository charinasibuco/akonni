import { useEffect, useRef } from 'react';
import type { PointerEvent, RefObject } from 'react';
import {
    moveImageCrop,
    type CropPosition,
    type ImageSize,
    type Point,
} from '@/lib/image-crop';

type Gesture = {
    crop: CropPosition;
    center: Point;
    distance: number;
};

function measure(points: Map<number, Point>) {
    const [first, second] = [...points.values()];
    if (!second) return { center: first, distance: 0 };
    return {
        center: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
        distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
}

export function useImageGesture({
    frame,
    crop,
    image,
    fit = 'cover',
    disabled = false,
    onChange,
}: {
    frame: RefObject<HTMLElement | null>;
    crop: CropPosition;
    image: ImageSize;
    fit?: 'cover' | 'contain';
    disabled?: boolean;
    onChange: (crop: CropPosition) => void;
}) {
    const pointers = useRef(new Map<number, Point>());
    const gesture = useRef<Gesture | null>(null);
    const latest = useRef<CropPosition | null>(null);
    const enabled = !disabled && image.width > 0 && image.height > 0;

    function point(event: PointerEvent<HTMLElement>) {
        const bounds = event.currentTarget.getBoundingClientRect();
        return {
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top,
        };
    }

    function start(event: PointerEvent<HTMLElement>) {
        if (!enabled || event.button !== 0 || pointers.current.size >= 2)
            return;
        const startCrop = pointers.current.size
            ? (latest.current ?? crop)
            : crop;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointers.current.set(event.pointerId, point(event));
        latest.current = startCrop;
        gesture.current = { ...measure(pointers.current), crop: startCrop };
    }

    function move(event: PointerEvent<HTMLElement>) {
        if (
            !enabled ||
            !gesture.current ||
            !pointers.current.has(event.pointerId)
        )
            return;
        pointers.current.set(event.pointerId, point(event));
        const current = measure(pointers.current);
        const initial = gesture.current;
        const bounds = event.currentTarget.getBoundingClientRect();
        const next = moveImageCrop(
            initial.crop,
            image,
            bounds,
            initial.center,
            current.center,
            initial.distance > 0
                ? (initial.crop.zoom * current.distance) / initial.distance
                : initial.crop.zoom,
            fit,
        );
        latest.current = next;
        onChange(next);
    }

    function end(event: PointerEvent<HTMLElement>) {
        if (!pointers.current.delete(event.pointerId)) return;
        gesture.current = pointers.current.size
            ? { ...measure(pointers.current), crop: latest.current ?? crop }
            : null;
        if (!pointers.current.size) latest.current = null;
    }

    useEffect(() => {
        if (!enabled) {
            pointers.current.clear();
            gesture.current = null;
            latest.current = null;
        }
        const element = frame.current;
        if (!element || !enabled) return;

        function wheel(event: WheelEvent) {
            if (pointers.current.size) return;
            event.preventDefault();
            const bounds = element!.getBoundingClientRect();
            const cursor = {
                x: event.clientX - bounds.left,
                y: event.clientY - bounds.top,
            };
            const zoom =
                crop.zoom *
                Math.exp(
                    -event.deltaY * (event.deltaMode === 1 ? 0.035 : 0.0015),
                );
            onChange(
                moveImageCrop(crop, image, bounds, cursor, cursor, zoom, fit),
            );
        }

        element.addEventListener('wheel', wheel, { passive: false });
        return () => element.removeEventListener('wheel', wheel);
    }, [frame, enabled, crop, image, fit, onChange]);

    return {
        onPointerDown: start,
        onPointerMove: move,
        onPointerUp: end,
        onPointerCancel: end,
        onLostPointerCapture: end,
    };
}
