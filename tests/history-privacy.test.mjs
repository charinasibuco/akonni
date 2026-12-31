import assert from 'node:assert/strict';
import test from 'node:test';
import {
    lockPrivateHistory,
    playbackAllowed,
    subscribePlaybackAccess,
    recoverPrivatePage,
    watchHistoryPrivacy,
} from '../resources/js/lib/history-privacy.ts';

function browser(t, navigation = 'navigate') {
    const listeners = new Map();
    const visits = [];
    const attributes = new Set();
    const audio = [];
    let status;
    let cleared = 0;
    const page = (id, component = 'social/messages', url = location.href) => ({
        component,
        url,
        props: {
            currentTeam: { slug: 'alpha' },
            auth: { user: id ? { id } : null },
        },
    });
    const location = {
        href: 'https://example.test/messages/2',
        replace(url) {
            this.href = url;
        },
    };
    const window = Object.assign(new EventTarget(), {
        location,
        setTimeout,
        clearTimeout,
    });
    const history = {
        state: { page: new ArrayBuffer(16) },
        replaceState(value) {
            this.state = value;
        },
    };
    const document = {
        documentElement: {
            hasAttribute: (name) => attributes.has(name),
            setAttribute: (name) => attributes.add(name),
            removeAttribute: (name) => attributes.delete(name),
        },
        body: { append: (node) => (status = node) },
        getElementById: (id) => (id === 'private-check' ? status : null),
        querySelectorAll: (selector) => (selector === 'audio' ? audio : []),
        createElement: () => ({
            children: [],
            append(...children) {
                this.children.push(...children);
            },
            setAttribute() {},
            remove: () => (status = undefined),
        }),
    };
    t.mock.method(performance, 'getEntriesByType', () => [
        { type: navigation },
    ]);
    Object.assign(globalThis, { document, window, history });
    const stop = watchHistoryPrivacy(
        {
            on(event, handler) {
                listeners.set(event, handler);
                return () => listeners.delete(event);
            },
            clearHistory: () => cleared++,
            cancelAll() {},
            flush() {},
            visit(url, options) {
                const visit = { url, options, cancelled: false };
                visits.push(visit);
                options.onCancelToken({
                    cancel: () => (visit.cancelled = true),
                });
            },
        },
        { dashboard: (slug) => '/' + slug + '/dashboard', login: '/login' },
    );
    t.after(() => {
        stop();
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.history;
    });
    listeners.get('navigate')({ detail: { page: page(1), type: 'initial' } });
    return {
        page,
        visits,
        audio,
        history,
        location,
        action: () => status?.children[0],
        actions: () => status?.children,
        error: (code, headers = {}) =>
            listeners.get('httpException')({
                detail: { response: { status: code, headers } },
            }),
        hidden: () => attributes.has('data-private-check'),
        cleared: () => cleared,
        dispatch(name, data = {}) {
            window.dispatchEvent(Object.assign(new Event(name), data));
        },
        back() {
            window.dispatchEvent(
                Object.assign(new Event('popstate'), { state: history.state }),
            );
            return visits.at(-1).options;
        },
    };
}

test('Back conceals the page before Inertia can replay props and verifies the destination', (t) => {
    const tab = browser(t);
    let replayed = false;
    window.addEventListener('popstate', () => (replayed = true));

    const visit = tab.back();

    assert.equal(replayed, false);
    assert.equal(tab.hidden(), true);
    assert.equal(visit.headers['X-Akonni-History-User'], '1');
    assert.equal(visit.replace, true);
    assert.equal(tab.visits[0].url, tab.location.href);
    visit.onSuccess(tab.page(1));
    visit.onFinish();
    assert.equal(tab.hidden(), false);
});

test('Back to login accepts a fresh canonical dashboard for the same member', (t) => {
    const tab = browser(t);
    tab.location.href = 'https://example.test/login';
    const visit = tab.back();
    assert.equal(tab.hidden(), true);
    assert.equal(visit.headers['X-Akonni-History-User'], '1');
    tab.location.href = 'https://example.test/alpha/dashboard';
    visit.onSuccess(tab.page(1, 'dashboard', '/alpha/dashboard'));
    assert.equal(tab.hidden(), false);
});

