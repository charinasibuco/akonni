import { useEffect, useRef } from 'react';

type YouTubePlayer = {
    getPlayerState: () => number;
    destroy: () => void;
};

type YouTubeApi = {
    Player: new (
        element: HTMLIFrameElement,
        options: {
            events: {
                onReady: (event: { target: YouTubePlayer }) => void;
                onStateChange: (event: { data: number }) => void;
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
}: {
    id: string;
    title: string;
    onPlaybackChange: (playing: boolean) => void;
}) {
    const host = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = host.current;
        if (!container) return;
        const iframe = document.createElement('iframe');
        iframe.title = title;
        iframe.className = 'size-full min-h-[200px] min-w-[200px]';
        iframe.allow =
            'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        const parameters = new URLSearchParams({
            autoplay: '1',
            playsinline: '1',
            enablejsapi: '1',
            origin: window.location.origin,
        });
        iframe.src =
            'https://www.youtube-nocookie.com/embed/' + id + '?' + parameters;
        container.appendChild(iframe);

        let active = true;
        let player: YouTubePlayer | undefined;
        function playback(playing: boolean) {
            if (active) onPlaybackChange(playing);
        }

        void loadYouTubeApi()
            .then((api) => {
                if (!active) return;
                player = new api.Player(iframe, {
                    events: {
                        onReady: ({ target }) =>
                            playback(target.getPlayerState() === 1),
                        onStateChange: ({ data }) => playback(data === 1),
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
            try {
                player?.destroy();
            } catch {
                // Removing the iframe also stops playback if the API is unavailable.
            } finally {
                iframe.remove();
                onPlaybackChange(false);
            }
        };
    }, [id, title, onPlaybackChange]);

    return <div ref={host} className="size-full min-h-[200px] min-w-0" />;
}
