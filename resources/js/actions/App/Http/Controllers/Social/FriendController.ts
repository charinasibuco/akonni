import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
export const search = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: search.url(options),
    method: 'get',
})

search.definition = {
    methods: ["get","head"],
    url: '/people/search',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
search.url = (options?: RouteQueryOptions) => {
    return search.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
search.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: search.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
search.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: search.url(options),
    method: 'head',
})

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

/**
* @see \App\Http\Controllers\Social\FriendController::update
 * @see app/Http/Controllers/Social/FriendController.php:188
 * @route '/friend-requests/{friendship}'
 */
export const update = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/friend-requests/{friendship}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\FriendController::update
 * @see app/Http/Controllers/Social/FriendController.php:188
 * @route '/friend-requests/{friendship}'
 */
update.url = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { friendship: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { friendship: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    friendship: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        friendship: typeof args.friendship === 'object'
                ? args.friendship.id
                : args.friendship,
                }

    return update.definition.url
            .replace('{friendship}', parsedArgs.friendship.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::update
 * @see app/Http/Controllers/Social/FriendController.php:188
 * @route '/friend-requests/{friendship}'
 */
update.patch = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

/**
* @see \App\Http\Controllers\Social\FriendController::cancel
 * @see app/Http/Controllers/Social/FriendController.php:208
 * @route '/friend-requests/{friendship}'
 */
export const cancel = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: cancel.url(args, options),
    method: 'delete',
})

cancel.definition = {
    methods: ["delete"],
    url: '/friend-requests/{friendship}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\FriendController::cancel
 * @see app/Http/Controllers/Social/FriendController.php:208
 * @route '/friend-requests/{friendship}'
 */
cancel.url = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { friendship: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { friendship: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    friendship: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        friendship: typeof args.friendship === 'object'
                ? args.friendship.id
                : args.friendship,
                }

    return cancel.definition.url
            .replace('{friendship}', parsedArgs.friendship.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::cancel
 * @see app/Http/Controllers/Social/FriendController.php:208
 * @route '/friend-requests/{friendship}'
 */
cancel.delete = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: cancel.url(args, options),
    method: 'delete',
})

/**
* @see \App\Http\Controllers\Social\FriendController::decline
 * @see app/Http/Controllers/Social/FriendController.php:215
 * @route '/friend-requests/{friendship}/decline'
 */
export const decline = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: decline.url(args, options),
    method: 'delete',
})

decline.definition = {
    methods: ["delete"],
    url: '/friend-requests/{friendship}/decline',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\FriendController::decline
 * @see app/Http/Controllers/Social/FriendController.php:215
 * @route '/friend-requests/{friendship}/decline'
 */
decline.url = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { friendship: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { friendship: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    friendship: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        friendship: typeof args.friendship === 'object'
                ? args.friendship.id
                : args.friendship,
                }

    return decline.definition.url
            .replace('{friendship}', parsedArgs.friendship.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::decline
 * @see app/Http/Controllers/Social/FriendController.php:215
 * @route '/friend-requests/{friendship}/decline'
 */
decline.delete = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: decline.url(args, options),
    method: 'delete',
})

/**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:239
 * @route '/friendships/{friendship}'
 */
export const destroy = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/friendships/{friendship}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:239
 * @route '/friendships/{friendship}'
 */
destroy.url = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { friendship: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { friendship: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    friendship: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        friendship: typeof args.friendship === 'object'
                ? args.friendship.id
                : args.friendship,
                }

    return destroy.definition.url
            .replace('{friendship}', parsedArgs.friendship.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:239
 * @route '/friendships/{friendship}'
 */
destroy.delete = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

/**
* @see \App\Http\Controllers\Social\FriendController::block
 * @see app/Http/Controllers/Social/FriendController.php:267
 * @route '/users/{user}/block'
 */
export const block = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: block.url(args, options),
    method: 'post',
})

block.definition = {
    methods: ["post"],
    url: '/users/{user}/block',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\FriendController::block
 * @see app/Http/Controllers/Social/FriendController.php:267
 * @route '/users/{user}/block'
 */
block.url = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return block.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::block
 * @see app/Http/Controllers/Social/FriendController.php:267
 * @route '/users/{user}/block'
 */
block.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: block.url(args, options),
    method: 'post',
})

/**
* @see \App\Http\Controllers\Social\FriendController::unblock
 * @see app/Http/Controllers/Social/FriendController.php:291
 * @route '/users/{user}/block'
 */
export const unblock = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: unblock.url(args, options),
    method: 'delete',
})

unblock.definition = {
    methods: ["delete"],
    url: '/users/{user}/block',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\FriendController::unblock
 * @see app/Http/Controllers/Social/FriendController.php:291
 * @route '/users/{user}/block'
 */
unblock.url = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return unblock.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::unblock
 * @see app/Http/Controllers/Social/FriendController.php:291
 * @route '/users/{user}/block'
 */
unblock.delete = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: unblock.url(args, options),
    method: 'delete',
})
const FriendController = { search, index, presence, store, feature, unfeature, update, cancel, decline, destroy, block, unblock }

export default FriendController