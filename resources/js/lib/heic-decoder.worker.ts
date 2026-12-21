import initialize from 'libheif-js/libheif-wasm/libheif-bundle.mjs';

self.addEventListener(
    'message',
    async ({ data }: MessageEvent<File>) => {
        try {
            const { HeifDecoder } = await initialize();
            const images = new HeifDecoder().decode(
                new Uint8Array(await data.arrayBuffer()),
            );
            const primary =
                images.find((image) => image.is_primary()) ?? images[0];
            if (!primary) throw new Error('Missing HEIC image');

            const width = primary.get_width();
            const height = primary.get_height();
            if (width < 1 || height < 1 || width * height > 50_000_000) {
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
                8192 / Math.max(width, height),
                Math.sqrt(12_000_000 / (width * height)),
            );
            const bitmap = await createImageBitmap(pixels, {
                resizeWidth: Math.max(1, Math.round(width * scale)),
                resizeHeight: Math.max(1, Math.round(height * scale)),
                resizeQuality: 'high',
            });
            self.postMessage(bitmap, { transfer: [bitmap] });
        } catch {
            self.postMessage(null);
        }
    },
    { once: true },
);
