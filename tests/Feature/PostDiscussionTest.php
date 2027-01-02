<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\ContentReport;
use App\Models\Friendship;
use App\Models\PostComment;
use App\Models\PostReaction;
use App\Models\SocialPost;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->withHeader('X-Akonni-Reaction-Version', '1');
});

it('sends post comment and reaction notifications that open the original discussion', function () {
    [$owner, $viewer] = User::factory()->count(2)->create();
    $post = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'public']);
    $newer = SocialPost::factory()->for($owner, 'author')->count(40)->create();
    $link = route('profiles.show', ['user' => $owner->username, 'post' => $post->id]).'#post-'.$post->id;

    $this->actingAs($viewer)->postJson(route('posts.react', $post), ['type' => 'haha'])->assertOk();
    $this->postJson(route('posts.react', $post), ['type' => 'love'])->assertOk();
    $this->postJson(route('posts.react', $post), ['type' => 'love'])->assertOk();
    $this->postJson(route('posts.comments.store', $post), ['body' => 'Great update.'])->assertCreated();

    $notifications = $owner->unreadNotifications()->get()->keyBy('data.activity');
    expect($owner->unreadNotifications()->count())->toBe(2)
        ->and($notifications['post_reaction']->data['url'])->toBe($link)
        ->and($notifications['post_comment']->data['actor_id'])->toBe($viewer->id)
        ->and($notifications['post_comment']->data['url'])->toBe($link);

    $this->actingAs($owner)->getJson(route('notifications.counts'))->assertOk()->assertJsonPath('notifications', 2);
    $this->get($link)->assertInertia(fn (Assert $page) => $page
        ->where('profile.postCount', 41)
        ->has('profile.posts', 40)
        ->where('profile.posts.0.id', $newer->last()->id)
        ->where('profile.posts.38.id', $newer[1]->id)
        ->where('profile.posts.39.id', $post->id)
        ->where('profile.posts.39.focused', true)
        ->where('profile.posts.39.discussion.thread.items.0.body', 'Great update.'));
});

it('refreshes only the signed-in owners feed or profile updates after publication', function () {
    [$owner, $viewer] = User::factory()->count(2)->create();
    $post = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'private']);
    $this->actingAs($owner);
    $headers = [
        'X-Inertia' => 'true',
        'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
        'X-Akonni-Post-User' => (string) $owner->id,
    ];
    $home = route('dashboard', $owner->currentTeam->slug);
    $profile = route('profiles.show', $owner->username);

    $this->get($home, [...$headers, 'X-Inertia-Partial-Component' => 'dashboard', 'X-Inertia-Partial-Data' => 'activity'])
        ->assertOk()->assertJsonCount(1, 'props.activity')->assertJsonPath('props.activity.0.id', $post->id)
        ->assertJsonMissingPath('props.slamBookSuggestion')->assertJsonMissingPath('props.onlineFriends');
    $this->get($profile, [...$headers, 'X-Inertia-Partial-Component' => 'profiles/show', 'X-Inertia-Partial-Data' => 'profile.posts,profile.postCount'])
        ->assertOk()->assertJsonCount(1, 'props.profile.posts')->assertJsonPath('props.profile.posts.0.id', $post->id)
        ->assertJsonPath('props.profile.postCount', 1)->assertJsonMissingPath('props.profile.soundtrack')
        ->assertJsonMissingPath('props.profile.cover');
    $this->actingAs($viewer)->get($profile, $headers)->assertForbidden()->assertHeader('X-Akonni-Account-Changed', '1');
    $this->get(route('dashboard', $viewer->currentTeam->slug), $headers)->assertForbidden();
});

