<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\ProfileAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class PokeController extends Controller
{
    public function store(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $actor = $request->user();
        abort_if($actor->is($user), 403);
        abort_unless($access->canViewProfile($user, $actor), 403);

        $recentlyPoked = $user->notifications()
            ->where('data->activity', 'poke')
            ->where('data->actor_id', $actor->id)
            ->where('created_at', '>=', now()->subMinute())
            ->exists();

        if (! $recentlyPoked) {
            $user->notify(new SocialActivityNotification(
                'poke',
                $actor,
                "{$actor->name} poked you!",
                route('profiles.show', $actor->username),
            ));
        }

        return back();
    }
}
