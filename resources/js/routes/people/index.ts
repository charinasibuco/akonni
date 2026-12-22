import { queryParams, type RouteQueryOptions, type RouteDefinition } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
export const search = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: search.url(options),
    method: 'get',
})

search.definition = {
    methods: ["get","head"],
    url: '/people/search',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
search.url = (options?: RouteQueryOptions) => {
    return search.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
search.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: search.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\FriendController::search
 * @see app/Http/Controllers/Social/FriendController.php:30
 * @route '/people/search'
 */
search.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: search.url(options),
    method: 'head',
})
const people = {
    search: Object.assign(search, search),
}

export default people