it('keeps new publications above the focused post during a profile refresh', function () {
    Storage::fake();
    $owner = User::factory()->create();
    $this->actingAs($owner);
    $older = SocialPost::factory()->for($owner, 'author')->create(['created_at' => now()->subDay()]);
    $profile = route('profiles.show', ['user' => $owner->username, 'post' => $older->id]);
    $headers = ['X-Akonni-Post-User' => (string) $owner->id];
    $published = $this->post(route('posts.store'), [
        'visibility' => 'private', 'images' => [UploadedFile::fake()->image('photo.jpg')],
    ], [...$headers, 'Accept' => 'application/json', 'X-Akonni-Image-Workflow' => 'master-v1',
        'X-Akonni-Submission-Id' => (string) Str::uuid()])->assertCreated();

    $this->get($profile, [
        ...$headers,
        'X-Inertia' => 'true',
        'X-Inertia-Version' => app(HandleInertiaRequests::class)->version(request()),
        'X-Inertia-Partial-Component' => 'profiles/show',
        'X-Inertia-Partial-Data' => 'profile.posts,profile.postCount',
    ])->assertOk()
        ->assertJsonPath('props.profile.postCount', 2)
        ->assertJsonPath('props.profile.posts.0.id', $published->json('id'))
        ->assertJsonPath('props.profile.posts.1.id', $older->id)
        ->assertJsonPath('props.profile.posts.1.focused', true);
});

it('orders posts and wall notes by creation time then ID even after edits and reactions', function () {
    [$owner, $friend] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $owner->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $this->freezeSecond();
    $newer = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'public']);
    $older = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'public', 'created_at' => now()->subDay()]);
    $note = SocialPost::factory()->for($friend, 'author')->create(['kind' => 'shoutout', 'profile_user_id' => $owner->id]);
    $this->travel(1)->minute();
    $this->actingAs($friend)->postJson(route('posts.react', $older), ['type' => 'love'])->assertOk();
    $this->postJson(route('posts.comments.store', $older), ['body' => 'A comment'])->assertCreated();
    $this->actingAs($owner)->patch(route('posts.update', $older), ['body' => 'Edited caption', 'visibility' => 'public'])->assertSessionHasNoErrors();

    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page
        ->has('profile.posts', 3)
        ->where('profile.posts.0.id', $note->id)
        ->where('profile.posts.1.id', $newer->id)
        ->where('profile.posts.2.id', $older->id)
        ->where('profile.posts.2.body', 'Edited caption')
        ->where('profile.posts.2.discussion.commentCount', 1)
        ->where('profile.posts.2.discussion.counts.love', 1));
});

it('does not expose a private or deleted post through a focused profile URL', function () {
    [$owner, $viewer] = User::factory()->count(2)->create();
    $post = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'private']);
    $link = route('profiles.show', ['user' => $owner->username, 'post' => $post->id]);
    $this->actingAs($viewer)->get($link)->assertInertia(fn (Assert $page) => $page
        ->has('profile.posts', 0)->where('profile.postCount', 0));
    $post->delete();
    $this->actingAs($owner)->get($link)->assertInertia(fn (Assert $page) => $page
        ->has('profile.posts', 0)->where('profile.postCount', 0));
});

it('skips post notifications from the owner and from members hidden by privacy rules', function () {
    $owner = User::factory()->create();
    $privateViewer = User::factory()->create(['profile_is_private' => true]);
    $post = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'public']);

    foreach ([$owner, $privateViewer] as $actor) {
        $this->actingAs($actor)->postJson(route('posts.react', $post), ['type' => 'happy'])->assertOk();
        $this->postJson(route('posts.comments.store', $post), ['body' => 'An update.'])->assertCreated();
    }

    expect($owner->notifications()->count())->toBe(0);
});

