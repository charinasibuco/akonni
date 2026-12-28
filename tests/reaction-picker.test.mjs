import assert from 'node:assert/strict';
import test from 'node:test';
import { reactionPickerPosition } from '../resources/js/lib/reactions.ts';

const viewport = { left: 0, top: 0, width: 390, height: 664 };
const picker = { width: 320, height: 65 };

test('the picker opens above a low React button and below a high one', () => {
    const anchor = { left: 54, right: 192, top: 580, bottom: 620 };
    assert.deepEqual(reactionPickerPosition(anchor, picker, viewport), {
        left: 54,
        top: 507,
        visible: true,
    });
    const nearTop = { ...anchor, top: 24, bottom: 64 };
    assert.equal(reactionPickerPosition(nearTop, picker, viewport).top, 72);
});

test('a narrow scrolled visual viewport keeps every option inside its edges', () => {
    const visibleArea = { left: 40, top: 180, width: 320, height: 380 };
    const anchor = { left: 210, right: 340, top: 205, bottom: 245 };
    const narrow = { width: 304, height: 65 };
    assert.deepEqual(reactionPickerPosition(anchor, narrow, visibleArea), {
        left: 48,
        top: 253,
        visible: true,
    });
});

test('a short viewport clamps the picker and a scrolled-away button hides it', () => {
    const short = { ...viewport, height: 130 };
    const anchor = { left: 54, right: 192, top: 40, bottom: 80 };
    assert.equal(reactionPickerPosition(anchor, picker, short).top, 57);
    const outside = { ...anchor, top: -40, bottom: 0 };
    assert.equal(reactionPickerPosition(outside, picker, short).visible, false);
});
