import { usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { PhotoPreparationUpdate } from '@/lib/prepare-photo';

export type PhotoPreparationState = Pick<
    ReturnType<typeof usePhotoPreparation>,
    'pending' | 'error' | 'message' | 'previews'
>;

export function usePhotoPreparation() {
    const { photoLimits: limits } = usePage().props;
    const request = useRef(0);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [previews, setPreviews] = useState<{ file: File; image: Blob }[]>([]);
    useEffect(
        () => () => {
            request.current++;
        },
        [],
    );

    function reset() {
        request.current++;
        setPending(false);
        setError('');
        setPreviews([]);
    }

    async function prepare<T>(
        task: (report: (update: PhotoPreparationUpdate) => void) => Promise<T>,
        apply: (result: T) => void,
        options: { files?: File[]; onSettled?: () => void } = {},
    ) {
        const selected = ++request.current;
        setPending(true);
        setError('');
        setMessage('Preparing photo…');
        setPreviews(
            (options.files ?? []).map((file) => ({ file, image: file })),
        );
        try {
            const result = await task(({ message, preview }) => {
                if (selected !== request.current) return;
                setMessage(message);
                if (preview)
                    setPreviews((current) =>
                        current.map((item) =>
                            item.file === preview.file ? preview : item,
                        ),
                    );
            });
            if (selected === request.current) apply(result);
        } catch (failure) {
            if (selected === request.current)
                setError(
                    failure instanceof Error
                        ? failure.message
                        : 'Could not prepare this photo.',
                );
        } finally {
            if (selected === request.current) {
                setPending(false);
                setPreviews([]);
                options.onSettled?.();
            }
        }
    }
    return { pending, error, message, previews, prepare, reset, limits };
}
