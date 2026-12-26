<?php

namespace App\Console\Commands;

use App\Models\SocialPost;
use App\Services\PostPhotoDetails;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

#[Signature('akonni:optimize-post-images
    {--dry-run : Measure actual encodings without writing storage or database records}
    {--post= : Inspect one image post by ID instead of scanning}
    {--batch=10 : Maximum posts per database fetch (1-100)}
    {--limit=20 : Maximum image posts inspected, including skipped and failed posts (1-1000)}
    {--after=0 : Start strictly after this post ID, in ascending order}')]
#[Description('Generate missing private previews for existing post images')]
class OptimizePostImages extends Command
{
    private const COLUMNS = ['id', 'image_path', 'extra_image_paths', 'photo_details'];

    private const MAX_SOURCE_BYTES = 6 * 1024 * 1024;

    /** @var array<string, int> */
    private array $counts;

    /** @var array<int, true> */
    private array $failedPosts;

    public function handle(): int
    {
        foreach (['batch', 'limit', 'post', 'after'] as $name) {
            $value = $this->option($name);
            if (($value === null && $this->input->hasParameterOption("--{$name}")) || ($value !== null && filter_var($value, FILTER_VALIDATE_INT, [
                'options' => ['min_range' => $name === 'after' ? 0 : 1],
            ]) === false)) {
                $this->error("Invalid --{$name} value.");

                return self::INVALID;
            }
        }

        $batch = (int) $this->option('batch');
        $limit = (int) $this->option('limit');
        $after = (int) $this->option('after');
        $startAfter = $after;
        $id = (int) $this->option('post');
        if ($batch > 100 || $limit > 1000 || ($id && $after)) {
            $this->error('Use --batch=1..100, --limit=1..1000 and either --post or --after.');

            return self::INVALID;
        }

        $start = hrtime(true);
        $dryRun = (bool) $this->option('dry-run');
        $this->failedPosts = [];
        $scanFailed = false;
        $this->counts = array_fill_keys(['posts', 'photos', 'valid', 'missing', 'originals', 'eligible', 'ineligible', 'generated', 'failures', 'bytes', 'savings'], 0);
        $this->info($dryRun ? 'Dry run. No persistent writes.' : 'Generating missing previews.');
        if (! $id) {
            $this->line("If interrupted, rerun this batch from its starting cursor --after={$startAfter}.");
        }
        $query = SocialPost::query()->select(self::COLUMNS)->where('kind', 'post')->whereNotNull('image_path')->where('id', '>', $after);
        if ($id) {
            $query->whereKey($id);
        }

        try {
            foreach ($query->lazyById(min($batch, $limit)) as $post) {
                $this->counts['posts']++;
                $failures = $this->counts['failures'];
                $this->process($post, $dryRun);
                if ($this->counts['failures'] > $failures) {
                    $this->failedPosts[$post->id] = true;
                }
                $after = $post->id;
                if ($this->counts['posts'] >= $limit) {
                    break;
                }
            }
        } catch (Throwable) {
            $scanFailed = true;
            $this->failure('Database scan failed.');
        }
        if ($id && ! $this->counts['posts'] && ! $scanFailed) {
            $this->failedPosts[$id] = true;
            $this->failure("Image post {$id} not found.");
        }

        $c = $this->counts;
        $this->line("Posts {$c['posts']}, photos {$c['photos']}, valid previews {$c['valid']}, missing previews {$c['missing']}, missing originals {$c['originals']}.");
        $this->line("Eligible {$c['eligible']}, ineligible {$c['ineligible']}, generated {$c['generated']}, failures {$c['failures']}.");
        $label = $dryRun ? 'Estimated' : 'Added';
        $this->line("{$label} preview storage {$c['bytes']} bytes, estimated savings per preview view {$c['savings']} bytes.");
        $this->line(sprintf('Elapsed %.2f s, peak PHP memory %.1f MiB.', (hrtime(true) - $start) / 1e9, memory_get_peak_usage(true) / 1048576));
        if ($this->failedPosts !== []) {
            $this->error('Failed post IDs: '.implode(', ', array_keys($this->failedPosts)).'.');
            $this->line('Retry each failed post with --post=ID before advancing.'.($dryRun ? ' Keep --dry-run for verification.' : ''));
        }
        if (! $id) {
            $this->line("Last inspected ID {$after}. The cursor includes failed posts.");
            if ($scanFailed) {
                $this->error("Rerun the same batch from its original starting cursor --after={$startAfter}.");
            } elseif (! $c['failures']) {
                $this->line("Continue with --after={$after}.");
            }
        } elseif ($scanFailed) {
            $this->error("Rerun with --post={$id}.");
        }

        return $c['failures'] ? self::FAILURE : self::SUCCESS;
    }

