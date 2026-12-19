import { ImagePlus, Smile, X } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';

const emojis = [
    ['😀', 'Grinning face'],
    ['😂', 'Laughing face'],
    ['🥰', 'Smiling face with hearts'],
    ['😍', 'Heart eyes'],
    ['😮', 'Surprised face'],
    ['😢', 'Crying face'],
    ['❤️', 'Red heart'],
    ['💜', 'Purple heart'],
    ['👍', 'Thumbs up'],
    ['👏', 'Clapping hands'],
    ['✨', 'Sparkles'],
    ['🎉', 'Party popper'],
    ['🙌', 'Raised hands'],
    ['😊', 'Smiling face'],
    ['🙏', 'Folded hands'],
];

export function EmojiPicker({
    field,
    onChange,
}: {
    field: RefObject<HTMLTextAreaElement | null>;
    onChange: (value: string) => void;
}) {
    const picker = useRef<HTMLDetailsElement>(null);

    return (
        <details
            ref={picker}
            className="relative"
            onKeyDown={(event) => {
                if (event.key === 'Escape' && picker.current?.open) {
                    picker.current.open = false;
                    picker.current.querySelector('summary')?.focus();
                }
            }}
        >
            <summary
                aria-label="Add emoji"
                title="Add emoji"
                className="myvibe-secondary grid size-10 cursor-pointer list-none place-items-center rounded-lg [&::-webkit-details-marker]:hidden"
            >
                <Smile size={19} aria-hidden="true" />
            </summary>
            <div className="myvibe-panel absolute bottom-full left-0 z-10 mb-1 grid w-44 grid-cols-5 gap-1 rounded-xl border border-current/15 bg-(--myvibe-panel-color,white) p-2 shadow-lg">
                {emojis.map(([emoji, name]) => (
                    <button
                        key={emoji}
                        type="button"
                        aria-label={name}
                        title={name}
                        className="grid size-7 place-items-center rounded text-lg hover:bg-current/10"
                        onClick={() => {
                            const textarea = field.current;
                            if (!textarea) return;
                            const start = textarea.selectionStart;
                            const end = textarea.selectionEnd;
                            const next =
                                textarea.value.slice(0, start) +
                                emoji +
                                textarea.value.slice(end);
                            if (next.length > textarea.maxLength) return;
                            onChange(next);
                            if (picker.current) picker.current.open = false;
                            requestAnimationFrame(() => {
                                textarea.focus();
                                textarea.setSelectionRange(
                                    start + emoji.length,
                                    start + emoji.length,
                                );
                            });
                        }}
                    >
                        {emoji}
                    </button>
                ))}
            </div>
        </details>
    );
}

export function ImagePicker({
    file,
    onChange,
}: {
    file: File | null;
    onChange: (file: File | null) => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    const [thumbnail, setThumbnail] = useState<{
        file: File;
        url: string;
    } | null>(null);

    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        setThumbnail({ file, url });
        return () => URL.revokeObjectURL(url);
    }, [file]);

    return (
        <div className="flex min-w-0 items-center gap-1">
            <label
                className="myvibe-secondary grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg focus-within:outline-2 focus-within:outline-offset-2"
                title="Add JPG, PNG or WebP up to 2 MB"
            >
                <ImagePlus size={19} aria-hidden="true" />
                <input
                    ref={input}
                    className="sr-only"
                    aria-label="Add image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                        const nextFile = event.currentTarget.files?.[0];
                        if (nextFile) onChange(nextFile);
                        event.currentTarget.value = '';
                    }}
                />
            </label>
            {file && (
                <>
                    {thumbnail?.file === file && (
                        <img
                            src={thumbnail.url}
                            alt="Selected image preview"
                            className="size-12 shrink-0 rounded-lg border border-current/15 object-cover"
                        />
                    )}
                    <button
                        type="button"
                        className="grid size-8 shrink-0 place-items-center"
                        aria-label="Remove image"
                        title="Remove image"
                        onClick={() => {
                            if (input.current) input.current.value = '';
                            onChange(null);
                        }}
                    >
                        <X size={15} aria-hidden="true" />
                    </button>
                </>
            )}
        </div>
    );
}
