<?php

use App\Models\Friendship;
use App\Models\ProfileTheme;
use App\Models\SocialPost;
use App\Models\Testimonial;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

it('lists only eligible friends on the dedicated Friend Note composer and sends notes from it', function () {
    [$author, $friend, $pending, $blocked, $stranger, $official] = User::factory()->count(6)->create();
    config(['daily-dose.account_id' => $official->id]);

    Friendship::factory()->create(['requester_id' => $friend->id, 'addressee_id' => $author->id, 'status' => 'accepted']);
    Friendship::factory()->create(['requester_id' => $author->id, 'addressee_id' => $pending->id]);
    Friendship::factory()->create(['requester_id' => $author->id, 'addressee_id' => $blocked->id, 'status' => 'accepted']);
    Friendship::factory()->create(['requester_id' => $author->id, 'addressee_id' => $official->id, 'status' => 'accepted']);
    UserBlock::factory()->create(['blocker_id' => $blocked->id, 'blocked_id' => $author->id]);

    $this->actingAs($author)->get(route('testimonials.create'))
        ->assertInertia(fn (Assert $page) => $page->component('social/friend-notes')
            ->has('friends', 1)
            ->where('friends.0.id', $friend->id)
            ->where('friends.0.name', $friend->name)
            ->where('friends.0.username', $friend->username));

    $this->actingAs($author)->from(route('testimonials.create'))
        ->post(route('testimonials.store', $friend), ['body' => 'A favourite memory', 'prompt' => 'core_memory'])
        ->assertRedirect(route('testimonials.create'));

    $this->assertDatabaseHas('testimonials', [
        'author_id' => $author->id,
        'profile_user_id' => $friend->id,
        'body' => 'A favourite memory',
        'prompt' => 'core_memory',
        'status' => 'pending',
    ]);

    $this->actingAs($author)->post(route('testimonials.store', $stranger), ['body' => 'A note'])->assertForbidden();
});

it('allows visitors to toggle love on an active profile theme and notifies the owner', function () {
    [$owner, $visitor] = User::factory()->count(2)->create();
    $theme = ProfileTheme::factory()->create([
        'user_id' => $owner->id,
        'is_active' => true,
    ]);

    $this->actingAs($visitor)
        ->post(route('profiles.theme-love', $owner->username))
        ->assertRedirect();

    expect($theme->lovers()->count())->toBe(1)
        ->and($owner->unreadNotifications()->where('data->activity', 'theme_love')->count())->toBe(1);

    $this->actingAs($visitor)
        ->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('themeLove.count', 1)
            ->where('themeLove.loved', true)
            ->where('themeLove.canReact', true));

    $this->actingAs($visitor)
        ->post(route('profiles.theme-love', $owner->username))
        ->assertRedirect();

    expect($theme->lovers()->count())->toBe(0);

    $this->actingAs($owner)
        ->post(route('profiles.theme-love', $owner->username))
        ->assertForbidden();
});

it('allows friends to upload photos in shoutouts and testimonials', function () {
    Storage::fake();
    [$owner, $friend, $stranger] = User::factory()->count(3)->create();

    Friendship::query()->create([
        'requester_id' => $owner->id,
        'addressee_id' => $friend->id,
        'status' => 'accepted',
        'accepted_at' => now(),
    ]);

    $shoutoutImage = UploadedFile::fake()->image('shoutout.jpg', 300, 300);
    $this->actingAs($friend)
        ->post(route('shoutouts.store', $owner->username), [
            'body' => 'Cool page!',
            'image' => $shoutoutImage,
        ])
        ->assertRedirect();

    $shoutout = SocialPost::query()->where('kind', 'shoutout')->sole();
    expect($shoutout->image_path)->not->toBeNull();
    Storage::disk()->assertExists($shoutout->image_path);

    $testimonialImage = UploadedFile::fake()->image('memory.png', 300, 300);
    $this->actingAs($friend)
        ->post(route('testimonials.store', $owner->id), [
            'body' => '',
            'prompt' => 'core_memory',
            'image' => $testimonialImage,
        ])
        ->assertRedirect();

    $testimonial = Testimonial::query()->sole();
    expect($testimonial->image_path)->not->toBeNull()
        ->and($testimonial->prompt)->toBe('core_memory');
    Storage::disk()->assertExists($testimonial->image_path);

    $this->actingAs($friend)
        ->post(route('testimonials.store', $owner->id), [
            'body' => 'Invalid prompt test',
            'prompt' => 'not_a_real_prompt',
        ])
        ->assertSessionHasErrors('prompt');

    $this->actingAs($stranger)
        ->get(route('media.testimonial-image', $testimonial))
        ->assertNotFound();

    $this->actingAs($friend)
        ->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.testimonials.0.id', $testimonial->id)
            ->where('profile.testimonials.0.status', 'pending')
            ->where('profile.testimonials.0.isAuthor', true));

    $this->actingAs($owner)
        ->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('pendingTestimonialsCount', 1)
            ->where('approvedTestimonialsCount', 0));

    $this->actingAs($stranger)
        ->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('pendingTestimonialsCount', 0)
            ->where('approvedTestimonialsCount', 0));

    $this->actingAs($friend)
        ->patch(route('testimonials.update', $testimonial), [
            'body' => 'Updated memory!',
            'prompt' => 'how_we_met',
        ])
        ->assertRedirect();

    expect($testimonial->fresh()->body)->toBe('Updated memory!')
        ->and($testimonial->fresh()->prompt)->toBe('how_we_met');

    $this->actingAs($stranger)
        ->patch(route('testimonials.update', $testimonial), [
            'body' => 'Hacked!',
        ])
        ->assertForbidden();

    $this->actingAs($owner)
        ->get(route('media.testimonial-image', $testimonial))
        ->assertOk();

    $this->actingAs($owner)
        ->patch(route('testimonials.update', $testimonial), ['status' => 'approved'])
        ->assertRedirect();

    $this->actingAs($friend)
        ->patch(route('testimonials.update', $testimonial), [
            'body' => 'Too late to edit',
        ])
        ->assertForbidden();

    $this->actingAs($stranger)
        ->get(route('media.testimonial-image', $testimonial))
        ->assertOk();

    $path = $testimonial->image_path;
    $this->actingAs($owner)
        ->delete(route('testimonials.destroy', $testimonial))
        ->assertRedirect();

    Storage::disk()->assertMissing($path);
});

