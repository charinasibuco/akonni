<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

#[Signature('akonni:snapshot-post-images {--public-key= : Recipient public key as akonni-v1- followed by 64 hex characters}')]
#[Description('Seal post image recovery metadata to a new object on the private media disk')]
class SnapshotPostImages extends Command
{
    private const MAX_ROWS = 10_000;

    private const MAX_BYTES = 8 * 1024 * 1024;

    public function handle(): int
    {
        $key = $this->option('public-key');
        if (! is_string($key) || ! preg_match('/\Aakonni-v1-([0-9a-f]{64})\z/', $key, $matches)) {
            $this->error('Supply the recovery public key in the required format.');

            return self::INVALID;
        }
        if (! function_exists('sodium_crypto_box_seal')) {
            $this->error('PHP Sodium is required.');

            return self::FAILURE;
        }

        try {
            $publicKey = sodium_hex2bin($matches[1]);
            // Reject unusable Curve25519 points before reading private metadata.
            sodium_crypto_box_seal('', $publicKey);
        } catch (Throwable) {
            $this->error('Invalid recovery public key.');

            return self::INVALID;
        }

        try {
            $disk = Storage::disk();
            $config = $disk->getConfig();
            $driver = $config['driver'] ?? null;
            if (($config['visibility'] ?? 'private') !== 'private'
                || ($driver !== 's3' && ! ($driver === 'local' && app()->environment('local', 'testing')))) {
                $this->error('A private media disk is required.');

                return self::FAILURE;
            }

            $timestamp = now('UTC')->toIso8601String();
            // One statement gives a consistent InnoDB read, including the original JSON strings.
            $posts = DB::table('social_posts')->useWritePdo()
                ->whereNotNull('image_path')->orWhereNotNull('extra_image_paths')->orWhereNotNull('photo_details')
                ->orderBy('id')->limit(self::MAX_ROWS + 1)
                ->get(['id', 'image_path', 'extra_image_paths', 'photo_details', 'updated_at']);
            if ($posts->count() > self::MAX_ROWS) {
                $this->error('Snapshot exceeds the row limit. No object written.');

                return self::FAILURE;
            }

            $payload = json_encode([
                'version' => 1,
                'captured_at' => $timestamp,
                'rows' => $posts->count(),
                'posts' => $posts->all(),
            ], JSON_THROW_ON_ERROR);
            if (strlen($payload) > self::MAX_BYTES) {
                $this->error('Snapshot exceeds the size limit. No object written.');

                return self::FAILURE;
            }
            $ciphertext = sodium_crypto_box_seal($payload, $publicKey);
            unset($payload);
            $checksum = hash('sha256', $ciphertext);
            $id = (string) Str::uuid();
            $path = "recovery/post-images/{$id}.sealed";
            if ($disk->exists($path)) {
                $this->error('Snapshot ID already exists. No object written.');

                return self::FAILURE;
            }
        } catch (Throwable) {
            $this->error('Snapshot preparation failed. No object written.');

            return self::FAILURE;
        }

        try {
            $stored = $disk->put($path, $ciphertext) ? $disk->get($path) : null;
            if (! is_string($stored) || ! hash_equals($checksum, hash('sha256', $stored))) {
                throw new RuntimeException('Snapshot verification failed.');
            }
        } catch (Throwable) {
            $this->error("Snapshot {$id} failed storage verification. Do not use it.");
            try {
                if (! $disk->delete($path)) {
                    $this->error('Check the failed object privately before reuse.');
                }
            } catch (Throwable) {
                $this->error('Check the failed object privately before reuse.');
            }

            return self::FAILURE;
        }

        $this->info("Snapshot {$id} | UTC {$timestamp} | rows {$posts->count()} | SHA-256 {$checksum}");

        return self::SUCCESS;
    }
}
