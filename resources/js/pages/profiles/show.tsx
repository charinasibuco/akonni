import ProfileBulletins, {
    type Bulletin,
} from '@/components/profile-bulletins';
import { PostPhotos, type GalleryPhoto } from '@/components/post-photos';
import MentionText from '@/components/mention-text';
import PostActions from '@/components/post-actions';
import MobileShortcutsSheet from '@/components/mobile-shortcuts-sheet';
import { Form, Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    Eye,
    ImagePlus,
    Megaphone,
    MessageSquareQuote,
    Music2,
    Users,
} from 'lucide-react';
import type { ProfileIdentity } from '@/components/profile-sidebar';
import ProfilePhotoUpload from '@/components/profile-photo-upload';
import SoundtrackPlayer, {
    ProfileSoundtrackDock,
    TrackPlayer,
    type Track,
    type Soundtrack,
} from '@/components/soundtrack-player';
import ProfileFriends, { type Presence } from '@/components/profile-friends';
import ProfileCover, { type Cover } from '@/components/profile-cover';
import PostDiscussion, { type Discussion } from '@/components/post-discussion';
import { DailyDoseMessage, type DailyDose } from '@/components/daily-dose';
import { index as albums } from '@/routes/albums';
import { index as friends } from '@/routes/friends';
import { index as music } from '@/routes/music';
import { Card, Person, PostForm, Submit } from '@/pages/social/ui';

type ProfileData = ProfileIdentity & {
    soundtrack: Soundtrack | null;
    bio: string | null;
    location: string | null;
    cover: Cover;
    isPrivate: boolean;
    posts: {
        id: number;
        focused: boolean;
        discussion: Discussion;
        canManage: boolean;
        imageUrls: string[];
        photos: GalleryPhoto[];
        visibility: string;
        kind: string;
        body: string;
        dailyDose: DailyDose | null;
        createdAt: string | null;
        author: { name: string; avatarUrl: string | null; username: string };
    }[];
    bulletins: Bulletin[];
    testimonials: {
        id: number;
        body: string;
        status: string;
        author: { name: string; avatarUrl: string | null; username: string };
    }[];
    albums: {
        id: number;
        name: string;
        description: string | null;
        visibility: string;
        photoCount: number;
        photos: { id: number; caption: string | null; url: string }[];
    }[];
    playlists: {
        id: number;
        name: string;
        description: string | null;
        tracks: Track[];
    }[];
};

