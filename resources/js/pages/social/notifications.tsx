import MemberAvatar from '@/components/member-avatar';
import { Form, Link } from '@inertiajs/react';
import { Hand } from 'lucide-react';
import FriendRequestActions from '@/components/friend-request-actions';
import { poke } from '@/routes/profiles';
import { Card, SocialPage, Submit } from './ui';
type Notice = {
    id: string;
    requestId: number | null;
    actorUsername: string | null;
    avatarUrl: string | null;
    data: {
        activity?: string;
        actor_name?: string;
        message?: string;
        url?: string;
    };
    readAt: string | null;
    createdAt: string | null;
};
export default function Notifications({
    notifications,
    unreadCount,
}: {
    notifications: Notice[];
    unreadCount: number;
}) {
    return (
        <SocialPage title="Notifications">
            <Card title={`${unreadCount} unread`}>
                <Form
                    action="/notifications/read"
                    method="patch"
                    className="mb-4"
                >
                    <Submit>Mark all as read</Submit>
                </Form>
                {notifications.length ? (
                    <ul className="divide-y">
                        {notifications.map((n) => (
                            <li
                                key={n.id}
                                className={`py-4 ${n.readAt ? 'opacity-60' : ''}`}
                            >
                                <p className="flex items-center gap-2">
                                    {n.data.actor_name && (
                                        <MemberAvatar
                                            name={n.data.actor_name}
                                            avatarUrl={n.avatarUrl}
                                        />
                                    )}
                                    {n.data.message ?? 'You have a new update.'}
                                </p>
                                {n.requestId && (
                                    <div className="my-2">
                                        <FriendRequestActions
                                            incoming
                                            requestId={n.requestId}
                                        />
                                    </div>
                                )}
                                <div className="mt-1 flex flex-wrap items-center gap-3">
                                    {n.data.activity === 'poke' &&
                                        n.actorUsername && (
                                            <Form
                                                action={poke(n.actorUsername)}
                                                options={{
                                                    preserveScroll: true,
                                                }}
                                            >
                                                {({ processing }) => (
                                                    <button
                                                        type="submit"
                                                        disabled={processing}
                                                        className="myvibe-secondary inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold"
                                                    >
                                                        <Hand
                                                            size={14}
                                                            aria-hidden="true"
                                                        />
                                                        Poke back
                                                    </button>
                                                )}
                                            </Form>
                                        )}
                                    {n.data.url && (
                                        <Link
                                            className="text-sm font-bold text-violet-700"
                                            href={n.data.url}
                                        >
                                            View
                                        </Link>
                                    )}
                                </div>
                                <p className="text-xs text-slate-400">
                                    {n.createdAt}
                                </p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-sm text-slate-500">
                        You’re all caught up.
                    </p>
                )}
            </Card>
        </SocialPage>
    );
}
