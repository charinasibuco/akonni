import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::index
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:17
 * @route '/albums'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/albums',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::index
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:17
 * @route '/albums'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::index
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:17
 * @route '/albums'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::index
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:17
 * @route '/albums'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::index
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:17
 * @route '/albums'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::index
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:17
 * @route '/albums'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::index
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:17
 * @route '/albums'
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
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:40
 * @route '/albums'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/albums',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:40
 * @route '/albums'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:40
 * @route '/albums'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:40
 * @route '/albums'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:40
 * @route '/albums'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::storePhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
export const storePhoto = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storePhoto.url(args, options),
    method: 'post',
})

storePhoto.definition = {
    methods: ["post"],
    url: '/albums/{photoAlbum}/photos',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::storePhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
storePhoto.url = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { photoAlbum: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { photoAlbum: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    photoAlbum: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        photoAlbum: typeof args.photoAlbum === 'object'
                ? args.photoAlbum.id
                : args.photoAlbum,
                }

    return storePhoto.definition.url
            .replace('{photoAlbum}', parsedArgs.photoAlbum.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::storePhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
storePhoto.post = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: storePhoto.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::storePhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
    const storePhotoForm = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: storePhoto.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::storePhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
        storePhotoForm.post = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: storePhoto.url(args, options),
            method: 'post',
        })
    
    storePhoto.form = storePhotoForm
/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:85
 * @route '/albums/{photoAlbum}'
 */
export const destroy = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/albums/{photoAlbum}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:85
 * @route '/albums/{photoAlbum}'
 */
destroy.url = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { photoAlbum: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { photoAlbum: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    photoAlbum: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        photoAlbum: typeof args.photoAlbum === 'object'
                ? args.photoAlbum.id
                : args.photoAlbum,
                }

    return destroy.definition.url
            .replace('{photoAlbum}', parsedArgs.photoAlbum.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:85
 * @route '/albums/{photoAlbum}'
 */
destroy.delete = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroy
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:85
 * @route '/albums/{photoAlbum}'
 */
    const destroyForm = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:85
 * @route '/albums/{photoAlbum}'
 */
        destroyForm.delete = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroyPhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
export const destroyPhoto = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyPhoto.url(args, options),
    method: 'delete',
})

destroyPhoto.definition = {
    methods: ["delete"],
    url: '/photos/{profilePhoto}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroyPhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
destroyPhoto.url = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return destroyPhoto.definition.url
            .replace('{profilePhoto}', parsedArgs.profilePhoto.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroyPhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
destroyPhoto.delete = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroyPhoto.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroyPhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
    const destroyPhotoForm = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroyPhoto.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::destroyPhoto
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:97
 * @route '/photos/{profilePhoto}'
 */
        destroyPhotoForm.delete = (args: { profilePhoto: number | { id: number } } | [profilePhoto: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroyPhoto.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroyPhoto.form = destroyPhotoForm
const PhotoAlbumController = { index, store, storePhoto, destroy, destroyPhoto }

export default PhotoAlbumController