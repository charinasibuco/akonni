<?php

use App\Models\SocialPost;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake();
});

function backfillPostImage(string $name, int $width = 1600, int $height = 1200): string
{
    $path = "discussion/images/{$name}.jpg";
    Storage::put($path, UploadedFile::fake()->image("{$name}.jpg", $width, $height)->get());

    return $path;
}

it('measures a legacy post without writing and only backfills the requested post once', function () {
    $path = backfillPostImage('legacy');
    $post = SocialPost::factory()->create(['image_path' => $path, 'visibility' => 'private']);
    $other = SocialPost::factory()->create(['image_path' => backfillPostImage('other')]);
    $original = Storage::get($path);
    $before = $post->fresh()->getAttributes();
    $files = Storage::allFiles();

    $this->artisan('akonni:optimize-post-images', ['--dry-run' => true, '--post' => $post->id])
        ->expectsOutputToContain('Eligible 1, ineligible 0, generated 0, failures 0')
        ->expectsOutputToContain('Estimated preview storage')->assertSuccessful();

    expect($post->fresh()->getAttributes())->toBe($before);
    expect(Storage::allFiles())->toBe($files);
    expect(Storage::get($path))->toBe($original);

    $this->artisan('akonni:optimize-post-images', ['--post' => $post->id])->assertSuccessful();
    $stale = $post;
    $post = $post->fresh();
    $preview = $post->photo_details[0]['thumbnail'];
    $bytes = Storage::get($preview);
    expect($post->imagePaths())->toBe([$path]);
    expect(Storage::get($path))->toBe($original);
    expect($other->fresh()->photo_details)->toBeNull();
    expect(array_slice(getimagesizefromstring($bytes), 0, 3))->toBe([960, 720, IMAGETYPE_WEBP]);
    expect($post->getRawOriginal('updated_at'))->toBe($before['updated_at']);
    $this->artisan('akonni:optimize-post-images', ['--post' => $post->id])
        ->expectsOutputToContain('valid previews 1, missing previews 0')->assertSuccessful();
    expect($post->fresh()->photo_details)->toBe($post->photo_details);
    expect(Storage::get($preview))->toBe($bytes);

    $urls = $post->galleryPhotos()[0];
    foreach ([$urls['url'], $urls['thumbnailUrl']] as $url) {
        $this->get($url)->assertRedirect(route('login'));
    }
    foreach ([$urls['url'], $urls['thumbnailUrl']] as $url) {
        $this->actingAs(User::factory()->create())->get($url)->assertNotFound();
    }
    $this->actingAs($post->author)->get($urls['thumbnailUrl'])->assertOk()->assertStreamedContent($bytes);
    $this->get($urls['url'])->assertOk()->assertStreamedContent($original);
    $stale->delete();
    Storage::assertMissing([$path, $preview]);
});

it('preserves ordered metadata and valid previews while repairing missing references and filling gaps', function () {
    $paths = [backfillPostImage('first'), backfillPostImage('second'), backfillPostImage('third'), backfillPostImage('small', 320, 120)];
    $existing = $paths[0].'.preview.webp';
    $missing = $paths[1].'.preview.webp';
    $image = imagecreatetruecolor(960, 720);
    ob_start();
    imagewebp($image);
    $bytes = ob_get_clean();
    Storage::put($existing, $bytes);
    $post = SocialPost::factory()->create([
        'image_path' => $paths[0], 'extra_image_paths' => array_slice($paths, 1),
        'photo_details' => [['thumbnail' => $existing, 'caption' => 'one'], ['thumbnail' => $missing, 'tag' => ['a' => 3]], null],
    ]);
    $originals = array_map(fn ($path) => Storage::get($path), $paths);

    $this->artisan('akonni:optimize-post-images', ['--batch' => 1])
        ->expectsOutputToContain('valid previews 1, missing previews 3')
        ->expectsOutputToContain('Eligible 2, ineligible 1, generated 2, failures 0')->assertSuccessful();

    $post->refresh();
    expect($post->imagePaths())->toBe($paths);
    expect(array_map(fn ($path) => Storage::get($path), $paths))->toBe($originals);
    expect(Storage::get($existing))->toBe($bytes);
    expect($post->photo_details[0])->toBe(['thumbnail' => $existing, 'caption' => 'one']);
    expect($post->photo_details[1]['tag'])->toBe(['a' => 3]);
    expect($post->photo_details[1]['thumbnail'])->not->toBe($missing);
    expect($post->photo_details[2]['width'])->toBe(1600);
    expect($post->galleryPhotos()[3]['thumbnailUrl'])->toBeNull();
    Storage::assertExists($post->storedImagePaths());
    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('valid previews 3, missing previews 1')->assertSuccessful();
    expect($post->fresh()->photo_details)->toBe($post->photo_details);
});

