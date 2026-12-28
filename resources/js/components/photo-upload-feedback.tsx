import { ImageIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export function PhotoThumbnail({
    file,
    image = file,
    showImage = true,
    className,
}: {
    file: File;
    image?: Blob;
    showImage?: boolean;
    className?: string;
}) {
    const [preview, setPreview] = useState<{ image: Blob; url: string }>();
    const [failedUrl, setFailedUrl] = useState('');

    useEffect(() => {
        if (!showImage) return;
        const url = URL.createObjectURL(image);
        setPreview({ image, url });
        return () => URL.revokeObjectURL(url);
    }, [image, showImage]);

    return (
        <span
            className={cn(
                'relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-current/15 bg-current/5',
                className,
            )}
            title={file.name}
        >
            {showImage &&
            preview?.image === image &&
            preview.url !== failedUrl ? (
                <img
                    src={preview.url}
                    loading="lazy"
                    decoding="async"
                    alt={file.name}
                    className="absolute inset-0 size-full object-contain"
                    onError={() => setFailedUrl(preview.url)}
                />
            ) : (
                <ImageIcon size={18} role="img" aria-label={file.name} />
            )}
        </span>
    );
}

export function PhotoUploadFeedback({
    message,
    uploading,
    percentage,
}: {
    message?: string;
    uploading?: boolean;
    percentage?: number;
}) {
    if (!uploading && !message) return null;

    return (
        <span className="myvibe-muted flex min-h-6 min-w-0 items-center gap-2 text-xs">
            <span role="status">
                {uploading
                    ? percentage === 100
                        ? 'Saving…'
                        : 'Uploading…'
                    : message}
            </span>
            {uploading && (
                <progress
                    aria-label="Photo upload progress"
                    className="h-2 w-24 max-w-full accent-(--myvibe-focus-ring,#7354b8)"
                    value={percentage}
                    max={100}
                />
            )}
            {uploading && percentage !== undefined && (
                <span aria-hidden="true">{percentage}%</span>
            )}
        </span>
    );
}
