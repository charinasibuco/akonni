<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\PostComment;
use App\Models\SocialPost;
use App\Services\DiscussionImage;
use App\Services\PostDiscussions;
use App\Services\ReactionCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PostDiscussionController extends Controller
{
    public function reactors(Request $request, SocialPost $socialPost, PostDiscussions $discussions): JsonResponse
    {
        $discussions->authorize($socialPost);
        $data = $request->validate([
            'type' => ['required', 'string', Rule::in(ReactionCatalog::types())],
            'comment_id' => ['nullable', 'integer', 'min:1'],
            'after' => ['nullable', 'integer', 'min:1'],
        ]);
        $comment = isset($data['comment_id']) ? $discussions->comment($socialPost, (int) $data['comment_id']) : null;

        return response()->json($discussions->reactors($socialPost, $data['type'], $comment, $request->integer('after')));
    }

    public function react(Request $request, SocialPost $socialPost, PostDiscussions $discussions): JsonResponse
    {
        $discussions->authorize($socialPost);
        $data = $request->validate(['type' => ['required', 'string', Rule::in(ReactionCatalog::types())]]);
        $actor = $request->user();

        DB::transaction(function () use ($socialPost, $data, $actor, $discussions): void {
            SocialPost::query()->lockForUpdate()->findOrFail($socialPost->id);
            $reaction = $socialPost->reactions()->firstOrNew(['user_id' => $actor->id]);
            if ($reaction->type === $data['type']) {
                $reaction->delete();
            } else {
                ReactionCatalog::ensureWritable($data['type']);
                $reaction->type = $data['type'];
                $reaction->save();
                if ($reaction->wasRecentlyCreated) {
                    $discussions->notifyOwner($socialPost, $actor, 'post_reaction', "{$actor->name} reacted to your post.");
                }
            }
        });

        return $this->snapshot($socialPost, $discussions);
    }

    public function reactToComment(Request $request, SocialPost $socialPost, int $comment, PostDiscussions $discussions): JsonResponse
    {
        $discussions->authorize($socialPost);
        $data = $request->validate(['type' => ['required', 'string', Rule::in(ReactionCatalog::types())]]);
        $userId = $request->user()->id;

        $item = DB::transaction(function () use ($socialPost, $comment, $discussions, $data, $userId): PostComment {
            $item = $discussions->comment($socialPost, $comment, lock: true);
            $reactors = $item->reactors();
            $current = $reactors->whereKey($userId)->first();
            if ($current?->pivot->type === $data['type']) {
                $reactors->detach($userId);
            } else {
                ReactionCatalog::ensureWritable($data['type']);
                if ($current) {
                    $reactors->updateExistingPivot($userId, $data);
                } else {
                    $reactors->attach($userId, $data);
                }
            }

            return $item;
        });

        return response()->json($discussions->commentReactions($item));
    }

    public function index(Request $request, SocialPost $socialPost, PostDiscussions $discussions): JsonResponse
    {
        $discussions->authorize($socialPost);
        $request->validate([
            'parent_id' => ['nullable', 'integer', 'min:1'],
            'before' => ['nullable', 'integer', 'min:1'],
        ]);

        return response()->json($discussions->more($socialPost, $request->integer('parent_id') ?: null, $request->integer('before') ?: null));
    }

    public function store(Request $request, SocialPost $socialPost, PostDiscussions $discussions): JsonResponse
    {
        $discussions->authorize($socialPost);
        $data = $request->validate([
            ...DiscussionImage::RULES,
            'parent_id' => ['nullable', 'integer', 'min:1'],
        ]);
        if (isset($data['parent_id'])) {
            $discussions->comment($socialPost, (int) $data['parent_id']);
        }

        $actor = $request->user();
        $comment = DiscussionImage::attach($request->file('image'), function (?string $path) use ($socialPost, $data, $actor, $discussions): PostComment {
            return DB::transaction(function () use ($socialPost, $data, $actor, $discussions, $path): PostComment {
                $comment = $socialPost->comments()->create([
                    'body' => $data['body'] ?? '',
                    'parent_id' => $data['parent_id'] ?? null,
                    'image_path' => $path,
                    'user_id' => $actor->id,
                ]);
                $discussions->notifyOwner($socialPost, $actor, 'post_comment', "{$actor->name} commented on your post.");

                return $comment;
            });
        });
        $comment->setRelation('author', $actor);

        return response()->json($discussions->serializeComment($comment), 201);
    }

    public function update(Request $request, SocialPost $socialPost, int $comment, PostDiscussions $discussions): JsonResponse
    {
        $discussions->authorize($socialPost);
        $item = $discussions->comment($socialPost, $comment);
        abort_unless($item->user_id === $request->user()->id, 403);
        $rules = $item->image_path ? ['nullable', 'string', 'max:1000'] : ['required', 'string', 'max:1000'];
        $data = $request->validate(['body' => $rules]);
        $item->update(['body' => $data['body'] ?? '']);

        return response()->json(['body' => $item->body]);
    }

    public function destroy(Request $request, SocialPost $socialPost, int $comment, PostDiscussions $discussions): JsonResponse
    {
        $discussions->authorize($socialPost);
        $item = $discussions->comment($socialPost, $comment);
        abort_unless($item->user_id === $request->user()->id, 403);
        $item->delete();

        return $this->snapshot($socialPost, $discussions);
    }

    private function snapshot(SocialPost $post, PostDiscussions $discussions): JsonResponse
    {
        $discussions->load($post->newCollection([$post]));

        return response()->json($discussions->discussion($post));
    }
}
