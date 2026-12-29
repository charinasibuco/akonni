import ProfileBulletins, {
    type Bulletin,
} from '@/components/profile-bulletins';
import { PostPhotos, type GalleryPhoto } from '@/components/post-photos';
import MentionText from '@/components/mention-text';
import PostActions from '@/components/post-actions';
import { Form, Head, Link, router, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';
import {
    BookOpenText,
    ImagePlus,
    MessageSquareQuote,
    Music2,
    Newspaper,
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
import {
    FriendNoteCard,
    FriendNoteComposer,
    type FriendNote,
} from '@/components/friend-note';
import { DailyDoseMessage, type DailyDose } from '@/components/daily-dose';
import { index as albums } from '@/routes/albums';
import { index as friends } from '@/routes/friends';
import { index as music } from '@/routes/music';
import { read as readProfileVisits } from '@/routes/notifications/profile-visits';
import { useIsMobile } from '@/hooks/use-mobile';
import {
    profileSectionFromHash,
    type ProfileSection,
} from '@/lib/profile-sections';
import { Card, Person, PostForm, Submit } from '@/pages/social/ui';
import { SlamBookProfile, type SlamBookData } from '@/components/slam-book';

type ProfileData = ProfileIdentity & {
    soundtrack: Soundtrack | null;
    bio: string | null;
    location: string | null;
    cover: Cover;
    isPrivate: boolean;
    postCount: number;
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
    testimonials: FriendNote[];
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
    canLeaveTestimonial,
    pendingTestimonialsCount = 0,
    approvedTestimonialsCount = 0,
    visitors,
    featuredFriends,
    onlineFriends,
    recentFriends,
    presenceTime,
    previewing,
    slamBook,
}: Partial<Presence> & {
    previewing: boolean;
    slamBook: SlamBookData | null;
    profile: ProfileData;
    coverImages: Record<string, string>;
    isOwner: boolean;
    canLeaveTestimonial: boolean;
    pendingTestimonialsCount?: number;
    approvedTestimonialsCount?: number;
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
    const page = usePage();
    const mobile = useIsMobile() && !previewing;
    const [sectionHash, setSectionHash] = useState(() =>
        typeof window === 'undefined' ? '' : window.location.hash,
    );
    const [addingPhoto, setAddingPhoto] = useState(false);
    const hasSlamBook = Boolean(slamBook);
    const [activeTab, setActiveTab] = useState<
        'updates' | 'notes' | 'slam-book'
    >(() => {
        const section = profileSectionFromHash(sectionHash);
        return section === 'notes' || (section === 'slam-book' && slamBook)
            ? section
            : 'updates';
    });
    const selectedSection = profileSectionFromHash(sectionHash);
    const showActivity =
        !mobile ||
        selectedSection === 'updates' ||
        selectedSection === 'notes' ||
        selectedSection === 'slam-book';
    const showExtra = (section: ProfileSection) =>
        !mobile || selectedSection === section;

    function selectActivityTab(tab: 'updates' | 'notes' | 'slam-book') {
        setActiveTab(tab);
        if (
            mobile ||
            tab !== 'updates' ||
            selectedSection === 'slam-book' ||
            selectedSection === 'notes'
        ) {
            window.location.hash =
                tab === 'notes'
                    ? 'profile-testimonials'
                    : tab === 'slam-book'
                      ? 'profile-slam-book'
                      : 'profile-updates';
        }
    }
    const visibleNotesCount = isOwner
        ? approvedTestimonialsCount + pendingTestimonialsCount
        : approvedTestimonialsCount;
    const focusedPostId = profile.posts.find((post) => post.focused)?.id;
    const requestedPost = new URLSearchParams(
        page.url.split('?')[1]?.split('#')[0],
    ).get('post');
    const unavailablePost = !!requestedPost && !focusedPostId;
    useEffect(() => {
        if (!focusedPostId && !unavailablePost) return;
        setActiveTab('updates');
        setSectionHash(
            focusedPostId ? `#post-${focusedPostId}` : '#profile-updates',
        );
        // Wait for the selected tab to render and for Inertia to restore its scroll region.
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => {
                const target = document.getElementById(
                    focusedPostId
                        ? `post-${focusedPostId}`
                        : 'post-unavailable',
                );
                target?.scrollIntoView({ block: 'start', behavior: 'instant' });
                if (
                    !target ||
                    !focusedPostId ||
                    window.matchMedia('(prefers-reduced-motion: reduce)')
                        .matches
                )
                    return;
                target.animate?.(
                    [
                        {
                            outline:
                                '3px solid var(--myvibe-focus-ring, #7354b8)',
                            outlineOffset: '3px',
                        },
                        {
                            outline: '3px solid transparent',
                            outlineOffset: '3px',
                        },
                    ],
                    { duration: 1500, easing: 'ease-out' },
                );
            });
        });
        return () => cancelAnimationFrame(frame);
    }, [focusedPostId, unavailablePost, page.url]);
    useEffect(() => {
        function syncTabFromHash() {
            const hash = window.location.hash;
            setSectionHash(hash);
            if (profileSectionFromHash(hash) === 'slam-book' && hasSlamBook) {
                setActiveTab('slam-book');
            } else if (hash === '#profile-testimonials') {
                setActiveTab('notes');
            } else if (
                !hash ||
                hash === '#profile-updates' ||
                hash === '#profile-top' ||
                hash === '#profile-composer' ||
                hash.startsWith('#post-')
            ) {
                setActiveTab('updates');
            }
        }
        syncTabFromHash();
        window.addEventListener('hashchange', syncTabFromHash);
        return () => window.removeEventListener('hashchange', syncTabFromHash);
    }, [profile.id, page.url, hasSlamBook]);
    useEffect(() => {
        if (
            (!mobile && selectedSection !== 'slam-book') ||
            !sectionHash ||
            sectionHash.startsWith('#post-') ||
            sectionHash === '#profile-top'
        )
            return;
        const target =
            sectionHash === '#profile-slam-book' ||
            sectionHash === '#profile-testimonials' ||
            sectionHash === '#profile-updates'
                ? 'profile-updates'
                : sectionHash.slice(1);
        const frame = requestAnimationFrame(() => {
            document.getElementById(target)?.scrollIntoView({ block: 'start' });
        });
        return () => cancelAnimationFrame(frame);
    }, [mobile, sectionHash, selectedSection]);
    useEffect(() => {
        if (
            !isOwner ||
            previewing ||
            !page.props.auth.showsProfileVisits ||
            selectedSection !== 'visitors'
        )
            return;
        function markVisitsRead() {
            router.patch(
                readProfileVisits.url(),
                {},
                {
                    preserveScroll: true,
                    preserveState: true,
                    preserveUrl: true,
                    only: ['visitors'],
                },
            );
        }
        function refreshVisitors(event: MouseEvent) {
            if (
                event.target instanceof Element &&
                event.target.closest('a[href="#profile-visitors"]') &&
                !event.ctrlKey &&
                !event.metaKey &&
                !event.shiftKey &&
                !event.altKey
            ) {
                markVisitsRead();
            }
        }
        markVisitsRead();
        document.addEventListener('click', refreshVisitors);
        return () => document.removeEventListener('click', refreshVisitors);
    }, [
        isOwner,
        previewing,
        profile.id,
        page.props.auth.showsProfileVisits,
        selectedSection,
    ]);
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
    if (dockChoice && !currentDockChoice) setDockChoice(null);
    const videoSoundtrack = !!song?.tracks[0]?.youtubeId;
    const soundtrackExpanded =
        currentDockChoice?.expanded ?? (videoSoundtrack && !!song?.autoplay);
    const setSoundtrackExpanded = useCallback(
        (expanded: boolean) => {
            setDockChoice({ key: soundtrackKey, expanded });
        },
        [soundtrackKey],
    );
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
                    <div
                        className={`myvibe-profile-activity ${showActivity ? '' : 'hidden!'}`}
                    >
                        <div
                            id="profile-updates"
                            className="grid min-w-0 gap-5"
                        >
                            {isOwner && (
                                <div
                                    className={
                                        activeTab === 'slam-book' ||
                                        (mobile && activeTab !== 'updates')
                                            ? 'hidden!'
                                            : 'min-w-0'
                                    }
                                >
                                    <Card
                                        id="profile-composer"
                                        title="Share an update"
                                    >
                                        <PostForm />
                                    </Card>
                                </div>
                            )}
                            {canLeaveTestimonial && (
                                <div
                                    className={
                                        activeTab === 'slam-book' ||
                                        (mobile && activeTab !== 'notes')
                                            ? 'hidden!'
                                            : 'min-w-0'
                                    }
                                >
                                    <FriendNoteComposer
                                        profileId={profile.id}
                                        profileName={profile.name}
                                        onSent={() =>
                                            selectActivityTab('notes')
                                        }
                                    />
                                </div>
                            )}
                            <div
                                role="tablist"
                                aria-label="Profile activity sections"
                                data-active={activeTab}
                                data-slam-book={Boolean(slamBook)}
                                className={
                                    mobile
                                        ? 'profile-activity-switch order-first w-full'
                                        : 'myvibe-panel flex w-fit max-w-full flex-wrap items-center gap-1 rounded-full border border-current/15 p-1!'
                                }
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'updates'}
                                    onClick={() => selectActivityTab('updates')}
                                    className={
                                        mobile
                                            ? undefined
                                            : `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                                                  activeTab === 'updates'
                                                      ? 'myvibe-primary'
                                                      : 'myvibe-muted hover:text-current'
                                              }`
                                    }
                                >
                                    <Newspaper size={16} aria-hidden />
                                    <span>
                                        Updates{' '}
                                        {(!mobile || !slamBook) &&
                                            `(${profile.postCount})`}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'notes'}
                                    onClick={() => selectActivityTab('notes')}
                                    className={
                                        mobile
                                            ? undefined
                                            : `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                                                  activeTab === 'notes'
                                                      ? 'myvibe-primary'
                                                      : 'myvibe-muted hover:text-current'
                                              }`
                                    }
                                >
                                    <MessageSquareQuote size={16} aria-hidden />
                                    <span>
                                        Friend Notes{' '}
                                        {(!mobile || !slamBook) &&
                                            `(${visibleNotesCount})`}
                                    </span>
                                    {isOwner &&
                                        pendingTestimonialsCount > 0 && (
                                            <span
                                                className="pending-notes rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800"
                                                aria-label={`${pendingTestimonialsCount} pending`}
                                            >
                                                {mobile &&
                                                pendingTestimonialsCount > 99
                                                    ? '99+'
                                                    : pendingTestimonialsCount}
                                                {mobile ? '' : ' pending'}
                                            </span>
                                        )}
                                </button>
                                {slamBook && (
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected={
                                            activeTab === 'slam-book'
                                        }
                                        onClick={() =>
                                            selectActivityTab('slam-book')
                                        }
                                        className={
                                            mobile
                                                ? undefined
                                                : `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${activeTab === 'slam-book' ? 'myvibe-primary' : 'myvibe-muted hover:text-current'}`
                                        }
                                    >
                                        <BookOpenText size={16} aria-hidden />
                                        <span>Slam Book</span>
                                    </button>
                                )}
                            </div>
                            {activeTab === 'slam-book' && slamBook && (
                                <SlamBookProfile
                                    key={profile.id}
                                    data={slamBook}
                                    owner={{
                                        id: profile.id,
                                        name: profile.name,
                                        avatarUrl: profile.avatarUrl,
                                    }}
                                    isOwner={isOwner}
                                />
                            )}
                            {activeTab === 'updates' && unavailablePost && (
                                <p
                                    id="post-unavailable"
                                    role="status"
                                    className="myvibe-panel rounded-2xl p-4"
                                >
                                    This post is no longer available or you
                                    don’t have permission to view it.
                                </p>
                            )}
                            {activeTab === 'updates' &&
                                !profile.posts.length && (
                                    <Card title="Updates">
                                        <p className="myvibe-muted">
                                            No posts to show yet.
                                        </p>
                                    </Card>
                                )}
                            {activeTab === 'updates' &&
                                profile.posts.map((p) => (
                                    <Card
                                        key={`p${p.id}`}
                                        id={`post-${p.id}`}
                                        title={
                                            p.dailyDose
                                                ? 'Daily Dose by Akonni'
                                                : p.kind === 'shoutout'
                                                  ? 'Wall Note'
                                                  : 'Update'
                                        }
                                        action={
                                            p.canManage && (
                                                <PostActions post={p} />
                                            )
                                        }
                                    >
                                        <p className="myvibe-muted mb-3 text-xs">
                                            <Person {...p.author} /> ·{' '}
                                            {p.visibility}{' '}
                                            {p.createdAt && (
                                                <>
                                                    ·{' '}
                                                    <time
                                                        dateTime={p.createdAt}
                                                    >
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
                                            key={
                                                p.focused
                                                    ? 'focused'
                                                    : 'regular'
                                            }
                                            postId={p.id}
                                            initial={p.discussion}
                                            initiallyExpanded={p.focused}
                                        />
                                    </Card>
                                ))}
                        </div>
                        {activeTab === 'notes' && (
                            <section
                                id="profile-testimonials"
                                aria-label="Friend Notes"
                            >
                                {profile.testimonials.length > 0 ? (
                                    <div className="grid gap-5 sm:grid-cols-2">
                                        {profile.testimonials.map((t) => (
                                            <FriendNoteCard
                                                key={t.id}
                                                note={t}
                                                isOwner={isOwner}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <Card title="Friend Notes">
                                        <p className="myvibe-muted text-sm">
                                            No Friend Notes yet.
                                        </p>
                                    </Card>
                                )}
                            </section>
                        )}
                    </div>
                    <aside
                        className={`myvibe-profile-details ${mobile && showActivity ? 'hidden!' : ''}`}
                    >
                        {(song || isOwner) && (
                            <div
                                className={
                                    showExtra('music') ? 'min-w-0' : 'hidden!'
                                }
                            >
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
                                                {song
                                                    ? 'Edit music'
                                                    : 'Add music'}
                                            </Link>
                                        )
                                    }
                                >
                                    {song && previewing ? (
                                        <SoundtrackPlayer
                                            key={
                                                song.playlistId +
                                                '-' +
                                                song.trackId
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
                                                        ? 'Close player'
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
                            </div>
                        )}
                        <div
                            id="profile-media"
                            className={`space-y-4 ${showExtra('photos') || showExtra('bulletins') || (showExtra('music') && playlists.length > 0) ? '' : 'hidden!'}`}
                        >
                            <div
                                className={
                                    showExtra('photos') ? 'min-w-0' : 'hidden!'
                                }
                            >
                                <Card
                                    title="Photos"
                                    action={
                                        isOwner &&
                                        !addingPhoto && (
                                            <button
                                                className="myvibe-link flex items-center gap-1 text-sm font-bold"
                                                onClick={() =>
                                                    setAddingPhoto(true)
                                                }
                                            >
                                                <ImagePlus
                                                    size={16}
                                                    aria-hidden
                                                />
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
                                                            backgroundPosition:
                                                                [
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
                                                        {a.name} ·{' '}
                                                        {a.photoCount}{' '}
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
                            </div>
                            {(isOwner || profile.bulletins.length > 0) && (
                                <div
                                    className={
                                        showExtra('bulletins')
                                            ? 'min-w-0'
                                            : 'hidden!'
                                    }
                                >
                                    <ProfileBulletins
                                        bulletins={profile.bulletins}
                                        canManage={isOwner}
                                    />
                                </div>
                            )}
                            {playlists.length > 0 && (
                                <div
                                    id={
                                        song || isOwner
                                            ? undefined
                                            : 'profile-music'
                                    }
                                    className={`space-y-5 ${showExtra('music') ? '' : 'hidden!'}`}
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
                                        className={`myvibe-link ${showExtra('photos') ? '' : 'hidden!'}`}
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
                        <div
                            className={
                                showExtra('friends') ? 'min-w-0' : 'hidden!'
                            }
                        >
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
                        </div>
                        {isOwner && (
                            <div
                                className={
                                    showExtra('visitors')
                                        ? 'min-w-0'
                                        : 'hidden!'
                                }
                            >
                                <Card
                                    id="profile-visitors"
                                    title="Recent visitors"
                                >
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
                            </div>
                        )}
                        {!isOwner && (
                            <div
                                className={
                                    showExtra('options') ? 'min-w-0' : 'hidden!'
                                }
                            >
                                <Card
                                    id="profile-options"
                                    title="Profile options"
                                >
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
                            </div>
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
