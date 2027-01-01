<?php

use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\User;
use Aws\Command;
use Aws\MockHandler;
use Aws\Result;
use Aws\S3\Exception\S3Exception;
use GuzzleHttp\Psr7\Response;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;
use Psr\Http\Message\StreamInterface;

beforeEach(function () {
    $this->owner = User::factory()->create();
    $this->album = PhotoAlbum::factory()->for($this->owner)->create(['visibility' => 'private']);
    $this->photo = ProfilePhoto::factory()->for($this->album, 'album')->for($this->owner)->create([
        'path' => 'profiles/albums/1/sample.png',
    ]);
    $this->url = route('media.photos.show', $this->photo);
    $this->actingAs($this->owner);
});

function useAlbumStorageMock(MockHandler $handler): void
{
    $disk = Storage::build([
        'driver' => 's3',
        'bucket' => 'album-fixture',
        'root' => 'private',
        'region' => 'us-east-1',
        'handler' => $handler,
        'credentials' => false,
        'retries' => 0,
    ]);
    Storage::set('s3', $disk);
    config(['filesystems.default' => 's3']);
}

it('preserves local image bytes and response headers for supported album formats', function (string $format, string $mime) {
    $disk = Storage::fake('local');
    $image = imagecreatetruecolor(32, 24);
    ob_start();
    match ($format) {
        'png' => imagepng($image),
        'jpg' => imagejpeg($image),
        'webp' => imagewebp($image),
        'gif' => imagegif($image),
    };
    $bytes = ob_get_clean();
    $path = "profiles/albums/1/sample.{$format}";
    $this->photo->update(['path' => $path]);
    $disk->put($path, $bytes);

    $this->get($this->url)->assertOk()
        ->assertHeader('Content-Type', $mime)
        ->assertHeader('Content-Disposition', "inline; filename=sample.{$format}")
        ->assertHeader('Content-Length', (string) strlen($bytes))
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertStreamedContent($bytes);
    $this->head($this->url)->assertOk()->assertHeader('Content-Length', (string) strlen($bytes))->assertStreamedContent('');
})->with([
    ['jpg', 'image/jpeg'],
    ['png', 'image/png'],
    ['webp', 'image/webp'],
    ['gif', 'image/gif'],
]);

it('reads the local stream once and closes it after delivery or HEAD', function (string $method) {
    $stream = fopen('php://temp', 'w+b');
    imagepng(imagecreatetruecolor(300, 300), $stream, 0);
    rewind($stream);
    $bytes = stream_get_contents($stream);
    rewind($stream);
    $disk = Mockery::mock(FilesystemAdapter::class);
    $disk->shouldReceive('readStream')->once()->with($this->photo->path)->andReturn($stream);
    Storage::shouldReceive('disk')->andReturn($disk);

    $this->call($method, $this->url)->assertOk()
        ->assertHeader('Content-Length', (string) strlen($bytes))
        ->assertStreamedContent($method === 'HEAD' ? '' : $bytes);
    expect(is_resource($stream))->toBeFalse();
})->with(['GET', 'HEAD']);

it('returns 404 for a missing local object', function () {
    Storage::fake('local');
    $this->get($this->url)->assertNotFound();
});

it('uses one prefixed GetObject for the entire authorized response and closes its stream', function () {
    $bytes = random_bytes(150000);
    $body = Utils::streamFor($bytes);
    $handler = new MockHandler([new Result(['Body' => $body, 'ContentType' => 'image/png', 'ContentLength' => strlen($bytes)])]);
    useAlbumStorageMock($handler);

    $this->get($this->url)->assertOk()
        ->assertHeader('Content-Type', 'image/png')
        ->assertHeader('Content-Disposition', 'inline; filename=sample.png')
        ->assertHeader('Content-Length', (string) strlen($bytes))
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertStreamedContent($bytes);

    $command = $handler->getLastCommand();
    expect($command->getName())->toBe('GetObject')
        ->and($command['Key'])->toBe('private/'.$this->photo->path)
        ->and($command['Bucket'])->toBe('album-fixture')
        ->and($command['@http']['stream'])->toBeTrue()
        ->and($handler->count())->toBe(0)
        ->and($body->isReadable())->toBeFalse();
});

