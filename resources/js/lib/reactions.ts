export const reactions = {
    love: { label: 'Love', emoji: '❤️' },
    happy: { label: 'Happy', emoji: '😊' },
    haha: { label: 'Haha', emoji: '😂' },
    wow: { label: 'Wow', emoji: '😮' },
    support: { label: 'Support', emoji: '👏' },
    sad: { label: 'Sad', emoji: '😢' },
    cry: { label: 'Cry', emoji: '😭' },
    angry: { label: 'Angry', emoji: '😡' },
};

export type Reaction = string;

const emojiNames = new Map<Reaction, string>();

export function rememberEmojiName(type: Reaction, name: string) {
    emojiNames.set(type, name);
}

export function reactionInfo(type: Reaction) {
    return Object.hasOwn(reactions, type)
        ? reactions[type as keyof typeof reactions]
        : { label: emojiNames.get(type) ?? type, emoji: type };
}

// A saved emoji can be visible before the optional catalog has loaded.
export function reactionCaption(type: Reaction) {
    const { label, emoji } = reactionInfo(type);
    return label === emoji ? null : label;
}

export const reactionTypes = Object.keys(reactions) as Reaction[];
export const legacyReactions = ['love', 'happy', 'haha', 'wow', 'support'];
export const reactionClientHeaders = { 'X-Akonni-Reaction-Version': '1' };

export function reactionPickerPosition(
    anchor: Pick<DOMRect, 'top' | 'bottom' | 'left' | 'right'>,
    picker: Pick<DOMRect, 'width' | 'height'>,
    viewport: Pick<DOMRect, 'top' | 'left' | 'width' | 'height'>,
) {
    const gap = 8;
    const right = viewport.left + viewport.width;
    const bottom = viewport.top + viewport.height;
    const above = anchor.top - gap - picker.height;
    const below = anchor.bottom + gap;
    const minTop = viewport.top + gap;
    const maxTop = bottom - gap - picker.height;
    const preferredTop = above >= minTop ? above : below;

    return {
        left: Math.max(
            viewport.left + gap,
            Math.min(anchor.left, right - gap - picker.width),
        ),
        top: Math.max(minTop, Math.min(preferredTop, maxTop)),
        visible:
            anchor.bottom > viewport.top &&
            anchor.top < bottom &&
            anchor.right > viewport.left &&
            anchor.left < right,
    };
}

export function summarizeReactions(counts: Partial<Record<Reaction, number>>) {
    const ranked = Object.keys(counts)
        .filter((type) => (counts[type] ?? 0) > 0)
        .sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));

    return {
        ranked,
        total: ranked.reduce((sum, type) => sum + (counts[type] ?? 0), 0),
    };
}
