import type { CSSProperties } from 'react';

export type FriendNotePromptKey =
    | 'core_memory'
    | 'three_words'
    | 'how_we_met'
    | 'best_laugh'
    | 'our_song'
    | 'favorite_trait'
    | 'inside_joke'
    | 'future_plan';

export type FriendNotePrompt = {
    key: FriendNotePromptKey;
    label: string;
    starter: string;
    placeholder: string;
    featured?: boolean;
    background: CSSProperties;
    accentColor: string;
};

function svgDataUri(svg: string): string {
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const coreMemorySvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='none' stroke='#b45309' stroke-opacity='0.14' stroke-width='2'>
        <rect x='144' y='16' width='58' height='68' rx='4' transform='rotate(7 173 50)'/>
        <rect x='150' y='22' width='46' height='42' rx='2' transform='rotate(7 173 50)'/>
        <circle cx='186' cy='92' r='10' stroke-dasharray='3 3'/>
        <path d='M16 96 C48 76, 78 112, 118 86' stroke-dasharray='4 5'/>
        <circle cx='28' cy='26' r='5'/>
        <circle cx='44' cy='20' r='2.5'/>
      </g>
      <path d='M16 32h180M16 56h180M16 80h180M16 104h180' stroke='#92400e' stroke-opacity='0.06' stroke-width='1'/>
    </svg>`,
);

const threeWordsSvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='#6d28d9' fill-opacity='0.11' font-family='system-ui, sans-serif' font-weight='800'>
        <circle cx='122' cy='48' r='16' fill='none' stroke='#6d28d9' stroke-opacity='0.13' stroke-width='2'/>
        <text x='122' y='54' font-size='16' text-anchor='middle'>1</text>
        <circle cx='160' cy='68' r='16' fill='none' stroke='#6d28d9' stroke-opacity='0.13' stroke-width='2'/>
        <text x='160' y='74' font-size='16' text-anchor='middle'>2</text>
        <circle cx='196' cy='44' r='16' fill='none' stroke='#6d28d9' stroke-opacity='0.13' stroke-width='2'/>
        <text x='196' y='50' font-size='16' text-anchor='middle'>3</text>
      </g>
      <g fill='#6d28d9' fill-opacity='0.08'>
        <circle cx='26' cy='92' r='4'/>
        <circle cx='40' cy='92' r='4'/>
        <circle cx='54' cy='92' r='4'/>
      </g>
    </svg>`,
);

const howWeMetSvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='none' stroke='#0f766e' stroke-opacity='0.15' stroke-width='2.2' stroke-linecap='round'>
        <circle cx='152' cy='38' r='11'/>
        <path d='M134 78c2-14 34-14 36 0'/>
        <circle cx='186' cy='44' r='10'/>
        <path d='M170 80c2-12 30-12 32 0'/>
        <path d='M18 92c34-24 68 8 106-14' stroke-dasharray='5 5'/>
        <path d='M168 24l4-4 4 4' />
      </g>
      <g fill='#0f766e' fill-opacity='0.12'>
        <circle cx='18' cy='92' r='4'/>
        <circle cx='124' cy='78' r='4'/>
      </g>
    </svg>`,
);

const bestLaughSvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='#d97706' fill-opacity='0.15'>
        <path d='M176 22l4 10 10 4-10 4-4 10-4-10-10-4 10-4z'/>
        <circle cx='146' cy='36' r='4'/>
        <circle cx='198' cy='74' r='5'/>
        <rect x='154' y='78' width='12' height='4' rx='2' transform='rotate(-24 160 80)'/>
        <rect x='128' y='64' width='10' height='4' rx='2' transform='rotate(30 133 66)'/>
        <circle cx='28' cy='86' r='3.5'/>
      </g>
    </svg>`,
);

const ourSongSvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='none' stroke='#be185d' stroke-opacity='0.14' stroke-width='2.2' stroke-linecap='round'>
        <path d='M154 70V34l32-8v36'/>
        <ellipse cx='148' cy='72' rx='7' ry='5' transform='rotate(-15 148 72)'/>
        <ellipse cx='180' cy='64' rx='7' ry='5' transform='rotate(-15 180 64)'/>
        <path d='M118 82v-14M126 82v-22M134 82v-10'/>
        <path d='M16 96c28-10 52 8 82-4'/>
      </g>
    </svg>`,
);

const favoriteTraitSvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='none' stroke='#9333ea' stroke-opacity='0.14' stroke-width='2' stroke-linejoin='round'>
        <path d='M174 20l6 13 14 2-10 10 2 14-12-6-12 6 2-14-10-10 14-2z'/>
        <path d='M140 66l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'/>
        <circle cx='196' cy='82' r='3'/>
        <path d='M22 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z'/>
      </g>
    </svg>`,
);

const insideJokeSvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='none' stroke='#c2410c' stroke-opacity='0.14' stroke-width='2' stroke-linejoin='round'>
        <rect x='132' y='24' width='68' height='42' rx='14'/>
        <path d='M150 66l-8 14 18-14'/>
      </g>
      <g fill='#c2410c' fill-opacity='0.14'>
        <circle cx='152' cy='45' r='3'/>
        <circle cx='166' cy='45' r='3'/>
        <circle cx='180' cy='45' r='3'/>
      </g>
    </svg>`,
);

const futurePlanSvg = svgDataUri(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='120' viewBox='0 0 220 120'>
      <g fill='none' stroke='#0369a1' stroke-opacity='0.15' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>
        <path d='M198 22l-46 22 18 8 8 18z'/>
        <path d='M198 22l-28 30'/>
        <path d='M18 94c38 0 68-42 124-38' stroke-dasharray='5 5'/>
      </g>
    </svg>`,
);

const linedPaper =
    'repeating-linear-gradient(to bottom, transparent 0, transparent 27px, color-mix(in srgb, currentColor 7%, transparent) 28px)';

export const friendNotePrompts: FriendNotePrompt[] = [
    {
        key: 'core_memory',
        label: 'Core memory',
        starter: 'Core memory with you: ',
        placeholder: 'A moment together you still smile about…',
        featured: true,
        accentColor: '#b45309',
        background: {
            backgroundColor:
                'color-mix(in srgb, #f59e0b 11%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${coreMemorySvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
    {
        key: 'three_words',
        label: '3 words',
        starter: '3 words to describe you: ',
        placeholder: 'e.g. chaotic, loyal, always caffeinated…',
        featured: true,
        accentColor: '#6d28d9',
        background: {
            backgroundColor:
                'color-mix(in srgb, #8b5cf6 10%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${threeWordsSvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
    {
        key: 'how_we_met',
        label: 'How we met',
        starter: 'How we met: ',
        placeholder: 'The story of how our friendship started…',
        featured: true,
        accentColor: '#0f766e',
        background: {
            backgroundColor:
                'color-mix(in srgb, #14b8a6 10%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${howWeMetSvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
    {
        key: 'best_laugh',
        label: 'Best laugh',
        starter: 'Hardest we ever laughed: ',
        placeholder: 'That one time we couldn’t stop laughing…',
        accentColor: '#d97706',
        background: {
            backgroundColor:
                'color-mix(in srgb, #eab308 11%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${bestLaughSvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
    {
        key: 'our_song',
        label: 'Our song',
        starter: 'Song that reminds me of you: ',
        placeholder: 'Track title + artist that matches their vibe…',
        accentColor: '#be185d',
        background: {
            backgroundColor:
                'color-mix(in srgb, #ec4899 9%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${ourSongSvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
    {
        key: 'favorite_trait',
        label: 'Favorite thing',
        starter: 'My favorite thing about you: ',
        placeholder: 'Something you always appreciate about them…',
        accentColor: '#9333ea',
        background: {
            backgroundColor:
                'color-mix(in srgb, #a855f7 10%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${favoriteTraitSvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
    {
        key: 'inside_joke',
        label: 'Inside joke',
        starter: 'Our inside joke: ',
        placeholder: 'The quote or moment only you two get…',
        accentColor: '#c2410c',
        background: {
            backgroundColor:
                'color-mix(in srgb, #f97316 10%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${insideJokeSvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
    {
        key: 'future_plan',
        label: 'Next hangout',
        starter: 'We still need to: ',
        placeholder: 'A trip, cafe, or plan to do together soon…',
        accentColor: '#0369a1',
        background: {
            backgroundColor:
                'color-mix(in srgb, #0ea5e9 10%, var(--myvibe-input-background, var(--myvibe-panel-color, white)))',
            backgroundImage: `${futurePlanSvg}, ${linedPaper}`,
            backgroundRepeat: 'no-repeat, repeat',
            backgroundPosition: 'right bottom, left top',
            backgroundSize: '220px 120px, 100% 28px',
        },
    },
];

export const defaultNotebookBackground: CSSProperties = {
    backgroundImage: linedPaper,
    backgroundRepeat: 'repeat',
    backgroundPosition: 'left top',
    backgroundSize: '100% 28px',
};

export function findFriendNotePrompt(
    key: string | null | undefined,
): FriendNotePrompt | null {
    if (!key) return null;
    return friendNotePrompts.find((prompt) => prompt.key === key) ?? null;
}

export function switchFriendNoteDraft(
    drafts: Partial<Record<FriendNotePromptKey | 'free', string>>,
    selectedPrompt: FriendNotePromptKey | null,
    body: string,
    key: FriendNotePromptKey,
) {
    const savedDrafts = { ...drafts, [selectedPrompt ?? 'free']: body };
    const nextPrompt = selectedPrompt === key ? null : key;
    const prompt = findFriendNotePrompt(nextPrompt);

    return {
        drafts: savedDrafts,
        selectedPrompt: nextPrompt,
        body:
            savedDrafts[nextPrompt ?? 'free'] ??
            (prompt ? `${prompt.starter.trimEnd()}\n` : ''),
    };
}
