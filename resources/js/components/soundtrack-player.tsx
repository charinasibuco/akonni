import { usePage } from '@inertiajs/react';
import { useMessageSound } from '@/hooks/use-message-sound';
import { useEffect, useRef, useState } from 'react';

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

export function YouTubePlayer({
    id,
    title,
    autoplay = false,
    startOpened = false,
}: {
    id: string;
    title: string;
    autoplay?: boolean;
    startOpened?: boolean;
}) {
    const [opened, setOpened] = useState(startOpened);
    const slot = useRef<HTMLDivElement>(null);
    const attempted = useRef(startOpened);

    function openVideo() {
        attempted.current = true;
        pauseOtherAudio();
        setOpened(true);
    }

    useEffect(() => {
        const area = slot.current;
        if (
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
                if (
                    !Array.from(document.querySelectorAll('audio')).some(
                        (audio) => !audio.paused,
                    )
                ) {
                    openVideo();
                }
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
    }, [autoplay]);
    return (
        <div className="mt-2 grid min-w-0 grid-cols-1 gap-2">
            <div
                data-video-slot=""
                ref={slot}
                className={
                    autoplay || opened
                        ? 'grid aspect-video min-h-[200px] w-full min-w-0 grid-cols-1 items-center'
                        : 'grid'
                }
            >
                {opened ? (
                    <iframe
                        className="size-full min-h-[200px] min-w-0"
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
            <div className="flex flex-wrap justify-between gap-2 text-xs">
                {opened && (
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
        </div>
    );
}

function pauseOtherAudio(current?: HTMLAudioElement) {
    document.querySelectorAll('audio').forEach((player) => {
        if (player !== current && !player.paused) player.pause();
    });
}

export function TrackPlayer({ track }: { track: Track }) {
    const [failed, setFailed] = useState(false);
    if (track.youtubeId)
        return <YouTubePlayer id={track.youtubeId} title={track.title} />;
    return (
        <>
            <audio
                controls
                preload="none"
                className="mt-1 w-full"
                src={track.url}
                aria-label={track.title}
                onPlay={(e) => pauseOtherAudio(e.currentTarget)}
                onError={() => setFailed(true)}
            />
            {failed && <p role="alert">This audio could not be played.</p>}
        </>
    );
}

export default function SoundtrackPlayer({
    song,
    preview,
    startOnMount = false,
}: {
    song: Soundtrack;
    preview: boolean;
    startOnMount?: boolean;
}) {
    const viewer = usePage().props.auth.user;
    const { muted: soundOff } = useMessageSound(viewer?.id);
    const muted = !!viewer && soundOff;
    const [index, setIndex] = useState(0);
    const [failed, setFailed] = useState(false);
    const audio = useRef<HTMLAudioElement>(null);
    const track = song.tracks[index] ?? song.tracks[0];
    const count = song.tracks.length;
    const wantsPlayback = useRef((startOnMount || song.autoplay) && !preview);
    const volume = useRef(song.volume / 100);

    useEffect(() => {
        const player = audio.current;
        if (!player) return;
        player.volume = volume.current;
        player.muted = muted;
        if (wantsPlayback.current && !muted)
            void player.play().catch(() => {
                /* Native play control remains available. */
            });
        return () => player.pause();
    }, [track.url, track.id, muted]);

    function change(offset: number) {
        wantsPlayback.current = true;
        setFailed(false);
        setIndex((index + offset + count) % count);
    }

    return (
        <section
            aria-label="Profile soundtrack"
            className="myvibe-player min-w-0 text-sm"
        >
            <p className="mt-1 font-bold">{track.title}</p>
            {track.artist && <p className="text-xs">{track.artist}</p>}
            {track.youtubeId ? (
                muted ? (
                    <p className="myvibe-muted mt-2">
                        Turn sound on to play the soundtrack.
                    </p>
                ) : (
                    <YouTubePlayer
                        key={track.id}
                        id={track.youtubeId}
                        title={track.title}
                        autoplay={song.autoplay && !preview}
                        startOpened={startOnMount && !preview}
                    />
                )
            ) : (
                <>
                    <audio
                        ref={audio}
                        controls
                        preload="none"
                        aria-label={track.title}
                        className="mt-2 h-10 w-full"
                        src={track.url}
                        loop={count === 1 && song.repeat}
                        onPlay={(e) => pauseOtherAudio(e.currentTarget)}
                        onError={() => setFailed(true)}
                        onVolumeChange={(e) => {
                            volume.current = e.currentTarget.volume;
                            if (muted && !e.currentTarget.muted)
                                e.currentTarget.muted = true;
                        }}
                        onEnded={() => {
                            if (index + 1 < count || song.repeat) change(1);
                        }}
                    />
                    {failed && (
                        <p role="alert">
                            Audio unavailable. Try another track.
                        </p>
                    )}
                    {count > 1 && (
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
