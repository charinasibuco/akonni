<?php

use App\Models\Playlist;
use App\Models\PlaylistTrack;
use App\Models\User;
use App\Models\UserBlock;
use App\Services\ProfileSoundtrack;
use Aws\Result;
use Aws\S3\S3Client;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
    $this->owner = User::factory()->create();
    $this->track = PlaylistTrack::factory()->for(Playlist::factory()->for($this->owner))->create([
        'audio_path' => 'profile-audio/'.$this->owner->id.'/test.mp3',
        'url' => '',
    ]);
    Storage::put($this->track->audio_path, '0123456789');
    $this->url = route('media.audio', $this->track);
    $this->actingAs($this->owner);
});

it('serves private, revalidated MP3s and leaves the rest of the site uncached', function () {
    $response = $this->get($this->url)->assertOk()
        ->assertHeader('Content-Type', 'audio/mpeg')
        ->assertHeader('Content-Length', '10')
        ->assertHeader('Accept-Ranges', 'bytes')
        ->assertStreamedContent('0123456789');
    $headers = $response->baseResponse->headers;
    expect($headers->hasCacheControlDirective('private'))->toBeTrue();
    expect($headers->hasCacheControlDirective('no-cache'))->toBeTrue();
    expect($headers->hasCacheControlDirective('must-revalidate'))->toBeTrue();
    expect($headers->hasCacheControlDirective('no-store'))->toBeFalse();
    $etag = $headers->get('ETag');
    expect($etag)->not->toBeNull();
    $this->get($this->url, ['If-None-Match' => $etag])->assertStatus(304)->assertContent('')->assertHeader('ETag', $etag);
    $this->head($this->url)->assertOk()->assertHeader('Content-Length', '10')->assertContent('');
    $this->get(route('music.index'))->assertHeader('Cache-Control', 'no-store, private');
});

it('streams only the requested byte interval', function (string $range, string $expected, string $bounds) {
    $this->get($this->url, ['Range' => $range])->assertStatus(206)
        ->assertHeader('Content-Range', "bytes $bounds/10")
        ->assertHeader('Content-Length', (string) strlen($expected))
        ->assertStreamedContent($expected);
})->with([
    ['bytes=0-0', '0', '0-0'],
    ['bytes=2-5', '2345', '2-5'],
    ['bytes=8-', '89', '8-9'],
    ['bytes=-3', '789', '7-9'],
    ['bytes=7-99', '789', '7-9'],
    ['bytes=-99', '0123456789', '0-9'],
]);

it('rejects invalid single ranges', function (string $range) {
    $this->get($this->url, ['Range' => $range])->assertStatus(416)
        ->assertHeader('Content-Range', 'bytes */10')->assertContent('');
})->with(['bytes=10-', 'bytes=8-5', 'bytes=-0', 'bytes=-', 'bytes=abc-1']);

it('checks authorization before range and conditional responses', function () {
    $etag = $this->get($this->url)->headers->get('ETag');
    $headers = ['If-None-Match' => $etag, 'Range' => 'bytes=0-3'];
    $viewer = User::factory()->create();
    $this->actingAs($viewer)->get($this->url, $headers)->assertStatus(304);
    $this->get($this->url, ['Range' => 'bytes=0-3'])->assertStatus(206);
    $this->track->playlist->update(['is_public' => false]);
    $this->get($this->url, $headers)->assertNotFound();
    $this->get($this->url, ['Range' => 'bytes=0-3'])->assertNotFound()->assertHeaderMissing('Content-Range');
    $this->head($this->url, $headers)->assertNotFound()->assertHeaderMissing('ETag');
    $this->track->playlist->update(['is_public' => true]);
    $this->owner->update(['profile_is_private' => true]);
    $this->get($this->url, $headers)->assertNotFound();
    $this->owner->update(['profile_is_private' => false]);
    UserBlock::factory()->create(['blocker_id' => $viewer->id, 'blocked_id' => $this->owner->id]);
    $this->get($this->url, $headers)->assertNotFound();
    $this->actingAs($this->owner)->get($this->url, $headers)->assertStatus(304);
    Storage::delete($this->track->audio_path);
    $this->get($this->url, $headers)->assertNotFound();
});

it('changes the version and validator when the object key changes and honors If-Range', function () {
    $before = ProfileSoundtrack::playlists($this->owner, true)->first()['tracks']->first()['url'];
    $etag = $this->get($before)->headers->get('ETag');
    $this->track->update(['audio_path' => 'profile-audio/'.$this->owner->id.'/replacement.mp3']);
    Storage::put($this->track->audio_path, 'abcdefghij');
    $after = ProfileSoundtrack::playlists($this->owner, true)->first()['tracks']->first()['url'];
    expect($after)->not->toBe($before);
    expect($after)->not->toContain('replacement.mp3');
    $response = $this->get($after, ['If-Range' => $etag, 'Range' => 'bytes=0-1'])
        ->assertOk()->assertStreamedContent('abcdefghij');
    $newEtag = $response->headers->get('ETag');
    expect($newEtag)->not->toBe($etag);
    $this->get($after, ['If-Range' => $newEtag, 'Range' => 'bytes=0-1'])
        ->assertStatus(206)->assertStreamedContent('ab');
});

it('forwards partial reads to S3 without downloading the whole object', function () {
    $disk = Mockery::mock(AwsS3V3Adapter::class);
    $disk->shouldReceive('size')->with($this->track->audio_path)->twice()->andReturn(10);
    $disk->shouldReceive('getConfig')->andReturn(['bucket' => 'test']);
    $disk->shouldReceive('path')->with($this->track->audio_path)->andReturn('prefix/'.$this->track->audio_path);
    $client = Mockery::mock(S3Client::class);
    $disk->shouldReceive('getClient')->andReturn($client);
    $client->shouldReceive('getObject')->once()->with([
        'Bucket' => 'test', 'Key' => 'prefix/'.$this->track->audio_path,
        '@http' => ['stream' => true], 'Range' => 'bytes=4-6',
    ])->andReturn(new Result(['Body' => Utils::streamFor('456'), 'ContentRange' => 'bytes 4-6/10']));
    Storage::shouldReceive('disk')->andReturn($disk);
    $response = $this->get($this->url, ['Range' => 'bytes=4-6'])->assertStatus(206)->assertStreamedContent('456');
    $this->get($this->url, ['If-None-Match' => $response->headers->get('ETag')])->assertStatus(304);
});

it('does not access storage for a stale history viewer or an unauthorized range request', function () {
    $viewer = User::factory()->create();
    $this->track->playlist->update(['is_public' => false]);
    Storage::shouldReceive('disk')->never();
    $this->actingAs($viewer)->get($this->url, [
        'X-Akonni-History-User' => (string) $this->owner->id,
        'If-None-Match' => '*',
    ])->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
    $this->get($this->url, ['Range' => 'bytes=0-3'])->assertNotFound();
    $this->get($this->url, ['If-None-Match' => '*'])->assertNotFound();
});
