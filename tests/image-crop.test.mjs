import assert from 'node:assert/strict';
import test from 'node:test';
import { moveImageCrop } from '../resources/js/lib/image-crop.ts';

const frame = { width: 100, height: 100 };
const center = { x: 50, y: 50, zoom: 1 };

void test('dragging a wide image follows the finger without exposing an empty edge', () => {
    const image = { width: 200, height: 100 };
    const moved = moveImageCrop(
        center,
        image,
        frame,
        { x: 50, y: 50 },
        { x: 75, y: 50 },
        1,
    );
    assert.deepEqual(moved, { x: 25, y: 50, zoom: 1 });
    const edge = moveImageCrop(
        center,
        image,
        frame,
        { x: 50, y: 50 },
        { x: 200, y: 50 },
        1,
    );
    assert.equal(edge.x, 0);
});

void test('pinching into an off-center point keeps that image point under the fingers', () => {
    const image = { width: 100, height: 100 };
    const focal = { x: 25, y: 75 };
    const zoomed = moveImageCrop(center, image, frame, focal, focal, 2);
    assert.deepEqual(zoomed, { x: 25, y: 75, zoom: 2 });
    const zoomedOut = moveImageCrop(zoomed, image, frame, focal, focal, 0.5);
    assert.equal(zoomedOut.zoom, 1);
    assert.equal(moveImageCrop(center, image, frame, focal, focal, 5).zoom, 3);
});

void test('pinch midpoint movement pans and zooms together', () => {
    const image = { width: 100, height: 100 };
    const moved = moveImageCrop(
        center,
        image,
        frame,
        { x: 50, y: 50 },
        { x: 60, y: 40 },
        2,
    );
    assert.deepEqual(moved, { x: 40, y: 60, zoom: 2 });
});

void test('a contained wide cover can move within its letterboxed area', () => {
    const image = { width: 200, height: 100 };
    const moved = moveImageCrop(
        center,
        image,
        frame,
        { x: 50, y: 50 },
        { x: 50, y: 60 },
        1,
        'contain',
    );
    assert.deepEqual(moved, { x: 50, y: 70, zoom: 1 });
});
