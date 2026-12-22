<?php

use App\Models\Friendship;
use App\Models\ProfileTheme;
use App\Models\SocialPost;
use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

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