it('bounds scans by post ID and resumes after the last inspected post', function () {
    $first = SocialPost::factory()->create(['image_path' => backfillPostImage('small', 80, 80)]);
    SocialPost::factory()->create();
    $second = SocialPost::factory()->create(['image_path' => backfillPostImage('second')]);
    $third = SocialPost::factory()->create(['image_path' => backfillPostImage('third')]);

    $this->artisan('akonni:optimize-post-images', ['--limit' => 1])->expectsOutputToContain("--after={$first->id}")->assertSuccessful();
    expect($second->fresh()->photo_details)->toBeNull();
    $this->artisan('akonni:optimize-post-images', ['--after' => $first->id, '--batch' => 1, '--limit' => 2])
        ->expectsOutputToContain('Posts 2, photos 2')->assertSuccessful();
    expect($second->fresh()->galleryPhotos()[0]['thumbnailUrl'])->not->toBeNull();
    expect($third->fresh()->galleryPhotos()[0]['thumbnailUrl'])->not->toBeNull();
});

it('rejects invalid limits and ambiguous selectors', function (array $options) {
    $this->artisan('akonni:optimize-post-images', $options)->assertExitCode(2);
})->with([[['--batch' => 0]], [['--batch' => 101]], [['--limit' => 0]], [['--limit' => 1001]], [['--after' => -1]], [['--post' => 'abc']], [['--post' => 1, '--after' => 1]]]);

it('reports missing and corrupt originals and continues with eligible photos', function () {
    $missing = 'discussion/images/missing.jpg';
    $corrupt = 'discussion/images/corrupt.jpg';
    Storage::put($corrupt, 'invalid');
    $post = SocialPost::factory()->create(['image_path' => $missing, 'extra_image_paths' => [$corrupt, backfillPostImage('good')]]);

    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('missing originals 1')
        ->expectsOutputToContain("Failed post IDs: {$post->id}.")
        ->expectsOutputToContain('Retry each failed post with --post=ID before advancing.')
        ->expectsOutputToContain("Last inspected ID {$post->id}. The cursor includes failed posts.")
        ->doesntExpectOutputToContain('Continue with --after=')
        ->expectsOutputToContain('generated 1, failures 2')->assertFailed();

    expect($post->fresh()->galleryPhotos()[2]['thumbnailUrl'])->not->toBeNull();
    expect(Storage::get($corrupt))->toBe('invalid');
    Storage::assertMissing($missing);
});

it('lists failed posts once and excludes ineligible posts from the retry list', function () {
    $first = SocialPost::factory()->create(['image_path' => 'discussion/images/missing.jpg']);
    $second = SocialPost::factory()->create(['image_path' => 'discussion/images/other.jpg']);
    $last = SocialPost::factory()->create(['image_path' => backfillPostImage('small', 100, 100)]);

    $this->artisan('akonni:optimize-post-images', ['--dry-run' => true])
        ->expectsOutputToContain("Failed post IDs: {$first->id}, {$second->id}.")
        ->expectsOutputToContain("Last inspected ID {$last->id}.")
        ->expectsOutputToContain('Keep --dry-run for verification.')
        ->expectsOutputToContain('ineligible 1, generated 0, failures 2')
        ->doesntExpectOutputToContain('discussion/images/')
        ->assertFailed();
});

it('reports the original cursor when a database scan fails after a completed batch', function () {
    $first = SocialPost::factory()->create(['image_path' => backfillPostImage('small', 100, 100)]);
    $reads = 0;
    DB::connection()->beforeExecuting(function (string $sql) use (&$reads): void {
        if (str_contains($sql, 'social_posts') && ++$reads === 2) {
            throw new RuntimeException('Scan failed');
        }
    });

    $this->artisan('akonni:optimize-post-images', ['--after' => $first->id - 1, '--batch' => 1])
        ->expectsOutputToContain('Database scan failed.')
        ->expectsOutputToContain("Last inspected ID {$first->id}.")
        ->expectsOutputToContain('Rerun the same batch from its original starting cursor --after='.($first->id - 1).'.')
        ->doesntExpectOutputToContain('Continue with --after=')
        ->assertFailed();
});

it('skips unsupported and unsafe metadata while allowing other posts to proceed', function () {
    $unsupported = 'discussion/images/legacy.gif';
    Storage::put($unsupported, UploadedFile::fake()->image('legacy.gif')->get());
    $legacy = SocialPost::factory()->create(['image_path' => $unsupported]);
    $unsafe = SocialPost::factory()->create(['image_path' => backfillPostImage('unsafe'), 'photo_details' => [['thumbnail' => 'profiles/private.webp']]]);
    $safe = SocialPost::factory()->create(['image_path' => backfillPostImage('safe')]);

    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('unsupported format')
        ->expectsOutputToContain('unsafe preview reference')->expectsOutputToContain('generated 1, failures 1')->assertFailed();

    expect($legacy->fresh()->photo_details)->toBeNull();
    expect($unsafe->fresh()->photo_details)->toBe($unsafe->photo_details);
    expect($safe->fresh()->galleryPhotos()[0]['thumbnailUrl'])->not->toBeNull();
});

