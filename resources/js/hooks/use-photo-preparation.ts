import { usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

export function usePhotoPreparation() {
    const { photoLimits: limits } = usePage().props;
    const request = useRef(0);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState('');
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
    }

    async function prepare<T>(
        task: () => Promise<T>,
        apply: (result: T) => void,
        onSettled?: () => void,
    ) {
        const selected = ++request.current;
        setPending(true);
        setError('');
        try {
            const result = await task();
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
                onSettled?.();
            }
        }
    }
    return { pending, error, prepare, reset, limits };
}
