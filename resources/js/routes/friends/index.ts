import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:70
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
 * @see app/Http/Controllers/Social/FriendController.php:70
 * @route '/friends'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:70
 * @route '/friends'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\FriendController::index
 * @see app/Http/Controllers/Social/FriendController.php:70
 * @route '/friends'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

/**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:21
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
 * @see app/Http/Controllers/Social/FriendController.php:21
 * @route '/friends/presence'
 */
presence.url = (options?: RouteQueryOptions) => {
    return presence.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:21
 * @route '/friends/presence'
 */
presence.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: presence.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\FriendController::presence
 * @see app/Http/Controllers/Social/FriendController.php:21
 * @route '/friends/presence'
 */
presence.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: presence.url(options),
    method: 'head',
})

/**
* @see \App\Http\Controllers\Social\FriendController::store
 * @see app/Http/Controllers/Social/FriendController.php:158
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
 * @see app/Http/Controllers/Social/FriendController.php:158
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
 * @see app/Http/Controllers/Social/FriendController.php:158
 * @route '/friends/{user}'
 */
store.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

/**
* @see \App\Http\Controllers\Social\FriendController::feature
 * @see app/Http/Controllers/Social/FriendController.php:301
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
 * @see app/Http/Controllers/Social/FriendController.php:301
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
 * @see app/Http/Controllers/Social/FriendController.php:301
 * @route '/friends/{user}/featured'
 */
feature.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: feature.url(args, options),
    method: 'post',
})

/**
* @see \App\Http\Controllers\Social\FriendController::unfeature
 * @see app/Http/Controllers/Social/FriendController.php:316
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
 * @see app/Http/Controllers/Social/FriendController.php:316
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
 * @see app/Http/Controllers/Social/FriendController.php:316
 * @route '/friends/{user}/featured'
 */
unfeature.delete = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: unfeature.url(args, options),
    method: 'delete',
})
const friends = {
    index: Object.assign(index, index),
presence: Object.assign(presence, presence),
store: Object.assign(store, store),
feature: Object.assign(feature, feature),
unfeature: Object.assign(unfeature, unfeature),
}

export default friends