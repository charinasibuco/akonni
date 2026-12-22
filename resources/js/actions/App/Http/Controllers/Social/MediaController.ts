import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults, validateParameters } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:64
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
 * @see app/Http/Controllers/Social/MediaController.php:64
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
 * @see app/Http/Controllers/Social/MediaController.php:64
 * @route '/media/profiles/{user}/avatar'
 */
avatar.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: avatar.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:64
 * @route '/media/profiles/{user}/avatar'
 */
avatar.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: avatar.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:64
 * @route '/media/profiles/{user}/avatar'
 */
    const avatarForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: avatar.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:64
 * @route '/media/profiles/{user}/avatar'
 */
        avatarForm.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: avatar.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::avatar
 * @see app/Http/Controllers/Social/MediaController.php:64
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
 * @see app/Http/Controllers/Social/MediaController.php:75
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
 * @see app/Http/Controllers/Social/MediaController.php:75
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
 * @see app/Http/Controllers/Social/MediaController.php:75
 * @route '/media/profiles/{user}/cover'
 */
cover.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: cover.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:75
 * @route '/media/profiles/{user}/cover'
 */
cover.head = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: cover.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:75
 * @route '/media/profiles/{user}/cover'
 */
    const coverForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: cover.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:75
 * @route '/media/profiles/{user}/cover'
 */
        coverForm.get = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: cover.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::cover
 * @see app/Http/Controllers/Social/MediaController.php:75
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
 * @see app/Http/Controllers/Social/MediaController.php:83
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
 * @see app/Http/Controllers/Social/MediaController.php:83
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
 * @see app/Http/Controllers/Social/MediaController.php:83
 * @route '/media/wallpapers/{filename}'
 */
wallpaper.get = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: wallpaper.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:83
 * @route '/media/wallpapers/{filename}'
 */
