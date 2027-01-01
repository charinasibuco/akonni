import assert from 'node:assert/strict';
import test from 'node:test';
import {
    anchoredPosition,
    audioControlsPosition,
    collapsedDiskPosition,
    place,
    playerArea,
    playerPosition,
    playerSize,
} from '../resources/js/lib/floating-video.ts';

const disk = { width: 48, height: 48 };
const phone = { x: 0, y: 0, width: 390, height: 844 };
const group = { width: 228, height: 260 };

test('audio controls fit beside the disk without changing the saved anchor', () => {
    const area = playerArea(phone, 65, 66, disk, undefined, false);
    const controls = { width: 268, height: 110 };
    const preferred = { x: 333, y: 715 };
    const above = audioControlsPosition(
        { ...preferred, ...disk },
        controls,
        area,
    );
    assert.equal(above.y + controls.height, preferred.y - 8);
    assert.equal(above.x + controls.width, preferred.x + disk.width);
    const nearTop = { x: area.x, y: area.y, ...disk };
    const below = audioControlsPosition(nearTop, controls, area);
    assert.equal(below.y, nearTop.y + disk.height + 8);
    assert.equal(below.x, area.x);

    const landscape = playerArea(
        { ...phone, width: 844, height: 390 },
        65,
        66,
        disk,
        undefined,
        false,
    );
    const constrained = place(preferred, disk, landscape);
    assert.ok(constrained.y < preferred.y);
    assert.deepEqual(place(preferred, disk, area), preferred);
    const tall = audioControlsPosition(
        { ...constrained, ...disk },
        { ...controls, height: 400 },
        landscape,
    );
    assert.equal(tall.y, landscape.y);
    assert.equal(tall.maxHeight, landscape.height);
    assert.equal(tall.x, constrained.x - controls.width - 8);
});

test('a short landscape viewport places the open volume slider and controls beside the disk', () => {
    const area = { x: 8, y: 80, width: 624, height: 185 };
    const record = { x: 56, y: 98, ...disk };
    const panel = { width: 268, height: 174 };
    const result = audioControlsPosition(record, panel, area);
    assert.equal(result.x, record.x + record.width + 8);
    assert.ok(result.y >= area.y);
    assert.ok(result.y + panel.height <= area.y + area.height);
    assert.ok(result.maxHeight >= panel.height);
});

test('resizing keeps the opposite corner fixed and never treats dimensions as coordinates', () => {
    const area = playerArea(phone, 65, 66, disk);
    const record = { x: 254, y: 472, ...disk };
    const gesture = {
        action: 'resize',
        origin: { x: 74, y: 260, width: 200, height: 200 },
    };
    assert.deepEqual(playerPosition(record, group, area, gesture), {
        x: 254,
        y: 472,
    });
    const larger = { width: 268, height: 310 };
    assert.deepEqual(
        playerPosition(record, larger, area, gesture, { x: 40, y: 50 }),
        { x: 294, y: 522 },
    );
    const minimum = playerSize({ width: 194, height: 194 }, area, disk);
    assert.deepEqual(minimum, { width: 200, height: 200 });
    assert.deepEqual(
        playerPosition(record, group, area, gesture, { x: -6, y: -6 }),
        { x: 254, y: 472 },
    );
});

test('growth at the bottom right moves only by the overflow', () => {
    const area = playerArea(phone, 65, 66, disk);
    const record = { x: 334, y: 722, ...disk };
    const gesture = {
        action: 'resize',
        origin: { x: 154, y: 510, width: 200, height: 200 },
    };
    const larger = { width: 268, height: 310 };
    assert.deepEqual(
        playerPosition(record, larger, area, gesture, { x: 40, y: 50 }),
        { x: 334, y: 722 },
    );
    assert.deepEqual(
        playerPosition(record, group, area, gesture, { x: -25, y: -25 }),
        { x: 334, y: 722 },
    );
});

test('the attached disk and frame stay between the header and bottom navigation', () => {
    const area = playerArea(phone, 65, 66, disk);
    assert.deepEqual(place({ x: -40, y: -50 }, group, area), { x: 8, y: 73 });
    assert.deepEqual(place({ x: 500, y: 900 }, group, area), {
        x: 154,
        y: 510,
    });
});

test('closing and reopening preserve the disk right and bottom edges', () => {
    const original = { x: 230, y: 459, ...disk };
    const position = anchoredPosition(original, group);
    assert.deepEqual(position, { x: 50, y: 247 });
    const closed = anchoredPosition({ ...position, ...group }, disk);
    assert.deepEqual(closed, { x: original.x, y: original.y });
});

