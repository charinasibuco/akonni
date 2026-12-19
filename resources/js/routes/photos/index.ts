import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
export const destroy = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/photos/{profilePhoto}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
destroy.url = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { profilePhoto: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { profilePhoto: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    profilePhoto: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        profilePhoto: typeof args.profilePhoto === 'object'
                ? args.profilePhoto.id
                : args.profilePhoto,
                }

    return destroy.definition.url
            .replace('{profilePhoto}', parsedArgs.profilePhoto.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
destroy.delete = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
    const destroyForm = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
        destroyForm.delete = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const photos = {
    destroy: Object.assign(destroy, destroy),
}

export default photos