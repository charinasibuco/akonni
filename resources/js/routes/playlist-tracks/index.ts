import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
export const destroy = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/playlist-tracks/{playlistTrack}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
destroy.url = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { playlistTrack: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { playlistTrack: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    playlistTrack: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        playlistTrack: typeof args.playlistTrack === 'object'
                ? args.playlistTrack.id
                : args.playlistTrack,
                }

    return destroy.definition.url
            .replace('{playlistTrack}', parsedArgs.playlistTrack.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
destroy.delete = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})
const playlistTracks = {
    destroy: Object.assign(destroy, destroy),
}

export default playlistTracks