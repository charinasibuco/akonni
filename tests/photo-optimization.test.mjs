import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { getEventListeners } from 'node:events';
import { inspectPhoto } from '../resources/js/lib/photo-inspection.ts';
import {
    photoPolicy,
    scaledDimensions,
} from '../resources/js/lib/photo-policy.ts';

// Node's native TypeScript loader needs extensions for the bundler's relative imports.
const loader = registerHooks({
    resolve(specifier, context, next) {
        if (
            context.parentURL?.endsWith('.ts') &&
            specifier.startsWith('./') &&
            !specifier.endsWith('.ts')
        ) {
            return next(specifier + '.ts', context);
        }
        return next(specifier, context);
    },
});
const { PhotoProcessor } =
    await import('../resources/js/lib/optimize-photos.ts');
const { preparePhoto, preparePostPhotos } =
    await import('../resources/js/lib/prepare-photo.ts');
loader.deregister();

function jpeg(width = 1200, height = 800, metadata = false, size = 0) {
    const header = [
        255,
        216,
        ...(metadata ? [255, 225, 0, 8, 69, 120, 105, 102, 0, 0] : []),
        255,
        192,
        0,
        11,
        8,
        height >> 8,
        height & 255,
        width >> 8,
        width & 255,
        1,
        1,
        17,
        0,
        255,
        218,
        0,
        8,
        1,
        1,
        0,
        0,
        63,
        0,
    ];
    return new File(
        [
            new Uint8Array(header),
            new Uint8Array(size),
            new Uint8Array([255, 217]),
        ],
        'test.jpg',
        { type: 'image/jpeg' },
    );
}

function png(animated = false) {
    const header = Buffer.from(
        '89504e470d0a1a0a0000000d494844520000004000000020080600000000000000',
        'hex',
    );
    const animation = Buffer.from(
        '000000086163544c000000020000000000000000',
        'hex',
    );
    const end = Buffer.from(
        '000000014944415400000000000000000049454e44ae426082',
        'hex',
    );
    return new File(
        [header, ...(animated ? [animation] : []), end],
        'sample.png',
        { type: 'image/png' },
    );
}

function gif() {
    return new File(
        [
            Buffer.from(
                '47494638396101000100800000000000ffffff2c00000000010001000002024401003b',
                'hex',
            ),
        ],
        'small.gif',
        { type: 'image/gif' },
    );
}

function fakeBrowser(t, sizes = []) {
    const draws = [];
    const encodes = [];
    const canvases = [];
    const closed = [];
    const define = (key, value) => {
        const previous = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, {
            value,
            configurable: true,
            writable: true,
        });
        t.after(() =>
            previous
                ? Object.defineProperty(globalThis, key, previous)
                : delete globalThis[key],
        );
    };
    define('Worker', undefined);
    define('HTMLCanvasElement', class {});
    define('createImageBitmap', async (file, options) => {
        const info = await inspectPhoto(file);
        const rotate =
            info.format === 'jpeg' &&
            info.metadata &&
            options?.imageOrientation === 'from-image';
        return {
            width: rotate ? info.height : info.width,
            height: rotate ? info.width : info.height,
            close: () => closed.push(file),
        };
    });
    define('document', {
        createElement: () => {
            const canvas = {
                width: 0,
                height: 0,
                getContext: () => ({
                    drawImage: (_, x, y, w, h) => draws.push([w, h]),
                }),
                toBlob: (done, type, quality) => {
                    encodes.push([type, quality]);
                    done(
                        new Blob([new Uint8Array(sizes.shift() ?? 1234)], {
                            type,
                        }),
                    );
                },
            };
            canvases.push(canvas);
            return canvas;
        },
    });
    return { draws, encodes, canvases, closed, define };
}