it('lets the author edit or delete a post from the feed and profile', function () {
    [$author, $friend] = User::factory()->count(2)->create();
    Friendship::factory()->create(['requester_id' => $author->id, 'addressee_id' => $friend->id, 'status' => 'accepted']);
    $post = SocialPost::factory()->for($author, 'author')->create(['body' => 'First draft', 'visibility' => 'public']);
    $profile = route('profiles.show', $author->username);
    $edit = route('posts.update', $post);
    $delete = route('posts.destroy', $post);
    $changes = ['body' => 'Edited update', 'visibility' => 'private'];

    $this->patch($edit, $changes)->assertRedirect(route('login'));
    $this->actingAs($friend)->get($profile)->assertInertia(fn (Assert $page) => $page->where('profile.posts.0.canManage', false));
    $this->get(route('dashboard', $friend->currentTeam->slug))
        ->assertInertia(fn (Assert $page) => $page->where('activity.0.canManage', false));
    $this->patch($edit, $changes)->assertForbidden();
    $this->delete($delete)->assertForbidden();
    expect($post->fresh()->body)->toBe('First draft');

    $this->actingAs($author)->patch($edit, ['body' => '', 'visibility' => 'invalid'])->assertInvalid(['body', 'visibility']);
    $this->patch($edit, ['body' => str_repeat('a', 1001), 'visibility' => 'public'])->assertInvalid('body');
    $feed = route('dashboard', $author->currentTeam->slug);
    $this->from($feed)->patch($edit, $changes)->assertRedirect($feed);
    $this->get($feed)->assertInertia(fn (Assert $page) => $page
        ->where('activity.0.canManage', true)
        ->where('activity.0.body', $changes['body'])
        ->where('activity.0.visibility', $changes['visibility']));
    $this->get($profile)->assertInertia(fn (Assert $page) => $page
        ->where('profile.posts.0.canManage', true)->where('profile.posts.0.body', $changes['body']));
    $this->actingAs($friend)->get($profile)->assertInertia(fn (Assert $page) => $page->has('profile.posts', 0));
    $this->actingAs($author)->from($profile)->delete($delete)->assertRedirect($profile);
    $this->assertModelMissing($post);
});

it('can remove the text from a photo post while keeping its images and discussion', function () {
    Storage::fake();
    $author = User::factory()->create();
    $this->actingAs($author)->post(route('posts.store'), [
        'body' => 'A caption', 'visibility' => 'public',
        'images' => [UploadedFile::fake()->image('one.jpg'), UploadedFile::fake()->image('two.jpg')],
    ])->assertSessionHasNoErrors();
    $post = SocialPost::query()->where('user_id', $author->id)->sole();
    $paths = $post->imagePaths();
    $comment = $post->comments()->create(['user_id' => $author->id, 'body' => 'A comment']);

    $this->patch(route('posts.update', $post), ['body' => '', 'visibility' => 'private'])->assertSessionHasNoErrors();
    expect($post->fresh()->body)->toBe('')->and($post->fresh()->imagePaths())->toBe($paths);
    Storage::assertExists($paths);
    $this->assertModelExists($comment);
});

it('replaces and removes post photos while preserving the requested gallery order', function () {
    Storage::fake();
    $author = User::factory()->create();
    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'public',
        'images' => [
            UploadedFile::fake()->image('first.jpg', 1600, 1200),
            UploadedFile::fake()->image('second.jpg', 1200, 1800),
            UploadedFile::fake()->image('third.jpg'),
        ],
    ])->assertSessionHasNoErrors();
    $post = SocialPost::query()->sole();
    [$first, $second, $third] = $post->imagePaths();
    [$removedPreview, $keptPreview] = array_column($post->photo_details, 'thumbnail');
    $url = route('posts.update', $post);

    $this->post($url.'?_method=PATCH', [
        'body' => '',
        'visibility' => 'friends',
        'manage_images' => true,
        'keep_images' => [1],
        'images' => [UploadedFile::fake()->image('edited.webp')],
        'photo_order' => [1, 0],
    ])->assertSessionHasNoErrors();

    $paths = $post->fresh()->imagePaths();
    expect($paths)->toHaveCount(2)->and($paths[0])->toEndWith('.webp')->and($paths[1])->toBe($second);
    expect($post->photo_details[1]['thumbnail'])->toBe($keptPreview);
    $this->get($post->galleryPhotos()[1]['thumbnailUrl'])->assertOk()->assertHeader('Content-Type', 'image/webp');
    $this->get($post->galleryPhotos()[1]['url'])->assertOk()->assertHeader('Content-Type', 'image/jpeg');
    Storage::assertExists([...$paths, $keptPreview]);
    Storage::assertMissing([$first, $third, $removedPreview]);

    $this->patch($url, ['body' => '', 'visibility' => 'friends', 'manage_images' => true])->assertInvalid('body');
    expect($post->fresh()->imagePaths())->toBe($paths);
    $this->patch($url, ['body' => 'Text only', 'visibility' => 'friends', 'manage_images' => true])->assertSessionHasNoErrors();
    expect($post->fresh()->imagePaths())->toBe([]);
    Storage::assertMissing([...$paths, $keptPreview]);
});

