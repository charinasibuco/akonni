import WallpaperCrop from '@/components/wallpaper-crop';
import type { PhotoPreparationState } from '@/hooks/use-photo-preparation';
import {
    bodyFonts,
    motionEffects,
    headingFonts,
    type ProfileThemeStyles,
} from '@/lib/profile-theme';
import type { DatabaseThemePreset } from '@/lib/profile-theme-editor';

type ColourKey =
    | 'background'
    | 'accent'
    | 'text'
    | 'panel'
    | 'panel_border'
    | 'primary'
    | 'primary_hover'
    | 'button_background'
    | 'button_text'
    | 'link'
    | 'muted_text'
    | 'input_background'
    | 'input_text'
    | 'focus_ring'
    | 'secondary_background'
    | 'secondary_text'
    | 'secondary_border';

const advancedColours: [ColourKey, string][] = [
    ['accent', 'Accent'],
    ['panel', 'Panel background'],
    ['panel_border', 'Panel border'],
    ['primary_hover', 'Button hover'],
    ['button_background', 'Button background'],
    ['button_text', 'Button text'],
    ['link', 'Links'],
    ['muted_text', 'Muted text'],
    ['input_background', 'Input background'],
    ['input_text', 'Input text'],
    ['focus_ring', 'Focus ring'],
    ['secondary_background', 'Secondary background'],
    ['secondary_text', 'Secondary text'],
    ['secondary_border', 'Secondary border'],
];

