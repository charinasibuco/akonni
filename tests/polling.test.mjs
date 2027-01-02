import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import test from 'node:test';
import {
    createActivity,
    fetchPoll,
    idleAfter,
    startPolling,
    startMessagePolling,
    watchAccountChanges,
} from '../resources/js/lib/polling.ts';

const settle = () => new Promise(setImmediate);

function browser(t, browserFeatures = {}, accountCheckUrl) {
    t.mock.timers.enable({
        apis: ['Date', 'setTimeout'],
        now: Date.UTC(2026, 11, 25),
    });
    globalThis.window = Object.assign(new EventTarget(), {
        ...browserFeatures,
        setTimeout: (callback, delay) => setTimeout(() => callback(), delay),
        clearTimeout: (id) => clearTimeout(id),
    });
    globalThis.document = Object.assign(new EventTarget(), { hidden: false });
    const activity = createActivity(1);
    const stop = activity.start(accountCheckUrl);
    t.after(() => {
        stop();
        delete globalThis.window;
        delete globalThis.document;
    });
    return {
        activity,
        stop,
        advance: async (ms) => {
            t.mock.timers.tick(ms);
            await settle();
        },
        event: (type) => {
            window.dispatchEvent(new Event(type));
        },
        hide: (hidden) => {
            document.hidden = hidden;
            document.dispatchEvent(new Event('visibilitychange'));
        },
    };
}

function accountTab(t) {
    const listeners = new Map();
    const stop = watchAccountChanges({
        on(name, callback) {
            listeners.set(name, callback);
            return () => listeners.delete(name);
        },
    });
    t.after(stop);
    return (userId, type = 'visit') => {
        const page = {
            props: { auth: { user: userId ? { id: userId } : null } },
        };
        listeners.get('navigate')({ detail: { type, page } });
        if (type === 'visit') listeners.get('success')({ detail: { page } });
    };
}

function accountChannels() {
    const channels = new Set();
    const messages = [];
    return {
        channels,
        messages,
        BroadcastChannel: class {
            constructor(name) {
                this.name = name;
                channels.add(this);
            }
            postMessage(data) {
                messages.push(data);
                for (const channel of channels) {
                    if (channel !== this && channel.name === this.name) {
                        channel.onmessage({ data });
                    }
                }
            }
            close() {
                channels.delete(this);
            }
        },
    };
}

function messageRouter() {
    const listeners = new Map();
    const requests = [];
    return {
        requests,
        listeners,
        on(name, callback) {
            listeners.set(name, callback);
            return () => listeners.delete(name);
        },
        action(name) {
            listeners.get(name)({
                detail: { visit: { method: 'post', id: 'upload' } },
            });
        },
        reload: (options) => {
            const request = { options, cancelled: false };
            requests.push(request);
            options.onCancelToken({
                cancel() {
                    request.cancelled = true;
                    options.onFinish();
                },
            });
        },
    };
}

void test('sign-out stops reads and same-account sign-in keeps the expired composer without restarting polling', async (t) => {
    const transport = accountChannels();
    const { activity, advance, event, stop } = browser(t, transport);
    const visit = accountTab(t);
    let signOuts = 0;
    const unsubscribe = activity.subscribeSignOut(() => signOuts++);
    const router = messageRouter();
    const poll = startMessagePolling(activity, router, true, () => false);
    visit(1, 'initial');
    visit(1);
    await advance(15_000);
    visit(null);
    assert.equal(router.requests[0].cancelled, true);
    assert.equal(activity.getSessionIssue(), 'expired');
    visit(1);
    event('click');
    await advance(idleAfter);
    assert.deepEqual(transport.messages, [1, null, 1]);
    assert.equal(signOuts, 1);
    unsubscribe();
    assert.equal(activity.getSessionIssue(), 'expired');
    assert.equal(router.requests.length, 1);
    poll.stop();
    stop();
    assert.equal(transport.channels.size, 0);
});

