import { Form } from '@inertiajs/react';
import FriendRequestActions from '@/components/friend-request-actions';
import { destroy } from '@/routes/friendships';
import { Card, Person, SocialPage, Submit } from './ui';
type PersonRecord = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
    profileUrl?: string;
    bio?: string;
    online?: boolean;
    isFeatured?: boolean;
};
type RequestPerson = PersonRecord & { requestId: number };

function RequestList({
    people,
    incoming,
}: {
    people: RequestPerson[];
    incoming: boolean;
}) {
    return (
        <Card
            title={
                (incoming ? 'Friend requests' : 'Sent requests') +
                ' (' +
                people.length +
                ')'
            }
        >
            {people.length ? (
                <ul className="space-y-4">
                    {people.map((person) => (
                        <li
                            key={person.requestId}
                            className="flex flex-wrap items-center justify-between gap-3"
                        >
                            <Person
                                name={person.name}
                                avatarUrl={person.avatarUrl}
                                username={person.username}
                                url={person.profileUrl}
                            />
                            <FriendRequestActions
                                requestId={person.requestId}
                                incoming={incoming}
                            />
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="myvibe-muted text-sm">
                    {incoming
                        ? 'No new requests.'
                        : 'No pending sent requests.'}
                </p>
            )}
        </Card>
    );
}

export default function Friends({
    friends,
    incomingRequests,
    outgoingRequests,
    suggestions,
}: {
    friends: (PersonRecord & { friendshipId: number })[];
    incomingRequests: RequestPerson[];
    outgoingRequests: RequestPerson[];
    suggestions: PersonRecord[];
}) {
    return (
        <SocialPage title="Friends">
            <div className="grid gap-5 lg:grid-cols-2">
                <RequestList people={incomingRequests} incoming />
                <RequestList people={outgoingRequests} incoming={false} />
                <Card title={`Your friends (${friends.length})`}>
                    {friends.length ? (
                        <ul className="space-y-4">
                            {friends.map((p) => (
                                <li
                                    key={p.id}
                                    className="flex flex-wrap items-center justify-between gap-2"
                                >
                                    <div>
                                        <Person
                                            name={p.name}
                                            avatarUrl={p.avatarUrl}
                                            username={p.username}
                                            url={p.profileUrl}
                                        />
                                        <p className="text-xs text-slate-500">
                                            {p.online
                                                ? 'Online now'
                                                : 'On AkonNi'}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Form
                                            action={`/friends/${p.id}/featured`}
                                            method={
                                                p.isFeatured ? 'delete' : 'post'
                                            }
                                        >
                                            <button className="text-xs font-bold text-violet-700">
                                                {p.isFeatured
                                                    ? 'Unfeature'
                                                    : 'Feature'}
                                            </button>
                                        </Form>
                                        <Form action={destroy(p.friendshipId)}>
                                            <button className="text-xs font-bold text-rose-600">
                                                Remove
                                            </button>
                                        </Form>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-slate-500">
                            Your circle starts here.
                        </p>
                    )}
                </Card>
                <Card title="People you may know">
                    {suggestions.length ? (
                        <ul className="space-y-4">
                            {suggestions.map((p) => (
                                <li
                                    key={p.id}
                                    className="flex flex-wrap items-center justify-between gap-3"
                                >
                                    <div>
                                        <Person
                                            name={p.name}
                                            avatarUrl={p.avatarUrl}
                                            username={p.username}
                                        />
                                        <p className="text-xs text-slate-500">
                                            {p.bio}
                                        </p>
                                    </div>
                                    <Form
                                        action={`/friends/${p.id}`}
                                        method="post"
                                    >
                                        <Submit>Add</Submit>
                                    </Form>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-slate-500">
                            New members will appear here.
                        </p>
                    )}
                </Card>
            </div>
        </SocialPage>
    );
}