    private function process(SocialPost $post, bool $dryRun): void
    {
        $paths = $post->imagePaths();
        $raw = $post->getRawOriginal('photo_details');
        $details = $raw === null ? [] : json_decode($raw);
        if (count($paths) > 10 || ! is_array($details) || ! array_is_list($details) || count($details) > count($paths)) {
            $this->failure("Post {$post->id}: unsafe gallery metadata.");

            return;
        }

        foreach ($paths as $index => $path) {
            $this->counts['photos']++;
            $label = "Post {$post->id}, photo ".($index + 1);
            $entry = $details[$index] ?? null;
            if (! preg_match('#^discussion/images/[a-zA-Z0-9_-][a-zA-Z0-9._-]*$#D', $path)
                || ($entry !== null && ! is_object($entry) && $entry !== [])) {
                $this->failure("{$label}: unsafe path or metadata.");

                continue;
            }

            try {
                $thumbnail = $entry->thumbnail ?? null;
                if ($thumbnail !== null && (! is_string($thumbnail) || ! str_starts_with($thumbnail, $path.'.preview.')
                    || ! str_ends_with($thumbnail, '.webp') || str_contains(substr($thumbnail, strlen($path)), '/'))) {
                    $this->failure("{$label}: unsafe preview reference.");

                    continue;
                }
                if ($thumbnail && $this->validPreview($thumbnail)) {
                    $this->counts['valid']++;

                    continue;
                }

                $this->counts['missing']++;
                $source = Storage::disk()->readStream($path);
                if (! is_resource($source)) {
                    if (Storage::disk()->missing($path)) {
                        $this->counts['originals']++;
                        $this->failure("{$label}: missing original.");
                    } else {
                        $this->failure("{$label}: original read failed.");
                    }

                    continue;
                }

                $result = $this->generate($source);
                if (! isset($result['bytes'])) {
                    $message = "{$label}: {$result['reason']}.";
                    if ($result['failed'] ?? false) {
                        $this->failure($message);
                    } else {
                        $this->counts['ineligible']++;
                        $this->line($message);
                    }

                    continue;
                }

                $this->counts['eligible']++;
                $bytes = $result['bytes'];
                if (! $dryRun) {
                    $updated = array_pad($details, $index + 1, null);
                    $target = $path.'.preview.'.Str::uuid().'.webp';
                    $updated[$index] = (object) array_replace((array) $entry, $result['details'], ['thumbnail' => $target]);
                    if (! $this->publish($post, $target, $bytes, $updated, $label)) {
                        continue;
                    }
                    $details = $updated;
                    $this->counts['generated']++;
                }

                $size = strlen($bytes);
                $this->counts['bytes'] += $size;
                $this->counts['savings'] += $result['length'] - $size;
                $this->line("{$label}: {$result['length']} -> {$size} bytes.");
            } catch (Throwable) {
                $this->failure("{$label}: storage or processing failure.");
            } finally {
                unset($result, $bytes);
            }
        }
    }

