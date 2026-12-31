<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\ExecutableFinder;
use Throwable;

final class Mp3Optimizer
{
    private const BITRATE = 96000;

    public function __construct(private ExecutableFinder $executables) {}

    public function store(UploadedFile $upload, int $userId): string|false
    {
        $directory = 'profile-audio/'.$userId;
        // A new key on every write keeps previously issued validators immutable.
        $name = Str::random(40).'.mp3';
        $candidate = config('mp3.compression_enabled') ? $this->optimize($upload) : null;
        if ($candidate === null) {
            return $upload->storeAs($directory, $name);
        }

        try {
            return Storage::disk()->putFileAs($directory, $candidate, $name);
        } finally {
            @unlink($candidate);
        }
    }

    private function optimize(UploadedFile $upload): ?string
    {
        $candidate = null;
        $accepted = false;
        try {
            $encoder = $this->executables->find('ffmpeg');
            $probe = $this->executables->find('ffprobe');
            if (! $encoder || ! $probe) {
                return null;
            }

            $source = $upload->getPathname();
            $input = $this->inspect($probe, $source);
            if (! $input || $input['bitrate'] <= self::BITRATE) {
                return null;
            }

            $candidate = tempnam(sys_get_temp_dir(), 'akonni-mp3-');
            if ($candidate === false) {
                return null;
            }

            // 3 MB is a target, not a duration cap. Encode the entire audio stream.
            $process = Process::timeout(20)->run([
                $encoder, '-nostdin', '-hide_banner', '-loglevel', 'error', '-xerror',
                '-protocol_whitelist', 'file', '-f', 'mp3', '-i', $source,
                '-map', '0:a:0', '-vn', '-c:a', 'libmp3lame', '-b:a', '96k',
                '-threads', '1', '-f', 'mp3', '-y', $candidate,
            ]);
            if (! $process->successful()) {
                return null;
            }

            clearstatcache(true, $candidate);
            $size = filesize($candidate);
            if (! $size || $size >= $upload->getSize()) {
                return null;
            }

            $output = $this->inspect($probe, $candidate);
            if (! $output || $output['bitrate'] !== self::BITRATE
                || abs($input['duration'] - $output['duration']) > 0.1) {
                return null;
            }

            $accepted = true;

            return $candidate;
        } catch (Throwable) {
            // Missing binaries, timeouts and unreadable audio must not lose the upload.
            return null;
        } finally {
            if (! $accepted && is_string($candidate)) {
                @unlink($candidate);
            }
        }
    }

    /** @return array{bitrate: int, duration: float}|null */
    private function inspect(string $probe, string $path): ?array
    {
        $result = Process::timeout(4)->run([
            $probe, '-v', 'error', '-protocol_whitelist', 'file', '-f', 'mp3',
            '-select_streams', 'a:0', '-show_entries', 'stream=codec_name,bit_rate,duration',
            '-of', 'json', '-i', $path,
        ]);
        if (! $result->successful()) {
            return null;
        }

        $stream = json_decode($result->output(), true, flags: JSON_THROW_ON_ERROR)['streams'][0] ?? [];
        $bitrate = $stream['bit_rate'] ?? null;
        $duration = $stream['duration'] ?? null;
        if (($stream['codec_name'] ?? null) !== 'mp3' || ! is_numeric($bitrate) || ! is_numeric($duration)
            || $bitrate <= 0 || $duration <= 0 || ! is_finite((float) $duration)) {
            return null;
        }

        return ['bitrate' => (int) $bitrate, 'duration' => (float) $duration];
    }
}
