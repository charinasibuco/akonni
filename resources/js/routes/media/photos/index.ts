import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\MediaController::show
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
export const show = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/media/photos/{profilePhoto}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::show
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
show.url = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return show.definition.url
            .replace('{profilePhoto}', parsedArgs.profilePhoto.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::show
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
show.get = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::show
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
show.head = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})
const photos = {
    show: Object.assign(show, show),
}

export default photos