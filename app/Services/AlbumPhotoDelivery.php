<?php

namespace App\Services;

use Aws\Exception\AwsException;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use League\Flysystem\UnableToReadFile;
use Psr\Http\Message\StreamInterface;
use RuntimeException;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

final class AlbumPhotoDelivery
{
    /** Called only after profile and album authorization. */
    public function respond(Request $request, FilesystemAdapter $disk, string $path, ?string $variant = null): StreamedResponse
    {
        if ($variant !== null) {
            try {
                return $this->stream($request, $disk, $variant);
            } catch (NotFoundHttpException) {
                // A missing derivative can use the authorized original. Service errors still fail closed.
            }
        }

        return $this->stream($request, $disk, $path);
    }

    private function stream(Request $request, FilesystemAdapter $disk, string $path): StreamedResponse
    {
        $head = $request->isMethod('HEAD');
        $body = null;
        $prefix = '';

        try {
            $name = basename($path);
            $fallback = str_replace('%', '', Str::ascii($name)) ?: str_repeat('_', mb_strlen($name));
            $disposition = HeaderUtils::makeDisposition('inline', $name, $fallback);

            if ($disk instanceof AwsS3V3Adapter) {
                $options = ['Bucket' => $disk->getConfig()['bucket'], 'Key' => $disk->path($path)];
                $object = $head
                    ? $disk->getClient()->headObject($options)
                    : $disk->getClient()->getObject($options + ['@http' => ['stream' => true]]);
                $body = $object['Body'] ?? null;
                $length = $object['ContentLength'] ?? null;
                $type = $object['ContentType'] ?? null;
            } else {
                $stream = $disk->readStream($path);
                if (! is_resource($stream)) {
                    throw UnableToReadFile::fromLocation($path);
                }
                $body = Utils::streamFor($stream);
                $length = $body->getSize();
                $prefix = $body->read(8192);
                $type = (new \finfo(FILEINFO_MIME_TYPE))->buffer($prefix);
            }
        } catch (AwsException $exception) {
            if ($exception->getAwsErrorCode() === 'NoSuchKey'
                || ($exception->getStatusCode() === 404 && $exception->getAwsErrorCode() !== 'NoSuchBucket')) {
                abort(404);
            }
            abort(502, 'Album photo storage is unavailable.');
        } catch (UnableToReadFile) {
            abort(404);
        } catch (Throwable) {
            if ($body instanceof StreamInterface) {
                $body->close();
            }
            abort(502, 'Album photo storage is unavailable.');
        }

        if (! is_int($length) || $length < 1 || strlen($prefix) > $length
            || ! in_array($type, ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/octet-stream', 'text/plain'], true)
            || ($body !== null && ! $body instanceof StreamInterface)
            || (! $head && (! $body instanceof StreamInterface || ! $body->isReadable()))) {
            if ($body instanceof StreamInterface) {
                $body->close();
            }
            abort(502, 'Album photo storage is unavailable.');
        }

        $headers = [
            'Content-Type' => $type,
            'Content-Length' => (string) $length,
            'Content-Disposition' => $disposition,
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ];

        if ($head) {
            $body?->close();

            return response()->stream(static fn () => null, 200, $headers);
        }

        return response()->stream(static function () use ($body, $length, $prefix): void {
            try {
                echo $prefix;
                $length -= strlen($prefix);
                while ($length > 0) {
                    $bytes = $body->read(min(65536, $length));
                    if ($bytes === '') {
                        throw new RuntimeException('Unexpected end of image.');
                    }
                    echo $bytes;
                    $length -= strlen($bytes);
                }
            } catch (Throwable) {
                throw new RuntimeException('Album photo stream failed.');
            } finally {
                $body->close();
            }
        }, 200, $headers);
    }
}
