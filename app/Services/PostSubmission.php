<?php

namespace App\Services;

use App\Models\SocialPost;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

final readonly class PostSubmission
{
    private string $id;

    public function __construct(private int $userId, string $id)
    {
        abort_unless(Str::isUuid($id, 4), 422, 'Invalid submission identifier.');
        $this->id = strtolower($id);
    }

    /** @param list<UploadedFile> $images */
    public static function digest(string $body, string $visibility, array $images): string
    {
        $hash = hash_init('sha256');
        foreach (['post-v1', $body, $visibility] as $field) {
            hash_update($hash, pack('N', strlen($field)).$field);
        }
        hash_update($hash, pack('N', count($images)));
        foreach ($images as $image) {
            hash_update($hash, pack('N', $image->getSize()));
            if (! hash_update_file($hash, $image->getRealPath())) {
                throw new RuntimeException('Unable to verify the submitted photo.');
            }
        }

        return hash_final($hash);
    }

    private function receipt(): Builder
    {
        return DB::table('post_submissions')->useWritePdo()
            ->where('user_id', $this->userId)->where('submission_id', $this->id);
    }

    public function published(?string $digest = null): ?SocialPost
    {
        $receipt = $this->receipt()->first(['payload_hash', 'post_id']);
        if (! $receipt) {
            return null;
        }
        abort_if($receipt->payload_hash === null, 410, 'This submission was cancelled.');
        abort_if($digest !== null && ! hash_equals($receipt->payload_hash, $digest), 409, 'This submission already has different content.');
        abort_if($receipt->post_id === null, 410, 'This post was deleted.');
        $post = SocialPost::query()->useWritePdo()->where('user_id', $this->userId)->find($receipt->post_id);
        abort_unless($post, 410, 'This post is no longer available.');

        return $post;
    }

    private function claim(?string $digest): void
    {
        DB::table('post_submissions')->insert([
            'user_id' => $this->userId,
            'submission_id' => $this->id,
            'payload_hash' => $digest,
            'created_at' => now(),
        ]);
    }

    /** Called within the post publication transaction, after media staging. */
    public function publish(string $digest, array $attributes): SocialPost
    {
        $this->claim($digest);
        $post = SocialPost::query()->create($attributes);
        if (! $post->exists || $this->receipt()->update(['post_id' => $post->id]) !== 1) {
            throw new RuntimeException('The post could not be published.');
        }

        return $post;
    }

    public function cancel(): ?SocialPost
    {
        // A missing receipt alone cannot rule out a request still staging images.
        // A cancellation claims the same unique key, preventing any later publication.
        try {
            $this->claim(null);

            return null;
        } catch (UniqueConstraintViolationException $error) {
            if (! $this->receipt()->exists()) {
                throw $error;
            }

            return $this->published();
        }
    }
}
