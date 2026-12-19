import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:31
 * @route '/members/{user}/shoutouts'
 */
export const store = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/members/{user}/shoutouts',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:31
 * @route '/members/{user}/shoutouts'
 */
store.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { user: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'username' in args) {
            args = { user: args.username }
        }
    
    if (Array.isArray(args)) {
        args = {
                    user: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        user: typeof args.user === 'object'
                ? args.user.username
                : args.user,
                }

    return store.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:31
 * @route '/members/{user}/shoutouts'
 */
store.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:31
 * @route '/members/{user}/shoutouts'
 */
    const storeForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:31
 * @route '/members/{user}/shoutouts'
 */
        storeForm.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(args, options),
            method: 'post',
        })
    
    store.form = storeForm
const shoutouts = {
    store: Object.assign(store, store),
}

export default shoutouts