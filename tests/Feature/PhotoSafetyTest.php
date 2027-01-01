<?php

use App\Models\ContentReport;
use App\Models\Friendship;
use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\SocialPost;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Storage;

it('accepts photo reports only for visible albums and profiles', function (string $visibility, bool $private, ?string $friendship, ?string $block, bool $visible) {
    $owner = User::factory()->create(['profile_is_private' => $private]);
    $viewer = User::factory()->create();
    $album = PhotoAlbum::factory()->for($owner)->create(['visibility' => $visibility]);
    $photo = ProfilePhoto::factory()->for($album, 'album')->for($owner)->create();
    if ($friendship) {
        Friendship::factory()->create(['requester_id' => $viewer->id, 'addressee_id' => $owner->id, 'status' => $friendship]);
    }
    if ($block) {
        UserBlock::factory()->create([
            'blocker_id' => $block === 'owner' ? $owner->id : $viewer->id,
            'blocked_id' => $block === 'owner' ? $viewer->id : $owner->id,
        ]);
    }

    $target = ['target_type' => 'photo', 'target_id' => $photo->id];
    $response = $this->actingAs($viewer)->post(route('content-reports.store'), $target + ['reason' => 'spam']);

    if ($visible) {
        $response->assertRedirect();
        $this->assertDatabaseHas('content_reports', $target + ['reporter_id' => $viewer->id, 'status' => 'pending']);
    } else {
        $response->assertNotFound();
        $this->assertDatabaseMissing('content_reports', $target);
    }
})->with([
    'public album' => ['public', false, null, null, true],
    'private album' => ['private', false, null, null, false],
    'private album even for friends' => ['private', false, 'accepted', null, false],
    'friends only with pending request' => ['friends', false, 'pending', null, false],
    'friends only with accepted request' => ['friends', false, 'accepted', null, true],
    'private profile' => ['public', true, null, null, false],
    'private profile with accepted friend' => ['friends', true, 'accepted', null, true],
    'blocked by owner' => ['public', false, 'accepted', 'owner', false],
    'blocked by viewer' => ['public', false, 'accepted', 'viewer', false],
]);

it('rejects reporting your own photo or a missing photo', function () {
    $owner = User::factory()->create();
    $album = PhotoAlbum::factory()->for($owner)->create(['visibility' => 'private']);
    $photo = ProfilePhoto::factory()->for($album, 'album')->for($owner)->create();
    $payload = ['target_type' => 'photo', 'target_id' => $photo->id, 'reason' => 'spam'];

    $this->actingAs($owner)->postJson(route('content-reports.store'), $payload)->assertUnprocessable();
    $this->postJson(route('content-reports.store'), ['target_id' => $photo->id + 1] + $payload)->assertNotFound();
    $this->assertDatabaseCount('content_reports', 0);
});

