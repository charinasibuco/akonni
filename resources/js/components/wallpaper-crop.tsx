import { photoAccept } from '@/lib/prepare-photo';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';
import type { PhotoPreparationState } from '@/hooks/use-photo-preparation';
import { useRef, useState } from 'react';
import { useImageGesture } from '@/hooks/use-image-gesture';
import type { ProfileThemeStyles } from '@/lib/profile-theme';

export default function WallpaperCrop({
    styles,
    onChange,
    onWallpaper,
    preparation,
}: {
    styles: ProfileThemeStyles;
    onChange: (styles: ProfileThemeStyles) => void;
    onWallpaper: (file: File | null) => void;
    preparation: PhotoPreparationState;
}) {
    const [phone, setPhone] = useState(
        () =>
            typeof window !== 'undefined' &&
            window.matchMedia('(max-width: 767px)').matches,
    );
    const x = phone ? 'wallpaper_mobile_x' : 'wallpaper_x';
    const y = phone ? 'wallpaper_mobile_y' : 'wallpaper_y';
    const zoom = phone ? 'wallpaper_mobile_zoom' : 'wallpaper_zoom';
    const position = `${styles[x]}% ${styles[y]}%`;
    const frame = useRef<HTMLDivElement>(null);
    const [image, setImage] = useState({ width: 0, height: 0, url: '' });
    const gesture = useImageGesture({
        frame,
        crop: { x: styles[x], y: styles[y], zoom: styles[zoom] / 100 },
        image,
        disabled: preparation.pending || image.url !== styles.wallpaper_url,
        onChange: (crop) =>
            onChange({
                ...styles,
                [x]: Math.round(crop.x),
                [y]: Math.round(crop.y),
                [zoom]: Math.round(crop.zoom * 100),
            }),
    });
    return (
        <div className="grid min-w-0 gap-2">
            <label className="relative cursor-pointer rounded-lg border border-current/30 p-2 text-center focus-within:ring-2 hover:bg-current/5">
                {styles.wallpaper_url ? 'Replace photo' : 'Upload a photo'}
                <input
                    type="file"
                    accept={photoAccept}
                    disabled={preparation.pending}
                    className="absolute inset-0 size-full cursor-pointer opacity-0!"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (!file) return;
                        setPhone(
                            window.matchMedia('(max-width: 767px)').matches,
                        );
                        onWallpaper(file);
                    }}
                />
            </label>
            <p className="text-xs leading-relaxed">
                JPG, PNG or WebP. Large photos are resized automatically. People
                who can view your profile can see the uploaded photo. Shared
                theme copies exclude it.
            </p>
            {preparation.pending && (
                <div className="flex items-center gap-2">
                    {preparation.previews.map(({ file, image }) => (
                        <PhotoThumbnail
                            key={file.name}
                            file={file}
                            image={image}
                        />
                    ))}
                    <PhotoUploadFeedback message={preparation.message} />
                </div>
            )}
            {preparation.error && <p role="alert">{preparation.error}</p>}
            {styles.wallpaper_url && (
                <fieldset className="grid min-w-0 gap-3 rounded-xl border border-current/20 p-3">
                    <legend className="px-1 text-sm font-bold">
                        Crop wallpaper
                    </legend>
                    <div className="myvibe-editor-tabs">
                        {[false, true].map((mobile) => (
                            <button
                                type="button"
                                key={String(mobile)}
                                aria-pressed={phone === mobile}
                                className="aria-pressed:bg-current/10 aria-pressed:underline"
                                onClick={() => setPhone(mobile)}
                            >
                                {mobile ? 'Phone' : 'Desktop'}
                            </button>
                        ))}
                    </div>
                    <div
                        ref={frame}
                        {...gesture}
                        className={
                            'relative mx-auto cursor-grab touch-none overflow-hidden rounded-md select-none active:cursor-grabbing ' +
                            (phone
                                ? 'aspect-[9/16] h-56'
                                : 'aspect-video w-full')
                        }
                    >
                        <img
                            alt="Wallpaper crop preview"
                            src={styles.wallpaper_url}
                            onLoad={(event) =>
                                setImage({
                                    width: event.currentTarget.naturalWidth,
                                    height: event.currentTarget.naturalHeight,
                                    url: styles.wallpaper_url ?? '',
                                })
                            }
                            draggable={false}
                            className="pointer-events-none absolute inset-0 size-full object-cover"
                            style={{
                                objectPosition: position,
                                transformOrigin: position,
                                transform: `scale(${styles[zoom] / 100})`,
                            }}
                        />
                    </div>
                    <p className="text-xs">
                        Drag the photo. Pinch or scroll to zoom. Adjust each
                        screen separately.
                    </p>
                    {([zoom, x, y] as const).map((key) => (
                        <label key={key}>
                            {key === zoom
                                ? 'Zoom'
                                : key === x
                                  ? 'Horizontal position'
                                  : 'Vertical position'}{' '}
                            · {styles[key]}%
                            <input
                                type="range"
                                min={key === zoom ? 100 : 0}
                                max={key === zoom ? 300 : 100}
                                value={styles[key]}
                                onChange={(event) =>
                                    onChange({
                                        ...styles,
                                        [key]: event.target.valueAsNumber,
                                    })
                                }
                            />
                        </label>
                    ))}
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                        <button
                            type="button"
                            className="underline"
                            onClick={() =>
                                onChange({
                                    ...styles,
                                    [x]: 50,
                                    [y]: 50,
                                    [zoom]: 100,
                                })
                            }
                        >
                            Reset crop
                        </button>
                        <button
                            type="button"
                            className="underline"
                            onClick={() => {
                                onWallpaper(null);
                            }}
                        >
                            Remove photo
                        </button>
                    </div>
                </fieldset>
            )}
        </div>
    );
}
