import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:39
 * @route '/notifications'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/notifications',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:39
 * @route '/notifications'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:39
 * @route '/notifications'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:39
 * @route '/notifications'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:39
 * @route '/notifications'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:39
 * @route '/notifications'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:39
 * @route '/notifications'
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
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:19
 * @route '/notifications/counts'
 */
export const counts = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: counts.url(options),
    method: 'get',
})

counts.definition = {
    methods: ["get","head"],
    url: '/notifications/counts',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:19
 * @route '/notifications/counts'
 */
counts.url = (options?: RouteQueryOptions) => {
    return counts.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:19
 * @route '/notifications/counts'
 */
counts.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: counts.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:19
 * @route '/notifications/counts'
 */
counts.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: counts.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:19
 * @route '/notifications/counts'
 */
    const countsForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: counts.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:19
 * @route '/notifications/counts'
 */
        countsForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: counts.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:19
 * @route '/notifications/counts'
 */
        countsForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: counts.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    counts.form = countsForm
/**
* @see \App\Http\Controllers\Social\NotificationController::markAllRead
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
export const markAllRead = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: markAllRead.url(options),
    method: 'patch',
})

markAllRead.definition = {
    methods: ["patch"],
    url: '/notifications/read',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\NotificationController::markAllRead
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
markAllRead.url = (options?: RouteQueryOptions) => {
    return markAllRead.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::markAllRead
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
markAllRead.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: markAllRead.url(options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\NotificationController::markAllRead
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
    const markAllReadForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: markAllRead.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\NotificationController::markAllRead
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
        markAllReadForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: markAllRead.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    markAllRead.form = markAllReadForm
/**
* @see \App\Http\Controllers\Social\NotificationController::markRead
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
export const markRead = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: markRead.url(args, options),
    method: 'patch',
})

markRead.definition = {
    methods: ["patch"],
    url: '/notifications/{notification}/read',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\NotificationController::markRead
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
markRead.url = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { notification: args }
    }

    
    if (Array.isArray(args)) {
        args = {
                    notification: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        notification: args.notification,
                }

    return markRead.definition.url
            .replace('{notification}', parsedArgs.notification.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::markRead
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
markRead.patch = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: markRead.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\NotificationController::markRead
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
    const markReadForm = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: markRead.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\NotificationController::markRead
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
        markReadForm.patch = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: markRead.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    markRead.form = markReadForm
/**
* @see \App\Http\Controllers\Social\NotificationController::markProfileVisitsRead
 * @see app/Http/Controllers/Social/NotificationController.php:77
 * @route '/notifications/profile-visits/read'
 */
export const markProfileVisitsRead = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: markProfileVisitsRead.url(options),
    method: 'patch',
})

markProfileVisitsRead.definition = {
    methods: ["patch"],
    url: '/notifications/profile-visits/read',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\NotificationController::markProfileVisitsRead
 * @see app/Http/Controllers/Social/NotificationController.php:77
 * @route '/notifications/profile-visits/read'
 */
markProfileVisitsRead.url = (options?: RouteQueryOptions) => {
    return markProfileVisitsRead.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::markProfileVisitsRead
 * @see app/Http/Controllers/Social/NotificationController.php:77
 * @route '/notifications/profile-visits/read'
 */
markProfileVisitsRead.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: markProfileVisitsRead.url(options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\NotificationController::markProfileVisitsRead
 * @see app/Http/Controllers/Social/NotificationController.php:77
 * @route '/notifications/profile-visits/read'
 */
    const markProfileVisitsReadForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: markProfileVisitsRead.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\NotificationController::markProfileVisitsRead
 * @see app/Http/Controllers/Social/NotificationController.php:77
 * @route '/notifications/profile-visits/read'
 */
        markProfileVisitsReadForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: markProfileVisitsRead.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    markProfileVisitsRead.form = markProfileVisitsReadForm
const NotificationController = { index, counts, markAllRead, markRead, markProfileVisitsRead }

export default NotificationController