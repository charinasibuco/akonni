import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
import presets from './presets'
/**
* @see \App\Http\Controllers\Social\ThemeController::edit
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
export const edit = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(options),
    method: 'get',
})

edit.definition = {
    methods: ["get","head"],
    url: '/profile/customize',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::edit
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
edit.url = (options?: RouteQueryOptions) => {
    return edit.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::edit
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
edit.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ThemeController::edit
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
edit.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: edit.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::edit
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
    const editForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: edit.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::edit
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
        editForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: edit.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ThemeController::edit
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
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
* @see \App\Http\Controllers\Social\ThemeController::store
 * @see app/Http/Controllers/Social/ThemeController.php:34
 * @route '/profile/themes'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/profile/themes',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::store
 * @see app/Http/Controllers/Social/ThemeController.php:34
 * @route '/profile/themes'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::store
 * @see app/Http/Controllers/Social/ThemeController.php:34
 * @route '/profile/themes'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::store
 * @see app/Http/Controllers/Social/ThemeController.php:34
 * @route '/profile/themes'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::store
 * @see app/Http/Controllers/Social/ThemeController.php:34
 * @route '/profile/themes'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Http\Controllers\Social\ThemeController::reset
 * @see app/Http/Controllers/Social/ThemeController.php:133
 * @route '/profile/themes/reset'
 */
export const reset = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: reset.url(options),
    method: 'post',
})

