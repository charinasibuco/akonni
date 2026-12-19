import { backgroundMotion, type ProfileThemeStyles } from '@/lib/profile-theme';

export type Theme = {
    id: number;
    name: string;
    share_code: string | null;
    is_public: boolean;
    is_active: boolean;
    styles: Record<string, string | number | null>;
};

export type DatabaseThemePreset = {
    slug: string;
    name: string;
    description: string;
    preview_image: string;
    background_description: string;
    styles: Record<string, string | number | null>;
};

export function themeStylesFrom(
    source:
        | Partial<ProfileThemeStyles>
        | Record<string, string | number | null>,
): ProfileThemeStyles {
    const legacyFont = source.font ?? 'sans';

    return {
        ...backgroundMotion(source),
        background: String(source.background ?? '#f6f2ff'),
        wallpaper_url:
            typeof source.wallpaper_url === 'string'
                ? source.wallpaper_url
                : null,
        wallpaper_x: Number(source.wallpaper_x ?? 50),
        wallpaper_y: Number(source.wallpaper_y ?? 50),
        wallpaper_zoom: Number(source.wallpaper_zoom ?? 100),
        wallpaper_mobile_x: Number(source.wallpaper_mobile_x ?? 50),
        wallpaper_mobile_y: Number(source.wallpaper_mobile_y ?? 50),
        wallpaper_mobile_zoom: Number(source.wallpaper_mobile_zoom ?? 100),
        background_image:
            typeof source.background_image === 'string'
                ? source.background_image
                : null,
        appearance: source.appearance === 'dark' ? 'dark' : 'light',
        accent: String(source.accent ?? '#7354b8'),
        text: String(source.text ?? '#26213f'),
        font: legacyFont as ProfileThemeStyles['font'],
        heading_font: String(
            source.heading_font ??
                (legacyFont === 'serif'
                    ? 'Playfair Display'
                    : 'Instrument Sans'),
        ) as ProfileThemeStyles['heading_font'],
        body_font: String(
            source.body_font ??
                (legacyFont === 'serif'
                    ? 'Serif'
                    : legacyFont === 'mono'
                      ? 'Monospace'
                      : 'Nunito'),
        ) as ProfileThemeStyles['body_font'],
        primary: String(
            source.primary ?? source.button_background ?? '#514a88',
        ),
        panel: String(source.panel ?? '#ffffff'),
        panel_border: String(source.panel_border ?? source.accent ?? '#e0e7ff'),
        button_background: String(
            source.button_background ?? source.primary ?? '#514a88',
        ),
        button_text: String(source.button_text ?? '#ffffff'),
        muted_text: String(source.muted_text ?? source.text ?? '#26213f'),
        primary_hover: String(
            source.primary_hover ??
                source.button_background ??
                source.primary ??
                '#514a88',
        ),
        input_background: String(
            source.input_background ?? source.panel ?? '#ffffff',
        ),
        input_text: String(source.input_text ?? source.text ?? '#26213f'),
        focus_ring: String(source.focus_ring ?? source.primary ?? '#514a88'),
        secondary_background: String(
            source.secondary_background ?? source.panel ?? '#ffffff',
        ),
        secondary_text: String(
            source.secondary_text ?? source.text ?? '#26213f',
        ),
        secondary_border: String(
            source.secondary_border ?? source.panel_border ?? '#e0e7ff',
        ),
        button_radius: Number(source.button_radius ?? 999),
        button_weight: Number(source.button_weight ?? 600),
        button_gradient:
            source.button_gradient === 'dreamy-cloud' ||
            source.button_gradient === 'moving-on' ||
            source.button_gradient === 'in-love' ||
            source.button_gradient === 'music-beat'
                ? source.button_gradient
                : null,
        panel_shadow:
            source.panel_shadow === 'dark' ||
            source.panel_shadow === 'glow' ||
            source.panel_shadow === 'industrial'
                ? source.panel_shadow
                : 'soft',
        link: String(source.link ?? source.primary ?? '#514a88'),
        pattern: String(
            source.pattern ?? 'none',
        ) as ProfileThemeStyles['pattern'],
        border: String(source.border ?? 'soft') as ProfileThemeStyles['border'],
        transparency: Number(source.transparency ?? 100),
        panel_radius: Number(source.panel_radius ?? 24),
        border_width: Number(source.border_width ?? 1),
        preset_slug:
            typeof source.preset_slug === 'string' ? source.preset_slug : null,
    };
}
