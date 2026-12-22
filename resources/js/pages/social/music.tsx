import { Form, Link, usePage } from '@inertiajs/react';
import { ChevronDown, ChevronUp, ListMusic, Music2, Plus } from 'lucide-react';
import { useState } from 'react';
import {
    TrackPlayer,
    YouTubePlayer,
    type Track,
    type Soundtrack,
} from '@/components/soundtrack-player';
import { soundtrack as saveSoundtrack, tracks } from '@/routes/music';
import { destroy } from '@/routes/playlist-tracks';
import { store as createPlaylist } from '@/routes/playlists';
import { store as addTrack } from '@/routes/playlists/tracks';
import { show } from '@/routes/profiles';
import { useIsMobile } from '@/hooks/use-mobile';
import { Card, Field, SocialPage, Submit } from './ui';

type Playlist = {
    id: number;
    name: string;
    description: string | null;
    isPublic: boolean;
    tracks: Track[];
};
type Props = {
    playlists: Playlist[];
    soundtrack: Soundtrack | null;
    library: Record<string, string>;
    maxBytes: number;
};

const musicTabs = [
    { id: 'soundtrack', label: 'Soundtrack', icon: Music2 },
    { id: 'add', label: 'Add song', icon: Plus },
    { id: 'playlists', label: 'Playlists', icon: ListMusic },
] as const;

type MusicTab = (typeof musicTabs)[number]['id'];

function videoId(link: string) {
    try {
        const url = new URL(link);
        if (
            url.protocol !== 'https:' ||
            url.port ||
            url.username ||
            url.password
        )
            return null;
        let id: string | null = null;
        if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
        else if (
            [
                'youtube.com',
                'www.youtube.com',
                'm.youtube.com',
                'music.youtube.com',
            ].includes(url.hostname)
        ) {
            id =
                url.pathname === '/watch'
                    ? url.searchParams.get('v')
                    : (url.pathname.match(
                          /^\/(?:embed|shorts|live)\/([^/]+)$/,
                      )?.[1] ?? null);
        }
        return id && /^[\w-]{11}$/.test(id) ? id : null;
    } catch {
        return null;
    }
}

function Errors({ errors }: { errors: Record<string, string> }) {
    return Object.keys(errors).length ? (
        <p role="alert" className="text-sm font-bold">
            {Object.values(errors).join(' ')}
        </p>
    ) : null;
}

