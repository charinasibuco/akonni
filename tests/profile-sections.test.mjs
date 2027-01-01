import assert from 'node:assert/strict';
import test from 'node:test';
import {
    profileSectionFromHash,
    selectProfileSection,
} from '../resources/js/lib/profile-sections.ts';

void test('profile shortcuts and direct links open the corresponding mobile content section', () => {
    for (const [hash, section] of [
        ['', 'updates'],
        ['#profile-top', 'updates'],
        ['#profile-updates', 'updates'],
        ['#profile-testimonials', 'notes'],
        ['#profile-slam-book', 'slam-book'],
        ['#slam-book-entry-42', 'slam-book'],
        ['#profile-friends', 'friends'],
        ['#profile-media', 'photos'],
        ['#profile-photos', 'photos'],
        ['#profile-music', 'music'],
        ['#profile-bulletins', 'bulletins'],
        ['#profile-visitors', 'visitors'],
        ['#profile-options', 'options'],
    ]) {
        assert.equal(profileSectionFromHash(hash), section);
    }
});

test('selecting a live section preserves encrypted state and sends only a hash change', (t) => {
    const state = { page: new ArrayBuffer(16) };
    const location = { href: 'https://example.test/members/owner?post=5' };
    const changes = [];
    const window = Object.assign(new EventTarget(), {
        location,
        history: {
            state,
            pushState(value, _, href) {
                assert.equal(value, state);
                location.href = href;
            },
        },
    });
    const previousWindow = globalThis.window;
    const previousEvent = globalThis.HashChangeEvent;
    t.after(() => {
        globalThis.window = previousWindow;
        globalThis.HashChangeEvent = previousEvent;
    });
    globalThis.window = window;
    globalThis.HashChangeEvent = class extends Event {
        constructor(name, options) {
            super(name);
            Object.assign(this, options);
        }
    };
    window.addEventListener('hashchange', (event) =>
        changes.push(event.newURL),
    );
    window.addEventListener('popstate', () =>
        assert.fail('Unexpected history replay'),
    );
    selectProfileSection('profile-testimonials');
    selectProfileSection('#profile-testimonials');
    selectProfileSection('profile-slam-book');
    assert.deepEqual(changes, [
        'https://example.test/members/owner?post=5#profile-testimonials',
        'https://example.test/members/owner?post=5#profile-slam-book',
    ]);
});