it('toggles and replaces only the signed-in member reaction', function () {
    $post = SocialPost::factory()->create(['visibility' => 'public']);
    $url = route('posts.react', $post);
    PostReaction::factory()->create(['social_post_id' => $post->id, 'type' => 'love']);
    $this->postJson($url, ['type' => 'wow'])->assertUnauthorized();
    $viewer = User::factory()->create();
    $this->actingAs($viewer)->postJson($url, ['type' => 'unsupported'])->assertInvalid('type');
    $this->postJson($url, ['type' => 'love'])->assertOk()->assertJsonPath('counts.love', 2)->assertJsonPath('reaction', 'love');
    $this->postJson($url, ['type' => 'support'])->assertOk()
        ->assertJsonPath('counts.love', 1)->assertJsonPath('counts.support', 1)->assertJsonPath('reaction', 'support');
    expect($post->reactions()->count())->toBe(2);
    $this->postJson($url, ['type' => 'support'])->assertOk()->assertJsonPath('counts.support', 0)->assertJsonPath('reaction', null);
    expect($post->reactions()->count())->toBe(1);
});

it('lists members by reaction type on posts and comments while respecting visibility', function () {
    [$author, $viewer, $hidden, $other] = User::factory()->count(4)->create();
    $post = SocialPost::factory()->for($author, 'author')->create(['visibility' => 'public']);
    $comment = $post->comments()->create(['user_id' => $author->id, 'body' => 'A joke']);
    $unrelated = SocialPost::factory()->create(['visibility' => 'public']);
    UserBlock::factory()->create(['blocked_id' => $viewer->id, 'blocker_id' => $hidden->id]);
    $post->reactions()->create(['user_id' => $hidden->id, 'type' => 'haha']);
    $post->reactions()->create(['user_id' => $other->id, 'type' => 'happy']);
    $comment->reactors()->attach($hidden->id, ['type' => 'haha']);

    $this->actingAs($viewer)->postJson(route('posts.react', $post), ['type' => 'haha'])
        ->assertOk()->assertJsonPath('counts.haha', 1)->assertJsonPath('reaction', 'haha');
    $this->postJson(route('posts.comments.react', [$post, $comment]), ['type' => 'haha'])
        ->assertOk()->assertJsonPath('counts.haha', 1)->assertJsonPath('reaction', 'haha');

    $lookup = route('posts.reactors', [$post, 'type' => 'haha']);
    $this->getJson($lookup)->assertOk()->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.username', $viewer->username);
    $this->getJson(route('posts.reactors', [$post, 'type' => 'haha', 'comment_id' => $comment->id]))
        ->assertOk()->assertJsonCount(1, 'items')->assertJsonPath('items.0.id', $viewer->id);
    $this->getJson(route('posts.reactors', [$unrelated, 'type' => 'haha', 'comment_id' => $comment->id]))
        ->assertNotFound();
    $this->getJson(route('posts.reactors', [$post, 'type' => 'invalid']))->assertInvalid('type');
    $this->postJson(route('posts.react', $post), ['type' => 'haha'])->assertJsonPath('counts.haha', 0);
    $this->getJson($lookup)->assertJsonCount(0, 'items');
    $post->update(['visibility' => 'private']);
    $this->getJson($lookup)->assertNotFound();
});

