import { useLayoutEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import PhotoViewer from '@/components/photo-viewer';
import {
    playbackAllowed,
    subscribePlaybackAccess,
} from '@/lib/history-privacy';
import {
    index as albumCovers,
    photos as albumPhotos,
} from '@/routes/profiles/albums';

type Photo = {
    id: number;
    caption: string | null;
    url: string;
    original?: string;
};
type Album = { id: number; name: string; photoCount: number; cover: string };
type Page<T> = { items: T[]; next: number | null };
export type AlbumPage = Page<Album>;

type Viewer = {
    opener: HTMLButtonElement;
    index: number;
    items: Photo[];
    total: number;
    pending?: boolean;
    message?: string;
};

function ProfileAlbum({
    album,
    username,
    viewerId,
}: {
    album: Album;
    username: string;
    viewerId: number;
}) {
    const [viewer, setViewer] = useState<Viewer | null>(null);
    const [unavailable, setUnavailable] = useState(false);
    const [error, setError] = useState(false);
    const [failedCover, setFailedCover] = useState(false);
    const request = useRef<AbortController | null>(null);
    useLayoutEffect(() => () => request.current?.abort(), []);

    function close() {
        request.current?.abort();
        request.current = null;
        setViewer(null);
    }

    async function loadPhotos(current: Viewer, after?: number) {
        if (request.current || !playbackAllowed()) return;
        const controller = new AbortController();
        request.current = controller;
        setViewer({ ...current, pending: true, message: 'Loading photos…' });
        try {
            const response = await fetch(
                albumPhotos.url(
                    { user: username, photoAlbum: album.id },
                    { query: { after } },
                ),
                {
                    signal: controller.signal,
                    headers: {
                        Accept: 'application/json',
                        'X-Akonni-History-User': String(viewerId),
                    },
                },
            );
            if (controller.signal.aborted || !playbackAllowed()) return;
            if ([401, 403, 404, 419].includes(response.status)) {
                close();
                setUnavailable(true);
                return;
            }
            if (!response.ok) throw new Error();
            const page: Page<Photo> = await response.json();
            if (controller.signal.aborted || !playbackAllowed()) return;
            const items = after
                ? [...current.items, ...page.items]
                : page.items;
            if (!items.length) {
                close();
                setUnavailable(true);
                return;
            }
            setViewer({
                opener: current.opener,
                items,
                index: after
                    ? Math.min(current.index + 1, items.length - 1)
                    : 0,
                total: page.next
                    ? Math.max(current.total, items.length + 1)
                    : items.length,
            });
        } catch {
            if (!controller.signal.aborted) {
                if (!after) {
                    close();
                    setError(true);
                } else {
                    setViewer({
                        ...current,
                        message:
                            'Couldn’t load more photos. Press Next to try again.',
                    });
                }
            }
        } finally {
            if (request.current === controller) request.current = null;
        }
    }

    function open(opener: HTMLButtonElement) {
        setError(false);
        void loadPhotos({
            opener,
            index: 0,
            items: [],
            total: album.photoCount,
        });
    }

    function step(offset: number) {
        if (!viewer || request.current || !playbackAllowed()) return;
        const index = viewer.index + offset;
        if (index < viewer.items.length) {
            setViewer({ ...viewer, index, message: undefined });
            return;
        }
        void loadPhotos(viewer, viewer.items.at(-1)!.id);
    }

    if (unavailable) return <p role="status">This album is unavailable.</p>;
    const label = `${album.photoCount} ${album.photoCount === 1 ? 'photo' : 'photos'}`;

    return (
        <section className="min-w-0">
            <button
                type="button"
                className="block aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl bg-current/5 focus-visible:outline-2 focus-visible:-outline-offset-2"
                aria-haspopup="dialog"
                aria-label={`View album ${album.name} (${label})`}
                onClick={(event) => open(event.currentTarget)}
            >
                {failedCover ? (
                    <span className="myvibe-muted flex items-center justify-center gap-1 text-xs">
                        <ImageOff size={16} aria-hidden="true" />
                        Photo unavailable
                    </span>
                ) : (
                    <img
                        src={album.cover}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                        onError={() => setFailedCover(true)}
                    />
                )}
            </button>
            <h3 className="mt-2 font-bold break-words">{album.name}</h3>
            <p className="myvibe-muted text-sm">{label}</p>
            {error && (
                <p role="status" className="text-sm">
                    Couldn’t open this album. Try again.
                </p>
            )}
            {viewer && (
                <PhotoViewer
                    opener={viewer.opener}
                    title={album.name}
                    photo={viewer.items[viewer.index]}
                    index={viewer.index}
                    total={viewer.total}
                    canPrevious={viewer.index > 0}
                    canNext={viewer.index + 1 < viewer.total}
                    pending={viewer.pending}
                    message={viewer.message}
                    onStep={step}
                    onClose={close}
                />
            )}
        </section>
    );
}

export default function ProfileAlbums({
    initial,
    username,
    viewerId,
}: {
    initial: AlbumPage;
    username: string;
    viewerId: number;
}) {
    const [page, setPage] = useState(initial);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const request = useRef<AbortController | null>(null);
    useLayoutEffect(() => {
        setPage(initial);
        setError(false);
        setLoading(false);
        function cancel() {
            request.current?.abort();
            request.current = null;
        }
        const unsubscribe = subscribePlaybackAccess(() => {
            if (!playbackAllowed()) lock();
        });
        function lock() {
            cancel();
            setLoading(false);
        }
        window.addEventListener('akonni:lock-private-page', lock);
        return () => {
            cancel();
            unsubscribe();
            window.removeEventListener('akonni:lock-private-page', lock);
        };
    }, [initial]);

    async function loadMore() {
        if (!page.next || request.current || !playbackAllowed()) return;
        const controller = new AbortController();
        request.current = controller;
        setLoading(true);
        setError(false);
        try {
            const response = await fetch(
                albumCovers.url(username, { query: { after: page.next } }),
                {
                    signal: controller.signal,
                    headers: {
                        Accept: 'application/json',
                        'X-Akonni-History-User': String(viewerId),
                    },
                },
            );
            if (controller.signal.aborted || !playbackAllowed()) return;
            if ([401, 403, 404, 419].includes(response.status)) {
                setPage({ items: [], next: null });
                return;
            }
            if (!response.ok) throw new Error();
            const more: AlbumPage = await response.json();
            if (controller.signal.aborted || !playbackAllowed()) return;
            setPage({ items: [...page.items, ...more.items], next: more.next });
        } catch {
            if (!controller.signal.aborted) setError(true);
        } finally {
            if (request.current === controller) {
                request.current = null;
                setLoading(false);
            }
        }
    }

    if (!page.items.length)
        return <p role="status">These albums are unavailable.</p>;

    return (
        <div id="profile-photos">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {page.items.map((album) => (
                    <ProfileAlbum
                        key={album.cover}
                        album={album}
                        username={username}
                        viewerId={viewerId}
                    />
                ))}
            </div>
            {page.next && (
                <button
                    className="myvibe-link mt-3 min-h-11 text-sm font-bold"
                    type="button"
                    disabled={loading}
                    onClick={loadMore}
                >
                    {loading
                        ? 'Loading albums…'
                        : page.items.length === initial.items.length
                          ? 'View all albums'
                          : 'View more albums'}
                </button>
            )}
            {error && (
                <p role="status">Couldn’t load more albums. Try again.</p>
            )}
        </div>
    );
}
