import { ImageOff, X } from 'lucide-react';
import PhotoViewer from '@/components/photo-viewer';
import { type CSSProperties, useRef, useState } from 'react';
import { PhotoThumbnail } from '@/components/photo-upload-feedback';
import { Pencil } from 'lucide-react';

export function PostPhotoPreview({
    file,
    image,
    showImage,
    remove,
    edit,
}: {
    file: File;
    image?: Blob;
    showImage?: boolean;
    remove?: () => void;
    edit?: () => void;
}) {
    return (
        <li className="relative size-20 shrink-0 overflow-hidden rounded-lg">
            <PhotoThumbnail
                file={file}
                image={image}
                showImage={showImage}
                className="size-20"
            />
            {(edit || remove) && (
                <>
                    {edit && (
                        <button
                            type="button"
                            className="absolute bottom-1 left-1 grid size-8 place-items-center rounded-full bg-slate-950/85 text-white focus-visible:outline-2 focus-visible:-outline-offset-2"
                            aria-label="Edit photo"
                            title="Edit photo"
                            onClick={edit}
                        >
                            <Pencil size={16} aria-hidden="true" />
                        </button>
                    )}
                    {remove && (
                        <button
                            type="button"
                            className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-slate-950/85 text-white focus-visible:outline-2 focus-visible:-outline-offset-2"
                            aria-label={`Remove ${file.name}`}
                            title="Remove photo"
                            onClick={remove}
                        >
                            <X size={17} aria-hidden="true" />
                        </button>
                    )}
                </>
            )}
        </li>
    );
}

export type GalleryPhoto = {
    url: string;
    thumbnailUrl?: string | null;
    width?: number | null;
    height?: number | null;
};

function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(max, value));
}

function meanAspect(ratios: number[]) {
    return Math.exp(
        ratios.reduce((sum, ratio) => sum + Math.log(ratio), 0) / ratios.length,
    );
}

function GalleryTile({
    photo,
    index,
    remaining,
    open,
    onMeasure,
}: {
    photo: GalleryPhoto;
    index: number;
    remaining: number;
    open: (button: HTMLButtonElement) => void;
    onMeasure: (ratio: number) => void;
}) {
    const [failedSource, setFailedSource] = useState<string>();
    const source =
        photo.thumbnailUrl && failedSource !== photo.thumbnailUrl
            ? photo.thumbnailUrl
            : photo.url;

    return (
        <button
            type="button"
            className="post-gallery-tile relative grid min-h-0 min-w-0 cursor-zoom-in place-items-center overflow-hidden rounded-xl bg-current/5 focus-visible:-outline-offset-2"
            aria-label={
                remaining
                    ? `Open photo ${index + 1}, ${remaining} more photos`
                    : `Open photo ${index + 1}`
            }
            aria-haspopup="dialog"
            onClick={(event) => open(event.currentTarget)}
        >
            {failedSource === photo.url ? (
                <span className="myvibe-muted flex items-center gap-1 p-2 text-xs">
                    <ImageOff size={16} aria-hidden="true" />
                    Photo unavailable
                </span>
            ) : (
                <img
                    src={source}
                    alt=""
                    width={photo.width ?? undefined}
                    height={photo.height ?? undefined}
                    loading="lazy"
                    decoding="async"
                    className="size-full min-h-0 min-w-0 object-contain"
                    onError={() => setFailedSource(source)}
                    onLoad={(event) => {
                        if (photo.width && photo.height) return;
                        const { naturalWidth, naturalHeight } =
                            event.currentTarget;
                        if (naturalHeight)
                            onMeasure(naturalWidth / naturalHeight);
                    }}
                />
            )}
            {remaining > 0 && (
                <span
                    aria-hidden="true"
                    className="absolute inset-0 grid place-items-center bg-slate-950/65 text-2xl font-bold text-white"
                >
                    +{remaining}
                </span>
            )}
        </button>
    );
}

export function PostPhotos({
    photos,
    urls = [],
}: {
    photos?: GalleryPhoto[];
    urls?: string[];
}) {
    const entries = photos ?? urls.map((url): GalleryPhoto => ({ url }));
    const opener = useRef<HTMLButtonElement>(null);
    const [active, setActive] = useState<number | null>(null);
    const [measured, setMeasured] = useState<Record<string, number>>({});

    if (!entries.length) return null;

    const visible = entries.slice(0, 4);
    const ratios = visible.map(({ url, width, height }) =>
        width && height ? width / height : (measured[url] ?? 4 / 3),
    );
    const portraitRow =
        visible.length >= 3 && ratios.every((ratio) => ratio <= 1.1);
    const rowRatios = ratios.map((ratio) => clamp(ratio, 0.45, 1.1));
    const pair = meanAspect(ratios.slice(-2));
    const aspect =
        visible.length === 2
            ? 2 * clamp(pair, 0.62, 2.2)
            : visible.length === 3
              ? 1 /
                (1 / clamp(ratios[0], 0.9, 2.4) + 1 / (2 * clamp(pair, 0.7, 2)))
              : clamp(meanAspect(ratios), 0.77, 1.65);
    const style = {
        '--gallery-aspect': aspect,
        '--gallery-wide-aspect': clamp(meanAspect(ratios) * 1.35, 1.15, 2.25),
        '--gallery-single-aspect': ratios[0],
        '--gallery-row-aspect': rowRatios.reduce(
            (sum, ratio) => sum + ratio,
            0,
        ),
        '--gallery-row-columns': rowRatios
            .map((ratio) => `minmax(0, ${ratio}fr)`)
            .join(' '),
    } as CSSProperties;

    return (
        <>
            <div className="post-gallery-shell my-2">
                <div
                    className="post-gallery"
                    data-count={visible.length}
                    data-portrait-row={portraitRow || undefined}
                    style={style}
                >
                    {visible.map((photo, index) => (
                        <GalleryTile
                            key={photo.url}
                            photo={photo}
                            index={index}
                            remaining={
                                index === 3
                                    ? entries.length - visible.length
                                    : 0
                            }
                            onMeasure={(ratio) =>
                                setMeasured((current) => ({
                                    ...current,
                                    [photo.url]: ratio,
                                }))
                            }
                            open={(button) => {
                                opener.current = button;
                                setActive(index);
                            }}
                        />
                    ))}
                </div>
            </div>
            {active !== null && opener.current && (
                <PhotoViewer
                    opener={opener.current}
                    photo={entries[Math.min(active, entries.length - 1)]}
                    index={Math.min(active, entries.length - 1)}
                    total={entries.length}
                    onStep={(offset) =>
                        setActive(
                            (active + offset + entries.length) % entries.length,
                        )
                    }
                    onClose={() => setActive(null)}
                />
            )}
        </>
    );
}