function AddSong({ playlists, library, maxBytes }: Props) {
    const [source, setSource] = useState('url');
    const [url, setUrl] = useState('');
    const [libraryId, setLibraryId] = useState(Object.keys(library)[0]);
    const [destination, setDestination] = useState('');
    const [tooLarge, setTooLarge] = useState(false);
    const [saved, setSaved] = useState(false);
    const playlist = playlists.find((p) => p.id === Number(destination));
    const youtube = videoId(url);
    return (
        <Card title="Add a song">
            <Form
                action={playlist ? addTrack(playlist.id) : tracks()}
                resetOnSuccess
                options={{ preserveScroll: true }}
                onChange={() => setSaved(false)}
                onSuccess={() => {
                    setSaved(true);
                    setUrl('');
                    setSource('url');
                    setDestination('');
                    setTooLarge(false);
                }}
                className="grid gap-3"
            >
                {({ processing, errors }) => (
                    <>
                        <label className="grid gap-1 text-sm font-bold">
                            Source
                            <select
                                className="rounded-xl border p-2"
                                value={source}
                                onChange={(e) => {
                                    setSource(e.target.value);
                                    setTooLarge(false);
                                }}
                            >
                                <option value="url">
                                    YouTube or direct audio link
                                </option>
                                <option value="audio">
                                    Upload MP3 (compact soundtrack)
                                </option>
                                <option value="library">AkonNi library</option>
                            </select>
                        </label>
                        {source === 'url' && (
                            <>
                                <Field
                                    label="YouTube or audio URL"
                                    name="url"
                                    required
                                    type="url"
                                    value={url}
                                    onChange={(
                                        e: React.ChangeEvent<HTMLInputElement>,
                                    ) => setUrl(e.target.value)}
                                    placeholder="https://youtu.be/…"
                                />
                                <p className="text-xs">
                                    Paste a YouTube video link or a direct HTTPS
                                    link to an MP3, OGG, WAV, M4A or AAC file.
                                </p>
                                {youtube && (
                                    <YouTubePlayer
                                        key={youtube}
                                        id={youtube}
                                        title="Preview video"
                                    />
                                )}
                            </>
                        )}
                        {source === 'audio' && (
                            <>
                                <Field
                                    label="MP3 file"
                                    type="file"
                                    accept=".mp3,audio/mpeg"
                                    name="audio"
                                    required
                                    onChange={(
                                        e: React.ChangeEvent<HTMLInputElement>,
                                    ) =>
                                        setTooLarge(
                                            (e.target.files?.[0]?.size ?? 0) >
                                                maxBytes,
                                        )
                                    }
                                />
                                <p className="text-xs">
                                    Up to{' '}
                                    {Number((maxBytes / 1048576).toFixed(1))}{' '}
                                    MB. Only upload music you have permission to
                                    share.
                                </p>
                                {tooLarge && (
                                    <p role="alert">
                                        This file exceeds the upload limit.
                                    </p>
                                )}
                            </>
                        )}
                        {source === 'library' && (
                            <>
                                <label className="grid gap-1 text-sm font-bold">
                                    Library song
                                    <select
                                        name="library"
                                        value={libraryId}
                                        className="rounded-xl border p-2"
                                        onChange={(e) =>
                                            setLibraryId(e.target.value)
                                        }
                                    >
                                        {Object.entries(library).map(
                                            ([id, title]) => (
                                                <option key={id} value={id}>
                                                    {title}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </label>
                                <TrackPlayer
                                    key={libraryId}
                                    track={{
                                        id: 0,
                                        title: library[libraryId],
                                        artist: null,
                                        url: '/audio/' + libraryId + '.wav',
                                        youtubeId: null,
                                    }}
                                />
                            </>
                        )}
                        <Field
                            key={source === 'library' ? libraryId : source}
                            label="Song title"
                            name="title"
                            required
                            maxLength={160}
                            defaultValue={
                                source === 'library' ? library[libraryId] : ''
                            }
                        />
                        <Field
                            label="Artist (optional)"
                            name="artist"
                            maxLength={120}
                        />
                        <label className="grid gap-1 text-sm font-bold">
                            Add to
                            <select
                                className="rounded-xl border p-2"
                                value={destination}
                                onChange={(e) => setDestination(e.target.value)}
                            >
                                <option value="">
                                    Profile Soundtrack (public)
                                </option>
                                {playlists
                                    .filter(
                                        (p) =>
                                            p.name !== 'Profile Soundtrack' ||
                                            !p.isPublic,
                                    )
                                    .map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} (
                                            {p.isPublic ? 'public' : 'private'})
                                        </option>
                                    ))}
                            </select>
                        </label>
                        {(!playlist || playlist.isPublic) && (
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    key={destination}
                                    name="use_as_song"
                                    type="checkbox"
                                    value="1"
                                    defaultChecked={!playlist}
                                />
                                Set as profile song
                            </label>
                        )}
                        <Errors errors={errors} />
                        <button
                            className="myvibe-primary rounded-xl px-4 py-2 font-bold disabled:opacity-50"
                            disabled={processing || tooLarge}
                        >
                            {processing ? 'Saving…' : 'Add song'}
                        </button>
                        {saved && <p role="status">Song added.</p>}
                    </>
                )}
            </Form>
        </Card>
    );
}

