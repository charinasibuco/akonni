import { Heart, Snowflake, Sparkle } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import type { BackgroundMotion } from '@/lib/profile-theme';

type Effect = Exclude<BackgroundMotion['motion_effect'], 'none'>;

// Gentle desktop count, base size in pixels, and seconds per cycle.
const particles: Record<Effect, [number, number, number]> = {
    'drifting-snow': [36, 5, 21],
    snowflakes: [21, 18, 16],
    'slow-rain': [38, 20, 3.8],
    'fast-rain': [45, 32, 1.35],
    petals: [24, 18, 14],
    hearts: [19, 17, 18],
    fireflies: [25, 5, 8],
    stars: [29, 13, 5],
    clouds: [5, 225, 65],
    leaves: [19, 23, 13],
    sparks: [24, 12, 6],
};

function Shape({ effect }: { effect: Effect }) {
    switch (effect) {
        case 'snowflakes':
            return <Snowflake />;
        case 'hearts':
            return <Heart fill="currentColor" />;
        case 'stars':
            return <Sparkle fill="currentColor" />;
        case 'leaves':
            return (
                <svg viewBox="0 0 24 24">
                    <path
                        fill="currentColor"
                        d="M3 19C0 7 11 5 21 2c-1 13-5 21-18 17"
                    />
                    <path
                        d="M1 22Q9 12 17 7M7 15l1-5m3 1 4 1"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        fill="none"
                        style={{ stroke: 'var(--myvibe-panel-color)' }}
                    />
                </svg>
            );
        case 'petals':
            return (
                <svg viewBox="0 0 24 24">
                    <path
                        fill="currentColor"
                        d="M4 20Q0 6 13 2q4-1 7 1l-2 5 5-1Q21 23 4 20Z"
                    />
                    <path
                        fill="white"
                        opacity=".45"
                        d="M5 19Q3 6 16 4Q8 10 5 19"
                    />
                </svg>
            );
        default:
            return null;
    }
}

function MotionLayer({
    effect,
    paused,
    motion,
}: {
    effect: Effect;
    paused: boolean;
    motion: BackgroundMotion;
}) {
    const [hidden, setHidden] = useState(false);
    const [small, setSmall] = useState(false);
    useEffect(() => {
        const mobile = window.matchMedia('(max-width: 767px)');
        const resize = () => setSmall(mobile.matches);
        const visibility = () => setHidden(document.hidden);
        resize();
        visibility();
        mobile.addEventListener('change', resize);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            mobile.removeEventListener('change', resize);
            document.removeEventListener('visibilitychange', visibility);
        };
    }, []);
    const [density, size, seconds] = particles[effect];
    const full = motion.motion_intensity === 'full';
    const count = Math.ceil(density * (full ? 1.65 : 1) * (small ? 0.48 : 1));
    const duration =
        seconds * { slow: 1.55, normal: 1, fast: 0.65 }[motion.motion_speed];
    return (
        <div
            className="profile-motion"
            data-effect={effect}
            data-paused={hidden || paused}
            data-speed={motion.motion_speed}
            data-intensity={motion.motion_intensity}
        >
            {Array.from({ length: count }, (_, i) => {
                // Stable positions and negative delays keep a paused scene populated.
                const x = (i * 0.618034 + 0.02) % 1;
                const y = (i * 0.414214 + 0.16) % 1;
                const scale = 0.6 + ((i * 0.529378 + 0.27) % 0.75);
                const period = duration * (0.78 + ((i * 0.324718) % 0.48));
                return (
                    <span
                        key={i}
                        style={
                            {
                                '--x': x * 100 + '%',
                                '--y': y * 100 + '%',
                                '--size': size * scale + 'px',
                                '--drift':
                                    (i % 2 === 0 ? 1 : -1) * (12 + 36 * scale) +
                                    'px',
                                '--alpha':
                                    (full ? 0.85 : 0.64) * Math.min(scale, 1),
                                animationDuration: period + 's',
                                animationDelay:
                                    -period * ((i * 0.56984 + 0.32) % 1) + 's',
                            } as CSSProperties
                        }
                    >
                        <Shape effect={effect} />
                    </span>
                );
            })}
        </div>
    );
}

export default function ProfileWallpaper({
    motion,
    paused,
}: {
    motion: BackgroundMotion;
    paused: boolean;
}) {
    const effect = motion.motion_effect;
    return (
        <div className="myvibe-wallpaper-frame" aria-hidden="true">
            <div className="myvibe-wallpaper-viewport">
                <div className="myvibe-wallpaper-image" />
                {effect !== 'none' && (
                    <MotionLayer
                        key={effect}
                        effect={effect}
                        motion={motion}
                        paused={paused}
                    />
                )}
            </div>
        </div>
    );
}
