export const reactions = {
    love: { label: 'Love', emoji: '❤️' },
    happy: { label: 'Happy', emoji: '😊' },
    haha: { label: 'Haha', emoji: '😂' },
    wow: { label: 'Wow', emoji: '😮' },
    support: { label: 'Support', emoji: '👏' },
};

export type Reaction = keyof typeof reactions;

export const reactionTypes = Object.keys(reactions) as Reaction[];

export function summarizeReactions(counts: Partial<Record<Reaction, number>>) {
    const ranked = reactionTypes
        .filter((type) => (counts[type] ?? 0) > 0)
        .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));

    return {
        ranked,
        total: ranked.reduce((sum, type) => sum + (counts[type] ?? 0), 0),
    };
}
