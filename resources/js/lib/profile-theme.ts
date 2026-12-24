import type { CSSProperties } from 'react';

export const headingFonts = [
    'Fredoka',
    'Playfair Display',
    'Nunito',
    'Baloo 2',
    'Quicksand',
    'Instrument Sans',
    'Oswald',
    'Bebas Neue',
    'Montserrat',
    'Lora',
    'Poppins',
    'Cinzel',
    'Cormorant Garamond',
    'DM Sans',
    'Sora',
    'Space Grotesk',
] as const;
export const bodyFonts = [
    'Nunito',
    'Instrument Sans',
    'Serif',
    'Monospace',
    'Lora',
    'Inter',
    'Barlow',
    'Rajdhani',
    'Quicksand',
] as const;
export const wallpaperSlugs = [
    'sweet-hearts',
    'lavender-diary',
    'sakura-bloom',
    'bubble-pop',
    'dreamy-cloud',
    'kawaii-candy',
    'emo-glow',
    'rock-rebel',
    'music-beat',
    'blue-sadness',
    'broken-hearted',
    'moving-on',
    'in-love',
    'skull-rebel',
    'gothic-rose',
    'moonlight-diary',
    'strawberry-daydream',
    'rainy-blue-hour',
    'nocturne-garden',
    'vinyl-sunset',
    'electric-confetti',
] as const;

export function mobileWallpaperUrl(source: unknown): string | undefined {
    const slug = wallpaperSlugs.find(
        (item) => source === `/images/themes/${item}.webp`,
    );

    return slug ? `/images/themes/${slug}-mobile.webp` : undefined;
}

export const motionEffects = {
    none: 'None',
    'drifting-snow': 'Drifting snow',
    snowflakes: 'Falling snowflakes',
    'slow-rain': 'Slow rain',
    'fast-rain': 'Fast rain',
    petals: 'Cherry blossom petals',
    hearts: 'Floating hearts',
    fireflies: 'Fireflies',
    stars: 'Twinkling stars',
    clouds: 'Moving clouds',
    leaves: 'Autumn leaves',
    sparks: 'Subtle neon sparks',
};

export type BackgroundMotion = {
    motion_effect: keyof typeof motionEffects;
    motion_intensity: 'gentle' | 'full';
    motion_speed: 'slow' | 'normal' | 'fast';
};

export function backgroundMotion(
    source?: Record<string, unknown> | null,
): BackgroundMotion {
    const effect = source?.motion_effect;
    const speed = source?.motion_speed;
    return {
        motion_effect:
            typeof effect === 'string' && Object.hasOwn(motionEffects, effect)
                ? (effect as BackgroundMotion['motion_effect'])
                : 'none',
        motion_intensity:
            source?.motion_intensity === 'full' ? 'full' : 'gentle',
        motion_speed: speed === 'fast' || speed === 'slow' ? speed : 'normal',
    };
}

export type ProfileThemeStyles = BackgroundMotion & {
    background: string;
    background_image: string | null;
    wallpaper_url: string | null;
    wallpaper_x: number;
    wallpaper_y: number;
    wallpaper_zoom: number;
    wallpaper_mobile_x: number;
    wallpaper_mobile_y: number;
    wallpaper_mobile_zoom: number;
    appearance: 'light' | 'dark';
    accent: string;
    text: string;
    font: 'sans' | 'serif' | 'mono';
    heading_font: (typeof headingFonts)[number];
    body_font: (typeof bodyFonts)[number];
    muted_text: string;
    primary_hover: string;
    input_background: string;
    input_text: string;
    focus_ring: string;
    secondary_background: string;
    secondary_text: string;
    secondary_border: string;
    button_radius: number;
    button_weight: number;
    button_gradient:
        | 'dreamy-cloud'
        | 'music-beat'
        | 'moving-on'
        | 'in-love'
        | null;
    panel_shadow: 'soft' | 'dark' | 'glow' | 'industrial';
    primary: string;
    panel: string;
    panel_border: string;
    button_background: string;
    button_text: string;
    link: string;
    pattern:
        | 'none'
        | 'stars'
        | 'grid'
        | 'hearts'
        | 'floral'
        | 'sparkles'
        | 'checker'
        | 'lavender'
        | 'sakura'
        | 'bubbles'
        | 'clouds'
        | 'candy';
    border: 'soft' | 'solid' | 'dashed';
    transparency: number;
    panel_radius: number;
    border_width: number;
    preset_slug: string | null;
};