it('paginates large reaction lists without repeating members', function () {
    $post = SocialPost::factory()->create(['visibility' => 'public']);
    $members = User::factory()->count(21)->create();
    foreach ($members as $member) {
        $post->reactions()->create(['user_id' => $member->id, 'type' => 'haha']);
    }

    $first = $this->actingAs($post->author)->getJson(route('posts.reactors', [$post, 'type' => 'haha']))
        ->assertOk()->assertJsonCount(20, 'items')->assertJsonPath('next', $members[19]->id);
    $this->getJson(route('posts.reactors', [$post, 'type' => 'haha', 'after' => $first->json('next')]))
        ->assertOk()->assertJsonCount(1, 'items')->assertJsonPath('items.0.id', $members[20]->id)->assertJsonPath('next', null);
});

it('toggles comment and reply reactions independently and filters blocked members', function () {
    $post = SocialPost::factory()->create(['visibility' => 'public']);
    $comment = $post->comments()->create(['user_id' => $post->user_id, 'body' => 'Hello']);
    $reply = $post->comments()->create(['user_id' => $post->user_id, 'parent_id' => $comment->id, 'body' => 'Reply']);
    $url = route('posts.comments.react', [$post, $reply->id]);
    $viewer = User::factory()->create();
    $hidden = User::factory()->create();
    $this->postJson($url, ['type' => 'love'])->assertUnauthorized();
    $this->actingAs($hidden)->postJson($url, ['type' => 'wow'])->assertOk();
    UserBlock::factory()->create(['blocked_id' => $viewer->id, 'blocker_id' => $hidden->id]);
    $this->actingAs($viewer)->postJson($url, ['type' => 'other'])->assertInvalid('type');
    $this->postJson($url, ['type' => 'wow'])->assertJsonPath('counts.wow', 1);
    $this->postJson($url, ['type' => 'happy'])->assertJsonPath('counts.wow', 0)->assertJsonPath('reaction', 'happy');
    $this->postJson(route('posts.comments.react', [$post, $comment->id]), ['type' => 'love'])->assertOk();
    $this->getJson(route('posts.comments.index', $post))->assertOk()
        ->assertJsonPath('items.0.counts.love', 1)
        ->assertJsonPath('items.0.replies.items.0.reaction', 'happy')
        ->assertJsonPath('items.0.replies.items.0.counts.wow', 0);
    $this->postJson($url, ['type' => 'happy'])->assertJsonPath('reaction', null)->assertJsonPath('counts.happy', 0);
    $other = SocialPost::factory()->create(['visibility' => 'public']);
    $this->postJson(route('posts.comments.react', [$other, $reply->id]), ['type' => 'love'])->assertNotFound();
    $post->update(['visibility' => 'private']);
    $this->postJson($url, ['type' => 'love'])->assertNotFound();
    $reply->delete();
    $this->assertDatabaseMissing('comment_reactions', ['post_comment_id' => $reply->id]);
});

it('prevents duplicate reactions at the database boundary', function () {
    $reaction = PostReaction::factory()->create();
    expect(fn () => $reaction->replicate()->save())->toThrow(UniqueConstraintViolationException::class);
});