void test('a new account after a terminal 401 notifies the view even though polling is already inactive', async (t) => {
    const transport = accountChannels();
    const { activity, advance, hide, event } = browser(t, transport);
    const router = messageRouter();
    const poll = startMessagePolling(activity, router, true, () => false);
    const changes = [];
    const unsubscribe = activity.subscribeSession(() =>
        changes.push(activity.getSessionIssue()),
    );
    await advance(15_000);
    const { options } = router.requests[0];
    options.onHttpException({ status: 401, headers: {} });
    options.onFinish();
    await settle();
    hide(true);
    const visit = accountTab(t);
    visit(null, 'initial');
    visit(1);
    visit(2, 'history');
    assert.deepEqual(changes, ['expired']);
    visit(2);
    assert.deepEqual(changes, ['expired', 'changed']);
    visit(null);
    visit(1);
    hide(false);
    event('focus');
    event('click');
    await advance(idleAfter);
    assert.equal(activity.getSessionIssue(), 'changed');
    assert.equal(router.requests.length, 1);
    unsubscribe();
    poll.stop();
});

void test('a missed account event after 401 is caught once on return, without restarting polling', async (t) => {
    const { activity, advance, hide, event } = browser(
        t,
        {},
        '/notifications/counts',
    );
    const router = messageRouter();
    const poll = startMessagePolling(activity, router, true, () => false);
    await advance(15_000);
    const { options } = router.requests[0];
    options.onHttpException({ status: 401, headers: {} });
    options.onFinish();
    await settle();
    const fetch = t.mock.method(
        globalThis,
        'fetch',
        async () => new Response(null, { status: 403 }),
    );
    hide(true);
    event('blur');
    await advance(idleAfter);
    assert.equal(fetch.mock.callCount(), 0);
    hide(false);
    event('focus');
    event('click');
    assert.equal(activity.getSessionIssue(), 'checking');
    await settle();
    assert.equal(activity.getSessionIssue(), 'changed');
    assert.equal(fetch.mock.callCount(), 1);
    const [url, request] = fetch.mock.calls[0].arguments;
    assert.equal(url, '/notifications/counts');
    assert.equal(request.method, 'HEAD');
    assert.equal(request.headers['X-Akonni-Poll-User'], '1');
    await advance(idleAfter);
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(router.requests.length, 1);
    poll.stop();
});

void test('a same-account return retains the expired composer and a later account switch clears it', async (t) => {
    const { activity, advance, event, hide } = browser(
        t,
        {},
        '/notifications/counts',
    );
    activity.endSession('expired');
    const results = [204, 401, 403];
    const fetch = t.mock.method(
        globalThis,
        'fetch',
        async () => new Response(null, { status: results.shift() }),
    );
    event('blur');
    event('focus');
    await settle();
    assert.equal(activity.getSessionIssue(), 'expired');
    event('click');
    await advance(idleAfter);
    assert.equal(fetch.mock.callCount(), 1);
    hide(true);
    hide(false);
    await settle();
    assert.equal(activity.getSessionIssue(), 'expired');
    hide(true);
    hide(false);
    await settle();
    assert.equal(activity.getSessionIssue(), 'changed');
    assert.equal(fetch.mock.callCount(), 3);
    assert.equal(activity.check(), false);
});

void test('a recovery screen suspends social activity even during user interaction', (t) => {
    const { activity, event } = browser(t);
    let recovering = false;
    document.documentElement = {
        hasAttribute: (name) => name === 'data-recovery' && recovering,
    };
    assert.equal(activity.check(), true);
    recovering = true;
    event('akonni:recovery');
    event('click');
    assert.equal(activity.check(), false);
    recovering = false;
    event('akonni:recovery');
    assert.equal(activity.check(), true);
});

void test('a failed account check keeps the page concealed until another genuine return', async (t) => {
    const { activity, advance, hide } = browser(t, {}, '/notifications/counts');
    activity.endSession('expired');
    const fetch = t.mock.method(globalThis, 'fetch', async () => {
        if (fetch.mock.callCount() === 0) throw new Error('offline');
        return new Response(null, { status: 204 });
    });
    hide(true);
    hide(false);
    await settle();
    assert.equal(activity.getSessionIssue(), 'unverified');
    await advance(idleAfter);
    assert.equal(fetch.mock.callCount(), 1);
    hide(true);
    hide(false);
    await settle();
    assert.equal(activity.getSessionIssue(), 'expired');
    assert.equal(fetch.mock.callCount(), 2);
});

