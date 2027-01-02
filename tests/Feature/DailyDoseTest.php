<?php

use App\Models\SocialPost;
use App\Models\User;
use App\Models\UserBlock;
use App\Services\DailyDosePublisher;
use Illuminate\Console\Scheduling\Event;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schedule;
use Inertia\Testing\AssertableInertia as Assert;

/** @return Collection<int, Event> */
function dailyDoseChecks(): Collection
{
    return collect(Schedule::events())
        ->filter(fn (Event $event): bool => str_contains($event->command ?? '', 'akonni:publish-daily-dose'))
        ->values();
}

function dueDailyDose(): Event
{
    return dailyDoseChecks()->sole(fn (Event $event): bool => $event->isDue(app()));
}

it('schedules only the two UTC checks and retains midnight invitation cleanup', function () {
    $checks = dailyDoseChecks();
    $cleanup = collect(Schedule::events())->where('description', 'Delete expired team invitations')->sole();

    expect($checks->pluck('expression')->all())->toBe(['0 0 * * *', '30 0 * * *'])
        ->and($checks->pluck('timezone')->all())->toBe(['UTC', 'UTC'])
        ->and($checks->pluck('repeatSeconds')->all())->toBe([null, null])
        ->and($cleanup->expression)->toBe('0 0 * * *')
        ->and($cleanup->timezone)->toBe('UTC');
});

it('requires a configured official account at both scheduled times', function () {
    config(['daily-dose.account_id' => '']);
    foreach (['00:00', '00:30'] as $time) {
        $this->travelTo(Carbon::parse("2026-12-24 {$time}", 'UTC'));
        expect(dueDailyDose()->filtersPass(app()))->toBeFalse();
    }

    $this->assertDatabaseCount('social_posts', 0);
});

it('publishes at midnight UTC and checks the existing post without fetching again', function () {
    $official = User::factory()->create(['profile_is_private' => false]);
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => '', 'app.timezone' => 'UTC']);
    Http::fake(['en.wikisource.org/*' => Http::response([], 503)]);
    $this->travelTo(Carbon::parse('2026-12-24 00:00', 'UTC'));

    expect(dueDailyDose()->filtersPass(app()))->toBeTrue();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $post = SocialPost::query()->sole();
    expect($post->daily_dose_date)->toBe('2026-12-24');

    $this->travel(30)->minutes();
    expect(dueDailyDose()->filtersPass(app()))->toBeTrue();
    $this->artisan('akonni:publish-daily-dose')
        ->expectsOutput("Daily Dose post #{$post->id} already exists.")
        ->assertSuccessful();
    $this->assertDatabaseCount('social_posts', 1);
    Http::assertSentCount(1);
});

it('publishes only today at the fallback when the primary was missed', function (array $timezone) {
    $official = User::factory()->create(['profile_is_private' => false]);
    config(['daily-dose' => [
        ...Arr::except(config('daily-dose'), 'timezone'),
        'account_id' => $official->id,
        ...$timezone,
    ]]);
    $this->travelTo(Carbon::parse('2026-12-21 00:30', 'UTC'));

    expect(dueDailyDose()->filtersPass(app()))->toBeTrue();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();

    expect(SocialPost::query()->sole()->daily_dose_date)->toBe('2026-12-21');
})->with(['null timezone' => [['timezone' => null]], 'missing timezone' => [[]]]);

it('recovers at the fallback after the primary fails', function () {
    $official = User::factory()->create(['profile_is_private' => true]);
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => '']);
    $this->travelTo(Carbon::parse('2026-12-21 00:00', 'UTC'));

    expect(dueDailyDose()->filtersPass(app()))->toBeTrue();
    expect(fn () => app(DailyDosePublisher::class)->publish())->toThrow(RuntimeException::class, 'Its profile must be public.');
    $this->assertDatabaseCount('social_posts', 0);

    $official->update(['profile_is_private' => false]);
    $this->travel(30)->minutes();
    expect(dueDailyDose()->filtersPass(app()))->toBeTrue();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    expect(SocialPost::query()->sole()->daily_dose_date)->toBe('2026-12-21');
});

