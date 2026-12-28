import { inspectPhoto, type PhotoInfo } from './photo-inspection';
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
export const photoTooLarge =
    'This photo cannot fit the upload limit at acceptable quality.';
const invalid = 'This image could not be decoded. Choose a different file.';

function surface(width: number, height: number): Surface {
    if (typeof document === 'undefined')
        return new OffscreenCanvas(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

function isOpaque(
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    info: PhotoInfo,
) {
    if (info.transparent) return false;
    if (info.format !== 'heic') return true;

    // HEIC inspection cannot establish opacity. Read bounded strips only on fallback.
    const { width, height } = context.canvas;
    for (let y = 0; y < height; y += 32) {
        const { data } = context.getImageData(
            0,
            y,
            width,
            Math.min(32, height - y),
        );
        for (let i = 3; i < data.length; i += 4) {
            if (data[i] !== 255) return false;
        }
    }
    return true;
}

async function encode(
    canvas: Surface,
    type: string,
    quality: number,
    limit: number,
    signal?: AbortSignal,
) {
    let blob: Blob | null;
    try {
        blob = await encodePhoto(canvas, type, quality, signal);
    } catch (error) {
        if (
            error instanceof DOMException &&
            ['NotSupportedError', 'EncodingError'].includes(error.name)
        )
            return null;
        throw error;
    }
    signal?.throwIfAborted();
    if (
        !blob?.size ||
        (blob.type !== type &&
            !(type === 'image/webp' && blob.type === 'image/png'))
    )
        return null;
    if (blob.size <= limit) {
        // Check the bytes of a candidate before trusting its MIME type or extension.
        const output = await inspectPhoto(new File([blob], 'master')).catch(
            () => null,
        );
        signal?.throwIfAborted();
        if (
            !output ||
            'image/' + output.format !== blob.type ||
            output.width !== canvas.width ||
            output.height !== canvas.height
        )
            return null;
    }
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
    let type = lossless ? 'image/png' : 'image/webp';
    const canvas = surface(1, 1);
    let best: Blob | undefined;
    try {
        const edge = Math.min(policy.maxEdge, Math.max(width, height));
        const sizes = lossless
            ? [edge, edge * 0.75, edge * 0.55, edge * 0.4, edge * 0.32]
            : [edge, policy.maxEdge * 0.8, edge * 0.7, edge * 0.6];
        for (const [attempt, target] of sizes.entries()) {
            const edge = Math.floor(target);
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
            const quality =
                attempt < 2 || lossless ? policy.quality / 100 : 0.8;
            let first = await encode(
                canvas,
                type,
                quality,
                policy.maxBytes,
                signal,
            );
            if (
                type === 'image/webp' &&
                (!first ||
                    (first.type === 'image/png' &&
                        first.size > policy.maxBytes))
            ) {
                type = isOpaque(context, info) ? 'image/jpeg' : 'image/png';
                if (type === 'image/png') sizes.push(edge * 0.45);
                if (type === 'image/jpeg' || !first)
                    first = await encode(
                        canvas,
                        type,
                        quality,
                        policy.maxBytes,
                        signal,
                    );
            }
            if (!first) break;
            if (first.size <= policy.maxBytes) {
                best = first;
                if (
                    first.size <= policy.preferredBytes ||
                    first.type === 'image/png'
                )
                    break;
            }
            if (first.type !== 'image/png' && quality > 0.8) {
                const smaller = await encode(
                    canvas,
                    type,
                    0.8,
                    policy.maxBytes,
                    signal,
                );
                if (
                    smaller &&
                    smaller.size <= policy.maxBytes &&
                    (!best || smaller.size <= policy.preferredBytes)
                )
                    best = smaller;
            }
            if (best) break;
            if (attempt === 1 && type !== 'image/png') {
                const smaller = await encode(
                    canvas,
                    type,
                    0.75,
                    policy.maxBytes,
                    signal,
                );
                if (smaller && smaller.size <= policy.maxBytes) {
                    best = smaller;
                    break;
                }
            }
        }
    } finally {
        canvas.width = canvas.height = 0;
    }
    if (!best) throw new Error(photoTooLarge);
    const extension = best.type === 'image/jpeg' ? 'jpg' : best.type.slice(6);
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
