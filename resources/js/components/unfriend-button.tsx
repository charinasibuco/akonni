import { Form } from '@inertiajs/react';
import { destroy } from '@/routes/friendships';

export default function UnfriendButton({
    friendshipId,
    name,
}: {
    friendshipId: number;
    name: string;
}) {
    return (
        <Form
            action={destroy(friendshipId)}
            options={{ preserveScroll: true }}
            onBefore={() => window.confirm(`Remove ${name} from your friends?`)}
        >
            {({ processing }) => (
                <button
                    type="submit"
                    className="myvibe-secondary myvibe-profile-action"
                    aria-label={`Unfriend ${name}`}
                    disabled={processing}
                >
                    {processing ? 'Removing…' : 'Unfriend'}
                </button>
            )}
        </Form>
    );
}