it('logs the date and recovery command for each failed scheduled check', function () {
    config(['daily-dose.account_id' => 1]);
    Log::spy();
    $this->travelTo(Carbon::parse('2026-12-21 00:00', 'UTC'));

    foreach (['00:00', '00:30'] as $time) {
        $event = dueDailyDose();
        $event->finish(app(), 1);
        Log::shouldHaveReceived('error')->with("Daily Dose publication failed at the {$time} UTC check.", [
            'date' => '2026-12-21',
            'recovery' => 'php artisan akonni:publish-daily-dose',
        ])->once();
        $this->travel(30)->minutes();
    }
});

it('shares the ten minute overlap lock across the two scheduled checks', function () {
    [$primary, $fallback] = dailyDoseChecks();

    expect($primary->expiresAt)->toBe(10)->and($fallback->expiresAt)->toBe(10);
    expect($primary->shouldSkipDueToOverlapping())->toBeFalse();
    try {
        expect($fallback->shouldSkipDueToOverlapping())->toBeTrue();
    } finally {
        $primary->finish(app(), 0);
    }
});

it('returns the winning post when a manual publisher inserts between the date check and insert', function () {
    $official = User::factory()->create(['profile_is_private' => false]);
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => 'UTC']);
    $this->travelTo(Carbon::parse('2026-12-24 00:00', 'UTC'));
    $winner = null;
    $firstRequest = true;
    Http::fake(['en.wikisource.org/*' => function () use (&$firstRequest, &$winner) {
        if ($firstRequest) {
            $firstRequest = false;
            $winner = app(DailyDosePublisher::class)->publish();
        }

        return Http::response([], 503);
    }]);

    $post = app(DailyDosePublisher::class)->publish();

    expect($post->is($winner))->toBeTrue()->and($post->wasRecentlyCreated)->toBeFalse();
    $this->assertDatabaseCount('social_posts', 1);
});

it('publishes once per local date and preserves each previous feed post', function () {
    [$official, $viewer] = User::factory()->count(2)->create();
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => 'America/Los_Angeles']);
    Http::fake(['en.wikisource.org/*' => Http::response([], 503)]);
    $this->travelTo(Carbon::parse('2026-12-22 07:55:00', 'UTC'));

    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $first = SocialPost::query()->sole();
    expect($first->daily_dose_date)->toBe('2026-12-21')
        ->and($first->daily_dose_source['category'])->toBe('motivation');

    $this->travel(15)->minutes();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $second = SocialPost::query()->latest('id')->firstOrFail();
    $this->actingAs($viewer)->get(route('dashboard', $viewer->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page
            ->where('dailyDosePostId', $second->id)
            ->where('activity.0.id', $second->id)
            ->where('activity.0.dailyDose.category', 'quote')
            ->where('activity.1.id', $first->id));
    $this->assertDatabaseCount('social_posts', 2);

    expect(fn () => SocialPost::factory()->for($official, 'author')->create([
        'daily_dose_date' => $first->daily_dose_date,
    ]))->toThrow(UniqueConstraintViolationException::class);
});

it('stores and credits only the reviewed excerpt and does not fetch it on page requests', function () {
    [$official, $viewer] = User::factory()->count(2)->create();
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => 'UTC']);
    $this->travelTo(Carbon::parse('2026-12-24 09:00:00', 'UTC'));
    $excerpt = 'Trust thyself: every heart vibrates to that iron string.';
    Http::fake(['en.wikisource.org/*' => Http::response(['parse' => ['text' => "<p>{$excerpt} Unreviewed extra text.</p>"]])]);

    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $post = SocialPost::query()->sole();
    $this->actingAs($viewer)->get(route('dashboard', $viewer->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page
            ->where('dailyDosePostId', $post->id)
            ->where('activity.0.body', $excerpt)
            ->where('activity.0.dailyDose.author', 'Ralph Waldo Emerson')
            ->where('activity.0.dailyDose.sourceUrl', 'https://en.wikisource.org/wiki/Page:Essays_(1841).djvu/51'));
    expect($post->user_id)->toBe($official->id)
        ->and($post->daily_dose_source['permission'])->toContain('Public-domain');
    Http::assertSentCount(1);

    $this->travel(2)->days();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    expect(SocialPost::query()->latest('id')->firstOrFail()->body)->not->toBe($excerpt);
    Http::assertSentCount(1);
});