void test('selects separate photographic, crop source, thumbnail and animation policies', () => {
    assert.deepEqual(photoPolicy('post'), {
        maxEdge: 1920,
        quality: 85,
        preferredBytes: 400000,
        maxBytes: 1000000,
        gifMaxBytes: 0,
        preservePng: false,
    });
    assert.equal(photoPolicy('detail').maxEdge, 2048);
    assert.equal(photoPolicy('detail').quality, 90);
    assert.equal(photoPolicy('detail').preferredBytes, 600000);
    assert.equal(photoPolicy('message').maxEdge, 1600);
    assert.equal(photoPolicy('wallpaperMobile').maxEdge, 1280);
    assert.equal(photoPolicy('themeThumbnail').maxEdge, 480);
    assert.equal(photoPolicy('avatar').maxEdge, 1024);
    assert.equal(photoPolicy('avatarSource').maxEdge, 2048);
    assert.equal(photoPolicy('album').gifMaxBytes, 5 * 1024 * 1024);
    assert.equal(photoPolicy('screenshot').preservePng, true);
    assert.equal(photoPolicy('screenshot').maxEdge, 2560);
    assert.equal(photoPolicy('cover', 75000).preferredBytes, 75000);
    assert.deepEqual(scaledDimensions(320, 480, 1920), {
        width: 320,
        height: 480,
    });
    assert.deepEqual(scaledDimensions(4000, 3000, 1920), {
        width: 1920,
        height: 1440,
    });
});

void test('checks source limits and detects animation from content before decoding', async () => {
    await assert.rejects(inspectPhoto(jpeg(8193, 10)), /8192/);
    await assert.rejects(inspectPhoto(jpeg(6000, 5000)), /25 megapixels/);
    await assert.rejects(inspectPhoto(jpeg(0, 20)), /damaged/);
    await assert.rejects(
        inspectPhoto(new File(['not a picture'], 'fake.jpg')),
        /Choose a JPEG/,
    );
    await assert.rejects(
        inspectPhoto(new File([jpeg().slice(0, -2)], 'bad.jpg')),
        /damaged/,
    );
    await assert.rejects(inspectPhoto(png(true)), /Animated PNG/);
    const animated = Buffer.from(
        '524946461600000057454250565038580a000000020000000f00000f0000',
        'hex',
    );
    await assert.rejects(
        inspectPhoto(new File([animated], 'fake.png')),
        /Animated WebP/,
    );
    const hiddenAnimation = Buffer.concat([
        animated,
        Buffer.from('414e494d06000000000000000000', 'hex'),
    ]);
    hiddenAnimation.writeUInt32LE(hiddenAnimation.length - 8, 4);
    hiddenAnimation[20] = 0;
    await assert.rejects(
        inspectPhoto(new File([hiddenAnimation], 'fake.webp')),
        /Animated WebP/,
    );
    await assert.rejects(
        inspectPhoto(new File([png().slice(0, -12)], 'broken.png')),
        /damaged/,
    );
    assert.equal((await inspectPhoto(png())).transparent, true);
    assert.equal((await inspectPhoto(jpeg(1200, 900, true))).metadata, true);
});

void test('detects PNG metadata past the first megabyte without decoding the image payload', async () => {
    const header = await png().slice(0, 33).arrayBuffer();
    const imageBytes = new Uint8Array(1024 * 1024);
    const chunk = Buffer.from('0010000049444154', 'hex');
    const trailing = Buffer.from(
        '00000000000000046558496600000000000000000000000049454e44ae426082',
        'hex',
    );
    const file = new File(
        [header, chunk, imageBytes, trailing],
        'location.png',
        { type: 'image/png' },
    );
    assert.equal((await inspectPhoto(file)).metadata, true);
});

void test('uses the existing HEIC decoder with a bounded request and cleans up on cancellation', async (t) => {
    const browser = fakeBrowser(t);
    const file = new File(
        [Buffer.from('000000146674797068656963000000006d696631', 'hex')],
        'sample.heic',
        { type: 'image/heic' },
    );
    const processor = new PhotoProcessor(7);
    const started = Promise.withResolvers();
    let terminated = 0;
    browser.define(
        'Worker',
        class {
            postMessage(data) {
                started.resolve(data);
            }
            terminate() {
                terminated++;
            }
        },
    );
    const operation = processor.prepare([file], { feature: 'post' });
    assert.deepEqual(await started.promise, {
        file,
        maxPixels: 25000000,
        maxEdge: 1920,
    });
    processor.cancel();
    await assert.rejects(operation, { name: 'AbortError' });
    assert.equal(terminated, 1);
    assert.equal(browser.encodes.length, 0);
});

