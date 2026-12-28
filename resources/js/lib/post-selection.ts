import { inspectPhoto, maxSourceBytes, videoMessage } from './photo-inspection';
import { maxPostPhotos } from './photo-policy';

export const maxRetainedBytes = 100 * 1024 ** 2;
const unsupported = 'Choose a JPG, PNG, WebP or HEIC photo.';
const animated = 'GIFs aren’t supported in posts.';
export type PhotoIssue = { message: string; count: number };

export function photoKey(file: File) {
    return JSON.stringify([file.name, file.size, file.lastModified]);
}

export function sourceBytes(files: readonly File[]) {
    return files.reduce((total, file) => total + file.size, 0);
}

export async function selectPostPhotos(current: File[], selected: File[]) {
    const images = [...current];
    const keys = new Set(current.map(photoKey));
    const errors = new Map<string, number>();
    function reject(message: string) {
        errors.set(message, (errors.get(message) ?? 0) + 1);
    }
    const large = new Set<File>();
    let bytes = sourceBytes(current);
    for (const file of selected) {
        if (
            file.type.startsWith('video/') ||
            /\.(mp4|mov|avi|mkv|webm|m4v|mpeg|mpg|3gp)$/i.test(file.name)
        ) {
            reject(videoMessage);
            continue;
        }
        if (
            (file.type &&
                !file.type.startsWith('image/') &&
                file.type !== 'application/octet-stream') ||
            /\.(pdf|docx?|xlsx?|pptx?|txt|zip)$/i.test(file.name)
        ) {
            reject(unsupported);
            continue;
        }
        if (keys.has(photoKey(file))) continue;
        if (images.length >= maxPostPhotos) {
            reject('Choose up to ' + maxPostPhotos + ' photos per post.');
            continue;
        }
        if (file.size > maxSourceBytes) {
            reject(
                'Choose a photo up to ' + maxSourceBytes / 1024 ** 2 + ' MB.',
            );
            continue;
        }
        if (bytes + file.size > maxRetainedBytes) {
            reject(
                'Keep originals under ' +
                    maxRetainedBytes / 1024 ** 2 +
                    ' MB combined.',
            );
            continue;
        }
        try {
            const info = await inspectPhoto(file);
            if (info.format === 'gif') {
                reject(animated);
                continue;
            }
            images.push(file);
            if (info.format === 'heic' || info.width * info.height > 4_000_000)
                large.add(file);
            keys.add(photoKey(file));
            bytes += file.size;
        } catch (error) {
            const message = error instanceof Error ? error.message : '';
            reject(
                message === videoMessage ||
                    /^(This image is damaged|Choose a photo up to|Animated (PNG|HEIC|WebP))/.test(
                        message,
                    )
                    ? message
                    : unsupported,
            );
        }
    }
    const issues = Array.from(errors, ([message, count]) => ({
        message,
        count,
    }));
    return { images, large, issues };
}
