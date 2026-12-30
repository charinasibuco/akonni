import type { router } from '@inertiajs/react';

export const idleAfter = 15 * 60_000;

type ActivityListener = (active: boolean) => void;
type SessionIssue = 'expired' | 'changed' | 'checking' | 'unverified';

const accountChannel = 'akonni:account';

function openAccountChannel() {
    try {
        return new window.BroadcastChannel(accountChannel);
    } catch {
        return null;
    }
}

function announceAccount(userId: number | null) {
    const channel = openAccountChannel();
    if (channel) {
        channel.postMessage(userId);
        channel.close();
        return;
    }
    // Older browsers can deliver a storage event without retaining the value.
    try {
        window.localStorage.setItem(accountChannel, String(userId));
        window.localStorage.removeItem(accountChannel);
    } catch {
        // Storage can be disabled by browser privacy settings.
    }
}

export function watchAccountChanges(inertia: Pick<typeof router, 'on'>) {
    let current: number | null = null;
    function update(userId: number | null) {
        if (current === userId) return;
        current = userId;
        announceAccount(userId);
    }
    const navigate = inertia.on('navigate', ({ detail }) => {
        if (detail.type !== 'history' && !detail.cached) {
            update(detail.page.props.auth?.user?.id ?? null);
        }
    });
    // Inertia skips the navigate event for replacement visits.
    const success = inertia.on('success', ({ detail }) => {
        update(detail.page.props.auth?.user?.id ?? null);
    });
    return () => {
        navigate();
        success();
    };
}

