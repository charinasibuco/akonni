import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
export const store = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/playlists/{playlist}/tracks',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
store.url = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return store.definition.url
            .replace('{playlist}', parsedArgs.playlist.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
store.post = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
    const storeForm = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
        storeForm.post = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(args, options),
            method: 'post',
        })
    
    store.form = storeForm
const tracks = {
    store: Object.assign(store, store),
}

export default tracks