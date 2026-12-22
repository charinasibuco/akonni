import { Check, ChevronDown, ChevronUp, Maximize, Eye } from 'lucide-react';
import { useProfileMotion } from '@/hooks/use-profile-motion';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { PhotoUploadFeedback } from '@/components/photo-upload-feedback';
import { preparePhoto } from '@/lib/prepare-photo';
import ProfileThemeControls from '@/components/profile-theme-controls';
import ProfileThemePreview from '@/components/profile-theme-preview';
import {
    mobileWallpaperUrl,
    type ProfileThemeStyles,
} from '@/lib/profile-theme';
import {
    themeStylesFrom,
    type DatabaseThemePreset,
    type Theme,
} from '@/lib/profile-theme-editor';
import {
    activate,
    destroy,
    reset as resetTheme,
    share,
    store,
    update,
} from '@/routes/profile-themes';

type ThemePageProps = {
    themes: Theme[];
    activeTheme: Pick<Theme, 'id' | 'name' | 'styles'> | null;
    presets: DatabaseThemePreset[];
    defaults: Record<string, string | number | null>;
};

const tabs = {
    templates: 'Templates',
    saved: 'My Themes',
    customize: 'Customize',
} as const;
type Tab = keyof typeof tabs;
const tabIds = Object.keys(tabs) as Tab[];

type Draft = {
    wallpaper?: File;
    id: number | null;
    name: string;
    styles: ProfileThemeStyles;
};

function savedDraft(theme: Pick<Theme, 'id' | 'name' | 'styles'>): Draft {
    return {
        id: theme.id,
        name: theme.name,
        styles: themeStylesFrom(theme.styles),
    };
}

function templateDraft(preset: DatabaseThemePreset): Draft {
    return {
        id: null,
        name: preset.name,
        styles: themeStylesFrom({ ...preset.styles, preset_slug: preset.slug }),
    };
}

