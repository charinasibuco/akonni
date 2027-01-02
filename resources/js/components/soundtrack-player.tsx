import { usePage } from '@inertiajs/react';
import { useMessageSound } from '@/hooks/use-message-sound';
import CompactAudioControls from '@/components/compact-audio-controls';
import { setAudioPlayback } from '@/lib/audio-controls';
import { Disc3, Music2, Move, Pause, Play, VolumeX, X } from 'lucide-react';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type RefObject,
} from 'react';
import { PollingContext } from '@/hooks/use-polling-activity';
import {
    discardSoundtrack,
    playbackAllowed,
    subscribePlaybackAccess,
} from '@/lib/history-privacy';
import { createPortal } from 'react-dom';
import { useFloatingVideo } from '@/hooks/use-floating-video';
import YouTubeSoundtrackFrame, {
    type YouTubeResumePosition,
} from '@/components/youtube-soundtrack-frame';

export type Track = {
    id: number;
    title: string;
    artist: string | null;
    url: string;
    youtubeId: string | null;
};

export type Soundtrack = {
    playlistId: number;
    trackId: number | null;
    tracks: Track[];
    repeat: boolean;
    volume: number;
    autoplay: boolean;
};

export const ProfileSoundtrackContext = createContext<{
    expanded: boolean;
    setExpanded: (expanded: boolean) => void;
}>({ expanded: false, setExpanded: () => {} });

type AudioSession = {
    index: number;
    seconds: number;
    volume: number;
    muted: boolean;
    play: boolean;
};

function initialAudioSession(song: Soundtrack, play: boolean): AudioSession {
    return {
        index: 0,
        seconds: 0,
        volume: song.volume / 100,
        muted: false,
        play,
    };
}

export function SoundtrackRecordGlyph({ size = 20 }: { size?: number }) {
    return (
        <>
            <Disc3 size={size} strokeWidth={1.5} aria-hidden="true" />
            <Music2
                size={Math.max(8, Math.round(size * 0.45))}
                className="profile-record-note"
                strokeWidth={2.5}
                aria-hidden="true"
            />
        </>
    );
}

function usePlaybackAccess() {
    const { sessionIssue } = useContext(PollingContext);
    const allowed = useSyncExternalStore(
        subscribePlaybackAccess,
        playbackAllowed,
        () => true,
    );
    return allowed && !sessionIssue;
}

function useSoundtrackAudio(enabled: boolean) {
    const audio = useRef<HTMLAudioElement>(null);
    useEffect(() => {
        const player = audio.current;
        return () => {
            // Account changes can detach the element before the history lock runs.
            if (player && !player.isConnected) discardSoundtrack(player);
        };
    }, [enabled]);
    return audio;
}

