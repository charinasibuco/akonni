import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateCover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
export const updateCover = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: updateCover.url(args, options),
    method: 'post',
})

updateCover.definition = {
    methods: ["post"],
    url: '/members/{user}/cover',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateCover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
updateCover.url = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions) => {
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

    return updateCover.definition.url
            .replace('{user}', parsedArgs.user.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateCover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
updateCover.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: updateCover.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateCover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
    const updateCoverForm = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: updateCover.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateCover
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:50
 * @route '/members/{user}/cover'
 */
        updateCoverForm.post = (args: { user: string | { username: string } } | [user: string | { username: string } ] | string | { username: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: updateCover.url(args, options),
            method: 'post',
        })
    
    updateCover.form = updateCoverForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAvatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
export const updateAvatar = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: updateAvatar.url(options),
    method: 'post',
})

updateAvatar.definition = {
    methods: ["post"],
    url: '/profile/avatar',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAvatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
updateAvatar.url = (options?: RouteQueryOptions) => {
    return updateAvatar.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAvatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
updateAvatar.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: updateAvatar.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAvatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
    const updateAvatarForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: updateAvatar.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAvatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
        updateAvatarForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: updateAvatar.url(options),
            method: 'post',
        })
    
    updateAvatar.form = updateAvatarForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateVisitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
export const updateVisitSharing = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateVisitSharing.url(options),
    method: 'patch',
})

updateVisitSharing.definition = {
    methods: ["patch"],
    url: '/profile/visit-sharing',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateVisitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
updateVisitSharing.url = (options?: RouteQueryOptions) => {
    return updateVisitSharing.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateVisitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
updateVisitSharing.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateVisitSharing.url(options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateVisitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
    const updateVisitSharingForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: updateVisitSharing.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateVisitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
        updateVisitSharingForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: updateVisitSharing.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    updateVisitSharing.form = updateVisitSharingForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAbout
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
export const updateAbout = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateAbout.url(options),
    method: 'patch',
})

updateAbout.definition = {
    methods: ["patch"],
    url: '/profile/about',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAbout
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
updateAbout.url = (options?: RouteQueryOptions) => {
    return updateAbout.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAbout
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
updateAbout.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: updateAbout.url(options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAbout
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
    const updateAboutForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: updateAbout.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::updateAbout
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
        updateAboutForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: updateAbout.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    updateAbout.form = updateAboutForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::edit
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:93
 * @route '/profile/settings'
 */
export const edit = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(options),
    method: 'get',
})

edit.definition = {
    methods: ["get","head"],
    url: '/profile/settings',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::edit
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:93
 * @route '/profile/settings'
 */
edit.url = (options?: RouteQueryOptions) => {
    return edit.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::edit
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:93
 * @route '/profile/settings'
 */
edit.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::edit
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:93
 * @route '/profile/settings'
 */
edit.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: edit.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::edit
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:93
 * @route '/profile/settings'
 */
    const editForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: edit.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::edit
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:93
 * @route '/profile/settings'
 */
        editForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: edit.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::edit
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:93
 * @route '/profile/settings'
 */
        editForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: edit.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    edit.form = editForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::update
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:123
 * @route '/profile/settings'
 */
export const update = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: update.url(options),
    method: 'post',
})

update.definition = {
    methods: ["post"],
    url: '/profile/settings',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::update
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:123
 * @route '/profile/settings'
 */
update.url = (options?: RouteQueryOptions) => {
    return update.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::update
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:123
 * @route '/profile/settings'
 */
update.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: update.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::update
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:123
 * @route '/profile/settings'
 */
    const updateForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::update
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:123
 * @route '/profile/settings'
 */
        updateForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(options),
            method: 'post',
        })
    
    update.form = updateForm
const ProfileSettingsController = { updateCover, updateAvatar, updateVisitSharing, updateAbout, edit, update }

export default ProfileSettingsController