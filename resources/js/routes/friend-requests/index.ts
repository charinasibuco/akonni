import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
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
* @see \App\Http\Controllers\Social\FriendController::update
 * @see app/Http/Controllers/Social/FriendController.php:188
 * @route '/friend-requests/{friendship}'
 */
    const updateForm = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::update
 * @see app/Http/Controllers/Social/FriendController.php:188
 * @route '/friend-requests/{friendship}'
 */
        updateForm.patch = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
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
* @see \App\Http\Controllers\Social\FriendController::cancel
 * @see app/Http/Controllers/Social/FriendController.php:208
 * @route '/friend-requests/{friendship}'
 */
    const cancelForm = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: cancel.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::cancel
 * @see app/Http/Controllers/Social/FriendController.php:208
 * @route '/friend-requests/{friendship}'
 */
        cancelForm.delete = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: cancel.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    cancel.form = cancelForm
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
* @see \App\Http\Controllers\Social\FriendController::decline
 * @see app/Http/Controllers/Social/FriendController.php:215
 * @route '/friend-requests/{friendship}/decline'
 */
    const declineForm = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: decline.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::decline
 * @see app/Http/Controllers/Social/FriendController.php:215
 * @route '/friend-requests/{friendship}/decline'
 */
        declineForm.delete = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: decline.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    decline.form = declineForm
const friendRequests = {
    update: Object.assign(update, update),
cancel: Object.assign(cancel, cancel),
decline: Object.assign(decline, decline),
}

export default friendRequests