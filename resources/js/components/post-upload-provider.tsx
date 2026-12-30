import { Link, router, usePage } from '@inertiajs/react';
import {
    createContext,
    useContext,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type ReactNode,
} from 'react';
import { postRequest } from '@/lib/post-request';
import { syncPublishedPosts } from '@/lib/post-feed-sync';
import { canRestore, PostUploadManager, type Upload } from '@/lib/post-uploads';
import type { Activity } from '@/lib/polling';
import { store } from '@/routes/posts';
import { show, cancel } from '@/routes/posts/submissions';
import { show as profile } from '@/routes/profiles';
import { login } from '@/routes';

const UploadContext = createContext<PostUploadManager | null>(null);
const send = postRequest((action, id) =>
    action === 'publish'
        ? store.url()
        : action === 'check'
          ? show.url(id)
          : cancel.url(id),
);

export function usePostUploads() {
    const manager = useContext(UploadContext);
    if (!manager)
        throw new Error('Photo posting requires a signed-in account.');
    return {
        manager,
        jobs: useSyncExternalStore(
            manager.subscribe,
            manager.snapshot,
            manager.snapshot,
        ),
    };
}

function label(job: Upload) {
    switch (job.state) {
        case 'queued':
            return 'Waiting in queue';
        case 'optimizing':
            return (
                'Optimizing photo ' +
                job.index +
                ' of ' +
                job.draft?.images.length
            );
        case 'uploading':
            return 'Uploading photos';
        case 'publishing':
            return 'Publishing your post…';
        case 'published':
            return 'Post published';
        case 'failed':
            return 'Upload needs attention';
        case 'cancelled':
            return 'Cancelled';
        case 'authentication':
            return 'Sign in to continue';
        case 'checking':
            return 'Checking publication…';
    }
}

function hasPendingEdits() {
    if (document.querySelector('main [data-unsaved-draft]')) return true;
    return Array.from(
        document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
            'main form textarea, main form input:not([type="hidden"]):not([type="search"])',
        ),
    ).some((field) => field.value !== field.defaultValue);
}

