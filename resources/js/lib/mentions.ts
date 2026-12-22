export type Mention = {
    start: number;
    end: number;
    name: string;
    username: string;
};

export type MentionQuery = { start: number; end: number; query: string; explicit: boolean };
export type MentionTextPart = { text: string; username?: string };

export function parseMentions(value: string): { text: string; mentions: Mention[] } {
    const mentions: Mention[] = [];
    let text = '';
    let offset = 0;
    for (const match of value.matchAll(/@\[((?:\\[\\\]]|[^\\\]\r\n])+)\]\(([a-z\d_]+(?:[.-]+[a-z\d_]+)*)\)/giu)) {
        text += value.slice(offset, match.index);
        const name = match[1].replace(/\\([\\\]])/g, '$1');
        mentions.push({ start: text.length, end: text.length + name.length, name, username: match[2] });
        text += name;
        offset = (match.index ?? 0) + match[0].length;
    }
    return { text: text + value.slice(offset), mentions };
}

function plainMentionParts(value: string): MentionTextPart[] {
    if (!value) return [];

    const parts: MentionTextPart[] = [];
    const pattern = /(?<![\p{L}\p{N}_.@-])(@[a-z\d_]+(?:[.-]+[a-z\d_]+)*)/giu;
    let offset = 0;
    for (const match of value.matchAll(pattern)) {
        const index = match.index ?? 0;
        const tag = match[1];
        if (index > offset) parts.push({ text: value.slice(offset, index) });
        parts.push({ text: tag, username: tag.slice(1).toLowerCase() });
        offset = index + tag.length;
    }
    if (offset < value.length || !parts.length) {
        parts.push({ text: value.slice(offset) });
    }
    return parts;
}

export function mentionTextParts(value: string): MentionTextPart[] {
    const { text, mentions } = parseMentions(value);
    const parts: MentionTextPart[] = [];
    let offset = 0;
    for (const mention of mentions) {
        parts.push(...plainMentionParts(text.slice(offset, mention.start)));
        parts.push({ text: mention.name, username: mention.username });
        offset = mention.end;
    }
    parts.push(...plainMentionParts(text.slice(offset)));
    return parts;
}

function serializeMentions(text: string, mentions: Mention[]): string {
    let value = '';
    let offset = 0;
    for (const mention of mentions.sort((first, second) => first.start - second.start)) {
        const name = mention.name.replace(/\\/g, '\\\\').replace(/\]/g, '\\]');
        value += text.slice(offset, mention.start) + `@[${name}](${mention.username})`;
        offset = mention.end;
    }
    return value + text.slice(offset);
}

export function replaceMentionText(value: string, start: number, end: number, replacement: string, tagged?: {name: string; username: string}): string {
    const { text, mentions } = parseMentions(value);
    const shift = replacement.length - (end - start);
    const preserved = mentions.flatMap((mention) => {
        if (mention.end <= start) return [mention];
        if (mention.start >= end) return [{ ...mention, start: mention.start + shift, end: mention.end + shift }];
        return [];
    });
    if (tagged) preserved.push({ ...tagged, start, end: start + tagged.name.length });
    return serializeMentions(text.slice(0, start) + replacement + text.slice(end), preserved);
}

export function updateMentionText(value: string, next: string, cursor = next.length): string {
    const { text } = parseMentions(value);
    if (text === next) return value;
    let start = 0;
    while (start < Math.min(text.length, next.length, cursor) && text[start] === next[start]) start++;
    let suffix = 0;
    while (suffix < Math.min(text.length - start, next.length - start) && text[text.length - 1 - suffix] === next[next.length - 1 - suffix]) suffix++;
    return replaceMentionText(value, start, text.length - suffix, next.slice(start, next.length - suffix));
}

export function findMentionQuery(value: string, cursor: number): MentionQuery | null {
    const { text, mentions } = parseMentions(value);
    const before = text.slice(0, cursor);
    const explicit = before.match(/(?:^|\s)@([\p{L}\p{N}_. ’'-]*)$/u);
    const implicit = before.match(/(?:^|[^\p{L}\p{N}_.@-])([\p{L}\p{N}_.’'-]{3,})$/u);
    const match = explicit ?? implicit;
    if (!match?.[1].trim()) return null;
    const start = cursor - match[1].length - (explicit ? 1 : 0);
    if (mentions.some((mention) => mention.start < cursor && mention.end > start)) return null;
    return { start, end: cursor, query: match[1].trim(), explicit: !!explicit };
}

export function selectMention(value: string, token: MentionQuery, person: {name: string; username: string}): {value: string; cursor: number} {
    const name = person.name.replace(/\s+/g, ' ').trim();
    const { text } = parseMentions(value);
    let start = token.start;
    if (!token.explicit) {
        const before = text.slice(0, token.end);
        for (let candidate = Math.max(0, token.end - name.length); candidate < token.start; candidate++) {
            if ((candidate === 0 || /\s/.test(before[candidate - 1])) && name.toLocaleLowerCase().startsWith(before.slice(candidate).toLocaleLowerCase())) {
                start = candidate;
                break;
            }
        }
    }
    return { value: replaceMentionText(value, start, token.end, `${name} `, { name, username: person.username }), cursor: start + name.length + 1 };
}