test('a redirect must match the login source, canonical dashboard, component and member', (t) => {
    const tab = browser(t);
    const dashboard = 'https://example.test/alpha/dashboard';
    for (const [source, target, page] of [
        [
            '/messages/2',
            dashboard,
            tab.page(1, 'dashboard', '/alpha/dashboard'),
        ],
        [
            '/login',
            dashboard + '?other',
            tab.page(1, 'dashboard', '/alpha/dashboard?other'),
        ],
        [
            '/login',
            dashboard,
            tab.page(1, 'social/messages', '/alpha/dashboard'),
        ],
        ['/login', dashboard, tab.page(1, 'dashboard', '/messages/2')],
        ['/login', dashboard, tab.page(2, 'dashboard', '/alpha/dashboard')],
        ['/login', dashboard, tab.page(null, 'dashboard', '/alpha/dashboard')],
    ]) {
        tab.location.href = new URL(source, dashboard).href;
        const visit = tab.back();
        tab.location.href = target;
        visit.onSuccess(page);
        assert.equal(tab.hidden(), true);
    }
});

test('same-account Back and Forward verify each destination before revealing it', (t) => {
    const tab = browser(t);
    for (const [url, component] of [
        ['/alpha/dashboard', 'dashboard'],
        ['/messages/2', 'social/messages'],
    ]) {
        tab.location.href = 'https://example.test' + url;
        const visit = tab.back();
        assert.equal(tab.hidden(), true);
        assert.equal(tab.visits.at(-1).url, tab.location.href);
        visit.onSuccess(tab.page(1, component, url));
        assert.equal(tab.hidden(), false);
    }
});

test('account changes and unavailable conversations offer a plain Home link', (t) => {
    const tab = browser(t);
    for (const [status, headers] of [
        [403, { 'x-akonni-account-changed': '1' }],
        [403, {}],
        [404, {}],
    ]) {
        tab.back().onHttpException({ status, headers });
        assert.equal(tab.hidden(), true);
        assert.equal(tab.action().textContent, 'Go to Home');
        assert.equal(tab.action().href, '/login');
        assert.equal(tab.action().onclick, undefined);
    }
    assert.equal(tab.visits.length, 3);
});

for (const status of [401, 403, 404, 419, 429, 500]) {
    test(`HTTP ${status} never reveals the previous page`, (t) => {
        const tab = browser(t);
        const visit = tab.back();

        assert.equal(visit.onHttpException({ status, headers: {} }), false);
        visit.onSuccess(tab.page(1));

        assert.equal(tab.hidden(), true);
        assert.equal(tab.cleared(), 1);
        if (status === 401 || status === 419)
            assert.equal(tab.action().href, '/login');
        if (status === 429 || status === 500) {
            assert.equal(tab.action().href, tab.location.href);
            assert.equal(tab.actions()[1].href, '/login');
        }
    });
}

test('only marked foreground errors replace the page, without retrying a submission', (t) => {
    const tab = browser(t);
    assert.equal(tab.error(429), undefined);
    assert.equal(tab.hidden(), false);
    assert.equal(tab.error(419, { 'x-akonni-recovery': '1' }), false);
    assert.equal(tab.hidden(), true);
    assert.equal(tab.action().href, '/login');
    assert.equal(tab.visits.length, 0);
});

test('a different viewer and a failed network request both fail closed', (t) => {
    const tab = browser(t);
    tab.back().onSuccess(tab.page(2));
    assert.equal(tab.hidden(), true);
    tab.back().onNetworkError();
    assert.deepEqual(
        tab.actions().map((action) => action.textContent),
        ['Try again', 'Go to Home'],
    );
    assert.equal(tab.hidden(), true);
    assert.equal(tab.cleared(), 2);
});

