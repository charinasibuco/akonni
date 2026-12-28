import type { PhotoInfo } from './photo-inspection';
import { encodePhoto } from './photo-canvas';
import { scaledDimensions, type PhotoPolicy } from './photo-policy';

export type PhotoStage =
    | 'inspecting'
    | 'decoding'
    | 'resizing'
    | 'encoding'
    | 'ready';
export type PhotoRequest = {
    file: File;
    info: PhotoInfo;
    policy: PhotoPolicy;
    decoded?: ImageBitmap | ImageData;
};
export type PhotoReply =
    | { stage: PhotoStage }
    | { file: File }
    | { original: true }
    | { error: string }
    | { unsupported: true };

type Surface = HTMLCanvasElement | OffscreenCanvas;
const tooLarge =
    'This photo cannot fit the upload limit at acceptable quality. Choose a smaller image.';
const invalid = 'This image could not be decoded. Choose a different file.';

function surface(width: number, height: number): Surface {
    if (typeof document === 'undefined')
        return new OffscreenCanvas(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

async function encode(
    canvas: Surface,
    type: string,
    quality: number,
    signal?: AbortSignal,
) {
    const blob = await encodePhoto(canvas, type, quality, signal);
    if (!blob?.size)
        throw new Error('This browser could not encode the photo.');
    // Some browsers silently substitute PNG for an unsupported WebP encoder.
    if (
        blob.type !== type &&
        !(type === 'image/webp' && blob.type === 'image/png')
    )
        throw new Error('This browser cannot save the requested image format.');
    return blob;
}

async function compress(
    source: CanvasImageSource,
    width: number,
    height: number,
    { file, info, policy }: PhotoRequest,
    stage: (value: PhotoStage) => void,
    signal?: AbortSignal,
) {
    const lossless = info.format === 'png' && policy.preservePng;
    const type = lossless ? 'image/png' : 'image/webp';
    const canvas = surface(1, 1);
    let best: Blob | undefined;
    try {
        const sizes = [policy.maxEdge, Math.floor(policy.maxEdge * 0.8)];
        for (const edge of sizes) {
            const size = scaledDimensions(width, height, edge);
            if (canvas.width === size.width && canvas.height === size.height)
                continue;
            signal?.throwIfAborted();
            stage('resizing');
            canvas.width = size.width;
            canvas.height = size.height;
            const context = canvas.getContext('2d');
            if (!context)
                throw new Error('This browser could not resize the photo.');
            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = 'high';
            context.drawImage(source, 0, 0, size.width, size.height);
            stage('encoding');
            const first = await encode(
                canvas,
                type,
                policy.quality / 100,
                signal,
            );
            signal?.throwIfAborted();
            if (first.size <= policy.maxBytes) {
                best = first;
                if (
                    first.size <= policy.preferredBytes ||
                    first.type === 'image/png'
                )
                    break;
            }
            if (first.type === 'image/webp' && policy.quality > 80) {
                const smaller = await encode(canvas, type, 0.8, signal);
                signal?.throwIfAborted();
                if (
                    smaller.size <= policy.maxBytes &&
                    (!best || smaller.size <= policy.preferredBytes)
                )
                    best = smaller;
            }
            if (best || lossless) break;
        }
    } finally {
        canvas.width = canvas.height = 0;
    }
    if (!best) throw new Error(tooLarge);
    const extension = best.type === 'image/webp' ? 'webp' : 'png';
    return new File(
        [best],
        file.name.replace(/\.[^.]+$/, '') + '.' + extension,
        {
            type: best.type,
            lastModified: file.lastModified,
        },
    );
}

export async function optimizePhoto(
    request: PhotoRequest,
    stage: (value: PhotoStage) => void,
    signal?: AbortSignal,
): Promise<File> {
    const { file, info, policy } = request;
    let bitmap =
        request.decoded && !('data' in request.decoded)
            ? request.decoded
            : undefined;
    let image: HTMLImageElement | undefined;
    let url: string | undefined;
    let pixels: Surface | undefined;
    try {
        signal?.throwIfAborted();
        if (!request.decoded) stage('decoding');
        if (request.decoded && 'data' in request.decoded) {
            const data = request.decoded;
            pixels = surface(data.width, data.height);
            const context = pixels.getContext('2d');
            if (!context) throw new Error(invalid);
            context.putImageData(data, 0, 0);
        } else if (!bitmap && typeof createImageBitmap === 'function') {
            bitmap = await createImageBitmap(file, {
                imageOrientation: 'from-image',
            });
        } else if (!bitmap) {
            image = new Image();
            url = URL.createObjectURL(file);
            image.src = url;
            await image.decode();
        }
        signal?.throwIfAborted();
        const source = bitmap ?? pixels ?? image;
        const width = image?.naturalWidth ?? bitmap?.width ?? pixels?.width;
        const height = image?.naturalHeight ?? bitmap?.height ?? pixels?.height;
        if (!source || !width || !height) throw new Error(invalid);
        if (
            info.format !== 'heic' &&
            !(width === info.width && height === info.height) &&
            !(width === info.height && height === info.width)
        )
            throw new Error(invalid);

        if (
            info.format === 'gif' ||
            (!info.metadata &&
                Math.max(width, height) <= policy.maxEdge &&
                file.size <= policy.maxBytes)
        ) {
            const type = 'image/' + info.format;
            return file.type === type
                ? file
                : new File([file], file.name, {
                      type,
                      lastModified: file.lastModified,
                  });
        }
        return await compress(source, width, height, request, stage, signal);
    } catch (error) {
        if (error instanceof DOMException && error.name !== 'AbortError')
            throw new Error(invalid);
        throw error;
    } finally {
        bitmap?.close();
        if (pixels) pixels.width = pixels.height = 0;
        image?.removeAttribute('src');
        if (url) URL.revokeObjectURL(url);
    }
}