export function YouTubePlayer({
    id,
    title,
    autoplay = false,
    startOpened = false,
    compact = false,
    onPlaybackChange,
    resumePosition,
    onDismiss,
}: {
    id: string;
    title: string;
    autoplay?: boolean;
    startOpened?: boolean;
    compact?: boolean;
    onPlaybackChange?: (playing: boolean) => void;
    resumePosition?: YouTubeResumePosition;
    onDismiss?: () => void;
}) {
    const allowed = usePlaybackAccess();
    const [opened, setOpened] = useState(startOpened);
    const slot = useRef<HTMLDivElement>(null);
    const attempted = useRef(startOpened);
    const owner = useId();

    function openVideo() {
        if (!allowed || !playbackAllowed()) return;
        attempted.current = true;
        claimPlayback(owner);
        setOpened(true);
    }

    useEffect(() => {
        function stopForOtherPlayer(event: Event) {
            if (!playbackAllowed()) return;
            if (
                (event as CustomEvent<string | null>).detail !== owner &&
                attempted.current
            ) {
                setOpened(false);
                onDismiss?.();
            }
        }
        window.addEventListener('akonni:media-playback', stopForOtherPlayer);
        if (startOpened && allowed && playbackAllowed()) claimPlayback(owner);
        return () =>
            window.removeEventListener(
                'akonni:media-playback',
                stopForOtherPlayer,
            );
    }, [owner, startOpened, onDismiss, allowed]);

    useEffect(() => {
        const area = slot.current;
        if (
            !allowed ||
            !autoplay ||
            !area ||
            attempted.current ||
            typeof IntersectionObserver === 'undefined'
        )
            return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (
                    !entry ||
                    entry.intersectionRatio <= 0.5 ||
                    document.hidden ||
                    attempted.current
                )
                    return;
                observer.disconnect();
                openVideo();
            },
            { threshold: 0.51 },
        );
        function observeVisiblePage() {
            observer.disconnect();
            if (!document.hidden && area && !attempted.current)
                observer.observe(area);
        }
        observeVisiblePage();
        document.addEventListener('visibilitychange', observeVisiblePage);
        return () => {
            observer.disconnect();
            document.removeEventListener(
                'visibilitychange',
                observeVisiblePage,
            );
        };
    }, [autoplay, allowed]);
    if (!allowed) return null;
    return (
        <div
            className={
                compact ? 'grid min-w-0' : 'mt-2 grid min-w-0 grid-cols-1 gap-2'
            }
        >
            <div
                data-video-slot=""
                ref={slot}
                className={
                    compact
                        ? opened || autoplay
                            ? 'grid aspect-video min-h-[200px] w-full min-w-[200px] items-center'
                            : 'grid'
                        : autoplay || opened
                          ? 'grid aspect-video min-h-[200px] w-full min-w-[200px] grid-cols-1 items-center'
                          : 'grid'
                }
            >
                {opened && onPlaybackChange ? (
                    <YouTubeSoundtrackFrame
                        id={id}
                        title={title}
                        onPlaybackChange={onPlaybackChange}
                        resumePosition={resumePosition}
                    />
                ) : opened ? (
                    <iframe
                        className="size-full min-w-0"
                        title={title}
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        referrerPolicy="strict-origin-when-cross-origin"
                        src={
                            'https://www.youtube-nocookie.com/embed/' +
                            id +
                            '?autoplay=1&playsinline=1'
                        }
                    />
                ) : (
                    <button
                        type="button"
                        className="myvibe-primary rounded-xl px-3 py-2 text-sm font-bold"
                        onClick={openVideo}
                    >
                        Play on YouTube
                    </button>
                )}
            </div>
            {!compact && (
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                    {opened && !compact && (
                        <button
                            type="button"
                            className="underline"
                            onClick={() => setOpened(false)}
                        >
                            Close video
                        </button>
                    )}
                    <a
                        className="underline"
                        target="_blank"
                        rel="noopener noreferrer"
                        href={'https://www.youtube.com/watch?v=' + id}
                    >
                        Open YouTube ↗
                    </a>
                </div>
            )}
        </div>
    );
}

function claimPlayback(owner: string | null, current?: HTMLAudioElement) {
    document.querySelectorAll('audio').forEach((player) => {
        if (player !== current && !player.paused) player.pause();
    });
    window.dispatchEvent(
        new CustomEvent('akonni:media-playback', { detail: owner }),
    );
}

export function TrackPlayer({ track }: { track: Track }) {
    const allowed = usePlaybackAccess();
    const [failed, setFailed] = useState(false);
    const audio = useSoundtrackAudio(allowed && !track.youtubeId);
    if (!allowed) return null;
    if (track.youtubeId)
        return <YouTubePlayer id={track.youtubeId} title={track.title} />;
    return (
        <>
            <audio
                data-soundtrack=""
                ref={audio}
                controls
                preload="none"
                className="mt-1 w-full"
                src={track.url}
                aria-label={track.title}
                onPlay={(e) => {
                    if (!playbackAllowed()) e.currentTarget.pause();
                    else claimPlayback(null, e.currentTarget);
                }}
                onError={() => setFailed(true)}
            />
            {failed && <p role="alert">This audio could not be played.</p>}
        </>
    );
}

type DiskDragHandlers = ReturnType<typeof useFloatingVideo>['record'];

function SoundtrackDisk({
    label,
    playing,
    expanded,
    video = false,
    soundOff,
    onClick,
    drag,
}: {
    label: string;
    playing: boolean;
    expanded?: boolean;
    video?: boolean;
    soundOff: boolean;
    onClick: () => void;
    drag?: DiskDragHandlers;
}) {
    return (
        <button
            type="button"
            className="relative grid size-11 cursor-grab place-items-center rounded-full active:cursor-grabbing"
            aria-label={label}
            aria-disabled={soundOff || undefined}
            aria-expanded={expanded}
            aria-pressed={playing}
            title={expanded === undefined ? label : 'Drag to move'}
            onClick={onClick}
            {...drag}
        >
            <span
                className="profile-record profile-audio-record"
                data-playing={playing ? '' : undefined}
                aria-hidden="true"
            >
                <SoundtrackRecordGlyph size={29} />
            </span>
            <Move
                aria-hidden="true"
                size={16}
                className="soundtrack-move-icon"
            />
            <span
                aria-hidden="true"
                className="absolute right-0 bottom-0 grid size-4 place-items-center rounded-full bg-slate-950 text-white"
            >
                {soundOff ? (
                    <VolumeX size={11} />
                ) : (video ? expanded : playing) ? (
                    <Pause size={10} fill="currentColor" />
                ) : (
                    <Play size={10} fill="currentColor" />
                )}
            </span>
        </button>
    );
}

