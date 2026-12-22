import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\MusicController::index
 * @see app/Http/Controllers/Social/MusicController.php:24
 * @route '/music'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/music',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MusicController::index
 * @see app/Http/Controllers/Social/MusicController.php:24
 * @route '/music'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::index
 * @see app/Http/Controllers/Social/MusicController.php:24
 * @route '/music'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MusicController::index
 * @see app/Http/Controllers/Social/MusicController.php:24
 * @route '/music'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MusicController::index
 * @see app/Http/Controllers/Social/MusicController.php:24
 * @route '/music'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::index
 * @see app/Http/Controllers/Social/MusicController.php:24
 * @route '/music'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MusicController::index
 * @see app/Http/Controllers/Social/MusicController.php:24
 * @route '/music'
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
* @see \App\Http\Controllers\Social\MusicController::soundtrack
 * @see app/Http/Controllers/Social/MusicController.php:50
 * @route '/music/soundtrack'
 */
export const soundtrack = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: soundtrack.url(options),
    method: 'post',
})

soundtrack.definition = {
    methods: ["post"],
    url: '/music/soundtrack',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MusicController::soundtrack
 * @see app/Http/Controllers/Social/MusicController.php:50
 * @route '/music/soundtrack'
 */
soundtrack.url = (options?: RouteQueryOptions) => {
    return soundtrack.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::soundtrack
 * @see app/Http/Controllers/Social/MusicController.php:50
 * @route '/music/soundtrack'
 */
soundtrack.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: soundtrack.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\MusicController::soundtrack
 * @see app/Http/Controllers/Social/MusicController.php:50
 * @route '/music/soundtrack'
 */
    const soundtrackForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: soundtrack.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::soundtrack
 * @see app/Http/Controllers/Social/MusicController.php:50
 * @route '/music/soundtrack'
 */
        soundtrackForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: soundtrack.url(options),
            method: 'post',
        })
    
    soundtrack.form = soundtrackForm
/**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
const storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.url(options),
    method: 'post',
})

storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.definition = {
    methods: ["post"],
    url: '/music/tracks',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.url = (options?: RouteQueryOptions) => {
    return storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
    const storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68fForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
        storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68fForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.url(options),
            method: 'post',
        })
    
    storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f.form = storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68fForm
    /**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
const storeTrackf9210ccaad4fceef66e8884c30084246 = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTrackf9210ccaad4fceef66e8884c30084246.url(args, options),
    method: 'post',
})

storeTrackf9210ccaad4fceef66e8884c30084246.definition = {
    methods: ["post"],
    url: '/playlists/{playlist}/tracks',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
storeTrackf9210ccaad4fceef66e8884c30084246.url = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return storeTrackf9210ccaad4fceef66e8884c30084246.definition.url
            .replace('{playlist}', parsedArgs.playlist.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
storeTrackf9210ccaad4fceef66e8884c30084246.post = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storeTrackf9210ccaad4fceef66e8884c30084246.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
    const storeTrackf9210ccaad4fceef66e8884c30084246Form = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: storeTrackf9210ccaad4fceef66e8884c30084246.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::storeTrack
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/playlists/{playlist}/tracks'
 */
        storeTrackf9210ccaad4fceef66e8884c30084246Form.post = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: storeTrackf9210ccaad4fceef66e8884c30084246.url(args, options),
            method: 'post',
        })
    
    storeTrackf9210ccaad4fceef66e8884c30084246.form = storeTrackf9210ccaad4fceef66e8884c30084246Form

/**
* Multiple routes resolve to \App\Http\Controllers\Social\MusicController::storeTrack, so this export is a
* dictionary keyed by URI rather than a callable, with the verbs prefixed where two routes share a URI.
* Call a specific route with `storeTrack['<key>'](...)`, or import the route by name from your
* generated `routes/` directory.
*/
export const storeTrack = {
    '/music/tracks': storeTrackbcb1bb5e7ede44b5bcbd53d5bb63a68f,
    '/playlists/{playlist}/tracks': storeTrackf9210ccaad4fceef66e8884c30084246,
}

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
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:37
 * @route '/playlists'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::store
 * @see app/Http/Controllers/Social/MusicController.php:37
 * @route '/playlists'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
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

    /**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:136
 * @route '/playlists/{playlist}'
 */
    const destroyForm = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::destroy
 * @see app/Http/Controllers/Social/MusicController.php:136
 * @route '/playlists/{playlist}'
 */
        destroyForm.delete = (args: { playlist: number | { id: number } } | [playlist: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
/**
* @see \App\Http\Controllers\Social\MusicController::destroyTrack
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
export const destroyTrack = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyTrack.url(args, options),
    method: 'delete',
})

destroyTrack.definition = {
    methods: ["delete"],
    url: '/playlist-tracks/{playlistTrack}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\MusicController::destroyTrack
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
destroyTrack.url = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return destroyTrack.definition.url
            .replace('{playlistTrack}', parsedArgs.playlistTrack.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::destroyTrack
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
destroyTrack.delete = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyTrack.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\MusicController::destroyTrack
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
    const destroyTrackForm = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroyTrack.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\MusicController::destroyTrack
 * @see app/Http/Controllers/Social/MusicController.php:150
 * @route '/playlist-tracks/{playlistTrack}'
 */
        destroyTrackForm.delete = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroyTrack.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroyTrack.form = destroyTrackForm
const MusicController = { index, soundtrack, storeTrack, store, destroy, destroyTrack }

export default MusicController