import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:17
 * @route '/media/profiles/{user}/avatar'
 */
export const avatar = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: avatar.url(args, options),
    method: 'get',
})

avatar.definition = {
    methods: ["get","head"],
    url: '/media/profiles/{user}/avatar',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:17
 * @route '/media/profiles/{user}/avatar'
 */
avatar.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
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

    return avatar.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:17
 * @route '/media/profiles/{user}/avatar'
 */
avatar.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: avatar.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:17
 * @route '/media/profiles/{user}/avatar'
 */
avatar.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: avatar.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:17
 * @route '/media/profiles/{user}/avatar'
 */
    const avatarForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: avatar.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:17
 * @route '/media/profiles/{user}/avatar'
 */
        avatarForm.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: avatar.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:17
 * @route '/media/profiles/{user}/avatar'
 */
        avatarForm.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: avatar.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    avatar.form = avatarForm
/**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:24
 * @route '/media/profiles/{user}/cover'
 */
export const cover = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: cover.url(args, options),
    method: 'get',
})

cover.definition = {
    methods: ["get","head"],
    url: '/media/profiles/{user}/cover',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:24
 * @route '/media/profiles/{user}/cover'
 */
cover.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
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

    return cover.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:24
 * @route '/media/profiles/{user}/cover'
 */
cover.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: cover.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:24
 * @route '/media/profiles/{user}/cover'
 */
cover.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: cover.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:24
 * @route '/media/profiles/{user}/cover'
 */
    const coverForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: cover.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:24
 * @route '/media/profiles/{user}/cover'
 */
        coverForm.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: cover.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:24
 * @route '/media/profiles/{user}/cover'
 */
        coverForm.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: cover.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    cover.form = coverForm
/**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:32
 * @route '/media/wallpapers/{filename}'
 */
export const wallpaper = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: wallpaper.url(args, options),
    method: 'get',
})

wallpaper.definition = {
    methods: ["get","head"],
    url: '/media/wallpapers/{filename}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:32
 * @route '/media/wallpapers/{filename}'
 */
wallpaper.url = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { filename: args }
    }

    
    if (Array.isArray(args)) {
        args = {
                    filename: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        filename: args.filename,
                }

    return wallpaper.definition.url
            .replace('{filename}', parsedArgs.filename.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:32
 * @route '/media/wallpapers/{filename}'
 */
wallpaper.get = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: wallpaper.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:32
 * @route '/media/wallpapers/{filename}'
 */
wallpaper.head = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: wallpaper.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:32
 * @route '/media/wallpapers/{filename}'
 */
    const wallpaperForm = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: wallpaper.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:32
 * @route '/media/wallpapers/{filename}'
 */
        wallpaperForm.get = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: wallpaper.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:32
 * @route '/media/wallpapers/{filename}'
 */
        wallpaperForm.head = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: wallpaper.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    wallpaper.form = wallpaperForm
/**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:42
 * @route '/media/audio/{playlistTrack}'
 */
export const audio = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: audio.url(args, options),
    method: 'get',
})

audio.definition = {
    methods: ["get","head"],
    url: '/media/audio/{playlistTrack}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:42
 * @route '/media/audio/{playlistTrack}'
 */
audio.url = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return audio.definition.url
            .replace('{playlistTrack}', parsedArgs.playlistTrack.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:42
 * @route '/media/audio/{playlistTrack}'
 */
audio.get = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: audio.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:42
 * @route '/media/audio/{playlistTrack}'
 */
audio.head = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: audio.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:42
 * @route '/media/audio/{playlistTrack}'
 */
    const audioForm = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: audio.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:42
 * @route '/media/audio/{playlistTrack}'
 */
        audioForm.get = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: audio.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:42
 * @route '/media/audio/{playlistTrack}'
 */
        audioForm.head = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: audio.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    audio.form = audioForm
/**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:51
 * @route '/media/photos/{profilePhoto}'
 */
export const photo = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: photo.url(args, options),
    method: 'get',
})

photo.definition = {
    methods: ["get","head"],
    url: '/media/photos/{profilePhoto}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:51
 * @route '/media/photos/{profilePhoto}'
 */
photo.url = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return photo.definition.url
            .replace('{profilePhoto}', parsedArgs.profilePhoto.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:51
 * @route '/media/photos/{profilePhoto}'
 */
photo.get = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: photo.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:51
 * @route '/media/photos/{profilePhoto}'
 */
photo.head = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: photo.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:51
 * @route '/media/photos/{profilePhoto}'
 */
    const photoForm = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: photo.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:51
 * @route '/media/photos/{profilePhoto}'
 */
        photoForm.get = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: photo.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:51
 * @route '/media/photos/{profilePhoto}'
 */
        photoForm.head = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: photo.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    photo.form = photoForm
const MediaController = { avatar, cover, wallpaper, audio, photo }

export default MediaController