it('threads replies, validates text and preserves replies after the owner deletes a comment', function () {
    $post = SocialPost::factory()->create(['visibility' => 'public']);
    $url = route('posts.comments.store', $post);
    $owner = $post->author;
    $visitor = User::factory()->create();
    $this->postJson($url, ['body' => 'hello'])->assertUnauthorized();
    $this->actingAs($owner)->postJson($url, ['body' => '   '])->assertInvalid('body');
    $this->postJson($url, ['body' => str_repeat('x', 1001)])->assertInvalid('body');
    $id = $this->postJson($url, ['body' => 'Hello'])->assertCreated()->assertJsonPath('mine', true)->json('id');
    $item = route('posts.comments.update', [$post, $id]);
    $this->patchJson($item, ['body' => 'Edited'])->assertOk()->assertJsonPath('body', 'Edited');
    $this->actingAs($visitor)->patchJson($item, ['body' => 'forged'])->assertForbidden();
    $this->deleteJson($item)->assertForbidden();
    $reply = $this->postJson($url, ['body' => 'Reply', 'parent_id' => $id])->assertCreated()->json('id');
    $this->postJson($url, ['body' => 'Nested', 'parent_id' => $reply])->assertCreated();
    $this->get(route('profiles.show', $owner->username))->assertInertia(fn (Assert $page) => $page
        ->where('profile.posts.0.discussion.commentCount', 3)
        ->where('profile.posts.0.discussion.thread.items.0.body', 'Edited')
        ->where('profile.posts.0.discussion.thread.items.0.mine', false)
        ->where('profile.posts.0.discussion.thread.items.0.replies.items.0.body', 'Reply')
        ->where('profile.posts.0.discussion.thread.items.0.replies.items.0.replies.more', true));
    $this->actingAs($owner)->deleteJson($item)->assertOk()
        ->assertJsonPath('commentCount', 2)->assertJsonPath('thread.items.0.id', $reply);
    expect(PostComment::find($reply)->parent_id)->toBeNull();
});

it('does not allow comments to cross post boundaries', function () {
    $owner = User::factory()->create();
    $posts = SocialPost::factory()->count(2)->for($owner, 'author')->create();
    $comment = PostComment::factory()->create(['user_id' => $owner->id, 'social_post_id' => $posts[0]->id]);
    $this->actingAs($owner)->postJson(route('posts.comments.store', $posts[1]), ['body' => 'Reply', 'parent_id' => $comment->id])->assertNotFound();
    $this->patchJson(route('posts.comments.update', [$posts[1], $comment]), ['body' => 'Edited'])->assertNotFound();
    $this->deleteJson(route('posts.comments.destroy', [$posts[1], $comment]))->assertNotFound();
    expect($comment->fresh()->body)->toBe($comment->body);
});

it('denies access to private, non-friend and blocked posts even for a past commenter', function () {
    $owner = User::factory()->create();
    $viewer = User::factory()->create();
    $post = SocialPost::factory()->for($owner, 'author')->create(['visibility' => 'public']);
    $url = route('posts.comments.store', $post);
    $id = $this->actingAs($viewer)->postJson($url, ['body' => 'Before'])->assertCreated()->json('id');
    $post->update(['visibility' => 'private']);
    $this->getJson($url)->assertNotFound();
    $this->postJson($url, ['body' => 'After'])->assertNotFound();
    $this->postJson(route('posts.react', $post), ['type' => 'happy'])->assertNotFound();
    $this->patchJson(route('posts.comments.update', [$post, $id]), ['body' => 'Edit'])->assertNotFound();
    $this->deleteJson(route('posts.comments.destroy', [$post, $id]))->assertNotFound();
    $post->update(['visibility' => 'friends']);
    $this->getJson($url)->assertNotFound();
    Friendship::factory()->create(['requester_id' => $owner->id, 'addressee_id' => $viewer->id, 'status' => 'accepted']);
    $this->getJson($url)->assertOk();
    $post->update(['visibility' => 'public']);
    UserBlock::factory()->create(['blocked_id' => $viewer->id, 'blocker_id' => $owner->id]);
    $this->getJson($url)->assertNotFound();
    $this->postJson(route('posts.react', $post), ['type' => 'love'])->assertNotFound();
});

