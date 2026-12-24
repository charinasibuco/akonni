import { Form, Link } from '@inertiajs/react';
import { useRef, useState, type ReactNode } from 'react';
import {
    Compass,
    EllipsisVertical,
    MessageCircle,
    Search,
    Send,
    Star,
    UserPlus,
    Users,
    X,
} from 'lucide-react';
import FriendRequestActions from '@/components/friend-request-actions';
import PeopleSearch from '@/components/people-search';
import UnfriendButton from '@/components/unfriend-button';
import { useIsMobile } from '@/hooks/use-mobile';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { show as showConversation } from '@/routes/messages';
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
type FriendsTab = 'friends' | 'incoming' | 'outgoing' | 'suggestions';

function FriendsPanel({
    id,
    active,
    mobile,
    children,
}: {
    id: FriendsTab;
    active: FriendsTab;
    mobile: boolean;
    children: ReactNode;
}) {
    return (
        <div
            id={`friends-panel-${id}`}
            role={mobile ? 'tabpanel' : undefined}
            aria-labelledby={mobile ? `friends-tab-${id}` : undefined}
            className={`${active === id ? 'block' : 'hidden'} friends-directory-panel min-w-0 md:contents`}
        >
            {children}
        </div>
    );
}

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
    const mobile = useIsMobile();
    const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
    const [searchOpen, setSearchOpen] = useState(false);
    const [friendQuery, setFriendQuery] = useState('');
    const finder = useRef<HTMLDialogElement>(null);
    const [finderOpen, setFinderOpen] = useState(false);
    const term = friendQuery.trim().replace(/^@/, '').toLowerCase();
    const visibleFriends =
        mobile && term
            ? friends.filter(
                  (friend) =>
                      friend.name.toLowerCase().includes(term) ||
                      friend.username.toLowerCase().includes(term),
              )
            : friends;
    const tabs = [
        { id: 'friends', label: 'Friends', count: friends.length, icon: Users },
        {
            id: 'incoming',
            label: 'Requests',
            count: incomingRequests.length,
            icon: UserPlus,
        },
        {
            id: 'outgoing',
            label: 'Sent',
            count: outgoingRequests.length,
            icon: Send,
        },
        {
            id: 'suggestions',
            label: 'Suggestions',
            count: suggestions.length,
            icon: Compass,
        },
    ] as const;

    return (
        <SocialPage title="Friends">
            <div className="friends-directory grid gap-3 md:gap-5 lg:grid-cols-2">
                <header className="friends-directory-heading flex items-start justify-between gap-3 md:hidden">
                    <div>
                        <h1 className="text-xl font-extrabold">Friends</h1>
                        <p className="myvibe-muted text-xs">
                            Stay connected with your people.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="myvibe-primary grid size-10 shrink-0 place-items-center rounded-full"
                        aria-label="Find friends"
                        title="Find friends"
                        onClick={() => {
                            setFinderOpen(true);
                            finder.current?.showModal();
                        }}
                    >
                        <UserPlus size={19} aria-hidden="true" />
                    </button>
                </header>
                <div
                    role="tablist"
                    aria-label="Friend categories"
                    className="friends-directory-tabs grid grid-cols-4 md:hidden"
                    onKeyDown={(event) => {
                        if (
                            ![
                                'ArrowLeft',
                                'ArrowRight',
                                'Home',
                                'End',
                            ].includes(event.key)
                        )
                            return;
                        event.preventDefault();
                        const index = tabs.findIndex(
                            (tab) => tab.id === activeTab,
                        );
                        const next =
                            event.key === 'Home'
                                ? tabs[0]
                                : event.key === 'End'
                                  ? tabs[tabs.length - 1]
                                  : tabs[
                                        (index +
                                            (event.key === 'ArrowRight'
                                                ? 1
                                                : -1) +
                                            tabs.length) %
                                            tabs.length
                                    ];
                        setActiveTab(next.id);
                        event.currentTarget
                            .querySelector<HTMLButtonElement>(
                                `#friends-tab-${next.id}`,
                            )
                            ?.focus();
                    }}
                >
                    {tabs.map(({ icon: Icon, ...tab }) => (
                        <button
                            key={tab.id}
                            id={`friends-tab-${tab.id}`}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            aria-controls={`friends-panel-${tab.id}`}
                            tabIndex={activeTab === tab.id ? 0 : -1}
                            aria-label={`${tab.label} (${tab.count})`}
                            className="friends-directory-tab"
                            onClick={() => setActiveTab(tab.id)}
                        >
                            <span className="relative">
                                <Icon size={17} aria-hidden="true" />
                                {!!tab.count && (
                                    <span
                                        className="myvibe-unread"
                                        aria-hidden="true"
                                    >
                                        {tab.count > 99 ? '99+' : tab.count}
                                    </span>
                                )}
                            </span>
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </div>
                <FriendsPanel id="incoming" active={activeTab} mobile={mobile}>
                    <RequestList people={incomingRequests} incoming />
                </FriendsPanel>
                <FriendsPanel id="outgoing" active={activeTab} mobile={mobile}>
                    <RequestList people={outgoingRequests} incoming={false} />
                </FriendsPanel>
                <FriendsPanel id="friends" active={activeTab} mobile={mobile}>
                    <Card
                        title={`${mobile ? 'Friends' : 'Your friends'} (${friends.length})`}
                        action={
                            <button
                                type="button"
                                className="friends-directory-icon md:hidden"
                                aria-label={
                                    searchOpen
                                        ? 'Close friend search'
                                        : 'Search your friends'
                                }
                                aria-expanded={searchOpen}
                                aria-controls="friend-directory-search"
                                onClick={() => {
                                    setSearchOpen(!searchOpen);
                                    if (searchOpen) setFriendQuery('');
                                }}
                            >
                                {searchOpen ? (
                                    <X size={17} aria-hidden="true" />
                                ) : (
                                    <Search size={17} aria-hidden="true" />
                                )}
                            </button>
                        }
                    >
                        {searchOpen && (
                            <div
                                className="mb-3 md:hidden"
                                id="friend-directory-search"
                            >
                                <input
                                    autoFocus
                                    type="search"
                                    value={friendQuery}
                                    onChange={(event) =>
                                        setFriendQuery(
                                            event.currentTarget.value,
                                        )
                                    }
                                    aria-label="Search your friends"
                                    placeholder="Name or username"
                                    className="myvibe-secondary w-full rounded-lg border px-3 py-2 text-sm"
                                />
                            </div>
                        )}
                        {visibleFriends.length ? (
                            <ul className="space-y-3 md:space-y-4">
                                {visibleFriends.map((p) => (
                                    <li
                                        key={p.id}
                                        className="flex items-center justify-between gap-2 md:flex-wrap"
                                    >
                                        <div className="friends-directory-person relative min-w-0 flex-1 md:flex-none">
                                            <Person
                                                name={p.name}
                                                avatarUrl={p.avatarUrl}
                                                username={p.username}
                                                url={p.profileUrl}
                                            />
                                            {p.online && (
                                                <span
                                                    className="friends-directory-online md:hidden"
                                                    role="img"
                                                    title="Online now"
                                                    aria-label="Online now"
                                                />
                                            )}
                                            <p className="hidden text-xs text-slate-500 md:block">
                                                {p.online
                                                    ? 'Online now'
                                                    : 'On AkonNi'}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-0.5 md:gap-3">
                                            <Form
                                                action={`/friends/${p.id}/featured`}
                                                method={
                                                    p.isFeatured
                                                        ? 'delete'
                                                        : 'post'
                                                }
                                                options={{
                                                    preserveScroll: true,
                                                }}
                                            >
                                                {({ processing }) => (
                                                    <button
                                                        type="submit"
                                                        disabled={processing}
                                                        aria-pressed={
                                                            !!p.isFeatured
                                                        }
                                                        aria-label={`${p.isFeatured ? 'Unfeature' : 'Feature'} ${p.name}`}
                                                        title={
                                                            p.isFeatured
                                                                ? 'Remove from featured friends'
                                                                : 'Feature friend'
                                                        }
                                                        className="text-xs font-bold text-violet-700"
                                                    >
                                                        <span className="friends-directory-icon md:hidden">
                                                            <Star
                                                                size={17}
                                                                className={
                                                                    p.isFeatured
                                                                        ? 'fill-amber-100 text-amber-500'
                                                                        : 'myvibe-muted'
                                                                }
                                                                aria-hidden="true"
                                                            />
                                                        </span>
                                                        <span className="hidden md:inline">
                                                            {p.isFeatured
                                                                ? 'Unfeature'
                                                                : 'Feature'}
                                                        </span>
                                                    </button>
                                                )}
                                            </Form>
                                            <div className="hidden md:block">
                                                <UnfriendButton
                                                    friendshipId={
                                                        p.friendshipId
                                                    }
                                                    name={p.name}
                                                />
                                            </div>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <button
                                                        type="button"
                                                        className="friends-directory-icon myvibe-muted md:hidden"
                                                        aria-label={`Options for ${p.name}`}
                                                    >
                                                        <EllipsisVertical
                                                            size={18}
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem asChild>
                                                        <Link
                                                            href={showConversation(
                                                                p.id,
                                                            )}
                                                        >
                                                            <MessageCircle
                                                                size={16}
                                                                aria-hidden="true"
                                                            />
                                                            Message
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <UnfriendButton
                                                        friendshipId={
                                                            p.friendshipId
                                                        }
                                                        name={p.name}
                                                        menuItem
                                                    />
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-slate-500">
                                {friends.length
                                    ? 'No friends match your search.'
                                    : 'Your circle starts here.'}
                            </p>
                        )}
                    </Card>
                </FriendsPanel>
                <FriendsPanel
                    id="suggestions"
                    active={activeTab}
                    mobile={mobile}
                >
                    <Card title="People you may know">
                        {suggestions.length ? (
                            <ul className="space-y-4">
                                {suggestions.map((p) => (
                                    <li
                                        key={p.id}
                                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                                    >
                                        <div className="friends-directory-person min-w-0">
                                            <Person
                                                name={p.name}
                                                avatarUrl={p.avatarUrl}
                                                username={p.username}
                                            />
                                            {p.bio && (
                                                <p className="mt-1 text-xs wrap-anywhere text-slate-500">
                                                    {p.bio}
                                                </p>
                                            )}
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
                </FriendsPanel>
                <dialog
                    ref={finder}
                    onClose={() => setFinderOpen(false)}
                    aria-labelledby="friend-finder-title"
                    className="myvibe-panel friend-finder-dialog m-auto max-h-[85dvh] w-[min(92vw,26rem)] overflow-auto rounded-2xl border p-4 backdrop:bg-black/40"
                >
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <h2
                            id="friend-finder-title"
                            className="text-lg font-extrabold"
                        >
                            Find friends
                        </h2>
                        <button
                            type="button"
                            className="myvibe-secondary grid size-8 shrink-0 place-items-center rounded-full"
                            aria-label="Close Find friends"
                            onClick={() => finder.current?.close()}
                        >
                            <X size={18} aria-hidden="true" />
                        </button>
                    </div>
                    {finderOpen && <PeopleSearch findFriends />}
                </dialog>
            </div>
        </SocialPage>
    );
}