void test('retains compliant files and GIF animation, preserving order without processing duplicates', async (t) => {
    const browser = fakeBrowser(t);
    const photo = jpeg(),
        animation = gif(),
        transparent = png();
    const progress = [];
    const result = await new PhotoProcessor(7).prepare(
        [photo, animation, transparent, photo],
        {
            feature: 'album',
            onProgress: (item) => progress.push(item),
        },
    );
    assert.deepEqual(result, [photo, animation, transparent, photo]);
    assert.deepEqual(browser.closed, [photo, animation, transparent]);
    assert.equal(browser.encodes.length, 0);
    assert.deepEqual(
        progress
            .filter((p) => p.stage === 'ready')
            .map((p) => [p.index, p.total]),
        [
            [1, 4],
            [2, 4],
            [3, 4],
            [4, 4],
        ],
    );
    await assert.rejects(
        new PhotoProcessor(7).prepare([animation], { feature: 'post' }),
        /animation/,
    );
    await assert.rejects(
        new PhotoProcessor(7).prepare([photo, photo], {
            feature: 'post',
            totalLimit: photo.size,
        }),
        /combined/,
    );
});

void test('post detail and screenshot modes retain the combined limit and apply PNG treatment only to PNG files', async (t) => {
    const browser = fakeBrowser(t, [500000, 320000]);
    const processor = new PhotoProcessor(7);
    const photo = jpeg(4000, 3000);
    const screenshot = png();
    const [detail] = await processor.prepare([photo], {
        feature: 'post',
        postMode: 'detail',
    });
    assert.equal(detail.size, 500000);
    const [standard, screen] = await processor.prepare([photo, screenshot], {
        feature: 'post',
        postMode: 'screenshot',
    });
    assert.equal(standard.type, 'image/webp');
    assert.equal(screen, screenshot);
    assert.deepEqual(browser.draws, [
        [2048, 1536],
        [1920, 1440],
    ]);
    assert.deepEqual(browser.encodes, [
        ['image/webp', 0.9],
        ['image/webp', 0.85],
    ]);
    const large = jpeg(1024, 768, false, 950000);
    for (const postMode of ['post', 'detail', 'screenshot']) {
        await assert.rejects(
            processor.prepare(Array(7).fill(large), {
                feature: 'post',
                postMode,
            }),
            /combined upload limit of 6/,
        );
    }
});

void test('normalizes orientation before resizing and strips metadata by encoding once', async (t) => {
    const browser = fakeBrowser(t, [300000]);
    const source = jpeg(4032, 3024, true);
    const [image] = await new PhotoProcessor(7).prepare([source], {
        feature: 'post',
    });
    assert.equal(image.type, 'image/webp');
    assert.deepEqual(browser.draws, [[1440, 1920]]);
    assert.deepEqual(browser.encodes, [['image/webp', 0.85]]);
    assert.deepEqual(browser.closed, [source]);
    assert.equal(browser.canvases[0].width, 0);
});

void test('tries a bounded quality and size fallback and never returns an oversized source', async (t) => {
    const browser = fakeBrowser(
        t,
        [1100000, 1050000, 700000, 390000, 1100000, 1050000, 1100000, 1010000],
    );
    const processor = new PhotoProcessor(7);
    const [image] = await processor.prepare([jpeg(4000, 3000)], {
        feature: 'post',
    });
    assert.equal(image.size, 390000);
    assert.deepEqual(browser.draws, [
        [1920, 1440],
        [1536, 1152],
    ]);
    await assert.rejects(
        processor.prepare([jpeg(4000, 3000)], { feature: 'post' }),
        /acceptable quality/,
    );
    assert.equal(browser.encodes.length, 8);
    assert.equal(browser.closed.length, 2);
    assert.ok(
        browser.canvases.every((canvas) => !canvas.width && !canvas.height),
    );
});

void test('terminates the worker and ignores late replies when the account changes', async (t) => {
    const browser = fakeBrowser(t);
    const processor = new PhotoProcessor(7);
    let reply,
        terminated = 0;
    const started = Promise.withResolvers();
    browser.define(
        'Worker',
        class {
            postMessage() {
                reply = this.onmessage;
                started.resolve();
            }
            terminate() {
                terminated++;
            }
        },
    );
    const events = [];
    const pending = processor.prepare([jpeg()], {
        feature: 'post',
        onProgress: (e) => events.push(e.stage),
    });
    await started.promise;
    processor.setAccount(8);
    await assert.rejects(pending, { name: 'AbortError' });
    reply({ data: { stage: 'ready' } });
    reply({ data: { file: jpeg() } });
    assert.deepEqual(events, ['inspecting']);
    assert.equal(terminated, 1);
    processor.setAccount(null);
    await assert.rejects(
        processor.prepare([jpeg()], { feature: 'post' }),
        /Sign in/,
    );
});

