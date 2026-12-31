import type { router } from '@inertiajs/react';

type Action = { href: string; label: string };

export function recoveryCard(
    status: number | undefined,
    actions: Action[],
    message?: [string, string],
) {
    const template = document.getElementById(
        'recovery-card',
    ) as HTMLTemplateElement | null;
    const card = template?.content.firstElementChild?.cloneNode(true) as
        | HTMLElement
        | undefined;
    // Older open documents can lack the template. Conceal their content too.
    const screen = card ?? document.createElement('main');
    screen.className = 'recovery-screen';
    const messages = JSON.parse(card?.dataset.messages ?? '{}') as Record<
        number,
        [string, string]
    >;
    const [heading, description] = message ??
        messages[status ?? 0] ?? ['This page is unavailable.', ''];
    const code = status ? `HTTP ${status}` : '';
    const links = card?.querySelector('.recovery-actions') ?? screen;
    if (card) {
        card.querySelector('.recovery-code')!.textContent = code;
        card.querySelector('h1')!.textContent = heading;
        card.querySelector('p')!.textContent = description;
        links.replaceChildren();
    } else {
        screen.textContent = `AkonNi ${code} ${heading} ${description}`;
    }
    for (const action of actions) {
        const link = document.createElement('a');
        link.href = action.href;
        link.textContent = action.label;
        links.append(link);
    }
    return screen;
}

type HistoryRouter = Pick<
    typeof router,
    'on' | 'visit' | 'flush' | 'clearHistory' | 'cancelAll'
>;

const lockEvent = 'akonni:lock-private-page';
const recoveryEvent = 'akonni:recover-private-page';
const playbackEvent = 'akonni:playback-access';

export function playbackAllowed() {
    return !document.documentElement.hasAttribute('data-private-check');
}

export function subscribePlaybackAccess(update: () => void) {
    const target = window;
    target.addEventListener(playbackEvent, update);
    return () => target.removeEventListener(playbackEvent, update);
}

export function discardSoundtrack(audio: HTMLAudioElement) {
    audio.pause();
    if (!audio.hasAttribute('src')) return;
    // Abort pending play promises and discard buffered private media.
    audio.removeAttribute('src');
    audio.load();
}

function stopPrivatePlayback() {
    for (const audio of document.querySelectorAll('audio')) {
        if (audio.hasAttribute('data-soundtrack')) discardSoundtrack(audio);
        else audio.pause();
    }
    window.dispatchEvent(
        new CustomEvent('akonni:media-playback', { detail: null }),
    );
}

export function lockPrivateHistory() {
    window.dispatchEvent(new Event(lockEvent));
}

export function recoverPrivatePage(onVerified: () => void) {
    window.dispatchEvent(
        new CustomEvent(recoveryEvent, { detail: onVerified }),
    );
}

// Keep the neutral state outside the React tree, including its portals.
function concealPage(card: HTMLElement, failed = false) {
    const root = document.documentElement;
    root.setAttribute('data-private-check', '');
    stopPrivatePlayback();
    window.dispatchEvent(new Event(playbackEvent));
    document.title = 'AkonNi';
    document.getElementById('private-check')?.remove();
    card.id = 'private-check';
    document.body.append(card);
    if (failed) {
        root.setAttribute('data-recovery', '');
        window.dispatchEvent(new Event('akonni:recovery'));
    }
}

function checking() {
    concealPage(
        recoveryCard(
            undefined,
            [],
            ['Checking access…', 'Please wait a moment.'],
        ),
    );
}

function revealPage() {
    document.getElementById('private-check')?.remove();
    document.documentElement.removeAttribute('data-private-check');
    window.dispatchEvent(new Event(playbackEvent));
    if (document.documentElement.hasAttribute('data-recovery')) {
        document.documentElement.removeAttribute('data-recovery');
        window.dispatchEvent(new Event('akonni:recovery'));
    }
}

