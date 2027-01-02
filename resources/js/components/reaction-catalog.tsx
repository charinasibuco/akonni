import { useLayoutEffect, useRef, useState } from 'react';
import {
    reactionInfo,
    reactionTypes,
    rememberEmojiName,
    type Reaction,
} from '@/lib/reactions';
import categories from '@/lib/reaction-catalog.json';

const tones = ['', '🏻', '🏼', '🏽', '🏾', '🏿'];
const toneNames = [
    'Default',
    'Light',
    'Medium-light',
    'Medium',
    'Medium-dark',
    'Dark',
];
const entries = Object.entries(categories).flatMap(([category, items]) =>
    items.map(([emoji, name, supportsTone, key]) => ({
        type: String(key ?? emoji),
        category,
        emoji: String(emoji),
        name: String(name),
        supportsTone: supportsTone === true,
    })),
);

for (const { type, name, emoji, supportsTone } of entries) {
    rememberEmojiName(type, name);
    if (supportsTone) {
        for (const tone of tones.slice(1)) {
            rememberEmojiName(emoji.replace('\uFE0F', '') + tone, name);
        }
    }
}

for (const type of reactionTypes) {
    if (entries.some((entry) => entry.type === type)) continue;
    const { label, emoji } = reactionInfo(type);
    entries.push({
        type,
        name: label,
        emoji,
        supportsTone: false,
        category: type === 'love' ? 'Hearts' : 'Faces',
    });
}

export default function ReactionCatalog({
    reaction,
    choose,
}: {
    reaction: Reaction | null;
    choose: (type: Reaction) => void;
}) {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('');
    const [tone, setTone] = useState('');
    const search = useRef<HTMLInputElement>(null);
    const results = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        search.current?.focus({ preventScroll: true });
    }, []);
    useLayoutEffect(() => {
        if (results.current) results.current.scrollTop = 0;
    }, [query, category, tone]);

    const words = query.toLowerCase().trim().split(/\s+/);
    const matches = entries.filter(
        ({ name, emoji, category: group }) =>
            (!category || category === group) &&
            words.every((word) =>
                `${name} ${emoji} ${group}`.toLowerCase().includes(word),
            ),
    );
    return (
        <>
            <input
                ref={search}
                type="search"
                aria-label="Search emoji"
                placeholder="Search emoji"
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setCategory('');
                }}
            />
            <div className="grid grid-cols-2 gap-2">
                <select
                    aria-label="Emoji category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                >
                    <option value="">All categories</option>
                    {Object.keys(categories).map((name) => (
                        <option key={name}>{name}</option>
                    ))}
                </select>
                <select
                    aria-label="Skin tone"
                    value={tone}
                    onChange={(event) => setTone(event.target.value)}
                >
                    {tones.map((value, i) => (
                        <option value={value} key={value}>
                            {toneNames[i]} tone
                        </option>
                    ))}
                </select>
            </div>
            {reaction && !reactionTypes.includes(reaction) && (
                <button type="button" onClick={() => choose(reaction)}>
                    Remove {reactionInfo(reaction).emoji} reaction
                </button>
            )}
            {matches.length === 0 && (
                <p role="status" className="py-6 text-center text-sm">
                    No emoji found.
                </p>
            )}
            <div className="reaction-results" ref={results}>
                {matches.map(({ emoji, name, supportsTone, type }) => {
                    const value =
                        supportsTone && tone
                            ? emoji.replace('\uFE0F', '') + tone
                            : type;
                    return (
                        <button
                            key={emoji}
                            type="button"
                            aria-pressed={reaction === value}
                            aria-label={name}
                            title={name}
                            onClick={() => choose(value)}
                        >
                            {reactionInfo(value).emoji}
                        </button>
                    );
                })}
            </div>
        </>
    );
}
