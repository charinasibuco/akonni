import { useLayoutEffect, useRef, type RefObject } from 'react';

import { playbackAllowed } from '@/lib/history-privacy';

export type YouTubeResumePosition = RefObject<{
    id: string;
    seconds: number;
    paused?: boolean;
    volume?: number;
    muted?: boolean;
} | null>;

type YouTubePlayer = {
    setSize: (width: number, height: number) => void;
    getVolume: () => number;
    setVolume: (volume: number) => void;
    isMuted: () => boolean;
    mute: () => void;
    getPlayerState: () => number;
    getCurrentTime: () => number;
    destroy: () => void;
};

type YouTubeApi = {
    Player: new (
        element: HTMLIFrameElement,
        options: {
            events: {
                onReady: (event: { target: YouTubePlayer }) => void;
                onStateChange: (event: {
                    data: number;
                    target: YouTubePlayer;
                }) => void;
                onAutoplayBlocked: () => void;
                onError: () => void;
            };
        },
    ) => YouTubePlayer;
};

type YouTubeWindow = Window & {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
};

let apiLoading: Promise<YouTubeApi> | undefined;

function loadYouTubeApi(): Promise<YouTubeApi> {
    const browser = window as YouTubeWindow;
    if (browser.YT?.Player) return Promise.resolve(browser.YT);
    if (apiLoading) return apiLoading;

    apiLoading = new Promise((resolve, reject) => {
        const previous = browser.onYouTubeIframeAPIReady;
        const script = document.createElement('script');
        const timer = window.setTimeout(failed, 15000);

        function failed() {
            clearTimeout(timer);
            browser.onYouTubeIframeAPIReady = previous;
            script.remove();
            apiLoading = undefined;
            reject(new Error('YouTube playback status unavailable'));
        }

        browser.onYouTubeIframeAPIReady = () => {
            clearTimeout(timer);
            browser.onYouTubeIframeAPIReady = previous;
            previous?.();
            if (browser.YT?.Player) resolve(browser.YT);
            else failed();
        };
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = failed;
        document.head.appendChild(script);
    });

    return apiLoading;
}

/**
 * YouTube owns the iframe inside this host. Its supported player API reports
 * real playback state, while the native video controls remain available.
 */
export default function YouTubeSoundtrackFrame({
    id,
    title,
    onPlaybackChange,
    resumePosition,
}: {
    id: string;
    title: string;
    onPlaybackChange: (playing: boolean) => void;
    resumePosition?: YouTubeResumePosition;
}) {
    const host = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const container = host.current;
        if (!container || !playbackAllowed()) return;
        const iframe = document.createElement('iframe');
        const floating = container.closest('.profile-soundtrack-video-popup');
        const dimensions = () => ({
            width: Math.max(200, container.clientWidth),
            height: Math.max(200, container.clientHeight),
        });
        if (floating) {
            const { width, height } = dimensions();
            iframe.width = String(width);
            iframe.height = String(height);
        }
        iframe.title = title;
        iframe.className = 'size-full min-w-0';
        iframe.allow =
            'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        const saved = resumePosition?.current;
        const parameters = new URLSearchParams({
            autoplay: saved?.id === id && saved.paused ? '0' : '1',
            playsinline: '1',
            enablejsapi: '1',
            origin: window.location.origin,
        });
        if (saved?.id === id && saved.seconds >= 1) {
            parameters.set('start', String(Math.floor(saved.seconds)));
        }
        iframe.src =
            'https://www.youtube-nocookie.com/embed/' + id + '?' + parameters;
        container.appendChild(iframe);

        let active = true;
        let player: YouTubePlayer | undefined;
        let started = false;
        let resize: ResizeObserver | undefined;
        function playback(playing: boolean) {
            if (active && playbackAllowed()) onPlaybackChange(playing);
        }

        function remember(target: YouTubePlayer, state: number) {
            if (!resumePosition) return;
            if (state === 0) {
                resumePosition.current = {
                    id,
                    seconds: 0,
                    volume: target.getVolume(),
                    muted: target.isMuted(),
                };
                return;
            }
            if (state === 1) started = true;
            const seconds = target.getCurrentTime();
            if (
                Number.isFinite(seconds) &&
                seconds >= 0 &&
                (started || seconds > 0 || state === 2)
            ) {
                resumePosition.current = {
                    id,
                    seconds,
                    volume: target.getVolume(),
                    muted: target.isMuted(),
                    paused:
                        state === 2 ||
                        (state !== 1 && resumePosition.current?.paused),
                };
            }
        }

        function rememberCurrentPosition() {
            try {
                if (player && playbackAllowed())
                    remember(player, player.getPlayerState());
            } catch {
                // Keep the last known position if the player is unavailable.
            }
        }

        const progressTimer = resumePosition
            ? window.setInterval(rememberCurrentPosition, 1000)
            : undefined;

        void loadYouTubeApi()
            .then((api) => {
                if (!active || !playbackAllowed()) return;
                player = new api.Player(iframe, {
                    events: {
                        onReady: ({ target }) => {
                            if (!active || !playbackAllowed()) return;
                            if (floating && !resize) {
                                // Keep the API's dimensions in sync with the rendered
                                // slot, including changes made after player startup.
                                const fit = () => {
                                    if (!active || !playbackAllowed()) return;
                                    const { width, height } = dimensions();
                                    target.setSize(width, height);
                                };
                                fit();
                                resize = new ResizeObserver(fit);
                                resize.observe(container);
                            }
                            if (saved?.id === id) {
                                if (saved.volume !== undefined)
                                    target.setVolume(saved.volume);
                                if (saved.muted) target.mute();
                            }
                            const state = target.getPlayerState();
                            remember(target, state);
                            playback(state === 1);
                        },
                        onStateChange: ({ data, target }) => {
                            if (!active || !playbackAllowed()) return;
                            remember(target, data);
                            playback(data === 1);
                        },
                        onAutoplayBlocked: () => playback(false),
                        onError: () => playback(false),
                    },
                });
            })
            .catch(() => {
                // The embedded player's own Play button remains usable.
            });

        return () => {
            active = false;
            resize?.disconnect();
            window.clearInterval(progressTimer);
            rememberCurrentPosition();
            try {
                player?.destroy();
            } catch {
                // Removing the iframe also stops playback if the API is unavailable.
            } finally {
                iframe.remove();
                onPlaybackChange(false);
            }
        };
    }, [id, title, onPlaybackChange, resumePosition]);

    return <div ref={host} className="size-full min-w-0" />;
}
