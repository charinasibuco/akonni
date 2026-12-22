import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:35
 * @route '/members/{user}'
 */
export const show = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/members/{user}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:35
 * @route '/members/{user}'
 */
show.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { user: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'username' in args) {
            args = { user: args.username }
        }
    
    if (Array.isArray(args)) {
        args = {
                    user: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        user: typeof args.user === 'object'
                ? args.user.username
                : args.user,
                }

    return show.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:35
 * @route '/members/{user}'
 */
show.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:35
 * @route '/members/{user}'
 */
show.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

/**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:25
 * @route '/profile/preview'
 */
export const preview = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: preview.url(options),
    method: 'get',
})

preview.definition = {
    methods: ["get","head"],
    url: '/profile/preview',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:25
 * @route '/profile/preview'
 */
preview.url = (options?: RouteQueryOptions) => {
    return preview.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:25
 * @route '/profile/preview'
 */
preview.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: preview.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:25
 * @route '/profile/preview'
 */
preview.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: preview.url(options),
    method: 'head',
})
const ProfileController = { show, preview }

export default ProfileController