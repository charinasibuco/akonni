import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:22
 * @route '/moderation/reports'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/moderation/reports',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:22
 * @route '/moderation/reports'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:22
 * @route '/moderation/reports'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:22
 * @route '/moderation/reports'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

/**
* @see \App\Http\Controllers\Social\ModerationController::update
 * @see app/Http/Controllers/Social/ModerationController.php:47
 * @route '/moderation/reports/{contentReport}'
 */
export const update = (args: { contentReport: number | { id: number } } | [contentReport: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/moderation/reports/{contentReport}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\ModerationController::update
 * @see app/Http/Controllers/Social/ModerationController.php:47
 * @route '/moderation/reports/{contentReport}'
 */
update.url = (args: { contentReport: number | { id: number } } | [contentReport: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { contentReport: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { contentReport: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    contentReport: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        contentReport: typeof args.contentReport === 'object'
                ? args.contentReport.id
                : args.contentReport,
                }

    return update.definition.url
            .replace('{contentReport}', parsedArgs.contentReport.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ModerationController::update
 * @see app/Http/Controllers/Social/ModerationController.php:47
 * @route '/moderation/reports/{contentReport}'
 */
update.patch = (args: { contentReport: number | { id: number } } | [contentReport: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})
const reports = {
    index: Object.assign(index, index),
update: Object.assign(update, update),
}

export default reports