wallpaper.head = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: wallpaper.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:83
 * @route '/media/wallpapers/{filename}'
 */
    const wallpaperForm = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: wallpaper.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:83
 * @route '/media/wallpapers/{filename}'
 */
        wallpaperForm.get = (args: { filename: string | number } | [filename: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: wallpaper.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::wallpaper
 * @see app/Http/Controllers/Social/MediaController.php:83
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
 * @see app/Http/Controllers/Social/MediaController.php:109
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
 * @see app/Http/Controllers/Social/MediaController.php:109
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
 * @see app/Http/Controllers/Social/MediaController.php:109
 * @route '/media/audio/{playlistTrack}'
 */
audio.get = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: audio.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:109
 * @route '/media/audio/{playlistTrack}'
 */
audio.head = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: audio.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:109
 * @route '/media/audio/{playlistTrack}'
 */
    const audioForm = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: audio.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:109
 * @route '/media/audio/{playlistTrack}'
 */
        audioForm.get = (args: { playlistTrack: number | { id: number } } | [playlistTrack: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: audio.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::audio
 * @see app/Http/Controllers/Social/MediaController.php:109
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
* @see \App\Http\Controllers\Social\MediaController::bulletinImage
 * @see app/Http/Controllers/Social/MediaController.php:22
 * @route '/media/bulletins/{bulletin}/image'
 */
export const bulletinImage = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: bulletinImage.url(args, options),
    method: 'get',
})

bulletinImage.definition = {
    methods: ["get","head"],
    url: '/media/bulletins/{bulletin}/image',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::bulletinImage
 * @see app/Http/Controllers/Social/MediaController.php:22
 * @route '/media/bulletins/{bulletin}/image'
 */
bulletinImage.url = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return bulletinImage.definition.url
            .replace('{bulletin}', parsedArgs.bulletin.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::bulletinImage
 * @see app/Http/Controllers/Social/MediaController.php:22
 * @route '/media/bulletins/{bulletin}/image'
 */
bulletinImage.get = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: bulletinImage.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::bulletinImage
 * @see app/Http/Controllers/Social/MediaController.php:22
 * @route '/media/bulletins/{bulletin}/image'
 */
bulletinImage.head = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: bulletinImage.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::bulletinImage
 * @see app/Http/Controllers/Social/MediaController.php:22
 * @route '/media/bulletins/{bulletin}/image'
 */
    const bulletinImageForm = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: bulletinImage.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::bulletinImage
 * @see app/Http/Controllers/Social/MediaController.php:22
 * @route '/media/bulletins/{bulletin}/image'
 */
        bulletinImageForm.get = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: bulletinImage.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::bulletinImage
 * @see app/Http/Controllers/Social/MediaController.php:22
 * @route '/media/bulletins/{bulletin}/image'
 */
        bulletinImageForm.head = (args: { bulletin: number | { id: number } } | [bulletin: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: bulletinImage.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    bulletinImage.form = bulletinImageForm
/**
* @see \App\Http\Controllers\Social\MediaController::postImage
 * @see app/Http/Controllers/Social/MediaController.php:29
 * @route '/media/posts/{socialPost}/image/{index?}'
 */
export const postImage = (args: { socialPost: number | { id: number }, index?: string | number } | [socialPost: number | { id: number }, index: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: postImage.url(args, options),
    method: 'get',
})

postImage.definition = {
    methods: ["get","head"],
    url: '/media/posts/{socialPost}/image/{index?}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::postImage
 * @see app/Http/Controllers/Social/MediaController.php:29
 * @route '/media/posts/{socialPost}/image/{index?}'
 */
postImage.url = (args: { socialPost: number | { id: number }, index?: string | number } | [socialPost: number | { id: number }, index: string | number ], options?: RouteQueryOptions) => {
    if (Array.isArray(args)) {
        args = {
                    socialPost: args[0],
                    index: args[1],
                }
    }

    args = applyUrlDefaults(args)

    validateParameters(args, [
            "index",
        ])

    const parsedArgs = {
                        socialPost: typeof args.socialPost === 'object'
                ? args.socialPost.id
                : args.socialPost,
                                index: args.index,
                }

    return postImage.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace('{index?}', parsedArgs.index?.toString() ?? '')
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::postImage
 * @see app/Http/Controllers/Social/MediaController.php:29
 * @route '/media/posts/{socialPost}/image/{index?}'
 */
postImage.get = (args: { socialPost: number | { id: number }, index?: string | number } | [socialPost: number | { id: number }, index: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: postImage.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::postImage
 * @see app/Http/Controllers/Social/MediaController.php:29
 * @route '/media/posts/{socialPost}/image/{index?}'
 */
postImage.head = (args: { socialPost: number | { id: number }, index?: string | number } | [socialPost: number | { id: number }, index: string | number ], options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: postImage.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::postImage
 * @see app/Http/Controllers/Social/MediaController.php:29
 * @route '/media/posts/{socialPost}/image/{index?}'
 */
    const postImageForm = (args: { socialPost: number | { id: number }, index?: string | number } | [socialPost: number | { id: number }, index: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: postImage.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::postImage
 * @see app/Http/Controllers/Social/MediaController.php:29
 * @route '/media/posts/{socialPost}/image/{index?}'
 */
        postImageForm.get = (args: { socialPost: number | { id: number }, index?: string | number } | [socialPost: number | { id: number }, index: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: postImage.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::postImage
 * @see app/Http/Controllers/Social/MediaController.php:29
 * @route '/media/posts/{socialPost}/image/{index?}'
 */
        postImageForm.head = (args: { socialPost: number | { id: number }, index?: string | number } | [socialPost: number | { id: number }, index: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: postImage.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    postImage.form = postImageForm
/**
* @see \App\Http\Controllers\Social\MediaController::commentImage
 * @see app/Http/Controllers/Social/MediaController.php:41
 * @route '/media/posts/{socialPost}/comments/{comment}/image'
 */
export const commentImage = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: commentImage.url(args, options),
    method: 'get',
})

commentImage.definition = {
    methods: ["get","head"],
    url: '/media/posts/{socialPost}/comments/{comment}/image',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::commentImage
 * @see app/Http/Controllers/Social/MediaController.php:41
 * @route '/media/posts/{socialPost}/comments/{comment}/image'
 */
commentImage.url = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions) => {
    if (Array.isArray(args)) {
        args = {
                    socialPost: args[0],
                    comment: args[1],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        socialPost: typeof args.socialPost === 'object'
                ? args.socialPost.id
                : args.socialPost,
                                comment: args.comment,
                }

    return commentImage.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace('{comment}', parsedArgs.comment.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::commentImage
 * @see app/Http/Controllers/Social/MediaController.php:41
 * @route '/media/posts/{socialPost}/comments/{comment}/image'
 */
commentImage.get = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: commentImage.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::commentImage
 * @see app/Http/Controllers/Social/MediaController.php:41
 * @route '/media/posts/{socialPost}/comments/{comment}/image'
 */
commentImage.head = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: commentImage.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::commentImage
 * @see app/Http/Controllers/Social/MediaController.php:41
 * @route '/media/posts/{socialPost}/comments/{comment}/image'
 */
    const commentImageForm = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: commentImage.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::commentImage
 * @see app/Http/Controllers/Social/MediaController.php:41
 * @route '/media/posts/{socialPost}/comments/{comment}/image'
 */
        commentImageForm.get = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: commentImage.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::commentImage
 * @see app/Http/Controllers/Social/MediaController.php:41
 * @route '/media/posts/{socialPost}/comments/{comment}/image'
 */
        commentImageForm.head = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: commentImage.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    commentImage.form = commentImageForm
/**
* @see \App\Http\Controllers\Social\MediaController::testimonialImage
 * @see app/Http/Controllers/Social/MediaController.php:48
 * @route '/media/testimonials/{testimonial}/image'
 */
export const testimonialImage = (args: { testimonial: number | { id: number } } | [testimonial: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: testimonialImage.url(args, options),
    method: 'get',
})

testimonialImage.definition = {
    methods: ["get","head"],
    url: '/media/testimonials/{testimonial}/image',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::testimonialImage
 * @see app/Http/Controllers/Social/MediaController.php:48
 * @route '/media/testimonials/{testimonial}/image'
 */
testimonialImage.url = (args: { testimonial: number | { id: number } } | [testimonial: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { testimonial: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { testimonial: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    testimonial: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        testimonial: typeof args.testimonial === 'object'
                ? args.testimonial.id
                : args.testimonial,
                }

    return testimonialImage.definition.url
            .replace('{testimonial}', parsedArgs.testimonial.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::testimonialImage
 * @see app/Http/Controllers/Social/MediaController.php:48
 * @route '/media/testimonials/{testimonial}/image'
 */
testimonialImage.get = (args: { testimonial: number | { id: number } } | [testimonial: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: testimonialImage.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::testimonialImage
 * @see app/Http/Controllers/Social/MediaController.php:48
 * @route '/media/testimonials/{testimonial}/image'
 */
testimonialImage.head = (args: { testimonial: number | { id: number } } | [testimonial: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: testimonialImage.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::testimonialImage
 * @see app/Http/Controllers/Social/MediaController.php:48
 * @route '/media/testimonials/{testimonial}/image'
 */
    const testimonialImageForm = (args: { testimonial: number | { id: number } } | [testimonial: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: testimonialImage.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::testimonialImage
 * @see app/Http/Controllers/Social/MediaController.php:48
 * @route '/media/testimonials/{testimonial}/image'
 */
        testimonialImageForm.get = (args: { testimonial: number | { id: number } } | [testimonial: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: testimonialImage.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::testimonialImage
 * @see app/Http/Controllers/Social/MediaController.php:48
 * @route '/media/testimonials/{testimonial}/image'
 */
        testimonialImageForm.head = (args: { testimonial: number | { id: number } } | [testimonial: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: testimonialImage.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    testimonialImage.form = testimonialImageForm
/**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:118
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
 * @see app/Http/Controllers/Social/MediaController.php:118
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
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
photo.get = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: photo.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
photo.head = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: photo.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
    const photoForm = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: photo.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:118
 * @route '/media/photos/{profilePhoto}'
 */
        photoForm.get = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: photo.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::photo
 * @see app/Http/Controllers/Social/MediaController.php:118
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
/**
* @see \App\Http\Controllers\Social\MediaController::messageAttachment
 * @see app/Http/Controllers/Social/MediaController.php:93
 * @route '/media/messages/{directMessage}/attachment'
 */
export const messageAttachment = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: messageAttachment.url(args, options),
    method: 'get',
})

messageAttachment.definition = {
    methods: ["get","head"],
    url: '/media/messages/{directMessage}/attachment',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\MediaController::messageAttachment
 * @see app/Http/Controllers/Social/MediaController.php:93
 * @route '/media/messages/{directMessage}/attachment'
 */
messageAttachment.url = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { directMessage: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { directMessage: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    directMessage: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        directMessage: typeof args.directMessage === 'object'
                ? args.directMessage.id
                : args.directMessage,
                }

    return messageAttachment.definition.url
            .replace('{directMessage}', parsedArgs.directMessage.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MediaController::messageAttachment
 * @see app/Http/Controllers/Social/MediaController.php:93
 * @route '/media/messages/{directMessage}/attachment'
 */
messageAttachment.get = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: messageAttachment.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\MediaController::messageAttachment
 * @see app/Http/Controllers/Social/MediaController.php:93
 * @route '/media/messages/{directMessage}/attachment'
 */
messageAttachment.head = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: messageAttachment.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\MediaController::messageAttachment
 * @see app/Http/Controllers/Social/MediaController.php:93
 * @route '/media/messages/{directMessage}/attachment'
 */
    const messageAttachmentForm = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: messageAttachment.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\MediaController::messageAttachment
 * @see app/Http/Controllers/Social/MediaController.php:93
 * @route '/media/messages/{directMessage}/attachment'
 */
        messageAttachmentForm.get = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: messageAttachment.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\MediaController::messageAttachment
 * @see app/Http/Controllers/Social/MediaController.php:93
 * @route '/media/messages/{directMessage}/attachment'
 */
        messageAttachmentForm.head = (args: { directMessage: number | { id: number } } | [directMessage: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: messageAttachment.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    messageAttachment.form = messageAttachmentForm
const MediaController = { avatar, cover, wallpaper, audio, bulletinImage, postImage, commentImage, testimonialImage, photo, messageAttachment }

export default MediaController