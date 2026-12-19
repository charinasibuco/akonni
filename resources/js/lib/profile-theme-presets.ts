import type { ProfileThemeStyles } from './profile-theme';

export type ProfileThemePreset = {
    name: string;
    description: string;
    styles: Partial<ProfileThemeStyles>;
};

export const profileThemePresets: ProfileThemePreset[] = [
    {
        name: 'Anime Pop',
        description: 'Kawaii pink with a little sparkle',
        styles: {
            background: '#fff0f8',
            accent: '#ec4899',
            text: '#4a1942',
            font: 'sans',
            pattern: 'sparkles',
            border: 'solid',
            transparency: 88,
        },
    },
    {
        name: 'Sakura Garden',
        description: 'Soft blossoms and warm paper tones',
        styles: {
            background: '#fff7f0',
            accent: '#d96f98',
            text: '#533847',
            font: 'serif',
            pattern: 'floral',
            border: 'soft',
            transparency: 84,
        },
    },
    {
        name: 'Floral Daydream',
        description: 'A bright, gentle flower garden',
        styles: {
            background: '#f1faef',
            accent: '#5d9c72',
            text: '#244c3a',
            font: 'serif',
            pattern: 'floral',
            border: 'soft',
            transparency: 86,
        },
    },
    {
        name: 'Emo Romance',
        description: 'Moody plum, pink hearts, and contrast',
        styles: {
            background: '#211c2b',
            accent: '#f05b91',
            text: '#f8eaf2',
            font: 'mono',
            pattern: 'hearts',
            border: 'dashed',
            transparency: 82,
        },
    },
    {
        name: 'Midnight',
        description: 'Deep navy with a starry night sky',
        styles: {
            background: '#111827',
            accent: '#a78bfa',
            text: '#f1f5f9',
            font: 'sans',
            pattern: 'stars',
            border: 'solid',
            transparency: 86,
        },
    },
    {
        name: 'Minimal',
        description: 'Clean lines and quiet neutral colours',
        styles: {
            background: '#f8fafc',
            accent: '#64748b',
            text: '#1e293b',
            font: 'sans',
            pattern: 'none',
            border: 'soft',
            transparency: 96,
        },
    },
    {
        name: 'Y2K Pop',
        description: 'Playful lilac, hot pink, and checkerboard',
        styles: {
            background: '#fff0fc',
            accent: '#c026d3',
            text: '#3b0764',
            font: 'sans',
            pattern: 'checker',
            border: 'solid',
            transparency: 88,
        },
    },
    {
        name: 'Dark Academia',
        description: 'Bookish serif with warm, dark tones',
        styles: {
            background: '#29231f',
            accent: '#c49a6c',
            text: '#f5ead8',
            font: 'serif',
            pattern: 'grid',
            border: 'soft',
            transparency: 84,
        },
    },
    {
        name: 'Neon Dreams',
        description: 'Electric violet on a midnight canvas',
        styles: {
            background: '#17112c',
            accent: '#22d3ee',
            text: '#f5f3ff',
            font: 'mono',
            pattern: 'grid',
            border: 'solid',
            transparency: 82,
        },
    },
];
