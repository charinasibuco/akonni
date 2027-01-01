import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { createContext } from 'react';
import * as jsx from 'react/jsx-runtime';
import ts from 'typescript';
import * as theme from '../resources/js/lib/profile-theme.ts';

const source = readFileSync(
    new URL('../resources/js/layouts/myvibe-layout.tsx', import.meta.url),
    'utf8',
);
const code = ts.transpile(source, {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ESNext,
});

// Inspect the real layout's React elements before the browser mounts their children.
function layoutKeys(page, refs = []) {
    let nextRef = 0;
    const ProfileSoundtrackContext = createContext(null);
    const ProfileSoundtrackDock = () => null;
    const PollingContext = createContext(null);
    const ProfileSidebar = () => null;
    const route = Object.assign(() => '/home', { url: () => '/other' });
    const modules = {
        'react/jsx-runtime': jsx,
        react: {
            useRef: (initial) => (refs[nextRef++] ??= { current: initial }),
            useEffect: () => {},
            useLayoutEffect: (effect) => effect(),
            useCallback: (callback) => callback,
            useState: (initial) => [initial, () => {}],
            useSyncExternalStore: (
                _subscribe,
                _getSnapshot,
                getServerSnapshot,
            ) => getServerSnapshot(),
        },
        '@/components/soundtrack-player': {
            ProfileSoundtrackContext,
            ProfileSoundtrackDock,
        },
        '@inertiajs/react': { usePage: () => page },
        '@/components/profile-sidebar': { default: ProfileSidebar },
        '@/hooks/use-inbox': { useInbox: () => ({}) },
        '@/hooks/use-initials': { useInitials: () => () => 'V' },
        '@/hooks/use-mobile': { useIsDesktop: () => true },
        '@/hooks/use-polling-activity': {
            PollingContext,
            usePollingActivity: () => ({}),
        },
        '@/hooks/use-profile-motion': {
            useProfileMotion: () => ({ paused: true }),
        },
        '@/hooks/use-profile-preview': { useProfilePreview: () => null },
        '@/lib/profile-theme': theme,
        '@/routes': { dashboard: route, login: route, logout: route },
    };
    const exports = {};
    runInNewContext(code, {
        exports,
        require: (name) => modules[name] ?? { index: route, edit: route },
    });

    const layout = exports.default({ children: 'Page content' });
    const main = layout.props.children[1].props.children.find(
        (child) => child?.type === 'main',
    );
    const arrangement = main.props.children.props.children[1];
    const [sidebar, content] = arrangement.props.children;
    assert.equal(sidebar.type, ProfileSidebar);
    assert.equal(content.type, PollingContext.Provider);
    assert.notEqual(
        sidebar.key,
        content.key,
        'The sidebar and polling provider must have distinct sibling keys',
    );
    const dock = content.props.children.props.children[1];
    if (dock) assert.equal(dock.type, ProfileSoundtrackDock);
    return {
        sidebar: sidebar.key,
        provider: content.key,
        uploads: layout.key,
        dock: dock?.key,
    };
}

void test('member navigation replaces the sidebar while retaining the signed-in polling context', () => {
    const auth = { user: { id: 1, name: 'Viewer', username: 'viewer' } };
    const profilePanel = { ...auth.user, section: 'home' };
    const home = layoutKeys({
        component: 'dashboard',
        url: '/home',
        props: { auth, profilePanel },
    });
    const member = layoutKeys({
        component: 'profiles/show',
        url: '/members/member',
        props: {
            auth,
            profile: { id: 2, testimonials: [], playlists: [] },
            isOwner: false,
        },
    });
    assert.equal(home.uploads, '1');
    assert.equal(home.uploads, member.uploads);
    assert.notEqual(member.sidebar, home.sidebar);
    assert.equal(member.provider, home.provider);
});

void test('the polling context resets on account change even when viewing the same member', () => {
    const page = {
        component: 'profiles/show',
        url: '/members/member',
        props: {
            profile: { id: 2, testimonials: [], playlists: [] },
            isOwner: false,
        },
    };
    const first = layoutKeys({
        ...page,
        props: { ...page.props, auth: { user: { id: 1 } } },
    });
    const second = layoutKeys({
        ...page,
        props: { ...page.props, auth: { user: { id: 3 } } },
    });
    assert.notEqual(first.uploads, second.uploads);
    assert.equal(first.sidebar, second.sidebar);
    assert.notEqual(first.provider, second.provider);
});

test('the same soundtrack survives authorized music settings but resets for a new viewer, owner or media version', () => {
    const auth = { user: { id: 1, username: 'owner' } };
    const soundtrack = {
        playlistId: 7,
        trackId: 12,
        tracks: [{ id: 12, url: '/media/audio/12?v=1', youtubeId: null }],
        autoplay: true,
    };
    const profile = { id: 1, testimonials: [], playlists: [], soundtrack };
    const page = {
        component: 'profiles/show',
        url: '/members/owner',
        props: { auth, profile, isOwner: true },
    };
    const settings = {
        component: 'social/music',
        url: '/music',
        props: {
            auth,
            soundtrack,
            profilePanel: { ...auth.user, section: 'profile-music' },
        },
    };
    const refs = [];
    assert.equal(layoutKeys(settings, refs).dock, undefined);
    const first = layoutKeys(page, refs).dock;
    assert.ok(first);
    assert.equal(layoutKeys(settings, refs).dock, first);
    assert.equal(layoutKeys(page, refs).dock, first);
    assert.notEqual(
        layoutKeys(
            { ...page, props: { ...page.props, auth: { user: { id: 3 } } } },
            refs,
        ).dock,
        first,
    );
    assert.notEqual(
        layoutKeys(
            {
                ...page,
                props: { ...page.props, profile: { ...profile, id: 2 } },
            },
            refs,
        ).dock,
        first,
    );
    assert.equal(layoutKeys(settings, refs).dock, undefined);
    const changed = {
        ...soundtrack,
        tracks: [{ ...soundtrack.tracks[0], url: '/media/audio/12?v=2' }],
    };
    assert.notEqual(
        layoutKeys(
            {
                ...page,
                props: {
                    ...page.props,
                    profile: { ...profile, soundtrack: changed },
                },
            },
            refs,
        ).dock,
        first,
    );
    assert.equal(
        layoutKeys(
            { ...page, props: { ...page.props, previewing: true } },
            refs,
        ).dock,
        undefined,
    );
});
