<?php

use App\Models\PlaylistTrack;
use App\Models\User;
use App\Services\Mp3Optimizer;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Http\UploadedFile;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\Process\ExecutableFinder;

beforeEach(function () {
    Storage::fake('local');
    $this->owner = User::factory()->create();
    $this->actingAs($this->owner);
    $this->source = str_repeat('source', 200);
    $this->upload = [
        'title' => 'Test track',
        'audio' => UploadedFile::fake()->createWithContent('test.mp3', $this->source)->mimeType('audio/mpeg'),
        'use_as_song' => 1,
    ];
    $this->finder = Mockery::mock(ExecutableFinder::class);
    app()->instance(ExecutableFinder::class, $this->finder);
});

it('stores the original without looking up or running either binary when compression is disabled', function () {
    config(['mp3.compression_enabled' => false]);
    $this->finder->shouldNotReceive('find');
    Process::fake();

    $this->post(route('music.tracks'), $this->upload)->assertRedirect()->assertSessionHasNoErrors();

    Process::assertNothingRan();
    $track = PlaylistTrack::sole();
    expect(Storage::get($track->audio_path))->toBe($this->source);
    $this->get(route('media.audio', $track), ['Range' => 'bytes=0-5'])
        ->assertStatus(206)->assertStreamedContent('source');
});

it('stores the upload unchanged when the binaries are unavailable', function () {
    config(['mp3.compression_enabled' => true]);
    $this->finder->shouldReceive('find')->andReturn(null);
    Process::fake();
    $this->post(route('music.tracks'), $this->upload)->assertRedirect()->assertSessionHasNoErrors();
    Process::assertNothingRan();
    expect(Storage::get(PlaylistTrack::sole()->audio_path))->toBe($this->source);
});

it('skips re-encoding already optimized audio', function (int $bitrate) {
    config(['mp3.compression_enabled' => true]);
    $this->finder->shouldReceive('find')->andReturn('ffmpeg', 'ffprobe');
    Process::fake(fn () => json_encode(['streams' => [['codec_name' => 'mp3', 'bit_rate' => $bitrate, 'duration' => 60]]]));
    $this->post(route('music.tracks'), $this->upload)->assertRedirect()->assertSessionHasNoErrors();
    Process::assertRanTimes(fn (PendingProcess $p) => $p->command[0] === 'ffprobe', 1);
    Process::assertNotRan(fn (PendingProcess $p) => $p->command[0] === 'ffmpeg');
    expect(Storage::get(PlaylistTrack::sole()->audio_path))->toBe($this->source);
})->with([64000, 96000]);

it('publishes only a smaller, complete 96 kbps candidate and retains the old song', function (string $outcome) {
    config(['mp3.compression_enabled' => true]);
    $previousUpload = UploadedFile::fake()->createWithContent('previous.mp3', 'previous audio')->mimeType('audio/mpeg');
    $this->finder->shouldReceive('find')->andReturn(null, null, 'ffmpeg', 'ffprobe');
    $this->post(route('music.tracks'), ['title' => 'Previous', 'audio' => $previousUpload, 'use_as_song' => 1])->assertRedirect();
    $previous = PlaylistTrack::sole();
    $candidate = null;
    $encodes = [];
    Process::fake(function (PendingProcess $process) use ($outcome, &$candidate, &$encodes) {
        $command = $process->command;
        if ($command[0] === 'ffmpeg') {
            $encodes[] = $command;
            $candidate = end($command);
            file_put_contents($candidate, $outcome === 'larger' ? str_repeat('x', 1500) : 'optimized');

            return match ($outcome) {
                'failure' => 1,
                'timeout' => new RuntimeException('Timeout'),
                default => 0,
            };
        }

        return json_encode(['streams' => [[
            'codec_name' => 'mp3',
            'bit_rate' => $candidate === null ? 256000 : 96000,
            'duration' => $candidate !== null && $outcome === 'truncated' ? 350 : 400,
        ]]]);
    });
    $this->post(route('music.tracks'), $this->upload)->assertRedirect()->assertSessionHasNoErrors();
    expect($encodes)->toHaveCount(1);
    expect($encodes[0])->toContain('96k')->not->toContain('-t');
    $track = PlaylistTrack::latest('id')->firstOrFail();
    expect(Storage::get($track->audio_path))->toBe($outcome === 'success' ? 'optimized' : $this->source);
    expect($this->owner->fresh()->soundtrack['trackId'])->toBe($track->id);
    expect($previous->fresh())->not->toBeNull();
    expect(Storage::get($previous->audio_path))->toBe('previous audio');
    expect($candidate)->not->toBeNull();
    expect(file_exists($candidate))->toBeFalse();
    expect(Storage::allFiles('profile-audio'))->toHaveCount(2);
})->with(['success', 'failure', 'timeout', 'larger', 'truncated']);

it('uses distinct immutable keys even if an upload instance is reused', function () {
    config(['mp3.compression_enabled' => false]);
    $optimizer = app(Mp3Optimizer::class);
    $first = $optimizer->store($this->upload['audio'], $this->owner->id);
    $second = $optimizer->store($this->upload['audio'], $this->owner->id);

    expect($first)->not->toBe($second);
    Storage::assertExists([$first, $second]);
    expect(Storage::get($first))->toBe($this->source);
});

it('only cleans up a failed upload when its lack of references can be verified', function (bool $verificationFails) {
    config(['mp3.compression_enabled' => false]);
    $this->post(route('music.tracks'), $this->upload)->assertRedirect();
    $previous = PlaylistTrack::sole();
    PlaylistTrack::created(fn () => throw new RuntimeException('Upload rolled back'));
    if ($verificationFails) {
        DB::connection()->beforeExecuting(function (string $sql): void {
            if (str_contains($sql, 'post_comments')) {
                throw new RuntimeException('Reference lookup failed');
            }
        });
    }
    $this->withoutExceptionHandling();
    expect(fn () => $this->post(route('music.tracks'), $this->upload))
        ->toThrow(RuntimeException::class, 'Upload rolled back');

    expect(PlaylistTrack::sole()->id)->toBe($previous->id);
    expect($this->owner->fresh()->soundtrack['trackId'])->toBe($previous->id);
    Storage::assertExists($previous->audio_path);
    expect(Storage::allFiles('profile-audio'))->toHaveCount($verificationFails ? 2 : 1);
})->with([false, true]);

it('preserves the committed audio when the transaction acknowledgement is lost', function () {
    config(['mp3.compression_enabled' => false]);
    $initialLevel = DB::transactionLevel();
    $thrown = false;
    Event::listen(TransactionCommitted::class, function () use (&$thrown, $initialLevel): void {
        if (! $thrown && DB::transactionLevel() === $initialLevel) {
            $thrown = true;
            throw new RuntimeException('Lost acknowledgement');
        }
    });
    $this->withoutExceptionHandling();
    expect(fn () => $this->post(route('music.tracks'), $this->upload))
        ->toThrow(RuntimeException::class, 'Lost acknowledgement');

    $track = PlaylistTrack::sole();
    expect($this->owner->fresh()->soundtrack['trackId'])->toBe($track->id);
    expect(Storage::get($track->audio_path))->toBe($this->source);
});