void test('storage fallback sends a transient account event and removes its listener on cleanup', (t) => {
    const values = new Map();
    const localStorage = {
        setItem(key, newValue) {
            values.set(key, newValue);
            window.dispatchEvent(
                Object.assign(new Event('storage'), { key, newValue }),
            );
        },
        removeItem(key) {
            values.delete(key);
            window.dispatchEvent(
                Object.assign(new Event('storage'), { key, newValue: null }),
            );
        },
    };
    const { activity, stop } = browser(t, { localStorage });
    const visit = accountTab(t);
    visit(1, 'initial');
    assert.equal(activity.getSessionIssue(), undefined);
    visit(null);
    assert.equal(activity.getSessionIssue(), 'expired');
    visit(2);
    assert.equal(activity.getSessionIssue(), 'changed');
    assert.equal(values.size, 0);
    stop();
    assert.equal(getEventListeners(window, 'storage').length, 0);
});

void test('Home and chat keep their active intervals and stop at 15 minutes', async (t) => {
    const { activity, advance, event } = browser(t);
    const calls = [0, 0, 0];
    const polls = [60_000, 30_000, 15_000].map((interval, i) =>
        startPolling({
            activity,
            interval,
            immediate: i === 0,
            async request() {
                calls[i]++;
            },
        }),
    );
    await settle();
    for (let i = 0; i < 60; i++) await advance(15_000);
    assert.deepEqual(calls, [15, 29, 59]);
    assert.equal(activity.check(), false);
    await advance(8 * 60 * 60_000);
    assert.deepEqual(calls, [15, 29, 59]);
    event('pointerdown');
    event('pointermove');
    event('keydown');
    activity.interact();
    await settle();
    assert.deepEqual(calls, [16, 30, 60]);
    await advance(15_000);
    assert.deepEqual(calls, [16, 30, 61]);
    polls.forEach((poll) => poll.stop());
});

void test('user gestures extend the deadline, but audio and automatic scroll do not', async (t) => {
    const { activity, advance, event } = browser(t);
    for (const type of [
        'wheel',
        'touchstart',
        'pointermove',
        'keydown',
        'pointerdown',
    ]) {
        await advance(idleAfter - 1);
        event(type);
        await advance(1);
        assert.equal(activity.check(), true);
    }
    await advance(idleAfter - 2);
    event('play');
    event('timeupdate');
    event('scroll');
    await advance(1);
    assert.equal(activity.check(), false);
    event('blur');
    event('focus');
    assert.equal(activity.check(), true);
});

void test('programmatic navigation and polling responses never renew the idle deadline', async (t) => {
    const { activity, advance, event } = browser(t);
    let calls = 0;
    const poll = startPolling({
        activity,
        interval: 60_000,
        async request() {
            calls++;
            window.location = { href: '/messages?page=' + calls };
            document.dispatchEvent(new Event('inertia:navigate'));
            document.dispatchEvent(new Event('inertia:success'));
        },
    });
    await settle();
    for (let i = 0; i < 15; i++) await advance(60_000);
    assert.equal(calls, 15);
    assert.equal(activity.check(), false);
    window.location = { href: '/messages?updated=1' };
    document.dispatchEvent(new Event('inertia:navigate'));
    event('popstate');
    event('animationend');
    await advance(60_000);
    assert.equal(calls, 15);
    event('click');
    document.dispatchEvent(new Event('inertia:navigate'));
    await settle();
    assert.equal(calls, 16);
    assert.equal(activity.check(), true);
    poll.stop();
});

void test('focus, reconnection, visibility and navigation coalesce in either order', async (t) => {
    const { activity, advance, hide, event } = browser(t);
    const router = messageRouter();
    const conversation = startMessagePolling(
        activity,
        router,
        true,
        () => false,
    );
    let counts = 0;
    const notifications = startPolling({
        activity,
        interval: 60_000,
        async request() {
            counts++;
        },
    });
    await settle();
    for (const reconnectFirst of [true, false]) {
        await advance(idleAfter);
        hide(true);
        event('blur');
        event('offline');
        const previous = counts;
        const requests = router.requests.length;
        if (reconnectFirst) event('online');
        hide(false);
        event('focus');
        event('click');
        if (!reconnectFirst) event('online');
        await settle();
        assert.equal(counts, previous + 1);
        assert.equal(router.requests.length, requests + 1);
        router.requests.at(-1).options.onFinish();
        await settle();
    }
    conversation.stop();
    notifications.stop();
});