it('reports storage read failures without replacing an unreadable preview', function () {
    $path = backfillPostImage('read');
    $preview = $path.'.preview.webp';
    Storage::put($preview, 'existing');
    $post = SocialPost::factory()->create(['image_path' => $path, 'photo_details' => [['thumbnail' => $preview]]]);
    $disk = Storage::disk();
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('readStream')->with($preview)->once()->andReturnNull();
    Storage::set(config('filesystems.default'), $mock);

    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('storage or processing failure')->assertFailed();

    expect($post->fresh()->photo_details)->toBe($post->photo_details);
    expect($disk->get($preview))->toBe('existing');
    expect($disk->allFiles())->toHaveCount(2);
});

it('keeps new preview metadata when a user edit was already preparing a replacement', function () {
    $path = backfillPostImage('old');
    $post = SocialPost::factory()->create(['image_path' => $path]);
    $disk = Storage::disk();
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->withArgs(fn (string $target) => str_ends_with($target, '.preview.webp'))
        ->once()->andReturnUsing(function (string $target, string $bytes) use ($disk, $post) {
            $this->artisan('akonni:optimize-post-images', ['--post' => $post->id])->assertSuccessful();

            return $disk->put($target, $bytes);
        });
    Storage::set(config('filesystems.default'), $mock);

    $this->actingAs($post->author)->post(route('posts.update', $post).'?_method=PATCH', [
        'visibility' => 'private', 'body' => 'Updated', 'keep_images' => [0], 'photo_order' => [1, 0],
        'images' => [UploadedFile::fake()->image('new.jpg', 1600, 1200)],
    ])->assertSessionHasNoErrors();

    $post->refresh();
    expect($post->imagePaths()[1])->toBe($path);
    expect($post->photo_details[1]['thumbnail'])->toStartWith($path.'.preview.');
    $disk->assertExists($post->storedImagePaths());
    expect($disk->allFiles())->toHaveCount(4);
});

it('resumes a partial gallery after a failed write without replacing successful previews', function () {
    $paths = [backfillPostImage('first'), backfillPostImage('second'), backfillPostImage('third')];
    $post = SocialPost::factory()->create(['image_path' => $paths[0], 'extra_image_paths' => array_slice($paths, 1)]);
    $disk = Storage::disk();
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->withArgs(fn (string $path) => str_starts_with($path, $paths[1].'.preview.'))
        ->once()->andReturnUsing(function (string $path) use ($disk) {
            $disk->put($path, 'partial');

            return false;
        });
    Storage::set(config('filesystems.default'), $mock);

    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('generated 2, failures 1')->assertFailed();
    $post->refresh();
    expect($disk->allFiles())->toHaveCount(5);
    expect($post->galleryPhotos()[1]['thumbnailUrl'])->toBeNull();
    Storage::set(config('filesystems.default'), $disk);
    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('generated 1, failures 0')->assertSuccessful();
    expect($post->fresh()->photo_details[0])->toBe($post->photo_details[0]);
    expect($post->fresh()->photo_details[2])->toBe($post->photo_details[2]);
    expect($disk->allFiles())->toHaveCount(6);
});

it('cleans up an uncommitted candidate on database failure', function () {
    $path = backfillPostImage('database');
    $post = SocialPost::factory()->create(['image_path' => $path]);
    DB::statement("CREATE TRIGGER reject_preview BEFORE UPDATE ON social_posts BEGIN SELECT RAISE(ABORT, 'rejected'); END");

    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('database write failed')->assertFailed();

    expect($post->fresh()->photo_details)->toBeNull();
    expect(Storage::allFiles())->toBe([$path]);
});

it('discards only its own candidate when another operation wins', function (string $change) {
    $path = backfillPostImage('race');
    $post = SocialPost::factory()->create(['image_path' => $path]);
    $disk = Storage::disk();
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->once()->andReturnUsing(function (string $target, string $bytes) use ($disk, $post, $change, $path) {
        $disk->put($target, $bytes);
        match ($change) {
            'delete' => $post->fresh()->delete(),
            'replace' => $post->fresh()->update(['image_path' => 'discussion/images/replacement.jpg']),
            'metadata' => $post->fresh()->update(['photo_details' => [['caption' => 'new']]]),
            'winner' => $post->fresh()->update(['photo_details' => [['thumbnail' => $path.'.preview.webp']]]),
        };
        if ($change === 'winner') {
            $disk->put($path.'.preview.webp', $bytes);
        }

        return true;
    });
    Storage::set(config('filesystems.default'), $mock);

    $this->artisan('akonni:optimize-post-images')->expectsOutputToContain('post changed or deleted')->assertFailed();

    if ($change === 'delete') {
        $this->assertModelMissing($post);
        expect($disk->allFiles())->toBe([]);
    } else {
        expect($disk->allFiles())->toHaveCount($change === 'winner' ? 2 : 1);
        expect($post->fresh()->image_path)->toBe($change === 'replace' ? 'discussion/images/replacement.jpg' : $path);
        if ($change === 'winner') {
            $disk->assertExists($post->fresh()->photo_details[0]['thumbnail']);
        }
        if ($change === 'metadata') {
            expect($post->fresh()->photo_details)->toBe([['caption' => 'new']]);
        }
    }
})->with(['delete', 'replace', 'metadata', 'winner']);
