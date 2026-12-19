import { Link } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useInitials } from '@/hooks/use-initials';
import { search } from '@/routes/people';
import { show } from '@/routes/profiles';

type Person = { name: string; username: string; avatarUrl: string | null };

export default function PeopleSearch() {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const root = useRef<HTMLDivElement>(null);
    const term = query.trim().replace(/^@+/, '').trim();

    function close() {
        setOpen(false);
        setQuery('');
    }

    useEffect(() => {
        if (!open) return;
        function outside(event: PointerEvent) {
            if (
                event.target instanceof Node &&
                !root.current?.contains(event.target)
            )
                setOpen(false);
        }
        document.addEventListener('pointerdown', outside);
        return () => document.removeEventListener('pointerdown', outside);
    }, [open]);

    return (
        <div
            ref={root}
            className="people-search"
            data-open={open || undefined}
            role="search"
            aria-label="People"
            onBlur={(event) => {
                if (
                    event.relatedTarget &&
                    !event.currentTarget.contains(event.relatedTarget)
                )
                    setOpen(false);
            }}
            onKeyDown={(event) => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    if (trigger.current?.offsetWidth) {
                        trigger.current.focus();
                    } else {
                        input.current?.focus();
                    }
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
            <button
                type="button"
                ref={trigger}
                className="akonni-search-trigger"
                aria-label="Search people"
                aria-expanded={open}
                onClick={() => {
                    if (open) {
                        close();
                        return;
                    }
                    setOpen(true);
                    requestAnimationFrame(() => input.current?.focus());
                }}
            >
                <Search size={19} aria-hidden="true" />
            </button>
            <label className="akonni-search-field flex items-center gap-2 rounded-[inherit] px-3">
                <Search size={17} className="shrink-0" aria-hidden />
                <input
                    ref={input}
                    type="search"
                    aria-label="Search people by name or username"
                    placeholder="Search people"
                    autoComplete="off"
                    maxLength={80}
                    value={query}
                    onFocus={() => setOpen(true)}
                    onClick={() => setOpen(true)}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(true);
                    }}
                    className="h-10 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-current/70"
                />
            </label>
            {open && term && (
                <SearchResults key={term} term={term} onSelect={close} />
            )}
        </div>
    );
}

function SearchResults({
    term,
    onSelect,
}: {
    term: string;
    onSelect: () => void;
}) {
    const initials = useInitials();
    const [people, setPeople] = useState<Person[]>([]);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState<'loading' | 'more' | 'done' | 'error'>(
        'loading',
    );
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const timer = window.setTimeout(
            async () => {
                try {
                    const response = await fetch(
                        search.url({ query: { q: term, page } }),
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
    }, [term, page, retry]);

    return (
        <div className="people-results" aria-label="People results">
            {people.map((person) => (
                <Link
                    key={person.username}
                    href={show(person.username)}
                    onClick={onSelect}
                    className="flex items-center gap-3 p-2"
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
            ))}
            <div role="status">
                {status === 'loading' && <p className="p-3">Searching…</p>}
                {status === 'done' && !people.length && (
                    <p className="p-3">
                        No people found. Try another name or username.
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