void test('sleep, offline, visibility and history restoration never replay missed ticks', async (t) => {
    const { activity, advance, hide, event } = browser(t);
    let calls = 0;
    const poll = startPolling({
        activity,
        interval: 60_000,
        async request() {
            calls++;
        },
    });
    await settle();
    t.mock.timers.setTime(Date.now() + 8 * 60 * 60_000);
    await advance(60_000);
    assert.equal(calls, 1);
    event('offline');
    event('online');
    assert.equal(calls, 1);
    event('keydown');
    await settle();
    hide(true);
    event('pointerdown');
    await advance(60_000);
    assert.equal(calls, 2);
    hide(false);
    event('blur');
    event('focus');
    await settle();
    assert.equal(calls, 3);
    event('offline');
    await advance(60_000);
    event('online');
    await settle();
    assert.equal(calls, 4);
    event('pagehide');
    await advance(60_000);
    window.dispatchEvent(
        Object.assign(new Event('pageshow'), { persisted: true }),
    );
    await settle();
    assert.equal(calls, 5);
    poll.stop();
});

void test('a rapid hide and return cancels the old request and waits for it to settle', async (t) => {
    const { activity, hide, advance } = browser(t);
    const requests = [];
    const poll = startPolling({
        activity,
        interval: 60_000,
        request: (signal) =>
            new Promise((resolve) => requests.push({ signal, resolve })),
    });
    hide(true);
    hide(false);
    assert.equal(requests[0].signal.aborted, true);
    assert.equal(requests.length, 1);
    requests[0].resolve();
    await settle();
    assert.equal(requests.length, 2);
    await advance(60_000);
    assert.equal(requests.length, 2);
    poll.stop();
    assert.equal(requests[1].signal.aborted, true);
    requests[1].resolve();
    await advance(60_000);
    assert.equal(requests.length, 2);
});

void test('notification actions coalesce while a request is pending and account changes clean up', async (t) => {
    const { activity, stop, advance } = browser(t);
    const requests = [];
    const poll = startPolling({
        activity,
        interval: 60_000,
        request: (signal) =>
            new Promise((resolve) => requests.push({ signal, resolve })),
    });
    poll.refresh();
    poll.refresh();
    assert.equal(requests.length, 1);
    requests[0].resolve();
    await settle();
    assert.equal(requests.length, 2);
    poll.stop();
    stop();
    assert.equal(requests[1].signal.aborted, true);
    assert.equal(getEventListeners(window, 'keydown').length, 0);
    assert.equal(getEventListeners(document, 'visibilitychange').length, 0);
    const next = createActivity(2);
    const cleanup = next.start();
    let calls = 0;
    const nextPoll = startPolling({
        activity: next,
        interval: 60_000,
        async request() {
            calls++;
        },
    });
    requests[1].resolve();
    await settle();
    await advance(60_000);
    assert.equal(calls, 2);
    assert.equal(requests.length, 2);
    nextPoll.stop();
    cleanup();
});

for (const status of [401, 403, 'redirect']) {
    void test(
        'polling stops on ' +
            status +
            ' even after interaction and explicit refresh',
        async (t) => {
            const { activity, advance, hide, event } = browser(t);
            const fetch = t.mock.method(globalThis, 'fetch', async () =>
                status === 'redirect'
                    ? {
                          redirected: true,
                          url: 'https://akonni.test/login?next=home',
                      }
                    : new Response(null, { status }),
            );
            const poll = startPolling({
                activity,
                interval: 30_000,
                request: (signal) =>
                    fetchPoll('/friends/presence', signal, activity.userId),
            });
            await settle();
            hide(true);
            hide(false);
            event('keydown');
            poll.refresh();
            await advance(60_000);
            assert.equal(fetch.mock.callCount(), 1);
            poll.stop();
        },
    );
}

