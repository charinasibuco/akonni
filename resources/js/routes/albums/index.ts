import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../wayfinder'
import photos from './photos'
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
const albums = {
    index: Object.assign(index, index),
store: Object.assign(store, store),
photos: Object.assign(photos, photos),
destroy: Object.assign(destroy, destroy),
}

export default albums