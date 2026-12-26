<?php

namespace App\Services;

use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class DiscussionImage
{
    public const FILE_RULES = ['image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:max_width=8192,max_height=8192'];

    public const RULES = [
        'body' => ['nullable', 'required_without:image', 'string', 'max:1000'],
        'image' => ['nullable', ...self::FILE_RULES],
    ];

    /**
     * @template T of Model
     *
     * @param  Closure(?string): T  $create
     * @return T
     */
    public static function attach(?UploadedFile $image, Closure $create): Model
    {
        return self::attachMany($image ? [$image] : [], fn (array $paths): Model => $create($paths[0] ?? null));
    }

    /**
     * @template T of Model
     *
     * @param  list<UploadedFile>  $images
     * @param  Closure(list<string>): T  $create
     * @param  (Closure(list<string>): void)|null  $cleanup
     * @return T
     */
    public static function attachMany(array $images, Closure $create, ?Closure $cleanup = null): Model
    {
        $paths = [];

        try {
            foreach ($images as $image) {
                $paths[] = self::store($image);
            }

            return $create($paths);
        } catch (Throwable $exception) {
            if ($cleanup !== null) {
                $cleanup($paths);
            } elseif ($paths !== []) {
                Storage::disk()->delete($paths);
            }

            throw $exception;
        }
    }

    private static function store(UploadedFile $image): string
    {

        $path = $image->store('discussion/images');

        if (! $path) {
            throw ValidationException::withMessages(['image' => 'The image could not be saved.']);
        }

        return $path;
    }
}
