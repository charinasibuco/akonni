import type { GalleryPhoto } from '@/components/post-photos';

type StoredPhoto = {
    id: string;
    index: number;
    originalUrl: string;
    tileUrl: string | undefined;
};

export type EditPhoto = StoredPhoto | { id: string; file: File };

export function existingPostPhotos(post: {
    imageUrls: string[];
    photos?: GalleryPhoto[];
}): StoredPhoto[] {
    return post.imageUrls.map((originalUrl, index) => {
        const photo = post.photos?.[index];
        return {
            id: 'existing-' + index,
            index,
            originalUrl,
            tileUrl:
                photo?.url === originalUrl && photo.thumbnailUrl
                    ? photo.thumbnailUrl
                    : originalUrl,
        };
    });
}

export function fallbackPhotoTile(entries: EditPhoto[], failed: StoredPhoto) {
    return entries.map((entry) => {
        if (entry !== failed || !entry.tileUrl) return entry;
        return {
            ...entry,
            tileUrl:
                entry.tileUrl === entry.originalUrl
                    ? undefined
                    : entry.originalUrl,
        };
    });
}

export function submissionPhotos(entries: EditPhoto[]) {
    const kept = entries.filter((entry) => 'index' in entry);
    const additions = entries.filter((entry) => 'file' in entry);
    return {
        manage_images: true,
        keep_images: kept.map((entry) => entry.index),
        images: additions.map((entry) => entry.file),
        photo_order: entries.map((entry) =>
            'index' in entry
                ? kept.indexOf(entry)
                : kept.length + additions.indexOf(entry),
        ),
    };
}
