import {
    Crop,
    Minus,
    Plus,
    SlidersHorizontal,
    Smile,
    Type,
    RotateCcw,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { useImageGesture } from '@/hooks/use-image-gesture';
import { clamp, type CropPosition, type Point } from '@/lib/image-crop';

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
const tools = [
    { id: 'crop', label: 'Crop', icon: Crop },
    { id: 'filters', label: 'Filters', icon: SlidersHorizontal },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'sticker', label: 'Sticker', icon: Smile },
] as const;
type Tool = (typeof tools)[number]['id'];
type Overlay = 'text' | 'sticker';
type OverlayBox = { x: number; y: number; width: number; height: number };
const initialCrop: CropPosition = { x: 50, y: 50, zoom: 1 };
const initialText = { x: 50, y: 80 };
const initialSticker = { x: 75, y: 25 };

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
    const stage = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const preview = useRef<HTMLCanvasElement>(null);
    const textHandle = useRef<HTMLButtonElement>(null);
    const stickerHandle = useRef<HTMLButtonElement>(null);
    const drag = useRef<{
        id: number;
        overlay: Overlay;
        start: Point;
        position: Point;
        width: number;
        height: number;
    } | null>(null);
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [area, setArea] = useState({ width: 0, height: 0 });
    const [tool, setTool] = useState<Tool>('crop');
    const [ratio, setRatio] = useState('original');
    const [crop, setCrop] = useState(initialCrop);
    const [filter, setFilter] = useState<keyof typeof filters>('Original');
    const [text, setText] = useState('');
    const [textColor, setTextColor] = useState('#ffffff');
    const [textPosition, setTextPosition] = useState(initialText);
    const [textSize, setTextSize] = useState(0.085);
    const [sticker, setSticker] = useState('');
    const [stickerPosition, setStickerPosition] = useState(initialSticker);
    const [stickerSize, setStickerSize] = useState(0.19);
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

    useEffect(() => {
        const element = stage.current;
        if (!element) return;
        const measure = () =>
            setArea({
                width: element.clientWidth,
                height: element.clientHeight,
            });
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        measure();
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const viewport = window.visualViewport;
        const element = dialog.current;
        if (!viewport || !element) return;
        function fitViewport() {
            if (viewport && element)
                element.style.maxHeight = `${viewport.height}px`;
        }
        fitViewport();
        viewport.addEventListener('resize', fitViewport);
        return () => viewport.removeEventListener('resize', fitViewport);
    }, []);

    const dimensions = {
        width: image?.naturalWidth ?? 0,
        height: image?.naturalHeight ?? 0,
    };
    const aspect =
        ratio === 'original'
            ? dimensions.width / (dimensions.height || 1) || 1
            : Number(ratio);
    const frameWidth = Math.min(area.width, area.height * aspect);
    const frameHeight = frameWidth / aspect;
    const gesture = useImageGesture({
        frame,
        crop,
        image: dimensions,
        disabled: saving || !image,
        onChange: setCrop,
    });

    function draw(canvas: HTMLCanvasElement, limit: number) {
        if (!image) return;
        const { width, height } = dimensions;
        const cropWidth = Math.min(width, height * aspect) / crop.zoom;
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
            ((width - cropWidth) * crop.x) / 100,
            ((height - cropHeight) * crop.y) / 100,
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

        const boxes: Partial<Record<Overlay, OverlayBox>> = {};
        function overlay(
            value: string,
            position: Point,
            size: number,
            bold: boolean,
            type: Overlay,
        ) {
            if (!context || !value.trim()) return;
            const fontSize = Math.max(1, unit * size);
            context.font = `${bold ? 'bold ' : ''}${fontSize}px sans-serif`;
            const boxWidth = Math.min(
                w * 0.92,
                context.measureText(value).width + fontSize * 0.15,
            );
            const boxHeight = Math.min(h, fontSize * 1.3);
            const left = ((w - boxWidth) * position.x) / 100;
            const top = ((h - boxHeight) * position.y) / 100;
            const x = left + boxWidth / 2;
            const y = top + boxHeight / 2;
            if (bold) {
                context.fillStyle = textColor;
                context.strokeStyle =
                    textColor.toLowerCase() === '#000000'
                        ? '#ffffff'
                        : '#222222';
                context.lineWidth = Math.max(1, unit * 0.006);
                context.strokeText(value, x, y, boxWidth - fontSize * 0.1);
            }
            context.fillText(value, x, y, boxWidth - fontSize * 0.1);
            boxes[type] = {
                x: (left / w) * 100,
                y: (top / h) * 100,
                width: (boxWidth / w) * 100,
                height: (boxHeight / h) * 100,
            };
        }
        overlay(sticker, stickerPosition, stickerSize, false, 'sticker');
        overlay(text, textPosition, textSize, true, 'text');
        return boxes;
    }

    useEffect(() => {
        if (!preview.current || !image) return;
        try {
            const boxes = draw(preview.current, 1000);
            for (const [type, handle] of [
                ['text', textHandle.current],
                ['sticker', stickerHandle.current],
            ] as const) {
                const box = boxes?.[type];
                if (!handle || !box) continue;
                Object.assign(handle.style, {
                    left: box.x + '%',
                    top: box.y + '%',
                    width: box.width + '%',
                    height: box.height + '%',
                });
            }
        } catch {
            setError('This photo could not be previewed.');
        }
    });

    function moveOverlay(type: Overlay, position: Point) {
        const next = {
            x: clamp(position.x, 0, 100),
            y: clamp(position.y, 0, 100),
        };
        if (type === 'text') setTextPosition(next);
        else setStickerPosition(next);
    }

    function overlayGesture(type: Overlay) {
        const position = type === 'text' ? textPosition : stickerPosition;
        return {
            onPointerDown(event: PointerEvent<HTMLButtonElement>) {
                event.stopPropagation();
                if (saving || event.button !== 0 || !frame.current) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                const bounds = frame.current.getBoundingClientRect();
                const handle = event.currentTarget.getBoundingClientRect();
                drag.current = {
                    id: event.pointerId,
                    overlay: type,
                    start: { x: event.clientX, y: event.clientY },
                    position,
                    width: Math.max(1, bounds.width - handle.width),
                    height: Math.max(1, bounds.height - handle.height),
                };
            },
            onPointerMove(event: PointerEvent<HTMLButtonElement>) {
                event.stopPropagation();
                const start = drag.current;
                if (
                    !start ||
                    start.id !== event.pointerId ||
                    start.overlay !== type
                )
                    return;
                moveOverlay(type, {
                    x:
                        start.position.x +
                        ((event.clientX - start.start.x) / start.width) * 100,
                    y:
                        start.position.y +
                        ((event.clientY - start.start.y) / start.height) * 100,
                });
            },
            onLostPointerCapture() {
                drag.current = null;
            },
            onPointerUp(event: PointerEvent<HTMLButtonElement>) {
                event.stopPropagation();
                const start = drag.current;
                if (
                    start?.id === event.pointerId &&
                    Math.hypot(
                        event.clientX - start.start.x,
                        event.clientY - start.start.y,
                    ) < 4
                ) {
                    setTool(type);
                }
                drag.current = null;
            },
            onPointerCancel(event: PointerEvent<HTMLButtonElement>) {
                event.stopPropagation();
                drag.current = null;
            },
        };
    }

    function adjustZoom(value: number) {
        setCrop((current) => ({ ...current, zoom: clamp(value, 1, 3) }));
    }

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
        setCrop(initialCrop);
        setFilter('Original');
        setText('');
        setTextColor('#ffffff');
        setTextPosition(initialText);
        setTextSize(0.085);
        setSticker('');
        setStickerPosition(initialSticker);
        setStickerSize(0.19);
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
            className="myvibe-panel fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden p-0 text-start backdrop:bg-black/70 sm:m-auto sm:h-[min(92dvh,48rem)] sm:w-[min(96vw,56rem)] sm:rounded-2xl"
        >
            <div className="flex h-full min-h-0 flex-col">
                <header className="flex shrink-0 items-center justify-between gap-2 px-3 py-2 sm:px-5">
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => dialog.current?.close()}
                        aria-label="Cancel edits"
                        title="Cancel"
                        className="myvibe-secondary grid size-10 place-items-center rounded-full"
                    >
                        <X size={20} />
                    </button>
                    <h2 className="text-base font-bold sm:text-lg">
                        Edit photo
                    </h2>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={reset}
                        aria-label="Reset edits"
                        title="Reset edits"
                        className="myvibe-secondary grid size-10 place-items-center rounded-full"
                    >
                        <RotateCcw size={19} />
                    </button>
                </header>
                <div className="relative min-h-0 flex-1 bg-slate-950">
                    <div
                        ref={stage}
                        className="absolute inset-y-3 right-14 left-3 grid place-items-center overflow-hidden sm:right-18 sm:left-4"
                    >
                        {image && frameWidth > 0 ? (
                            <div
                                ref={frame}
                                style={{
                                    width: frameWidth,
                                    height: frameHeight,
                                }}
                                className="relative cursor-grab touch-none select-none active:cursor-grabbing"
                                {...gesture}
                                tabIndex={0}
                                aria-label="Photo preview. Drag to move, pinch or scroll to zoom."
                                onKeyDown={(event) => {
                                    const steps: Record<string, Point> = {
                                        ArrowLeft: { x: -5, y: 0 },
                                        ArrowRight: { x: 5, y: 0 },
                                        ArrowUp: { x: 0, y: -5 },
                                        ArrowDown: { x: 0, y: 5 },
                                    };
                                    const step = steps[event.key];
                                    if (
                                        event.target !== event.currentTarget ||
                                        !step
                                    )
                                        return;
                                    event.preventDefault();
                                    setCrop((current) => ({
                                        ...current,
                                        x: clamp(current.x + step.x, 0, 100),
                                        y: clamp(current.y + step.y, 0, 100),
                                    }));
                                }}
                            >
                                <canvas
                                    ref={preview}
                                    aria-label="Edited photo preview"
                                    className="absolute inset-0 size-full"
                                />
                                {sticker && (
                                    <button
                                        ref={stickerHandle}
                                        type="button"
                                        {...overlayGesture('sticker')}
                                        aria-label="Drag sticker"
                                        title="Drag sticker"
                                        className={`absolute cursor-move touch-none rounded border outline-offset-2 select-none ${tool === 'sticker' ? 'border-dashed border-white' : 'border-transparent'}`}
                                        onKeyDown={(event) => {
                                            const step = {
                                                ArrowLeft: [-5, 0],
                                                ArrowRight: [5, 0],
                                                ArrowUp: [0, -5],
                                                ArrowDown: [0, 5],
                                            }[event.key];
                                            if (step) {
                                                event.preventDefault();
                                                moveOverlay('sticker', {
                                                    x:
                                                        stickerPosition.x +
                                                        step[0],
                                                    y:
                                                        stickerPosition.y +
                                                        step[1],
                                                });
                                            }
                                        }}
                                    />
                                )}
                                {text.trim() && (
                                    <button
                                        ref={textHandle}
                                        type="button"
                                        {...overlayGesture('text')}
                                        aria-label="Drag text overlay"
                                        title="Drag text overlay"
                                        className={`absolute cursor-move touch-none rounded border outline-offset-2 select-none ${tool === 'text' ? 'border-dashed border-white' : 'border-transparent'}`}
                                        onKeyDown={(event) => {
                                            const step = {
                                                ArrowLeft: [-5, 0],
                                                ArrowRight: [5, 0],
                                                ArrowUp: [0, -5],
                                                ArrowDown: [0, 5],
                                            }[event.key];
                                            if (step) {
                                                event.preventDefault();
                                                moveOverlay('text', {
                                                    x: textPosition.x + step[0],
                                                    y: textPosition.y + step[1],
                                                });
                                            }
                                        }}
                                    />
                                )}
                            </div>
                        ) : (
                            <p className="text-center text-sm text-white">
                                {error || 'Opening photo…'}
                            </p>
                        )}
                    </div>
                    <div
                        role="group"
                        aria-label="Photo editing tools"
                        className="absolute top-1/2 right-1.5 flex max-h-full -translate-y-1/2 flex-col gap-2 overflow-y-auto rounded-2xl bg-slate-800/90 p-1.5 text-white sm:right-3"
                    >
                        {tools.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                type="button"
                                disabled={!image || saving}
                                aria-pressed={tool === id}
                                title={label}
                                onClick={() => setTool(id)}
                                className={`grid size-10 shrink-0 place-items-center rounded-xl text-[0.6rem] leading-none font-semibold sm:size-12 ${tool === id ? 'bg-white text-slate-900' : 'hover:bg-white/15'}`}
                            >
                                <Icon size={20} aria-hidden="true" />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>
                </div>
                <div className="shrink-0 space-y-2 px-3 py-2 text-sm sm:px-5">
                    <fieldset
                        disabled={saving || !image}
                        className="max-h-[34dvh] min-h-28 min-w-0 overflow-y-auto"
                    >
                        {tool === 'crop' && (
                            <div className="space-y-2">
                                <p className="myvibe-muted text-xs">
                                    Drag the photo. Pinch or scroll to zoom.
                                </p>
                                <div
                                    className="flex gap-1 overflow-x-auto pb-1"
                                    aria-label="Crop ratio"
                                >
                                    {[
                                        ['original', 'Original'],
                                        ['1', 'Square'],
                                        [String(4 / 5), 'Portrait'],
                                        [String(4 / 3), 'Landscape'],
                                        [String(16 / 9), 'Wide'],
                                    ].map(([value, label]) => (
                                        <button
                                            key={value}
                                            type="button"
                                            aria-pressed={ratio === value}
                                            onClick={() => setRatio(value)}
                                            className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${ratio === value ? 'myvibe-primary' : 'myvibe-secondary'}`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            adjustZoom(crop.zoom - 0.15)
                                        }
                                        aria-label="Zoom out"
                                        className="myvibe-secondary grid size-9 place-items-center rounded-lg"
                                    >
                                        <Minus size={17} />
                                    </button>
                                    <input
                                        aria-label="Zoom"
                                        type="range"
                                        min="1"
                                        max="3"
                                        step="0.05"
                                        value={crop.zoom}
                                        onChange={(event) =>
                                            adjustZoom(
                                                event.currentTarget
                                                    .valueAsNumber,
                                            )
                                        }
                                        className="min-w-0 flex-1"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            adjustZoom(crop.zoom + 0.15)
                                        }
                                        aria-label="Zoom in"
                                        className="myvibe-secondary grid size-9 place-items-center rounded-lg"
                                    >
                                        <Plus size={17} />
                                    </button>
                                </div>
                            </div>
                        )}
                        {tool === 'filters' && (
                            <div
                                aria-label="Photo filters"
                                className="flex gap-2 overflow-x-auto pb-1"
                            >
                                {(
                                    Object.keys(
                                        filters,
                                    ) as (keyof typeof filters)[]
                                ).map((name) => (
                                    <button
                                        key={name}
                                        type="button"
                                        aria-pressed={filter === name}
                                        title={name}
                                        onClick={() => setFilter(name)}
                                        className={`grid w-16 shrink-0 gap-1 rounded-lg p-1 text-[0.65rem] leading-tight font-semibold ${filter === name ? 'myvibe-primary' : 'myvibe-secondary'}`}
                                    >
                                        <span className="relative block aspect-square overflow-hidden rounded-md">
                                            <img
                                                src={image?.src}
                                                alt=""
                                                draggable={false}
                                                className="absolute inset-0 size-full object-cover"
                                                style={{
                                                    filter: filters[name],
                                                }}
                                            />
                                        </span>
                                        {name}
                                    </button>
                                ))}
                            </div>
                        )}
                        {tool === 'text' && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <input
                                        aria-label="Photo text"
                                        placeholder="Type your text"
                                        maxLength={100}
                                        value={text}
                                        onChange={(event) =>
                                            setText(event.target.value)
                                        }
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter')
                                                event.preventDefault();
                                        }}
                                        className="min-w-0 flex-1 rounded-lg border p-2"
                                    />
                                    <input
                                        type="color"
                                        aria-label="Text colour"
                                        value={textColor}
                                        onChange={(event) =>
                                            setTextColor(event.target.value)
                                        }
                                        className="size-10 shrink-0 rounded-lg"
                                    />
                                    {text && (
                                        <button
                                            type="button"
                                            aria-label="Remove text"
                                            title="Remove text"
                                            onClick={() => setText('')}
                                            className="myvibe-secondary grid size-9 shrink-0 place-items-center rounded-lg"
                                        >
                                            <X size={18} />
                                        </button>
                                    )}
                                </div>
                                <label className="flex items-center gap-2 text-xs font-semibold">
                                    Text size{' '}
                                    <input
                                        type="range"
                                        min="0.045"
                                        max="0.16"
                                        step="0.005"
                                        value={textSize}
                                        onChange={(event) =>
                                            setTextSize(
                                                event.currentTarget
                                                    .valueAsNumber,
                                            )
                                        }
                                        className="min-w-0 flex-1"
                                    />
                                </label>
                                <p className="myvibe-muted text-xs">
                                    Drag the text directly on the photo.
                                </p>
                            </div>
                        )}
                        {tool === 'sticker' && (
                            <div className="space-y-2">
                                <div className="flex gap-1 overflow-x-auto pb-1">
                                    {stickers.map((item) => (
                                        <button
                                            key={item}
                                            type="button"
                                            aria-label={`Sticker ${item}`}
                                            aria-pressed={sticker === item}
                                            onClick={() =>
                                                setSticker(
                                                    sticker === item
                                                        ? ''
                                                        : item,
                                                )
                                            }
                                            className={`grid size-10 shrink-0 place-items-center rounded-lg text-xl ${sticker === item ? 'myvibe-primary' : 'myvibe-secondary'}`}
                                        >
                                            {item}
                                        </button>
                                    ))}
                                </div>
                                {sticker && (
                                    <label className="flex items-center gap-2 text-xs font-semibold">
                                        Sticker size{' '}
                                        <input
                                            type="range"
                                            min="0.1"
                                            max="0.35"
                                            step="0.01"
                                            value={stickerSize}
                                            onChange={(event) =>
                                                setStickerSize(
                                                    event.currentTarget
                                                        .valueAsNumber,
                                                )
                                            }
                                            className="min-w-0 flex-1"
                                        />
                                        <button
                                            type="button"
                                            aria-label="Remove sticker"
                                            title="Remove sticker"
                                            onClick={() => setSticker('')}
                                            className="myvibe-secondary grid size-8 place-items-center rounded-lg"
                                        >
                                            <X size={16} />
                                        </button>
                                    </label>
                                )}
                                <p className="myvibe-muted text-xs">
                                    Drag the sticker directly on the photo.
                                </p>
                            </div>
                        )}
                    </fieldset>
                    {error && (
                        <p role="alert" className="text-sm">
                            {error}
                        </p>
                    )}
                    <button
                        type="button"
                        disabled={!image || saving}
                        onClick={() => void save()}
                        className="myvibe-primary w-full rounded-full px-4 py-2.5 font-bold disabled:opacity-50"
                    >
                        {saving ? 'Saving…' : 'Apply edits'}
                    </button>
                </div>
            </div>
        </dialog>
    );
}
