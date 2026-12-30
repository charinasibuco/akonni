<?php

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

pest()->extend(TestCase::class);

test('browser errors use a neutral recovery page and retain the original status', function (int $status, string $action) {
    Route::get('/test-recovery', function () use ($status) {
        if ($status === 500) {
            throw new RuntimeException('Private exception details');
        }

        abort($status, 'Private exception details', ['Retry-After' => '60']);
    });

    $response = $this->get('/test-recovery', ['Sec-Fetch-Dest' => 'document', 'Accept' => 'text/html'])
        ->assertStatus($status)
        ->assertSee("HTTP {$status}")
        ->assertSee($action)
        ->assertDontSee('Private exception details')
        ->assertDontSee('<script', false);
    expect($response->headers->get('Cache-Control'))->toContain('private', 'no-store');
    if ($status === 429) {
        $response->assertHeader('Retry-After', '60');
    }
})->with([
    [401, 'Sign in again'],
    [403, 'Go to Home'],
    [404, 'Go to Home'],
    [419, 'Sign in again'],
    [429, 'Go to Home'],
    [500, 'Go to Home'],
]);

test('only foreground Inertia visits receive the recovery marker', function () {
    Route::post('/test-recovery', fn () => abort(419));
    $headers = ['X-Inertia' => 'true', 'Accept' => 'text/html'];
    $this->post('/test-recovery', [], $headers)
        ->assertStatus(419)->assertHeader('X-Akonni-Recovery', '1');

    foreach (['X-Inertia-Partial-Component', 'X-Akonni-Poll-User', 'X-Akonni-History-User', 'X-Akonni-Post-User'] as $header) {
        $this->post('/test-recovery', [], $headers + [$header => '1'])
            ->assertStatus(419)->assertHeaderMissing('X-Akonni-Recovery');
    }
    $this->postJson('/test-recovery')->assertStatus(419)->assertHeaderMissing('X-Akonni-Recovery');
});