it('falls back to a different original on later quote days when the external source fails', function () {
    $official = User::factory()->create();
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => 'UTC']);
    $this->travelTo(Carbon::parse('2026-12-24 09:00:00', 'UTC'));
    Http::fake(['en.wikisource.org/*' => Http::failedConnection()]);

    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $this->travel(2)->days();
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();

    $posts = SocialPost::query()->orderBy('id')->get();
    expect($posts)->toHaveCount(2)
        ->and($posts[0]->body)->not->toBe($posts[1]->body)
        ->and($posts[0]->daily_dose_source['attribution'])->toBe('Akonni original')
        ->and($posts[0]->daily_dose_source['author'])->toBeNull()
        ->and($posts[1]->daily_dose_source['source_url'])->toBeNull();
});

it('shares the official post discussion and respects the existing block and editing rules', function () {
    [$official, $viewer] = User::factory()->count(2)->create();
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => 'UTC']);
    $this->travelTo(Carbon::parse('2026-12-21 09:00:00', 'UTC'));
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $post = SocialPost::query()->sole();
    $home = route('dashboard', $viewer->currentTeam->slug);

    $this->actingAs($viewer)->withHeader('X-Akonni-Reaction-Version', '1')->postJson(route('posts.react', $post), ['type' => 'love'])->assertOk();
    $this->postJson(route('posts.comments.store', $post), ['body' => 'This made me smile.'])->assertCreated();
    $this->get($home)->assertInertia(fn (Assert $page) => $page
        ->where('dailyDosePostId', $post->id)
        ->where('activity.0.id', $post->id)
        ->where('activity.0.discussion.counts.love', 1)
        ->where('activity.0.discussion.commentCount', 1));
    $this->get(route('profiles.show', $official->username))->assertInertia(fn (Assert $page) => $page
        ->where('profile.posts.0.id', $post->id)
        ->where('profile.posts.0.discussion.thread.items.0.body', 'This made me smile.'));

    $this->actingAs($official)->patch(route('posts.update', $post), ['body' => 'Changed', 'visibility' => 'public'])->assertForbidden();
    $this->delete(route('posts.destroy', $post))->assertForbidden();
    UserBlock::factory()->create(['blocker_id' => $viewer->id, 'blocked_id' => $official->id]);
    $this->actingAs($viewer)->get($home)->assertInertia(fn (Assert $page) => $page
        ->where('dailyDosePostId', null)->has('activity', 0));
});

it('keeps past jokes in the feed and leaves them out of the Welcome card', function () {
    [$official, $viewer] = User::factory()->count(2)->create();
    config(['daily-dose.account_id' => $official->id, 'daily-dose.timezone' => 'UTC']);
    $this->travelTo(Carbon::parse('2026-12-21 09:00:00', 'UTC'));
    $this->artisan('akonni:publish-daily-dose')->assertSuccessful();
    $message = SocialPost::query()->sole();
    $joke = SocialPost::factory()->for($official, 'author')->create([
        'visibility' => 'public',
        'daily_dose_date' => '2026-12-22',
        'daily_dose_source' => [...$message->daily_dose_source, 'category' => 'joke'],
    ]);

    $this->actingAs($viewer)->get(route('dashboard', $viewer->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page
            ->where('dailyDosePostId', $message->id)
            ->where('activity.0.id', $joke->id)
            ->where('activity.1.id', $message->id));
});
