<?php

use App\Models\Friendship;
use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\ProfileVisit;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Support\Facades\Storage;

it('returns only older metadata from the selected album in bounded pages', function () {
    $owner = User::factory()->create();
    $viewer = User::factory()->create();
    $album = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'public']);
    $photos = ProfilePhoto::factory()->count(32)->for($album, 'album')->for($owner)->create();
    $other = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'private']);
    ProfilePhoto::factory()->for($other, 'album')->for($owner)->create();

    $this->actingAs($viewer);
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn ($page) => $page
        ->has('profile.albums.items', 1)
        ->where('profile.albums.items.0.photoCount', 32)
        ->where('profile.albums.items.0.cover', route('media.photos.show', $photos[31]))
        ->missing('profile.albums.items.0.photos')
        ->missing('profile.albums.items.0.path')
        ->where('profile.albums.next', null));
    $visits = ProfileVisit::count();
    $url = route('profiles.albums.photos', [$owner->username, $album]);
    $this->getJson($url)->assertOk()->assertJsonCount(24, 'items')
        ->assertJsonPath('items.0.id', $photos[31]->id)
        ->assertJsonPath('next', $photos[8]->id);
    $page = $this->getJson($url.'?after='.$photos[26]->id)
        ->assertOk()->assertHeader('Cache-Control', 'no-store, private')
        ->assertJsonCount(24, 'items')
        ->assertJsonPath('next', $photos[2]->id)
        ->assertJsonPath('items.0.caption', $photos[25]->caption)
        ->assertJsonPath('items.0.url', route('media.photos.show', $photos[25]))
        ->assertJsonMissingPath('items.0.path');
    expect($page->json('items.*.id'))->toBe($photos->slice(2, 24)->reverse()->pluck('id')->all());
    $this->getJson($url.'?after='.$page->json('next'))->assertOk()
        ->assertJsonCount(2, 'items')
        ->assertJsonPath('items.0.id', $photos[1]->id)
        ->assertJsonPath('items.1.id', $photos[0]->id)
        ->assertJsonPath('next', null);
    expect(ProfileVisit::count())->toBe($visits);
});

it('limits the initial visible album cards and returns only the remaining covers on demand', function (int $count) {
    $owner = User::factory()->create();
    $viewer = User::factory()->create();
    $albums = PhotoAlbum::factory()->count($count)->for($owner)->create(['visibility' => 'public']);
    foreach ($albums as $album) {
        ProfilePhoto::factory()->count(3)->for($owner)->for($album, 'album')->create();
    }
    $empty = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'public']);
    $hidden = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'private']);
    ProfilePhoto::factory()->for($owner)->for($hidden, 'album')->create();
    $visible = $albums->reverse()->values();
    $this->actingAs($viewer);
    $url = route('profiles.albums.index', $owner->username);
    $this->getJson($url.'?after=0')->assertUnprocessable()->assertJsonValidationErrors('after');
    $this->getJson($url.'?after='.$hidden->id)->assertOk()->assertJsonCount(min(24, $count), 'items');
    $profile = $this->get(route('profiles.show', $owner->username))->assertOk()->inertiaPage()['props']['profile'];
    $page = $profile['albums'];
    expect(array_column($page['items'], 'id'))->toBe($visible->take(4)->pluck('id')->all())
        ->and($page['next'])->toBe($count > 4 ? $visible[3]->id : null);
    foreach ($page['items'] as $index => $card) {
        expect($card)->toBe([
            'id' => $visible[$index]->id,
            'name' => $visible[$index]->name,
            'photoCount' => 3,
            'cover' => route('media.photos.show', $visible[$index]->photos()->latest('id')->first()),
        ]);
    }
    if ($page['next']) {
        $more = $this->getJson($url.'?after='.$page['next'])->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')->assertJsonPath('next', null);
        expect($more->json('items.*.id'))->toBe($visible->slice(4)->pluck('id')->all());
    }
    $this->getJson(route('albums.upload-choices'))->assertExactJson([]);
    $this->actingAs($owner)->getJson(route('albums.upload-choices'))->assertOk()
        ->assertJsonCount($count + 2)->assertJsonPath('0.id', $hidden->id)
        ->assertJsonPath('1.id', $empty->id)->assertJsonMissingPath('0.photos');
})->with([1, 5, 10]);

it('checks authentication, ownership and the cursor before returning album metadata', function () {
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $album = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'private']);
    $url = route('profiles.albums.photos', [$owner->username, $album]);

    $this->getJson($url)->assertUnauthorized();
    $this->getJson(route('profiles.albums.index', $owner->username).'?after=10')->assertUnauthorized();
    $this->getJson(route('albums.upload-choices'))->assertUnauthorized();
    $this->actingAs($other)->getJson($url)->assertNotFound();
    $this->actingAs($owner)->getJson(route('profiles.albums.photos', [$other->username, $album]))->assertNotFound();
    $this->getJson($url.'?after=0')->assertUnprocessable()->assertJsonValidationErrors('after');
    $this->getJson($url, ['X-Akonni-History-User' => (string) $other->id])
        ->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
    $this->getJson($url)->assertOk()->assertExactJson(['items' => [], 'next' => null]);
});

it('rechecks friendship, profile privacy and blocks for both metadata and media', function (bool $reverse) {
    Storage::fake('local');
    $owner = User::factory()->create(['profile_is_private' => true]);
    $viewer = User::factory()->create();
    $album = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'public']);
    $photo = ProfilePhoto::factory()->for($album, 'album')->for($owner)->create();
    Storage::put($photo->path, 'photo');
    $url = route('profiles.albums.photos', [$owner->username, $album]);
    $media = route('media.photos.show', $photo);
    $covers = route('profiles.albums.index', $owner->username).'?after='.($album->id + 1);
    $this->actingAs($viewer);
    $this->getJson($covers)->assertNotFound();
    $this->getJson($url)->assertNotFound();
    $owner->update(['profile_is_private' => false]);
    $album->update(['visibility' => 'friends']);
    $friendship = Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $owner->id]);
    $this->getJson($url)->assertNotFound();
    $this->getJson($covers)->assertJsonCount(0, 'items');
    $friendship->update(['status' => 'accepted']);
    $this->getJson($covers)->assertJsonPath('items.0.cover', $media);
    $this->getJson($url)->assertOk()->assertJsonPath('items.0.id', $photo->id);
    $this->get($media)->assertOk()->assertHeader('Cache-Control', 'no-store, private');
    $album->update(['visibility' => 'private']);
    $this->getJson($url)->assertNotFound();
    $this->get($media)->assertNotFound();
    $album->update(['visibility' => 'public']);
    UserBlock::factory()->create([
        'blocker_id' => $reverse ? $viewer->id : $owner->id,
        'blocked_id' => $reverse ? $owner->id : $viewer->id,
    ]);
    $this->getJson($url)->assertNotFound();
    $this->get($media)->assertNotFound();
    $this->getJson($covers)->assertNotFound();
    $this->actingAs($owner)->getJson($url)->assertOk();
    $photo->delete();
    $this->get($media)->assertNotFound();
    $this->getJson($url)->assertExactJson(['items' => [], 'next' => null]);
    $album->delete();
    $this->getJson($url)->assertNotFound();
})->with([false, true]);
