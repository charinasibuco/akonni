import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:37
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
 * @see app/Http/Controllers/Social/ProfileController.php:37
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
 * @see app/Http/Controllers/Social/ProfileController.php:37
 * @route '/members/{user}'
 */
show.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:37
 * @route '/members/{user}'
 */
show.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:37
 * @route '/members/{user}'
 */
    const showForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:37
 * @route '/members/{user}'
 */
        showForm.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ProfileController::show
 * @see app/Http/Controllers/Social/ProfileController.php:37
 * @route '/members/{user}'
 */
        showForm.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    show.form = showForm
/**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:27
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
 * @see app/Http/Controllers/Social/ProfileController.php:27
 * @route '/profile/preview'
 */
preview.url = (options?: RouteQueryOptions) => {
    return preview.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:27
 * @route '/profile/preview'
 */
preview.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: preview.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:27
 * @route '/profile/preview'
 */
preview.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: preview.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:27
 * @route '/profile/preview'
 */
    const previewForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: preview.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:27
 * @route '/profile/preview'
 */
        previewForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: preview.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ProfileController::preview
 * @see app/Http/Controllers/Social/ProfileController.php:27
 * @route '/profile/preview'
 */
        previewForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: preview.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    preview.form = previewForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::cover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
export const cover = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cover.url(args, options),
    method: 'post',
})

cover.definition = {
    methods: ["post"],
    url: '/members/{user}/cover',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::cover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
cover.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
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

    return cover.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::cover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
cover.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cover.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::cover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
    const coverForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: cover.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::cover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
        coverForm.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: cover.url(args, options),
            method: 'post',
        })
    
    cover.form = coverForm
/**
* @see \App\Http\Controllers\Social\PokeController::poke
 * @see app/Http/Controllers/Social/PokeController.php:14
 * @route '/members/{user}/poke'
 */
export const poke = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: poke.url(args, options),
    method: 'post',
})

poke.definition = {
    methods: ["post"],
    url: '/members/{user}/poke',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PokeController::poke
 * @see app/Http/Controllers/Social/PokeController.php:14
 * @route '/members/{user}/poke'
 */
poke.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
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

    return poke.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PokeController::poke
 * @see app/Http/Controllers/Social/PokeController.php:14
 * @route '/members/{user}/poke'
 */
poke.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: poke.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PokeController::poke
 * @see app/Http/Controllers/Social/PokeController.php:14
 * @route '/members/{user}/poke'
 */
    const pokeForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: poke.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PokeController::poke
 * @see app/Http/Controllers/Social/PokeController.php:14
 * @route '/members/{user}/poke'
 */
        pokeForm.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: poke.url(args, options),
            method: 'post',
        })
    
    poke.form = pokeForm
/**
* @see \App\Http\Controllers\Social\ThemeReactionController::themeLove
 * @see app/Http/Controllers/Social/ThemeReactionController.php:14
 * @route '/members/{user}/theme/love'
 */
export const themeLove = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: themeLove.url(args, options),
    method: 'post',
})

themeLove.definition = {
    methods: ["post"],
    url: '/members/{user}/theme/love',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeReactionController::themeLove
 * @see app/Http/Controllers/Social/ThemeReactionController.php:14
 * @route '/members/{user}/theme/love'
 */
themeLove.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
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

    return themeLove.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeReactionController::themeLove
 * @see app/Http/Controllers/Social/ThemeReactionController.php:14
 * @route '/members/{user}/theme/love'
 */
themeLove.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: themeLove.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeReactionController::themeLove
 * @see app/Http/Controllers/Social/ThemeReactionController.php:14
 * @route '/members/{user}/theme/love'
 */
    const themeLoveForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: themeLove.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeReactionController::themeLove
 * @see app/Http/Controllers/Social/ThemeReactionController.php:14
 * @route '/members/{user}/theme/love'
 */
        themeLoveForm.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: themeLove.url(args, options),
            method: 'post',
        })
    
    themeLove.form = themeLoveForm
const profiles = {
    show: Object.assign(show, show),
preview: Object.assign(preview, preview),
cover: Object.assign(cover, cover),
poke: Object.assign(poke, poke),
themeLove: Object.assign(themeLove, themeLove),
}

export default profiles