export function watchHistoryPrivacy(
    inertia: HistoryRouter,
    routes: { dashboard: (slug: string) => string; login: string },
) {
    // A new document already has fresh server props. Do not let Inertia's
    // initial Back/Forward handler replace them with a previous account's page.
    const navigation = performance.getEntriesByType('navigation')[0] as
        | PerformanceNavigationTiming
        | undefined;
    if (navigation?.type === 'back_forward') {
        history.replaceState(null, '');
    }

    let viewer: number | undefined;
    let pending: AbortController | undefined;
    const events = new AbortController();
    const options = { capture: true, signal: events.signal };
    const update = (page: {
        props: { auth?: { user?: { id: number } | null } };
    }) => {
        viewer = page.props.auth?.user?.id;
    };
    const navigate = inertia.on('navigate', ({ detail }) => {
        if (detail.type !== 'history' && !detail.cached) update(detail.page);
    });
    const success = inertia.on('success', ({ detail }) => update(detail.page));
    const home = { href: routes.login, label: 'Go to Home' };
    const signIn = { href: routes.login, label: 'Sign in again' };
    const exception = inertia.on(
        'httpException',
        ({ detail: { response } }) => {
            if (response.headers['x-akonni-recovery'] !== '1') return;
            const action = [401, 419].includes(response.status) ? signIn : home;
            concealPage(recoveryCard(response.status, [action]), true);
            inertia.cancelAll({ prefetch: true });
            return false;
        },
    );
    window.addEventListener(
        lockEvent,
        () => {
            pending?.abort();
            inertia.clearHistory();
            inertia.cancelAll({ prefetch: true });
            document.title = 'AkonNi';
            if (!pending) stopPrivatePlayback();
            if (pending) {
                concealPage(
                    recoveryCard(
                        undefined,
                        [home],
                        [
                            'Access could not be verified.',
                            'Open Home to continue.',
                        ],
                    ),
                    true,
                );
            }
        },
        options,
    );

    function verify(onVerified?: () => void) {
        pending?.abort();
        const request = new AbortController();
        pending = request;
        const { signal } = request;
        const expected = viewer;
        const url = window.location.href;
        const scroll = history.state?.documentScrollPosition;
        checking();
        inertia.cancelAll({ prefetch: true });
        inertia.flush(url);

        const fail = (status?: number, changed = false) => {
            if (signal.aborted) return;
            pending = undefined;
            request.abort();
            inertia.clearHistory();
            const retry = { href: url, label: 'Try again' };
            const card = changed
                ? recoveryCard(
                      status,
                      [home],
                      [
                          'Your account has changed.',
                          'Open Home to continue with your current account.',
                      ],
                  )
                : status === 401 || status === 419
                  ? recoveryCard(status, [signIn])
                  : status === 403 || status === 404
                    ? recoveryCard(status, [home])
                    : recoveryCard(
                          status,
                          [retry, home],
                          [
                              'Access could not be verified.',
                              'Try opening this page again or return Home.',
                          ],
                      );
            concealPage(card, true);
        };
        const timer = window.setTimeout(() => fail(), 10000);
        signal.addEventListener('abort', () => window.clearTimeout(timer), {
            once: true,
        });

        inertia.visit(url, {
            replace: true,
            preserveState: !!onVerified,
            preserveScroll: true,
            showProgress: false,
            headers: { 'X-Akonni-History-User': String(expected ?? 0) },
            onCancelToken(token) {
                signal.addEventListener('abort', () => token.cancel(), {
                    once: true,
                });
            },
            onSuccess(page) {
                if (signal.aborted) return;
                const guestRedirect =
                    !expected && page.component === 'auth/login';
                const team = page.props.currentTeam as { slug: string } | null;
                const loginRedirect =
                    !!team?.slug &&
                    expected !== undefined &&
                    url === new URL(routes.login, url).href &&
                    page.component === 'dashboard' &&
                    window.location.href ===
                        new URL(routes.dashboard(team.slug), url).href &&
                    new URL(page.url, url).href === window.location.href;
                if (page.props.auth?.user?.id !== expected) {
                    fail(undefined, true);
                    return;
                }
                if (
                    !guestRedirect &&
                    !loginRedirect &&
                    window.location.href !== url
                ) {
                    fail();
                    return;
                }
                window.clearTimeout(timer);
                pending = undefined;
                onVerified?.();
                revealPage();
                if (scroll) window.scrollTo(scroll.left, scroll.top);
            },
            onHttpException(response) {
                if (signal.aborted) return false;
                if (response.headers['x-akonni-account-changed'] === '1') {
                    fail(response.status, true);
                } else fail(response.status);
                return false;
            },
            onNetworkError() {
                fail();
                return false;
            },
            onFinish() {
                if (pending === request && !signal.aborted) fail();
            },
        });
    }

    window.addEventListener(
        recoveryEvent,
        (event) => {
            if (viewer && !pending)
                verify((event as CustomEvent<() => void>).detail);
        },
        options,
    );
    window.addEventListener(
        'popstate',
        (event) => {
            const page = event.state?.page;
            if (
                !viewer &&
                !page?.props?.auth?.user &&
                !(page instanceof ArrayBuffer)
            )
                return;
            // The browser has already traversed the entry. Prevent Inertia from
            // mounting its old props, then replace that entry with an authorized GET.
            event.stopImmediatePropagation();
            verify();
        },
        options,
    );
    window.addEventListener(
        'pagehide',
        () => {
            pending?.abort();
            if (viewer) checking();
        },
        options,
    );
    window.addEventListener(
        'pageshow',
        (event) => {
            if (event.persisted && viewer) {
                event.stopImmediatePropagation();
                verify();
            }
        },
        options,
    );

    return () => {
        pending?.abort();
        events.abort();
        navigate();
        success();
        exception();
    };
}
