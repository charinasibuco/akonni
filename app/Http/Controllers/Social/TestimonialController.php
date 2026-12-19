<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\ProfileAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class TestimonialController extends Controller
{
    public function store(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:1000'],
        ]);
        $author = $request->user();
        abort_unless($access->canMessage($author, $user), 403);

        Testimonial::query()->create([
            'author_id' => $author->id,
            'profile_user_id' => $user->id,
            'body' => $validated['body'],
        ]);

        $user->notify(new SocialActivityNotification(
            'testimonial',
            $author,
            "{$author->name} left you a testimonial to review.",
            route('profile-settings.edit'),
        ));

        return back();
    }

    public function update(Request $request, Testimonial $testimonial): RedirectResponse
    {
        abort_unless($testimonial->profile_user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
        ]);
        $testimonial->update([
            'status' => $validated['status'],
            'approved_at' => $validated['status'] === 'approved' ? now() : null,
        ]);

        return back();
    }

    public function destroy(Request $request, Testimonial $testimonial): RedirectResponse
    {
        abort_unless(in_array($request->user()->id, [
            $testimonial->profile_user_id,
            $testimonial->author_id,
        ], true), 403);

        $testimonial->delete();

        return back();
    }
}
