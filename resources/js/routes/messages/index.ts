import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\MessageController::index
 * @see app/Http/Controllers/Social/MessageController.php:25
 * @route '/messages'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/messages',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MessageController::index
 * @see app/Http/Controllers/Social/MessageController.php:25
 * @route '/messages'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MessageController::index
 * @see app/Http/Controllers/Social/MessageController.php:25
 * @route '/messages'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MessageController::index
 * @see app/Http/Controllers/Social/MessageController.php:25
 * @route '/messages'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MessageController::index
 * @see app/Http/Controllers/Social/MessageController.php:25
 * @route '/messages'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MessageController::index
 * @see app/Http/Controllers/Social/MessageController.php:25
 * @route '/messages'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MessageController::index
 * @see app/Http/Controllers/Social/MessageController.php:25
 * @route '/messages'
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
* @see \App\Http\Controllers\Social\MessageController::show
 * @see app/Http/Controllers/Social/MessageController.php:30
 * @route '/messages/{user}'
 */
export const show = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/messages/{user}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MessageController::show
 * @see app/Http/Controllers/Social/MessageController.php:30
 * @route '/messages/{user}'
 */
show.url = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return show.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MessageController::show
 * @see app/Http/Controllers/Social/MessageController.php:30
 * @route '/messages/{user}'
 */
show.get = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MessageController::show
 * @see app/Http/Controllers/Social/MessageController.php:30
 * @route '/messages/{user}'
 */
show.head = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MessageController::show
 * @see app/Http/Controllers/Social/MessageController.php:30
 * @route '/messages/{user}'
 */
    const showForm = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MessageController::show
 * @see app/Http/Controllers/Social/MessageController.php:30
 * @route '/messages/{user}'
 */
        showForm.get = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MessageController::show
 * @see app/Http/Controllers/Social/MessageController.php:30
 * @route '/messages/{user}'
 */
        showForm.head = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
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
* @see \App\Http\Controllers\Social\MessageController::store
 * @see app/Http/Controllers/Social/MessageController.php:107
 * @route '/messages/{user}'
 */
export const store = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/messages/{user}',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MessageController::store
 * @see app/Http/Controllers/Social/MessageController.php:107
 * @route '/messages/{user}'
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
* @see \App\Http\Controllers\Social\MessageController::store
 * @see app/Http/Controllers/Social/MessageController.php:107
 * @route '/messages/{user}'
 */
store.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\MessageController::store
 * @see app/Http/Controllers/Social/MessageController.php:107
 * @route '/messages/{user}'
 */
    const storeForm = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MessageController::store
 * @see app/Http/Controllers/Social/MessageController.php:107
 * @route '/messages/{user}'
 */
        storeForm.post = (args: { user: number | { id: number } } | [user: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(args, options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Http\Controllers\Social\MessageController::update
 * @see app/Http/Controllers/Social/MessageController.php:150
 * @route '/messages/{directMessage}'
 */
export const update = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/messages/{directMessage}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\MessageController::update
 * @see app/Http/Controllers/Social/MessageController.php:150
 * @route '/messages/{directMessage}'
 */
update.url = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { directMessage: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { directMessage: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    directMessage: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        directMessage: typeof args.directMessage === 'object'
                ? args.directMessage.id
                : args.directMessage,
                }

    return update.definition.url
            .replace('{directMessage}', parsedArgs.directMessage.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MessageController::update
 * @see app/Http/Controllers/Social/MessageController.php:150
 * @route '/messages/{directMessage}'
 */
update.patch = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\MessageController::update
 * @see app/Http/Controllers/Social/MessageController.php:150
 * @route '/messages/{directMessage}'
 */
    const updateForm = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MessageController::update
 * @see app/Http/Controllers/Social/MessageController.php:150
 * @route '/messages/{directMessage}'
 */
        updateForm.patch = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Http\Controllers\Social\MessageController::destroy
 * @see app/Http/Controllers/Social/MessageController.php:163
 * @route '/messages/{directMessage}'
 */
export const destroy = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/messages/{directMessage}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\MessageController::destroy
 * @see app/Http/Controllers/Social/MessageController.php:163
 * @route '/messages/{directMessage}'
 */
destroy.url = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { directMessage: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { directMessage: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    directMessage: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        directMessage: typeof args.directMessage === 'object'
                ? args.directMessage.id
                : args.directMessage,
                }

    return destroy.definition.url
            .replace('{directMessage}', parsedArgs.directMessage.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MessageController::destroy
 * @see app/Http/Controllers/Social/MessageController.php:163
 * @route '/messages/{directMessage}'
 */
destroy.delete = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\MessageController::destroy
 * @see app/Http/Controllers/Social/MessageController.php:163
 * @route '/messages/{directMessage}'
 */
    const destroyForm = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MessageController::destroy
 * @see app/Http/Controllers/Social/MessageController.php:163
 * @route '/messages/{directMessage}'
 */
        destroyForm.delete = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
/**
* @see \App\Http\Controllers\Social\MessageController::react
 * @see app/Http/Controllers/Social/MessageController.php:172
 * @route '/messages/{directMessage}/reaction'
 */
export const react = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: react.url(args, options),
    method: 'post',
})

react.definition = {
    methods: ["post"],
    url: '/messages/{directMessage}/reaction',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MessageController::react
 * @see app/Http/Controllers/Social/MessageController.php:172
 * @route '/messages/{directMessage}/reaction'
 */
react.url = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { directMessage: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { directMessage: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    directMessage: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        directMessage: typeof args.directMessage === 'object'
                ? args.directMessage.id
                : args.directMessage,
                }

    return react.definition.url
            .replace('{directMessage}', parsedArgs.directMessage.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MessageController::react
 * @see app/Http/Controllers/Social/MessageController.php:172
 * @route '/messages/{directMessage}/reaction'
 */
react.post = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: react.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\MessageController::react
 * @see app/Http/Controllers/Social/MessageController.php:172
 * @route '/messages/{directMessage}/reaction'
 */
    const reactForm = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: react.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MessageController::react
 * @see app/Http/Controllers/Social/MessageController.php:172
 * @route '/messages/{directMessage}/reaction'
 */
        reactForm.post = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: react.url(args, options),
            method: 'post',
        })
    
    react.form = reactForm
const messages = {
    index: Object.assign(index, index),
show: Object.assign(show, show),
store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
react: Object.assign(react, react),
}

export default messages