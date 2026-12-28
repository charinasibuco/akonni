export const maxPostPhotos = 10;
export const maxPostBytes = 6 * 1024 * 1024;
export type PostPhotoMode = 'post' | 'detail' | 'screenshot';

export type PhotoPolicy = {
    maxEdge: number;
    quality: number;
    preferredBytes: number;
    maxBytes: number;
    gifMaxBytes: number;
    preservePng: boolean;
};

const standard: PhotoPolicy = {
    maxEdge: 1920,
    quality: 85,
    preferredBytes: 400_000,
    maxBytes: 1_000_000,
    gifMaxBytes: 0,
    preservePng: false,
};
const detailed = {
    ...standard,
    maxEdge: 2048,
    quality: 90,
    preferredBytes: 600_000,
};
const attachment = { ...standard, maxEdge: 1600 };
const animated = { gifMaxBytes: 5 * 1024 * 1024 };

export const photoPolicies = {
    post: standard,
    album: { ...standard, ...animated },
    discussion: attachment,
    message: attachment,
    detail: detailed,
    screenshot: { ...detailed, maxEdge: 2560, preservePng: true },
    avatar: { ...detailed, ...animated, maxEdge: 1024 },
    avatarSource: { ...detailed, preservePng: true },
    cover: detailed,
    wallpaper: detailed,
    wallpaperMobile: { ...standard, maxEdge: 1280 },
    themeThumbnail: { ...standard, maxEdge: 480, preferredBytes: 60_000 },
} satisfies Record<string, PhotoPolicy>;

export type PhotoFeature = keyof typeof photoPolicies;

export function photoPolicy(
    feature: PhotoFeature,
    uploadLimit = Infinity,
): PhotoPolicy {
    const policy = photoPolicies[feature];
    const maxBytes = Math.min(policy.maxBytes, uploadLimit);
    if (!(maxBytes > 0))
        throw new Error('Photo uploads are unavailable right now.');
    return {
        ...policy,
        maxBytes,
        gifMaxBytes: Math.min(policy.gifMaxBytes, uploadLimit),
        preferredBytes: Math.min(policy.preferredBytes, maxBytes),
    };
}

export function scaledDimensions(
    width: number,
    height: number,
    maxEdge: number,
) {
    const scale = Math.min(1, maxEdge / Math.max(width, height));
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}