void test('processes the worker batch sequentially and cancels without a second encode', async (t) => {
    const browser = fakeBrowser(t);
    const controller = new AbortController();
    const processor = new PhotoProcessor(7);
    const instances = [];
    const order = [];
    browser.define(
        'Worker',
        class {
            constructor() {
                instances.push(this);
            }
            postMessage({ file }) {
                order.push(file);
                this.onmessage({ data: { stage: 'decoding' } });
                this.onmessage({ data: { original: true } });
            }
            terminate() {
                order.push('terminated');
            }
        },
    );
    const a = jpeg(),
        b = jpeg();
    const output = await processor.prepare([a, b, a], {
        feature: 'post',
        signal: controller.signal,
    });
    assert.deepEqual(output, [a, b, a]);
    assert.deepEqual(order, [a, 'terminated', b, 'terminated']);
    const pending = processor.prepare([a], {
        feature: 'post',
        signal: controller.signal,
        onProgress: (item) => {
            if (item.stage === 'decoding') controller.abort();
        },
    });
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(instances.length, 3);
    assert.equal(order.at(-1), 'terminated');
    assert.equal(getEventListeners(controller.signal, 'abort').length, 0);
    assert.equal(browser.encodes.length, 0);
});

void test('cancelling an encode releases the canvas and bitmap and suppresses ready progress', async (t) => {
    const browser = fakeBrowser(t);
    const processor = new PhotoProcessor(7);
    const events = [];
    const pending = processor.prepare([jpeg(3000, 2000)], {
        feature: 'post',
        onProgress: (item) => {
            events.push(item.stage);
            if (item.stage === 'encoding') processor.cancel();
        },
    });
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(browser.closed.length, 1);
    assert.equal(browser.canvases[0].width, 0);
    assert.equal(browser.encodes.length, 0);
    assert.equal(events.includes('ready'), false);
});

void test('keeps screenshot output lossless and avoids enlarging a small PNG', async (t) => {
    const browser = fakeBrowser(t);
    const image = png();
    const [result] = await new PhotoProcessor(1).prepare([image], {
        feature: 'screenshot',
    });
    assert.equal(result, image);
    assert.equal(browser.encodes.length, 0);
    const tagged = new File(
        [
            await image.slice(0, 33).arrayBuffer(),
            Buffer.from('000000007445587400000000', 'hex'),
            await image.slice(33).arrayBuffer(),
        ],
        'tagged.png',
        { type: 'image/png' },
    );
    const [clean] = await new PhotoProcessor(1).prepare([tagged], {
        feature: 'screenshot',
    });
    assert.equal(clean.type, 'image/png');
    assert.deepEqual(browser.encodes, [['image/png', 0.9]]);
    assert.deepEqual(browser.draws, [[64, 32]]);
});

void test('falls back when workers are unsupported and releases abort listeners and object URLs', async (t) => {
    const browser = fakeBrowser(t);
    const signal = new AbortController().signal;
    const revoked = [];
    browser.define(
        'Worker',
        class {
            postMessage() {
                this.onmessage({ data: { unsupported: true } });
            }
            terminate() {}
        },
    );
    browser.define('createImageBitmap', undefined);
    browser.define(
        'Image',
        class {
            naturalWidth = 1200;
            naturalHeight = 800;
            async decode() {}
            removeAttribute() {}
        },
    );
    t.mock.method(URL, 'revokeObjectURL', (url) => revoked.push(url));
    const source = jpeg();
    assert.deepEqual(
        await new PhotoProcessor(7).prepare([source], {
            feature: 'post',
            signal,
        }),
        [source],
    );
    assert.equal(revoked.length, 1);
    assert.equal(getEventListeners(signal, 'abort').length, 0);
});

void test('existing preparation still accepts a small JPEG and allowed GIF without re-encoding', async (t) => {
    const browser = fakeBrowser(t);
    browser.define(
        'Image',
        class {
            naturalWidth = 1200;
            naturalHeight = 800;
            set src(_) {
                this.onload();
            }
            removeAttribute() {}
        },
    );
    const source = jpeg(),
        animation = gif();
    assert.equal(await preparePhoto(animation, 5000, true), animation);
    assert.deepEqual(
        await preparePostPhotos([source], {
            attachment: 5000,
            postTotal: 5000,
        }),
        [source],
    );
    assert.equal(browser.encodes.length, 0);
});
