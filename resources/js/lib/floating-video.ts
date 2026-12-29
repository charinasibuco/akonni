export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Rect = Point & Size;
export type Gesture = { action: 'disk' | 'player' | 'resize'; origin: Rect };

const gap = 8;
const minimum = 200;
const frame = { width: 28, height: 12 };

export function playerArea(
    viewport: Rect,
    header: number,
    navigation: number,
    disk: Size,
    upload?: Rect,
    open = true,
): Rect {
    const minHeight = disk.height + (open ? minimum + frame.height : 0);
    const minWidth = open ? minimum + frame.width : disk.width;
    const inset = Math.min(gap, Math.max(0, (viewport.height - minHeight) / 2));
    const area = {
        x: viewport.x + gap,
        y: viewport.y + header + inset,
        width: viewport.width - 2 * gap,
        height: viewport.height - header - navigation - 2 * inset,
    };
    if (area.height < minHeight) {
        area.y = viewport.y + inset;
        area.height += header;
    }
    if (area.height < minHeight) area.height += navigation;
    if (upload) {
        const below = upload.y + upload.height + gap;
        const remaining = area.y + area.height - below;
        if (remaining >= minHeight) {
            area.y = below;
            area.height = remaining;
        } else if (upload.x - gap - area.x >= minWidth) {
            area.width = upload.x - gap - area.x;
        }
    }
    return area;
}

export function playerSize(
    preferred: Size,
    area: Size,
    disk: Size,
): Size | null {
    if (
        area.width < minimum + frame.width ||
        area.height < minimum + frame.height + disk.height
    )
        return null;
    return {
        width: Math.min(
            Math.max(minimum, preferred.width),
            area.width - frame.width,
        ),
        height: Math.min(
            Math.max(minimum, preferred.height),
            area.height - frame.height - disk.height,
        ),
    };
}

export function place(position: Point, size: Size, area: Rect): Point {
    return {
        x: Math.max(
            area.x,
            Math.min(area.x + area.width - size.width, position.x),
        ),
        y: Math.max(
            area.y,
            Math.min(area.y + area.height - size.height, position.y),
        ),
    };
}

export function anchoredPosition(disk: Rect, group: Size): Point {
    return {
        x: disk.x + disk.width - group.width,
        y: disk.y + disk.height - group.height,
    };
}

export function playerPosition(
    disk: Rect,
    group: Size,
    area: Rect,
    gesture?: Gesture,
    delta: Point = { x: 0, y: 0 },
): Point {
    // The disk anchors opening and dragging. The opposite corner anchors resizing.
    const position =
        gesture?.action === 'resize'
            ? gesture.origin
            : anchoredPosition(
                  gesture
                      ? {
                            ...gesture.origin,
                            x: gesture.origin.x + delta.x,
                            y: gesture.origin.y + delta.y,
                        }
                      : disk,
                  group,
              );
    const next = place(position, group, area);
    return {
        x: next.x + group.width - disk.width,
        y: next.y + group.height - disk.height,
    };
}