function Settings({ soundtrack, playlists }: Props) {
    const savedSelection = soundtrack
        ? soundtrack.playlistId + '-' + (soundtrack.trackId ?? '')
        : '';
    const [selection, setSelection] = useState(savedSelection);
    const [autoplay, setAutoplay] = useState(soundtrack?.autoplay ?? true);
    const [volume, setVolume] = useState(soundtrack?.volume ?? 35);
    const [playlistId, trackId] = selection.split('-');
    const track = playlists
        .find((p) => p.id === Number(playlistId))
        ?.tracks.find((t) => t.id === Number(trackId));
    return (
        <Form
            action={saveSoundtrack()}
            options={{ preserveScroll: true }}
            className="grid gap-3"
        >
            {({ errors, processing }) => (
                <>
                    <input
                        type="hidden"
                        name="playlist_id"
                        value={playlistId}
                    />
                    <input
                        type="hidden"
                        name="track_id"
                        value={trackId ?? ''}
                    />
                    <label className="grid gap-1 text-sm font-bold">
                        Profile song or playlist
                        <select
                            className="w-full rounded-xl border p-2"
                            value={selection}
                            onChange={(e) => {
                                const next = e.target.value;
                                setSelection(next);
                                setAutoplay(
                                    next === savedSelection
                                        ? (soundtrack?.autoplay ?? true)
                                        : true,
                                );
                            }}
                        >
                            <option value="">Off</option>
                            {playlists
                                .filter((p) => p.isPublic && p.tracks.length)
                                .map((p) => (
                                    <optgroup key={p.id} label={p.name}>
                                        {p.tracks.some((t) => !t.youtubeId) && (
                                            <option value={p.id + '-'}>
                                                {p.name} · All audio tracks
                                            </option>
                                        )}
                                        {p.tracks.map((t) => (
                                            <option
                                                key={t.id}
                                                value={p.id + '-' + t.id}
                                            >
                                                {t.title}
                                                {t.youtubeId
                                                    ? ' (YouTube)'
                                                    : ''}
                                            </option>
                                        ))}
                                    </optgroup>
                                ))}
                        </select>
                    </label>
                    {selection && (
                        <div className="grid min-w-0 gap-3 rounded-xl border border-current/15 p-3 md:border-0 md:p-0">
                            <h3 className="text-sm font-bold md:hidden">
                                Playback settings
                            </h3>
                            <div className="grid gap-1">
                                <input
                                    type="hidden"
                                    name="autoplay"
                                    value={autoplay ? '1' : '0'}
                                />
                                <label className="inline-flex w-fit cursor-pointer items-center gap-3 py-2 text-sm font-bold">
                                    <input
                                        className="peer sr-only"
                                        type="checkbox"
                                        role="switch"
                                        checked={autoplay}
                                        onChange={(event) =>
                                            setAutoplay(
                                                event.currentTarget.checked,
                                            )
                                        }
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="flex h-6 w-11 shrink-0 items-center rounded-full border border-current bg-transparent p-0.5 peer-checked:justify-end peer-checked:bg-(--myvibe-button-background) peer-checked:text-(--myvibe-button-text) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:size-4 after:rounded-full after:bg-current"
                                    />
                                    Autoplay when my profile opens
                                </label>
                                <p className="myvibe-muted text-xs leading-relaxed">
                                    {track?.youtubeId
                                        ? 'The compact floating video player opens automatically. Visitors can press play if their browser blocks autoplay. For a record-only soundtrack, choose an MP3 or direct audio file.'
                                        : 'Audio plays through the small floating record. Visitors can tap it to play if their browser blocks autoplay.'}
                                </p>
                            </div>
                            {!track?.youtubeId && (
                                <>
                                    <div className="grid min-w-0 gap-3 text-sm sm:flex sm:flex-wrap sm:gap-4">
                                        <label className="flex items-center gap-2">
                                            <input
                                                name="repeat"
                                                type="checkbox"
                                                defaultChecked={
                                                    soundtrack?.repeat
                                                }
                                                value="1"
                                            />{' '}
                                            Repeat
                                        </label>
                                        <label className="flex min-w-0 flex-wrap items-center gap-2">
                                            <span className="shrink-0">
                                                Volume {volume}%
                                            </span>
                                            <input
                                                name="volume"
                                                type="range"
                                                min="0"
                                                max="100"
                                                value={volume}
                                                className="min-w-0 flex-1 sm:flex-none"
                                                onChange={(e) =>
                                                    setVolume(
                                                        Number(e.target.value),
                                                    )
                                                }
                                            />
                                        </label>
                                    </div>
                                    <p className="myvibe-muted text-xs">
                                        Audio playlists skip YouTube videos.
                                    </p>
                                </>
                            )}
                        </div>
                    )}
                    <Errors errors={errors} />
                    <div className="flex items-center gap-3">
                        <button
                            className="myvibe-primary rounded-xl px-4 py-2 text-sm font-bold"
                            disabled={processing}
                        >
                            Save soundtrack
                        </button>
                    </div>
                </>
            )}
        </Form>
    );
}

