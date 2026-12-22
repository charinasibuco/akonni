import { queryParams, type RouteQueryOptions, type RouteDefinition } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:34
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
 * @see app/Http/Controllers/Social/NotificationController.php:34
 * @route '/notifications'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:34
 * @route '/notifications'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\NotificationController::index
 * @see app/Http/Controllers/Social/NotificationController.php:34
 * @route '/notifications'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

/**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:17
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
 * @see app/Http/Controllers/Social/NotificationController.php:17
 * @route '/notifications/counts'
 */
counts.url = (options?: RouteQueryOptions) => {
    return counts.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:17
 * @route '/notifications/counts'
 */
counts.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: counts.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\NotificationController::counts
 * @see app/Http/Controllers/Social/NotificationController.php:17
 * @route '/notifications/counts'
 */
counts.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: counts.url(options),
    method: 'head',
})

/**
* @see \App\Http\Controllers\Social\NotificationController::markAllRead
 * @see app/Http/Controllers/Social/NotificationController.php:57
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
 * @see app/Http/Controllers/Social/NotificationController.php:57
 * @route '/notifications/read'
 */
markAllRead.url = (options?: RouteQueryOptions) => {
    return markAllRead.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\NotificationController::markAllRead
 * @see app/Http/Controllers/Social/NotificationController.php:57
 * @route '/notifications/read'
 */
markAllRead.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: markAllRead.url(options),
    method: 'patch',
})
const NotificationController = { index, counts, markAllRead }

export default NotificationController