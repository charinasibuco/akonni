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

export function audioControlsPosition(disk: Rect, controls: Size, area: Rect) {
    const above = disk.y - area.y - gap;
    const below = area.y + area.height - disk.y - disk.height - gap;
    // In short landscape viewports, use the space alongside the disk so the
    // volume slider and transport controls can stay visible together.
    if (Math.max(above, below) < controls.height) {
        const left = disk.x - area.x - gap;
        const right = area.x + area.width - disk.x - disk.width - gap;
        if (Math.max(left, right) >= controls.width) {
            const height = Math.min(controls.height, area.height);
            return {
                ...place(
                    {
                        x:
                            left >= controls.width
                                ? disk.x - gap - controls.width
                                : disk.x + disk.width + gap,
                        y: disk.y + disk.height - height,
                    },
                    { width: controls.width, height },
                    area,
                ),
                maxHeight: area.height,
            };
        }
    }
    const openAbove = above >= controls.height || above >= below;
    const maxHeight = Math.max(0, openAbove ? above : below);
    const height = Math.min(controls.height, maxHeight);
    const position = place(
        {
            x: disk.x + disk.width - controls.width,
            y: openAbove ? disk.y - height - gap : disk.y + disk.height + gap,
        },
        { width: controls.width, height },
        area,
    );
    return { ...position, maxHeight };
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
