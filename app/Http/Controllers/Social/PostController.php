<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\SocialPost;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\ProfileAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class PostController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:1000'],
            'visibility' => ['required', 'in:public,friends,private'],
        ]);

        SocialPost::query()->create([
            'user_id' => $request->user()->id,
            'kind' => 'post',
            ...$validated,
        ]);

        return back();
    }

    public function shoutout(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $validated = $request->validate([
            'body' => ['required', 'string', 'max:500'],
        ]);
        $author = $request->user();
        abort_unless($access->canMessage($author, $user), 403);

        SocialPost::query()->create([
            'user_id' => $author->id,
            'profile_user_id' => $user->id,
            'kind' => 'shoutout',
            'visibility' => 'friends',
            'body' => $validated['body'],
        ]);

        $user->notify(new SocialActivityNotification(
            'shoutout',
            $author,
            "{$author->name} left you a shoutout.",
            route('profiles.show', $user->username),
        ));

        return back();
    }

    public function destroy(Request $request, SocialPost $socialPost): RedirectResponse
    {
        abort_unless($socialPost->user_id === $request->user()->id, 403);

        $socialPost->delete();

        return back();
    }
}
