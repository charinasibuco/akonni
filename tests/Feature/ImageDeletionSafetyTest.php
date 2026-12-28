<?php

use App\Models\PhotoAlbum;
use App\Models\ProfilePhoto;
use App\Models\Testimonial;
use App\Models\User;
use App\Services\AvatarVariants;
use Illuminate\Database\Events\TransactionCommitted;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Storage;

it('retains the album photo if deletion rolls back', function (bool $wholeAlbum) {
    Storage::fake();
    $owner = User::factory()->create();
    $album = PhotoAlbum::factory()->create(['user_id' => $owner->id]);
    $photo = ProfilePhoto::factory()->create([
        'user_id' => $owner->id, 'photo_album_id' => $album->id, 'path' => "profiles/albums/{$owner->id}/photo.jpg",
    ]);
    Storage::put($photo->path, 'photo');
    $model = $wholeAlbum ? $album : $photo;
    $model::deleted(fn () => throw new RuntimeException('Deletion failed'));
    $this->actingAs($owner)->withoutExceptionHandling();

    expect(fn () => $this->delete(route($wholeAlbum ? 'albums.destroy' : 'photos.destroy', $model)))
        ->toThrow(RuntimeException::class, 'Deletion failed');

    $this->assertModelExists($album);
    $this->assertModelExists($photo);
    Storage::assertExists($photo->path);
})->with([true, false]);

it('removes album files only when their last reference is deleted', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $first = PhotoAlbum::factory()->create(['user_id' => $owner->id]);
    $second = PhotoAlbum::factory()->create(['user_id' => $owner->id]);
    $path = "profiles/albums/{$owner->id}/photo.jpg";
    Storage::put($path, 'photo');
    foreach ([$first, $second] as $album) {
        $photo = $album->photos()->create(['user_id' => $owner->id, 'path' => $path]);
    }

    $this->actingAs($owner)->delete(route('albums.destroy', $first))->assertRedirect();
    $this->assertModelMissing($first);
    Storage::assertExists($path);
    $this->delete(route('photos.destroy', $photo))->assertRedirect();
    $this->assertModelMissing($photo);
    Storage::assertMissing($path);
});

it('keeps account media when a deletion rolls back after the database cascade', function () {
    Storage::fake();
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/old.jpg']);
    Storage::put($owner->avatar_path, 'avatar');
    $note = Testimonial::factory()->create(['author_id' => $owner->id, 'image_path' => 'discussion/images/note.jpg']);
    Storage::put($note->image_path, 'note');
    User::deleted(fn () => throw new RuntimeException('Deletion failed'));

    expect(fn () => $owner->delete())->toThrow(RuntimeException::class, 'Deletion failed');

    $this->assertModelExists($owner);
    $this->assertModelExists($note);
    Storage::assertExists([$owner->avatar_path, $note->image_path]);
});

it('preserves shared account media and cleans unreferenced friend note images', function () {
    Storage::fake();
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/shared.jpg']);
    $other = User::factory()->create(['avatar_path' => $owner->avatar_path]);
    $note = Testimonial::factory()->create(['profile_user_id' => $owner->id, 'author_id' => $other->id, 'image_path' => 'discussion/images/note.jpg']);
    Storage::put($owner->avatar_path, 'avatar');
    Storage::put($note->image_path, 'note');

    $owner->delete();

    $this->assertModelMissing($owner);
    $this->assertModelMissing($note);
    Storage::assertExists($other->avatar_path);
    Storage::assertMissing($note->image_path);
});

it('keeps the previous avatar on rollback and only cleans verified unreferenced candidates', function (bool $verificationFails) {
    Storage::fake();
    Exceptions::fake();
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/old.jpg']);
    Storage::put($owner->avatar_path, 'old');
    User::updated(fn () => throw new RuntimeException('Replacement failed'));
    if ($verificationFails) {
        DB::connection()->beforeExecuting(function (string $sql): void {
            if (str_contains($sql, 'profile_themes')) {
                throw new RuntimeException('Reference lookup failed');
            }
        });
    }
    $this->actingAs($owner)->withoutExceptionHandling();

    expect(fn () => $this->post(route('profile-settings.avatar'), [
        'avatar' => UploadedFile::fake()->image('replacement.jpg', 600, 600),
    ]))->toThrow(RuntimeException::class, 'Replacement failed');

    expect($owner->fresh()->avatar_path)->toBe($owner->avatar_path);
    Storage::assertExists($owner->avatar_path);
    expect(Storage::allFiles())->toHaveCount($verificationFails ? 4 : 1);
    if ($verificationFails) {
        Exceptions::assertReported(fn (RuntimeException $error) => str_contains($error->getMessage(), 'references could not be verified'));
    }
})->with([true, false]);

it('preserves a committed avatar, its original and both variants after a lost acknowledgement', function () {
    Storage::fake();
    $owner = User::factory()->create(['avatar_path' => 'profiles/avatars/old.jpg']);
    Storage::put($owner->avatar_path, 'old');
    $thrown = false;
    $initialLevel = DB::transactionLevel();
    Event::listen(TransactionCommitted::class, function () use (&$thrown, $initialLevel): void {
        if (! $thrown && DB::transactionLevel() === $initialLevel) {
            $thrown = true;
            throw new RuntimeException('Lost acknowledgement');
        }
    });
    $this->actingAs($owner)->withoutExceptionHandling();

    expect(fn () => $this->post(route('profile-settings.avatar'), [
        'avatar' => UploadedFile::fake()->image('replacement.jpg', 600, 600),
        'avatar_original' => UploadedFile::fake()->image('original.jpg', 900, 800),
    ]))->toThrow(RuntimeException::class, 'Lost acknowledgement');

    $current = $owner->fresh();
    expect($current->avatar_path)->not->toBe($owner->avatar_path);
    Storage::assertExists([$current->avatar_path, $current->avatar_original_path, ...AvatarVariants::paths($owner->id, $current->avatar_path)]);
    Storage::assertExists($owner->avatar_path);
});
