import { Link } from '@inertiajs/react';
import { Check, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { FriendNoteComposer } from '@/components/friend-note';
import MemberAvatar from '@/components/member-avatar';
import { index as friendsIndex } from '@/routes/friends';
import { Card, SocialPage } from './ui';

type Friend = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
};

export default function FriendNotes({ friends }: { friends: Friend[] }) {
    const [query, setQuery] = useState('');
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [sentTo, setSentTo] = useState<string | null>(null);
    const picker = useRef<HTMLDialogElement>(null);
    const searchField = useRef<HTMLInputElement>(null);
    const selected = friends.find((friend) => friend.id === selectedId);
    const term = query.trim().replace(/^@+/, '').toLocaleLowerCase();
    const matches = friends.filter((friend) =>
        [friend.name, friend.username].some((value) =>
            value.toLocaleLowerCase().includes(term),
        ),
    );

    function chooseFriend(friend: Friend) {
        setSelectedId(friend.id);
        setQuery('');
        setSentTo(null);
        picker.current?.close();
    }

    function openPicker() {
        setQuery('');
        picker.current?.showModal();
        searchField.current?.focus();
    }

    return (
        <SocialPage title="Friend Notes">
            <div className="grid min-w-0 items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                <Card title="Write to a friend">
                    {selected ? (
                        <div className="flex min-w-0 flex-wrap items-center gap-3">
                            <MemberAvatar
                                name={selected.name}
                                avatarUrl={selected.avatarUrl}
                            />
                            <div className="min-w-0 flex-1 wrap-anywhere">
                                <p className="text-sm font-bold">
                                    {selected.name}
                                </p>
                                <p className="myvibe-muted text-xs">
                                    @{selected.username}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="myvibe-secondary rounded-full px-3 py-1.5 text-xs font-bold"
                                onClick={openPicker}
                            >
                                Change
                            </button>
                        </div>
                    ) : friends.length > 0 ? (
                        <button
                            type="button"
                            onClick={openPicker}
                            className="myvibe-secondary flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold"
                        >
                            <Search
                                size={17}
                                className="shrink-0"
                                aria-hidden="true"
                            />
                            Choose or search for a friend
                        </button>
                    ) : (
                        <p className="myvibe-muted text-sm">
                            Make a connection first.{' '}
                            <Link
                                href={friendsIndex.url()}
                                className="font-bold underline"
                            >
                                Find friends
                            </Link>
                            .
                        </p>
                    )}
                </Card>
                <div className="min-w-0">
                    {sentTo && (
                        <p
                            role="status"
                            className="myvibe-panel mb-4 flex items-center gap-2 rounded-xl p-3 text-sm font-bold"
                        >
                            <Check
                                size={18}
                                className="shrink-0"
                                aria-hidden="true"
                            />
                            Your Friend Note was sent to {sentTo} for approval.
                        </p>
                    )}
                    <FriendNoteComposer
                        profileId={selected?.id}
                        profileName={selected?.name}
                        defaultPrompt="core_memory"
                        onSent={() => setSentTo(selected?.name ?? null)}
                    />
                </div>
            </div>
            <dialog
                ref={picker}
                aria-labelledby="friend-note-picker-title"
                className="myvibe-panel m-auto max-h-[85dvh] w-[min(92vw,26rem)] overflow-auto rounded-2xl border p-4 backdrop:bg-black/40"
            >
                <div className="mb-3 flex items-center justify-between gap-3">
                    <h2
                        id="friend-note-picker-title"
                        className="text-lg font-extrabold"
                    >
                        Choose a friend
                    </h2>
                    <button
                        type="button"
                        className="myvibe-secondary grid size-8 shrink-0 place-items-center rounded-full"
                        aria-label="Close friend search"
                        onClick={() => picker.current?.close()}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
                <label className="flex min-w-0 items-center gap-2 rounded-xl border border-current/20 px-3">
                    <Search size={17} className="shrink-0" aria-hidden="true" />
                    <input
                        ref={searchField}
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search name or username"
                        aria-label="Search your friends"
                        className="min-w-0 flex-1 border-0! bg-transparent! px-0 py-2.5 text-sm outline-none!"
                    />
                </label>
                <ul
                    className="mt-3 max-h-[min(50dvh,24rem)] space-y-1 overflow-y-auto overscroll-contain"
                    aria-label="Friends to write to"
                >
                    {matches.map((friend) => (
                        <li key={friend.id}>
                            <button
                                type="button"
                                aria-pressed={selectedId === friend.id}
                                onClick={() => chooseFriend(friend)}
                                className="flex w-full min-w-0 items-center gap-3 rounded-xl p-2 text-left hover:bg-current/5"
                            >
                                <MemberAvatar
                                    name={friend.name}
                                    avatarUrl={friend.avatarUrl}
                                />
                                <span className="min-w-0 flex-1 wrap-anywhere">
                                    <span className="block text-sm font-bold">
                                        {friend.name}
                                    </span>
                                    <span className="myvibe-muted block text-xs">
                                        @{friend.username}
                                    </span>
                                </span>
                                {friend.id === selectedId && (
                                    <Check size={18} aria-hidden="true" />
                                )}
                            </button>
                        </li>
                    ))}
                </ul>
                {matches.length === 0 && (
                    <p className="myvibe-muted mt-2 text-sm">
                        No matching friends.
                    </p>
                )}
            </dialog>
        </SocialPage>
    );
}
