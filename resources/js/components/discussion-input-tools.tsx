import { ImagePlus, Smile, X } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { photoAccept, preparePhoto } from '@/lib/prepare-photo';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';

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
    onPreparing,
}: {
    file: File | null;
    onChange: (file: File | null) => void;
    onPreparing: (pending: boolean) => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    const photo = usePhotoPreparation();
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
                className="myvibe-secondary relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg focus-within:outline-2 focus-within:outline-offset-2"
                title="Add a JPG, PNG or WebP image"
            >
                <ImagePlus size={19} aria-hidden="true" />
                <input
                    ref={input}
                    className="absolute inset-0 size-full cursor-pointer opacity-0!"
                    aria-label="Add image"
                    type="file"
                    accept={photoAccept}
                    disabled={photo.pending}
                    onChange={(event) => {
                        const nextFile = event.currentTarget.files?.[0];
                        event.currentTarget.value = '';
                        if (!nextFile) return;
                        onPreparing(true);
                        void photo.prepare(
                            (report) =>
                                preparePhoto(
                                    nextFile,
                                    photo.limits.attachment,
                                    false,
                                    report,
                                ),
                            onChange,
                            {
                                files: [nextFile],
                                onSettled: () => onPreparing(false),
                            },
                        );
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
                        disabled={photo.pending}
                        onClick={() => {
                            if (input.current) input.current.value = '';
                            photo.reset();
                            onChange(null);
                        }}
                    >
                        <X size={15} aria-hidden="true" />
                    </button>
                </>
            )}
            {photo.previews.map(({ file, image }) => (
                <PhotoThumbnail key={file.name} file={file} image={image} />
            ))}
            {photo.pending && <PhotoUploadFeedback message={photo.message} />}
            {photo.error && (
                <span role="alert" className="text-xs">
                    {photo.error}
                </span>
            )}
        </div>
    );
}
