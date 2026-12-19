import { usePage } from '@inertiajs/react';
import { Volume2, VolumeX } from 'lucide-react';
import { useMessageSound } from '@/hooks/use-message-sound';

export default function MessageSoundSwitch({
    compact = false,
}: {
    compact?: boolean;
}) {
    const { auth } = usePage().props;
    const { muted, toggleSound } = useMessageSound(auth.user?.id);
    const Icon = muted ? VolumeX : Volume2;
    return (
        <button
            type="button"
            role="switch"
            aria-checked={!muted}
            aria-label="Message sound"
            title={muted ? 'Turn message sound on' : 'Mute message sound'}
            onClick={toggleSound}
            className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 ${compact ? 'sound-compact' : 'w-full'}`}
        >
            <Icon size={18} aria-hidden />
            {!compact && <span className="mr-auto">Message sound</span>}
            <span
                aria-hidden
                className="relative inline-flex h-4 w-7 items-center rounded-full border border-current"
            >
                <span
                    className={`absolute size-2.5 rounded-full bg-current motion-safe:transition-transform ${muted ? 'translate-x-0.5 opacity-60' : 'translate-x-3.5'}`}
                />
            </span>
        </button>
    );
}
