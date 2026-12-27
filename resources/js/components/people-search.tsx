import { Form, Link } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useInitials } from '@/hooks/use-initials';
import { search } from '@/routes/people';
import { show } from '@/routes/profiles';
import { store as addFriend } from '@/routes/friends';

type Person = {
    id?: number;
    name: string;
    username: string;
    avatarUrl: string | null;
};

export default function PeopleSearch({
    findFriends = false,
}: {
    findFriends?: boolean;
}) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const term = query.trim().replace(/^@+/, '').trim();
    const canSearch = (term.match(/[^\s\p{Cf}]/gu)?.length ?? 0) >= 3;

    function close() {
        setOpen(false);
        setQuery('');
    }

    useEffect(() => {
        if (!open || findFriends) return;
        function outside(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !root.current?.contains(event.target)
            )
                setOpen(false);
        }
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [open, findFriends]);

    return (
        <div
            ref={root}
            className={
                findFriends
                    ? 'people-search friend-finder-search'
                    : 'people-search'
            }
            role="search"
            aria-label={findFriends ? 'Find friends' : 'People'}
            onBlur={(event) => {
                if (findFriends) return;
                if (
                    event.relatedTarget &&
                    !event.currentTarget.contains(event.relatedTarget)
                )
                    setOpen(false);
            }}
            onKeyDown={(event) => {
                if (findFriends) return;
                if (event.key === 'Escape') {
                    event.preventDefault();
                    input.current?.focus();
                    close();
                    return;
                }
                const links = Array.from(
                    event.currentTarget.querySelectorAll('a'),
                );
                if (
                    event.key === 'Enter' &&
                    event.target === input.current &&
                    !event.nativeEvent.isComposing
                ) {
                    event.preventDefault();
                    links[0]?.click();
                }
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    setOpen(true);
                    if (!links.length) return;
                    event.preventDefault();
                    const current = links.indexOf(
                        event.target as HTMLAnchorElement,
                    );
                    const next = current + (event.key === 'ArrowDown' ? 1 : -1);
                    (links[next] ?? input.current)?.focus();
                }
            }}
        >
            <label className="akonni-search-field flex items-center gap-2 rounded-[inherit] px-3">
                <Search size={17} className="shrink-0" aria-hidden />
                <input
                    ref={input}
                    type="search"
                    aria-label="Search people by name or username"
                    placeholder={
                        findFriends ? 'Name or username' : 'Search people'
                    }
                    autoFocus={findFriends}
                    autoComplete="off"
                    maxLength={80}
                    value={query}
                    onFocus={() => setOpen(true)}
                    onClick={() => setOpen(true)}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(true);
                    }}
                    className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-current/70"
                />
            </label>
            {open && term && !canSearch && (
                <p className="people-results" role="status">
                    Type at least 3 characters to search.
                </p>
            )}
            {open && canSearch && (
                <SearchResults
                    key={term}
                    term={term}
                    onSelect={close}
                    findFriends={findFriends}
                />
            )}
        </div>
    );
}

function SearchResults({
    term,
    onSelect,
    findFriends,
}: {
    term: string;
    onSelect: () => void;
    findFriends: boolean;
}) {
    const initials = useInitials();
    const [people, setPeople] = useState<Person[]>([]);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState<'loading' | 'more' | 'done' | 'error'>(
        'loading',
    );
    const [retry, setRetry] = useState(0);
    const [sent, setSent] = useState<number[]>([]);

    useEffect(() => {
        const controller = new AbortController();
        const timer = window.setTimeout(
            async () => {
                try {
                    const response = await fetch(
                        search.url({
                            query: {
                                q: term,
                                page,
                                ...(findFriends ? { find_friends: 1 } : {}),
                            },
                        }),
                        {
                            signal: controller.signal,
                            headers: { Accept: 'application/json' },
                        },
                    );
                    if (!response.ok) throw new Error();
                    const data: { people: Person[]; more: boolean } =
                        await response.json();
                    if (controller.signal.aborted) return;
                    setPeople((current) => [...current, ...data.people]);
                    setStatus(data.more ? 'more' : 'done');
                } catch {
                    if (!controller.signal.aborted) setStatus('error');
                }
            },
            page === 1 ? 250 : 0,
        );
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [term, page, retry, findFriends]);

    return (
        <div className="people-results" aria-label="People results">
            {people.map((person) => {
                const personId = person.id;
                const requested =
                    personId !== undefined && sent.includes(personId);
                return (
                    <div
                        key={person.username}
                        className={
                            findFriends ? 'flex items-center gap-1' : undefined
                        }
                    >
                        <Link
                            href={show(person.username)}
                            onClick={onSelect}
                            className="flex min-w-0 flex-1 items-center gap-3 p-2"
                        >
                            {person.avatarUrl ? (
                                <img
                                    src={person.avatarUrl}
                                    alt=""
                                    className="size-10 shrink-0 rounded-full object-cover"
                                />
                            ) : (
                                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-(--myvibe-button-background,#514a88) font-bold text-(--myvibe-button-text,white)">
                                    {initials(person.name)}
                                </span>
                            )}
                            <span className="min-w-0">
                                <span className="block truncate font-bold">
                                    {person.name}
                                </span>
                                <span className="block truncate text-xs">
                                    @{person.username}
                                </span>
                            </span>
                        </Link>
                        {findFriends && personId !== undefined && (
                            <Form
                                action={addFriend(personId)}
                                options={{ preserveScroll: true }}
                                onSuccess={() =>
                                    setSent((current) => [...current, personId])
                                }
                            >
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        disabled={processing || requested}
                                        aria-label={
                                            requested
                                                ? `Request sent to ${person.name}`
                                                : `Add ${person.name}`
                                        }
                                        className="myvibe-primary shrink-0 rounded-full px-3 py-1.5 text-xs font-bold disabled:opacity-60"
                                    >
                                        {requested
                                            ? 'Sent'
                                            : processing
                                              ? 'Sending…'
                                              : 'Add'}
                                    </button>
                                )}
                            </Form>
                        )}
                    </div>
                );
            })}
            <div role="status">
                {status === 'loading' && <p className="p-3">Searching…</p>}
                {status === 'done' && !people.length && (
                    <p className="p-3">
                        {findFriends
                            ? 'No new friends match your search. Try another name or username.'
                            : 'No people found. Try another name or username.'}
                    </p>
                )}
                {status === 'error' && (
                    <p className="p-3">
                        Search unavailable. Try again shortly.
                    </p>
                )}
            </div>
            {(status === 'more' || status === 'error') && (
                <button
                    type="button"
                    className="w-full p-2 font-semibold"
                    onClick={() => {
                        setStatus('loading');
                        if (status === 'error') setRetry((value) => value + 1);
                        else setPage((value) => value + 1);
                    }}
                >
                    {status === 'error' ? 'Retry' : 'Show more people'}
                </button>
            )}
        </div>
    );
}
