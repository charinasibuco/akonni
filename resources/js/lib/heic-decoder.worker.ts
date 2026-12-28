import initialize from 'libheif-js/libheif-wasm/libheif-bundle.mjs';

export type HeicDecoderResult = ImageBitmap | ImageData | 'decoding' | null;
type HeicRequest = File | { file: File; maxPixels: number; maxEdge: number };

self.addEventListener(
    'message',
    async ({ data }: MessageEvent<HeicRequest>) => {
        try {
            const { HeifDecoder } = await initialize();
            self.postMessage('decoding');
            const file = data instanceof File ? data : data.file;
            const images = new HeifDecoder().decode(
                new Uint8Array(await file.arrayBuffer()),
            );
            const primary =
                images.find((image) => image.is_primary()) ?? images[0];
            if (!primary) throw new Error('Missing HEIC image');

            const width = primary.get_width();
            const height = primary.get_height();
            const maxPixels =
                data instanceof File ? 50_000_000 : data.maxPixels;
            if (
                width < 1 ||
                height < 1 ||
                width * height > maxPixels ||
                (!(data instanceof File) && Math.max(width, height) > 8192)
            ) {
                throw new Error('Unsupported HEIC dimensions');
            }

            const pixels = await new Promise<ImageData>((resolve, reject) => {
                primary.display(new ImageData(width, height), (result) => {
                    if (result) resolve(result);
                    else reject(new Error('HEIC decoding failed'));
                });
            });
            const scale = Math.min(
                1,
                (data instanceof File ? 8192 : data.maxEdge) /
                    Math.max(width, height),
                Math.sqrt(12_000_000 / (width * height)),
            );
            const resizeWidth = Math.max(1, Math.round(width * scale));
            const resizeHeight = Math.max(1, Math.round(height * scale));
            try {
                const bitmap = await createImageBitmap(pixels, {
                    resizeWidth,
                    resizeHeight,
                    resizeQuality: 'high',
                });
                self.postMessage(bitmap, { transfer: [bitmap] });
            } catch {
                // Some mobile browsers cannot transfer ImageBitmap from a worker.
                const resized =
                    scale === 1
                        ? pixels
                        : shrinkPixels(pixels, resizeWidth, resizeHeight);
                self.postMessage(resized, { transfer: [resized.data.buffer] });
            }
        } catch {
            self.postMessage(null);
        }
    },
    { once: true },
);

function shrinkPixels(source: ImageData, width: number, height: number) {
    const output = new ImageData(width, height);
    const inputPixels = new Uint32Array(source.data.buffer);
    const outputPixels = new Uint32Array(output.data.buffer);
    for (let y = 0; y < height; y++) {
        const row = Math.floor((y * source.height) / height) * source.width;
        for (let x = 0; x < width; x++) {
            outputPixels[y * width + x] =
                inputPixels[row + Math.floor((x * source.width) / width)];
        }
    }
    return output;
}
