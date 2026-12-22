<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\SocialActivityNotification;
use App\Services\ProfileAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ThemeReactionController extends Controller
{
    public function toggle(Request $request, User $user, ProfileAccess $access): RedirectResponse
    {
        $actor = $request->user();
        abort_if($actor->is($user), 403);
        abort_unless($access->canViewProfile($user, $actor), 403);

        $theme = $user->profileThemes()->where('is_active', true)->first();
        abort_unless($theme !== null, 404);

        $existing = $theme->lovers()->where('user_id', $actor->id)->exists();

        if ($existing) {
            $theme->lovers()->detach($actor->id);
        } else {
            $theme->lovers()->syncWithoutDetaching([$actor->id]);

            $alreadyNotified = $user->notifications()
                ->where('data->activity', 'theme_love')
                ->where('data->actor_id', $actor->id)
                ->where('created_at', '>=', now()->subMinutes(10))
                ->exists();

            if (! $alreadyNotified) {
                $user->notify(new SocialActivityNotification(
                    'theme_love',
                    $actor,
                    "{$actor->name} loved your profile theme!",
                    route('profiles.show', $user->username),
                ));
            }
        }

        return back();
    }
}
