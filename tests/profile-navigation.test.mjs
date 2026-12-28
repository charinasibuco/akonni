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
function layoutKeys(page) {
    const PollingContext = createContext(null);
    const ProfileSidebar = () => null;
    const route = Object.assign(() => '/home', { url: () => '/other' });
    const modules = {
        'react/jsx-runtime': jsx,
        react: { useRef: () => ({}), useEffect: () => {} },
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
    return { sidebar: sidebar.key, provider: content.key, uploads: layout.key };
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
