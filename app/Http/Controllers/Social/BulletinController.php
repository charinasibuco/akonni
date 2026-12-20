<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Bulletin;
use App\Services\DiscussionImage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class BulletinController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateBulletin($request);

        DiscussionImage::attach($request->file('image'), fn (?string $path): Bulletin => $request->user()->bulletins()->create([
            ...$validated,
            'image_path' => $path,
        ]));

        return back();
    }

    public function update(Request $request, Bulletin $bulletin): RedirectResponse
    {
        abort_unless($bulletin->user_id === $request->user()->id, 403);

        $validated = $this->validateBulletin($request, $bulletin);
        $previous = $bulletin->image_path;
        DiscussionImage::attach($request->file('image'), function (?string $path) use ($validated, $bulletin, $request, $previous): Bulletin {
            $bulletin->update([
                ...$validated,
                'image_path' => $path ?? ($request->boolean('remove_image') ? null : $previous),
            ]);

            return $bulletin;
        });

        if ($previous && $previous !== $bulletin->image_path) {
            Storage::disk()->delete($previous);
        }

        return back();
    }

    /** @return array{title: string, body: string, visibility: string} */
    private function validateBulletin(Request $request, ?Bulletin $bulletin = null): array
    {
        $hasImage = $request->hasFile('image') || ($bulletin?->image_path && ! $request->boolean('remove_image'));
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'body' => ['nullable', Rule::requiredIf(! $hasImage), 'string', 'max:2000'],
            'image' => ['nullable', ...DiscussionImage::FILE_RULES],
            'remove_image' => ['sometimes', 'boolean'],
            'visibility' => ['required', 'in:public,friends,private'],
        ]);

        return ['title' => $data['title'], 'body' => $data['body'] ?? '', 'visibility' => $data['visibility']];
    }

    public function destroy(Request $request, Bulletin $bulletin): RedirectResponse
    {
        abort_unless($bulletin->user_id === $request->user()->id, 403);

        $bulletin->delete();

        return back();
    }
}
