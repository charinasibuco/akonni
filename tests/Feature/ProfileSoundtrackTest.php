<?php

use App\Models\Playlist;
use App\Models\PlaylistTrack;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('accepts YouTube links, strips unrelated parameters and publishes the selected video', function (string $url) {
    $owner = User::factory()->create();
    $this->actingAs($owner)->post(route('music.tracks'), [
        'title' => 'My song', 'url' => $url, 'use_as_song' => true,
    ])->assertRedirect()->assertSessionHasNoErrors();

    $this->actingAs(User::factory()->create())->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.soundtrack.tracks.0.youtubeId', 'abcDEF12_-3')
            ->where('profile.soundtrack.tracks.0.url', 'https://www.youtube.com/watch?v=abcDEF12_-3'));
})->with(['https://youtu.be/abcDEF12_-3?si=secret', 'https://www.youtube.com/watch?list=123&v=abcDEF12_-3', 'https://music.youtube.com/watch?v=abcDEF12_-3']);

it('defaults new YouTube soundtracks to autoplay and respects an explicit opt-out', function () {
    $owner = User::factory()->create();
    $this->actingAs($owner)->post(route('music.tracks'), [
        'title' => 'Profile video', 'url' => 'https://youtu.be/abcDEF12_-3', 'use_as_song' => true,
    ])->assertSessionHasNoErrors();
    $track = PlaylistTrack::sole();
    $selection = ['playlist_id' => $track->playlist_id, 'track_id' => $track->id];
    $this->get(route('music.index'))->assertInertia(fn (Assert $page) => $page->where('soundtrack.autoplay', true));
    $this->post(route('music.soundtrack'), $selection)->assertSessionHasNoErrors();
    $this->actingAs(User::factory()->create())->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page->where('profile.soundtrack.autoplay', true));
    $this->actingAs($owner)->post(route('music.soundtrack'), [...$selection, 'autoplay' => '0'])->assertSessionHasNoErrors();
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page->where('profile.soundtrack.autoplay', false));

    $settings = $owner->fresh()->soundtrack;
    unset($settings['autoplay']);
    $owner->forceFill(['soundtrack' => $settings])->save();
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page->where('profile.soundtrack.autoplay', true));
});

it('rejects invalid video hosts, malformed IDs and non-audio URLs', function () {
    $this->actingAs(User::factory()->create());
    foreach (['https://youtube.com.example.org/watch?v=abcDEF12_-3', 'https://youtu.be/short', 'https://youtube.com/watch?v[]=abcDEF12_-3', 'http://example.org/song.mp3', 'https://example.org/file.html'] as $url) {
        $this->post(route('music.tracks'), ['title' => 'Song', 'url' => $url])->assertInvalid('url');
    }
    $this->post(route('music.tracks'), ['title' => 'Song', 'library' => '../file'])->assertInvalid('library');
    $this->assertDatabaseCount('playlist_tracks', 0);
});

it('limits selection to public playlists of the current member and tracks in that playlist', function () {
    $owner = User::factory()->create();
    $playlist = Playlist::factory()->for($owner)->create();
    $private = Playlist::factory()->for($owner)->create(['is_public' => false]);
    $foreign = PlaylistTrack::factory()->create();
    $url = route('music.soundtrack');
    $this->postJson($url, ['playlist_id' => $playlist->id])->assertUnauthorized();
    $this->actingAs($owner)->post($url, ['playlist_id' => $foreign->playlist_id])->assertNotFound();
    $this->post($url, ['playlist_id' => $playlist->id, 'track_id' => $foreign->id])->assertNotFound();
    $this->post($url, ['playlist_id' => $private->id])->assertNotFound();
    $this->post(route('playlists.tracks.store', $foreign->playlist_id), ['title' => 'Song', 'library' => 'daybreak'])->assertForbidden();
    $this->post($url, ['playlist_id' => $playlist->id])->assertInvalid('playlist_id');
    $this->post($url, ['playlist_id' => $playlist->id, 'volume' => 101])->assertInvalid('volume');
    expect($owner->fresh()->soundtrack)->toBeNull();
});

