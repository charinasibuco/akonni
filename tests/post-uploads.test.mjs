import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { setImmediate as tick } from 'node:timers/promises';
import {
    videoMessage,
    maxSourceBytes,
} from '../resources/js/lib/photo-inspection.ts';

const loader = registerHooks({
    resolve(specifier, context, next) {
        if (
            context.parentURL?.endsWith('.ts') &&
            specifier.startsWith('./') &&
            !specifier.endsWith('.ts')
        )
            return next(specifier + '.ts', context);
        return next(specifier, context);
    },
});
const { selectPostPhotos } =
    await import('../resources/js/lib/post-selection.ts');
const { PostUploadManager } =
    await import('../resources/js/lib/post-uploads.ts');
const { photoTooLarge } =
    await import('../resources/js/lib/photo-optimizer.ts');
const { postRequest } = await import('../resources/js/lib/post-request.ts');
loader.deregister();

function jpeg(name, width = 1280, height = 800) {
    return new File(
        [
            new Uint8Array([
                255,
                216,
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
                255,
                217,
            ]),
        ],
        name,
        { type: 'image/jpeg' },
    );
}

void test('lightweight checks keep valid files in mixed selections and reject video, documents, animation and oversized sources', async () => {
    const prior = jpeg('first.jpg');
    const next = jpeg('second.jpg');
    const video = new File(['video'], 'movie.mp4', { type: 'video/mp4' });
    const spoof = new File(
        [
            Buffer.from(
                '000000186674797069736f6d0000000069736f6d6d703432',
                'hex',
            ),
        ],
        'clip.jpg',
    );
    const gif = new File(
        [Buffer.from('47494638396101000100800000000000ffffff3b', 'hex')],
        'moving.gif',
    );
    const webp = new File(
        [
            Buffer.from(
                '524946461600000057454250565038580a000000020000000f00000f0000',
                'hex',
            ),
        ],
        'animated.webp',
    );
    const png = new File(
        [
            Buffer.from(
                '89504e470d0a1a0a0000000d494844520000004000000020080600000000000000000000086163544c000000020000000000000000',
                'hex',
            ),
        ],
        'animated.png',
    );
    const heic = new File(
        [
            Buffer.from(
                '000000186674797068656963000000006d69663168656963',
                'hex',
            ),
        ],
        'photo.heic',
    );
    const sequence = new File(
        [
            Buffer.from(
                '000000186674797068657663000000006d73663168657663',
                'hex',
            ),
        ],
        'sequence.heic',
    );
    const tooBig = jpeg('large.jpg');
    Object.defineProperty(tooBig, 'size', { value: maxSourceBytes + 1 });
    const result = await selectPostPhotos(
        [prior],
        [
            video,
            spoof,
            gif,
            webp,
            png,
            sequence,
            tooBig,
            jpeg('wide.jpg', 8193, 10),
            jpeg('large.jpg', 6000, 5000),
            new File(['document'], 'note.pdf'),
            next,
            heic,
        ],
    );
    assert.deepEqual(result.images, [prior, next, heic]);
    const messages = result.issues.map((issue) => issue.message).join(' ');
    assert.ok(messages.includes(videoMessage));
    assert.deepEqual(
        result.issues.filter((issue) => issue.message === videoMessage),
        [{ message: videoMessage, count: 2 }],
    );
    for (const reason of [
        'GIFs',
        'Animated WebP',
        'Animated PNG',
        'Animated HEIC',
        '50 MB',
        '8192',
        '25 megapixels',
        'JPG, PNG',
    ])
        assert.ok(messages.includes(reason), reason);
    assert.equal(
        (await selectPostPhotos([], [spoof])).issues[0].message,
        videoMessage,
    );
    assert.equal(
        (await selectPostPhotos([], [video])).issues[0].message,
        videoMessage,
    );
});

