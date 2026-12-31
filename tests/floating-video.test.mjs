import assert from 'node:assert/strict';
import test from 'node:test';
import {
    anchoredPosition,
    audioControlsPosition,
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