void test('Retry-After survives inactivity and visibility changes, then success resets backoff', async (t) => {
    const { activity, advance, event, hide } = browser(t);
    const responses = [
        new Response(null, { status: 429, headers: { 'Retry-After': '1200' } }),
        new Response(null, { status: 503 }),
        Response.json({}),
        new Response(null, { status: 503 }),
        Response.json({}),
    ];
    const fetch = t.mock.method(globalThis, 'fetch', async () =>
        responses.shift(),
    );
    const poll = startPolling({
        activity,
        interval: 60_000,
        request: (signal) => fetchPoll('/counts', signal, activity.userId),
    });
    await settle();
    await advance(idleAfter);
    event('keydown');
    hide(true);
    hide(false);
    poll.refresh();
    await advance(299_999);
    assert.equal(fetch.mock.callCount(), 1);
    await advance(1);
    await advance(119_999);
    assert.equal(fetch.mock.callCount(), 2);
    await advance(1);
    await advance(60_000);
    await advance(60_000);
    assert.equal(fetch.mock.callCount(), 5);
    poll.stop();
});

void test('network failure backoff is capped and a dated Retry-After is respected', async (t) => {
    const { activity, advance } = browser(t);
    const fetch = t.mock.method(globalThis, 'fetch', async () => {
        if (fetch.mock.callCount() === 0) {
            return new Response(null, {
                status: 429,
                headers: {
                    'Retry-After': new Date(Date.now() + 90_000).toUTCString(),
                },
            });
        }
        throw new Error('offline');
    });
    const poll = startPolling({
        activity,
        interval: 60_000,
        request: (signal) => fetchPoll('/counts', signal, activity.userId),
    });
    await settle();
    for (const delay of [
        90_000, 120_000, 240_000, 480_000, 960_000, 1_800_000, 1_800_000,
    ]) {
        const count = fetch.mock.callCount();
        for (let left = delay - 1; left > 0; left -= 300_000) {
            await advance(Math.min(left, 300_000));
            activity.interact();
        }
        assert.equal(fetch.mock.callCount(), count);
        await advance(1);
        assert.equal(fetch.mock.callCount(), count + 1);
    }
    poll.stop();
});

void test('guarded conversations resume after editing, reactions and photo preparation', async (t) => {
    const { activity, advance } = browser(t);
    const router = messageRouter();
    let guarded = false;
    const poll = startMessagePolling(activity, router, true, () => guarded);
    for (const guard of ['editing', 'reaction', 'photo']) {
        guarded = guard;
        await advance(15_000);
        assert.equal(router.requests.length, 0);
    }
    guarded = false;
    await advance(15_000);
    assert.equal(router.requests.length, 1);
    const { options } = router.requests[0];
    assert.deepEqual(options.only, ['threads', 'messages']);
    poll.reconcile(0, 1);
    await advance(15_000);
    assert.equal(router.requests.length, 1);
    options.onFinish();
    await settle();
    await advance(15_000);
    assert.equal(router.requests.length, 2);
    poll.stop();
    assert.equal(router.requests[1].cancelled, true);
    assert.equal(router.listeners.size, 0);
});

void test('a canceled Inertia before-event still schedules the next conversation check', async (t) => {
    const { activity, advance } = browser(t);
    const router = messageRouter();
    const reload = router.reload;
    router.reload = () => {};
    const poll = startMessagePolling(activity, router, true, () => false);
    await advance(15_000);
    router.reload = reload;
    await advance(15_000);
    assert.equal(router.requests.length, 1);
    poll.stop();
});

void test('message uploads take priority and idle suspension cancels only the background reload', async (t) => {
    const { activity, advance, event } = browser(t);
    const router = messageRouter();
    const poll = startMessagePolling(activity, router, true, () => false);
    await advance(15_000);
    router.action('start');
    await settle();
    assert.equal(router.requests[0].cancelled, true);
    poll.reconcile(0, 1);
    await advance(15_000);
    assert.equal(router.requests.length, 1);
    router.action('finish');
    await advance(15_000);
    assert.equal(router.requests.length, 2);
    await advance(idleAfter);
    assert.equal(router.requests[1].cancelled, true);
    poll.reconcile(0, 2);
    assert.equal(router.requests.length, 2);
    event('keydown');
    assert.equal(router.requests.length, 3);
    poll.stop();
});

void test('the inbox list reloads only when unread totals differ', async (t) => {
    const { activity, advance } = browser(t);
    const router = messageRouter();
    const poll = startMessagePolling(activity, router, false, () => false);
    await advance(60_000);
    poll.reconcile(1, 1);
    assert.equal(router.requests.length, 0);
    poll.reconcile(1, 2);
    assert.equal(router.requests.length, 1);
    assert.deepEqual(router.requests[0].options.only, [
        'threads',
        'messages',
        'contact',
        'friends',
    ]);
    router.requests[0].options.onFinish();
    await settle();
    await advance(60_000);
    assert.equal(router.requests.length, 1);
    poll.stop();
});

