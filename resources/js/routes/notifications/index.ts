import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
import profileVisits from './profile-visits'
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
* @see \App\Http\Controllers\Social\NotificationController::read
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
export const read = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: read.url(options),
    method: 'patch',
})

read.definition = {
    methods: ["patch"],
    url: '/notifications/read',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\NotificationController::read
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
read.url = (options?: RouteQueryOptions) => {
    return read.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::read
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
read.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: read.url(options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\NotificationController::read
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
    const readForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: read.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\NotificationController::read
 * @see app/Http/Controllers/Social/NotificationController.php:62
 * @route '/notifications/read'
 */
        readForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: read.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    read.form = readForm
/**
* @see \App\Http\Controllers\Social\NotificationController::readOne
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
export const readOne = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: readOne.url(args, options),
    method: 'patch',
})

readOne.definition = {
    methods: ["patch"],
    url: '/notifications/{notification}/read',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\NotificationController::readOne
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
readOne.url = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions) => {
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

    return readOne.definition.url
            .replace('{notification}', parsedArgs.notification.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::readOne
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
readOne.patch = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: readOne.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\NotificationController::readOne
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
    const readOneForm = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: readOne.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\NotificationController::readOne
 * @see app/Http/Controllers/Social/NotificationController.php:69
 * @route '/notifications/{notification}/read'
 */
        readOneForm.patch = (args: { notification: string | number } | [notification: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: readOne.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    readOne.form = readOneForm
const notifications = {
    index: Object.assign(index, index),
counts: Object.assign(counts, counts),
read: Object.assign(read, read),
readOne: Object.assign(readOne, readOne),
profileVisits: Object.assign(profileVisits, profileVisits),
}

export default notifications