reset.definition = {
    methods: ["post"],
    url: '/profile/themes/reset',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::reset
 * @see app/Http/Controllers/Social/ThemeController.php:133
 * @route '/profile/themes/reset'
 */
reset.url = (options?: RouteQueryOptions) => {
    return reset.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::reset
 * @see app/Http/Controllers/Social/ThemeController.php:133
 * @route '/profile/themes/reset'
 */
reset.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: reset.url(options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::reset
 * @see app/Http/Controllers/Social/ThemeController.php:133
 * @route '/profile/themes/reset'
 */
    const resetForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: reset.url(options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::reset
 * @see app/Http/Controllers/Social/ThemeController.php:133
 * @route '/profile/themes/reset'
 */
        resetForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: reset.url(options),
            method: 'post',
        })
    
    reset.form = resetForm
/**
* @see \App\Http\Controllers\Social\ThemeController::update
 * @see app/Http/Controllers/Social/ThemeController.php:39
 * @route '/profile/themes/{profileTheme}'
 */
export const update = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

update.definition = {
    methods: ["put"],
    url: '/profile/themes/{profileTheme}',
} satisfies RouteDefinition<["put"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::update
 * @see app/Http/Controllers/Social/ThemeController.php:39
 * @route '/profile/themes/{profileTheme}'
 */
update.url = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { profileTheme: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { profileTheme: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    profileTheme: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        profileTheme: typeof args.profileTheme === 'object'
                ? args.profileTheme.id
                : args.profileTheme,
                }

    return update.definition.url
            .replace('{profileTheme}', parsedArgs.profileTheme.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::update
 * @see app/Http/Controllers/Social/ThemeController.php:39
 * @route '/profile/themes/{profileTheme}'
 */
update.put = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'put'> => ({
    url: update.url(args, options),
    method: 'put',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::update
 * @see app/Http/Controllers/Social/ThemeController.php:39
 * @route '/profile/themes/{profileTheme}'
 */
    const updateForm = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PUT',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::update
 * @see app/Http/Controllers/Social/ThemeController.php:39
 * @route '/profile/themes/{profileTheme}'
 */
        updateForm.put = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PUT',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
/**
* @see \App\Http\Controllers\Social\ThemeController::activate
 * @see app/Http/Controllers/Social/ThemeController.php:93
 * @route '/profile/themes/{profileTheme}/activate'
 */
export const activate = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: activate.url(args, options),
    method: 'post',
})

activate.definition = {
    methods: ["post"],
    url: '/profile/themes/{profileTheme}/activate',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::activate
 * @see app/Http/Controllers/Social/ThemeController.php:93
 * @route '/profile/themes/{profileTheme}/activate'
 */
activate.url = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { profileTheme: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { profileTheme: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    profileTheme: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        profileTheme: typeof args.profileTheme === 'object'
                ? args.profileTheme.id
                : args.profileTheme,
                }

    return activate.definition.url
            .replace('{profileTheme}', parsedArgs.profileTheme.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::activate
 * @see app/Http/Controllers/Social/ThemeController.php:93
 * @route '/profile/themes/{profileTheme}/activate'
 */
activate.post = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: activate.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::activate
 * @see app/Http/Controllers/Social/ThemeController.php:93
 * @route '/profile/themes/{profileTheme}/activate'
 */
    const activateForm = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: activate.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::activate
 * @see app/Http/Controllers/Social/ThemeController.php:93
 * @route '/profile/themes/{profileTheme}/activate'
 */
        activateForm.post = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: activate.url(args, options),
            method: 'post',
        })
    
    activate.form = activateForm
/**
* @see \App\Http\Controllers\Social\ThemeController::destroy
 * @see app/Http/Controllers/Social/ThemeController.php:154
 * @route '/profile/themes/{profileTheme}'
 */
export const destroy = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/profile/themes/{profileTheme}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::destroy
 * @see app/Http/Controllers/Social/ThemeController.php:154
 * @route '/profile/themes/{profileTheme}'
 */
destroy.url = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { profileTheme: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { profileTheme: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    profileTheme: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        profileTheme: typeof args.profileTheme === 'object'
                ? args.profileTheme.id
                : args.profileTheme,
                }

    return destroy.definition.url
            .replace('{profileTheme}', parsedArgs.profileTheme.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::destroy
 * @see app/Http/Controllers/Social/ThemeController.php:154
 * @route '/profile/themes/{profileTheme}'
 */
destroy.delete = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::destroy
 * @see app/Http/Controllers/Social/ThemeController.php:154
 * @route '/profile/themes/{profileTheme}'
 */
    const destroyForm = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::destroy
 * @see app/Http/Controllers/Social/ThemeController.php:154
 * @route '/profile/themes/{profileTheme}'
 */
        destroyForm.delete = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Http\Controllers\Social\ThemeController::share
 * @see app/Http/Controllers/Social/ThemeController.php:142
 * @route '/profile/themes/{profileTheme}/share'
 */
export const share = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: share.url(args, options),
    method: 'post',
})

share.definition = {
    methods: ["post"],
    url: '/profile/themes/{profileTheme}/share',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::share
 * @see app/Http/Controllers/Social/ThemeController.php:142
 * @route '/profile/themes/{profileTheme}/share'
 */
share.url = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { profileTheme: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { profileTheme: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    profileTheme: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        profileTheme: typeof args.profileTheme === 'object'
                ? args.profileTheme.id
                : args.profileTheme,
                }

    return share.definition.url
            .replace('{profileTheme}', parsedArgs.profileTheme.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::share
 * @see app/Http/Controllers/Social/ThemeController.php:142
 * @route '/profile/themes/{profileTheme}/share'
 */
share.post = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: share.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::share
 * @see app/Http/Controllers/Social/ThemeController.php:142
 * @route '/profile/themes/{profileTheme}/share'
 */
    const shareForm = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: share.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::share
 * @see app/Http/Controllers/Social/ThemeController.php:142
 * @route '/profile/themes/{profileTheme}/share'
 */
        shareForm.post = (args: { profileTheme: number | { id: number } } | [profileTheme: number | { id: number } ] | number | { id: number }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: share.url(args, options),
            method: 'post',
        })
    
    share.form = shareForm
const profileThemes = {
    edit: Object.assign(edit, edit),
store: Object.assign(store, store),
presets: Object.assign(presets, presets),
reset: Object.assign(reset, reset),
update: Object.assign(update, update),
activate: Object.assign(activate, activate),
destroy: Object.assign(destroy, destroy),
share: Object.assign(share, share),
}

export default profileThemes