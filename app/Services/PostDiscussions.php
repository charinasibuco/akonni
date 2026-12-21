<?php

namespace App\Services;

use App\Models\PostComment;
use App\Models\PostReaction;
use App\Models\SocialPost;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;
use Illuminate\Support\Collection as IdCollection;

class PostDiscussions
{
    private const PAGE_SIZE = 5;

    private const REPLY_PREVIEW = 2;

    /** @var IdCollection<int, int>|null */
    private ?IdCollection $friendIds = null;

    public function __construct(private Request $request, private FriendDirectory $friends) {}

    /** @return IdCollection<int, int> */
    public function friendIds(): IdCollection
    {
        $viewer = $this->request->user();

        return $this->friendIds ??= $viewer ? $this->friends->friendIds($viewer) : collect();
    }

    /** @return Builder<User> */
    private function visibleUsers(): Builder
    {
        return $this->friends->visibleUsers($this->request->user(), $this->friendIds())->select('id');
    }

    /** @return Builder<SocialPost> */
    public function posts(): Builder
    {
        $id = $this->request->user()?->id;

        return SocialPost::query()
            ->whereIn('user_id', $this->visibleUsers())
            ->where(fn ($query) => $query->whereNull('profile_user_id')
                ->orWhereIn('profile_user_id', $this->visibleUsers()))
            ->where(fn ($query) => $query->where('visibility', 'public')
                ->when($id, fn ($query) => $query->orWhere('user_id', $id)
                    ->orWhere(fn ($query) => $query->where('visibility', 'friends')
                        ->whereIn('user_id', $this->friendIds()))));
    }

    public function authorize(SocialPost $post): void
    {
        abort_unless($this->posts()->whereKey($post->id)->exists(), 404);
    }

    public function notifyOwner(SocialPost $post, User $actor, string $activity, string $message): void
    {
        if ($post->user_id === $actor->id) {
            return;
        }

        $owner = $post->author;
        if (! $this->friends->visibleUsers($owner, $this->friends->friendIds($owner))->whereKey($actor->id)->exists()) {
            return;
        }

        $owner->notify(new SocialActivityNotification(
            $activity,
            $actor,
            $message,
            route('profiles.show', ['user' => $owner->username, 'post' => $post->id]).'#post-'.$post->id,
        ));
    }

    public function comment(SocialPost $post, int $id, bool $lock = false): PostComment
    {
        return $post->comments()->whereIn('user_id', $this->visibleUsers())
            ->when($lock, fn ($query) => $query->lockForUpdate())->findOrFail($id);
    }

    /** @return array{items: list<array{id: int, name: string, username: string, avatarUrl: string|null}>, next: int|null} */
    public function reactors(SocialPost $post, string $type, ?PostComment $comment, int $after): array
    {
        $matching = $comment
            ? $comment->reactors()->wherePivot('type', $type)->select('users.id')->getQuery()
            : $post->reactions()->where('type', $type)->select('user_id')->getQuery();
        $pageSize = 20;
        $members = $this->visibleUsers()
            ->whereIn('id', $matching)->where('id', '>', $after)
            ->select(['id', 'name', 'username', 'avatar_path'])
            ->orderBy('id')->limit($pageSize + 1)->get();
        $items = $members->take($pageSize);

        return [
            'items' => $items->map(fn (User $member): array => [
                'id' => $member->id,
                'name' => $member->name,
                'username' => $member->username,
                'avatarUrl' => $member->avatarUrl(),
            ])->all(),
            'next' => $members->count() > $pageSize ? $items->last()->id : null,
        ];
    }

    /** @return array<string, \Closure> */
    private function reactionCounts(): array
    {
        $counts = [];
        foreach (PostReaction::TYPES as $type) {
            $counts['reactors as '.$type.'_count'] = fn ($query) => $query
                ->where('comment_reactions.type', $type)->whereIn('users.id', $this->visibleUsers());
        }

        return $counts;
    }

    /** @return array<string, mixed> */
    private function commentAuthors(): array
    {
        return [
            'author:id,name,username,avatar_path',
            'reactors' => fn ($query) => $query->select('users.id')->where('users.id', $this->request->user()?->id),
        ];
    }

