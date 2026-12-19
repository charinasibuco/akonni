<?php

namespace App\Http\Controllers;

use App\Models\SocialPost;
use App\Models\TeamInvitation;
use App\Services\FriendDirectory;
use App\Services\PostDiscussions;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, FriendDirectory $friends, PostDiscussions $discussions): Response
    {
        $email = strtolower($request->user()->email);

        $pendingInvitations = TeamInvitation::query()
            ->with(['inviter', 'team'])
            ->whereRaw('LOWER(email) = ?', [$email])
            ->whereNull('accepted_at')
            ->where(fn ($query) => $query
                ->whereNull('expires_at')
                ->orWhere('expires_at', '>=', now()))
            ->latest()
            ->get()
            ->map(fn (TeamInvitation $invitation) => [
                'code' => $invitation->code,
                'inviterName' => $invitation->inviter->name,
                'team' => [
                    'name' => $invitation->team->name,
                    'slug' => $invitation->team->slug,
                ],
            ]);

        $user = $request->user();
        $user->forceFill(['last_active_at' => now()])->save();

        $friendIds = $discussions->friendIds();
        $feedUserIds = $friendIds->concat([$user->id])->unique()->values();

        $posts = $discussions->posts()
            ->with('author:id,name,username,avatar_path')
            ->where('kind', 'post')
            ->whereIn('user_id', $feedUserIds)
            ->latest('id')
            ->limit(30)
            ->get();
        $discussions->load($posts);
        $activity = $posts
            ->map(fn (SocialPost $post): array => [
                'id' => $post->id,
                'discussion' => $discussions->discussion($post),
                'body' => $post->body,
                'createdAt' => $post->created_at?->diffForHumans(),
                'visibility' => $post->visibility,
                'author' => [
                    'name' => $post->author->name,
                    'username' => $post->author->username,
                    'avatarUrl' => $post->author->avatarUrl(),
                    'profileUrl' => route('profiles.show', $post->author->username),
                ],
            ]);

        return Inertia::render('dashboard', [
            'pendingInvitations' => $pendingInvitations,
            'activity' => $activity,
            'onlineFriends' => $friends->online($friendIds),
            'friendCount' => $friendIds->count(),
            'unreadNotifications' => $user->unreadNotifications()->count(),
        ]);
    }
}
