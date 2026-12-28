import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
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
* @see \App\Http\Controllers\Social\PostController::submission
 * @see app/Http/Controllers/Social/PostController.php:86
 * @route '/posts/submissions/{submission}'
 */
export const submission = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: submission.url(args, options),
    method: 'get',
})

submission.definition = {
    methods: ["get","head"],
    url: '/posts/submissions/{submission}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\PostController::submission
 * @see app/Http/Controllers/Social/PostController.php:86
 * @route '/posts/submissions/{submission}'
 */
submission.url = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { submission: args }
    }


    if (Array.isArray(args)) {
        args = {
                    submission: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        submission: args.submission,
                }

    return submission.definition.url
            .replace('{submission}', parsedArgs.submission.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostController::submission
 * @see app/Http/Controllers/Social/PostController.php:86
 * @route '/posts/submissions/{submission}'
 */
submission.get = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: submission.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\PostController::submission
 * @see app/Http/Controllers/Social/PostController.php:86
 * @route '/posts/submissions/{submission}'
 */
submission.head = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: submission.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\PostController::submission
 * @see app/Http/Controllers/Social/PostController.php:86
 * @route '/posts/submissions/{submission}'
 */
    const submissionForm = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: submission.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\PostController::submission
 * @see app/Http/Controllers/Social/PostController.php:86
 * @route '/posts/submissions/{submission}'
 */
        submissionForm.get = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: submission.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\PostController::submission
 * @see app/Http/Controllers/Social/PostController.php:86
 * @route '/posts/submissions/{submission}'
 */
        submissionForm.head = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: submission.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })

    submission.form = submissionForm
/**
* @see \App\Http\Controllers\Social\PostController::cancelSubmission
 * @see app/Http/Controllers/Social/PostController.php:95
 * @route '/posts/submissions/{submission}/cancel'
 */
export const cancelSubmission = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cancelSubmission.url(args, options),
    method: 'post',
})

cancelSubmission.definition = {
    methods: ["post"],
    url: '/posts/submissions/{submission}/cancel',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PostController::cancelSubmission
 * @see app/Http/Controllers/Social/PostController.php:95
 * @route '/posts/submissions/{submission}/cancel'
 */
cancelSubmission.url = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { submission: args }
    }


    if (Array.isArray(args)) {
        args = {
                    submission: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        submission: args.submission,
                }

    return cancelSubmission.definition.url
            .replace('{submission}', parsedArgs.submission.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostController::cancelSubmission
 * @see app/Http/Controllers/Social/PostController.php:95
 * @route '/posts/submissions/{submission}/cancel'
 */
cancelSubmission.post = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cancelSubmission.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PostController::cancelSubmission
 * @see app/Http/Controllers/Social/PostController.php:95
 * @route '/posts/submissions/{submission}/cancel'
 */
    const cancelSubmissionForm = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: cancelSubmission.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PostController::cancelSubmission
 * @see app/Http/Controllers/Social/PostController.php:95
 * @route '/posts/submissions/{submission}/cancel'
 */
        cancelSubmissionForm.post = (args: { submission: string | number } | [submission: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: cancelSubmission.url(args, options),
            method: 'post',
        })

    cancelSubmission.form = cancelSubmissionForm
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
* @see \App\Http\Controllers\Social\PostController::shoutout
 * @see app/Http/Controllers/Social/PostController.php:108
 * @route '/members/{user}/shoutouts'
 */
export const shoutout = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: shoutout.url(args, options),
    method: 'post',
})

shoutout.definition = {
    methods: ["post"],
    url: '/members/{user}/shoutouts',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\PostController::shoutout
 * @see app/Http/Controllers/Social/PostController.php:108
 * @route '/members/{user}/shoutouts'
 */
shoutout.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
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

    return shoutout.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\PostController::shoutout
 * @see app/Http/Controllers/Social/PostController.php:108
 * @route '/members/{user}/shoutouts'
 */
shoutout.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: shoutout.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\PostController::shoutout
 * @see app/Http/Controllers/Social/PostController.php:108
 * @route '/members/{user}/shoutouts'
 */
    const shoutoutForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: shoutout.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\PostController::shoutout
 * @see app/Http/Controllers/Social/PostController.php:108
 * @route '/members/{user}/shoutouts'
 */
        shoutoutForm.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: shoutout.url(args, options),
            method: 'post',
        })

    shoutout.form = shoutoutForm
const PostController = { store, submission, cancelSubmission, update, destroy, shoutout }

export default PostController