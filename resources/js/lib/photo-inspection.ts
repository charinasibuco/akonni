export const maxSourcePixels = 25_000_000;
export const maxSourceEdge = 8192;
export const maxSourceBytes = 50 * 1024 * 1024;
export const videoMessage =
    "Video uploads aren't supported yet. You can currently share photos in your posts.";
const headerLimit = 1024 * 1024;
const invalid = 'This image is damaged or incomplete. Choose a different file.';

export type PhotoInfo = {
    format: 'jpeg' | 'png' | 'gif' | 'webp' | 'heic';
    width: number;
    height: number;
    metadata: boolean;
    transparent: boolean;
};

function dimensions(
    format: PhotoInfo['format'],
    width: number,
    height: number,
    metadata = false,
    transparent = false,
): PhotoInfo {
    if (!width || !height) throw new Error(invalid);
    if (
        Math.max(width, height) > maxSourceEdge ||
        width * height > maxSourcePixels
    )
        throw new Error(
            `Choose a photo up to ${maxSourcePixels / 1_000_000} megapixels and ${maxSourceEdge} pixels per side.`,
        );
    return { format, width, height, metadata, transparent };
}

function jpeg(data: DataView): PhotoInfo {
    let offset = 2;
    let width = 0;
    let height = 0;
    let metadata = false;
    while (offset + 4 <= data.byteLength) {
        if (data.getUint8(offset++) !== 0xff) break;
        while (offset < data.byteLength && data.getUint8(offset) === 0xff)
            offset++;
        if (offset + 3 > data.byteLength) break;
        const marker = data.getUint8(offset++);
        const length = data.getUint16(offset);
        if (length < 2 || offset + length > data.byteLength) break;
        if (marker === 0xda) return dimensions('jpeg', width, height, metadata);
        if (marker === 0xe1 || marker === 0xed || marker === 0xfe)
            metadata = true;
        if (
            marker >= 0xc0 &&
            marker <= 0xcf &&
            ![0xc4, 0xc8, 0xcc].includes(marker)
        ) {
            if (length < 8 || width) break;
            height = data.getUint16(offset + 3);
            width = data.getUint16(offset + 5);
        }
        offset += length;
    }
    throw new Error(invalid);
}

async function* chunks(
    file: File,
    data: DataView,
    offset: number,
    png: boolean,
) {
    // Skip compressed payloads. Metadata and animation chunks can follow the image data.
    for (let count = 0; offset < file.size; count++) {
        if (count >= 4096 || offset + 8 > file.size) throw new Error(invalid);
        const header =
            offset + 8 <= data.byteLength
                ? new DataView(data.buffer, offset, 8)
                : new DataView(
                      await file.slice(offset, offset + 8).arrayBuffer(),
                  );
        const length = header.getUint32(png ? 0 : 4, !png);
        const type = header.getUint32(png ? 4 : 0);
        offset += length + (png ? 12 : 8 + (length % 2));
        if (offset > file.size) throw new Error(invalid);
        yield { type, length, end: offset };
    }
}

async function png(data: DataView, file: File): Promise<PhotoInfo> {
    if (
        data.byteLength < 33 ||
        data.getUint32(8) !== 13 ||
        data.getUint32(12) !== 0x49484452
    )
        throw new Error(invalid);
    let transparent = [4, 6].includes(data.getUint8(25));
    let metadata = false;
    let hasImage = false;
    for await (const { type, length, end } of chunks(file, data, 33, true)) {
        if (type === 0x6163544c || type === 0x6663544c)
            throw new Error(
                'Animated PNGs are not supported. Choose a still image.',
            );
        if (type === 0x49444154 && length) hasImage = true;
        if (
            type === 0x49454e44 &&
            hasImage &&
            length === 0 &&
            end === file.size
        )
            return dimensions(
                'png',
                data.getUint32(16),
                data.getUint32(20),
                metadata,
                transparent,
            );
        if (type === 0x74524e53) transparent = true;
        if ([0x65584966, 0x69545874, 0x74455874, 0x7a545874].includes(type))
            metadata = true;
    }
    throw new Error(invalid);
}