void test('selection accepts the first ten distinct images and never decodes them', async () => {
    const files = Array.from({ length: 12 }, (_, index) =>
        jpeg(index + '.jpg'),
    );
    const result = await selectPostPhotos([], [files[0], ...files]);
    assert.deepEqual(result.images, files.slice(0, 10));
    assert.match(result.issues[0].message, /10 photos/);
    assert.equal(result.issues[0].count, 2);
});

void test('the retained source budget includes waiting drafts and prevents over-allocation', async () => {
    const source = jpeg('camera.jpg');
    Object.defineProperty(source, 'size', { value: maxSourceBytes });
    const second = jpeg('second.jpg');
    Object.defineProperty(second, 'size', { value: maxSourceBytes });
    const result = await selectPostPhotos(
        [source, second],
        [jpeg('extra.jpg')],
    );
    assert.deepEqual(result.images, [source, second]);
    assert.match(result.issues[0].message, /100 MB/);
    const manager = new PostUploadManager(
        7,
        async () => ({ id: 1 }),
        processor(async () => [source]),
    );
    assert.equal(
        manager.enqueue({ ...draft(), images: [source, second] }),
        null,
    );
    assert.match(manager.enqueue(draft()), /large photos/);
    manager.close();
});

void test('an offline draft stays editable without processing or a request', async (t) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    Object.defineProperty(globalThis, 'navigator', {
        value: { onLine: false },
        configurable: true,
    });
    t.after(() => Object.defineProperty(globalThis, 'navigator', original));
    const manager = new PostUploadManager(
        7,
        async () => assert.fail('Unexpected request'),
        processor(async () => assert.fail('Unexpected processing')),
    );
    manager.enqueue(draft());
    await tick();
    const job = manager.snapshot()[0];
    assert.equal(job.state, 'failed');
    assert.match(job.message, /offline/);
    assert.equal(manager.take(job.id).visibility, 'friends');
});

function draft(body = 'Caption') {
    return {
        body,
        visibility: 'friends',
        images: [jpeg('first.jpg')],
        mode: 'post',
        attachment: 1_000_000,
        postTotal: 6 * 1024 ** 2,
    };
}

function processor(prepare) {
    return { prepare, setAccount() {} };
}

const home = (id) => ({
    component: 'dashboard',
    props: { auth: { user: { id } } },
});

void test('photo three failure preserves all four photos and suggests recovery for the selected mode', async () => {
    for (const [mode, advice] of [
        ['post', /smaller copy/],
        ['detail', /Standard quality/],
        ['screenshot', /Standard for a PNG/],
    ]) {
        const original = {
            ...draft('Keep this caption'),
            images: ['a', 'b', 'c', 'd'].map((name) => jpeg(name + '.jpg')),
            large: [],
            visibility: 'private',
            mode,
        };
        const manager = new PostUploadManager(
            7,
            async () => assert.fail('Unexpected publication'),
            processor(async (_, { onProgress }) => {
                onProgress({ index: 3, total: 4, stage: 'encoding' });
                throw new Error(photoTooLarge);
            }),
        );
        manager.enqueue(original);
        await tick();
        const job = manager.snapshot()[0];
        assert.equal(job.state, 'failed');
        assert.equal(job.sent, false);
        assert.match(job.message, /Photo 3 of 4/);
        assert.match(job.message, advice);
        manager.requestRestore(job.id, home(7));
        assert.deepEqual(
            manager.restore(job.id, false, () => false),
            original,
        );
    }
});