test('rotation limits displayed size without changing the preferred dimensions', () => {
    const preferred = { width: 330, height: 390 };
    const landscape = playerArea(
        { x: 20, y: 30, width: 844, height: 390 },
        110,
        0,
        disk,
    );
    assert.deepEqual(playerSize(preferred, landscape, disk), {
        width: 330,
        height: 204,
    });
    assert.deepEqual(
        playerSize(preferred, playerArea(phone, 65, 66, disk), disk),
        preferred,
    );
    assert.deepEqual(place({ x: 180, y: 536 }, group, landscape), {
        x: 180,
        y: 152,
    });
});

test('a short landscape viewport reserves space for the disk and the minimum iframe', () => {
    const area = playerArea(
        { x: 0, y: 0, width: 568, height: 320 },
        110,
        0,
        disk,
    );
    assert.deepEqual(playerSize({ width: 1, height: 1 }, area, disk), {
        width: 200,
        height: 200,
    });
    assert.deepEqual(playerSize({ width: 900, height: 900 }, area, disk), {
        width: 524,
        height: 244,
    });
    assert.deepEqual(place({ x: 500, y: 900 }, group, area), { x: 332, y: 52 });
    assert.equal(
        playerSize(
            { width: 200, height: 200 },
            { width: 320, height: 245 },
            disk,
        ),
        null,
    );
});

test('uploads reserve the area below the indicator or to its left', () => {
    const upload = { x: 42, y: 76, width: 336, height: 180 };
    const area = playerArea(phone, 65, 66, disk, upload);
    assert.equal(area.y, 264);
    const landscape = playerArea(
        { x: 0, y: 0, width: 844, height: 390 },
        110,
        0,
        disk,
        { ...upload, x: 496 },
    );
    assert.equal(landscape.x + landscape.width, 488);
});

test('the disk slides beneath the left edge and returns smoothly with the player', () => {
    const area = playerArea(phone, 65, 66, disk);
    const origin = { x: 334, y: 722, ...disk };
    const drag = { action: 'disk', origin };
    const atEdge = playerPosition(origin, group, area, drag, { x: -146, y: 0 });
    const slid = playerPosition(origin, group, area, drag, { x: -300, y: 0 });
    assert.equal(atEdge.x, 188);
    assert.equal(slid.x, 34);
    assert.equal(
        place(anchoredPosition({ ...slid, ...disk }, group), group, area).x,
        area.x,
    );
    assert.deepEqual(
        playerPosition(origin, group, area, drag, { x: -145, y: 0 }),
        { x: 189, y: 722 },
    );
    assert.deepEqual(
        playerPosition(
            origin,
            group,
            area,
            { ...drag, action: 'player' },
            { x: -300, y: 0 },
        ),
        atEdge,
    );
});

test('direct dragging and resizing preserve a partially slid disk offset', () => {
    const area = playerArea(phone, 65, 66, disk);
    const origin = { x: 34, y: 472, ...disk };
    const offset = 26;
    const moved = playerPosition(
        origin,
        group,
        area,
        { action: 'player', origin, offset },
        { x: 80, y: -30 },
    );
    assert.deepEqual(moved, { x: 114, y: 442 });
    const resize = {
        action: 'resize',
        origin: { x: 8, y: 260, width: 200, height: 200 },
        offset,
    };
    assert.deepEqual(playerPosition(origin, group, area, resize), {
        x: 34,
        y: 472,
    });
    assert.deepEqual(
        playerPosition(origin, { width: 262, height: 284 }, area, resize),
        { x: 34, y: 496 },
    );
    const right = playerPosition(
        origin,
        group,
        area,
        { action: 'disk', origin, offset },
        { x: 290, y: 0 },
    );
    assert.equal(right.x, 324);
    const atRight = playerPosition(
        origin,
        group,
        area,
        { action: 'player', origin, offset },
        { x: 290, y: 0 },
    );
    assert.equal(atRight.x, area.x + area.width - group.width + offset);
    assert.ok(right.x > atRight.x);
    const controls = audioControlsPosition(
        { ...moved, ...disk },
        { width: 268, height: 110 },
        area,
        offset,
    );
    assert.equal(controls.x, 88);
});

test('the friends panel reserves desktop width for both expanded and collapsed players', () => {
    const viewport = { x: 0, y: 0, width: 1280, height: 840 };
    const presence = { x: 994, y: 628, width: 244, height: 196 };
    for (const open of [false, true]) {
        const area = playerArea(
            viewport,
            65,
            0,
            disk,
            undefined,
            open,
            presence,
        );
        assert.equal(area.x + area.width, presence.x - 8);
        const point = place({ x: 1200, y: 780 }, disk, area);
        assert.ok(point.x + disk.width <= presence.x - 8);
    }
});