it('plays an ordered audio playlist without videos and supports switching off', function () {
    $owner = User::factory()->create();
    $playlist = Playlist::factory()->for($owner)->create();
    $url = route('playlists.tracks.store', $playlist);
    $this->actingAs($owner)->post($url, ['title' => 'Hello', 'library' => 'daybreak'])->assertSessionHasNoErrors();
    $this->post($url, ['title' => 'Video', 'url' => 'https://youtu.be/abcDEF12_-3'])->assertSessionHasNoErrors();
    $this->post($url, ['title' => 'Goodbye', 'url' => 'https://example.org/bye.mp3?v=1'])->assertSessionHasNoErrors();
    $this->post(route('music.soundtrack'), ['playlist_id' => $playlist->id, 'repeat' => true, 'autoplay' => true, 'volume' => 24])->assertSessionHasNoErrors();
    $this->get(route('music.index'))->assertInertia(fn (Assert $page) => $page
        ->has('soundtrack.tracks', 2)
        ->where('soundtrack.tracks.0.url', '/audio/daybreak.wav')
        ->where('soundtrack.tracks.1.title', 'Goodbye')
        ->where('soundtrack.repeat', true)
        ->where('soundtrack.autoplay', true)
        ->where('soundtrack.volume', 24));
    $this->post(route('music.soundtrack'), ['playlist_id' => null])->assertSessionHasNoErrors();
    expect($owner->fresh()->soundtrack)->toBeNull();
});

it('validates, protects and removes uploaded audio', function () {
    Storage::fake('local');
    $owner = User::factory()->create();
    $visitor = User::factory()->create();
    $url = route('music.tracks');
    $this->actingAs($owner);
    foreach ([UploadedFile::fake()->create('song.mp3', 10, 'text/html'), UploadedFile::fake()->create('song.mp3', 16000, 'audio/mpeg')] as $bad) {
        $this->post($url, ['title' => 'Test', 'audio' => $bad])->assertInvalid('audio');
    }
    $this->post($url, ['title' => 'Test', 'audio' => UploadedFile::fake()->create('song.mp3', 10, 'audio/mpeg'), 'use_as_song' => 1])->assertSessionHasNoErrors();
    expect($owner->fresh()->soundtrack['autoplay'])->toBeTrue();
    $track = PlaylistTrack::sole();
    Storage::disk('local')->assertExists($track->audio_path);
    $media = route('media.audio', $track);
    $this->actingAs($visitor)->get($media)->assertOk()->assertHeader('Content-Type', 'audio/mpeg');
    $track->playlist->update(['is_public' => false]);
    $this->get($media)->assertNotFound();
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page->where('profile.soundtrack', null)->has('profile.playlists', 0));
    $track->playlist->update(['is_public' => true]);
    $owner->update(['profile_is_private' => true]);
    $this->get($media)->assertNotFound();
    $owner->update(['profile_is_private' => false]);
    UserBlock::factory()->create(['blocker_id' => $owner->id, 'blocked_id' => $visitor->id]);
    $this->get($media)->assertNotFound();
    $this->delete(route('playlist-tracks.destroy', $track))->assertForbidden();
    $this->actingAs($owner)->delete(route('playlist-tracks.destroy', $track))->assertRedirect();
    Storage::disk('local')->assertMissing($track->audio_path);
    expect($owner->fresh()->soundtrack)->toBeNull();
});

it('cleans up uploaded songs when the playlist or the account is removed', function () {
    Storage::fake('local');
    $owner = User::factory()->create();
    $this->actingAs($owner);
    foreach (['playlist', 'account'] as $remove) {
        $this->post(route('music.tracks'), ['title' => 'Test', 'audio' => UploadedFile::fake()->create('song.mp3', 10, 'audio/mpeg')])->assertSessionHasNoErrors();
        $track = PlaylistTrack::sole();
        Storage::disk('local')->assertExists($track->audio_path);
        if ($remove === 'playlist') {
            $this->delete(route('playlists.destroy', $track->playlist_id))->assertRedirect();
        } else {
            $owner->delete();
        }
        Storage::disk('local')->assertMissing($track->audio_path);
    }
});