async function webp(data: DataView, file: File): Promise<PhotoInfo> {
    if (data.byteLength < 26 || data.getUint32(4, true) + 8 !== file.size)
        throw new Error(invalid);
    const type = data.getUint32(12);
    const length = data.getUint32(16, true);
    if (length + 20 > file.size) throw new Error(invalid);
    if (type === 0x56503858 && length === 10) {
        const flags = data.getUint8(20);
        if (flags & 2)
            throw new Error(
                'Animated WebP is not supported. Choose a still image.',
            );
        const edge = (offset: number) =>
            1 + (data.getUint32(offset, true) & 0xffffff);
        const result = dimensions(
            'webp',
            edge(24),
            edge(27),
            !!(flags & 12),
            !!(flags & 16),
        );
        let hasImage = false;
        for await (const chunk of chunks(file, data, 30, false)) {
            if (chunk.type === 0x414e494d || chunk.type === 0x414e4d46)
                throw new Error(
                    'Animated WebP is not supported. Choose a still image.',
                );
            if (chunk.type === 0x45584946 || chunk.type === 0x584d5020)
                result.metadata = true;
            if (chunk.type === 0x56503820 || chunk.type === 0x5650384c) {
                if (hasImage) throw new Error(invalid);
                hasImage = true;
            }
        }
        if (!hasImage) throw new Error(invalid);
        return result;
    }
    if (20 + length + (length % 2) !== file.size) throw new Error(invalid);
    if (
        type === 0x56503820 &&
        length >= 10 &&
        data.getUint32(23) >>> 8 === 0x9d012a
    )
        return dimensions(
            'webp',
            data.getUint16(26, true) & 0x3fff,
            data.getUint16(28, true) & 0x3fff,
        );
    if (type === 0x5650384c && length >= 5 && data.getUint8(20) === 0x2f) {
        const bits = data.getUint32(21, true);
        return dimensions(
            'webp',
            1 + (bits & 0x3fff),
            1 + ((bits >>> 14) & 0x3fff),
            false,
            !!(bits & 0x10000000),
        );
    }
    throw new Error(invalid);
}

export async function inspectPhoto(file: File): Promise<PhotoInfo> {
    if (file.size > maxSourceBytes)
        throw new Error(
            `Choose a photo up to ${maxSourceBytes / 1024 ** 2} MB.`,
        );
    if (file.size < 12) throw new Error(invalid);
    const data = new DataView(await file.slice(0, headerLimit).arrayBuffer());
    const signature = data.getUint32(0);
    if (data.getUint16(0) === 0xffd8) {
        if (
            new DataView(await file.slice(-2).arrayBuffer()).getUint16(0) !==
            0xffd9
        )
            throw new Error(invalid);
        return jpeg(data);
    }
    if (signature === 0x89504e47 && data.getUint32(4) === 0x0d0a1a0a)
        return png(data, file);
    if (signature === 0x52494646 && data.getUint32(8) === 0x57454250)
        return webp(data, file);
    if (
        signature === 0x47494638 &&
        [0x3761, 0x3961].includes(data.getUint16(4))
    ) {
        if (new Uint8Array(await file.slice(-1).arrayBuffer())[0] !== 0x3b)
            throw new Error(invalid);
        return dimensions(
            'gif',
            data.getUint16(6, true),
            data.getUint16(8, true),
        );
    }
    if (
        data.getUint32(4) === 0x66747970 &&
        data.getUint32(0) >= 16 &&
        data.getUint32(0) <= file.size
    ) {
        const end = Math.min(data.getUint32(0), data.byteLength, 256);
        const brands: number[] = [];
        for (let index = 8; index + 4 <= end; index += 4) {
            if (index !== 12) brands.push(data.getUint32(index));
        }
        if (
            brands.some((brand) =>
                [0x6d736631, 0x68657663, 0x68657678, 0x68656973].includes(
                    brand,
                ),
            )
        )
            throw new Error(
                'Animated HEIC photos are not supported. Choose a still image.',
            );
        if (
            brands.some((brand) =>
                [0x68656963, 0x68656978, 0x6d696631].includes(brand),
            )
        )
            return {
                format: 'heic',
                width: 0,
                height: 0,
                metadata: true,
                transparent: false,
            };
        if (
            brands.some((brand) =>
                [
                    0x69736f6d, 0x6d703431, 0x6d703432, 0x71742020, 0x61766331,
                ].includes(brand),
            )
        )
            throw new Error(videoMessage);
    }
    if (
        signature === 0x1a45dfa3 ||
        (signature === 0x52494646 && data.getUint32(8) === 0x41564920)
    )
        throw new Error(videoMessage);
    throw new Error('Choose a JPEG, PNG, WebP, HEIC or supported GIF image.');
}
