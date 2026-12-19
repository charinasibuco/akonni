import { useState } from 'react';
import type { ProfileThemeStyles } from '@/lib/profile-theme';

export default function WallpaperCrop({
    styles,
    onChange,
    onWallpaper,
}: {
    styles: ProfileThemeStyles;
    onChange: (styles: ProfileThemeStyles) => void;
    onWallpaper: (file: File | null) => void;
}) {
    const [phone, setPhone] = useState(
        () =>
            typeof window !== 'undefined' &&
            window.matchMedia('(max-width: 767px)').matches,
    );
    const [error, setError] = useState('');
    const x = phone ? 'wallpaper_mobile_x' : 'wallpaper_x';
    const y = phone ? 'wallpaper_mobile_y' : 'wallpaper_y';
    const zoom = phone ? 'wallpaper_mobile_zoom' : 'wallpaper_zoom';
    const position = `${styles[x]}% ${styles[y]}%`;
    return (
        <div className="grid min-w-0 gap-2">
            <label className="cursor-pointer rounded-lg border border-current/30 p-2 text-center focus-within:ring-2 hover:bg-current/5">
                {styles.wallpaper_url ? 'Replace photo' : 'Upload a photo'}
                <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (!file) return;
                        if (
                            !['image/jpeg', 'image/webp', 'image/png'].includes(
                                file.type,
                            ) ||
                            file.size > 2 * 1024 * 1024
                        ) {
                            setError(
                                'Choose a JPG, PNG or WebP file up to 2 MB.',
                            );
                            return;
                        }
                        setError('');
                        setPhone(
                            window.matchMedia('(max-width: 767px)').matches,
                        );
                        onWallpaper(file);
                    }}
                />
            </label>
            <p className="text-xs leading-relaxed">
                JPG, PNG or WebP up to 2 MB. People who can view your profile
                can see the original photo. Shared theme copies exclude it.
            </p>
            {error && <p role="alert">{error}</p>}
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
                        className={
                            'mx-auto overflow-hidden rounded-md ' +
                            (phone
                                ? 'aspect-[9/16] h-56'
                                : 'aspect-video w-full')
                        }
                    >
                        <img
                            alt="Wallpaper crop preview"
                            src={styles.wallpaper_url}
                            className="size-full object-cover"
                            style={{
                                objectPosition: position,
                                transformOrigin: position,
                                transform: `scale(${styles[zoom] / 100})`,
                            }}
                        />
                    </div>
                    <p className="text-xs">
                        Adjust each screen separately. Zoom in to move the photo
                        further. The edges adapt to the screen size.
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
                                setError('');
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
