import { useEffect, useState } from 'react';

const preference = '(prefers-reduced-motion: reduce)';

export function useProfileMotion() {
    const [paused, setPaused] = useState(
        () =>
            typeof window === 'undefined' ||
            window.matchMedia(preference).matches,
    );
    useEffect(() => {
        const media = window.matchMedia(preference);
        const change = () => setPaused(media.matches);
        media.addEventListener('change', change);
        return () => media.removeEventListener('change', change);
    }, []);
    return { paused, toggle: () => setPaused((current) => !current) };
}