void test('conversation errors respect backoff and a login redirect stops polling', async (t) => {
    const { activity, advance, hide } = browser(t);
    const router = messageRouter();
    const poll = startMessagePolling(activity, router, true, () => false);
    await advance(15_000);
    const first = router.requests[0].options;
    assert.equal(
        first.onHttpException({
            status: 429,
            headers: { 'retry-after': '90' },
        }),
        false,
    );
    first.onFinish();
    await settle();
    hide(true);
    hide(false);
    await advance(89_999);
    assert.equal(router.requests.length, 1);
    await advance(1);
    const second = router.requests[1].options;
    second.onSuccess({ component: 'auth/login' });
    second.onFinish();
    await settle();
    hide(true);
    hide(false);
    await advance(60_000);
    assert.equal(router.requests.length, 2);
    poll.stop();
});

for (const status of [401, 403]) {
    void test(
        'conversation stops on HTTP ' + status + ' including reconciliation',
        async (t) => {
            const { activity, advance, hide } = browser(t);
            const router = messageRouter();
            const poll = startMessagePolling(
                activity,
                router,
                true,
                () => false,
            );
            await advance(15_000);
            const { options } = router.requests[0];
            options.onHttpException({ status, headers: {} });
            options.onFinish();
            await settle();
            hide(true);
            hide(false);
            poll.reconcile(0, 1);
            await advance(60_000);
            assert.equal(router.requests.length, 1);
            poll.stop();
        },
    );
}

void test('presence hides stale data on failure and idle, then recovers on return', async (t) => {
    const { activity, advance, event } = browser(t);
    let available = true;
    let calls = 0;
    const poll = startPolling({
        activity,
        interval: 30_000,
        immediate: false,
        onPause: () => {
            available = false;
        },
        onFailure: () => {
            available = false;
        },
        async request() {
            if (++calls === 1) throw new Error('offline');
            available = true;
        },
    });
    await advance(30_000);
    assert.equal(available, false);
    await advance(30_000);
    assert.equal(available, true);
    await advance(idleAfter);
    assert.equal(available, false);
    event('pointerdown');
    poll.refreshIfStale();
    await settle();
    assert.equal(available, true);
    assert.equal(calls, 3);
    poll.stop();
});

for (const conversation of [true, false]) {
    void test(
        'expired ' +
            (conversation ? 'conversation' : 'reconciliation') +
            ' keeps the composer mounted and stops all polls',
        async (t) => {
            const { activity, advance, event, hide } = browser(t);
            const router = messageRouter();
            const poll = startMessagePolling(
                activity,
                router,
                conversation,
                () => false,
            );
            let counts = 0;
            const notifications = startPolling({
                activity,
                interval: 60_000,
                async request() {
                    counts++;
                },
            });
            if (conversation) await advance(15_000);
            else poll.reconcile(0, 1);
            const { options } = router.requests[0];
            assert.equal(options.headers['X-Akonni-Poll-User'], '1');
            assert.equal(options.data, undefined);
            assert.equal(
                options.onHttpException({ status: 401, headers: {} }),
                false,
            );
            options.onFinish();
            await settle();
            assert.equal(activity.getSessionIssue(), 'expired');
            assert.equal(activity.check(), false);
            hide(true);
            hide(false);
            event('keydown');
            poll.reconcile(0, 1);
            notifications.refresh();
            await advance(60_000);
            assert.equal(router.requests.length, 1);
            assert.equal(counts, 1);
            poll.stop();
            notifications.stop();
        },
    );
}

void test('a different account ends the old polling session and cancels pending reads', async (t) => {
    const { activity, advance, event } = browser(t);
    const router = messageRouter();
    const poll = startMessagePolling(activity, router, true, () => false);
    await advance(15_000);
    const fetch = t.mock.method(
        globalThis,
        'fetch',
        async () =>
            new Response(null, {
                status: 403,
                headers: { 'X-Akonni-Account-Changed': '1' },
            }),
    );
    const notifications = startPolling({
        activity,
        interval: 60_000,
        request: (signal) => fetchPoll('/counts', signal, activity.userId),
    });
    await settle();
    assert.equal(
        fetch.mock.calls[0].arguments[1].headers['X-Akonni-Poll-User'],
        '1',
    );
    assert.equal(activity.getSessionIssue(), 'changed');
    assert.equal(router.requests[0].cancelled, true);
    event('click');
    await advance(60_000);
    assert.equal(fetch.mock.callCount(), 1);
    assert.equal(router.requests.length, 1);
    poll.stop();
    notifications.stop();
});

