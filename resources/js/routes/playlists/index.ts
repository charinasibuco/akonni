import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../wayfinder'
import tracks from './tracks'
/**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:37
 * @route '/playlists'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/playlists',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:37
 * @route '/playlists'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:37
 * @route '/playlists'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

/**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:136
 * @route '/playlists/{playlist}'
 */
export const destroy = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/playlists/{playlist}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:136
 * @route '/playlists/{playlist}'
 */
destroy.url = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { playlist: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { playlist: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    playlist: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        playlist: typeof args.playlist === 'object'
                ? args.playlist.id
                : args.playlist,
                }

    return destroy.definition.url
            .replace('{playlist}', parsedArgs.playlist.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:136
 * @route '/playlists/{playlist}'
 */
destroy.delete = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})
const playlists = {
    store: Object.assign(store, store),
destroy: Object.assign(destroy, destroy),
tracks: Object.assign(tracks, tracks),
}

export default playlists