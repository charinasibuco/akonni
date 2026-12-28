import { PhotoProcessor } from './optimize-photos';
import { photoTooLarge } from './photo-optimizer';
import { maxPostPhotos, type PostPhotoMode } from './photo-policy';
import { maxRetainedBytes, sourceBytes } from './post-selection';

export type PostDraft = {
    body: string;
    visibility: string;
    images: File[];
    large?: File[];
    mode: PostPhotoMode;
    attachment: number;
    postTotal: number;
};

export type UploadState =
    | 'queued'
    | 'optimizing'
    | 'uploading'
    | 'publishing'
    | 'published'
    | 'failed'
    | 'cancelled'
    | 'authentication'
    | 'checking';
export type Upload = {
    id: string;
    state: UploadState;
    draft?: PostDraft;
    prepared?: File[];
    sent: boolean;
    cancelling: boolean;
    index?: number;
    loaded?: number;
    total?: number;
    message?: string;
    postId?: number;
    restoring?: boolean;
};
export type UploadResult =
    | { id: number }
    | { cancelled: true }
    | { missing: true }
    | { gone: true }
    | { auth: true }
    | { changed: true }
    | { error: string };
export type SendPost = (
    action: 'publish' | 'check' | 'cancel',
    userId: number,
    job: Upload,
    signal: AbortSignal,
    progress: (loaded: number, total: number) => void,
) => Promise<UploadResult>;

const maxJobs = 3;
const failed = 'Couldn’t prepare photos. Retry or restore your draft.';
const offline = 'You’re offline. Reconnect and retry.';
const uncertain = 'Publication unconfirmed. Check and retry.';

function preparationError(message: string, draft: PostDraft, index: number) {
    const photo = `Photo ${index} of ${draft.images.length}`;
    if (message === photoTooLarge) {
        const advice = {
            post: 'Restore draft and choose a smaller copy of this photo.',
            detail: 'Restore draft and try Standard quality.',
            screenshot:
                'Restore draft and try Standard for a PNG, or choose a smaller copy.',
        };
        return `${photo} couldn’t fit the upload limit. ${advice[draft.mode]}`;
    }
    if (message.startsWith('The photos exceed the combined upload limit'))
        return message;
    if (
        /^(This HEIC photo could not be converted|Choose a photo up to)/.test(
            message,
        )
    )
        return `${photo}: ${message}`;
    return `${photo}: ${failed}`;
}

export function canRestore(job: Upload) {
    return (
        !!job.draft && !job.sent && ['failed', 'cancelled'].includes(job.state)
    );
}

type ComposerPage = {
    component: string;
    props: {
        auth: { user?: { id: number } | null };
        isOwner?: unknown;
        previewing?: unknown;
    };
};

export class PostUploadManager {
    private jobs: Upload[] = [];
    private listeners = new Set<() => void>();
    private active?: AbortController;
    private paused = false;
    private closed = false;
    private processor: PhotoProcessor;
    private readonly userId: number;
    private readonly send: SendPost;

    constructor(
        userId: number,
        send: SendPost,
        processor = new PhotoProcessor(userId),
    ) {
        this.processor = processor;
        this.userId = userId;
        this.send = send;
    }

    snapshot = () => this.jobs;
    isClosed() {
        return this.closed;
    }

    start() {
        this.closed = false;
        this.paused = false;
        this.processor.setAccount(this.userId);
        this.update([...this.jobs]);
    }
    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    private update(jobs: Upload[]) {
        this.jobs = jobs;
        for (const listener of this.listeners) listener();
    }

    private patch(id: string, changes: Partial<Upload>) {
        this.update(
            this.jobs.map((job) =>
                job.id === id ? { ...job, ...changes } : job,
            ),
        );
    }

    enqueue(draft: PostDraft) {
        if (
            this.closed ||
            (this.paused &&
                this.jobs.some((job) => job.state === 'authentication'))
        )
            return 'Sign in again before sharing this post.';
        this.paused = false;
        if (!draft.images.length || draft.images.length > maxPostPhotos)
            return 'Choose up to ' + maxPostPhotos + ' photos per post.';
        const retained = this.jobs.filter((job) => job.draft);
        if (retained.length >= maxJobs)
            return 'Upload queue is full. Finish or discard a draft.';
        const bytes = retained.reduce(
            (sum, job) => sum + sourceBytes(job.draft!.images),
            sourceBytes(draft.images),
        );
        if (bytes > maxRetainedBytes)
            return 'Too many large photos. Finish an upload or choose fewer.';
        const id = globalThis.crypto?.randomUUID?.();
        if (!id) return 'Use a secure connection to share photos.';
        this.update([
            ...this.jobs.filter((job) => job.state !== 'published'),
            {
                id,
                draft: {
                    ...draft,
                    images: [...draft.images],
                    large: draft.large?.slice(),
                },
                state: 'queued',
                sent: false,
                cancelling: false,
            },
        ]);
        this.next();
        return null;
    }

    private next() {
        if (this.active || this.closed || this.paused) return;
        const job = this.jobs.find((item) => item.state === 'queued');
        if (!job) return;
        const controller = new AbortController();
        this.active = controller;
        void this.run(job, controller.signal).finally(() => {
            this.active = undefined;
            this.next();
        });
    }

