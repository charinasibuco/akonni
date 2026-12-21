const mebibyte = 1024 * 1024;
export const photoAccept =
    'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';
export const photoAcceptWithGif = photoAccept + ',image/gif';

const formats: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/heic': 'heic',
    'image/heif': 'heif',
};

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
    return new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, type, quality);
    });
}

async function decodeHeic(file: File): Promise<ImageBitmap> {
    const worker = new Worker(
        new URL('./heic-decoder.worker.ts', import.meta.url),
        {
            type: 'module',
        },
    );
    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
        return await new Promise<ImageBitmap>((resolve, reject) => {
            const fail = () =>
                reject(
                    new Error(
                        'This HEIC photo could not be converted. Try a JPG or PNG copy.',
                    ),
                );
            worker.onmessage = ({ data }: MessageEvent<ImageBitmap | null>) => {
                if (data) resolve(data);
                else fail();
            };
            worker.onerror = fail;
            worker.onmessageerror = fail;
            timeout = setTimeout(fail, 45_000);
            worker.postMessage(file);
        });
    } finally {
        clearTimeout(timeout);
        worker.terminate();
    }
}

export async function preparePhoto(
    file: File,
    limit: number,
    allowGif = false,
): Promise<File> {
    if (limit <= 0) throw new Error('Photo uploads are unavailable right now.');
    const detectedType = file.type.toLowerCase();
    const type = ['image/jpg', 'image/pjpeg'].includes(detectedType)
        ? 'image/jpeg'
        : Object.hasOwn(formats, detectedType)
          ? detectedType
          : Object.keys(formats).find((format) =>
                file.name.toLowerCase().endsWith('.' + formats[format]),
            ) || (/\.jpeg$/i.test(file.name) ? 'image/jpeg' : '');
    if (!Object.hasOwn(formats, type) || (type === 'image/gif' && !allowGif)) {
        throw new Error(
            allowGif
                ? 'Choose a JPG, PNG, WebP or GIF image.'
                : 'Choose a JPG, PNG or WebP image.',
        );
    }
    if (type === 'image/gif') {
        if (file.size <= limit) return file;
        throw new Error(
            'This GIF is too large to upload with its animation. Try a smaller GIF or a JPG, PNG or WebP photo.',
        );
    }
    if (file.size > 50 * mebibyte) {
        throw new Error('Choose an original photo under 50 MB.');
    }

    const phoneFormat = type === 'image/heic' || type === 'image/heif';
    const url = URL.createObjectURL(
        type === file.type ? file : file.slice(0, file.size, type),
    );
    const image = new Image();
    const canvas = document.createElement('canvas');
    let decoded: ImageBitmap | undefined;
    try {
        const loaded = await new Promise<boolean>((resolve) => {
            image.onload = () => resolve(true);
            image.onerror = () => resolve(false);
            image.src = url;
        });
        if (!loaded) {
            if (!phoneFormat)
                throw new Error(
                    'This photo could not be opened. Try a different image.',
                );
            decoded = await decodeHeic(file);
        }
        const width = decoded?.width ?? image.naturalWidth;
        const height = decoded?.height ?? image.naturalHeight;
        if (
            !phoneFormat &&
            file.size <= limit &&
            Math.max(width, height) <= 8192
        )
            return file;

        const context = canvas.getContext('2d');
        if (!context)
            throw new Error('This browser could not resize the photo.');
        const outputType =
            type === 'image/png' || phoneFormat ? 'image/webp' : type;
        let scale = Math.min(
            1,
            8192 / Math.max(width, height),
            Math.sqrt(12_000_000 / (width * height)),
        );

        for (let attempt = 0; attempt < 9; attempt++, scale *= 0.8) {
            canvas.width = Math.max(1, Math.round(width * scale));
            canvas.height = Math.max(1, Math.round(height * scale));
            context.drawImage(
                decoded ?? image,
                0,
                0,
                canvas.width,
                canvas.height,
            );
            let best = await encode(canvas, outputType, 1);
            if (!best) continue;
            if (best.size > limit) {
                // Browsers without a WebP encoder return PNG and can resize it in the next pass.
                if (best.type === 'image/png') continue;
                let low = 0.78;
                let high = 1;
                best = await encode(canvas, outputType, low);
                if (!best || best.size > limit) continue;

                for (let step = 0; step < 5; step++) {
                    const quality = (low + high) / 2;
                    const candidate = await encode(canvas, outputType, quality);
                    if (candidate && candidate.size <= limit) {
                        best = candidate;
                        low = quality;
                    } else {
                        high = quality;
                    }
                }
            }
            return new File(
                [best],
                file.name.replace(/\.[^.]+$/, '') + '.' + formats[best.type],
                {
                    type: best.type,
                    lastModified: file.lastModified,
                },
            );
        }
        throw new Error(
            'This photo could not be made small enough. Try a smaller image.',
        );
    } finally {
        URL.revokeObjectURL(url);
        decoded?.close();
        image.src = '';
        canvas.width = canvas.height = 0;
    }
}

export async function preparePostPhotos(
    files: File[],
    limits: { attachment: number; postTotal: number },
): Promise<File[]> {
    const photos = [];
    for (const file of files) {
        photos.push(await preparePhoto(file, limits.attachment));
    }
    if (photos.reduce((sum, photo) => sum + photo.size, 0) <= limits.postTotal)
        return photos;

    let remaining = limits.postTotal;
    const bySize = photos
        .map((photo, index) => ({ photo, index }))
        .sort((a, b) => a.photo.size - b.photo.size);
    for (const [position, { photo, index }] of bySize.entries()) {
        const budget = Math.floor(remaining / (photos.length - position));
        if (photo.size > budget)
            photos[index] = await preparePhoto(files[index], budget);
        remaining -= photos[index].size;
    }
    return photos;
}
