<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

test('the public landing page contains no member data for guests', function () {
    $this->get(route('home'))->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('auth.user', null)
            ->where('profilePanel', null)
            ->where('activeTheme', null)
            ->where('currentTeam', null)
            ->where('teams', []));
});

test('all application routes outside the public entry and authentication flows require sign-in', function () {
    $publicRoutes = [
        'home', 'login', 'login.store', 'register', 'register.store',
        'password.request', 'password.email', 'password.reset', 'password.update',
        'two-factor.login', 'two-factor.login.store',
        'storage.local', 'storage.local.upload',
    ];

    foreach (Route::getRoutes() as $route) {
        if (in_array($route->getName(), $publicRoutes, true) || $route->uri() === 'up') {
            continue;
        }

        $middleware = array_map(fn (string $name) => Str::before($name, ':'), $route->gatherMiddleware());
        $this->assertContains('auth', $middleware, "Missing authentication on {$route->uri()}");
    }
});

test('guests cannot read local files or recorded page data directly', function () {
    $this->get('/storage/profiles/avatar.jpg')->assertForbidden();
    $this->get('/_inertia/devtools/entries')->assertNotFound();
});
