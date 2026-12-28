import { inspectPhoto, maxSourcePixels } from './photo-inspection';
import {
    optimizePhoto,
    type PhotoReply,
    type PhotoRequest,
    type PhotoStage,
} from './photo-optimizer';
import {
    maxPostBytes,
    maxPostPhotos,
    photoPolicy,
    type PhotoFeature,
    type PostPhotoMode,
} from './photo-policy';
import { decodeHeic } from './prepare-photo';

export type PhotoProgress = {
    index: number;
    total: number;
    stage: PhotoStage;
};

type Options = {
    feature: PhotoFeature;
    postMode?: PostPhotoMode;
    uploadLimit?: number;
    totalLimit?: number;
    signal?: AbortSignal;
    onProgress?: (progress: PhotoProgress) => void;
};

async function inWorker(
    request: PhotoRequest,
    report: (stage: PhotoStage) => void,
    signal: AbortSignal,
): Promise<File | undefined> {
    let worker: Worker;
    try {
        worker = new Worker(
            new URL('./photo-optimizer.worker.ts', import.meta.url),
            { type: 'module' },
        );
    } catch {
        return undefined;
    }
    let cancel: (() => void) | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
        return await new Promise<File | undefined>((resolve, reject) => {
            let started = false;
            cancel = () => reject(signal.reason);
            signal.addEventListener('abort', cancel, { once: true });
            const fail = () =>
                reject(
                    new Error(
                        'Photo preparation failed. Choose a smaller copy or try again.',
                    ),
                );
            timeout = setTimeout(fail, 30_000);
            worker.onerror = () => {
                if (started) fail();
                else resolve(undefined);
            };
            worker.onmessageerror = fail;
            worker.onmessage = ({ data }: MessageEvent<PhotoReply>) => {
                if (signal.aborted) return;
                if ('stage' in data) {
                    started = true;
                    report(data.stage);
                } else if ('original' in data) resolve(request.file);
                else if ('file' in data) resolve(data.file);
                else if ('error' in data) reject(new Error(data.error));
                else resolve(undefined);
            };
            worker.postMessage(request);
        });
    } finally {
        clearTimeout(timeout);
        if (cancel) signal.removeEventListener('abort', cancel);
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        worker.terminate();
    }
}

async function processFile(
    file: File,
    options: Options,
    report: (stage: PhotoStage) => void,
    signal: AbortSignal,
) {
    report('inspecting');
    const info = await inspectPhoto(file);
    signal.throwIfAborted();
    const feature =
        options.feature === 'post' &&
        options.postMode &&
        (options.postMode !== 'screenshot' || info.format === 'png')
            ? options.postMode
            : options.feature;
    const policy = photoPolicy(feature, options.uploadLimit);
    if (info.format === 'gif' && file.size > policy.gifMaxBytes)
        throw new Error(
            'This GIF is unsupported or too large to preserve its animation.',
        );
    const request: PhotoRequest = { file, info, policy };
    if (info.format === 'heic') {
        if (typeof Worker === 'undefined')
            throw new Error(
                'HEIC conversion needs a supported browser. Choose a JPEG or PNG copy.',
            );
        report('decoding');
        request.decoded = await decodeHeic(file, undefined, {
            signal,
            maxPixels: maxSourcePixels,
            maxEdge: policy.maxEdge,
        });
    } else {
        const result = await inWorker(request, report, signal);
        signal.throwIfAborted();
        if (result) return result;
    }
    return optimizePhoto(request, report, signal);
}

/** One processor per authenticated upload manager. Bind it to the current account before preparing a batch. */
export class PhotoProcessor {
    private account: number | null;
    private active?: AbortController;

    constructor(account: number) {
        this.account = account;
    }

    setAccount(account: number | null) {
        if (this.account === account) return;
        this.account = account;
        this.cancel();
    }

    cancel() {
        this.active?.abort();
    }

    async prepare(files: readonly File[], options: Options): Promise<File[]> {
        if (!this.account) throw new Error('Sign in before preparing photos.');
        if (this.active)
            throw new Error('Wait for the current photos to finish preparing.');
        if (!files.length || files.length > maxPostPhotos)
            throw new Error(`Choose between 1 and ${maxPostPhotos} photos.`);
        const controller = new AbortController();
        this.active = controller;
        const signal = controller.signal;
        const cancel = () => controller.abort();
        options.signal?.addEventListener('abort', cancel, { once: true });
        if (options.signal?.aborted) cancel();
        const prepared = new Map<File, File>();
        const output: File[] = [];
        let totalBytes = 0;
        const limit = Math.min(
            options.totalLimit ?? Infinity,
            options.feature === 'post' ? maxPostBytes : Infinity,
        );
        try {
            for (const [position, file] of files.entries()) {
                const report = (stage: PhotoStage) => {
                    signal.throwIfAborted();
                    options.onProgress?.({
                        index: position + 1,
                        total: files.length,
                        stage,
                    });
                    signal.throwIfAborted();
                };
                const image =
                    prepared.get(file) ??
                    (await processFile(file, options, report, signal));
                signal.throwIfAborted();
                totalBytes += image.size;
                if (totalBytes > limit)
                    throw new Error(
                        `The photos exceed the combined upload limit of ${(limit / 1024 ** 2).toFixed(1)} MB after optimization. Choose fewer photos.`,
                    );
                prepared.set(file, image);
                output.push(image);
                report('ready');
            }
            return output;
        } finally {
            options.signal?.removeEventListener('abort', cancel);
            this.active = undefined;
        }
    }
}
