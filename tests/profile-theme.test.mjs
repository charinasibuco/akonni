import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
    backgroundMotion,
    getFeedPostThemeStyle,
    getProfileThemeStyle,
    wallpaperSlugs,
} from '../resources/js/lib/profile-theme.ts';

const presets = ['a', 'b', 'c'].flatMap((batch) =>
    JSON.parse(
        readFileSync(
            new URL(
                `../database/seeders/myvibe-backgrounds-batch-${batch}.json`,
                import.meta.url,
            ),
            'utf8',
        ),
    ),
);

void test('welcome illustrations follow default, dark, pink and neutral profile palettes', () => {
    const themes = [
        [{}, 'actions-default'],
        [
            {
                panel: '#FFFFFF',
                primary: '#7354b8',
                accent: '#7354b8',
                preset_slug: null,
            },
            'actions-default',
        ],
        [
            {
                panel: '#222222',
                primary: '#B91C1C',
                appearance: 'dark',
                background_image: '/images/themes/rock-rebel.webp',
            },
            'actions-dark',
        ],
        [
            { panel: '#FFFFFF', primary: '#B91C63', appearance: 'light' },
            'actions',
        ],
        [
            { panel: '#F1FAFF', primary: '#246CA0', appearance: 'light' },
            'actions-neutral',
        ],
        [
            { panel: '#222222', primary: '#246CA0', appearance: 'dark' },
            'actions-dark',
        ],
    ];

    for (const [theme, artwork] of themes) {
        const style = getProfileThemeStyle(theme);
        const slamBookArtwork = {
            'actions-default': 'slam-book-surprise',
            actions: 'slam-book-surprise-colorful',
            'actions-dark': 'slam-book-surprise-dark',
            'actions-neutral': 'slam-book-surprise-neutral',
        }[artwork];
        assert.equal(
            style['--myvibe-welcome-art-image'],
            `url('/images/welcome/${artwork}.webp')`,
        );
        assert.equal(
            style['--myvibe-slam-book-art-image'],
            `url('/images/slam-book/${slamBookArtwork}.webp')`,
        );
        assert.ok(
            existsSync(
                new URL(
                    `../public/images/slam-book/${slamBookArtwork}.webp`,
                    import.meta.url,
                ),
            ),
        );
        assert.ok(
            existsSync(
                new URL(
                    `../public/images/welcome/${artwork}.webp`,
                    import.meta.url,
                ),
            ),
        );
    }
});

void test('every supplied preset uses its own wallpaper and visual tokens', () => {
    assert.deepEqual(
        presets.map(({ slug }) => slug).sort((a, b) => a.localeCompare(b)),
        [...wallpaperSlugs].sort((a, b) => a.localeCompare(b)),
    );

    for (const preset of presets) {
        const wallpaper = preset.background.suggested_public_url;
        const style = getProfileThemeStyle({
            background: preset.background.color,
            background_image: wallpaper,
            appearance: preset.appearance,
            heading_font: preset.fonts.heading,
            body_font: preset.fonts.body,
            text: preset.colors.text,
            panel: preset.colors.surface,
            panel_radius: preset.panel.radius_px,
            button_background: preset.button.background,
            button_gradient: preset.button.gradient ? preset.slug : null,
            button_radius: preset.button.radius_px,
        });

        assert.ok(
            existsSync(new URL(`../public${wallpaper}`, import.meta.url)),
            preset.slug,
        );
        assert.equal(
            style['--myvibe-heading-font'].includes(preset.fonts.heading),
            true,
            preset.slug,
        );
        assert.equal(
            style.fontFamily.includes(preset.fonts.body),
            true,
            preset.slug,
        );
        assert.equal(
            style['--myvibe-button-gradient'] !== 'none',
            Boolean(preset.button.gradient),
            preset.slug,
        );
        assert.equal(
            style['--myvibe-default-cover'],
            `url("${wallpaper}")`,
            preset.slug,
        );
        assert.equal(
            style['--myvibe-wallpaper'],
            `url("${wallpaper}")`,
            preset.slug,
        );
        assert.equal(
            style['--myvibe-panel-radius'],
            `${preset.panel.radius_px}px`,
            preset.slug,
        );
        assert.equal(
            style['--myvibe-button-background'],
            preset.button.background,
            preset.slug,
        );
        assert.equal(
            style['--myvibe-color-scheme'],
            preset.appearance,
            preset.slug,
        );
    }
});

void test('legacy or invalid motion values stay still and valid template suggestions can be disabled', () => {
    const defaults = {
        motion_effect: 'none',
        motion_intensity: 'gentle',
        motion_speed: 'normal',
    };
    assert.deepEqual(backgroundMotion(), defaults);
    assert.deepEqual(
        backgroundMotion({
            motion_effect: 'constructor',
            motion_intensity: 'anything',
            motion_speed: 5,
        }),
        defaults,
    );
    const preset = {
        motion_effect: 'petals',
        motion_speed: 'slow',
        motion_intensity: 'full',
    };
    assert.deepEqual(backgroundMotion(preset), preset);
    assert.equal(
        backgroundMotion({ ...preset, motion_effect: 'none' }).motion_effect,
        'none',
    );
});