it('respects both profiles for shoutouts and hides blocked participants from totals', function () {
    $viewer = User::factory()->create();
    $hidden = User::factory()->create();
    $recipient = User::factory()->create(['profile_is_private' => true]);
    $post = SocialPost::factory()->create(['visibility' => 'public', 'kind' => 'shoutout', 'profile_user_id' => $recipient->id]);
    $url = route('posts.comments.index', $post);
    $this->actingAs($viewer)->getJson($url)->assertNotFound();
    $recipient->update(['profile_is_private' => false]);
    $post->author->update(['profile_is_private' => true]);
    $this->getJson($url)->assertNotFound();
    $post->author->update(['profile_is_private' => false]);
    $fields = ['user_id' => $hidden->id, 'social_post_id' => $post->id];
    $comment = PostComment::factory()->create($fields);
    PostReaction::factory()->create([...$fields, 'type' => 'love']);
    UserBlock::factory()->create(['blocker_id' => $viewer->id, 'blocked_id' => $hidden->id]);
    $this->getJson($url)->assertOk()->assertJsonCount(0, 'items');
    $this->postJson($url, ['parent_id' => $comment->id, 'body' => 'Hi'])->assertNotFound();
    $this->postJson(route('posts.react', $post), ['type' => 'wow'])->assertOk()
        ->assertJsonPath('counts.love', 0)->assertJsonPath('commentCount', 0);
});

it('pages older comments and replies without duplicates and cascades post deletion', function () {
    $post = SocialPost::factory()->create(['visibility' => 'public']);
    $fields = ['social_post_id' => $post->id, 'user_id' => $post->user_id];
    $roots = PostComment::factory()->count(6)->create($fields);
    PostComment::factory()->count(6)->create([...$fields, 'parent_id' => $roots->last()->id]);
    PostReaction::factory()->create($fields);
    $url = route('posts.comments.index', $post);
    $this->actingAs($post->author)->getJson($url)->assertOk()->assertJsonCount(5, 'items')->assertJsonPath('more', true)
        ->assertJsonCount(2, 'items.0.replies.items')->assertJsonPath('items.0.replies.more', true);
    $this->getJson($url.'?before='.$roots[1]->id)->assertOk()->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.id', $roots[0]->id)->assertJsonPath('more', false);
    $this->getJson($url.'?parent_id='.$roots->last()->id)->assertOk()->assertJsonCount(5, 'items');
    $post->delete();
    $this->assertDatabaseCount('post_comments', 0);
    $this->assertDatabaseCount('post_reactions', 0);
});

it('lets moderators remove a reported comment through the existing queue', function () {
    $comment = PostComment::factory()->for(SocialPost::factory()->state(['visibility' => 'public']), 'post')->create();
    $reporter = User::factory()->create();
    $this->actingAs($reporter)->post(route('content-reports.store'), [
        'target_type' => 'comment', 'target_id' => $comment->id, 'reason' => 'spam',
    ])->assertRedirect()->assertSessionHasNoErrors();
    $report = ContentReport::sole();
    $moderator = User::factory()->create(['is_moderator' => true]);
    $this->actingAs($moderator)->get(route('moderation.reports.index'))->assertInertia(fn (Assert $page) => $page->where('reports.0.summary', $comment->body));
    $this->patch(route('moderation.reports.update', $report), ['status' => 'resolved'])->assertRedirect();
    $this->assertModelMissing($comment);
});

it('supports image-only posts and replies while protecting private and blocked images', function () {
    Storage::fake();
    $author = User::factory()->create();
    $visitor = User::factory()->create();
    $this->actingAs($author)->post(route('posts.store'), ['visibility' => 'private', 'image' => UploadedFile::fake()->image('post.webp')])->assertSessionHasNoErrors();
    $post = SocialPost::query()->where('user_id', $author->id)->firstOrFail();
    $this->get($post->imageUrl())->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->actingAs($visitor)->get($post->imageUrl())->assertNotFound();
    $this->postJson(route('posts.comments.store', $post), ['body' => 'No access'])->assertNotFound();
    $post->update(['visibility' => 'public']);
    $this->get($post->imageUrl())->assertOk();

    $parent = $post->comments()->create(['user_id' => $author->id, 'body' => 'First comment']);
    $createComment = route('posts.comments.store', $post);
    $this->post($createComment, ['image' => UploadedFile::fake()->create('invalid.svg')], ['Accept' => 'application/json'])->assertInvalid('image');
    $result = $this->post($createComment, ['parent_id' => $parent->id, 'image' => UploadedFile::fake()->image('reply.png')], ['Accept' => 'application/json'])->assertCreated();
    $reply = $post->comments()->findOrFail($result->json('id'));
    $result->assertJsonPath('imageUrl', $reply->imageUrl());
    $this->get($reply->imageUrl())->assertOk();
    $this->actingAs($author)->get($reply->imageUrl())->assertOk();
    UserBlock::factory()->create(['blocker_id' => $author->id, 'blocked_id' => $visitor->id]);
    $this->get($reply->imageUrl())->assertNotFound();

    $this->delete(route('posts.destroy', $post))->assertRedirect();
    Storage::assertMissing([$post->image_path, $reply->image_path]);
});

