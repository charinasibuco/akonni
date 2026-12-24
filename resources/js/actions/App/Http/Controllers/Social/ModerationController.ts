import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:25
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
 * @see app/Http/Controllers/Social/ModerationController.php:25
 * @route '/moderation/reports'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:25
 * @route '/moderation/reports'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:25
 * @route '/moderation/reports'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:25
 * @route '/moderation/reports'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:25
 * @route '/moderation/reports'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ModerationController::index
 * @see app/Http/Controllers/Social/ModerationController.php:25
 * @route '/moderation/reports'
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
* @see \App\Http\Controllers\Social\ModerationController::slamBookSender
 * @see app/Http/Controllers/Social/ModerationController.php:70
 * @route '/moderation/slam-book-entries/{entry}/sender'
 */
export const slamBookSender = (args: { entry: number | { id: number } } | [entry: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: slamBookSender.url(args, options),
    method: 'get',
})

slamBookSender.definition = {
    methods: ["get","head"],
    url: '/moderation/slam-book-entries/{entry}/sender',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ModerationController::slamBookSender
 * @see app/Http/Controllers/Social/ModerationController.php:70
 * @route '/moderation/slam-book-entries/{entry}/sender'
 */
slamBookSender.url = (args: { entry: number | { id: number } } | [entry: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { entry: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { entry: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    entry: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        entry: typeof args.entry === 'object'
                ? args.entry.id
                : args.entry,
                }

    return slamBookSender.definition.url
            .replace('{entry}', parsedArgs.entry.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ModerationController::slamBookSender
 * @see app/Http/Controllers/Social/ModerationController.php:70
 * @route '/moderation/slam-book-entries/{entry}/sender'
 */
slamBookSender.get = (args: { entry: number | { id: number } } | [entry: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: slamBookSender.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ModerationController::slamBookSender
 * @see app/Http/Controllers/Social/ModerationController.php:70
 * @route '/moderation/slam-book-entries/{entry}/sender'
 */
slamBookSender.head = (args: { entry: number | { id: number } } | [entry: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: slamBookSender.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ModerationController::slamBookSender
 * @see app/Http/Controllers/Social/ModerationController.php:70
 * @route '/moderation/slam-book-entries/{entry}/sender'
 */
    const slamBookSenderForm = (args: { entry: number | { id: number } } | [entry: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: slamBookSender.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ModerationController::slamBookSender
 * @see app/Http/Controllers/Social/ModerationController.php:70
 * @route '/moderation/slam-book-entries/{entry}/sender'
 */
        slamBookSenderForm.get = (args: { entry: number | { id: number } } | [entry: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: slamBookSender.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ModerationController::slamBookSender
 * @see app/Http/Controllers/Social/ModerationController.php:70
 * @route '/moderation/slam-book-entries/{entry}/sender'
 */
        slamBookSenderForm.head = (args: { entry: number | { id: number } } | [entry: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: slamBookSender.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    slamBookSender.form = slamBookSenderForm
/**
* @see \App\Http\Controllers\Social\ModerationController::update
 * @see app/Http/Controllers/Social/ModerationController.php:50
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
 * @see app/Http/Controllers/Social/ModerationController.php:50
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
 * @see app/Http/Controllers/Social/ModerationController.php:50
 * @route '/moderation/reports/{contentReport}'
 */
update.patch = (args: { contentReport: number | { id: number } } | [contentReport: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\ModerationController::update
 * @see app/Http/Controllers/Social/ModerationController.php:50
 * @route '/moderation/reports/{contentReport}'
 */
    const updateForm = (args: { contentReport: number | { id: number } } | [contentReport: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ModerationController::update
 * @see app/Http/Controllers/Social/ModerationController.php:50
 * @route '/moderation/reports/{contentReport}'
 */
        updateForm.patch = (args: { contentReport: number | { id: number } } | [contentReport: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
const ModerationController = { index, slamBookSender, update }

export default ModerationController