void test('one restore transfers the ordered original files and settings without sending a post', async () => {
    let sends = 0;
    const manager = new PostUploadManager(
        7,
        async () => {
            sends++;
            return { id: 1 };
        },
        processor(async () => {
            throw new Error('Failure');
        }),
    );
    const images = [jpeg('second.jpg'), jpeg('first.jpg')];
    const original = {
        ...draft('Caption with a mention'),
        images,
        large: [images[0]],
        visibility: 'private',
        mode: 'screenshot',
    };
    manager.enqueue(original);
    await tick();
    const id = manager.snapshot()[0].id;
    manager.requestRestore(id, home(7));
    manager.requestRestore(id, home(7));
    manager.retry(id);
    const restored = manager.restore(id, false, () =>
        assert.fail('Unexpected confirmation'),
    );
    assert.deepEqual(restored, original);
    assert.equal(restored.images[0], images[0]);
    assert.equal(restored.images[1], images[1]);
    assert.equal(
        manager.restore(id, false, () => true),
        undefined,
    );
    assert.deepEqual(manager.snapshot(), []);
    assert.equal(sends, 0);
});

void test('a draft waits for the signed-in owner’s composer after navigation', async () => {
    const manager = new PostUploadManager(
        7,
        async () => assert.fail('Unexpected send'),
        processor(async () => {
            throw new Error('Failure');
        }),
    );
    manager.enqueue(draft('Keep this'));
    await tick();
    const id = manager.snapshot()[0].id;
    const profile = {
        component: 'profiles/show',
        props: { ...home(7).props, isOwner: true },
    };
    for (const page of [
        { ...home(7), component: 'social/messages' },
        { ...profile, props: { ...profile.props, isOwner: false } },
        { ...profile, props: { ...profile.props, previewing: true } },
        home(8),
        { ...profile, props: { ...home(8).props, isOwner: true } },
    ]) {
        assert.equal(manager.requestRestore(id, page), false);
        assert.equal(
            manager.restore(id, false, () => true),
            undefined,
        );
        assert.equal(manager.snapshot()[0].draft.body, 'Keep this');
    }
    assert.equal(manager.requestRestore(id, profile), true);
    assert.equal(manager.restore(id, false, () => true).body, 'Keep this');
    assert.deepEqual(manager.snapshot(), []);
});

void test('declining a replacement leaves the draft queued and accepting consumes it only once', async () => {
    const manager = new PostUploadManager(
        7,
        async () => assert.fail('Unexpected send'),
        processor(async () => {
            throw new Error('Failure');
        }),
    );
    manager.enqueue(draft('First'));
    manager.enqueue(draft('Second'));
    await tick();
    const [first, second] = manager.snapshot();
    manager.requestRestore(first.id, home(7));
    manager.requestRestore(second.id, home(7));
    assert.equal(
        manager.restore(second.id, false, () => true),
        undefined,
    );
    assert.equal(
        manager.restore(first.id, true, () => false),
        undefined,
    );
    assert.deepEqual(
        manager.snapshot().map((job) => job.draft.body),
        ['First', 'Second'],
    );
    manager.requestRestore(first.id, home(7));
    assert.equal(manager.restore(first.id, true, () => true).body, 'First');
    assert.equal(manager.snapshot()[0].id, second.id);
    manager.requestRestore(second.id, home(7));
    manager.close();
    assert.equal(
        manager.restore(second.id, false, () => true),
        undefined,
    );
    assert.deepEqual(manager.snapshot(), []);
});

