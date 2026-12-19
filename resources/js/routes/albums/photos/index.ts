import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
export const store = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/albums/{photoAlbum}/photos',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
store.url = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return store.definition.url
            .replace('{photoAlbum}', parsedArgs.photoAlbum.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
store.post = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
    const storeForm = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PhotoAlbumController::store
 * @see app/Http/Controllers/Social/PhotoAlbumController.php:53
 * @route '/albums/{photoAlbum}/photos'
 */
        storeForm.post = (args: { photoAlbum: number | { id: number } } | [photoAlbum: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(args, options),
            method: 'post',
        })
    
    store.form = storeForm
const photos = {
    store: Object.assign(store, store),
}

export default photos