test('a timeout cancels verification and ignores a late success', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const tab = browser(t);
    const visit = tab.back();
    t.mock.timers.tick(10000);
    visit.onSuccess(tab.page(1));
    assert.equal(tab.visits[0].cancelled, true);
    assert.equal(tab.hidden(), true);
});

test('a newer traversal or a cross-tab lock invalidates outstanding success callbacks', (t) => {
    const tab = browser(t);
    const first = tab.back();
    const second = tab.back();
    first.onSuccess(tab.page(1));
    assert.equal(tab.hidden(), true);
    lockPrivateHistory();
    second.onSuccess(tab.page(1));
    assert.equal(tab.hidden(), true);
    assert.equal(tab.cleared(), 1);
});

test('only a verified same-account recovery can resume a retained draft', (t) => {
    const tab = browser(t);
    let restored = false;
    const resume = () => (restored = true);

    recoverPrivatePage(resume);
    const first = tab.visits[0].options;
    assert.equal(first.preserveState, true);
    first.onSuccess(tab.page(2));
    assert.equal(restored, false);
    assert.equal(tab.hidden(), true);

    recoverPrivatePage(resume);
    tab.visits[1].options.onSuccess(tab.page(1));
    assert.equal(restored, true);
    assert.equal(tab.hidden(), false);
});

test('a fresh document discards stale state and a cached document is hidden before restoration', (t) => {
    const tab = browser(t, 'back_forward');
    assert.equal(tab.history.state, null);
    tab.dispatch('pagehide', { persisted: true });
    assert.equal(tab.hidden(), true);
    tab.dispatch('pageshow', { persisted: true });
    assert.equal(tab.hidden(), true);
    tab.visits[0].options.onSuccess(tab.page(1));
    assert.equal(tab.hidden(), false);
});

test('verification stops audio and cancels pending media before the history request can complete', (t) => {
    const tab = browser(t);
    const actions = [];
    let source = 'private.mp3';
    tab.audio.push({
        hasAttribute: (name) =>
            name === 'data-soundtrack' || (name === 'src' && source !== null),
        pause() {
            assert.equal(playbackAllowed(), false);
            actions.push('pause');
        },
        removeAttribute(name) {
            assert.equal(name, 'src');
            source = null;
        },
        load() {
            assert.equal(source, null);
            actions.push('cancel');
        },
    });
    window.addEventListener('akonni:media-playback', (event) => {
        assert.equal(event.detail, null);
        actions.push('stop-video');
    });
    const unsubscribe = subscribePlaybackAccess(() => {
        actions.push(playbackAllowed() ? 'allowed' : 'blocked');
    });
    t.after(unsubscribe);

    const visit = tab.back();
    assert.deepEqual(actions, ['pause', 'cancel', 'stop-video', 'blocked']);
    assert.equal(source, null);
    assert.equal(playbackAllowed(), false);
    visit.onSuccess(tab.page(1));
    assert.equal(playbackAllowed(), true);
    assert.equal(actions.at(-1), 'allowed');
});

test('denial, an account switch and a late success cannot reopen playback', (t) => {
    const tab = browser(t);
    const changes = [];
    t.after(subscribePlaybackAccess(() => changes.push(playbackAllowed())));
    const expired = tab.back();
    expired.onHttpException({ status: 404, headers: {} });
    expired.onSuccess(tab.page(1));
    assert.equal(playbackAllowed(), false);
    const replaced = tab.back();
    lockPrivateHistory();
    replaced.onSuccess(tab.page(1));
    assert.equal(playbackAllowed(), false);
    assert.ok(changes.length > 0);
    assert.ok(changes.every((value) => !value));
});

test('pagehide suspends playback without discarding unrelated message attachments', (t) => {
    const tab = browser(t);
    let paused = false;
    tab.audio.push({
        hasAttribute: () => false,
        pause() {
            paused = true;
        },
    });
    tab.dispatch('pagehide', { persisted: true });
    assert.equal(paused, true);
    assert.equal(playbackAllowed(), false);
    tab.dispatch('pageshow', { persisted: true });
    tab.visits[0].options.onNetworkError();
    assert.equal(playbackAllowed(), false);
});
