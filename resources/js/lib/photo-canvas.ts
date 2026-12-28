export function encodePhoto(
    canvas: HTMLCanvasElement | OffscreenCanvas,
    type: string,
    quality: number,
    signal?: AbortSignal,
): Promise<Blob | null> {
    if ('convertToBlob' in canvas)
        return canvas.convertToBlob({ type, quality });
    signal?.throwIfAborted();
    return new Promise<Blob | null>((resolve, reject) => {
        const cancel = () => {
            clearTimeout(timer);
            reject(signal?.reason);
        };
        const timer = setTimeout(() => {
            signal?.removeEventListener('abort', cancel);
            reject(
                new Error(
                    'The photo took too long to prepare. Try again or choose a smaller copy.',
                ),
            );
        }, 30_000);
        signal?.addEventListener('abort', cancel, { once: true });
        canvas.toBlob(
            (blob) => {
                clearTimeout(timer);
                signal?.removeEventListener('abort', cancel);
                resolve(blob);
            },
            type,
            quality,
        );
    });
}