    private function validPreview(string $path): bool
    {
        $stream = Storage::disk()->readStream($path);
        if (! is_resource($stream)) {
            if (Storage::disk()->exists($path)) {
                throw new RuntimeException('Preview read failed.');
            }

            return false;
        }
        try {
            $bytes = stream_get_contents($stream, self::MAX_SOURCE_BYTES + 1);
        } finally {
            fclose($stream);
        }
        if ($bytes === false || ! function_exists('imagecreatefromstring')) {
            throw new RuntimeException('Preview verification failed.');
        }

        $size = @getimagesizefromstring($bytes);

        return $size && $size[2] === IMAGETYPE_WEBP && max($size[0], $size[1]) <= 960
            && (unpack('V', $bytes, 4)[1] ?? 0) + 8 === strlen($bytes) && @imagecreatefromstring($bytes) !== false;
    }

    /**
     * @param  resource  $source
     * @return array{bytes: string, details: array{width?: int, height?: int}, length: int}|array{reason: string, failed?: bool}
     */
    private function generate($source): array
    {
        $temporary = false;
        try {
            $temporary = tmpfile();
            if (! $temporary) {
                throw new RuntimeException('Temporary file unavailable.');
            }
            $length = stream_copy_to_stream($source, $temporary, self::MAX_SOURCE_BYTES + 1);
            if ($length === false || ! fflush($temporary)) {
                throw new RuntimeException('Source read failed.');
            }
            if ($length > self::MAX_SOURCE_BYTES) {
                return ['reason' => 'legacy source exceeds 6 MiB'];
            }

            $path = stream_get_meta_data($temporary)['uri'] ?? null;
            if (! is_string($path)) {
                throw new RuntimeException('Temporary file unavailable.');
            }

            $result = PostPhotoDetails::generate($path, $length);
            if (! isset($result['bytes'])) {
                return ['reason' => $result['reason'] ?? 'preview generation failed', 'failed' => $result['failed'] ?? false];
            }

            return ['bytes' => $result['bytes'], 'details' => $result['details'], 'length' => $length];
        } finally {
            fclose($source);
            if ($temporary) {
                fclose($temporary);
            }
        }
    }

    /** @param array<int, mixed> $details */
    private function publish(SocialPost $post, string $target, string $bytes, array $details, string $label): bool
    {
        // A unique key gives each attempt exclusive ownership of its cleanup target.
        try {
            if (! Storage::disk()->put($target, $bytes)) {
                throw new RuntimeException('Write failed.');
            }
        } catch (Throwable) {
            $this->failure("{$label}: preview write failed.");
            $this->cleanup($target, $label);

            return false;
        }

        try {
            $saved = DB::transaction(function () use ($post, $details): ?SocialPost {
                $current = SocialPost::query()->lockForUpdate()->find($post->id, self::COLUMNS);
                if (! $current || $current->imagePaths() !== $post->imagePaths()
                    || $current->getRawOriginal('photo_details') !== $post->getRawOriginal('photo_details')) {
                    return null;
                }

                $saved = DB::table('social_posts')->where('id', $post->id)->update([
                    'photo_details' => json_encode($details, JSON_THROW_ON_ERROR),
                ]) === 1;

                // MySQL may reorder JSON object keys on write.
                return $saved ? $current->refresh() : null;
            });
        } catch (Throwable) {
            $this->failure("{$label}: database write failed.");
            // A lost connection can leave the commit outcome unknown.
            try {
                $current = SocialPost::query()->useWritePdo()->find($post->id, self::COLUMNS);
                if ($current && in_array($target, $current->storedImagePaths(), true)) {
                    return false;
                }
            } catch (Throwable) {
                $this->error("{$label}: commit unverified, retained candidate for review.");

                return false;
            }
            $this->cleanup($target, $label);

            return false;
        }

        if (! $saved) {
            $this->failure("{$label}: post changed or deleted. Retry this post.");
            $this->cleanup($target, $label);

            return false;
        }

        $post->setRawAttributes($saved->getAttributes(), true);

        return true;
    }

    private function cleanup(string $target, string $label): void
    {
        try {
            if (Storage::disk()->delete($target)) {
                return;
            }
        } catch (Throwable) {
            // Report the cleanup failure without exposing private paths.
        }
        $this->error("{$label}: preview cleanup failed.");
    }

    private function failure(string $message): void
    {
        $this->counts['failures']++;
        $this->error($message);
    }
}