export default function ProfileThemeControls({
    styles,
    presets,
    motion,
    onWallpaper,
    wallpaperPreparation,
    onChange,
}: {
    onWallpaper: (file: File | null) => void;
    wallpaperPreparation: PhotoPreparationState;
    styles: ProfileThemeStyles;
    presets: DatabaseThemePreset[];
    motion: { paused: boolean; toggle: () => void };
    onChange: (styles: ProfileThemeStyles) => void;
}) {
    function update<Key extends keyof ProfileThemeStyles>(
        key: Key,
        value: ProfileThemeStyles[Key],
    ): void {
        onChange({
            ...styles,
            [key]: value,
            ...(key === 'primary' && typeof value === 'string'
                ? { button_background: value }
                : {}),
        });
    }

    function colour(key: ColourKey, label: string) {
        return (
            <label key={key} className="myvibe-editor-colour">
                <span>{label}</span>
                <span className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">
                        {styles[key]}
                    </span>
                    <input
                        aria-label={label}
                        type="color"
                        value={styles[key]}
                        onChange={(event) => update(key, event.target.value)}
                    />
                </span>
            </label>
        );
    }

    return (
        <div className="myvibe-editor-fields">
            <details
                className="akonni-editor-group"
                open={
                    typeof window !== 'undefined' &&
                    window.matchMedia('(min-width: 768px)').matches
                }
            >
                <summary>Wallpaper</summary>
                <div className="myvibe-editor-fields">
                    <WallpaperCrop
                        styles={styles}
                        onChange={onChange}
                        onWallpaper={onWallpaper}
                        preparation={wallpaperPreparation}
                    />
                    {!styles.wallpaper_url && (
                        <label>
                            Background artwork
                            <select
                                value={styles.background_image ?? ''}
                                onChange={(event) =>
                                    update(
                                        'background_image',
                                        event.target.value || null,
                                    )
                                }
                            >
                                <option value="">Colour only</option>
                                {presets.map((preset) => (
                                    <option
                                        key={preset.slug}
                                        value={String(
                                            preset.styles.background_image ??
                                                '',
                                        )}
                                    >
                                        {preset.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    {colour('background', 'Background colour')}
                </div>
            </details>
            <details
                className="akonni-editor-group"
                open={
                    typeof window !== 'undefined' &&
                    window.matchMedia('(min-width: 768px)').matches
                }
            >
                <summary>Background motion</summary>
                <fieldset
                    aria-label="Background motion"
                    className="grid min-w-0 gap-3 rounded-xl border border-current/20 p-3"
                >
                    <label>
                        Effect
                        <select
                            value={styles.motion_effect}
                            onChange={(event) =>
                                update(
                                    'motion_effect',
                                    event.target
                                        .value as ProfileThemeStyles['motion_effect'],
                                )
                            }
                        >
                            {Object.entries(motionEffects).map(
                                ([effect, label]) => (
                                    <option value={effect} key={effect}>
                                        {label}
                                    </option>
                                ),
                            )}
                        </select>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label>
                            Intensity
                            <select
                                disabled={styles.motion_effect === 'none'}
                                value={styles.motion_intensity}
                                onChange={(event) =>
                                    update(
                                        'motion_intensity',
                                        event.target
                                            .value as ProfileThemeStyles['motion_intensity'],
                                    )
                                }
                            >
                                <option value="gentle">Gentle</option>
                                <option value="full">Full</option>
                            </select>
                        </label>
                        <label>
                            Speed
                            <select
                                disabled={styles.motion_effect === 'none'}
                                value={styles.motion_speed}
                                onChange={(event) =>
                                    update(
                                        'motion_speed',
                                        event.target
                                            .value as ProfileThemeStyles['motion_speed'],
                                    )
                                }
                            >
                                <option value="slow">Slow</option>
                                <option value="normal">Normal</option>
                                <option value="fast">Fast</option>
                            </select>
                        </label>
                    </div>
                    {styles.motion_effect !== 'none' && (
                        <button
                            type="button"
                            className="myvibe-editor-button justify-self-start"
                            onClick={motion.toggle}
                        >
                            {motion.paused ? 'Play preview' : 'Pause preview'}
                        </button>
                    )}
                </fieldset>
            </details>
            <details
                className="akonni-editor-group"
                open={
                    typeof window !== 'undefined' &&
                    window.matchMedia('(min-width: 768px)').matches
                }
            >
                <summary>Colours & fonts</summary>
                <div className="myvibe-editor-fields">
                    {colour('primary', 'Main colour')}
                    {colour('text', 'Text colour')}
                    <label>
                        Heading font
                        <select
                            value={styles.heading_font}
                            onChange={(event) =>
                                update(
                                    'heading_font',
                                    event.target
                                        .value as ProfileThemeStyles['heading_font'],
                                )
                            }
                        >
                            {headingFonts.map((font) => (
                                <option key={font}>{font}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Body font
                        <select
                            value={styles.body_font}
                            onChange={(event) =>
                                update(
                                    'body_font',
                                    event.target
                                        .value as ProfileThemeStyles['body_font'],
                                )
                            }
                        >
                            {bodyFonts.map((font) => (
                                <option key={font}>{font}</option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Panel transparency: {styles.transparency}%
                        <input
                            type="range"
                            min={55}
                            max={100}
                            value={styles.transparency}
                            onChange={(event) =>
                                update(
                                    'transparency',
                                    Number(event.target.value),
                                )
                            }
                        />
                    </label>
                    <label>
                        Button style
                        <select
                            value={styles.button_radius}
                            onChange={(event) =>
                                update(
                                    'button_radius',
                                    Number(event.target.value),
                                )
                            }
                        >
                            {[
                                ...new Set([
                                    4,
                                    8,
                                    10,
                                    16,
                                    24,
                                    999,
                                    styles.button_radius,
                                ]),
                            ]
                                .sort((a, b) => a - b)
                                .map((radius) => (
                                    <option key={radius} value={radius}>
                                        {radius === 999
                                            ? 'Pill'
                                            : `Rounded ${radius}px`}
                                    </option>
                                ))}
                        </select>
                    </label>
                </div>
            </details>
            <details>
                <summary>Advanced colours</summary>
                <div className="myvibe-editor-fields">
                    {advancedColours.map(([key, label]) => colour(key, label))}
                </div>
            </details>
            <details>
                <summary>Advanced styling</summary>
                <div className="myvibe-editor-fields">
                    <label>
                        Appearance
                        <select
                            value={styles.appearance}
                            onChange={(event) =>
                                update(
                                    'appearance',
                                    event.target
                                        .value as ProfileThemeStyles['appearance'],
                                )
                            }
                        >
                            <option value="light">Light</option>
                            <option value="dark">Dark</option>
                        </select>
                    </label>
                    <label>
                        Panel shadow
                        <select
                            value={styles.panel_shadow}
                            onChange={(event) =>
                                update(
                                    'panel_shadow',
                                    event.target
                                        .value as ProfileThemeStyles['panel_shadow'],
                                )
                            }
                        >
                            {['soft', 'dark', 'glow', 'industrial'].map(
                                (value) => (
                                    <option key={value}>{value}</option>
                                ),
                            )}
                        </select>
                    </label>
                    <label>
                        Button weight
                        <select
                            value={styles.button_weight}
                            onChange={(event) =>
                                update(
                                    'button_weight',
                                    Number(event.target.value),
                                )
                            }
                        >
                            <option value={500}>Medium</option>
                            <option value={600}>Semibold</option>
                            <option value={700}>Bold</option>
                        </select>
                    </label>
                    <label>
                        Button gradient
                        <select
                            value={styles.button_gradient ?? ''}
                            onChange={(event) =>
                                update(
                                    'button_gradient',
                                    (event.target.value ||
                                        null) as ProfileThemeStyles['button_gradient'],
                                )
                            }
                        >
                            <option value="">Solid</option>
                            <option value="dreamy-cloud">Blue to purple</option>
                            <option value="moving-on">Sunrise peach</option>
                            <option value="in-love">Glossy pink</option>
                            <option value="music-beat">
                                Purple to magenta
                            </option>
                        </select>
                    </label>
                    <label>
                        Border
                        <select
                            value={styles.border}
                            onChange={(event) =>
                                update(
                                    'border',
                                    event.target
                                        .value as ProfileThemeStyles['border'],
                                )
                            }
                        >
                            <option value="soft">Soft</option>
                            <option value="solid">Solid</option>
                            <option value="dashed">Dashed</option>
                        </select>
                    </label>
                    <label>
                        Panel corners: {styles.panel_radius}px
                        <input
                            type="range"
                            min={4}
                            max={32}
                            value={styles.panel_radius}
                            onChange={(event) =>
                                update(
                                    'panel_radius',
                                    Number(event.target.value),
                                )
                            }
                        />
                    </label>
                    <label>
                        Border width: {styles.border_width}px
                        <input
                            type="range"
                            min={1}
                            max={3}
                            value={styles.border_width}
                            onChange={(event) =>
                                update(
                                    'border_width',
                                    Number(event.target.value),
                                )
                            }
                        />
                    </label>
                </div>
            </details>
        </div>
    );
}