// Exercise the actual inbox hook with the existing fake clock and polling transport.
function mountInbox(t) {
    const cleanups = [];
    t.after(() => {
        for (const cleanup of cleanups) cleanup();
    });
    const { activity, advance } = browser(t);
    const source = readFileSync(
        new URL('../resources/js/hooks/use-inbox.ts', import.meta.url),
        'utf8',
    );
    const code = ts.transpile(source, {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ESNext,
    });
    const exports = {};
    const slots = [];
    let index = 0;
    const effect = (setup) => {
        if (slots[index++] === undefined) {
            const cleanup = setup();
            if (cleanup) cleanups.push(cleanup);
            slots[index - 1] = true;
        }
    };
    const modules = {
        react: {
            useRef: (current) => (slots[index++] ??= { current }),
            useState: () => {
                const position = index++;
                return [
                    slots[position],
                    (next) => {
                        slots[position] = next;
                    },
                ];
            },
            useCallback: (callback) => callback,
            useEffect: effect,
            useLayoutEffect: effect,
        },
        '@/hooks/use-message-sound': {
            useMessageSound: () => ({ muted: true }),
        },
        '@/lib/polling': { fetchPoll, startPolling },
        '@/routes/notifications': {
            counts: { url: () => '/notifications/counts' },
        },
    };
    runInNewContext(code, {
        exports,
        window,
        require: (name) => modules[name],
    });
    const render = () => {
        index = 0;
        return exports.useInbox(activity.userId, activity);
    };
    return { render, advance };
}

test('mark-all clears 14 immediately, ignores an older poll and accepts the next new notification', async (t) => {
    const response = (notifications, messages, profileVisits) =>
        Response.json({ notifications, messages, profileVisits, latest: 7 });
    let finishOldPoll;
    const oldPoll = new Promise((resolve) => {
        finishOldPoll = resolve;
    });
    const fetch = t.mock.method(globalThis, 'fetch', async () => {
        if (fetch.mock.callCount() === 0) return response(14, 5, 2);
        if (fetch.mock.callCount() === 1) return oldPoll;
        return response(1, 6, 3);
    });
    const { render, advance } = mountInbox(t);
    render();
    await settle();
    assert.equal(render().unreadNotifications, 14);
    await advance(60_000);
    assert.equal(fetch.mock.callCount(), 2);

    render().syncUnreadNotifications(0);
    assert.equal(render().unreadNotifications, 0);
    assert.equal(render().inbox.messages, 5);
    assert.equal(render().inbox.profileVisits, 2);
    assert.equal(fetch.mock.callCount(), 2);

    finishOldPoll(response(14, 6, 3));
    await settle();
    assert.equal(render().unreadNotifications, 0);
    assert.equal(render().inbox.messages, 6);
    assert.equal(render().inbox.profileVisits, 3);
    await advance(59_999);
    assert.equal(fetch.mock.callCount(), 2);
    await advance(1);
    assert.equal(render().unreadNotifications, 1);
    assert.equal(fetch.mock.callCount(), 3);
});

test('an individual read uses the returned count when a notification arrives during the write', async (t) => {
    const fetch = t.mock.method(globalThis, 'fetch', async () =>
        Response.json({
            notifications: 1,
            messages: 2,
            profileVisits: 3,
            latest: 7,
        }),
    );
    const { render } = mountInbox(t);
    render();
    await settle();
    assert.equal(render().unreadNotifications, 1);
    render().syncUnreadNotifications(1);
    assert.equal(render().unreadNotifications, 1);
    render().syncUnreadNotifications(0);
    assert.equal(render().unreadNotifications, 0);
    assert.equal(render().inbox.messages, 2);
    assert.equal(render().inbox.profileVisits, 3);
    assert.equal(fetch.mock.callCount(), 1);
});