void test('handoff copies the draft immediately, retains one active job across navigation and bounds the queue', async () => {
    const gate = Promise.withResolvers();
    const requests = [];
    const manager = new PostUploadManager(
        7,
        async (_, user, job, signal, progress) => {
            requests.push([user, job.draft.body]);
            progress(5, 10);
            progress(10, 10);
            return { id: requests.length };
        },
        processor(async (images, options) => {
            options.onProgress({ index: 1 });
            await gate.promise;
            return images;
        }),
    );
    const first = draft();
    const states = [];
    const unsubscribe = manager.subscribe(() =>
        states.push(manager.snapshot()[0]?.state),
    );
    assert.equal(manager.enqueue(first), null);
    first.images.length = 0;
    first.body = '';
    assert.equal(manager.snapshot()[0].draft.images.length, 1);
    assert.equal(manager.snapshot()[0].state, 'optimizing');
    assert.equal(manager.enqueue(draft('second')), null);
    assert.equal(manager.enqueue(draft('third')), null);
    assert.match(manager.enqueue(draft('fourth')), /queue is full/);
    assert.deepEqual(requests, []);
    assert.deepEqual(
        manager.snapshot().map((job) => job.state),
        ['optimizing', 'queued', 'queued'],
    );
    unsubscribe();
    const visited = manager.snapshot()[0].id;
    const secondView = manager.subscribe(() =>
        states.push(manager.snapshot()[0]?.state),
    );
    gate.resolve();
    await tick();
    assert.equal(manager.snapshot()[0].id, visited);
    assert.deepEqual(requests, [
        [7, 'Caption'],
        [7, 'second'],
        [7, 'third'],
    ]);
    assert.ok(states.includes('uploading') && states.includes('publishing'));
    assert.ok(
        manager
            .snapshot()
            .every(
                (job) =>
                    job.state === 'published' && !job.draft && !job.prepared,
            ),
    );
    secondView();
});

void test('retry checks the receipt once and reuses the exact prepared files and UUID', async () => {
    const calls = [];
    let preparations = 0;
    const prepared = [
        new File(['prepared'], 'master.webp', { type: 'image/webp' }),
    ];
    const manager = new PostUploadManager(
        1,
        async (action, user, job) => {
            calls.push([action, job.id, job.prepared]);
            if (calls.length === 1) throw Error('internal error');
            if (action === 'check') return { missing: true };
            return { id: 9 };
        },
        processor(async () => {
            preparations++;
            return prepared;
        }),
    );
    manager.enqueue(draft());
    await tick();
    const job = manager.snapshot()[0];
    assert.equal(job.state, 'failed');
    assert.doesNotMatch(job.message, /internal/);
    manager.requestRestore(job.id, home(1));
    assert.equal(
        manager.restore(job.id, false, () => true),
        undefined,
    );
    assert.equal(manager.take(job.id), undefined);
    manager.retry(job.id);
    await tick();
    assert.equal(preparations, 1);
    assert.deepEqual(
        calls.map((call) => call[0]),
        ['publish', 'check', 'publish'],
    );
    assert.ok(
        calls.every((call) => call[1] === job.id && call[2] === prepared),
    );
    assert.equal(manager.snapshot()[0].postId, 9);
});

void test('lost success response recovers the committed post without a second upload', async () => {
    const calls = [];
    const manager = new PostUploadManager(
        1,
        async (action) => {
            calls.push(action);
            if (action === 'publish') throw Error('timeout');
            return { id: 7 };
        },
        processor(async (images) => images),
    );
    manager.enqueue(draft());
    await tick();
    manager.retry(manager.snapshot()[0].id);
    await tick();
    assert.deepEqual(calls, ['publish', 'check']);
    assert.equal(manager.snapshot()[0].postId, 7);
});

void test('preparation failure and cancellation keep the editable draft, while account changes erase it', async () => {
    let calls = 0;
    const manager = new PostUploadManager(
        1,
        async () => {
            calls++;
            return { id: 7 };
        },
        processor(async (_, { signal }) => {
            await tick();
            signal.throwIfAborted();
            throw Error('technical exception');
        }),
    );
    manager.enqueue(draft());
    await tick();
    const failed = manager.snapshot()[0];
    assert.equal(failed.state, 'failed');
    assert.doesNotMatch(failed.message, /technical/);
    manager.retry(failed.id);
    manager.cancel(failed.id);
    await tick();
    assert.equal(manager.take(failed.id).body, 'Caption');
    assert.equal(calls, 0);
    manager.enqueue(draft());
    manager.close();
    await tick();
    assert.deepEqual(manager.snapshot(), []);
    assert.match(manager.enqueue(draft()), /Sign in/);
});