function PlaylistCard({
    playlist,
    mobile,
}: {
    playlist: Playlist;
    mobile: boolean;
}) {
    const [expanded, setExpanded] = useState(false);
    const showTracks = !mobile || expanded;

    return (
        <Card
            title={playlist.name}
            action={
                mobile && playlist.tracks.length > 0 ? (
                    <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`music-playlist-${playlist.id}`}
                        onClick={() => setExpanded((open) => !open)}
                        className="myvibe-secondary inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold"
                    >
                        {expanded ? 'Hide songs' : 'Show songs'}
                        {expanded ? (
                            <ChevronUp size={15} aria-hidden="true" />
                        ) : (
                            <ChevronDown size={15} aria-hidden="true" />
                        )}
                    </button>
                ) : undefined
            }
        >
            <p className="myvibe-muted text-sm">
                {playlist.isPublic ? 'Public' : 'Private'}{' '}
                <span className="md:hidden">
                    · {playlist.tracks.length}{' '}
                    {playlist.tracks.length === 1 ? 'song' : 'songs'}
                </span>
                {playlist.description && (
                    <span className="block md:inline">
                        {' '}
                        {playlist.description}
                    </span>
                )}
            </p>
            <ol
                id={`music-playlist-${playlist.id}`}
                className={showTracks ? 'mt-3 grid min-w-0 gap-3' : 'hidden'}
            >
                {showTracks &&
                    playlist.tracks.map((track) => (
                        <li
                            className="myvibe-inset min-w-0 p-3 wrap-anywhere"
                            key={track.id}
                        >
                            <p className="font-bold">
                                {track.title}
                                {track.artist && ' · ' + track.artist}
                            </p>
                            <TrackPlayer track={track} />
                            <Form
                                action={destroy(track.id)}
                                options={{ preserveScroll: true }}
                                onBefore={() =>
                                    window.confirm(
                                        'Remove this song from the playlist?',
                                    )
                                }
                            >
                                <button className="mt-2 text-xs underline">
                                    Remove song
                                </button>
                            </Form>
                        </li>
                    ))}
            </ol>
        </Card>
    );
}