function channels(hex: string) {
    return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function luminance(hex: string) {
    const [r, g, b] = channels(hex).map((channel) => {
        const value = channel / 255;
        return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastingInk(lightness: number) {
    return lightness > 0.179 ? '#000000' : '#ffffff';
}

function mixNeutral(hex: string, target: number, amount: number) {
    return (
        '#' +
        channels(hex)
            .map((channel) =>
                Math.round(channel + (target - channel) * amount)
                    .toString(16)
                    .padStart(2, '0'),
            )
            .join('')
    );
}

function readableColor(hex: string, surface: number, minimum = 3) {
    const ink = contrastingInk(surface);
    const target = ink === '#ffffff' ? 255 : 0;
    let candidate = hex;
    for (let step = 1; step <= 10; step++) {
        const lightness = luminance(candidate);
        if (
            (Math.max(lightness, surface) + 0.05) /
                (Math.min(lightness, surface) + 0.05) >=
            minimum
        )
            return candidate;
        candidate = mixNeutral(hex, target, step / 10);
    }
    return ink;
}

export function getFeedPostThemeStyle(
    theme: Record<string, string | number | null> | null,
): CSSProperties | undefined {
    if (!theme) return undefined;

    const hex = (value: string | number | null, fallback: string) =>
        typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
            ? value
            : fallback;
    const accent = hex(theme.accent, '#7354b8');
    const authorPanel = hex(theme.panel, hex(theme.background, '#ffffff'));
    const dark = luminance(authorPanel) < 0.179;
    const wallpaperExtreme = dark ? 255 : 0;
    const minimumOpacity = 0.3;
    let panel = dark ? mixNeutral(authorPanel, 255, 0.12) : authorPanel;
    let opacity = 0.46;

    // Keep contrast even over a completely white or black area of the artwork.
    const surfaceAt = (amount: number) =>
        luminance(mixNeutral(panel, wallpaperExtreme, amount));
    const allowsReadableInk = (surface: number) =>
        dark ? surface <= 0.17 : surface >= 0.19;
    while (!allowsReadableInk(surfaceAt(minimumOpacity))) {
        panel = mixNeutral(panel, dark ? 0 : 255, 0.18);
    }
    while (opacity > minimumOpacity && !allowsReadableInk(surfaceAt(opacity))) {
        opacity = Math.max(minimumOpacity, opacity - 0.02);
    }

    const worstCase = surfaceAt(opacity);
    const ink = dark ? '#fffaff' : '#2c2639';
    const text = readableColor(hex(theme.text, ink), worstCase, 4.5);
    const muted = readableColor(hex(theme.muted_text, text), worstCase, 4.5);
    const link = readableColor(hex(theme.link, accent), worstCase, 4.5);
    const buttonBackground = hex(theme.button_background, '#514a88');

    return {
        ...getProfileThemeStyle({
            ...theme,
            appearance: dark ? 'dark' : 'light',
            background: panel,
            panel,
            text,
            muted_text: muted,
            link,
            input_background: panel,
            input_text: text,
            secondary_background: panel,
            secondary_text: link,
            button_background: buttonBackground,
            button_text: readableColor(
                hex(theme.button_text, '#ffffff'),
                luminance(buttonBackground),
                4.5,
            ),
        }),
        '--feed-wallpaper-opacity': opacity,
    } as CSSProperties;
}

export function getProfileThemeStyle(
    theme: Record<string, string | number | null> | null | undefined,
): CSSProperties | undefined {
    if (!theme) {
        return undefined;
    }

    const color = (
        value: string | number | null | undefined,
        fallback: string,
    ): string =>
        typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value)
            ? value
            : fallback;
    const background = color(theme.background, '#f7f5ff');
    const photo = theme.wallpaper_url;
    const validPhoto =
        typeof photo === 'string' &&
        (/^\/media\/wallpapers\/[a-zA-Z0-9]{40}\.(jpg|jpeg|png|webp)$/.test(
            photo,
        ) ||
            (typeof window !== 'undefined' &&
                photo.startsWith('blob:' + window.location.origin + '/') &&
                /^[a-f0-9-]{36}$/.test(
                    photo.slice(window.location.origin.length + 6),
                )));
    const mobileWallpaper = mobileWallpaperUrl(theme.background_image);
    const wallpaper = mobileWallpaper
        ? `url("${theme.background_image}")`
        : 'none';
    const accent = color(theme.accent, '#7354b8');
    const panel = color(theme.panel, '#ffffff');
    const surface = luminance(panel);
    const text = readableColor(color(theme.text, '#26213f'), surface, 4.5);
    const panelBorder = color(theme.panel_border, '#e0e7ff');
    const primary = color(theme.primary, '#514a88');
    const buttonBackground = color(theme.button_background, primary);
    const buttonText = readableColor(
        color(theme.button_text, '#ffffff'),
        luminance(buttonBackground),
        4.5,
    );
    const buttonHover = readableColor(
        color(theme.primary_hover, buttonBackground),
        luminance(buttonText),
        4.5,
    );
    const link = readableColor(color(theme.link, primary), surface, 4.5);
    const mutedText = readableColor(
        color(theme.muted_text, text),
        surface,
        4.5,
    );
    const secondaryBackground = color(theme.secondary_background, panel);
    const secondaryText = readableColor(
        color(theme.secondary_text, text),
        luminance(secondaryBackground),
        4.5,
    );
    const inputBackground = color(theme.input_background, panel);
    const inputText = readableColor(
        color(theme.input_text, text),
        luminance(inputBackground),
        4.5,
    );
    const smiley = readableColor(buttonBackground, surface);
    const darkCover =
        theme.appearance === 'dark' ||
        (theme.appearance !== 'light' && surface < 0.179);
    const darkWelcomeArt =
        darkCover ||
        (typeof theme.background_image === 'string' &&
            /\/(rock-rebel|skull-rebel|gothic-rose|emo-glow)\.webp$/.test(
                theme.background_image,
            ));
    const [primaryRed, primaryGreen, primaryBlue] = channels(primary);
    const defaultWelcomeArt =
        !theme.preset_slug &&
        accent.toLowerCase() === '#7354b8' &&
        ['#514a88', '#7354b8'].includes(primary.toLowerCase());
    const colorfulWelcomeArt =
        primaryRed > primaryGreen + 16 && primaryBlue > primaryGreen + 12;
    const welcomeArt = darkWelcomeArt
        ? { image: 'actions-dark', opacity: '0.35' }
        : defaultWelcomeArt
          ? { image: 'actions-default', opacity: '0.72' }
          : colorfulWelcomeArt
            ? { image: 'actions', opacity: '0.8' }
            : { image: 'actions-neutral', opacity: '0.42' };
    const slamBookArt = {
        'actions-default': 'slam-book-surprise',
        actions: 'slam-book-surprise-colorful',
        'actions-dark': 'slam-book-surprise-dark',
        'actions-neutral': 'slam-book-surprise-neutral',
    }[welcomeArt.image];
    const tint = mixNeutral(panel, darkCover ? 0 : 255, 0.25);
    // Test against the brightest or darkest possible photo behind the gradient.
    const strength = darkCover ? 0.84 : 0.8;
    const coverTint =
        darkCover && luminance(tint) > 0.08
            ? mixNeutral(tint, 0, 0.7)
            : !darkCover && luminance(tint) < 0.55
              ? mixNeutral(tint, 255, 0.7)
              : tint;
    const coverSurface = luminance(
        mixNeutral(coverTint, darkCover ? 255 : 0, 1 - strength),
    );
    const headingFonts = {
        Fredoka: 'Fredoka, ui-rounded, "Trebuchet MS", system-ui, sans-serif',
        'Playfair Display':
            '"Playfair Display", "Iowan Old Style", Baskerville, Georgia, serif',
        Nunito: 'Nunito, "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
        'Baloo 2':
            '"Baloo 2", ui-rounded, "Trebuchet MS", system-ui, sans-serif',
        Quicksand:
            'Quicksand, "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
        'Instrument Sans':
            '"Instrument Sans", ui-sans-serif, system-ui, sans-serif',
        Oswald: 'Oswald, Impact, "Arial Narrow", sans-serif',
        'Bebas Neue': '"Bebas Neue", Impact, "Arial Narrow", sans-serif',
        Montserrat: 'Montserrat, Arial, sans-serif',
        Poppins: 'Poppins, "Instrument Sans", sans-serif',
        Cinzel: 'Cinzel, Georgia, serif',
        'Cormorant Garamond': '"Cormorant Garamond", Georgia, serif',
        'DM Sans': '"DM Sans", "Instrument Sans", Arial, sans-serif',
        Sora: 'Sora, "Instrument Sans", Arial, sans-serif',
        'Space Grotesk':
            '"Space Grotesk", "Instrument Sans", Arial, sans-serif',
        Lora: 'Lora, Georgia, serif',
    };
    const bodyFonts = {
        Nunito: 'Nunito, "Instrument Sans", ui-sans-serif, system-ui, sans-serif',
        'Instrument Sans':
            '"Instrument Sans", ui-sans-serif, system-ui, sans-serif',
        Serif: 'ui-serif, Georgia, serif',
        Monospace: 'ui-monospace, monospace',
        Lora: 'Lora, Georgia, serif',
        Inter: 'Inter, "Instrument Sans", Arial, sans-serif',
        Barlow: 'Barlow, Arial, sans-serif',
        Rajdhani: 'Rajdhani, Barlow, sans-serif',
        Quicksand: 'Quicksand, Nunito, sans-serif',
    };
    const legacyFonts = {
        sans: '"Instrument Sans", ui-sans-serif, system-ui, sans-serif',
        serif: 'ui-serif, Georgia, serif',
        mono: 'ui-monospace, monospace',
    };
    const legacyFont =
        typeof theme.font === 'string' && theme.font in legacyFonts
            ? legacyFonts[theme.font as keyof typeof legacyFonts]
            : legacyFonts.sans;
    const headingFont =
        typeof theme.heading_font === 'string' &&
        theme.heading_font in headingFonts
            ? headingFonts[theme.heading_font as keyof typeof headingFonts]
            : legacyFont;
    const bodyFont =
        typeof theme.body_font === 'string' && theme.body_font in bodyFonts
            ? bodyFonts[theme.body_font as keyof typeof bodyFonts]
            : legacyFont;
    const transparency =
        typeof theme.transparency === 'number'
            ? Math.max(55, Math.min(100, theme.transparency))
            : 100;
    const borderStyle = theme.border === 'dashed' ? 'dashed' : 'solid';
    const panelRadius =
        typeof theme.panel_radius === 'number'
            ? Math.max(4, Math.min(32, theme.panel_radius))
            : 24;
    const panelBorderWidth =
        typeof theme.border_width === 'number'
            ? Math.max(1, Math.min(3, theme.border_width))
            : 1;
    const buttonRadius =
        typeof theme.button_radius === 'number'
            ? Math.max(4, Math.min(999, theme.button_radius))
            : 999;
    const buttonWeight =
        theme.button_weight === 700 || theme.button_weight === 500
            ? theme.button_weight
            : 600;
    const shadow = {
        soft: '0 4px 16px rgba(0,0,0,0.12)',
        dark: '0 4px 16px rgba(0,0,0,0.32)',
        glow: `0 4px 16px rgba(0,0,0,0.32), 0 0 12px color-mix(in srgb, ${accent} 18%, transparent)`,
        industrial:
            '3px 4px 0 rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12)',
    };
    const panelShadow =
        typeof theme.panel_shadow === 'string' && theme.panel_shadow in shadow
            ? shadow[theme.panel_shadow as keyof typeof shadow]
            : shadow.soft;
    const gradients = {
        'dreamy-cloud': `linear-gradient(135deg, ${buttonBackground}, #6744b8)`,
        'music-beat': `linear-gradient(135deg, ${buttonBackground}, #9c237f)`,
        'moving-on': `linear-gradient(120deg, ${buttonBackground}, #f6a99a)`,
        'in-love': `linear-gradient(180deg, #ffd6e8, ${buttonBackground})`,
    };
    const gradient =
        typeof theme.button_gradient === 'string' &&
        Object.hasOwn(gradients, theme.button_gradient)
            ? gradients[theme.button_gradient as keyof typeof gradients]
            : 'none';

    return {
        backgroundColor: background,
        color: text,
        fontFamily: bodyFont,
        '--logo-primary': readableColor(primary, surface),
        '--logo-secondary': readableColor(link, surface),
        '--logo-accent': readableColor(accent, surface),
        '--cover-tint': coverTint,
        '--cover-strength': strength,
        '--cover-text': readableColor(text, coverSurface, 4.5),
        '--cover-icon': readableColor(link, coverSurface, 3),
        '--logo-smiley': smiley,
        '--logo-face': contrastingInk(luminance(smiley)),
        '--myvibe-accent-color': accent,
        '--myvibe-primary-color': primary,
        '--myvibe-welcome-art-image': `url('/images/welcome/${welcomeArt.image}.webp')`,
        '--myvibe-slam-book-art-image': `url('/images/slam-book/${slamBookArt}.webp')`,
        '--myvibe-welcome-art-opacity': welcomeArt.opacity,
        '--myvibe-welcome-sky-opacity':
            darkWelcomeArt || defaultWelcomeArt ? '0.28' : '0.54',
        '--myvibe-link-color': link,
        '--myvibe-button-background': buttonBackground,
        '--myvibe-button-text': buttonText,
        '--myvibe-panel-color': panel,
        '--myvibe-panel-border': panelBorder,
        '--myvibe-panel-transparency': `${transparency}%`,
        '--myvibe-panel-radius': `${panelRadius}px`,
        '--myvibe-avatar-radius': panelRadius <= 8 ? '0px' : '50%',
        '--myvibe-panel-border-width': `${panelBorderWidth}px`,
        '--myvibe-panel-border-style': borderStyle,
        '--myvibe-text-color': text,
        '--myvibe-discussion-text': readableColor(text, surface, 4.5),
        '--myvibe-discussion-link': readableColor(link, surface, 4.5),
        '--myvibe-discussion-muted': readableColor(mutedText, surface, 4.5),
        '--myvibe-discussion-secondary-text': readableColor(
            secondaryText,
            luminance(secondaryBackground),
            4.5,
        ),
        '--myvibe-discussion-primary-text': readableColor(
            buttonText,
            luminance(buttonBackground),
            4.5,
        ),
        '--myvibe-discussion-input-text': readableColor(
            inputText,
            luminance(inputBackground),
            4.5,
        ),
        '--myvibe-heading-font': headingFont,
        '--myvibe-wallpaper': validPhoto ? `url("${photo}")` : wallpaper,
        '--myvibe-phone-wallpaper': validPhoto
            ? `url("${photo}")`
            : mobileWallpaper
              ? `url("${mobileWallpaper}")`
              : 'none',
        '--theme-artwork': wallpaper,
        '--wallpaper-position': validPhoto
            ? `${theme.wallpaper_x ?? 50}% ${theme.wallpaper_y ?? 50}%`
            : 'center',
        '--wallpaper-scale': validPhoto
            ? Number(theme.wallpaper_zoom ?? 100) / 100
            : 1,
        '--phone-position': validPhoto
            ? `${theme.wallpaper_mobile_x ?? 50}% ${theme.wallpaper_mobile_y ?? 50}%`
            : 'center',
        '--phone-scale': validPhoto
            ? Number(theme.wallpaper_mobile_zoom ?? 100) / 100
            : 1,
        '--myvibe-default-cover':
            wallpaper === 'none'
                ? 'url("/images/themes/dreamy-cloud.webp")'
                : wallpaper,
        '--myvibe-color-scheme': theme.appearance === 'dark' ? 'dark' : 'light',
        '--myvibe-muted-color': mutedText,
        '--myvibe-button-hover': buttonHover,
        '--myvibe-input-background': inputBackground,
        '--myvibe-input-text': inputText,
        '--myvibe-focus-ring': color(theme.focus_ring, primary),
        '--myvibe-secondary-background': secondaryBackground,
        '--myvibe-secondary-text': secondaryText,
        '--myvibe-secondary-border': color(theme.secondary_border, panelBorder),
        '--myvibe-button-radius': `${buttonRadius}px`,
        '--myvibe-button-weight': buttonWeight,
        '--myvibe-button-gradient': gradient,
        '--myvibe-panel-shadow': panelShadow,
    } as CSSProperties;
}
