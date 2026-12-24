<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\AvatarVariants;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

#[Signature('myvibe:optimize-avatars
    {--dry-run : Measure without writing variants}
    {--batch=20 : Number of users loaded per batch (1-100)}
    {--limit= : Maximum number of users to inspect}
    {--after=0 : Resume after this user ID}
    {--user= : Process one user ID}')]
#[Description('Generate private avatar variants from existing saved crops')]
class OptimizeAvatars extends Command
{
    public function handle(): int
    {
        foreach (['batch', 'limit', 'after', 'user'] as $name) {
            $value = $this->option($name);
            if ($value !== null && filter_var($value, FILTER_VALIDATE_INT, [
                'options' => ['min_range' => $name === 'after' ? 0 : 1],
            ]) === false) {
                $this->error("Invalid --{$name} value.");

                return self::FAILURE;
            }
        }

        $batch = (int) $this->option('batch');
        $limit = (int) $this->option('limit');
        $after = (int) $this->option('after');
        $userId = (int) $this->option('user');
        if ($batch > 100 || ($userId && $after)) {
            $this->error('Use a batch of 1–100 and choose either --user or --after.');

            return self::FAILURE;
        }

        $query = User::query()->select(['id', 'avatar_path'])->whereNotNull('avatar_path')
            ->where('id', '>', $after)->orderBy('id');
        if ($userId) {
            $query->whereKey($userId);
        }

        $processed = $failed = $generated = 0;
        $dryRun = (bool) $this->option('dry-run');
        $this->info($dryRun ? 'Dry run. No files will be written.' : 'Generating avatar variants.');
        foreach ($query->lazyById($batch) as $user) {
            $processed++;
            try {
                if ($this->process($user, $dryRun)) {
                    $generated++;
                }
            } catch (Throwable $exception) {
                $failed++;
                $this->error("User {$user->id} failed. Retry with --user={$user->id}. ".$exception->getMessage());
            }
            $after = $user->id;
            if ($limit && $processed >= $limit) {
                break;
            }
        }

        $this->info("Inspected {$processed}, generated {$generated}, skipped ".($processed - $generated - $failed).", failed {$failed}. Resume with --after={$after}.");

        return $failed || ($userId && ! $processed) ? self::FAILURE : self::SUCCESS;
    }

    private function process(User $user, bool $dryRun): bool
    {
        $paths = AvatarVariants::paths($user->id, $user->avatar_path);
        if (str_ends_with(strtolower($user->avatar_path), '.gif')) {
            $this->line("User {$user->id} skipped (GIF).");

            return false;
        }

        $missing = [];
        foreach ($paths as $size => $path) {
            if (AvatarVariants::readVariant($path, $size) === null) {
                $missing[] = $size;
            }
        }
        if (! $missing) {
            $this->line("User {$user->id} already optimized.");

            return false;
        }

        $source = AvatarVariants::readSource($user->avatar_path);
        $variants = AvatarVariants::generate($source);
        if (! $variants) {
            $this->line("User {$user->id} skipped (GIF).");

            return false;
        }

        if (! $dryRun) {
            DB::transaction(function () use ($user, $paths, $variants, $missing): void {
                $current = User::query()->lockForUpdate()->find($user->id);
                if ($current?->avatar_path !== $user->avatar_path) {
                    throw new RuntimeException('Avatar changed during processing.');
                }
                foreach ($missing as $size) {
                    if (! Storage::disk()->put($paths[$size], $variants[$size])) {
                        throw new RuntimeException("Could not save the {$size}px variant.");
                    }
                }
            });
        }

        $this->line(sprintf('User %d: %d bytes -> small %d bytes, profile %d bytes.',
            $user->id, strlen($source), strlen($variants[AvatarVariants::SMALL]), strlen($variants[AvatarVariants::PROFILE])));

        return true;
    }
}