export default function Profile({
    profile,
    coverImages,
    isOwner,
    isFriend,
    canLeaveTestimonial,
    visitors,
    featuredFriends,
    onlineFriends,
    recentFriends,
    presenceTime,
    previewing,
}: Partial<Presence> & {
    previewing: boolean;
    profile: ProfileData;
    coverImages: Record<string, string>;
    isOwner: boolean;
    isFriend: boolean;
    canLeaveTestimonial: boolean;
    visitors: {
        name: string;
        avatarUrl: string | null;
        username: string;
        visitedAt: string;
    }[];
    featuredFriends: {
        id: number;
        name: string;
        avatarUrl: string | null;
        username: string;
    }[];
}) {
    const [addingPhoto, setAddingPhoto] = useState(false);
    const focusedPostId = profile.posts.find((post) => post.focused)?.id;
    useEffect(() => {
        if (focusedPostId) {
            document.getElementById(`post-${focusedPostId}`)?.scrollIntoView({
                block: 'start',
            });
        }
    }, [focusedPostId]);
    const song = profile.soundtrack;
    const soundtrackKey = song
        ? `${profile.id}:${song.playlistId}:${song.trackId ?? 'playlist'}`
        : '';
    const [dockChoice, setDockChoice] = useState<{
        key: string;
        expanded: boolean;
    } | null>(null);
    const currentDockChoice =
        dockChoice?.key === soundtrackKey ? dockChoice : null;
    const videoSoundtrack = !!song?.tracks[0]?.youtubeId;
    const soundtrackExpanded =
        currentDockChoice?.expanded ?? (videoSoundtrack && !!song?.autoplay);
    function setSoundtrackExpanded(expanded: boolean) {
        setDockChoice({ key: soundtrackKey, expanded });
    }
    const playlists = profile.playlists
        .map((playlist) => {
            if (playlist.id !== song?.playlistId) return playlist;
            return {
                ...playlist,
                tracks: playlist.tracks.filter(
                    (track) =>
                        !song.tracks.some(
                            (featured) => featured.id === track.id,
                        ),
                ),
            };
        })
        .filter(
            (playlist) =>
                playlist.id !== song?.playlistId || playlist.tracks.length,
        );
    const [showSamples, setShowSamples] = useState(true);
    const samplePhotos =
        isOwner &&
        showSamples &&
        !profile.albums.some((album) => album.photos.length > 0);
    return (
        <>
            <Head title={profile.name} />
            <div className="myvibe-profile-main">
                <header id="profile-top" className="myvibe-profile-hero">
                    <ProfileCover
                        key={profile.id}
                        saved={profile.cover}
                        bio={profile.bio}
                        location={profile.location}
                        username={profile.username}
                        images={coverImages}
                        isOwner={isOwner}
                    />
                </header>
                <div className="myvibe-profile-body">
                    <div className="myvibe-profile-activity">
                        <div id="profile-updates" className="space-y-5">
                            {isOwner && (
                                <Card
                                    id="profile-composer"
                                    title="Share an update"
                                >
                                    <PostForm />
                                </Card>
                            )}
                            {isFriend && !isOwner && (
                                <Card title="Leave a shoutout">
                                    <Form
                                        action={`/members/${profile.username}/shoutouts`}
                                        method="post"
                                        className="grid gap-3"
                                    >
                                        <textarea
                                            name="body"
                                            maxLength={500}
                                            required
                                            placeholder="Leave a little love on their page…"
                                            className="min-h-20 rounded-xl border border-slate-200 p-3"
                                        />
                                        <Submit>Post shoutout</Submit>
                                    </Form>
                                </Card>
                            )}
                            {!previewing && (
                                <MobileShortcutsSheet
                                    title="Profile extras"
                                    items={[
                                        ...(isOwner || profile.bulletins.length
                                            ? [
                                                  {
                                                      label: 'Bulletins',
                                                      detail: profile.bulletins
                                                          .length
                                                          ? `${profile.bulletins.length} posted`
                                                          : 'Post a bulletin',
                                                      href: '#profile-bulletins',
                                                      icon: Megaphone,
                                                  },
                                              ]
                                            : []),
                                        ...(song || isOwner
                                            ? [
                                                  {
                                                      label: 'Profile soundtrack',
                                                      detail:
                                                          song?.tracks[0]
                                                              ?.title ??
                                                          'Choose a song',
                                                      href: '#profile-music',
                                                      icon: Music2,
                                                  },
                                              ]
                                            : []),
                                        {
                                            label: 'Featured friends',
                                            detail: `${featuredFriends.length} featured`,
                                            href: '#profile-friends',
                                            icon: Users,
                                        },
                                        ...(isOwner
                                            ? [
                                                  {
                                                      label: 'Recent visitors',
                                                      href: '#profile-visitors',
                                                      icon: Eye,
                                                  },
                                              ]
                                            : []),
                                        ...(profile.testimonials.length
                                            ? [
                                                  {
                                                      label: 'Testimonials',
                                                      href: '#profile-testimonials',
                                                      icon: MessageSquareQuote,
                                                  },
                                              ]
                                            : []),
                                    ]}
                                />
                            )}
                            {!profile.posts.length && (
                                <Card title="Updates">
                                    <p className="myvibe-muted">
                                        No posts to show yet.
                                    </p>
                                </Card>
                            )}
                            {profile.posts.map((p) => (
                                <Card
                                    key={`p${p.id}`}
                                    id={`post-${p.id}`}
                                    title={
                                        p.dailyDose
                                            ? 'Daily Dose by Akonni'
                                            : p.kind === 'shoutout'
                                              ? 'Shoutout'
                                              : 'Update'
                                    }
                                    action={
                                        p.canManage && <PostActions post={p} />
                                    }
                                >
                                    <p className="myvibe-muted mb-3 text-xs">
                                        <Person {...p.author} /> ·{' '}
                                        {p.visibility}{' '}
                                        {p.createdAt && (
                                            <>
                                                ·{' '}
                                                <time dateTime={p.createdAt}>
                                                    {new Date(
                                                        p.createdAt,
                                                    ).toLocaleString()}
                                                </time>
                                            </>
                                        )}
                                    </p>
                                    {p.dailyDose ? (
                                        <DailyDoseMessage
                                            dose={p.dailyDose}
                                            body={p.body}
                                        />
                                    ) : (
                                        <p className="whitespace-pre-wrap">
                                            <MentionText text={p.body} />
                                        </p>
                                    )}
                                    <PostPhotos
                                        photos={p.photos}
                                        urls={p.imageUrls}
                                    />
                                    <PostDiscussion
                                        key={p.focused ? 'focused' : 'regular'}
                                        postId={p.id}
                                        initial={p.discussion}
                                        initiallyExpanded={p.focused}
                                    />
                                </Card>
                            ))}
                        </div>
                        {canLeaveTestimonial && (
                            <Card title="Leave a testimonial">
                                <Form
                                    action={`/testimonials/${profile.id}`}
                                    method="post"
                                    className="grid gap-3"
                                >
                                    <textarea
                                        name="body"
                                        maxLength={1000}
                                        required
                                        placeholder="Write a kind note…"
                                        className="rounded-xl border p-3"
                                    />
                                    <Submit>Submit for approval</Submit>
                                </Form>
                            </Card>
                        )}
                        {profile.testimonials.length > 0 && (
                            <Card
                                id="profile-testimonials"
                                title="Testimonials"
                            >
                                {profile.testimonials.map((t) => (
                                    <blockquote
                                        key={t.id}
                                        className="border-l-4 border-violet-200 py-2 pl-4"
                                    >
                                        {t.status === 'pending' && isOwner && (
                                            <p className="mb-1 text-xs font-bold text-amber-700 uppercase">
                                                Awaiting your approval
                                            </p>
                                        )}
                                        “{t.body}”
                                        <footer className="mt-1 flex items-center justify-between text-sm">
                                            <Person {...t.author} />
                                            {isOwner &&
                                                t.status === 'pending' && (
                                                    <span className="flex gap-2">
                                                        {[
                                                            'approved',
                                                            'rejected',
                                                        ].map((status) => (
                                                            <Form
                                                                key={status}
                                                                action={`/testimonials/${t.id}`}
                                                                method="patch"
                                                            >
                                                                <input
                                                                    type="hidden"
                                                                    name="status"
                                                                    value={
                                                                        status
                                                                    }
                                                                />
                                                                <button className="font-bold text-violet-700">
                                                                    {status ===
                                                                    'approved'
                                                                        ? 'Approve'
                                                                        : 'Reject'}
                                                                </button>
                                                            </Form>
                                                        ))}
                                                    </span>
                                                )}
                                        </footer>
                                    </blockquote>
                                ))}
                            </Card>
                        )}
                    </div>
                    <aside className="myvibe-profile-details">
                        {(song || isOwner) && (
                            <Card
                                id="profile-music"
                                title="Profile soundtrack"
                                action={
                                    isOwner && (
                                        <Link
                                            className="flex items-center gap-1 text-sm font-bold"
                                            href={music()}
                                        >
                                            <Music2 size={16} aria-hidden />
                                            {song ? 'Edit music' : 'Add music'}
                                        </Link>
                                    )
                                }
                            >
                                {song && previewing ? (
                                    <SoundtrackPlayer
                                        key={
                                            song.playlistId + '-' + song.trackId
                                        }
                                        song={song}
                                        preview={previewing}
                                    />
                                ) : song ? (
                                    <div className="grid gap-2">
                                        <p className="font-bold">
                                            {song.tracks[0]?.title}
                                        </p>
                                        <button
                                            type="button"
                                            className="myvibe-secondary w-fit rounded-full px-3 py-2 text-sm font-bold"
                                            onClick={() =>
                                                setSoundtrackExpanded(
                                                    !soundtrackExpanded,
                                                )
                                            }
                                        >
                                            {videoSoundtrack
                                                ? soundtrackExpanded
                                                    ? 'Minimize player'
                                                    : 'Open soundtrack player'
                                                : soundtrackExpanded
                                                  ? 'Hide audio controls'
                                                  : 'Show audio controls'}
                                        </button>
                                    </div>
                                ) : (
                                    <p className="myvibe-muted text-sm">
                                        Choose a song or playlist for your
                                        profile.
                                    </p>
                                )}
                            </Card>
                        )}
                        <div id="profile-media" className="space-y-4">
                            <Card
                                title="Photos"
                                action={
                                    isOwner &&
                                    !addingPhoto && (
                                        <button
                                            className="myvibe-link flex items-center gap-1 text-sm font-bold"
                                            onClick={() => setAddingPhoto(true)}
                                        >
                                            <ImagePlus size={16} aria-hidden />
                                            Add photo
                                        </button>
                                    )
                                }
                            >
                                {isOwner && addingPhoto && (
                                    <ProfilePhotoUpload
                                        albums={profile.albums}
                                        close={() => setAddingPhoto(false)}
                                    />
                                )}
                                {samplePhotos && (
                                    <>
                                        <div className="grid grid-cols-4 gap-2">
                                            {[
                                                'Daisy meadow',
                                                'Cappuccino',
                                                'Sunset at sea',
                                                'Ginger kitten',
                                            ].map((label, index) => (
                                                <span
                                                    key={label}
                                                    role="img"
                                                    aria-label={label}
                                                    className="aspect-square rounded-(--myvibe-panel-radius) bg-size-[200%_200%]"
                                                    style={{
                                                        backgroundImage:
                                                            "url('/images/profile-samples.webp')",
                                                        backgroundPosition: [
                                                            'left top',
                                                            'right top',
                                                            'left bottom',
                                                            'right bottom',
                                                        ][index],
                                                    }}
                                                />
                                            ))}
                                        </div>
                                        <p className="myvibe-muted mt-3 text-xs">
                                            Sample photos · Only you can see
                                            these
                                        </p>
                                    </>
                                )}
                                {!samplePhotos &&
                                    profile.albums.length === 0 && (
                                        <p className="myvibe-muted text-sm">
                                            No photos to show yet.
                                        </p>
                                    )}
                                {profile.albums.length > 0 && (
                                    <div
                                        id="profile-photos"
                                        className="space-y-5"
                                    >
                                        {profile.albums.map((a) => (
                                            <section key={a.id}>
                                                <h3 className="font-bold">
                                                    {a.name} · {a.photoCount}{' '}
                                                    {a.photoCount === 1
                                                        ? 'photo'
                                                        : 'photos'}
                                                </h3>
                                                <p>{a.description}</p>
                                                <div className="mt-3 grid grid-cols-3 gap-2">
                                                    {a.photos.map((ph) => (
                                                        <img
                                                            key={ph.id}
                                                            src={ph.url}
                                                            alt={
                                                                ph.caption ??
                                                                'Photo'
                                                            }
                                                            className="aspect-square w-full rounded-xl bg-current/5 object-contain"
                                                        />
                                                    ))}
                                                </div>
                                            </section>
                                        ))}
                                    </div>
                                )}
                                {isOwner && (
                                    <Link
                                        className="mt-3 inline-block text-sm font-bold"
                                        href={albums()}
                                    >
                                        Manage photos
                                    </Link>
                                )}
                            </Card>
                            <ProfileBulletins
                                bulletins={profile.bulletins}
                                canManage={isOwner}
                            />
                            {playlists.length > 0 && (
                                <div
                                    id={
                                        song || isOwner
                                            ? undefined
                                            : 'profile-music'
                                    }
                                    className="space-y-5"
                                >
                                    {playlists.map((pl) => (
                                        <Card
                                            key={`m${pl.id}`}
                                            title={`♫ ${pl.name}`}
                                        >
                                            <p>{pl.description}</p>
                                            {pl.tracks.map((t) => (
                                                <div
                                                    key={t.id}
                                                    className="myvibe-player mt-3"
                                                >
                                                    <p className="font-bold">
                                                        {t.title}
                                                        {t.artist &&
                                                            ' · ' + t.artist}
                                                    </p>
                                                    <TrackPlayer track={t} />
                                                </div>
                                            ))}
                                        </Card>
                                    ))}
                                </div>
                            )}
                            {isOwner &&
                                !profile.albums.some(
                                    (album) => album.photos.length,
                                ) && (
                                    <button
                                        className="myvibe-link"
                                        onClick={() =>
                                            setShowSamples(!showSamples)
                                        }
                                    >
                                        {showSamples
                                            ? 'Hide samples'
                                            : 'Show samples'}
                                    </button>
                                )}
                        </div>
                        <Card id="profile-friends" title="Featured friends">
                            {featuredFriends.length ? (
                                <ul className="space-y-2">
                                    {featuredFriends.map((friend) => (
                                        <li key={friend.id}>
                                            <Person {...friend} />
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="myvibe-muted text-sm">
                                    No featured friends yet.
                                </p>
                            )}
                            {isOwner && (
                                <Link
                                    href={friends()}
                                    className="myvibe-link mt-3 inline-block text-sm font-bold"
                                >
                                    Manage friends
                                </Link>
                            )}
                        </Card>
                        {isOwner && (
                            <Card id="profile-visitors" title="Recent visitors">
                                {visitors.length ? (
                                    visitors.map((visitor, index) => (
                                        <p
                                            key={`${visitor.username}-${index}`}
                                            className="text-sm"
                                        >
                                            <Person {...visitor} /> ·{' '}
                                            {visitor.visitedAt}
                                        </p>
                                    ))
                                ) : (
                                    <p className="myvibe-muted text-sm">
                                        No recent visitors to show.
                                    </p>
                                )}
                            </Card>
                        )}
                        {!isOwner && (
                            <Card title="Profile options">
                                <Form
                                    action="/content-reports"
                                    method="post"
                                    className="grid gap-2"
                                >
                                    <input
                                        type="hidden"
                                        name="target_type"
                                        value="profile"
                                    />
                                    <input
                                        type="hidden"
                                        name="target_id"
                                        value={profile.id}
                                    />
                                    <select
                                        name="reason"
                                        className="rounded-xl border p-2"
                                    >
                                        <option value="harassment">
                                            Harassment
                                        </option>
                                        <option value="spam">Spam</option>
                                        <option value="impersonation">
                                            Impersonation
                                        </option>
                                        <option value="other">Other</option>
                                    </select>
                                    <Submit>Report profile</Submit>
                                </Form>
                                <Form
                                    action={`/users/${profile.id}/block`}
                                    method="post"
                                    className="mt-3"
                                >
                                    <button className="text-sm font-bold text-rose-700">
                                        Block member
                                    </button>
                                </Form>
                            </Card>
                        )}
                    </aside>
                </div>
            </div>
            {song && !previewing && (
                <ProfileSoundtrackDock
                    key={soundtrackKey}
                    song={song}
                    expanded={soundtrackExpanded}
                    manuallyOpened={currentDockChoice?.expanded === true}
                    hasPresence={isOwner && !!onlineFriends}
                    onExpandedChange={setSoundtrackExpanded}
                />
            )}
            {isOwner &&
                onlineFriends &&
                recentFriends &&
                presenceTime !== undefined && (
                    <ProfileFriends
                        key={profile.id}
                        initial={{ onlineFriends, recentFriends, presenceTime }}
                        preview={previewing}
                    />
                )}
        </>
    );
}
