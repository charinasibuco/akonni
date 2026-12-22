import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\BulletinController::store
 * @see app/Http/Controllers/Social/BulletinController.php:15
 * @route '/bulletins'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/bulletins',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\BulletinController::store
 * @see app/Http/Controllers/Social/BulletinController.php:15
 * @route '/bulletins'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\BulletinController::store
 * @see app/Http/Controllers/Social/BulletinController.php:15
 * @route '/bulletins'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

/**
* @see \App\Http\Controllers\Social\BulletinController::update
 * @see app/Http/Controllers/Social/BulletinController.php:27
 * @route '/bulletins/{bulletin}'
 */
export const update = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/bulletins/{bulletin}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\BulletinController::update
 * @see app/Http/Controllers/Social/BulletinController.php:27
 * @route '/bulletins/{bulletin}'
 */
update.url = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { bulletin: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { bulletin: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    bulletin: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        bulletin: typeof args.bulletin === 'object'
                ? args.bulletin.id
                : args.bulletin,
                }

    return update.definition.url
            .replace('{bulletin}', parsedArgs.bulletin.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\BulletinController::update
 * @see app/Http/Controllers/Social/BulletinController.php:27
 * @route '/bulletins/{bulletin}'
 */
update.patch = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

/**
* @see \App\Http\Controllers\Social\BulletinController::destroy
 * @see app/Http/Controllers/Social/BulletinController.php:64
 * @route '/bulletins/{bulletin}'
 */
export const destroy = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/bulletins/{bulletin}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\BulletinController::destroy
 * @see app/Http/Controllers/Social/BulletinController.php:64
 * @route '/bulletins/{bulletin}'
 */
destroy.url = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { bulletin: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { bulletin: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    bulletin: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        bulletin: typeof args.bulletin === 'object'
                ? args.bulletin.id
                : args.bulletin,
                }

    return destroy.definition.url
            .replace('{bulletin}', parsedArgs.bulletin.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\BulletinController::destroy
 * @see app/Http/Controllers/Social/BulletinController.php:64
 * @route '/bulletins/{bulletin}'
 */
destroy.delete = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})
const bulletins = {
    store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
}

export default bulletins