import MemberAvatar from '@/components/member-avatar';
import { Form, Link } from '@inertiajs/react';
import FriendRequestActions from '@/components/friend-request-actions';
import { Card, SocialPage, Submit } from './ui';
type Notice = {
    id: string;
    requestId: number | null;
    avatarUrl: string | null;
    data: { actor_name?: string; message?: string; url?: string };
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
                                {n.data.url && (
                                    <Link
                                        className="text-sm font-bold text-violet-700"
                                        href={n.data.url}
                                    >
                                        View
                                    </Link>
                                )}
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