function UploadIndicator({
    username,
    theme,
}: {
    username: string;
    theme?: CSSProperties;
}) {
    const { manager, jobs } = usePostUploads();
    const page = usePage();
    const [opening, setOpening] = useState(false);
    const [expanded, setExpanded] = useState(true);
    const pending = jobs.some((job) => job.draft);
    const restoring = opening || jobs.some((job) => job.restoring);

    function restoreDraft(id: string) {
        if (restoring) return;
        if (manager.requestRestore(id, page)) return;
        if (
            hasPendingEdits() &&
            !window.confirm('Leave this page and discard its unsaved draft?')
        )
            return;
        if (!page.props.auth.user || !username) return;
        router.get(
            profile.url(username) + '#profile-composer',
            {},
            {
                onStart: () => setOpening(true),
                onSuccess: (next) => {
                    manager.requestRestore(id, next);
                },
                onFinish: () => setOpening(false),
            },
        );
    }
    useEffect(() => {
        if (!pending) return;
        function warn(event: BeforeUnloadEvent) {
            event.preventDefault();
            event.returnValue = true;
        }
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [pending]);
    if (!jobs.length) return null;
    const current =
        jobs.find((job) =>
            ['checking', 'optimizing', 'publishing', 'uploading'].includes(
                job.state,
            ),
        ) ?? jobs.at(-1)!;
    return (
        <aside
            aria-label="Photo uploads"
            style={theme}
            className="myvibe-panel fixed top-[calc(var(--site-header-height,4rem)+0.75rem)] right-3 z-40 max-h-[45dvh] w-[min(21rem,calc(100vw-1.5rem))] overflow-auto rounded-2xl border border-(--myvibe-panel-border,#e0e7ff) bg-(--myvibe-panel-color,white) p-3 text-sm text-(--myvibe-text-color,#292550) shadow-lg"
        >
            <button
                type="button"
                className="flex w-full items-center justify-between gap-2 font-bold"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
            >
                <span> {expanded ? 'Photo uploads' : label(current)} </span>
                <span className="myvibe-link text-xs">
                    {expanded ? 'Minimize' : 'Show (' + jobs.length + ')'}
                </span>
            </button>
            {expanded &&
                jobs.map((job) => (
                    <div
                        key={job.id}
                        className="mt-2 grid gap-1 border-t border-current/15 pt-2"
                    >
                        <div role="status">{label(job)}</div>
                        {job.state === 'uploading' && (
                            <div className="flex items-center gap-2">
                                <progress
                                    aria-label="Upload progress"
                                    className="post-upload-progress h-2 min-w-0 flex-1"
                                    value={job.total ? job.loaded : undefined}
                                    max={job.total || undefined}
                                />
                                <span className="text-xs">
                                    {Math.round((job.loaded ?? 0) / 1024)} KB{' '}
                                    {job.total
                                        ? 'of ' +
                                          Math.round(job.total / 1024) +
                                          ' KB'
                                        : ''}
                                </span>
                            </div>
                        )}
                        {job.message && (
                            <p className="text-xs">{job.message}</p>
                        )}
                        <div className="myvibe-link flex flex-wrap items-center gap-3 text-xs font-bold">
                            {job.state === 'published' && (
                                <>
                                    <Link
                                        href={
                                            profile.url(username, {
                                                query: { post: job.postId },
                                            }) +
                                            '#post-' +
                                            job.postId
                                        }
                                        onSuccess={() =>
                                            manager.dismiss(job.id)
                                        }
                                    >
                                        View post
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => manager.dismiss(job.id)}
                                    >
                                        Dismiss
                                    </button>
                                </>
                            )}
                            {job.state === 'authentication' && (
                                <a
                                    href={login.url()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Sign in again
                                </a>
                            )}
                            {['failed', 'authentication'].includes(
                                job.state,
                            ) && (
                                <button
                                    type="button"
                                    disabled={opening || job.restoring}
                                    onClick={() => manager.retry(job.id)}
                                >
                                    {job.cancelling
                                        ? 'Retry cancellation'
                                        : job.sent
                                          ? 'Check and retry'
                                          : 'Retry'}
                                </button>
                            )}
                            {job.draft &&
                                !job.cancelling &&
                                job.state !== 'cancelled' && (
                                    <button
                                        type="button"
                                        disabled={opening || job.restoring}
                                        onClick={() => manager.cancel(job.id)}
                                    >
                                        Cancel
                                    </button>
                                )}
                            {canRestore(job) && (
                                <>
                                    <button
                                        type="button"
                                        disabled={restoring}
                                        onClick={() => restoreDraft(job.id)}
                                    >
                                        {job.restoring
                                            ? 'Restoring…'
                                            : 'Restore draft'}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={restoring}
                                        onClick={() => manager.take(job.id)}
                                    >
                                        Discard
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ))}
            {pending && (
                <p className="myvibe-muted mt-2 text-xs">
                    Keep this tab open. Refreshing or closing clears drafts.
                </p>
            )}
        </aside>
    );
}

export function PostUploadProvider({
    userId,
    username,
    theme,
    activity,
    concealed,
    children,
}: {
    userId: number;
    username: string;
    theme?: CSSProperties;
    activity: Activity | null;
    concealed: boolean;
    children: ReactNode;
}) {
    const [manager] = useState(() => new PostUploadManager(userId, send));
    const page = usePage<{
        activity?: { id: number }[];
        profile?: { id: number; posts: { id: number }[] };
        previewing?: boolean;
    }>();
    const currentPage = useRef(page);
    useLayoutEffect(() => {
        currentPage.current = page;
    }, [page]);
    useEffect(
        () =>
            syncPublishedPosts(
                router,
                manager,
                userId,
                () => currentPage.current,
            ),
        [manager, userId],
    );
    useEffect(() => {
        manager.start();
        const clear = () => manager.close();
        const resume = (event: PageTransitionEvent) => {
            if (event.persisted) manager.start();
        };
        window.addEventListener('pagehide', clear);
        window.addEventListener('pageshow', resume);
        return () => {
            window.removeEventListener('pagehide', clear);
            window.removeEventListener('pageshow', resume);
            manager.close();
        };
    }, [manager]);
    useEffect(() => {
        const onSession = () => {
            const issue = activity?.getSessionIssue();
            if (issue === 'changed') manager.close();
            else if (issue === 'expired') manager.pause();
        };
        const stop = activity?.subscribeSession(onSession);
        const stopLogout = activity?.subscribeSignOut(() => manager.close());
        return () => {
            stop?.();
            stopLogout?.();
        };
    }, [activity, manager]);
    return (
        <UploadContext.Provider value={manager}>
            {children}
            {!concealed && (
                <UploadIndicator username={username} theme={theme} />
            )}
        </UploadContext.Provider>
    );
}
