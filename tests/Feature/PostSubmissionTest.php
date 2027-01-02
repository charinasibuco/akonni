<?php

use App\Models\SocialPost;
use App\Models\User;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

function submissionHeaders(User $user, string $id): array
{
    return [
        'Accept' => 'application/json',
        'X-Akonni-Image-Workflow' => 'master-v1',
        'X-Akonni-Post-User' => (string) $user->id,
        'X-Akonni-Reaction-Version' => '1',
        'X-Akonni-Submission-Id' => $id,
    ];
}

function submissionPhotos(): array
{
    return [
        'body' => 'A day outside',
        'visibility' => 'private',
        'images' => [UploadedFile::fake()->image('first.jpg', 1600, 900), UploadedFile::fake()->image('second.png', 100, 100)],
    ];
}

it('replays the normalized submission and protects the private result', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $viewer = User::factory()->create();
    $id = (string) Str::uuid();
    $headers = submissionHeaders($owner, $id);
    $payload = submissionPhotos();
    $first = $this->actingAs($owner)->post(route('posts.store'), $payload, $headers)->assertCreated();
    $post = SocialPost::query()->sole();
    $files = Storage::allFiles();
    $this->post(route('posts.store'), [...$payload, 'body' => '  A day outside  '], $headers)->assertOk()->assertExactJson($first->json());
    $this->get(route('posts.submissions.show', $id), $headers)->assertOk()->assertExactJson($first->json());
    $this->post(route('posts.submissions.cancel', $id), [], $headers)->assertOk()->assertJsonPath('id', $post->id);
    $this->assertDatabaseCount('post_submissions', 1);
    $this->assertDatabaseCount('social_posts', 1);
    expect(Storage::allFiles())->toBe($files);
    $this->actingAs($viewer)->get($first->json('photos.0.url'))->assertNotFound();
    $this->get(route('posts.submissions.show', $id), $headers)->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
    $this->get(route('posts.submissions.show', $id), submissionHeaders($viewer, $id))->assertNotFound();
    $this->post(route('posts.store'), $payload, submissionHeaders($viewer, $id))->assertCreated();
    $this->assertDatabaseCount('post_submissions', 2);
});

it('returns 409 for conflicting content with the same submission ID', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $headers = submissionHeaders($owner, (string) Str::uuid());
    $payload = submissionPhotos();
    $this->actingAs($owner)->post(route('posts.store'), $payload, $headers)->assertCreated();
    $files = Storage::allFiles();
    foreach ([
        ['body' => 'Different'], ['visibility' => 'friends'],
        ['images' => array_reverse($payload['images'])],
        ['images' => [UploadedFile::fake()->image('first.jpg', 1601, 900), $payload['images'][1]]],
    ] as $change) {
        $this->post(route('posts.store'), [...$payload, ...$change], $headers)->assertConflict();
    }
    expect(Storage::allFiles())->toBe($files);
    $this->assertDatabaseCount('social_posts', 1);
});

it('keeps a deleted post receipt until the owner is deleted', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $id = (string) Str::uuid();
    $headers = submissionHeaders($owner, $id);
    $payload = submissionPhotos();
    $this->actingAs($owner)->post(route('posts.store'), $payload, $headers)->assertCreated();
    SocialPost::query()->sole()->delete();
    $this->get(route('posts.submissions.show', $id), $headers)->assertGone();
    $this->post(route('posts.store'), $payload, $headers)->assertGone();
    $this->assertDatabaseCount('social_posts', 0);
    $this->assertDatabaseCount('post_submissions', 1);
    expect(Storage::allFiles())->toBe([]);
    $owner->delete();
    $this->assertDatabaseCount('post_submissions', 0);
});

it('prevents a late request from publishing after cancellation', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $id = (string) Str::uuid();
    $headers = submissionHeaders($owner, $id);
    $this->actingAs($owner)->post(route('posts.submissions.cancel', $id), [], $headers)->assertOk()->assertJsonPath('cancelled', true);
    $this->post(route('posts.store'), submissionPhotos(), $headers)->assertGone();
    $this->assertDatabaseCount('social_posts', 0);
    expect(Storage::allFiles())->toBe([]);
});

it('rolls back both the receipt and media when publication fails', function () {
    Storage::fake();
    $owner = User::factory()->create();
    SocialPost::creating(fn () => false);
    $this->actingAs($owner)->post(route('posts.store'), submissionPhotos(), submissionHeaders($owner, (string) Str::uuid()))->assertServerError();
    $this->assertDatabaseCount('social_posts', 0);
    $this->assertDatabaseCount('post_submissions', 0);
    expect(Storage::allFiles())->toBe([]);
});

it('recovers the committed post and its files after a lost acknowledgement', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $headers = submissionHeaders($owner, (string) Str::uuid());
    $payload = submissionPhotos();
    $lost = false;
    Event::listen(TransactionCommitted::class, function () use (&$lost) {
        if (! $lost) {
            $lost = true;
            throw new RuntimeException('Lost acknowledgement');
        }
    });
    $this->actingAs($owner)->post(route('posts.store'), $payload, $headers)->assertServerError();
    $post = SocialPost::query()->sole();
    $this->post(route('posts.store'), $payload, $headers)->assertOk()->assertJsonPath('id', $post->id);
    Storage::assertExists($post->storedImagePaths());
    $this->assertDatabaseCount('post_submissions', 1);
});

it('cleans only the losing candidates when a competing submission wins during storage', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $id = (string) Str::uuid();
    $headers = submissionHeaders($owner, $id);
    $payload = submissionPhotos();
    $disk = Storage::disk();
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->once()->andReturnUsing(function (string $path, string $bytes) use ($disk, $payload, $owner, $id) {
        Storage::set(config('filesystems.default'), $disk);
        $this->post(route('posts.store'), $payload, submissionHeaders($owner, $id))->assertCreated();

        return $disk->put($path, $bytes);
    });
    Storage::set(config('filesystems.default'), $mock);
    $this->actingAs($owner)->post(route('posts.store'), $payload, $headers)->assertOk();
    $post = SocialPost::query()->sole();
    expect($disk->allFiles())->toEqualCanonicalizing($post->storedImagePaths());
    $this->assertDatabaseCount('post_submissions', 1);
});

it('rejects invalid IDs, account mismatches and videos before writing', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $headers = submissionHeaders($owner, (string) Str::uuid());
    $this->post(route('posts.store'), submissionPhotos(), $headers)->assertUnauthorized();
    $this->actingAs($owner)->post(route('posts.store'), submissionPhotos(), submissionHeaders($owner, 'invalid'))->assertUnprocessable();
    $this->post(route('posts.store'), submissionPhotos(), submissionHeaders(User::factory()->create(), (string) Str::uuid()))->assertForbidden();
    $this->post(route('posts.store'), ['visibility' => 'private', 'image' => UploadedFile::fake()->create('clip.mp4', 100, 'video/mp4')], $headers)
        ->assertUnprocessable()->assertInvalid(['images' => "Video uploads aren't supported yet. You can currently share photos in your posts."]);
    $this->post(route('posts.store'), ['visibility' => 'private', 'image' => UploadedFile::fake()->createWithContent('clip.jpg', "\0\0\0\x18ftypisom\0\0\0\0isommp42")], $headers)->assertUnprocessable();
    $this->assertDatabaseCount('social_posts', 0);
    $this->assertDatabaseCount('post_submissions', 0);
    expect(Storage::allFiles())->toBe([]);
});
