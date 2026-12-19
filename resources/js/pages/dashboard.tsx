import { Head, Link, usePage } from '@inertiajs/react';
import { Bell, Heart, Users } from 'lucide-react';
import { useState } from 'react';
import PendingInvitationsModal from '@/components/pending-invitations-modal';
import PostDiscussion, { type Discussion } from '@/components/post-discussion';
import { Card, Person, PostForm } from '@/pages/social/ui';
import type { DashboardInvitation } from '@/types';
type Activity = {
    id: number;
    discussion: Discussion;
    body: string;
    createdAt: string | null;
    author: {
        name: string;
        username: string;
        avatarUrl: string | null;
        profileUrl: string;
    };
};
type Online = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profileUrl: string;
};
export default function Dashboard({
    pendingInvitations = [],
    activity = [],
    onlineFriends = [],
    friendCount = 0,
    unreadNotifications = 0,
}: {
    pendingInvitations?: DashboardInvitation[];
    activity?: Activity[];
    onlineFriends?: Online[];
    friendCount?: number;
    unreadNotifications?: number;
}) {
    const [showInvitations, setShowInvitations] = useState(
        pendingInvitations.length > 0,
    );
    const { auth } = usePage().props;
    const username = (auth.user as { username?: string }).username;
    return (
        <>
            <Head title="Home" />
            <PendingInvitationsModal
                invitations={pendingInvitations}
                open={pendingInvitations.length > 0 && showInvitations}
                onOpenChange={setShowInvitations}
            />
            <div className="akonni-home space-y-6">
                <section className="myvibe-panel myvibe-dashboard-heading rounded-[2rem] bg-gradient-to-br from-[#4c478a] via-[#7269b5] to-[#bc76a4] p-4 text-white shadow-xl sm:p-7">
                    <p className="myvibe-muted text-xs font-bold tracking-widest text-white/75">
                        WELCOME BACK TO YOUR SPACE
                    </p>
                    <h1 className="mt-2 text-3xl font-black sm:text-4xl">
                        Hey, {auth.user.name.split(' ')[0]}.
                    </h1>
                    <p className="myvibe-muted mt-2 hidden max-w-xl text-white/85 sm:block">
                        Catch up with your people, leave a shoutout, and make
                        your profile feel like you.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                        <Link
                            className="myvibe-primary rounded-full bg-[#ffcf70] px-5 py-2.5 text-sm font-bold text-[#302653]"
                            href="/friends"
                        >
                            Find friends
                        </Link>
                        <Link
                            className="myvibe-secondary rounded-full border border-white/40 px-5 py-2.5 text-sm font-bold"
                            href={`/members/${username}`}
                        >
                            Build your profile
                        </Link>
                    </div>
                </section>
                <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_.8fr]">
                    <div className="space-y-5">
                        <Card title="Share with your circle">
                            <PostForm />
                        </Card>
                        <Card title="Latest from your people">
                            {activity.length ? (
                                <ul className="space-y-4">
                                    {activity.map((p) => (
                                        <li
                                            key={p.id}
                                            className="myvibe-inset min-w-0 rounded-2xl bg-[#faf9ff] p-4 wrap-anywhere"
                                        >
                                            <Person {...p.author} />
                                            <p className="my-2 whitespace-pre-wrap">
                                                {p.body}
                                            </p>
                                            <small className="text-slate-400">
                                                {p.createdAt}
                                            </small>
                                            <PostDiscussion
                                                postId={p.id}
                                                initial={p.discussion}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-slate-500">
                                    Your feed is ready for its first update. Add
                                    a friend or say hello above.
                                </p>
                            )}
                        </Card>
                    </div>
                    <aside className="space-y-5">
                        <Card title="Your AkonNi">
                            <p className="flex items-center gap-2">
                                <Users className="size-4" /> {friendCount}{' '}
                                friends
                            </p>
                            <Link
                                className="mt-3 block text-sm font-bold text-violet-800"
                                href={`/members/${(auth.user as { username?: string }).username}`}
                            >
                                View your profile
                            </Link>
                            <Link
                                className="mt-2 block text-sm font-bold text-violet-800"
                                href="/profile/settings"
                            >
                                Edit profile
                            </Link>
                        </Card>
                        <Card title="Online friends">
                            {onlineFriends.length ? (
                                onlineFriends.map((f) => (
                                    <p key={f.id} className="py-1">
                                        <span className="mr-2 inline-block size-2 rounded-full bg-emerald-500" />
                                        <Person {...f} />
                                    </p>
                                ))
                            ) : (
                                <p className="text-sm text-slate-500">
                                    No friends online just now.
                                </p>
                            )}
                        </Card>
                        <Card title="Your notifications">
                            <p className="flex items-center gap-2">
                                <Bell className="size-4" />
                                {unreadNotifications} unread
                            </p>
                            <Link
                                className="mt-3 inline-block text-sm font-bold text-violet-800"
                                href="/notifications"
                            >
                                Open notifications
                            </Link>
                        </Card>
                        <Card title="Make it yours">
                            <p className="text-sm text-slate-600">
                                Add photos, music and colours to your page.
                            </p>
                            <Link
                                className="mt-3 inline-block text-sm font-bold text-violet-800"
                                href="/profile/customize"
                            >
                                Customize your profile
                            </Link>
                            <p className="mt-2">
                                <Link
                                    className="text-sm font-bold text-violet-800"
                                    href="/albums"
                                >
                                    Manage photo albums
                                </Link>
                            </p>
                            <p className="mt-2">
                                <Link
                                    className="text-sm font-bold text-violet-800"
                                    href="/music"
                                >
                                    Build a playlist
                                </Link>
                            </p>
                        </Card>
                        <Card title="The good old days">
                            <p className="flex items-center gap-2 text-sm text-rose-700">
                                <Heart className="size-4 fill-current" /> Your
                                corner of the internet is yours.
                            </p>
                        </Card>
                    </aside>
                </div>
            </div>
        </>
    );
}
