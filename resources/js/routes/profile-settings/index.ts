import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::avatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
export const avatar = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: avatar.url(options),
    method: 'post',
})

avatar.definition = {
    methods: ["post"],
    url: '/profile/avatar',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::avatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
avatar.url = (options?: RouteQueryOptions) => {
    return avatar.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::avatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
avatar.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: avatar.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::avatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
    const avatarForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: avatar.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::avatar
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:34
 * @route '/profile/avatar'
 */
        avatarForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: avatar.url(options),
            method: 'post',
        })
    
    avatar.form = avatarForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::visitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
export const visitSharing = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: visitSharing.url(options),
    method: 'patch',
})

visitSharing.definition = {
    methods: ["patch"],
    url: '/profile/visit-sharing',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::visitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
visitSharing.url = (options?: RouteQueryOptions) => {
    return visitSharing.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::visitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
visitSharing.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: visitSharing.url(options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::visitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
    const visitSharingForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: visitSharing.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::visitSharing
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:22
 * @route '/profile/visit-sharing'
 */
        visitSharingForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: visitSharing.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    visitSharing.form = visitSharingForm
/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::about
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
export const about = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: about.url(options),
    method: 'patch',
})

about.definition = {
    methods: ["patch"],
    url: '/profile/about',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::about
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
about.url = (options?: RouteQueryOptions) => {
    return about.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ProfileSettingsController::about
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
about.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: about.url(options),
    method: 'patch',
})

    /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::about
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
    const aboutForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: about.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ProfileSettingsController::about
 * @see app/Http/Controllers/Social/ProfileSettingsController.php:113
 * @route '/profile/about'
 */
        aboutForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: about.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    about.form = aboutForm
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
const profileSettings = {
    avatar: Object.assign(avatar, avatar),
visitSharing: Object.assign(visitSharing, visitSharing),
about: Object.assign(about, about),
edit: Object.assign(edit, edit),
update: Object.assign(update, update),
}

export default profileSettings