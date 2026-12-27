<?php

use App\Models\SocialPost;
use App\Models\User;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake(config('filesystems.default'), ['driver' => 'local']);
});

function snapshotRecipient(string $pair): string
{
    return 'akonni-v1-'.bin2hex(sodium_crypto_box_publickey($pair));
}

it('seals one consistent read of private post metadata and verifies the stored bytes', function () {
    $owner = User::factory()->create();
    $legacy = SocialPost::factory()->for($owner, 'author')->create([
        'image_path' => 'discussion/images/legacy.jpg', 'visibility' => 'private',
    ]);
    SocialPost::factory()->for($owner, 'author')->create([
        'image_path' => 'discussion/images/first.png',
        'extra_image_paths' => ['discussion/images/second.jpg'],
        'photo_details' => [['width' => 960, 'thumbnail' => 'discussion/images/first.png.preview.webp'], ['caption' => 'Private caption']],
    ]);
    SocialPost::factory()->create(['body' => 'Text only']);
    $before = SocialPost::query()->orderBy('id')->get()->map->getAttributes()->all();
    $pair = sodium_crypto_box_keypair();
    $key = snapshotRecipient($pair);
    $reads = 0;
    DB::listen(function (QueryExecuted $query) use (&$reads): void {
        if (str_contains($query->sql, 'social_posts')) {
            $reads++;
        }
    });
    $this->freezeTime();

    expect(Artisan::call('akonni:snapshot-post-images', ['--public-key' => $key]))->toBe(0);

    expect($reads)->toBe(1);
    $files = Storage::allFiles();
    expect($files)->toHaveCount(1);
    $ciphertext = Storage::get($files[0]);
    $output = Artisan::output();
    $id = basename($files[0], '.sealed');
    expect($files[0])->toBe("recovery/post-images/{$id}.sealed");
    expect($output)->toContain("Snapshot {$id}")->toContain('rows 2')->toContain(hash('sha256', $ciphertext))
        ->not->toContain($key)->not->toContain('discussion/images')->not->toContain('Private caption');
    expect($ciphertext)->not->toContain('discussion/images')->not->toContain('Private caption');
    expect(sodium_crypto_box_seal_open($ciphertext, sodium_crypto_box_keypair()))->toBeFalse();
    expect(sodium_crypto_box_seal_open(substr($ciphertext, 0, -1), $pair))->toBeFalse();
    $decoded = json_decode(sodium_crypto_box_seal_open($ciphertext, $pair), true, flags: JSON_THROW_ON_ERROR);
    $fields = array_flip(['id', 'image_path', 'extra_image_paths', 'photo_details', 'updated_at']);
    expect($decoded['posts'])->toEqual([array_intersect_key($before[0], $fields), array_intersect_key($before[1], $fields)]);
    expect($decoded['version'])->toBe(1);
    expect($decoded['rows'])->toBe(2);
    expect($decoded['captured_at'])->toBe(now('UTC')->toIso8601String());
    expect($output)->toContain($decoded['captured_at']);
    expect(SocialPost::query()->orderBy('id')->get()->map->getAttributes()->all())->toBe($before);

    $this->get('/'.$files[0])->assertNotFound();
    $this->get('/storage/'.$files[0])->assertForbidden();
    $this->actingAs($owner)->get('/media/'.$files[0])->assertNotFound();
    $this->get('/storage/'.$files[0])->assertForbidden();
    $this->get($legacy->imageUrl().'&thumbnail=1&path='.$files[0])->assertNotFound();
});

it('rejects invalid keys before writing a snapshot', function (?string $key) {
    $this->artisan('akonni:snapshot-post-images', ['--public-key' => $key])->assertExitCode(2);
    expect(Storage::allFiles())->toBe([]);
})->with([null, 'bad', 'akonni-v1-'.str_repeat('0', 64), 'akonni-v1-'.str_repeat('a', 65)]);

it('refuses a public disk', function () {
    Storage::fake(config('filesystems.default'), ['driver' => 's3', 'visibility' => 'public']);
    $this->artisan('akonni:snapshot-post-images', ['--public-key' => snapshotRecipient(sodium_crypto_box_keypair())])->assertFailed();
    expect(Storage::allFiles())->toBe([]);
});

it('does not publish an incomplete export when the database fails', function () {
    DB::connection()->beforeExecuting(function (string $sql): void {
        if (str_contains($sql, 'social_posts')) {
            throw new RuntimeException('Private database error');
        }
    });

    $this->artisan('akonni:snapshot-post-images', ['--public-key' => snapshotRecipient(sodium_crypto_box_keypair())])
        ->expectsOutputToContain('No object written')->doesntExpectOutputToContain('Private database error')->assertFailed();
    expect(Storage::allFiles())->toBe([]);
});

it('rejects incomplete or unreadable writes without deleting an earlier snapshot', function (string $failure) {
    $disk = Storage::disk();
    $old = 'recovery/post-images/previous.sealed';
    $disk->put($old, 'previous');
    $mock = Mockery::mock($disk)->makePartial();
    $mock->shouldReceive('put')->once()->andReturnUsing(function (string $path, string $bytes) use ($disk, $failure): bool {
        $disk->put($path, $failure === 'read' ? $bytes : substr($bytes, 0, -1));

        return match ($failure) {
            'write' => false,
            'exception' => throw new RuntimeException('Private storage error'),
            'truncated', 'read' => true,
        };
    });
    if ($failure === 'read') {
        $mock->shouldReceive('get')->once()->andReturnNull();
    }
    Storage::set(config('filesystems.default'), $mock);

    $this->artisan('akonni:snapshot-post-images', ['--public-key' => snapshotRecipient(sodium_crypto_box_keypair())])
        ->expectsOutputToContain('Do not use it')->doesntExpectOutputToContain('Private storage error')->assertFailed();
    expect($disk->allFiles())->toBe([$old]);
    expect($disk->get($old))->toBe('previous');
})->with(['write', 'exception', 'truncated', 'read']);
