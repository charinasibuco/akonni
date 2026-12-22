import { useEffect, useRef, useState } from 'react';

const filters = {
    Original: 'none',
    Warm: 'sepia(0.35) saturate(1.25)',
    Cool: 'hue-rotate(15deg) saturate(0.85)',
    Vintage: 'sepia(0.65) contrast(0.9)',
    'Black and white': 'grayscale(1)',
    Vibrant: 'saturate(1.55) contrast(1.12)',
    Soft: 'brightness(1.12) contrast(0.85)',
};

const stickers = ['❤️', '✨', '🌸', '😍', '🎉', '⭐', '🦋', '🌈', '😎'];
const fieldClass = 'w-full rounded-lg border p-2 text-sm';

export default function PhotoEditor({
    source,
    onSave,
    onClose,
}: {
    source: File | string;
    onSave: (file: File) => void;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const preview = useRef<HTMLCanvasElement>(null);
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [ratio, setRatio] = useState('original');
    const [zoom, setZoom] = useState(1);
    const [cropX, setCropX] = useState(50);
    const [cropY, setCropY] = useState(50);
    const [filter, setFilter] = useState<keyof typeof filters>('Original');
    const [text, setText] = useState('');
    const [textColor, setTextColor] = useState('#ffffff');
    const [textY, setTextY] = useState(80);
    const [sticker, setSticker] = useState('');
    const [stickerX, setStickerX] = useState(75);
    const [stickerY, setStickerY] = useState(25);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        dialog.current?.showModal();
        const url =
            typeof source === 'string' ? source : URL.createObjectURL(source);
        const photo = new Image();
        photo.onload = () => setImage(photo);
        photo.onerror = () => setError('This photo could not be opened.');
        photo.src = url;
        return () => {
            photo.onload = null;
            photo.onerror = null;
            if (source instanceof File) URL.revokeObjectURL(url);
        };
    }, [source]);

    function draw(canvas: HTMLCanvasElement, limit: number) {
        if (!image) return;
        const width = image.naturalWidth;
        const height = image.naturalHeight;
        const aspect = ratio === 'original' ? width / height : Number(ratio);
        const cropWidth = Math.min(width, height * aspect) / zoom;
        const cropHeight = cropWidth / aspect;
        const scale = Math.min(1, limit / Math.max(cropWidth, cropHeight));
        canvas.width = Math.max(1, Math.round(cropWidth * scale));
        canvas.height = Math.max(1, Math.round(cropHeight * scale));
        const context = canvas.getContext('2d');
        if (!context)
            throw new Error('Your browser could not open the photo editor.');

        const w = canvas.width;
        const h = canvas.height;
        const unit = Math.min(w, h);
        context.filter = filters[filter];
        context.drawImage(
            image,
            ((width - cropWidth) * cropX) / 100,
            ((height - cropHeight) * cropY) / 100,
            cropWidth,
            cropHeight,
            0,
            0,
            w,
            h,
        );
        context.filter = 'none';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        if (sticker) {
            context.font = `${Math.max(1, unit * 0.19)}px sans-serif`;
            const margin = unit * 0.11;
            context.fillText(
                sticker,
                margin + ((w - 2 * margin) * stickerX) / 100,
                margin + ((h - 2 * margin) * stickerY) / 100,
            );
        }
        if (text.trim()) {
            context.font = `bold ${Math.max(1, unit * 0.085)}px sans-serif`;
            context.fillStyle = textColor;
            context.strokeStyle =
                textColor.toLowerCase() === '#000000' ? '#ffffff' : '#222222';
            context.lineWidth = Math.max(1, unit * 0.006);
            const y = unit * 0.07 + ((h - unit * 0.14) * textY) / 100;
            context.strokeText(text, w / 2, y, w * 0.9);
            context.fillText(text, w / 2, y, w * 0.9);
        }
    }

    useEffect(() => {
        if (!preview.current || !image) return;
        try {
            draw(preview.current, 800);
        } catch {
            setError('This photo could not be previewed.');
        }
    });

    async function save() {
        setSaving(true);
        setError('');
        try {
            const canvas = document.createElement('canvas');
            draw(canvas, 2400);
            const blob = await new Promise<Blob | null>((resolve) =>
                canvas.toBlob(resolve, 'image/webp', 0.92),
            );
            if (!blob) throw new Error('The edited photo could not be saved.');
            const extension = blob.type === 'image/webp' ? 'webp' : 'png';
            const name =
                source instanceof File
                    ? source.name.replace(/\.[^.]+$/, '')
                    : 'edited-photo';
            onSave(
                new File([blob], `${name}-edited.${extension}`, {
                    type: blob.type,
                }),
            );
        } catch {
            setError('The edited photo could not be saved. Please try again.');
            setSaving(false);
        }
    }

    function reset() {
        setRatio('original');
        setZoom(1);
        setCropX(50);
        setCropY(50);
        setFilter('Original');
        setText('');
        setTextColor('#ffffff');
        setTextY(80);
        setSticker('');
        setStickerX(75);
        setStickerY(25);
    }

    return (
        <dialog
            ref={dialog}
            onClose={(event) => {
                event.stopPropagation();
                onClose();
            }}
            onCancel={(event) => {
                event.stopPropagation();
                if (saving) event.preventDefault();
            }}
            aria-label="Photo editor"
            className="myvibe-panel m-auto max-h-[92dvh] w-[min(95vw,56rem)] overflow-auto rounded-2xl p-4 text-start backdrop:bg-black/60 sm:p-5"
        >
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Edit photo</h2>
                <button
                    type="button"
                    onClick={reset}
                    disabled={saving}
                    className="myvibe-secondary rounded-lg px-3 py-2 text-sm"
                >
                    Reset
                </button>
            </div>
            <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <div className="grid min-h-40 place-items-center rounded-xl bg-slate-950 p-2">
                    {image ? (
                        <canvas
                            ref={preview}
                            aria-label="Edited photo preview"
                            className="max-h-[45dvh] max-w-full object-contain"
                        />
                    ) : (
                        <p className="text-sm text-white">
                            {error || 'Opening photo…'}
                        </p>
                    )}
                </div>
                <div className="grid gap-3 text-sm">
                    <fieldset
                        disabled={saving}
                        className="grid gap-2 rounded-xl border p-3"
                    >
                        <legend className="px-1 font-bold">Crop</legend>
                        <label className="grid gap-1">
                            Aspect ratio
                            <select
                                className={fieldClass}
                                value={ratio}
                                onChange={(event) =>
                                    setRatio(event.target.value)
                                }
                            >
                                <option value="original">Original</option>
                                <option value="1">Square (1:1)</option>
                                <option value={4 / 5}>Portrait (4:5)</option>
                                <option value={4 / 3}>Landscape (4:3)</option>
                                <option value={16 / 9}>Wide (16:9)</option>
                            </select>
                        </label>
                        <label>
                            Zoom{' '}
                            <input
                                type="range"
                                min="1"
                                max="3"
                                step="0.05"
                                value={zoom}
                                onChange={(event) =>
                                    setZoom(Number(event.target.value))
                                }
                                className="w-full"
                            />
                        </label>
                        <label>
                            Horizontal position{' '}
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={cropX}
                                onChange={(event) =>
                                    setCropX(Number(event.target.value))
                                }
                                className="w-full"
                            />
                        </label>
                        <label>
                            Vertical position{' '}
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={cropY}
                                onChange={(event) =>
                                    setCropY(Number(event.target.value))
                                }
                                className="w-full"
                            />
                        </label>
                    </fieldset>
                    <label className="grid gap-1 font-semibold">
                        Filter
                        <select
                            disabled={saving}
                            value={filter}
                            onChange={(event) =>
                                setFilter(
                                    event.target.value as keyof typeof filters,
                                )
                            }
                            className={fieldClass}
                        >
                            {Object.keys(filters).map((name) => (
                                <option key={name}>{name}</option>
                            ))}
                        </select>
                    </label>
                    <fieldset
                        disabled={saving}
                        className="grid gap-2 rounded-xl border p-3"
                    >
                        <legend className="px-1 font-bold">Text overlay</legend>
                        <input
                            aria-label="Photo text"
                            placeholder="Add text"
                            maxLength={100}
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            className={fieldClass}
                        />
                        <label className="flex items-center gap-2">
                            Text colour{' '}
                            <input
                                type="color"
                                value={textColor}
                                onChange={(event) =>
                                    setTextColor(event.target.value)
                                }
                            />
                        </label>
                        <label>
                            Text position{' '}
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={textY}
                                onChange={(event) =>
                                    setTextY(Number(event.target.value))
                                }
                                className="w-full"
                            />
                        </label>
                    </fieldset>
                    <fieldset
                        disabled={saving}
                        className="grid gap-2 rounded-xl border p-3"
                    >
                        <legend className="px-1 font-bold">Sticker</legend>
                        <div className="flex flex-wrap gap-1">
                            {stickers.map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    aria-label={`Sticker ${item}`}
                                    aria-pressed={sticker === item}
                                    className={`rounded-lg border p-2 text-xl ${sticker === item ? 'myvibe-primary' : 'myvibe-secondary'}`}
                                    onClick={() =>
                                        setSticker(sticker === item ? '' : item)
                                    }
                                >
                                    {item}
                                </button>
                            ))}
                        </div>
                        {sticker && (
                            <>
                                <label>
                                    Sticker horizontal position{' '}
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={stickerX}
                                        onChange={(event) =>
                                            setStickerX(
                                                Number(event.target.value),
                                            )
                                        }
                                        className="w-full"
                                    />
                                </label>
                                <label>
                                    Sticker vertical position{' '}
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={stickerY}
                                        onChange={(event) =>
                                            setStickerY(
                                                Number(event.target.value),
                                            )
                                        }
                                        className="w-full"
                                    />
                                </label>
                            </>
                        )}
                    </fieldset>
                </div>
            </div>
            {error && (
                <p role="alert" className="mt-2 text-sm">
                    {error}
                </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => dialog.current?.close()}
                    className="myvibe-secondary rounded-lg px-4 py-2 font-semibold"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    disabled={!image || saving}
                    onClick={() => void save()}
                    className="myvibe-primary rounded-lg px-4 py-2 font-semibold disabled:opacity-50"
                >
                    {saving ? 'Saving…' : 'Apply edits'}
                </button>
            </div>
        </dialog>
    );
}
