import MemberAvatar from '@/components/member-avatar';
import { Form, Link, router, useHttp } from '@inertiajs/react';
import { Hand } from 'lucide-react';
import { useContext, useLayoutEffect, useState, type MouseEvent } from 'react';
import { PollingContext } from '@/hooks/use-polling-activity';
import FriendRequestActions from '@/components/friend-request-actions';
import { readOne } from '@/routes/notifications';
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
    const { submit, processing } = useHttp<
        Record<string, never>,
        { readAt: string; unreadCount: number }
    >();
    const { unreadNotifications, syncUnreadNotifications } =
        useContext(PollingContext);
    const [openingId, setOpeningId] = useState<string | null>(null);
    const [readIds, setReadIds] = useState<string[]>([]);
    const [viewError, setViewError] = useState(false);
    // The mark-all redirect and authorized history visits supply a fresh page.
    useLayoutEffect(() => {
        syncUnreadNotifications?.(unreadCount);
        setReadIds([]);
    }, [notifications, unreadCount, syncUnreadNotifications]);

    async function viewNotification(event: MouseEvent, notice: Notice) {
        if (notice.readAt || readIds.includes(notice.id) || !notice.data.url)
            return;

        const openHere =
            event.button === 0 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.shiftKey &&
            !event.altKey;
        if (openHere) event.preventDefault();
        if (processing) return;

        setViewError(false);
        setOpeningId(notice.id);
        try {
            const result = await submit(readOne(notice.id));
            syncUnreadNotifications?.(result.unreadCount);
            setReadIds((previous) => [...previous, notice.id]);
            if (openHere) router.visit(notice.data.url);
        } catch {
            setViewError(true);
        } finally {
            setOpeningId(null);
        }
    }

    return (
        <SocialPage title="Notifications">
            <Card title={`${unreadNotifications ?? unreadCount} unread`}>
                <Form
                    action="/notifications/read"
                    method="patch"
                    className="mb-4"
                >
                    {({ processing }) => (
                        <Submit disabled={processing}>
                            {processing
                                ? 'Marking as read…'
                                : 'Mark all as read'}
                        </Submit>
                    )}
                </Form>
                {viewError && (
                    <p role="alert" className="mb-3 text-sm text-red-600">
                        Couldn’t open this notification. Please try again.
                    </p>
                )}
                {notifications.length ? (
                    <ul className="divide-y">
                        {notifications.map((n) => (
                            <li
                                key={n.id}
                                className={`py-4 ${n.readAt || readIds.includes(n.id) ? 'opacity-60' : ''}`}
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
                                            aria-busy={openingId === n.id}
                                            onClick={(event) =>
                                                void viewNotification(event, n)
                                            }
                                            onAuxClick={(event) => {
                                                if (event.button === 1)
                                                    void viewNotification(
                                                        event,
                                                        n,
                                                    );
                                            }}
                                        >
                                            {openingId === n.id
                                                ? 'Opening…'
                                                : 'View'}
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
