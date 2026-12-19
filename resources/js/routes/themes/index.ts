import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
export const show = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/themes/{shareCode}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
show.url = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { shareCode: args }
    }

    
    if (Array.isArray(args)) {
        args = {
                    shareCode: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        shareCode: args.shareCode,
                }

    return show.definition.url
            .replace('{shareCode}', parsedArgs.shareCode.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
show.get = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
show.head = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
    const showForm = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
        showForm.get = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
        showForm.head = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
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
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
export const apply = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: apply.url(args, options),
    method: 'post',
})

apply.definition = {
    methods: ["post"],
    url: '/themes/{shareCode}/apply',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
apply.url = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { shareCode: args }
    }

    
    if (Array.isArray(args)) {
        args = {
                    shareCode: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        shareCode: args.shareCode,
                }

    return apply.definition.url
            .replace('{shareCode}', parsedArgs.shareCode.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
apply.post = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: apply.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
    const applyForm = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: apply.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
        applyForm.post = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: apply.url(args, options),
            method: 'post',
        })
    
    apply.form = applyForm
const themes = {
    show: Object.assign(show, show),
apply: Object.assign(apply, apply),
}

export default themes