export default function SoundtrackPlayer({
    song,
    preview,
    label = 'Profile soundtrack',
    startOnMount = false,
    compact = false,
    onPlaybackChange,
    onPlaybackToggleReady,
    onCollapse,
    audioDrag,
    audioSession,
    resumePosition,
    onDismiss,
}: {
    song: Soundtrack;
    preview: boolean;
    label?: string;
    startOnMount?: boolean;
    compact?: boolean;
    onPlaybackChange?: (playing: boolean) => void;
    onPlaybackToggleReady?: (
        togglePlayback: ((play: boolean) => void) | null,
    ) => void;
    onCollapse?: () => void;
    audioDrag?: ReturnType<typeof useFloatingVideo>['audioFrame'];
    audioSession?: RefObject<AudioSession>;
    resumePosition?: YouTubeResumePosition;
    onDismiss?: () => void;
}) {
    const allowed = usePlaybackAccess();
    const viewer = usePage().props.auth.user;
    const { muted: soundOff, toggleSound } = useMessageSound(viewer?.id);
    const muted = !!viewer && soundOff;
    const localSession = useRef(
        initialAudioSession(song, (startOnMount || song.autoplay) && !preview),
    );
    const state = (audioSession ?? localSession).current;
    const [index, setIndex] = useState(state.index);
    const [failed, setFailed] = useState(false);
    const [autoplayBlocked, setAutoplayBlocked] = useState(false);
    const track = song.tracks[index] ?? song.tracks[0];
    const audio = useSoundtrackAudio(allowed && !track.youtubeId);
    const count = song.tracks.length;
    const floatingAudio = !!onPlaybackToggleReady;

    useLayoutEffect(() => {
        const player = audio.current;
        if (!player || !allowed || !playbackAllowed()) return;
        if (player.readyState === 0 && state.seconds > 0)
            player.currentTime = state.seconds;
        player.volume = state.volume;
        player.muted = muted || state.muted;
        let active = true;
        if (muted) player.pause();
        else if (state.play && player.paused)
            void player.play().catch(() => {
                if (active && playbackAllowed()) setAutoplayBlocked(true);
            });
        return () => {
            active = false;
        };
    }, [track.url, track.id, muted, allowed, state]);

    useEffect(() => {
        const player = audio.current;
        return () => player?.pause();
    }, [track.url, track.id]);

    function change(offset: number) {
        if (!allowed || !playbackAllowed()) return;
        state.play = true;
        setFailed(false);
        setAutoplayBlocked(false);
        state.index = (index + offset + count) % count;
        state.seconds = 0;
        setIndex(state.index);
    }

    function playbackChanged(isPlaying: boolean) {
        onPlaybackChange?.(isPlaying);
    }

    const toggleAudio = useCallback(
        (play: boolean) => {
            const player = audio.current;
            if (!player || !allowed || !playbackAllowed()) return;
            state.play = play;
            if (play && muted) {
                toggleSound();
                player.muted = state.muted;
            }
            if (play && player.error) {
                setFailed(false);
                player.load();
            }
            void setAudioPlayback(player, play)?.catch(() => {
                if (audio.current === player && playbackAllowed())
                    setAutoplayBlocked(true);
            });
        },
        [muted, toggleSound, allowed, state],
    );

    useEffect(() => {
        if (!allowed) return;
        onPlaybackToggleReady?.(toggleAudio);
        return () => onPlaybackToggleReady?.(null);
    }, [onPlaybackToggleReady, toggleAudio, allowed]);

    if (!allowed) return null;
    return (
        <section aria-label={label} className="myvibe-player min-w-0 text-sm">
            {!floatingAudio && (!compact || !track.youtubeId) && (
                <p
                    title={track.title}
                    className={
                        compact
                            ? 'truncate text-xs font-bold'
                            : 'mt-1 font-bold wrap-anywhere'
                    }
                >
                    {track.title}
                </p>
            )}
            {track.artist && !compact && (
                <p className="text-xs">{track.artist}</p>
            )}
            {track.youtubeId ? (
                muted ? (
                    <button
                        type="button"
                        className="myvibe-primary mt-2 rounded-lg px-3 py-2 text-sm font-bold"
                        onClick={toggleSound}
                    >
                        Turn sound on
                    </button>
                ) : (
                    <YouTubePlayer
                        key={track.id}
                        id={track.youtubeId}
                        title={track.title}
                        autoplay={song.autoplay && !preview}
                        startOpened={startOnMount && !preview}
                        compact={compact}
                        onPlaybackChange={onPlaybackChange}
                        resumePosition={resumePosition}
                        onDismiss={onDismiss}
                    />
                )
            ) : (
                <>
                    <audio
                        data-soundtrack=""
                        ref={audio}
                        controls={!floatingAudio}
                        preload="none"
                        aria-label={track.title}
                        className={
                            floatingAudio
                                ? 'hidden'
                                : compact
                                  ? 'h-9 w-full'
                                  : 'mt-2 h-10 w-full'
                        }
                        src={track.url}
                        loop={count === 1 && song.repeat}
                        onPlay={(e) => {
                            if (muted || !playbackAllowed()) {
                                e.currentTarget.pause();
                                return;
                            }
                            state.play = true;
                            claimPlayback(null, e.currentTarget);
                            setAutoplayBlocked(false);
                        }}
                        onPlaying={() => {
                            if (!muted && playbackAllowed())
                                playbackChanged(true);
                        }}
                        onWaiting={() => playbackChanged(false)}
                        onPause={(event) => {
                            if (
                                audio.current !== event.currentTarget ||
                                !playbackAllowed()
                            )
                                return;
                            if (
                                !muted &&
                                event.currentTarget.paused &&
                                !event.currentTarget.ended
                            )
                                state.play = false;
                            playbackChanged(false);
                        }}
                        onTimeUpdate={(event) => {
                            if (
                                audio.current === event.currentTarget &&
                                playbackAllowed()
                            )
                                state.seconds = event.currentTarget.currentTime;
                        }}
                        onError={() => {
                            setFailed(true);
                            playbackChanged(false);
                        }}
                        onVolumeChange={(e) => {
                            if (
                                audio.current !== e.currentTarget ||
                                !playbackAllowed()
                            )
                                return;
                            state.volume = e.currentTarget.volume;
                            if (muted && !e.currentTarget.muted)
                                e.currentTarget.muted = true;
                            if (!muted && floatingAudio)
                                state.muted = e.currentTarget.muted;
                        }}
                        onEnded={(event) => {
                            if (
                                muted ||
                                event.currentTarget !== audio.current ||
                                !playbackAllowed()
                            )
                                return;
                            playbackChanged(false);
                            if (index + 1 < count || song.repeat) change(1);
                            else state.play = false;
                        }}
                    />
                    {onCollapse && (
                        <CompactAudioControls
                            audio={audio}
                            title={track.title}
                            onPlayback={toggleAudio}
                            onCollapse={onCollapse}
                            drag={audioDrag}
                        />
                    )}
                    {failed && (
                        <p
                            role="alert"
                            className={
                                floatingAudio && !onCollapse
                                    ? 'sr-only'
                                    : undefined
                            }
                        >
                            Audio unavailable. Try another track.
                        </p>
                    )}
                    {muted && !floatingAudio && (
                        <button
                            type="button"
                            className="myvibe-primary mt-2 rounded-lg px-3 py-2 text-sm font-bold"
                            onClick={toggleSound}
                        >
                            Turn sound on
                        </button>
                    )}
                    {!muted && autoplayBlocked && !failed && (
                        <p
                            className={
                                floatingAudio && !onCollapse
                                    ? 'sr-only'
                                    : 'myvibe-muted mt-1 text-xs'
                            }
                        >
                            Tap play to start the soundtrack.
                        </p>
                    )}
                    {count > 1 && (!floatingAudio || onCollapse) && (
                        <div className="mt-1 flex items-center justify-between text-xs">
                            <button
                                type="button"
                                className="py-2 font-bold"
                                onClick={() => change(-1)}
                            >
                                Previous
                            </button>
                            <span>
                                {index + 1} / {count}
                            </span>
                            <button
                                type="button"
                                className="py-2 font-bold"
                                onClick={() => change(1)}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

export function ProfileSoundtrackDock({
    song,
    expanded,
    soundOff,
    manuallyOpened,
    hasPresence,
    onExpandedChange,
}: {
    song: Soundtrack;
    expanded: boolean;
    soundOff: boolean;
    manuallyOpened: boolean;
    hasPresence: boolean;
    onExpandedChange: (expanded: boolean) => void;
}) {
    const allowed = usePlaybackAccess();
    const [playing, setPlaying] = useState(false);
    const resumePosition = useRef<YouTubeResumePosition['current']>(null);
    const audioSession = useRef(initialAudioSession(song, song.autoplay));
    const audioToggle = useRef<((play: boolean) => void) | null>(null);
    const registerAudioToggle = useCallback(
        (togglePlayback: ((play: boolean) => void) | null) => {
            audioToggle.current = togglePlayback;
        },
        [],
    );

    const [host, setHost] = useState<HTMLElement | null>(null);
    const preferredSize = useRef({ width: 200, height: 200 });
    useEffect(() => {
        setHost(document.getElementById('profile-soundtrack-dock'));
    }, []);
    const video = song.tracks[0]?.youtubeId;
    const close = useCallback(() => {
        if (resumePosition.current) resumePosition.current.paused = false;
        setPlaying(false);
        onExpandedChange(false);
    }, [onExpandedChange]);
    const floating = useFloatingVideo(
        !!video && expanded,
        close,
        preferredSize,
        allowed ? host : null,
        video ? undefined : expanded,
        hasPresence,
    );

    if (!host || !allowed) return null;
    function toggleRecord() {
        if (soundOff || !playbackAllowed()) return;
        if (video) {
            if (expanded) close();
            else onExpandedChange(true);
            return;
        }
        audioToggle.current?.(!expanded);
        onExpandedChange(!expanded);
    }

    return createPortal(
        <aside
            ref={floating.disk}
            aria-label="Floating profile soundtrack"
            className="myvibe-panel profile-soundtrack-dock"
            data-collapsed={video && !expanded ? true : undefined}
            data-audio={!video || undefined}
            data-video={!!video || undefined}
            data-presence={hasPresence || undefined}
        >
            {video && expanded && (
                <aside
                    ref={floating.panel}
                    aria-label="Move YouTube player using the frame or arrow keys"
                    tabIndex={0}
                    className="profile-soundtrack-video-popup"
                    {...floating.frame}
                >
                    <button
                        type="button"
                        aria-label="Close YouTube player"
                        title="Close YouTube player"
                        className="video-corner top-0"
                        onClick={close}
                    >
                        <X size={16} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        aria-label="Resize YouTube player"
                        title="Drag to resize"
                        className="video-corner bottom-0 cursor-nwse-resize"
                        {...floating.resize}
                    >
                        <svg
                            viewBox="0 0 16 16"
                            width="14"
                            height="14"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            aria-hidden="true"
                        >
                            <path d="M3 13 13 3M8 13l5-5" />
                        </svg>
                    </button>
                    <SoundtrackPlayer
                        song={song}
                        preview={false}
                        compact
                        startOnMount={manuallyOpened}
                        onPlaybackChange={setPlaying}
                        resumePosition={resumePosition}
                        onDismiss={close}
                    />
                </aside>
            )}

            <SoundtrackDisk
                video={!!video}
                soundOff={soundOff}
                label={
                    soundOff
                        ? 'Sound off. Use the header Sound switch to enable playback.'
                        : video
                          ? expanded
                              ? 'Close YouTube soundtrack'
                              : 'Play YouTube soundtrack'
                          : expanded
                            ? 'Pause and hide audio controls'
                            : 'Open audio controls'
                }
                expanded={expanded}
                playing={!soundOff && playing}
                onClick={toggleRecord}
                drag={floating.record}
            />
            {!video && (
                <div
                    ref={floating.audioControls}
                    className="profile-audio-controls"
                    hidden={!expanded}
                >
                    <SoundtrackPlayer
                        song={song}
                        preview={false}
                        compact
                        onPlaybackChange={setPlaying}
                        onPlaybackToggleReady={registerAudioToggle}
                        audioDrag={floating.audioFrame}
                        audioSession={audioSession}
                        onCollapse={
                            expanded ? () => onExpandedChange(false) : undefined
                        }
                    />
                </div>
            )}
        </aside>,
        host,
    );
}