void test('cancellation after upload reconciles the server result before allowing edits', async () => {
    for (const answer of [{ cancelled: true }, { id: 3 }]) {
        const actions = [];
        const manager = new PostUploadManager(
            1,
            async (action, user, job, signal) => {
                actions.push(action);
                if (action === 'cancel') return answer;
                await new Promise((resolve) =>
                    signal.addEventListener('abort', resolve, { once: true }),
                );
                return { id: 2 };
            },
            processor(async (images) => images),
        );
        manager.enqueue(draft());
        await tick();
        const job = manager.snapshot()[0];
        manager.cancel(job.id);
        assert.equal(manager.take(job.id), undefined);
        await tick();
        assert.deepEqual(actions, ['publish', 'cancel']);
        assert.equal(
            manager.snapshot()[0].state,
            answer.id ? 'published' : 'cancelled',
        );
        assert.equal(
            manager.take(job.id)?.body,
            answer.id ? undefined : 'Caption',
        );
    }
});

void test('session expiry pauses the queue until an explicit retry and account mismatch clears all jobs', async () => {
    const calls = [];
    const manager = new PostUploadManager(
        1,
        async (action) => {
            calls.push(action);
            return action === 'publish' ? { auth: true } : { changed: true };
        },
        processor(async (images) => images),
    );
    manager.enqueue(draft());
    manager.enqueue(draft());
    await tick();
    assert.deepEqual(calls, ['publish']);
    assert.ok(
        manager.snapshot().every((job) => job.state === 'authentication'),
    );
    manager.retry(manager.snapshot()[0].id);
    await tick();
    assert.deepEqual(calls, ['publish', 'check']);
    assert.deepEqual(manager.snapshot(), []);
});

void test('XHR sends only prepared files, authenticates the submission and reports real bytes', async (t) => {
    let xhr;
    const original = globalThis.document;
    globalThis.document = { cookie: 'XSRF-TOKEN=fixture%3D' };
    globalThis.XMLHttpRequest = class {
        upload = {};
        headers = {};
        open(method, path) {
            this.method = method;
            this.path = path;
        }
        setRequestHeader(key, value) {
            this.headers[key] = value;
        }
        getResponseHeader() {
            return null;
        }
        send(data) {
            this.data = data;
            xhr = this;
        }
        abort() {
            this.onabort();
            this.onloadend();
        }
    };
    t.after(() => {
        globalThis.document = original;
        delete globalThis.XMLHttpRequest;
    });
    const send = postRequest((action, id) => '/' + action + '/' + id);
    const prepared = new File(['ready'], 'ready.webp', { type: 'image/webp' });
    const job = { id: 'abc', draft: draft(), prepared: [prepared] };
    const bytes = [];
    const controller = new AbortController();
    const pending = send(
        'publish',
        7,
        job,
        controller.signal,
        (loaded, total) => bytes.push([loaded, total]),
    );
    assert.equal(xhr.headers['X-XSRF-TOKEN'], 'fixture=');
    assert.equal(xhr.headers['X-Akonni-Post-User'], '7');
    assert.equal(xhr.headers['X-Akonni-Submission-Id'], 'abc');
    assert.equal(xhr.data.get('images[]'), prepared);
    assert.equal(xhr.data.get('body'), 'Caption');
    xhr.upload.onprogress({ lengthComputable: true, loaded: 40, total: 100 });
    xhr.upload.onload({ loaded: 100, total: 100 });
    xhr.status = 201;
    xhr.response = { id: 5 };
    xhr.onload();
    xhr.onloadend();
    assert.deepEqual(await pending, { id: 5 });
    assert.deepEqual(bytes, [
        [40, 100],
        [100, 100],
    ]);
    const check = send('check', 7, job, controller.signal, () => {});
    assert.equal(xhr.method, 'GET');
    assert.equal(xhr.data, null);
    controller.abort();
    await assert.rejects(check, /confirmed/);
});
