import { ChevronDown, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { playbackTime, setListenerVolume } from '@/lib/audio-controls';
import type { useFloatingVideo } from '@/hooks/use-floating-video';

export default function CompactAudioControls({
    audio,
    title,
    onPlayback,
    onCollapse,
    drag,
}: {
    audio: RefObject<HTMLAudioElement | null>;
    title: string;
    onPlayback: (play: boolean) => void;
    onCollapse: () => void;
    drag?: ReturnType<typeof useFloatingVideo>['audioFrame'];
}) {
    const [position, setPosition] = useState(0);
    const [duration, setDuration] = useState(0);
    const [paused, setPaused] = useState(true);
    const [volume, setVolume] = useState(0);
    const [muted, setMuted] = useState(false);
    const [volumeOpen, setVolumeOpen] = useState(false);
    const speaker = useRef<HTMLButtonElement>(null);
    const slider = useRef<HTMLInputElement>(null);
    const touchedButton = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
        const player = audio.current;
        if (!player) return;
        function sync() {
            if (!player) return;
            setPosition(player.currentTime);
            setDuration(Number.isFinite(player.duration) ? player.duration : 0);
            setPaused(player.paused);
            setVolume(Math.round(player.volume * 100));
            setMuted(player.muted);
        }
        const events = [
            'timeupdate',
            'durationchange',
            'play',
            'pause',
            'ended',
            'volumechange',
            'emptied',
        ];
        sync();
        for (const event of events) player.addEventListener(event, sync);
        return () => {
            for (const event of events) player.removeEventListener(event, sync);
        };
    }, [audio]);

    useEffect(() => {
        if (!volumeOpen) return;
        function dismiss(event: MouseEvent) {
            if (
                event.target instanceof Node &&
                !speaker.current?.contains(event.target) &&
                !slider.current?.contains(event.target)
            ) {
                setVolumeOpen(false);
            }
        }
        function escape(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setVolumeOpen(false);
                speaker.current?.focus();
            }
        }
        // Wait for the tap so the panel cannot move out from under its button.
        document.addEventListener('click', dismiss, true);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('click', dismiss, true);
            document.removeEventListener('keydown', escape);
        };
    }, [volumeOpen]);

    const playbackLabel = paused ? 'Play' : 'Pause';
    const volumeLabel = !volumeOpen ? 'Show volume' : muted ? 'Unmute' : 'Mute';
    return (
        <>
            {volumeOpen && (
                <input
                    ref={slider}
                    type="range"
                    aria-label="Soundtrack volume"
                    min={0}
                    max={100}
                    value={volume}
                    className="myvibe-panel profile-volume-slider"
                    onChange={(event) => {
                        if (audio.current)
                            setListenerVolume(
                                audio.current,
                                event.currentTarget.valueAsNumber,
                            );
                    }}
                />
            )}
            <div
                className="myvibe-panel profile-audio-panel cursor-grab touch-none select-none active:cursor-grabbing"
                {...drag}
                onPointerDown={(event) => {
                    touchedButton.current = null;
                    drag?.onPointerDown(event);
                }}
                onPointerUp={(event) => {
                    drag?.onPointerUp();
                    // Like the disk, a tap directly after a drag can lose its native click.
                    if (
                        event.pointerType !== 'touch' ||
                        !(event.target instanceof Element)
                    )
                        return;
                    const button = event.target.closest('button');
                    if (!button) return;
                    const bounds = button.getBoundingClientRect();
                    if (
                        event.clientX < bounds.left ||
                        event.clientX > bounds.right ||
                        event.clientY < bounds.top ||
                        event.clientY > bounds.bottom
                    )
                        return;
                    touchedButton.current = button;
                    // Let the native click reach the button before collapsing the
                    // panel. Otherwise its compatibility click can hit the page below.
                    requestAnimationFrame(() => {
                        if (
                            touchedButton.current !== button ||
                            !button.isConnected
                        )
                            return;
                        touchedButton.current = null;
                        button.click();
                    });
                }}
                onClickCapture={(event) => {
                    if (
                        event.detail &&
                        touchedButton.current?.contains(event.target as Node)
                    ) {
                        touchedButton.current = null;
                    }
                }}
            >
                <div className="flex items-center gap-1">
                    <strong
                        className="min-w-0 flex-1 truncate text-xs"
                        title={title}
                        aria-label={`Move audio player using the title or arrow keys: ${title}`}
                        tabIndex={0}
                        onKeyDown={(event) => drag?.onKeyDown(event)}
                    >
                        {title}
                    </strong>
                    <button
                        type="button"
                        aria-label="Hide audio controls"
                        title="Hide audio controls"
                        className="grid size-8 shrink-0 place-items-center rounded-full"
                        onClick={onCollapse}
                    >
                        <ChevronDown size={18} aria-hidden="true" />
                    </button>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        className="myvibe-secondary grid size-10 shrink-0 place-items-center rounded-full"
                        aria-label={playbackLabel}
                        onClick={() => onPlayback(paused)}
                    >
                        {paused ? (
                            <Play size={16} aria-hidden="true" />
                        ) : (
                            <Pause size={16} aria-hidden="true" />
                        )}
                    </button>
                    <input
                        className="h-9 min-w-0 flex-1 cursor-pointer"
                        type="range"
                        aria-label="Seek soundtrack"
                        aria-valuetext={`${playbackTime(position)} of ${playbackTime(duration)}`}
                        min={0}
                        max={duration}
                        step="any"
                        value={Math.min(position, duration)}
                        disabled={!duration}
                        onChange={(event) => {
                            if (audio.current)
                                audio.current.currentTime =
                                    event.currentTarget.valueAsNumber;
                        }}
                    />
                    <span className="text-[11px] whitespace-nowrap tabular-nums">
                        {playbackTime(position)} / {playbackTime(duration)}
                    </span>
                    <button
                        ref={speaker}
                        type="button"
                        className="grid size-10 shrink-0 place-items-center rounded-full"
                        aria-label={volumeLabel}
                        title={volumeLabel}
                        aria-expanded={volumeOpen}
                        onClick={() => {
                            if (!volumeOpen) setVolumeOpen(true);
                            else if (audio.current)
                                audio.current.muted = !audio.current.muted;
                        }}
                    >
                        {muted || !volume ? (
                            <VolumeX size={18} aria-hidden="true" />
                        ) : (
                            <Volume2 size={18} aria-hidden="true" />
                        )}
                    </button>
                </div>
            </div>
        </>
    );
}
