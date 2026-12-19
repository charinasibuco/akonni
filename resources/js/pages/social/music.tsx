import { Form, Link, usePage } from '@inertiajs/react';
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
                                <option value="audio">Upload MP3</option>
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
    const [selection, setSelection] = useState(
        soundtrack
            ? soundtrack.playlistId + '-' + (soundtrack.trackId ?? '')
            : '',
    );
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
                            onChange={(e) => setSelection(e.target.value)}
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
                    {selection &&
                        (track?.youtubeId ? (
                            <div className="grid gap-1">
                                <label className="inline-flex w-fit cursor-pointer items-center gap-3 py-2 text-sm font-bold">
                                    <input
                                        key={selection}
                                        className="peer sr-only"
                                        type="checkbox"
                                        role="switch"
                                        name="autoplay"
                                        value="1"
                                        defaultChecked={
                                            soundtrack?.trackId === track.id &&
                                            soundtrack.autoplay
                                        }
                                    />
                                    <span
                                        aria-hidden="true"
                                        className="flex h-6 w-11 items-center rounded-full border border-current bg-transparent p-0.5 peer-checked:justify-end peer-checked:bg-(--myvibe-button-background) peer-checked:text-(--myvibe-button-text) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:size-4 after:rounded-full after:bg-current"
                                    />
                                    Autoplay YouTube on my profile
                                </label>
                                <p className="text-xs">
                                    Start when the video is visible. If the
                                    browser blocks autoplay, visitors can press
                                    Play.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-wrap gap-4 text-sm">
                                    <label>
                                        <input
                                            name="autoplay"
                                            type="checkbox"
                                            defaultChecked={
                                                soundtrack?.autoplay
                                            }
                                            value="1"
                                        />{' '}
                                        Autoplay when allowed
                                    </label>
                                    <label>
                                        <input
                                            name="repeat"
                                            type="checkbox"
                                            defaultChecked={soundtrack?.repeat}
                                            value="1"
                                        />{' '}
                                        Repeat
                                    </label>
                                    <label className="flex items-center gap-2">
                                        Volume {volume}%{' '}
                                        <input
                                            name="volume"
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={volume}
                                            onChange={(e) =>
                                                setVolume(
                                                    Number(e.target.value),
                                                )
                                            }
                                        />
                                    </label>
                                </div>
                                <p className="text-xs">
                                    Audio playlists skip YouTube videos.
                                    Visitors can press play if autoplay is
                                    blocked.
                                </p>
                            </>
                        ))}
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

export default function Music(props: Props) {
    const { playlists, soundtrack } = props;
    const user = usePage().props.auth.user;
    return (
        <SocialPage title="Your music">
            <Card title="Profile soundtrack">
                <p className="mb-3 text-sm">
                    {soundtrack
                        ? 'On your profile: ' +
                          (soundtrack.trackId
                              ? soundtrack.tracks[0].title
                              : 'Audio playlist')
                        : 'Add a song below or choose from a public playlist.'}{' '}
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
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <div className="grid content-start gap-5">
                    <AddSong {...props} />
                    <Card title="New playlist">
                        <Form
                            action={createPlaylist()}
                            resetOnSuccess
                            options={{ preserveScroll: true }}
                            className="grid gap-3"
                        >
                            {({ errors }) => (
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
                                    <Submit>Create playlist</Submit>
                                </>
                            )}
                        </Form>
                    </Card>
                </div>
                <div className="grid content-start gap-5">
                    {!playlists.length && (
                        <Card title="Playlists">
                            Your songs will appear here.
                        </Card>
                    )}
                    {playlists.map((p) => (
                        <Card key={p.id} title={p.name}>
                            <p className="text-sm">
                                {p.isPublic ? 'Public' : 'Private'}{' '}
                                {p.description}
                            </p>
                            <ol className="mt-3 grid gap-3">
                                {p.tracks.map((t) => (
                                    <li className="myvibe-inset p-3" key={t.id}>
                                        <p className="font-bold">
                                            {t.title}
                                            {t.artist && ' · ' + t.artist}
                                        </p>
                                        <TrackPlayer track={t} />
                                        <Form
                                            action={destroy(t.id)}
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
                    ))}
                </div>
            </div>
        </SocialPage>
    );
}