export default function Music(props: Props) {
    const { playlists, soundtrack } = props;
    const user = usePage().props.auth.user;
    const mobile = useIsMobile();
    const [activeTab, setActiveTab] = useState<MusicTab>('soundtrack');
    const [creatingPlaylist, setCreatingPlaylist] = useState(false);

    return (
        <SocialPage title="Your music">
            <div
                className="myvibe-panel grid grid-cols-3 gap-1 rounded-xl p-1! md:hidden"
                role="tablist"
                aria-label="Music sections"
                onKeyDown={(event) => {
                    if (
                        !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(
                            event.key,
                        )
                    )
                        return;
                    event.preventDefault();
                    const index = musicTabs.findIndex(
                        (tab) => tab.id === activeTab,
                    );
                    const next =
                        event.key === 'Home'
                            ? musicTabs[0]
                            : event.key === 'End'
                              ? musicTabs[musicTabs.length - 1]
                              : musicTabs[
                                    (index +
                                        (event.key === 'ArrowRight' ? 1 : -1) +
                                        musicTabs.length) %
                                        musicTabs.length
                                ];
                    setActiveTab(next.id);
                    event.currentTarget
                        .querySelector<HTMLButtonElement>(
                            `#music-tab-${next.id}`,
                        )
                        ?.focus();
                }}
            >
                {musicTabs.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        id={`music-tab-${id}`}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === id}
                        aria-controls={
                            id === 'soundtrack'
                                ? 'music-soundtrack-panel'
                                : 'music-library-panel'
                        }
                        tabIndex={activeTab === id ? 0 : -1}
                        onClick={() => setActiveTab(id)}
                        className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2.5 text-xs font-bold ${activeTab === id ? 'myvibe-primary' : 'myvibe-secondary'}`}
                    >
                        <Icon size={18} aria-hidden="true" />
                        {label}
                    </button>
                ))}
            </div>
            <section
                id="music-soundtrack-panel"
                role={mobile ? 'tabpanel' : undefined}
                aria-labelledby={mobile ? 'music-tab-soundtrack' : undefined}
                className={
                    activeTab === 'soundtrack'
                        ? 'block min-w-0'
                        : 'hidden min-w-0 md:block'
                }
            >
                <Card title="Profile soundtrack">
                    <p className="mb-3 text-sm">
                        {soundtrack
                            ? 'On your profile: ' +
                              (soundtrack.trackId
                                  ? (soundtrack.tracks[0]?.title ??
                                    'Selected song')
                                  : 'Audio playlist')
                            : 'Add a song or choose from a public playlist.'}{' '}
                        {typeof user?.username === 'string' && (
                            <Link
                                className="myvibe-link underline"
                                href={show(user.username)}
                            >
                                View profile
                            </Link>
                        )}
                    </p>
                    <Settings
                        key={JSON.stringify([
                            soundtrack?.playlistId,
                            soundtrack?.trackId,
                        ])}
                        {...props}
                    />
                </Card>
            </section>
            <section
                id="music-library-panel"
                role={mobile ? 'tabpanel' : undefined}
                aria-labelledby={mobile ? `music-tab-${activeTab}` : undefined}
                className={`${activeTab === 'soundtrack' ? 'hidden md:grid' : 'grid'} min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]`}
            >
                <div className="grid min-w-0 content-start gap-5">
                    <div
                        className={
                            activeTab === 'add'
                                ? 'min-w-0'
                                : 'hidden min-w-0 md:block'
                        }
                    >
                        <AddSong {...props} />
                    </div>
                    <div
                        className={
                            activeTab === 'playlists'
                                ? 'min-w-0'
                                : 'hidden min-w-0 md:block'
                        }
                    >
                        <div className="myvibe-panel mb-3 flex items-center justify-between gap-2 rounded-xl p-3 md:hidden">
                            <h2 className="text-base font-bold">
                                Your playlists
                            </h2>
                            <button
                                type="button"
                                aria-expanded={creatingPlaylist}
                                aria-controls="music-new-playlist"
                                onClick={() =>
                                    setCreatingPlaylist((open) => !open)
                                }
                                className="myvibe-secondary inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-xs font-bold"
                            >
                                {creatingPlaylist ? (
                                    <ChevronUp size={16} aria-hidden="true" />
                                ) : (
                                    <Plus size={16} aria-hidden="true" />
                                )}
                                {creatingPlaylist ? 'Close' : 'New playlist'}
                            </button>
                        </div>
                        <div
                            id="music-new-playlist"
                            className={
                                creatingPlaylist
                                    ? 'block min-w-0'
                                    : 'hidden min-w-0 md:block'
                            }
                        >
                            <Card title="New playlist">
                                <Form
                                    action={createPlaylist()}
                                    resetOnSuccess
                                    options={{ preserveScroll: true }}
                                    onSuccess={() => setCreatingPlaylist(false)}
                                    className="grid gap-3"
                                >
                                    {({ errors, processing }) => (
                                        <>
                                            <Field
                                                label="Playlist name"
                                                name="name"
                                                required
                                                maxLength={100}
                                            />
                                            <Field
                                                label="Description"
                                                name="description"
                                            />
                                            <label className="flex gap-2 text-sm">
                                                <input
                                                    type="hidden"
                                                    name="is_public"
                                                    value="0"
                                                />
                                                <input
                                                    type="checkbox"
                                                    name="is_public"
                                                    value="1"
                                                    defaultChecked
                                                />{' '}
                                                Show on my profile
                                            </label>
                                            <Errors errors={errors} />
                                            <Submit disabled={processing}>
                                                Create playlist
                                            </Submit>
                                        </>
                                    )}
                                </Form>
                            </Card>
                        </div>
                    </div>
                </div>
                <div
                    className={`${activeTab === 'playlists' ? 'grid' : 'hidden md:grid'} min-w-0 content-start gap-5`}
                >
                    {!playlists.length && (
                        <Card title="Playlists">
                            Your songs will appear here.
                        </Card>
                    )}
                    {playlists.map((playlist) => (
                        <PlaylistCard
                            key={playlist.id}
                            playlist={playlist}
                            mobile={mobile}
                        />
                    ))}
                </div>
            </section>
        </SocialPage>
    );
}
