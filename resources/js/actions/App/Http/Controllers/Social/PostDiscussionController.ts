import { queryParams, type RouteQueryOptions, type RouteDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\PostDiscussionController::index
 * @see app/Http/Controllers/Social/PostDiscussionController.php:78
 * @route '/posts/{socialPost}/comments'
 */
export const index = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(args, options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/posts/{socialPost}/comments',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::index
 * @see app/Http/Controllers/Social/PostDiscussionController.php:78
 * @route '/posts/{socialPost}/comments'
 */
index.url = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return index.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::index
 * @see app/Http/Controllers/Social/PostDiscussionController.php:78
 * @route '/posts/{socialPost}/comments'
 */
index.get = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\PostDiscussionController::index
 * @see app/Http/Controllers/Social/PostDiscussionController.php:78
 * @route '/posts/{socialPost}/comments'
 */
index.head = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(args, options),
    method: 'head',
})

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
* @see \App\Http\Controllers\Social\PostDiscussionController::reactToComment
 * @see app/Http/Controllers/Social/PostDiscussionController.php:54
 * @route '/posts/{socialPost}/comments/{comment}/reaction'
 */
export const reactToComment = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: reactToComment.url(args, options),
    method: 'post',
})

reactToComment.definition = {
    methods: ["post"],
    url: '/posts/{socialPost}/comments/{comment}/reaction',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactToComment
 * @see app/Http/Controllers/Social/PostDiscussionController.php:54
 * @route '/posts/{socialPost}/comments/{comment}/reaction'
 */
reactToComment.url = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions) => {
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

    return reactToComment.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace('{comment}', parsedArgs.comment.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::reactToComment
 * @see app/Http/Controllers/Social/PostDiscussionController.php:54
 * @route '/posts/{socialPost}/comments/{comment}/reaction'
 */
reactToComment.post = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: reactToComment.url(args, options),
    method: 'post',
})

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::store
 * @see app/Http/Controllers/Social/PostDiscussionController.php:89
 * @route '/posts/{socialPost}/comments'
 */
export const store = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/posts/{socialPost}/comments',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::store
 * @see app/Http/Controllers/Social/PostDiscussionController.php:89
 * @route '/posts/{socialPost}/comments'
 */
store.url = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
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

    return store.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::store
 * @see app/Http/Controllers/Social/PostDiscussionController.php:89
 * @route '/posts/{socialPost}/comments'
 */
store.post = (args: { socialPost: number | { id: number } } | [socialPost: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::update
 * @see app/Http/Controllers/Social/PostDiscussionController.php:119
 * @route '/posts/{socialPost}/comments/{comment}'
 */
export const update = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/posts/{socialPost}/comments/{comment}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::update
 * @see app/Http/Controllers/Social/PostDiscussionController.php:119
 * @route '/posts/{socialPost}/comments/{comment}'
 */
update.url = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions) => {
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

    return update.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace('{comment}', parsedArgs.comment.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::update
 * @see app/Http/Controllers/Social/PostDiscussionController.php:119
 * @route '/posts/{socialPost}/comments/{comment}'
 */
update.patch = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::destroy
 * @see app/Http/Controllers/Social/PostDiscussionController.php:131
 * @route '/posts/{socialPost}/comments/{comment}'
 */
export const destroy = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/posts/{socialPost}/comments/{comment}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::destroy
 * @see app/Http/Controllers/Social/PostDiscussionController.php:131
 * @route '/posts/{socialPost}/comments/{comment}'
 */
destroy.url = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions) => {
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

    return destroy.definition.url
            .replace('{socialPost}', parsedArgs.socialPost.toString())
            .replace('{comment}', parsedArgs.comment.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostDiscussionController::destroy
 * @see app/Http/Controllers/Social/PostDiscussionController.php:131
 * @route '/posts/{socialPost}/comments/{comment}'
 */
destroy.delete = (args: { socialPost: number | { id: number }, comment: string | number } | [socialPost: number | { id: number }, comment: string | number ], options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})
const PostDiscussionController = { index, reactors, react, reactToComment, store, update, destroy }

export default PostDiscussionController