void test('profile avatars follow the panel corner setting', () => {
    for (const [radius, expected] of [
        [4, '0px'],
        [8, '0px'],
        [9, '50%'],
        [32, '50%'],
    ]) {
        const style = getProfileThemeStyle({ panel_radius: radius });
        assert.equal(style['--myvibe-avatar-radius'], expected);
    }
});

void test('unknown wallpapers fall back to the configured colour', () => {
    const style = getProfileThemeStyle({
        background: '#123456',
        background_image: '/unknown.webp',
    });
    assert.equal(style['--myvibe-wallpaper'], 'none');
    assert.equal(
        style['--myvibe-default-cover'],
        'url("/images/themes/dreamy-cloud.webp")',
    );
    assert.equal(style.backgroundColor, '#123456');
});

void test('legacy patterns cannot override the wallpaper layer', () => {
    const style = getProfileThemeStyle({
        background_image: '/images/themes/lavender-diary.webp',
        pattern: 'lavender',
    });

    assert.equal(
        style['--myvibe-wallpaper'],
        'url("/images/themes/lavender-diary.webp")',
    );
    assert.equal(style.backgroundImage, undefined);
    assert.equal(style.backgroundRepeat, undefined);
    assert.equal(style.backgroundSize, undefined);
});

function luminance(hex) {
    const channels = hex.match(/[\da-f]{2}/gi).map((value) => {
        const channel = parseInt(value, 16) / 255;
        return channel <= 0.04045
            ? channel / 12.92
            : ((channel + 0.055) / 1.055) ** 2.4;
    });

    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first, second) {
    const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
}

void test('cover bio and edit icon contrast survives bright and dark photos', () => {
    const themes = presets.map(({ appearance, colors }) => ({
        appearance,
        panel: colors.surface,
        text: colors.text,
        link: colors.link,
    }));
    for (const appearance of ['light', 'dark']) {
        themes.push({
            appearance,
            panel: '#777777',
            text: '#777777',
            link: '#777777',
        });
    }
    for (const theme of themes) {
        const style = getProfileThemeStyle(theme);
        const tint = style['--cover-tint'];
        const alpha = style['--cover-strength'];
        for (const photo of [0, 255]) {
            const surface =
                '#' +
                tint
                    .slice(1)
                    .match(/../g)
                    .map((pair) =>
                        Math.round(
                            parseInt(pair, 16) * alpha + photo * (1 - alpha),
                        )
                            .toString(16)
                            .padStart(2, '0'),
                    )
                    .join('');
            assert.ok(contrast(style['--cover-text'], surface) >= 4.5);
            assert.ok(contrast(style['--cover-icon'], surface) >= 3);
        }
    }
});

void test('preset text and buttons remain readable on their surfaces', () => {
    for (const { slug, colors, button } of presets) {
        for (const [foreground, background] of [
            [colors.text, colors.surface],
            [colors.muted_text, colors.surface],
            [colors.link, colors.surface],
            [colors.input_text, colors.input_background],
            [button.text, button.background],
            [button.text, button.hover_background],
            [button.secondary_text, button.secondary_background],
        ]) {
            assert.ok(
                contrast(foreground, background) >= 4.5,
                `${slug}: ${foreground} on ${background}`,
            );
        }
    }
});

void test('default and low-contrast themes keep links and control labels readable', () => {
    const themes = [
        getProfileThemeStyle({}),
        getProfileThemeStyle({
            panel: '#ffffff',
            text: '#ffffff',
            muted_text: '#ffffff',
            link: '#ffffff',
            button_background: '#ffffff',
            button_text: '#ffffff',
            secondary_background: '#ffffff',
            secondary_text: '#ffffff',
            input_background: '#ffffff',
            input_text: '#ffffff',
        }),
    ];

    for (const style of themes) {
        assert.ok(
            contrast(
                style['--myvibe-text-color'],
                style['--myvibe-panel-color'],
            ) >= 4.5,
            'body text',
        );
        assert.ok(
            contrast(
                style['--myvibe-link-color'],
                style['--myvibe-panel-color'],
            ) >= 4.5,
            'links',
        );
        assert.ok(
            contrast(
                style['--myvibe-muted-color'],
                style['--myvibe-panel-color'],
            ) >= 4.5,
            'muted text',
        );
        assert.ok(
            contrast(
                style['--myvibe-button-text'],
                style['--myvibe-button-background'],
            ) >= 4.5,
            'button labels',
        );
        assert.ok(
            contrast(
                style['--myvibe-button-text'],
                style['--myvibe-button-hover'],
            ) >= 4.5,
            'button hover labels',
        );
        assert.ok(
            contrast(
                style['--myvibe-secondary-text'],
                style['--myvibe-secondary-background'],
            ) >= 4.5,
            'secondary control labels',
        );
        assert.ok(
            contrast(
                style['--myvibe-input-text'],
                style['--myvibe-input-background'],
            ) >= 4.5,
            'input text',
        );
    }
});