it('stores ordered photo details and protects thumbnail and original access', function () {
    Storage::fake();
    $author = User::factory()->create();
    $visitor = User::factory()->create();
    $this->actingAs($author)->post(route('posts.store'), [
        'visibility' => 'private',
        'images' => [
            UploadedFile::fake()->image('portrait.jpg', 1200, 1800),
            UploadedFile::fake()->image('landscape.jpg', 320, 180),
            UploadedFile::fake()->image('square.jpg', 300, 300),
            UploadedFile::fake()->image('portrait-two.jpg', 180, 320),
            UploadedFile::fake()->image('landscape-two.jpg', 300, 200),
        ],
    ])->assertSessionHasNoErrors();
    $post = SocialPost::query()->where('user_id', $author->id)->sole();
    $gallery = $post->galleryPhotos();
    expect(array_column($gallery, 'width'))->toBe([1200, 320, 300, 180, 300])
        ->and(array_column($gallery, 'height'))->toBe([1800, 180, 300, 320, 200]);
    $thumbnail = $gallery[0]['thumbnailUrl'];
    expect($thumbnail)->not->toBeNull()->and($gallery[1]['thumbnailUrl'])->toBeNull();
    $this->get($thumbnail)->assertOk()->assertHeader('Content-Type', 'image/webp');
    $this->get($gallery[4]['url'])->assertOk();
    $this->actingAs($visitor)->get($thumbnail)->assertNotFound();
    $this->get($gallery[4]['url'])->assertNotFound();

    $paths = $post->storedImagePaths();
    $this->actingAs($author)->delete(route('posts.destroy', $post))->assertRedirect();
    Storage::assertMissing($paths);
});

it('stores multiple post photos in order and applies post visibility to each photo', function () {
    Storage::fake();
    $author = User::factory()->create();
    $viewer = User::factory()->create();
    $store = route('posts.store');
    $this->actingAs($author)->post($store, [
        'visibility' => 'private',
        'images' => array_map(fn (int $number) => UploadedFile::fake()->image("photo-{$number}.png"), range(1, 11)),
    ])->assertSessionHasErrors('images');
    $this->post($store, [
        'visibility' => 'private',
        'images' => array_map(fn (int $number) => UploadedFile::fake()->image("photo-{$number}.png")->size(1600), range(1, 4)),
    ])->assertSessionHasErrors('images');
    $this->post($store, [
        'visibility' => 'private',
        'images' => [UploadedFile::fake()->image('first.png'), UploadedFile::fake()->image('second.jpg')],
    ])->assertSessionHasNoErrors();

    $post = SocialPost::query()->sole();
    [$first, $second] = $post->imagePaths();
    expect($first)->toEndWith('.png')->and($second)->toEndWith('.jpg');
    Storage::assertExists([$first, $second]);
    foreach ($post->imageUrls() as $image) {
        $this->actingAs($author)->get($image)->assertOk();
        $this->actingAs($viewer)->get($image)->assertNotFound();
    }
    $this->actingAs($author)->get(route('media.post-image', [$post, 2]))->assertNotFound();
    $this->delete(route('posts.destroy', $post))->assertRedirect();
    Storage::assertMissing([$first, $second]);
});