test('narrow screens reserve room above friends for the full compact controls', () => {
    const presence = { x: 100, y: 720, width: 274, height: 46 };
    const expanded = playerArea(
        phone,
        65,
        66,
        disk,
        undefined,
        false,
        presence,
        268,
    );
    const anchor = { x: 264, y: 650, ...disk };
    const position = place(anchor, disk, expanded);
    const controls = audioControlsPosition(
        { ...position, ...disk },
        { width: 268, height: 110 },
        expanded,
    );
    assert.equal(position.x, anchor.x);
    assert.ok(controls.y + 110 <= presence.y - 8);
    assert.ok(controls.x + 268 <= expanded.x + expanded.width);
    assert.equal(expanded.y + expanded.height, presence.y - 8);
    assert.equal(expanded.width, 374);
    const video = playerArea(phone, 65, 66, disk, undefined, true, presence);
    assert.equal(video.y + video.height, presence.y - 8);
    assert.ok(playerSize({ width: 200, height: 200 }, video, disk));
});

test('collapsed disks move across the full width above the friends panel', () => {
    const viewport = { x: 0, y: 0, width: 400, height: 872 };
    const presence = { x: 108, y: 745, width: 170, height: 44 };
    const area = playerArea(viewport, 65, 66, disk, undefined, false);
    const origin = { x: 20, y: 350, ...disk };
    const right = collapsedDiskPosition(origin, area, presence, {
        x: 600,
        y: 0,
    });
    assert.deepEqual(right, { x: 344, y: 350 });
    assert.deepEqual(
        collapsedDiskPosition({ ...right, ...disk }, area, presence, {
            x: -600,
            y: 80,
        }),
        { x: 8, y: 430 },
    );
    assert.deepEqual(
        collapsedDiskPosition({ ...right, ...disk }, area, presence, {
            x: 0,
            y: 600,
        }),
        { x: 344, y: 750 },
    );
    assert.deepEqual(
        collapsedDiskPosition({ x: 20, y: 700, ...disk }, area, presence, {
            x: 100,
            y: 0,
        }),
        { x: 52, y: 700 },
    );
});

test('mobile disks can reach the navigation edge on both sides of Online Friends', () => {
    const presence = { x: 108, y: 745, width: 170, height: 44 };
    const area = playerArea(
        { x: 0, y: 0, width: 400, height: 872 },
        65,
        66,
        disk,
        undefined,
        false,
    );
    for (const x of [8, 344]) {
        const low = collapsedDiskPosition(
            { x, y: 350, ...disk },
            area,
            presence,
            { x: 0, y: 600 },
        );
        assert.deepEqual(low, { x, y: 750 });
        assert.deepEqual(
            collapsedDiskPosition({ ...low, ...disk }, area, presence, {
                x: 180 - x,
                y: 0,
            }),
            { x: x === 8 ? 52 : 286, y: 750 },
        );
    }
    assert.deepEqual(
        collapsedDiskPosition({ x: 180, y: 350, ...disk }, area, presence, {
            x: 0,
            y: 600,
        }),
        { x: 180, y: 689 },
    );
});

test('both players reopen at the saved upper-right anchor through repeated cycles', () => {
    const viewport = { x: 0, y: 0, width: 1280, height: 840 };
    const presence = { x: 994, y: 628, width: 244, height: 196 };
    const collapsed = playerArea(viewport, 65, 0, disk, undefined, false);
    const saved = { x: 1170, y: 360 };
    for (const video of [false, true]) {
        let anchor = { ...disk, ...saved };
        for (let cycle = 0; cycle < 3; cycle++) {
            const expanded = playerArea(
                viewport,
                65,
                0,
                disk,
                undefined,
                video,
                presence,
                video ? 0 : 268,
                anchor,
            );
            const opened = playerPosition(
                anchor,
                video ? group : disk,
                expanded,
            );
            assert.deepEqual(opened, saved);
            assert.ok(opened.y + disk.height <= presence.y - 8);
            const closed = collapsedDiskPosition(
                { ...disk, ...opened },
                collapsed,
                presence,
            );
            assert.deepEqual(closed, saved);
            anchor = { ...disk, ...closed };
        }
    }
});

test('collapsed disk fitting ignores previous panel size and keeps the original anchor after rotation', () => {
    const anchor = { x: 320, y: 700, ...disk };
    const short = playerArea(
        { ...phone, width: 844, height: 390 },
        65,
        66,
        disk,
        undefined,
        false,
    );
    const portrait = playerArea(phone, 65, 66, disk, undefined, false);
    assert.deepEqual(collapsedDiskPosition(anchor, short), { x: 320, y: 268 });
    assert.deepEqual(collapsedDiskPosition(anchor, portrait), {
        x: 320,
        y: 700,
    });
    assert.deepEqual(
        collapsedDiskPosition(anchor, portrait, undefined, {
            x: -150,
            y: -140,
        }),
        { x: 170, y: 560 },
    );
});
