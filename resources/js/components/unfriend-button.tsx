import { Form } from '@inertiajs/react';
import { UserRoundMinus } from 'lucide-react';
import { destroy } from '@/routes/friendships';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';

export default function UnfriendButton({
    friendshipId,
    name,
    menuItem = false,
}: {
    friendshipId: number;
    name: string;
    menuItem?: boolean;
}) {
    return (
        <Form
            action={destroy(friendshipId)}
            options={{ preserveScroll: true }}
            onBefore={() => window.confirm(`Remove ${name} from your friends?`)}
        >
            {({ processing }) =>
                menuItem ? (
                    <DropdownMenuItem
                        asChild
                        disabled={processing}
                        onSelect={(event) => event.preventDefault()}
                    >
                        <button
                            type="submit"
                            className="w-full"
                            aria-label={`Unfriend ${name}`}
                            disabled={processing}
                        >
                            <UserRoundMinus size={16} aria-hidden="true" />
                            {processing ? 'Removing…' : 'Unfriend'}
                        </button>
                    </DropdownMenuItem>
                ) : (
                    <button
                        type="submit"
                        className="myvibe-secondary myvibe-profile-action"
                        aria-label={`Unfriend ${name}`}
                        disabled={processing}
                    >
                        {processing ? 'Removing…' : 'Unfriend'}
                    </button>
                )
            }
        </Form>
    );
}
