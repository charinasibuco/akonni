export type CropPosition = { x: number; y: number; zoom: number };
export type ImageSize = { width: number; height: number };
export type Point = { x: number; y: number };

export function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(max, value));
}

/**
 * Keep the same point of the image beneath the finger while dragging or zooming.
 * The position percentages match CSS object-position and transform-origin.
 */
export function moveImageCrop(
    crop: CropPosition,
    image: ImageSize,
    frame: ImageSize,
    start: Point,
    end: Point,
    zoom: number,
    fit: 'cover' | 'contain' = 'cover',
): CropPosition {
    const scale =
        fit === 'cover'
            ? Math.max(frame.width / image.width, frame.height / image.height)
            : Math.min(frame.width / image.width, frame.height / image.height);
    const nextZoom = clamp(zoom, 1, 3);

    function axis(
        position: number,
        frameSize: number,
        imageSize: number,
        from: number,
        to: number,
    ) {
        const oldSize = imageSize * scale * crop.zoom;
        const newSize = imageSize * scale * nextZoom;
        const oldOffset = ((frameSize - oldSize) * position) / 100;
        const point = (from - oldOffset) / oldSize;
        const extent = frameSize - newSize;
        return Math.abs(extent) < 0.001
            ? position
            : clamp(((to - point * newSize) / extent) * 100, 0, 100);
    }

    return {
        x: axis(crop.x, frame.width, image.width, start.x, end.x),
        y: axis(crop.y, frame.height, image.height, start.y, end.y),
        zoom: nextZoom,
    };
}
