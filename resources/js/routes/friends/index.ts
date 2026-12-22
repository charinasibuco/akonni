import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:63
 * @route '/friends'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/friends',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:63
 * @route '/friends'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:63
 * @route '/friends'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:63
 * @route '/friends'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:63
 * @route '/friends'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:63
 * @route '/friends'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:63
 * @route '/friends'
 */
        indexForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    index.form = indexForm
/**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:20
 * @route '/friends/presence'
 */
export const presence = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: presence.url(options),
    method: 'get',
})

presence.definition = {
    methods: ["get","head"],
    url: '/friends/presence',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:20
 * @route '/friends/presence'
 */
presence.url = (options?: RouteQueryOptions) => {
    return presence.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:20
 * @route '/friends/presence'
 */
presence.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: presence.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:20
 * @route '/friends/presence'
 */
presence.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: presence.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:20
 * @route '/friends/presence'
 */
    const presenceForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: presence.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:20
 * @route '/friends/presence'
 */
        presenceForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: presence.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:20
 * @route '/friends/presence'
 */
        presenceForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: presence.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    presence.form = presenceForm
/**
* @see \App\Http\Controllers\Social\FriendController::store
 * @see app/Http/Controllers/Social/FriendController.php:138
 * @route '/friends/{user}'
 */
export const store = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/friends/{user}',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\FriendController::store
 * @see app/Http/Controllers/Social/FriendController.php:138
 * @route '/friends/{user}'
 */
store.url = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { user: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { user: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    user: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        user: typeof args.user === 'object'
                ? args.user.id
                : args.user,
                }

    return store.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::store
 * @see app/Http/Controllers/Social/FriendController.php:138
 * @route '/friends/{user}'
 */
store.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\FriendController::store
 * @see app/Http/Controllers/Social/FriendController.php:138
 * @route '/friends/{user}'
 */
    const storeForm = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::store
 * @see app/Http/Controllers/Social/FriendController.php:138
 * @route '/friends/{user}'
 */
        storeForm.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(args, options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Http\Controllers\Social\FriendController::feature
 * @see app/Http/Controllers/Social/FriendController.php:281
 * @route '/friends/{user}/featured'
 */
export const feature = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: feature.url(args, options),
    method: 'post',
})

feature.definition = {
    methods: ["post"],
    url: '/friends/{user}/featured',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\FriendController::feature
 * @see app/Http/Controllers/Social/FriendController.php:281
 * @route '/friends/{user}/featured'
 */
feature.url = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { user: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { user: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    user: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        user: typeof args.user === 'object'
                ? args.user.id
                : args.user,
                }

    return feature.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::feature
 * @see app/Http/Controllers/Social/FriendController.php:281
 * @route '/friends/{user}/featured'
 */
feature.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: feature.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\FriendController::feature
 * @see app/Http/Controllers/Social/FriendController.php:281
 * @route '/friends/{user}/featured'
 */
    const featureForm = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: feature.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::feature
 * @see app/Http/Controllers/Social/FriendController.php:281
 * @route '/friends/{user}/featured'
 */
        featureForm.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: feature.url(args, options),
            method: 'post',
        })
    
    feature.form = featureForm
/**
* @see \App\Http\Controllers\Social\FriendController::unfeature
 * @see app/Http/Controllers/Social/FriendController.php:296
 * @route '/friends/{user}/featured'
 */
export const unfeature = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: unfeature.url(args, options),
    method: 'delete',
})

unfeature.definition = {
    methods: ["delete"],
    url: '/friends/{user}/featured',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\FriendController::unfeature
 * @see app/Http/Controllers/Social/FriendController.php:296
 * @route '/friends/{user}/featured'
 */
unfeature.url = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { user: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { user: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    user: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        user: typeof args.user === 'object'
                ? args.user.id
                : args.user,
                }

    return unfeature.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::unfeature
 * @see app/Http/Controllers/Social/FriendController.php:296
 * @route '/friends/{user}/featured'
 */
unfeature.delete = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: unfeature.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\FriendController::unfeature
 * @see app/Http/Controllers/Social/FriendController.php:296
 * @route '/friends/{user}/featured'
 */
    const unfeatureForm = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: unfeature.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::unfeature
 * @see app/Http/Controllers/Social/FriendController.php:296
 * @route '/friends/{user}/featured'
 */
        unfeatureForm.delete = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: unfeature.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    unfeature.form = unfeatureForm
const friends = {
    index: Object.assign(index, index),
presence: Object.assign(presence, presence),
store: Object.assign(store, store),
feature: Object.assign(feature, feature),
unfeature: Object.assign(unfeature, unfeature),
}

export default friends