export function createActivity(userId: number) {
    const listeners = new Set<ActivityListener>();
    const sessionListeners = new Set<() => void>();
    const signOutListeners = new Set<() => void>();
    let sessionIssue: SessionIssue | undefined;
    let active = false;
    let lastInteraction = Date.now();
    let idleTimer: number | undefined;
    let blurred = false;
    let offline =
        typeof navigator !== 'undefined' && navigator.onLine === false;
    let suspended = false;

    function setActive(next: boolean) {
        if (active === next) return;
        active = next;
        for (const listener of listeners) listener(active);
    }

    function check() {
        const remaining = lastInteraction + idleAfter - Date.now();
        const available =
            !document.hidden &&
            !offline &&
            !suspended &&
            !sessionIssue &&
            !document.documentElement?.hasAttribute('data-recovery');
        if (!available || remaining <= 0) {
            window.clearTimeout(idleTimer);
            idleTimer = undefined;
            setActive(false);
        } else {
            if (idleTimer === undefined) {
                idleTimer = window.setTimeout(() => {
                    idleTimer = undefined;
                    check();
                }, remaining);
            }
            setActive(true);
        }
        return active;
    }

    function interact() {
        if (document.hidden || suspended) return;
        const now = Date.now();
        if (active && now - lastInteraction < 1000) return;
        lastInteraction = now;
        check();
    }

    function endSession(issue: SessionIssue) {
        if (sessionIssue === 'changed' || sessionIssue === issue) return;
        sessionIssue = issue;
        check();
        for (const listener of sessionListeners) listener();
    }

    function receiveAccount(account: unknown) {
        if (account === null) {
            for (const listener of signOutListeners) listener();
            if (!sessionIssue) endSession('expired');
        } else if (
            typeof account === 'number' &&
            Number.isSafeInteger(account) &&
            account > 0 &&
            account !== userId
        ) {
            endSession('changed');
        }
    }

    function start(accountCheckUrl?: string) {
        offline = navigator.onLine === false;
        suspended = false;
        const events = new AbortController();
        const options = { signal: events.signal, passive: true, capture: true };
        let returning = document.hidden;
        let verification: AbortController | undefined;

        async function verifyOnReturn() {
            if (!returning || document.hidden || suspended || offline) return;
            returning = false;
            if (
                !accountCheckUrl ||
                (sessionIssue !== 'expired' && sessionIssue !== 'unverified')
            )
                return;
            verification = new AbortController();
            const { signal } = verification;
            endSession('checking');
            try {
                const response = await fetch(accountCheckUrl, {
                    method: 'HEAD',
                    headers: {
                        Accept: 'application/json',
                        'X-Akonni-Poll-User': String(userId),
                    },
                    cache: 'no-store',
                    signal,
                });
                if (signal.aborted) return;
                if (response.status === 403) endSession('changed');
                else if (response.status === 204 || response.status === 401)
                    endSession('expired');
                else endSession('unverified');
            } catch {
                if (!signal.aborted) endSession('unverified');
            }
        }

        function leave() {
            returning = true;
            if (
                accountCheckUrl &&
                (sessionIssue === 'expired' || sessionIssue === 'checking')
            ) {
                verification?.abort();
                endSession('unverified');
            }
        }

        function resume() {
            void verifyOnReturn();
            interact();
        }
        const channel = openAccountChannel();
        window.addEventListener('akonni:recovery', check, options);
        if (channel) {
            channel.onmessage = ({ data }) => receiveAccount(data);
        } else {
            window.addEventListener(
                'storage',
                (event) => {
                    if (event.key !== accountChannel || event.newValue === null)
                        return;
                    receiveAccount(
                        event.newValue === 'null'
                            ? null
                            : Number(event.newValue),
                    );
                },
                options,
            );
        }
        // Wheel, touch, keys and pointer gestures cover scrolling without
        // counting programmatic scrolls from message updates as activity.
        for (const type of [
            'click',
            'pointerdown',
            'pointermove',
            'keydown',
            'touchstart',
            'wheel',
        ]) {
            window.addEventListener(type, interact, options);
        }
        window.addEventListener(
            'blur',
            (event) => {
                if (event.target !== window) return;
                blurred = true;
                leave();
            },
            options,
        );
        window.addEventListener(
            'focus',
            (event) => {
                if (event.target !== window || !blurred) return;
                blurred = false;
                resume();
            },
            options,
        );
        document.addEventListener(
            'visibilitychange',
            () => {
                if (document.hidden) {
                    leave();
                    check();
                } else resume();
            },
            options,
        );
        window.addEventListener(
            'pagehide',
            () => {
                suspended = true;
                leave();
                check();
            },
            options,
        );
        window.addEventListener(
            'pageshow',
            (event) => {
                if (!event.persisted) return;
                suspended = false;
                offline = navigator.onLine === false;
                resume();
            },
            options,
        );
        window.addEventListener(
            'offline',
            () => {
                offline = true;
                check();
            },
            options,
        );
        window.addEventListener(
            'online',
            () => {
                offline = false;
                void verifyOnReturn();
                check();
            },
            options,
        );
        interact();
        return () => {
            verification?.abort();
            channel?.close();
            events.abort();
            suspended = true;
            check();
        };
    }

    return {
        userId,
        getSessionIssue: () => sessionIssue,
        endSession,
        resumeVerifiedSession: () => {
            if (sessionIssue !== 'expired') return;
            sessionIssue = undefined;
            for (const listener of sessionListeners) listener();
            interact();
        },
        subscribeSignOut: (listener: () => void) => {
            signOutListeners.add(listener);
            return () => {
                signOutListeners.delete(listener);
            };
        },
        subscribeSession: (listener: () => void) => {
            sessionListeners.add(listener);
            return () => {
                sessionListeners.delete(listener);
            };
        },
        start,
        interact,
        check,
        subscribe: (listener: ActivityListener) => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

type MessageRouter = Pick<typeof router, 'reload' | 'on'>;

function reloadMessages(
    router: MessageRouter,
    signal: AbortSignal,
    reconcile: boolean,
    userId: number,
) {
    return new Promise<void>((resolve, reject) => {
        let cancel: (() => void) | undefined;
        const abort = () => cancel?.();
        let failure: PollFailure | undefined;
        router.reload({
            headers: { 'X-Akonni-Poll-User': String(userId) },
            only: reconcile
                ? ['threads', 'messages', 'contact', 'friends']
                : ['threads', 'messages'],
            preserveErrors: true,
            onCancelToken(token) {
                cancel = () => token.cancel();
                signal.addEventListener('abort', abort, { once: true });
            },
            onHttpException(response) {
                failure = new PollFailure(
                    response.status,
                    response.headers['retry-after'],
                    response.headers['x-akonni-account-changed'] === '1',
                );
                return false;
            },
            onNetworkError() {
                failure = new PollFailure(0);
                return false;
            },
            onSuccess(page) {
                if (page.component === 'auth/login')
                    failure = new PollFailure(401);
            },
            onFinish() {
                signal.removeEventListener('abort', abort);
                if (failure) reject(failure);
                else resolve();
            },
        });
        // A canceled before-event never receives a token or a finish callback.
        if (!cancel) resolve();
    });
}

export function startMessagePolling(
    activity: Activity,
    router: MessageRouter,
    conversation: boolean,
    guarded: () => boolean,
) {
    const actions = new Set<string>();
    let needsReconciliation = false;
    const poll = startPolling({
        activity,
        interval: conversation ? 15_000 : 60_000,
        immediate: false,
        periodic: conversation,
        blocked: () => guarded() || actions.size > 0,
        request(signal) {
            const reconcile = needsReconciliation;
            needsReconciliation = false;
            return reloadMessages(router, signal, reconcile, activity.userId);
        },
    });
    const onStart = router.on('start', ({ detail: { visit } }) => {
        if (visit.method === 'get') return;
        actions.add(visit.id);
        poll.cancel();
    });
    const onFinish = router.on('finish', ({ detail: { visit } }) => {
        actions.delete(visit.id);
    });
    return {
        reconcile(unread: number, messages: number) {
            if (unread === messages) return;
            needsReconciliation = true;
            poll.refreshIfStale();
        },
        stop() {
            onStart();
            onFinish();
            poll.stop();
        },
    };
}

export type Activity = ReturnType<typeof createActivity>;

export class PollFailure extends Error {
    readonly status: number;
    readonly retryAfter?: string | null;
    readonly accountChanged: boolean;

    constructor(
        status: number,
        retryAfter?: string | null,
        accountChanged = false,
    ) {
        super('Background request failed');
        this.status = status;
        this.retryAfter = retryAfter;
        this.accountChanged = accountChanged;
    }
}

export async function fetchPoll<T>(
    url: string,
    signal: AbortSignal,
    userId: number,
): Promise<T> {
    const response = await fetch(url, {
        signal,
        headers: {
            Accept: 'application/json',
            'X-Akonni-Poll-User': String(userId),
        },
        cache: 'no-store',
    });
    if (response.redirected && new URL(response.url).pathname === '/login') {
        throw new PollFailure(401);
    }
    if (!response.ok) {
        throw new PollFailure(
            response.status,
            response.headers.get('Retry-After'),
            response.headers.get('X-Akonni-Account-Changed') === '1',
        );
    }
    return response.json();
}

function retryDelay(error: unknown, failures: number, interval: number) {
    const backoff = Math.min(interval * 2 ** (failures - 1), 30 * 60_000);
    if (
        !(error instanceof PollFailure) ||
        error.status !== 429 ||
        !error.retryAfter
    ) {
        return backoff;
    }
    const seconds = Number(error.retryAfter);
    const delay = Number.isFinite(seconds)
        ? seconds * 1000
        : Date.parse(error.retryAfter) - Date.now();
    return Number.isFinite(delay) ? Math.max(backoff, delay) : backoff;
}

type PollOptions = {
    activity: Activity;
    interval: number;
    request: (signal: AbortSignal) => Promise<void>;
    immediate?: boolean;
    periodic?: boolean;
    blocked?: () => boolean;
    onPause?: () => void;
    onFailure?: () => void;
};

export function startPolling({
    activity,
    interval,
    request,
    immediate = true,
    periodic = true,
    blocked,
    onPause,
    onFailure,
}: PollOptions) {
    let timer: number | undefined;
    let controller: AbortController | undefined;
    let stopped = false;
    let failures = 0;
    let nextAttempt = 0;
    let lastStarted = -Infinity;
    let refreshPending = false;

    function schedule(delay: number) {
        window.clearTimeout(timer);
        if (!stopped && (periodic || failures)) {
            timer = window.setTimeout(
                () => void refresh(),
                Math.min(delay, 2_147_483_647),
            );
        }
    }

    async function refresh() {
        if (stopped || !activity.check() || controller) return;
        const wait = nextAttempt - Date.now();
        if (wait > 0) {
            schedule(wait);
            return;
        }
        if (blocked?.()) {
            schedule(interval);
            return;
        }
        window.clearTimeout(timer);
        controller = new AbortController();
        const { signal } = controller;
        lastStarted = Date.now();
        try {
            await request(signal);
            if (signal.aborted) return;
            failures = 0;
            nextAttempt = 0;
        } catch (error) {
            if (signal.aborted) return;
            if (
                error instanceof PollFailure &&
                [401, 403].includes(error.status)
            ) {
                stopped = true;
                if (error.accountChanged) activity.endSession('changed');
                else if (error.status === 401) activity.endSession('expired');
            } else {
                nextAttempt =
                    Date.now() + retryDelay(error, ++failures, interval);
            }
            onFailure?.();
        } finally {
            controller = undefined;
            if (!stopped && activity.check()) {
                if (refreshPending) {
                    refreshPending = false;
                    void refresh();
                } else {
                    schedule(Math.max(interval, nextAttempt - Date.now()));
                }
            }
        }
    }

    function resume() {
        if (stopped) return;
        if (controller?.signal.aborted) refreshPending = true;
        else if (periodic || failures) void refresh();
    }

    const initiallyActive = activity.check();
    const unsubscribe = activity.subscribe((active) => {
        if (active) {
            resume();
        } else {
            window.clearTimeout(timer);
            refreshPending = false;
            controller?.abort();
            onPause?.();
        }
    });
    if (initiallyActive) {
        if (immediate) void refresh();
        else schedule(interval);
    }
    return {
        refresh: () => {
            if (controller && !stopped && activity.check())
                refreshPending = true;
            else void refresh();
        },
        cancel() {
            controller?.abort();
        },
        refreshIfStale() {
            if (Date.now() - lastStarted >= 1000) void refresh();
        },
        stop() {
            stopped = true;
            unsubscribe();
            window.clearTimeout(timer);
            controller?.abort();
        },
    };
}