void test('discussion text and controls remain readable even when a custom theme uses matching foreground and background colors', () => {
    for (const surface of ['#ffffff', '#181818']) {
        const style = getProfileThemeStyle({
            panel: surface,
            text: surface,
            link: surface,
            muted_text: surface,
            secondary_background: surface,
            secondary_text: surface,
            button_background: surface,
            button_text: surface,
            input_background: surface,
            input_text: surface,
        });

        for (const token of [
            'text',
            'link',
            'muted',
            'secondary-text',
            'primary-text',
            'input-text',
        ]) {
            assert.ok(
                contrast(style[`--myvibe-discussion-${token}`], surface) >= 4.5,
                token,
            );
        }
    }
});

void test('the logo follows the selected theme and responds to draft changes', () => {
    const saved = {
        panel: '#ffffff',
        primary: '#003366',
        link: '#376644',
        accent: '#982244',
        button_background: '#234567',
    };
    const style = getProfileThemeStyle(saved);
    assert.equal(style['--logo-primary'], saved.primary);
    assert.equal(style['--logo-secondary'], saved.link);
    assert.equal(style['--logo-accent'], saved.accent);
    assert.equal(style['--logo-smiley'], saved.button_background);
    assert.equal(style['--logo-face'], '#ffffff');
    const draft = getProfileThemeStyle({ ...saved, primary: '#780049' });
    assert.equal(draft['--logo-primary'], '#780049');
    assert.equal(style['--logo-primary'], saved.primary);
});

void test('low-contrast logo colours remain visible on dark, midtone and light panels', () => {
    function luminance(hex) {
        const channels = hex
            .slice(1)
            .match(/../g)
            .map((pair) => Number.parseInt(pair, 16) / 255)
            .map((n) =>
                n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4,
            );
        return channels.reduce(
            (sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i],
            0,
        );
    }
    function contrast(a, b) {
        const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
        return (high + 0.05) / (low + 0.05);
    }
    for (const panel of ['#ffffff', '#777777', '#17152a', '#000000']) {
        const style = getProfileThemeStyle({
            panel,
            primary: panel,
            link: panel,
            accent: panel,
            button_background: panel,
        });
        for (const key of [
            '--logo-primary',
            '--logo-secondary',
            '--logo-accent',
            '--logo-smiley',
        ]) {
            assert.ok(contrast(style[key], panel) >= 3, key);
        }
        assert.ok(
            contrast(style['--logo-face'], style['--logo-smiley']) >= 4.5,
        );
    }
});

void test('personal wallpaper uses independent screen crops without replacing the cover', () => {
    const photo = '/media/wallpapers/' + 'a'.repeat(40) + '.jpg';
    const artwork = '/images/themes/' + wallpaperSlugs[0] + '.webp';
    const style = getProfileThemeStyle({
        background_image: artwork,
        wallpaper_url: photo,
        wallpaper_mobile_zoom: 155,
        wallpaper_x: 25,
    });
    assert.equal(style['--myvibe-wallpaper'], `url("${photo}")`);
    assert.equal(style['--myvibe-default-cover'], `url("${artwork}")`);
    assert.equal(style['--wallpaper-position'], '25% 50%');
    assert.equal(style['--phone-scale'], 1.55);
    assert.equal(
        getProfileThemeStyle({
            wallpaper_url: 'https://example.com/image.jpg',
        })['--myvibe-wallpaper'],
        'none',
    );
});

void test('feed cards keep the author palette and readable text over bright and dark artwork', () => {
    for (const preset of presets) {
        const theme = {
            ...preset.colors,
            background_image: preset.background.suggested_public_url,
            panel: preset.colors.surface,
        };
        const style = getFeedPostThemeStyle(theme);
        assert.equal(
            style['--myvibe-wallpaper'],
            `url("${theme.background_image}")`,
        );
        assert.equal(style['--myvibe-accent-color'], theme.accent);
        const dark = luminance(theme.panel) < 0.179;
        assert.equal(style['--myvibe-color-scheme'], dark ? 'dark' : 'light');
        const opacity = style['--feed-wallpaper-opacity'];
        assert.ok(opacity >= 0.3 && opacity <= 0.46, preset.slug);

        for (const pixel of [0, 255]) {
            const surface =
                '#' +
                style.backgroundColor
                    .slice(1)
                    .match(/../g)
                    .map((channel) =>
                        Math.round(
                            parseInt(channel, 16) * (1 - opacity) +
                                pixel * opacity,
                        )
                            .toString(16)
                            .padStart(2, '0'),
                    )
                    .join('');
            for (const key of [
                '--myvibe-text-color',
                '--myvibe-muted-color',
                '--myvibe-link-color',
            ]) {
                assert.ok(
                    contrast(style[key], surface) >= 4.5,
                    `${preset.slug} ${key}`,
                );
            }
        }
    }
});
