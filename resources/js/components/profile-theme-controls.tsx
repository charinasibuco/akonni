import {
    Image,
    LayoutGrid,
    MousePointer2,
    Palette,
    Sparkles,
    Type,
} from 'lucide-react';
import { useState } from 'react';
import WallpaperCrop from '@/components/wallpaper-crop';
import type { PhotoPreparationState } from '@/hooks/use-photo-preparation';
import {
    bodyFonts,
    headingFonts,
    motionEffects,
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

const sections = [
    { id: 'colours', label: 'Colours', icon: Palette },
    { id: 'wallpaper', label: 'Wallpaper', icon: Image },
    { id: 'fonts', label: 'Fonts', icon: Type },
    { id: 'cards', label: 'Cards', icon: LayoutGrid },
    { id: 'buttons', label: 'Buttons', icon: MousePointer2 },
    { id: 'motion', label: 'Effects', icon: Sparkles },
] as const;

type Section = (typeof sections)[number]['id'];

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
    const [section, setSection] = useState<Section>('colours');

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
            <label
                key={key}
                className="myvibe-editor-colour"
                title={styles[key]}
            >
                <span>{label}</span>
                <input
                    aria-label={label}
                    type="color"
                    value={styles[key]}
                    onChange={(event) => update(key, event.target.value)}
                />
            </label>
        );
    }

    return (
        <div className="myvibe-customize-controls">
            <div
                className="myvibe-customize-categories"
                role="group"
                aria-label="Customization categories"
            >
                {sections.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        id={`theme-category-${id}`}
                        type="button"
                        aria-pressed={section === id}
                        aria-controls="theme-customize-fields"
                        onClick={(event) => {
                            setSection(id);
                            event.currentTarget
                                .closest('.myvibe-editor-control-scroll')
                                ?.scrollTo({ top: 0 });
                        }}
                    >
                        <Icon size={18} aria-hidden="true" />
                        <span>{label}</span>
                    </button>
                ))}
            </div>
            <section
                key={section}
                id="theme-customize-fields"
                aria-labelledby={`theme-category-${section}`}
                className="myvibe-customize-fields"
            >
                {section === 'colours' && (
                    <>
                        <div className="myvibe-colour-grid">
                            {colour('primary', 'Main colour')}
                            {colour('text', 'Text colour')}
                            {colour('accent', 'Accent')}
                            {colour('link', 'Links')}
                        </div>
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
                        <details className="myvibe-customize-more">
                            <summary>More colours</summary>
                            <div className="myvibe-colour-grid">
                                {colour('muted_text', 'Muted text')}
                                {colour('input_background', 'Input background')}
                                {colour('input_text', 'Input text')}
                                {colour('focus_ring', 'Focus ring')}
                            </div>
                        </details>
                    </>
                )}
                {section === 'wallpaper' && (
                    <>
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
                                                preset.styles
                                                    .background_image ?? '',
                                            )}
                                        >
                                            {preset.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}
                        <div className="myvibe-colour-grid">
                            {colour('background', 'Background colour')}
                        </div>
                        <WallpaperCrop
                            styles={styles}
                            onChange={onChange}
                            onWallpaper={onWallpaper}
                            preparation={wallpaperPreparation}
                        />
                    </>
                )}
                {section === 'fonts' && (
                    <div className="myvibe-setting-grid">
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
                    </div>
                )}
                {section === 'cards' && (
                    <>
                        <div className="myvibe-colour-grid">
                            {colour('panel', 'Card background')}
                            {colour('panel_border', 'Border colour')}
                        </div>
                        <div className="myvibe-setting-grid">
                            <label>
                                Card transparency · {100 - styles.transparency}%
                                <input
                                    type="range"
                                    min={0}
                                    max={45}
                                    value={100 - styles.transparency}
                                    onChange={(event) =>
                                        update(
                                            'transparency',
                                            100 - Number(event.target.value),
                                        )
                                    }
                                />
                                <span className="myvibe-range-labels">
                                    <span>Solid</span>
                                    <span>See-through</span>
                                </span>
                            </label>
                            <label>
                                Rounded corners · {styles.panel_radius}px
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
                        </div>
                        <details className="myvibe-customize-more">
                            <summary>Borders and shadows</summary>
                            <div className="myvibe-setting-grid">
                                <label>
                                    Border style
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
                                    Card shadow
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
                                        <option value="soft">Soft</option>
                                        <option value="dark">Dark</option>
                                        <option value="glow">Glow</option>
                                        <option value="industrial">
                                            Industrial
                                        </option>
                                    </select>
                                </label>
                                <label>
                                    Border thickness · {styles.border_width}px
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
                    </>
                )}
                {section === 'buttons' && (
                    <>
                        <div className="myvibe-colour-grid">
                            {colour('button_background', 'Button colour')}
                            {colour('button_text', 'Button text')}
                        </div>
                        <div className="myvibe-button-style">
                            <span className="myvibe-field-label">
                                Button shape
                            </span>
                            <div
                                className="myvibe-shape-options"
                                role="group"
                                aria-label="Button shape"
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
                                        <button
                                            key={radius}
                                            type="button"
                                            aria-pressed={
                                                styles.button_radius === radius
                                            }
                                            onClick={() =>
                                                update('button_radius', radius)
                                            }
                                        >
                                            <span
                                                className="myvibe-button-sample"
                                                style={{
                                                    borderRadius: radius,
                                                    background:
                                                        styles.button_background,
                                                    color: styles.button_text,
                                                }}
                                            >
                                                Aa
                                            </span>
                                            <span>
                                                {radius === 999
                                                    ? 'Pill'
                                                    : `${radius}px`}
                                            </span>
                                        </button>
                                    ))}
                            </div>
                        </div>
                        <details className="myvibe-customize-more">
                            <summary>More button styles</summary>
                            <div className="myvibe-setting-grid">
                                <label>
                                    Button text weight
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
                                        <option value="dreamy-cloud">
                                            Blue to purple
                                        </option>
                                        <option value="moving-on">
                                            Sunrise peach
                                        </option>
                                        <option value="in-love">
                                            Glossy pink
                                        </option>
                                        <option value="music-beat">
                                            Purple to magenta
                                        </option>
                                    </select>
                                </label>
                            </div>
                            <div className="myvibe-colour-grid">
                                {colour('primary_hover', 'Button hover')}
                                {colour(
                                    'secondary_background',
                                    'Secondary colour',
                                )}
                                {colour('secondary_text', 'Secondary text')}
                                {colour('secondary_border', 'Secondary border')}
                            </div>
                        </details>
                    </>
                )}
                {section === 'motion' && (
                    <>
                        <label>
                            Background effect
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
                        {styles.motion_effect !== 'none' && (
                            <>
                                <div className="myvibe-setting-grid">
                                    <label>
                                        Intensity
                                        <select
                                            value={styles.motion_intensity}
                                            onChange={(event) =>
                                                update(
                                                    'motion_intensity',
                                                    event.target
                                                        .value as ProfileThemeStyles['motion_intensity'],
                                                )
                                            }
                                        >
                                            <option value="gentle">
                                                Gentle
                                            </option>
                                            <option value="full">Full</option>
                                        </select>
                                    </label>
                                    <label>
                                        Speed
                                        <select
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
                                            <option value="normal">
                                                Normal
                                            </option>
                                            <option value="fast">Fast</option>
                                        </select>
                                    </label>
                                </div>
                                <button
                                    type="button"
                                    className="myvibe-editor-button justify-self-start"
                                    onClick={motion.toggle}
                                >
                                    {motion.paused
                                        ? 'Play preview'
                                        : 'Pause preview'}
                                </button>
                            </>
                        )}
                    </>
                )}
            </section>
        </div>
    );
}
