import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:219
 * @route '/friendships/{friendship}'
 */
export const destroy = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/friendships/{friendship}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:219
 * @route '/friendships/{friendship}'
 */
destroy.url = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return destroy.definition.url
            .replace('{friendship}', parsedArgs.friendship.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:219
 * @route '/friendships/{friendship}'
 */
destroy.delete = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:219
 * @route '/friendships/{friendship}'
 */
    const destroyForm = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\FriendController::destroy
 * @see app/Http/Controllers/Social/FriendController.php:219
 * @route '/friendships/{friendship}'
 */
        destroyForm.delete = (args: { friendship: number | { id: number } } | [friendship: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const friendships = {
    destroy: Object.assign(destroy, destroy),
}

export default friendships