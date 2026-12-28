import type { router } from '@inertiajs/react';
import type { PostUploadManager } from './post-uploads';

type FeedPage = {
    component: string;
    props: {
        auth: { user?: { id: number } | null };
        activity?: { id: number }[];
        profile?: { id: number; posts: { id: number }[] };
        previewing?: boolean;
    };
};

function feed(page: FeedPage, userId: number) {
    if (page.props.auth.user?.id !== userId) return;
    if (page.component === 'dashboard')
        return { only: ['activity'], posts: page.props.activity };
    const { profile, previewing } = page.props;
    if (
        page.component === 'profiles/show' &&
        !previewing &&
        profile?.id === userId
    )
        return {
            only: ['profile.posts', 'profile.postCount'],
            posts: profile.posts,
        };
}

/** A publication is a one-off invalidation. Inertia remains the source of truth. */
export function syncPublishedPosts(
    inertia: Pick<typeof router, 'on' | 'reload'>,
    manager: PostUploadManager,
    userId: number,
    currentPage: () => FeedPage,
) {
    const pending = new Set<number>();
    const seen = new Set<number>();
    const visits = new Set<string>();
    let scheduled = false;
    let stopped = false;
    let cancel: (() => void) | undefined;

    function flush() {
        scheduled = false;
        if (
            stopped ||
            manager.isClosed() ||
            visits.size ||
            cancel ||
            !pending.size
        )
            return;
        const target = feed(currentPage(), userId);
        if (!target) return;
        for (const post of target.posts ?? []) pending.delete(post.id);
        if (!pending.size) return;
        const batch = [...pending];
        pending.clear();
        inertia.reload({
            only: target.only,
            headers: { 'X-Akonni-Post-User': String(userId) },
            preserveErrors: true,
            preserveUrl: true,
            showProgress: false,
            onCancelToken(token) {
                cancel = () => token.cancel();
            },
            onCancel() {
                // Only a competing navigation warrants deferring this batch.
                if (visits.size && !manager.isClosed())
                    for (const id of batch) pending.add(id);
            },
            onHttpException(response) {
                if (response.headers['x-akonni-account-changed'] === '1')
                    manager.close();
                return false;
            },
            onNetworkError: () => false,
            onFinish() {
                cancel = undefined;
                if (pending.size) schedule();
            },
        });
    }

    function schedule() {
        if (scheduled || stopped) return;
        scheduled = true;
        queueMicrotask(flush);
    }

    const unsubscribe = manager.subscribe(() => {
        if (manager.isClosed()) {
            pending.clear();
            cancel?.();
            return;
        }
        for (const job of manager.snapshot()) {
            if (
                job.state !== 'published' ||
                !job.postId ||
                seen.has(job.postId)
            )
                continue;
            seen.add(job.postId);
            pending.add(job.postId);
            schedule();
        }
    });
    const stopStart = inertia.on('start', ({ detail: { visit } }) => {
        if (visit.prefetch || visit.headers['X-Akonni-Post-User']) return;
        visits.add(visit.id);
        cancel?.();
    });
    const stopFinish = inertia.on('finish', ({ detail: { visit } }) => {
        if (visits.delete(visit.id) && pending.size) schedule();
    });
    const stopNavigate = inertia.on('navigate', () => {
        if (pending.size) schedule();
    });

    return () => {
        stopped = true;
        unsubscribe();
        stopStart();
        stopFinish();
        stopNavigate();
        cancel?.();
    };
}