    private async run(job: Upload, signal: AbortSignal) {
        const { id, draft } = job;
        let photoIndex = 1;
        const update = (changes: Partial<Upload>) => {
            if (!signal.aborted) this.patch(id, changes);
        };
        try {
            if (globalThis.navigator?.onLine === false) {
                update({ state: 'failed', message: offline });
                return;
            }
            if (!job.prepared) {
                update({ state: 'optimizing', index: 1 });
                const prepared = await this.processor.prepare(draft!.images, {
                    feature: 'post',
                    postMode: draft!.mode,
                    uploadLimit: draft!.attachment,
                    totalLimit: draft!.postTotal,
                    signal,
                    onProgress: ({ index }) => {
                        photoIndex = index;
                        update({ index });
                    },
                });
                signal.throwIfAborted();
                job = { ...job, prepared };
                update({ prepared });
            }
            const progress = (loaded: number, total: number) =>
                update({
                    loaded,
                    total,
                    state:
                        total > 0 && loaded >= total
                            ? 'publishing'
                            : 'uploading',
                });
            let result: UploadResult = { missing: true };
            if (job.sent) {
                update({ state: 'checking' });
                result = await this.send(
                    job.cancelling ? 'cancel' : 'check',
                    this.userId,
                    job,
                    signal,
                    progress,
                );
                signal.throwIfAborted();
            }
            if ('missing' in result && !job.cancelling) {
                update({ state: 'uploading', sent: true, loaded: 0, total: 0 });
                result = await this.send(
                    'publish',
                    this.userId,
                    job,
                    signal,
                    progress,
                );
                signal.throwIfAborted();
            }
            if ('changed' in result) this.close();
            else if ('auth' in result) this.pause();
            else if ('id' in result)
                update({
                    state: 'published',
                    postId: result.id,
                    draft: undefined,
                    prepared: undefined,
                });
            else if ('cancelled' in result || 'gone' in result)
                update({
                    state: 'cancelled',
                    sent: false,
                    prepared: undefined,
                    message:
                        'gone' in result
                            ? 'This submission is no longer available.'
                            : 'Upload cancelled.',
                });
            else
                update({
                    state: 'failed',
                    message: 'error' in result ? result.error : uncertain,
                });
        } catch (error) {
            if (signal.aborted) return;
            const message = error instanceof Error ? error.message : '';
            update({
                state: 'failed',
                message: job.prepared
                    ? uncertain
                    : preparationError(message, draft!, photoIndex),
            });
        }
    }

    pause() {
        if (this.closed) return;
        this.paused = true;
        this.active?.abort();
        this.update(
            this.jobs.map((job) =>
                job.draft && !['failed', 'cancelled'].includes(job.state)
                    ? { ...job, state: 'authentication' }
                    : job,
            ),
        );
    }

    retry(id: string) {
        const job = this.jobs.find((item) => item.id === id);
        if (
            !job ||
            job.restoring ||
            !['failed', 'authentication'].includes(job.state)
        )
            return;
        this.paused = false;
        this.patch(id, { state: 'queued', message: undefined });
        this.next();
    }

    cancel(id: string) {
        const job = this.jobs.find((item) => item.id === id);
        if (
            !job?.draft ||
            job.restoring ||
            job.state === 'cancelled' ||
            job.cancelling
        )
            return;
        if (!['queued', 'failed', 'authentication'].includes(job.state))
            this.active?.abort();
        if (job.sent) {
            this.patch(id, {
                cancelling: true,
                state: this.paused ? 'authentication' : 'queued',
                message: undefined,
            });
            this.next();
        } else {
            this.patch(id, {
                state: 'cancelled',
                prepared: undefined,
                message: 'Upload cancelled.',
            });
        }
    }

    requestRestore(id: string, page: ComposerPage) {
        if (page.props.auth.user?.id !== this.userId) return false;
        if (
            page.component !== 'dashboard' &&
            !(
                page.component === 'profiles/show' &&
                page.props.isOwner &&
                !page.props.previewing
            )
        )
            return false;
        const job = this.jobs.find((item) => item.id === id);
        if (
            !job ||
            !canRestore(job) ||
            this.jobs.some((item) => item.restoring)
        )
            return true;
        this.patch(id, { restoring: true });
        return true;
    }

    restore(id: string, hasDraft: boolean, confirmReplacement: () => boolean) {
        const job = this.jobs.find((item) => item.id === id);
        if (!job?.restoring || !canRestore(job)) return;
        if (hasDraft && !confirmReplacement()) {
            this.patch(id, { restoring: false });
            return;
        }
        return this.take(id);
    }

    take(id: string) {
        const job = this.jobs.find((item) => item.id === id);
        if (!job || !canRestore(job)) return;
        this.update(this.jobs.filter((item) => item.id !== id));
        return job.draft;
    }

    dismiss(id: string) {
        this.update(
            this.jobs.filter(
                (job) => job.id !== id || job.state !== 'published',
            ),
        );
    }

    close() {
        this.closed = true;
        this.active?.abort();
        this.processor.setAccount(null);
        this.update([]);
    }
}
