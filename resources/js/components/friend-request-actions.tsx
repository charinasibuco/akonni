import { Form } from '@inertiajs/react';
import { cancel, decline, update } from '@/routes/friend-requests';

export default function FriendRequestActions({
    requestId,
    incoming,
}: {
    requestId: number;
    incoming: boolean;
}) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            {incoming && (
                <Form
                    action={update(requestId)}
                    options={{ preserveScroll: true }}
                >
                    {({ processing }) => (
                        <button
                            type="submit"
                            disabled={processing}
                            className="myvibe-primary rounded-full bg-indigo-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                        >
                            Confirm
                        </button>
                    )}
                </Form>
            )}
            <Form
                action={incoming ? decline(requestId) : cancel(requestId)}
                options={{ preserveScroll: true }}
            >
                {({ processing }) => (
                    <button
                        type="submit"
                        disabled={processing}
                        className="myvibe-secondary rounded-full border px-4 py-2 text-sm font-bold disabled:opacity-60"
                    >
                        {incoming ? 'Decline' : 'Cancel request'}
                    </button>
                )}
            </Form>
        </div>
    );
}
