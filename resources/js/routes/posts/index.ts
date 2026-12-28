import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
import comments from './comments'
import submissions from './submissions'
/**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactors
 * @see app/Http/Controllers/Social/PostDiscussionController.php:18
 * @route '/posts/{socialPost}/reactions'
 */
export const reactors = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: reactors.url(args, options),
    method: 'get',
})

reactors.definition = {
    methods: ["get","head"],
    url: '/posts/{socialPost}/reactions',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactors
 * @see app/Http/Controllers/Social/PostDiscussionController.php:18
 * @route '/posts/{socialPost}/reactions'
 */
reactors.url = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { socialPost: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { socialPost: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    socialPost: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        socialPost: typeof args.socialPost === 'object'
                ? args.socialPost.id
                : args.socialPost,
                }

    return reactors.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactors
 * @see app/Http/Controllers/Social/PostDiscussionController.php:18
 * @route '/posts/{socialPost}/reactions'
 */
reactors.get = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: reactors.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactors
 * @see app/Http/Controllers/Social/PostDiscussionController.php:18
 * @route '/posts/{socialPost}/reactions'
 */
reactors.head = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: reactors.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactors
 * @see app/Http/Controllers/Social/PostDiscussionController.php:18
 * @route '/posts/{socialPost}/reactions'
 */
    const reactorsForm = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: reactors.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactors
 * @see app/Http/Controllers/Social/PostDiscussionController.php:18
 * @route '/posts/{socialPost}/reactions'
 */
        reactorsForm.get = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: reactors.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactors
 * @see app/Http/Controllers/Social/PostDiscussionController.php:18
 * @route '/posts/{socialPost}/reactions'
 */
        reactorsForm.head = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: reactors.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    reactors.form = reactorsForm
/**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:24
 * @route '/posts'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/posts',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:24
 * @route '/posts'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:24
 * @route '/posts'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:24
 * @route '/posts'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PostController::store
 * @see app/Http/Controllers/Social/PostController.php:24
 * @route '/posts'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Http\Controllers\Social\PostController::update
 * @see app/Http/Controllers/Social/PostController.php:136
 * @route '/posts/{socialPost}'
 */
export const update = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/posts/{socialPost}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\PostController::update
 * @see app/Http/Controllers/Social/PostController.php:136
 * @route '/posts/{socialPost}'
 */
update.url = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { socialPost: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { socialPost: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    socialPost: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        socialPost: typeof args.socialPost === 'object'
                ? args.socialPost.id
                : args.socialPost,
                }

    return update.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostController::update
 * @see app/Http/Controllers/Social/PostController.php:136
 * @route '/posts/{socialPost}'
 */
update.patch = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\PostController::update
 * @see app/Http/Controllers/Social/PostController.php:136
 * @route '/posts/{socialPost}'
 */
    const updateForm = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PostController::update
 * @see app/Http/Controllers/Social/PostController.php:136
 * @route '/posts/{socialPost}'
 */
        updateForm.patch = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
/**
* @see \App\Http\Controllers\Social\PostController::destroy
 * @see app/Http/Controllers/Social/PostController.php:216
 * @route '/posts/{socialPost}'
 */
export const destroy = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/posts/{socialPost}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\PostController::destroy
 * @see app/Http/Controllers/Social/PostController.php:216
 * @route '/posts/{socialPost}'
 */
destroy.url = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { socialPost: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { socialPost: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    socialPost: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        socialPost: typeof args.socialPost === 'object'
                ? args.socialPost.id
                : args.socialPost,
                }

    return destroy.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostController::destroy
 * @see app/Http/Controllers/Social/PostController.php:216
 * @route '/posts/{socialPost}'
 */
destroy.delete = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\PostController::destroy
 * @see app/Http/Controllers/Social/PostController.php:216
 * @route '/posts/{socialPost}'
 */
    const destroyForm = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PostController::destroy
 * @see app/Http/Controllers/Social/PostController.php:216
 * @route '/posts/{socialPost}'
 */
        destroyForm.delete = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Http\Controllers\Social\PostDiscussionController::react
 * @see app/Http/Controllers/Social/PostDiscussionController.php:31
 * @route '/posts/{socialPost}/reaction'
 */
export const react = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: react.url(args, options),
    method: 'post',
})

react.definition = {
    methods: ["post"],
    url: '/posts/{socialPost}/reaction',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::react
 * @see app/Http/Controllers/Social/PostDiscussionController.php:31
 * @route '/posts/{socialPost}/reaction'
 */
react.url = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { socialPost: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { socialPost: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    socialPost: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        socialPost: typeof args.socialPost === 'object'
                ? args.socialPost.id
                : args.socialPost,
                }

    return react.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::react
 * @see app/Http/Controllers/Social/PostDiscussionController.php:31
 * @route '/posts/{socialPost}/reaction'
 */
react.post = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: react.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PostDiscussionController::react
 * @see app/Http/Controllers/Social/PostDiscussionController.php:31
 * @route '/posts/{socialPost}/reaction'
 */
    const reactForm = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: react.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PostDiscussionController::react
 * @see app/Http/Controllers/Social/PostDiscussionController.php:31
 * @route '/posts/{socialPost}/reaction'
 */
        reactForm.post = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: react.url(args, options),
            method: 'post',
        })
    
    react.form = reactForm
const posts = {
    comments: Object.assign(comments, comments),
reactors: Object.assign(reactors, reactors),
store: Object.assign(store, store),
submissions: Object.assign(submissions, submissions),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
react: Object.assign(react, react),
}

export default posts