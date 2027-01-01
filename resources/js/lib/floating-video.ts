export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Rect = Point & Size;
export type Gesture = {
    action: 'disk' | 'player' | 'resize';
    origin: Rect;
    // Distance from the panel's left edge to the disk at pointer-down.
    offset?: number;
};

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
    presence?: Rect,
    controlsWidth = 0,
    anchor?: Point,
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
    if (presence && presence.width && presence.height) {
        const left = presence.x - gap - area.x;
        const above = presence.y - gap - area.y;
        // The fixed friends panel occupies the lower right. On narrow screens
        // reserve the space above it instead of squeezing the controls.
        const alreadyAbove =
            anchor &&
            anchor.x + disk.width > presence.x - gap &&
            anchor.y + disk.height <= presence.y - gap;
        if (alreadyAbove && above >= minHeight) {
            area.height = Math.min(area.height, above);
        } else if (left >= Math.max(minWidth, controlsWidth)) {
            area.width = Math.min(area.width, left);
        } else if (above >= minHeight) {
            area.height = Math.min(area.height, above);
        } else if (left >= minWidth) {
            area.width = Math.min(area.width, left);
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

export function collapsedDiskPosition(
    disk: Rect,
    area: Rect,
    presence?: Rect,
    delta: Point = { x: 0, y: 0 },
): Point {
    const next = place(
        { x: disk.x + delta.x, y: disk.y + delta.y },
        disk,
        area,
    );
    if (!presence?.width || !presence.height) return next;

    // Only the occupied corner is off limits. The disk can travel above
    // the friends panel even when the strip to its left is very narrow.
    const left = presence.x - gap - disk.width;
    const above = presence.y - gap - disk.height;
    if (next.x <= left || next.y <= above) return next;
    if (left < area.x) return { ...next, y: Math.max(area.y, above) };
    if (above < area.y) return { ...next, x: left };

    // Slide along the side the pointer approached, without jumping across it.
    if (disk.x <= left && disk.y > above) return { ...next, x: left };
    if (disk.y <= above && disk.x > left) return { ...next, y: above };
    return next.x - left < next.y - above
        ? { ...next, x: left }
        : { ...next, y: above };
}

export function anchoredPosition(disk: Rect, group: Size): Point {
    return {
        x: disk.x + disk.width - group.width,
        y: disk.y + disk.height - group.height,
    };
}

export function audioControlsPosition(
    disk: Rect,
    controls: Size,
    area: Rect,
    offset = controls.width - disk.width,
) {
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
            x: disk.x - offset,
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
    const offset = Math.min(
        gesture?.offset ?? group.width - disk.width,
        group.width - disk.width,
    );
    if (gesture?.action === 'resize') {
        // Keep the opposite corner fixed, even with the disk partway underneath.
        const frame = place(gesture.origin, group, area);
        return {
            x: frame.x + offset,
            y: frame.y + group.height - disk.height,
        };
    }

    const anchor = gesture
        ? {
              ...gesture.origin,
              x: gesture.origin.x + delta.x,
              y: gesture.origin.y + delta.y,
          }
        : disk;
    const frame = place(
        { ...anchoredPosition(anchor, group), x: anchor.x - offset },
        group,
        area,
    );
    return {
        // A direct frame drag moves the pair. A disk drag can continue
        // horizontally after the panel reaches either viewport edge.
        x:
            gesture?.action === 'player'
                ? frame.x + offset
                : place(anchor, disk, area).x,
        y: frame.y + group.height - disk.height,
    };
}