describe('moderator photo removal', function () {
    beforeEach(function () {
        Storage::fake('local');
        $owner = User::factory()->create();
        $album = PhotoAlbum::factory()->for($owner)->create();
        $this->photo = ProfilePhoto::factory()->for($album, 'album')->for($owner)->create([
            'path' => "profiles/albums/{$album->id}/photo.webp",
        ]);
        Storage::put($this->photo->path, 'photo');
        $this->report = ContentReport::factory()->create(['target_type' => 'photo', 'target_id' => $this->photo->id]);
        $this->moderator = User::factory()->create();
        $this->moderator->forceFill(['is_moderator' => true])->save();
        $this->url = route('moderation.reports.update', $this->report);
    });

    it('keeps the photo and file when a non-moderator attempts removal or a moderator dismisses the report', function () {
        $this->actingAs($this->report->reporter)->patch($this->url, ['status' => 'resolved'])->assertForbidden();
        expect($this->report->fresh()->status)->toBe('pending');
        $this->actingAs($this->moderator)->patch($this->url, ['status' => 'dismissed'])->assertRedirect();
        expect($this->report->fresh()->status)->toBe('dismissed');
        $this->assertModelExists($this->photo);
        Storage::assertExists($this->photo->path);
    });

    it('removes the reported photo but preserves the file while another album references it', function () {
        $album = PhotoAlbum::factory()->for($this->photo->user)->create();
        $shared = ProfilePhoto::factory()->for($album, 'album')->for($this->photo->user)->create(['path' => $this->photo->path]);

        $this->actingAs($this->moderator)->patch($this->url, ['status' => 'resolved'])->assertRedirect();

        $this->assertModelMissing($this->photo);
        $this->assertModelExists($shared);
        Storage::assertExists($shared->path);
        expect($this->report->fresh()->status)->toBe('resolved');
    });

    it('retains the file when another post references it or reference verification fails', function (bool $uncertain) {
        Exceptions::fake();
        $post = SocialPost::factory()->create(['image_path' => $this->photo->path]);
        if ($uncertain) {
            DB::table('social_posts')->where('id', $post->id)->update(['image_path' => null, 'extra_image_paths' => '[null]']);
        }

        $this->actingAs($this->moderator)->patch($this->url, ['status' => 'resolved'])->assertRedirect();

        $this->assertModelMissing($this->photo);
        Storage::assertExists($this->photo->path);
        expect($this->report->fresh()->status)->toBe('resolved');
        if ($uncertain) {
            Exceptions::assertReported(fn (RuntimeException $exception) => $exception->getMessage() === 'Image upload references could not be verified. Retained media for review.');
        } else {
            Exceptions::assertNothingReported();
        }
    })->with(['shared post' => [false], 'invalid gallery metadata' => [true]]);

    it('allows a moderator to resolve a report after the owner has removed the photo', function () {
        $this->actingAs($this->photo->user)->delete(route('photos.destroy', $this->photo))->assertRedirect();
        $this->actingAs($this->moderator)->patch($this->url, ['status' => 'resolved'])->assertRedirect();

        $this->assertModelMissing($this->photo);
        Storage::assertMissing($this->photo->path);
        expect($this->report->fresh()->status)->toBe('resolved');
        $this->patch($this->url, ['status' => 'resolved'])->assertNotFound();
    });

    it('releases an unreferenced file only after the outer transaction commits', function () {
        DB::transaction(function () {
            $this->actingAs($this->moderator)->patch($this->url, ['status' => 'resolved'])->assertRedirect();
            $this->assertModelMissing($this->photo);
            Storage::assertExists($this->photo->path);
        });

        Storage::assertMissing($this->photo->path);
        $this->assertDatabaseHas('content_reports', ['id' => $this->report->id, 'status' => 'resolved', 'reviewed_by' => $this->moderator->id]);
    });

    it('rolls back photo removal and retains the file if the report update fails', function () {
        ContentReport::updating(fn () => throw new RuntimeException('Simulated review failure'));

        $this->actingAs($this->moderator)->patch($this->url, ['status' => 'resolved'])->assertServerError();

        $this->assertModelExists($this->photo);
        Storage::assertExists($this->photo->path);
        expect($this->report->fresh()->status)->toBe('pending');
    });

    it('reports failed storage cleanup without undoing moderation or exposing the private path', function (bool $throws) {
        Exceptions::fake();
        $disk = Storage::disk();
        $failingDisk = Mockery::mock();
        $deletion = $failingDisk->shouldReceive('delete')->once()->with([$this->photo->path]);
        if ($throws) {
            $deletion->andThrow(new RuntimeException($this->photo->path));
        } else {
            $deletion->andReturnFalse();
        }
        Storage::shouldReceive('disk')->andReturn($failingDisk);

        $this->actingAs($this->moderator)->patch($this->url, ['status' => 'resolved'])->assertRedirect();

        $this->assertModelMissing($this->photo);
        expect($this->report->fresh()->status)->toBe('resolved');
        $disk->assertExists($this->photo->path);
        Exceptions::assertReported(fn (RuntimeException $exception) => $exception->getMessage() === 'Unreferenced image cleanup failed.');
    })->with(['storage throws' => [true], 'storage returns false' => [false]]);
});
