import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../wayfinder'
/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
export const show = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/themes/{shareCode}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
show.url = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { shareCode: args }
    }

    
    if (Array.isArray(args)) {
        args = {
                    shareCode: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        shareCode: args.shareCode,
                }

    return show.definition.url
            .replace('{shareCode}', parsedArgs.shareCode.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
show.get = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
show.head = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
    const showForm = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
        showForm.get = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ThemeController::show
 * @see app/Http/Controllers/Social/ThemeController.php:166
 * @route '/themes/{shareCode}'
 */
        showForm.head = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    show.form = showForm
/**
* @see \App\Http\Controllers\Social\ThemeController::index
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/profile/customize',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::index
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::index
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Http\Controllers\Social\ThemeController::index
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::index
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::index
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Http\Controllers\Social\ThemeController::index
 * @see app/Http/Controllers/Social/ThemeController.php:20
 * @route '/profile/customize'
 */
        indexForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    index.form = indexForm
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
* @see \App\Http\Controllers\Social\ThemeController::applyPreset
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
export const applyPreset = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: applyPreset.url(args, options),
    method: 'post',
})

applyPreset.definition = {
    methods: ["post"],
    url: '/profile/themes/presets/{profileThemePreset}/apply',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::applyPreset
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
applyPreset.url = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { profileThemePreset: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'slug' in args) {
            args = { profileThemePreset: args.slug }
        }
    
    if (Array.isArray(args)) {
        args = {
                    profileThemePreset: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        profileThemePreset: typeof args.profileThemePreset === 'object'
                ? args.profileThemePreset.slug
                : args.profileThemePreset,
                }

    return applyPreset.definition.url
            .replace('{profileThemePreset}', parsedArgs.profileThemePreset.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::applyPreset
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
applyPreset.post = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: applyPreset.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::applyPreset
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
    const applyPresetForm = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: applyPreset.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::applyPreset
 * @see app/Http/Controllers/Social/ThemeController.php:105
 * @route '/profile/themes/presets/{profileThemePreset}/apply'
 */
        applyPresetForm.post = (args: { profileThemePreset: string | { slug: string } } | [profileThemePreset: string | { slug: string } ] | string | { slug: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: applyPreset.url(args, options),
            method: 'post',
        })
    
    applyPreset.form = applyPresetForm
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
/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
export const apply = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: apply.url(args, options),
    method: 'post',
})

apply.definition = {
    methods: ["post"],
    url: '/themes/{shareCode}/apply',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
apply.url = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { shareCode: args }
    }

    
    if (Array.isArray(args)) {
        args = {
                    shareCode: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        shareCode: args.shareCode,
                }

    return apply.definition.url
            .replace('{shareCode}', parsedArgs.shareCode.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
apply.post = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: apply.url(args, options),
    method: 'post',
})

    /**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
    const applyForm = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: apply.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Http\Controllers\Social\ThemeController::apply
 * @see app/Http/Controllers/Social/ThemeController.php:187
 * @route '/themes/{shareCode}/apply'
 */
        applyForm.post = (args: { shareCode: string | number } | [shareCode: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: apply.url(args, options),
            method: 'post',
        })
    
    apply.form = applyForm
const ThemeController = { show, index, store, applyPreset, reset, update, activate, destroy, share, apply }

export default ThemeController