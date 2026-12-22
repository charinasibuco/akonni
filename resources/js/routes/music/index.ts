import { queryParams, type RouteQueryOptions, type RouteDefinition } from './../../wayfinder'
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
* @see \App\Http\Controllers\Social\MusicController::tracks
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
export const tracks = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: tracks.url(options),
    method: 'post',
})

tracks.definition = {
    methods: ["post"],
    url: '/music/tracks',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\MusicController::tracks
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
tracks.url = (options?: RouteQueryOptions) => {
    return tracks.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\MusicController::tracks
 * @see app/Http/Controllers/Social/MusicController.php:82
 * @route '/music/tracks'
 */
tracks.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: tracks.url(options),
    method: 'post',
})
const music = {
    index: Object.assign(index, index),
soundtrack: Object.assign(soundtrack, soundtrack),
tracks: Object.assign(tracks, tracks),
}

export default music