it('uses only one HeadObject and no body for an authorized HEAD request', function () {
    $handler = new MockHandler([new Result(['ContentType' => 'image/png', 'ContentLength' => 245])]);
    useAlbumStorageMock($handler);

    $this->head($this->url)->assertOk()->assertHeader('Content-Type', 'image/png')
        ->assertHeader('Content-Length', '245')->assertStreamedContent('');
    expect($handler->getLastCommand()->getName())->toBe('HeadObject')->and($handler->count())->toBe(0);
});

it('does not contact object storage for guests, unauthorized members or pending invitees', function () {
    $handler = new MockHandler;
    useAlbumStorageMock($handler);

    $this->actingAs(User::factory()->create())->getJson($this->url)->assertNotFound();
    $pending = User::factory()->unverified()->create();
    $pending->forceFill(['invitation_verification_required' => true])->save();
    $this->actingAs($pending)->getJson($this->url)->assertForbidden();
    $this->actingAs($this->owner)->getJson($this->url, ['X-Akonni-History-User' => (string) $pending->id])->assertForbidden();
    $this->post(route('logout'))->assertRedirect();
    $this->getJson($this->url)->assertUnauthorized();
    expect($handler->getLastCommand())->toBeNull();
});

it('distinguishes a missing S3 key from storage failures without exposing provider details', function (int $status, string $code, int $expected) {
    $failure = new S3Exception('Private storage details', new Command('GetObject'), [
        'response' => new Response($status),
        'code' => $code,
    ]);
    $handler = new MockHandler([$failure]);
    useAlbumStorageMock($handler);

    $this->getJson($this->url)->assertStatus($expected)->assertDontSee('Private storage details');
    expect($handler->getLastCommand()->getName())->toBe('GetObject');
})->with([
    'missing object' => [404, 'NoSuchKey', 404],
    'denied storage' => [403, 'AccessDenied', 502],
    'unavailable storage' => [503, 'ServiceUnavailable', 502],
]);

it('closes the body before rejecting invalid storage metadata', function (array $metadata) {
    $body = Utils::streamFor('image');
    $handler = new MockHandler([new Result(['Body' => $body] + $metadata)]);
    useAlbumStorageMock($handler);

    $this->getJson($this->url)->assertStatus(502);
    expect($body->isReadable())->toBeFalse();
})->with([
    'missing length' => [['ContentType' => 'image/png']],
    'unsafe type' => [['ContentType' => 'text/html', 'ContentLength' => 5]],
    'negative length' => [['ContentType' => 'image/png', 'ContentLength' => -1]],
]);

it('closes a prematurely truncated stream', function () {
    $body = Utils::streamFor('');
    useAlbumStorageMock(new MockHandler([new Result(['Body' => $body, 'ContentType' => 'image/png', 'ContentLength' => 5])]));

    $response = $this->get($this->url)->assertOk();
    expect(fn () => $response->baseResponse->sendContent())
        ->toThrow(RuntimeException::class, 'Album photo stream failed.');
    expect($body->isReadable())->toBeFalse();
});

it('closes the body and reports a sanitized error when streaming fails', function () {
    $body = Mockery::mock(StreamInterface::class);
    $body->shouldReceive('isReadable')->andReturnTrue();
    $body->shouldReceive('read')->once()->andThrow(new RuntimeException('Private storage details'));
    $body->shouldReceive('close')->once();
    $handler = new MockHandler([new Result(['Body' => $body, 'ContentType' => 'image/png', 'ContentLength' => 5])]);
    useAlbumStorageMock($handler);

    $response = $this->get($this->url)->assertOk();
    expect(fn () => $response->baseResponse->sendContent())
        ->toThrow(RuntimeException::class, 'Album photo stream failed.');
});
