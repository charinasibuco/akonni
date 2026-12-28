import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate as tick } from 'node:timers/promises';
import { syncPublishedPosts } from '../resources/js/lib/post-feed-sync.ts';

function fixture(t) {
    const listeners = new Map();
    const requests = [];
    let jobs = [];
    let closed = false;
    let notify;
    const owner = { auth: { user: { id: 7 } } };
    let page = { component: 'dashboard', props: { ...owner, activity: [] } };
    const emit = (event, visit) =>
        listeners.get(event)?.({ detail: { visit } });
    const inertia = {
        on(event, handler) {
            listeners.set(event, handler);
            return () => listeners.delete(event);
        },
        reload(options) {
            const visit = {
                id: 'reload-' + requests.length,
                headers: options.headers,
            };
            const request = {
                options,
                cancelled: false,
                finish() {
                    options.onFinish();
                    emit('finish', visit);
                },
            };
            requests.push(request);
            options.onCancelToken({
                cancel() {
                    request.cancelled = true;
                    options.onCancel();
                    request.finish();
                },
            });
            emit('start', visit);
        },
    };
    const manager = {
        subscribe(listener) {
            notify = listener;
            return () => {
                notify = undefined;
            };
        },
        snapshot: () => jobs,
        isClosed: () => closed,
        close() {
            closed = true;
            notify();
        },
    };
    const stop = syncPublishedPosts(inertia, manager, 7, () => page);
    t.after(stop);
    return {
        requests,
        manager,
        publish: (...ids) => {
            jobs = ids.map((postId) => ({ state: 'published', postId }));
            notify();
        },
        visit: (component, props = {}) => {
            page = { component, props: { ...owner, ...props } };
            emit('navigate');
        },
        start: () => {
            emit('start', { id: 'visit', headers: {} });
        },
        finish: () => {
            emit('finish', { id: 'visit', headers: {} });
        },
    };
}

void test('coalesces publications and keeps only one silent feed refresh in flight', async (t) => {
    const { requests, publish } = fixture(t);
    publish(1);
    publish(1, 2);
    await tick();
    assert.equal(requests.length, 1);
    const { options } = requests[0];
    assert.deepEqual(options.only, ['activity']);
    assert.equal(options.headers['X-Akonni-Post-User'], '7');
    assert.equal(options.preserveErrors, true);
    assert.equal(options.preserveUrl, true);
    assert.equal(options.showProgress, false);
    publish(2, 3);
    publish(3, 4);
    await tick();
    assert.equal(requests.length, 1);
    requests[0].finish();
    await tick();
    assert.equal(requests.length, 2);
    requests[1].finish();
    publish(4);
    await tick();
    assert.equal(requests.length, 2);
});

void test('only refreshes the owners updates and count, skipping messages, other profiles and previews', async (t) => {
    const { requests, publish, visit } = fixture(t);
    visit('social/messages');
    publish(9);
    await tick();
    visit('profiles/show', { profile: { id: 5, posts: [] } });
    await tick();
    visit('profiles/show', { previewing: true, profile: { id: 7, posts: [] } });
    await tick();
    assert.equal(requests.length, 0);
    visit('profiles/show', { profile: { id: 7, posts: [] } });
    await tick();
    assert.deepEqual(requests[0].options.only, [
        'profile.posts',
        'profile.postCount',
    ]);
    requests[0].finish();
    visit('social/messages');
    publish(10);
    visit('dashboard', { activity: [{ id: 10 }] });
    await tick();
    assert.equal(requests.length, 1);
});

void test('defers during a navigation and cancels an obsolete refresh without interrupting the visit', async (t) => {
    const { requests, publish, visit, start, finish } = fixture(t);
    start();
    publish(1);
    await tick();
    assert.equal(requests.length, 0);
    finish();
    await tick();
    assert.equal(requests.length, 1);
    start();
    assert.equal(requests[0].cancelled, true);
    visit('social/messages');
    finish();
    await tick();
    assert.equal(requests.length, 1);
    visit('dashboard', { activity: [{ id: 1 }] });
    await tick();
    assert.equal(requests.length, 1);
});

void test('ignores a different account and stops the refresh on logout', async (t) => {
    const { requests, publish, visit, manager } = fixture(t);
    visit('dashboard', { auth: { user: { id: 8 } } });
    publish(3);
    await tick();
    assert.equal(requests.length, 0);
    visit('dashboard');
    await tick();
    manager.close();
    assert.equal(requests[0].cancelled, true);
    await tick();
    assert.equal(requests.length, 1);
});