    /** @return array<string, mixed> */
    private function commentRelations(): array
    {
        return [
            ...$this->commentAuthors(),
            'replies' => fn ($query) => $query->whereIn('user_id', $this->visibleUsers())
                ->with($this->commentAuthors())
                ->withCount([...$this->reactionCounts(), 'replies' => fn ($query) => $query->whereIn('user_id', $this->visibleUsers())])
                ->latest('id')->limit(self::REPLY_PREVIEW + 1),
        ];
    }

    private function roots(HasMany $query): void
    {
        $query->where(fn ($query) => $query->whereNull('parent_id')
            ->orWhereDoesntHave('parent', fn ($parent) => $parent->whereIn('user_id', $this->visibleUsers())));
    }

    /** @param Collection<int, SocialPost> $posts */
    public function load(Collection $posts): void
    {
        $counts = ['comments' => fn ($query) => $query->whereIn('user_id', $this->visibleUsers())];
        foreach (PostReaction::TYPES as $type) {
            $counts['reactions as '.$type.'_count'] = fn ($query) => $query
                ->where('type', $type)->whereIn('user_id', $this->visibleUsers());
        }
        $posts->loadCount($counts);
        $posts->load([
            'reactions' => fn ($query) => $query->where('user_id', $this->request->user()?->id),
            'comments' => function ($query): void {
                $this->roots($query);
                $query->whereIn('user_id', $this->visibleUsers())
                    ->withCount($this->reactionCounts())->with($this->commentRelations())->latest('id')->limit(self::PAGE_SIZE + 1);
            },
        ]);
    }

    /** @return array<string, mixed> */
    public function discussion(SocialPost $post): array
    {
        $counts = [];
        foreach (PostReaction::TYPES as $type) {
            $counts[$type] = $post->getAttribute($type.'_count');
        }

        return [
            'counts' => $counts,
            'reaction' => $post->reactions->first()?->type,
            'commentCount' => $post->comments_count,
            'thread' => $this->page($post->comments, self::PAGE_SIZE),
        ];
    }

    /** @return array<string, mixed> */
    public function more(SocialPost $post, ?int $parentId, ?int $before): array
    {
        $query = $post->comments()->whereIn('user_id', $this->visibleUsers());
        if ($parentId) {
            $this->comment($post, $parentId);
            $query->where('parent_id', $parentId);
        } else {
            $this->roots($query);
        }
        $items = $query->when($before, fn ($query) => $query->where('id', '<', $before))
            ->withCount($this->reactionCounts())->with($this->commentRelations())->latest('id')->limit(self::PAGE_SIZE + 1)->get();

        return $this->page($items, self::PAGE_SIZE);
    }

    /**
     * @param  Collection<int, PostComment>  $items
     * @return array{items: list<array<string,mixed>>, more: bool}
     */
    private function page(Collection $items, int $size): array
    {
        return [
            'items' => $items->take($size)->map(fn (PostComment $comment): array => $this->serializeComment($comment))->values()->all(),
            'more' => $items->count() > $size,
        ];
    }

    /** @return array{reaction:?string,counts:array<string,int>} */
    public function commentReactions(PostComment $comment): array
    {
        if ($comment->wasRecentlyCreated) {
            return ['reaction' => null, 'counts' => array_fill_keys(PostReaction::TYPES, 0)];
        }
        if (! $comment->relationLoaded('reactors')) {
            $comment->loadCount($this->reactionCounts())->load($this->commentAuthors());
        }
        $counts = [];
        foreach (PostReaction::TYPES as $type) {
            $counts[$type] = (int) $comment->getAttribute($type.'_count');
        }

        return ['reaction' => $comment->reactors->first()?->pivot->type, 'counts' => $counts];
    }

    /** @return array<string, mixed> */
    public function serializeComment(PostComment $comment): array
    {
        return [
            'id' => $comment->id,
            ...$this->commentReactions($comment),
            'body' => $comment->body,
            'imageUrl' => $comment->imageUrl(),
            'createdAt' => $comment->created_at->toIso8601String(),
            'mine' => $comment->user_id === $this->request->user()?->id,
            'author' => [...$comment->author->only(['name', 'username']), 'avatarUrl' => $comment->author->avatarUrl()],
            'replies' => $comment->relationLoaded('replies')
                ? $this->page($comment->replies, self::REPLY_PREVIEW)
                : ['items' => [], 'more' => $comment->replies_count > 0],
        ];
    }
}