export default function Customize({
    themes,
    activeTheme,
    presets,
    defaults,
}: ThemePageProps) {
    const { errors } = usePage().props;
    const initial: Draft = activeTheme
        ? savedDraft(activeTheme)
        : { id: null, name: 'My vibe', styles: themeStylesFrom(defaults) };
    const [draft, setDraft] = useState<Draft>(initial);
    const [baseline, setBaseline] = useState<Draft>(initial);
    const [tab, setTab] = useState<Tab>(activeTheme ? 'saved' : 'templates');
    const [controlsOpen, setControlsOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const wallpaper = usePhotoPreparation();
    const [wallpaperUpload, setWallpaperUpload] = useState<{
        percentage?: number;
    }>();
    const [message, setMessage] = useState('');
    const dialog = useRef<HTMLDialogElement>(null);
    const motion = useProfileMotion();
    const [fullPreview, setFullPreview] = useState(false);
    const wallpaperUrl = draft.styles.wallpaper_url;
    useEffect(
        () => () => {
            if (wallpaperUrl?.startsWith('blob:'))
                URL.revokeObjectURL(wallpaperUrl);
        },
        [wallpaperUrl],
    );

    function setWallpaper(file: File | null) {
        if (file) {
            void wallpaper.prepare(
                (report) =>
                    preparePhoto(
                        file,
                        wallpaper.limits.attachment,
                        false,
                        report,
                    ),
                applyWallpaper,
                { files: [file] },
            );
        } else {
            wallpaper.reset();
            applyWallpaper(null);
        }
    }

    function applyWallpaper(file: File | null) {
        const url = file ? URL.createObjectURL(file) : null;
        setDraft((current) => ({
            ...current,
            wallpaper: file ?? undefined,
            styles: {
                ...current.styles,
                wallpaper_url: url,
                wallpaper_x: 50,
                wallpaper_y: 50,
                wallpaper_zoom: 100,
                wallpaper_mobile_x: 50,
                wallpaper_mobile_y: 50,
                wallpaper_mobile_zoom: 100,
            },
        }));
    }
    const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
    useEffect(() => {
        if (!dirty) return;
        return router.on('before', ({ detail: { visit } }) => {
            if (
                !visit.prefetch &&
                visit.method === 'get' &&
                visit.url.pathname !== window.location.pathname
            ) {
                return window.confirm('Discard your unsaved changes?');
            }
        });
    }, [dirty]);

    const selectedTemplate =
        draft.id === null ? draft.styles.preset_slug : null;
    const selectedSaved = themes.find((theme) => theme.id === draft.id);
    const canReset =
        dirty ||
        selectedTemplate !== null ||
        draft.id !== (activeTheme?.id ?? null);

    function choose(next: Draft, nextTab: 'templates' | 'saved') {
        if (dirty && !window.confirm('Discard your unsaved changes?')) {
            return;
        }
        wallpaper.reset();
        setDraft(next);
        setBaseline(next);
        setTab(nextTab);
        setMessage('');
    }

    function receiveThemes(page: { props: Record<string, unknown> }): Theme[] {
        return (page.props.themes ?? []) as Theme[];
    }

    function save(activate: boolean) {
        if (wallpaper.pending) return;
        const options = {
            onError: () => {
                setTab('customize');
                setControlsOpen(true);
            },
            preserveScroll: true,
            preserveState: true,
            onStart: () => {
                setBusy(true);
                if (draft.wallpaper) setWallpaperUpload({});
            },
            onProgress: (progress?: { percentage?: number }) => {
                if (draft.wallpaper)
                    setWallpaperUpload({ percentage: progress?.percentage });
            },
            onFinish: () => {
                setBusy(false);
                setWallpaperUpload(undefined);
            },
            onSuccess: (page: { props: Record<string, unknown> }) => {
                const nextThemes = receiveThemes(page);
                const previousIds = new Set(themes.map((theme) => theme.id));
                const saved = draft.id
                    ? nextThemes.find((theme) => theme.id === draft.id)
                    : nextThemes.find((theme) => !previousIds.has(theme.id));
                if (saved) {
                    const next = savedDraft(saved);
                    setDraft(next);
                    setBaseline(next);
                    setTab('saved');
                    setMessage(
                        activate
                            ? 'Theme saved and activated.'
                            : 'Theme saved.',
                    );
                }
            },
        };
        const { wallpaper_url, ...styles } = draft.styles;
        const data = {
            name: draft.name,
            styles,
            activate,
            remove_wallpaper: !wallpaper_url,
            ...(draft.wallpaper ? { wallpaper: draft.wallpaper } : {}),
        };
        if (draft.id) {
            router.post(
                update.url(draft.id),
                { ...data, _method: 'put' },
                options,
            );
        } else {
            router.post(store.url(), data, options);
        }
    }

    function activateTheme(theme: Theme) {
        if (
            dirty &&
            !window.confirm(
                'Discard your unsaved changes and activate this theme?',
            )
        ) {
            return;
        }
        wallpaper.reset();
        router.post(
            activate.url(theme.id),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
                onSuccess: (page) => {
                    const activated = receiveThemes(page).find(
                        (item) => item.id === theme.id,
                    );
                    if (activated) {
                        const next = savedDraft(activated);
                        setDraft(next);
                        setBaseline(next);
                        setTab('saved');
                        setMessage('Theme activated on your profile.');
                    }
                },
            },
        );
    }

    function deleteTheme(theme: Theme) {
        const consequence = theme.is_active
            ? ' Your profile will return to its default appearance.'
            : '';
        if (
            !window.confirm(
                `Delete “${theme.name}”?${consequence} This cannot be undone.`,
            )
        ) {
            return;
        }
        router.delete(destroy.url(theme.id), {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
            onSuccess: (page) => {
                if (draft.id === theme.id) {
                    const remaining = receiveThemes(page);
                    const active = remaining.find((item) => item.is_active);
                    const next = active
                        ? savedDraft(active)
                        : {
                              id: null,
                              name: 'My vibe',
                              styles: themeStylesFrom(defaults),
                          };
                    setDraft(next);
                    setBaseline(next);
                }
                setMessage('Theme deleted.');
            },
        });
    }

    function useDefaultTheme() {
        const confirmation = dirty
            ? 'Use the default theme and discard these unsaved changes? Your saved themes will still be available.'
            : 'Use the default theme? Your saved themes will still be available.';
        if (!window.confirm(confirmation)) return;

        wallpaper.reset();
        router.post(
            resetTheme.url(),
            {},
            {
                preserveScroll: true,
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
                onSuccess: () => {
                    const next = {
                        id: null,
                        name: 'My vibe',
                        styles: themeStylesFrom(defaults),
                    };
                    setDraft(next);
                    setBaseline(next);
                    setMessage('Default theme restored.');
                },
            },
        );
    }

    function resetDraft() {
        wallpaper.reset();
        if (dirty) {
            setDraft(baseline);
        } else {
            const next: Draft = activeTheme
                ? savedDraft(activeTheme)
                : {
                      id: null,
                      name: 'My vibe',
                      styles: themeStylesFrom(defaults),
                  };
            setDraft(next);
            setBaseline(next);
            setTab(activeTheme ? 'saved' : 'templates');
        }
        setMessage('Editor reset.');
    }

    return (
        <>
            <Head title="Customize profile" />
            <div className="myvibe-editor">
                <header className="myvibe-editor-heading">
                    <div>
                        <p>Personal space</p>
                        <h1>Customize your profile</h1>
                    </div>
                    <span>Choose a design, adjust the details, then save.</span>
                </header>
                <div className="myvibe-editor-columns">
                    <section
                        className="myvibe-editor-card myvibe-editor-controls"
                        aria-label="Theme controls"
                        data-controls-open={controlsOpen}
                    >
                        <div className="myvibe-editor-control-heading">
                            <div
                                className="myvibe-editor-tabs"
                                role="tablist"
                                aria-label="Theme library"
                                onKeyDown={(event) => {
                                    if (
                                        ![
                                            'ArrowLeft',
                                            'ArrowRight',
                                            'Home',
                                            'End',
                                        ].includes(event.key)
                                    ) {
                                        return;
                                    }
                                    event.preventDefault();
                                    const step =
                                        event.key === 'ArrowRight' ? 1 : -1;
                                    const next =
                                        event.key === 'Home'
                                            ? 'templates'
                                            : event.key === 'End'
                                              ? 'customize'
                                              : tabIds[
                                                    (tabIds.indexOf(tab) +
                                                        step +
                                                        tabIds.length) %
                                                        tabIds.length
                                                ];
                                    setTab(next);
                                    setControlsOpen(true);
                                    event.currentTarget
                                        .querySelector<HTMLButtonElement>(
                                            `#${next}-tab`,
                                        )
                                        ?.focus();
                                }}
                            >
                                {tabIds.map((id) => (
                                    <button
                                        type="button"
                                        key={id}
                                        role="tab"
                                        id={id + '-tab'}
                                        aria-controls="theme-library"
                                        aria-selected={tab === id}
                                        tabIndex={tab === id ? 0 : -1}
                                        onClick={() => {
                                            setTab(id);
                                            setControlsOpen(true);
                                        }}
                                    >
                                        {tabs[id]}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                className="myvibe-editor-button myvibe-editor-toggle"
                                aria-label={
                                    controlsOpen
                                        ? 'Hide theme options'
                                        : 'Show theme options'
                                }
                                aria-expanded={controlsOpen}
                                aria-controls="theme-library"
                                onClick={() => setControlsOpen(!controlsOpen)}
                            >
                                {controlsOpen ? (
                                    <ChevronDown size={20} aria-hidden="true" />
                                ) : (
                                    <ChevronUp size={20} aria-hidden="true" />
                                )}
                            </button>
                        </div>
                        <div
                            key={tab}
                            className="myvibe-editor-control-scroll"
                            data-tab={tab}
                        >
                            <div
                                id="theme-library"
                                role="tabpanel"
                                aria-labelledby={tab + '-tab'}
                                tabIndex={0}
                            >
                                {tab === 'customize' ? (
                                    <div className="myvibe-editor-settings">
                                        <label className="myvibe-theme-name-field">
                                            <span>Theme name</span>
                                            <input
                                                value={draft.name}
                                                maxLength={80}
                                                onChange={(event) =>
                                                    setDraft({
                                                        ...draft,
                                                        name: event.target
                                                            .value,
                                                    })
                                                }
                                            />
                                        </label>
                                        <ProfileThemeControls
                                            onWallpaper={setWallpaper}
                                            wallpaperPreparation={wallpaper}
                                            motion={motion}
                                            styles={draft.styles}
                                            presets={presets}
                                            onChange={(styles) =>
                                                setDraft({ ...draft, styles })
                                            }
                                        />
                                        {Object.keys(errors ?? {}).length >
                                            0 && (
                                            <p
                                                role="alert"
                                                className="text-sm text-red-700"
                                            >
                                                {Object.values(
                                                    errors ?? {},
                                                ).join(' ')}
                                            </p>
                                        )}
                                    </div>
                                ) : tab === 'templates' ? (
                                    <>
                                        <div className="myvibe-editor-section-title">
                                            <h3>Browse templates</h3>
                                            <span>
                                                {presets.length} designs
                                            </span>
                                        </div>
                                        <div className="myvibe-theme-grid">
                                            {presets.map((preset) => (
                                                <button
                                                    type="button"
                                                    key={preset.slug}
                                                    className="myvibe-theme-tile"
                                                    aria-pressed={
                                                        selectedTemplate ===
                                                        preset.slug
                                                    }
                                                    onClick={() =>
                                                        choose(
                                                            templateDraft(
                                                                preset,
                                                            ),
                                                            'templates',
                                                        )
                                                    }
                                                >
                                                    <picture className="myvibe-theme-thumbnail">
                                                        <source
                                                            media="(max-width: 767px)"
                                                            srcSet={mobileWallpaperUrl(
                                                                preset.styles
                                                                    .background_image,
                                                            )}
                                                        />
                                                        <img
                                                            src={String(
                                                                preset.styles
                                                                    .background_image ??
                                                                    `/${preset.preview_image}`,
                                                            )}
                                                            alt=""
                                                            loading="lazy"
                                                        />
                                                    </picture>
                                                    <span className="myvibe-theme-name">
                                                        {preset.name}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div className="myvibe-editor-section-title">
                                            <h3>Saved themes</h3>
                                            <span>{themes.length} themes</span>
                                        </div>
                                        {themes.length === 0 ? (
                                            <div className="myvibe-editor-empty">
                                                <p>
                                                    You haven’t saved a theme
                                                    yet. Start with an AkonNi
                                                    design and make it your own.
                                                </p>
                                                <button
                                                    type="button"
                                                    className="myvibe-editor-button"
                                                    onClick={() =>
                                                        setTab('templates')
                                                    }
                                                >
                                                    Browse templates
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="myvibe-theme-grid">
                                                    {themes.map((theme) => (
                                                        <button
                                                            type="button"
                                                            key={theme.id}
                                                            className="myvibe-theme-tile"
                                                            aria-pressed={
                                                                draft.id ===
                                                                theme.id
                                                            }
                                                            aria-label={`Preview ${theme.name}${theme.is_active ? ', active on your profile' : ''}`}
                                                            title={
                                                                theme.is_active
                                                                    ? `${theme.name} (Active)`
                                                                    : theme.name
                                                            }
                                                            onClick={() =>
                                                                choose(
                                                                    savedDraft(
                                                                        theme,
                                                                    ),
                                                                    'saved',
                                                                )
                                                            }
                                                        >
                                                            {(theme.styles
                                                                .wallpaper_url ??
                                                            theme.styles
                                                                .background_image) ? (
                                                                <picture className="myvibe-theme-thumbnail">
                                                                    {!theme
                                                                        .styles
                                                                        .wallpaper_url && (
                                                                        <source
                                                                            media="(max-width: 767px)"
                                                                            srcSet={mobileWallpaperUrl(
                                                                                theme
                                                                                    .styles
                                                                                    .background_image,
                                                                            )}
                                                                        />
                                                                    )}
                                                                    <img
                                                                        src={String(
                                                                            theme
                                                                                .styles
                                                                                .wallpaper_url ??
                                                                                theme
                                                                                    .styles
                                                                                    .background_image,
                                                                        )}
                                                                        alt=""
                                                                        loading="lazy"
                                                                    />
                                                                </picture>
                                                            ) : (
                                                                <span
                                                                    className="myvibe-theme-thumbnail"
                                                                    style={{
                                                                        backgroundColor:
                                                                            String(
                                                                                theme
                                                                                    .styles
                                                                                    .background ??
                                                                                    '#f6f2ff',
                                                                            ),
                                                                    }}
                                                                />
                                                            )}
                                                            {theme.is_active && (
                                                                <span
                                                                    className="myvibe-active-badge"
                                                                    aria-hidden="true"
                                                                >
                                                                    <Check
                                                                        size={
                                                                            11
                                                                        }
                                                                    />
                                                                </span>
                                                            )}
                                                            <span className="myvibe-theme-name">
                                                                {theme.name}
                                                            </span>
                                                        </button>
                                                    ))}
                                                </div>
                                                {selectedSaved && (
                                                    <div
                                                        className="myvibe-saved-actions"
                                                        aria-label={`Actions for ${selectedSaved.name}`}
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setTab(
                                                                    'customize',
                                                                )
                                                            }
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                busy ||
                                                                selectedSaved.is_active
                                                            }
                                                            onClick={() =>
                                                                activateTheme(
                                                                    selectedSaved,
                                                                )
                                                            }
                                                        >
                                                            Activate
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() =>
                                                                deleteTheme(
                                                                    selectedSaved,
                                                                )
                                                            }
                                                        >
                                                            Delete
                                                        </button>
                                                        {selectedSaved.is_public &&
                                                            selectedSaved.share_code && (
                                                                <Link
                                                                    href={`/themes/${selectedSaved.share_code}`}
                                                                >
                                                                    Shared theme
                                                                </Link>
                                                            )}
                                                        {!selectedSaved.is_public && (
                                                            <button
                                                                type="button"
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    router.post(
                                                                        share.url(
                                                                            selectedSaved.id,
                                                                        ),
                                                                        {},
                                                                        {
                                                                            preserveScroll: true,
                                                                            preserveState: true,
                                                                        },
                                                                    )
                                                                }
                                                            >
                                                                Share theme
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                        <footer className="myvibe-editor-actions">
                            {wallpaperUpload && (
                                <PhotoUploadFeedback
                                    uploading
                                    percentage={wallpaperUpload.percentage}
                                />
                            )}
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <p role="status">
                                    {dirty || selectedTemplate
                                        ? 'Unsaved changes'
                                        : message ||
                                          (draft.id
                                              ? 'Saved theme selected'
                                              : 'Previewing a new theme')}
                                </p>
                                {(activeTheme || canReset) && (
                                    <button
                                        type="button"
                                        className="myvibe-share-action text-xs font-semibold underline"
                                        disabled={busy}
                                        onClick={useDefaultTheme}
                                    >
                                        Use default theme
                                    </button>
                                )}
                            </div>
                            <div className="akonni-editor-save-row flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    className="myvibe-editor-button"
                                    onClick={resetDraft}
                                    disabled={!canReset}
                                >
                                    Reset
                                </button>
                                <button
                                    type="button"
                                    className="myvibe-editor-button"
                                    onClick={() => save(false)}
                                    disabled={
                                        busy ||
                                        wallpaper.pending ||
                                        !draft.name.trim()
                                    }
                                >
                                    {draft.id ? 'Save changes' : 'Save theme'}
                                </button>
                                <button
                                    type="button"
                                    className="myvibe-editor-button-primary"
                                    onClick={() => save(true)}
                                    disabled={
                                        busy ||
                                        wallpaper.pending ||
                                        !draft.name.trim()
                                    }
                                >
                                    Save and activate theme
                                </button>
                            </div>
                        </footer>
                    </section>
                    <section
                        className="myvibe-editor-card myvibe-editor-preview"
                        aria-label="Live profile preview"
                    >
                        <header className="myvibe-editor-preview-heading">
                            <div>
                                <h2>
                                    <Eye size={18} aria-hidden="true" />
                                    Live preview
                                </h2>
                                <p>
                                    Read-only preview. Changes stay private
                                    until you save and activate.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="myvibe-editor-button"
                                onClick={() => {
                                    setFullPreview(true);
                                    dialog.current?.showModal();
                                }}
                            >
                                <Maximize size={16} aria-hidden="true" /> Expand
                            </button>
                        </header>
                        <div className="myvibe-editor-preview-scroll">
                            <ProfileThemePreview
                                styles={draft.styles}
                                paused={motion.paused || fullPreview}
                            />
                        </div>
                    </section>
                </div>
            </div>
            <dialog
                ref={dialog}
                className="myvibe-preview-dialog"
                aria-labelledby="full-preview-title"
                onClose={() => setFullPreview(false)}
            >
                <header className="myvibe-editor-preview-heading">
                    <h2 id="full-preview-title">Full profile preview</h2>
                    {draft.styles.motion_effect !== 'none' && (
                        <button
                            type="button"
                            className="myvibe-editor-button"
                            onClick={motion.toggle}
                        >
                            {motion.paused ? 'Play preview' : 'Pause preview'}
                        </button>
                    )}
                    <button
                        type="button"
                        className="myvibe-editor-button"
                        onClick={() => dialog.current?.close()}
                    >
                        Close preview
                    </button>
                </header>
                {fullPreview && (
                    <ProfileThemePreview
                        styles={draft.styles}
                        full
                        paused={motion.paused}
                    />
                )}
            </dialog>
        </>
    );
}
