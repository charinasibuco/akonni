import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
export const apply = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: apply.url(args, options),
    method: 'post',
})

apply.definition = {
    methods: ["post"],
    url: '/profile/themes/presets/{profileThemePreset}/apply',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
apply.url = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { profileThemePreset: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'slug' in args) {
            args = { profileThemePreset: args.slug }
        }
    
    if (Array.isArray(args)) {
        args = {
                    profileThemePreset: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        profileThemePreset: typeof args.profileThemePreset === 'object'
                ? args.profileThemePreset.slug
                : args.profileThemePreset,
                }

    return apply.definition.url
            .replace('{profileThemePreset}', parsedArgs.profileThemePreset.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
apply.post = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: apply.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
    const applyForm = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: apply.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
        applyForm.post = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: apply.url(args, options),
            method: 'post',
        })
    
    apply.form = applyForm
const presets = {
    apply: Object.assign(apply, apply),
}

export default presets