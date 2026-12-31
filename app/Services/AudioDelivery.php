<?php

namespace App\Services;

use App\Models\PlaylistTrack;
use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use League\Flysystem\UnableToRetrieveMetadata;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

final class AudioDelivery
{
    /** Called only after playlist and profile authorization. */
    public function respond(Request $request, PlaylistTrack $track): Response
    {
        $disk = Storage::disk();
        $path = $track->audio_path;

        try {
            $length = $disk->size($path);
        } catch (UnableToRetrieveMetadata) {
            abort(404);
        }

        $response = response('', 200, [
            'Content-Type' => 'audio/mpeg',
            'Cache-Control' => 'private, no-cache, must-revalidate',
            'X-Content-Type-Options' => 'nosniff',
            'Accept-Ranges' => 'bytes',
            'Content-Length' => (string) $length,
        ])->setEtag($track->audioVersion());

        if ($response->isNotModified($request) || $request->isMethod('HEAD') || $length === 0) {
            return $response;
        }

        $range = $request->header('Range');
        $ifRange = $request->header('If-Range');
        if ($ifRange !== null && $ifRange !== $response->getEtag()) {
            $range = null;
        }

        $start = 0;
        $end = $length - 1;
        if ($range !== null && preg_match('/^bytes=/i', $range) && ! str_contains($range, ',')) {
            $bounds = $this->bounds($range, $length);
            if ($bounds === null) {
                return response('', 416, [
                    'Content-Range' => "bytes */$length",
                    'Cache-Control' => 'private, no-store',
                ]);
            }
            [$start, $end] = $bounds;
            $response->setStatusCode(206);
            $response->headers->set('Content-Range', "bytes $start-$end/$length");
        }

        $count = $end - $start + 1;
        $response->headers->set('Content-Length', (string) $count);
        $stream = $this->open($disk, $path, $start, $end, $length);

        return response()->stream(static function () use ($stream, $count): void {
            try {
                while ($count > 0 && ! feof($stream)) {
                    $bytes = fread($stream, min(65536, $count));
                    if ($bytes === false || $bytes === '') {
                        break;
                    }
                    echo $bytes;
                    $count -= strlen($bytes);
                }
            } finally {
                fclose($stream);
            }
        }, $response->getStatusCode(), $response->headers->all());
    }

    /** @return array{int, int}|null */
    private function bounds(string $range, int $length): ?array
    {
        if (! preg_match('/^bytes=(\d*)-(\d*)$/iD', $range, $parts)) {
            return null;
        }
        if ($parts[1] === '') {
            $start = max(0, $length - (int) $parts[2]);
            $end = $length - 1;
        } else {
            $start = (int) $parts[1];
            $end = $parts[2] === '' ? $length - 1 : min((int) $parts[2], $length - 1);
        }

        return $start <= $end ? [$start, $end] : null;
    }

    /** @return resource */
    private function open(FilesystemAdapter $disk, string $path, int $start, int $end, int $length)
    {
        if ($disk instanceof AwsS3V3Adapter) {
            // Flysystem readStream cannot forward a byte range to object storage.
            $options = [
                'Bucket' => $disk->getConfig()['bucket'],
                'Key' => $disk->path($path),
                '@http' => ['stream' => true],
            ];
            if ($start !== 0 || $end !== $length - 1) {
                $options['Range'] = "bytes=$start-$end";
            }
            try {
                $object = $disk->getClient()->getObject($options);
                $body = $object['Body'];
                if (isset($options['Range']) && $object['ContentRange'] !== "bytes $start-$end/$length") {
                    $body->close();
                    abort(502);
                }
                $stream = $body->detach();
            } catch (Throwable) {
                abort(502, 'Audio storage is unavailable.');
            }
        } else {
            $stream = $disk->readStream($path);
            if (is_resource($stream) && $start > 0 && fseek($stream, $start) !== 0) {
                fclose($stream);
                abort(502);
            }
        }
        abort_unless(is_resource($stream), 404);

        return $stream;
    }
}