it('allows the recipient and author to discuss a Friend Note while preserving its approval privacy', function () {
    [$owner, $friend, $stranger] = User::factory()->count(3)->create();
    $note = Testimonial::factory()->create(['profile_user_id' => $owner->id, 'author_id' => $friend->id]);

    $this->actingAs($owner)
        ->withHeader('X-Akonni-Reaction-Version', '1')->post(route('testimonials.react', $note), ['reaction' => 'love'])
        ->assertRedirect();
    $this->actingAs($owner)
        ->post(route('testimonials.comment', $note), ['body' => 'I remember that day!'])
        ->assertRedirect();

    expect($note->fresh()->reaction)->toBe('love');
    $this->assertDatabaseHas('testimonial_comments', ['testimonial_id' => $note->id, 'user_id' => $owner->id, 'body' => 'I remember that day!']);
    expect($friend->unreadNotifications()->where('data->activity', 'testimonial_comment')->count())->toBe(1);

    $this->actingAs($friend)->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.testimonials.0.canComment', true)
            ->where('profile.testimonials.0.comments.0.body', 'I remember that day!')
            ->where('profile.testimonials.0.comments.0.author.username', $owner->username));

    $this->actingAs($stranger)->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page->has('profile.testimonials', 0));
    $this->actingAs($stranger)->post(route('testimonials.comment', $note), ['body' => 'Intruding'])->assertForbidden();

    $this->actingAs($friend)->post(route('testimonials.comment', $note), ['body' => 'Me too!'])->assertRedirect();
    $this->actingAs($friend)->post(route('testimonials.comment', $note), ['body' => ''])->assertSessionHasErrors('body');
    $this->actingAs($friend)->post(route('testimonials.comment', $note), ['body' => str_repeat('a', 1001)])->assertSessionHasErrors('body');
    expect($note->comments()->count())->toBe(2)
        ->and($owner->unreadNotifications()->where('data->activity', 'testimonial_comment')->count())->toBe(1);

    $this->actingAs($owner)->patch(route('testimonials.update', $note), ['status' => 'approved'])->assertRedirect();
    $this->actingAs($stranger)->get(route('profiles.show', $owner->username))
        ->assertInertia(fn (Assert $page) => $page
            ->where('profile.testimonials.0.canComment', false)
            ->has('profile.testimonials.0.comments', 2));

    $this->actingAs($owner)->patch(route('testimonials.update', $note), ['status' => 'rejected'])->assertRedirect();
    $this->actingAs($owner)->post(route('testimonials.comment', $note), ['body' => 'Rejected'])->assertForbidden();
    $this->actingAs($owner)->patch(route('testimonials.update', $note), ['status' => 'approved'])->assertRedirect();

    UserBlock::factory()->create(['blocker_id' => $owner->id, 'blocked_id' => $friend->id]);
    $this->actingAs($owner)->post(route('testimonials.comment', $note), ['body' => 'Blocked'])->assertForbidden();
    $this->actingAs($friend)->post(route('testimonials.comment', $note), ['body' => 'Blocked'])->assertForbidden();
    $this->actingAs($owner)->delete(route('testimonials.destroy', $note))->assertRedirect();
    $this->assertDatabaseMissing('testimonial_comments', ['testimonial_id' => $note->id]);
});
