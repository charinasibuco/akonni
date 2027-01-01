<?php

use App\Http\Controllers\Auth\RegistrationVerificationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Social\BulletinController;
use App\Http\Controllers\Social\FriendController;
use App\Http\Controllers\Social\MediaController;
use App\Http\Controllers\Social\MessageController;
use App\Http\Controllers\Social\ModerationController;
use App\Http\Controllers\Social\MusicController;
use App\Http\Controllers\Social\NotificationController;
use App\Http\Controllers\Social\PhotoAlbumController;
use App\Http\Controllers\Social\PokeController;
use App\Http\Controllers\Social\PostController;
use App\Http\Controllers\Social\PostDiscussionController;
use App\Http\Controllers\Social\ProfileController;
use App\Http\Controllers\Social\ProfileSettingsController;
use App\Http\Controllers\Social\ReportController;
use App\Http\Controllers\Social\SlamBookController;
use App\Http\Controllers\Social\TestimonialController;
use App\Http\Controllers\Social\ThemeController;
use App\Http\Controllers\Social\ThemeReactionController;
use App\Http\Controllers\Teams\TeamInvitationController;
use App\Http\Middleware\EnsureModerator;
use App\Http\Middleware\EnsureTeamMembership;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('/registration/verify', [RegistrationVerificationController::class, 'show'])->name('registration-verification.show');
    Route::post('/registration/verify', [RegistrationVerificationController::class, 'verify'])->middleware('throttle:6,1')->name('registration-verification.verify');
    Route::post('/registration/resend', [RegistrationVerificationController::class, 'resend'])->middleware('throttle:3,1')->name('registration-verification.resend');

    Route::get('/members/{user:username}', [ProfileController::class, 'show'])->name('profiles.show');
    Route::get('/members/{user:username}/albums', [PhotoAlbumController::class, 'covers'])->name('profiles.albums.index');
    Route::get('/members/{user:username}/albums/{photoAlbum}/photos', [PhotoAlbumController::class, 'gallery'])
        ->scopeBindings()
        ->name('profiles.albums.photos');
    Route::get('/themes/{shareCode}', [ThemeController::class, 'show'])->name('themes.show');
    Route::get('/media/profiles/{user:username}/avatar', [MediaController::class, 'avatar'])->name('media.avatar');
    Route::get('/media/profiles/{user:username}/cover', [MediaController::class, 'cover'])->name('media.cover');
    Route::get('/media/wallpapers/{filename}', [MediaController::class, 'wallpaper'])
        ->where('filename', '[A-Za-z0-9]{40}\.(?:jpg|jpeg|png|webp)')->name('media.wallpaper');
    Route::get('/media/audio/{playlistTrack}', [MediaController::class, 'audio'])
        ->withoutMiddleware('cache.headers:private;no_store')
        ->name('media.audio');
    Route::get('/media/bulletins/{bulletin}/image', [MediaController::class, 'bulletinImage'])->name('media.bulletin-image');
    Route::get('/media/posts/{socialPost}/image/{index?}', [MediaController::class, 'postImage'])->whereNumber('index')->name('media.post-image');
    Route::get('/media/posts/{socialPost}/comments/{comment}/image', [MediaController::class, 'commentImage'])->whereNumber('comment')->name('media.comment-image');
    Route::get('/media/testimonials/{testimonial}/image', [MediaController::class, 'testimonialImage'])->name('media.testimonial-image');
    Route::get('/media/photos/{profilePhoto}', [MediaController::class, 'photo'])->name('media.photos.show');
    Route::get('/posts/{socialPost}/comments', [PostDiscussionController::class, 'index'])->name('posts.comments.index');
    Route::get('/posts/{socialPost}/reactions', [PostDiscussionController::class, 'reactors'])->name('posts.reactors');

    Route::post('/slam-book/answers', [SlamBookController::class, 'answer'])->middleware('throttle:20,1')->name('slam-book.answers.store');
    Route::delete('/slam-book/answers/{answer}', [SlamBookController::class, 'removeAnswer'])->name('slam-book.answers.destroy');
    Route::post('/slam-book/{recipient}/entries', [SlamBookController::class, 'sign'])->middleware('throttle:10,1')->name('slam-book.entries.store');
    Route::patch('/slam-book/entries/{entry}/answer', [SlamBookController::class, 'editEntry'])->middleware('throttle:20,1')->name('slam-book.entries.edit-answer');
    Route::post('/slam-book/entries/{entry}/reaction', [SlamBookController::class, 'react'])->middleware('throttle:60,1')->name('slam-book.entries.react');
    Route::patch('/slam-book/entries/{entry}', [SlamBookController::class, 'updateEntry'])->name('slam-book.entries.update');
    Route::delete('/slam-book/entries/{entry}', [SlamBookController::class, 'removeEntry'])->name('slam-book.entries.destroy');
    Route::patch('/slam-book/preferences', [SlamBookController::class, 'preferences'])->name('slam-book.preferences.update');
    Route::post('/slam-book/suggestion/another', [SlamBookController::class, 'another'])->middleware('throttle:20,1')->name('slam-book.suggestion.another');
    Route::post('/slam-book/suggestion/dismiss', [SlamBookController::class, 'dismiss'])->name('slam-book.suggestion.dismiss');
    Route::post('/slam-book/suggestion/restore', [SlamBookController::class, 'restore'])->name('slam-book.suggestion.restore');
    Route::get('/profile/preview', [ProfileController::class, 'preview'])->name('profiles.preview');
    Route::post('/members/{user:username}/cover', [ProfileSettingsController::class, 'updateCover'])
        ->middleware('throttle:20,1')
        ->name('profiles.cover');
    Route::post('/profile/avatar', [ProfileSettingsController::class, 'updateAvatar'])
        ->middleware('throttle:20,1')
        ->name('profile-settings.avatar');
    Route::patch('/profile/visit-sharing', [ProfileSettingsController::class, 'updateVisitSharing'])->name('profile-settings.visit-sharing');
    Route::patch('/profile/about', [ProfileSettingsController::class, 'updateAbout'])
        ->middleware('throttle:20,1')
        ->name('profile-settings.about');
    Route::get('/profile/settings', [ProfileSettingsController::class, 'edit'])->name('profile-settings.edit');
    Route::post('/profile/settings', [ProfileSettingsController::class, 'update'])
        ->middleware('throttle:20,1')
        ->name('profile-settings.update');

    Route::get('/profile/customize', [ThemeController::class, 'index'])->name('profile-themes.edit');
    Route::post('/profile/themes', [ThemeController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('profile-themes.store');
    Route::post('/profile/themes/presets/{profileThemePreset:slug}/apply', [ThemeController::class, 'applyPreset'])
        ->name('profile-themes.presets.apply');
    Route::post('/profile/themes/reset', [ThemeController::class, 'reset'])
        ->name('profile-themes.reset');
    Route::put('/profile/themes/{profileTheme}', [ThemeController::class, 'update'])
        ->middleware('throttle:20,1')
        ->name('profile-themes.update');
    Route::post('/profile/themes/{profileTheme}/activate', [ThemeController::class, 'activate'])
        ->name('profile-themes.activate');
    Route::delete('/profile/themes/{profileTheme}', [ThemeController::class, 'destroy'])
        ->name('profile-themes.destroy');
    Route::post('/profile/themes/{profileTheme}/share', [ThemeController::class, 'share'])->name('profile-themes.share');
    Route::post('/themes/{shareCode}/apply', [ThemeController::class, 'apply'])->name('themes.apply');

    Route::get('/people/search', [FriendController::class, 'search'])->middleware('throttle:90,1')->name('people.search');
    Route::get('/friends', [FriendController::class, 'index'])->name('friends.index');
    Route::get('/friends/presence', [FriendController::class, 'presence'])->middleware('throttle:30,1')->name('friends.presence');
    Route::post('/friends/{user}', [FriendController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('friends.store');
    Route::post('/friends/{user}/featured', [FriendController::class, 'feature'])->name('friends.feature');
    Route::delete('/friends/{user}/featured', [FriendController::class, 'unfeature'])->name('friends.unfeature');
    Route::patch('/friend-requests/{friendship}', [FriendController::class, 'update'])->name('friend-requests.update');
    Route::delete('/friend-requests/{friendship}', [FriendController::class, 'cancel'])->name('friend-requests.cancel');
    Route::delete('/friend-requests/{friendship}/decline', [FriendController::class, 'decline'])->name('friend-requests.decline');
    Route::delete('/friendships/{friendship}', [FriendController::class, 'destroy'])->name('friendships.destroy');
    Route::post('/users/{user}/block', [FriendController::class, 'block'])->name('blocks.store');
    Route::delete('/users/{user}/block', [FriendController::class, 'unblock'])->name('blocks.destroy');

    Route::post('/posts', [PostController::class, 'store'])
        ->middleware('throttle:30,1')
        ->name('posts.store');
    Route::get('/posts/submissions/{submission}', [PostController::class, 'submission'])
        ->middleware('throttle:30,1')->whereUuid('submission')->name('posts.submissions.show');
    Route::post('/posts/submissions/{submission}/cancel', [PostController::class, 'cancelSubmission'])
        ->middleware('throttle:30,1')->whereUuid('submission')->name('posts.submissions.cancel');
    Route::patch('/posts/{socialPost}', [PostController::class, 'update'])->name('posts.update');
    Route::delete('/posts/{socialPost}', [PostController::class, 'destroy'])->name('posts.destroy');
    Route::prefix('posts/{socialPost}')->name('posts.')->middleware('throttle:60,1')->group(function () {
        Route::post('/reaction', [PostDiscussionController::class, 'react'])->name('react');
        Route::post('/comments/{comment}/reaction', [PostDiscussionController::class, 'reactToComment'])->whereNumber('comment')->name('comments.react');
        Route::post('/comments', [PostDiscussionController::class, 'store'])->name('comments.store');
        Route::patch('/comments/{comment}', [PostDiscussionController::class, 'update'])->whereNumber('comment')->name('comments.update');
        Route::delete('/comments/{comment}', [PostDiscussionController::class, 'destroy'])->whereNumber('comment')->name('comments.destroy');
    });
    Route::post('/members/{user:username}/shoutouts', [PostController::class, 'shoutout'])
        ->middleware('throttle:20,1')
        ->name('shoutouts.store');
    Route::post('/members/{user:username}/poke', [PokeController::class, 'store'])
        ->middleware('throttle:20,1')
        ->name('profiles.poke');
    Route::post('/members/{user:username}/theme/love', [ThemeReactionController::class, 'toggle'])
        ->middleware('throttle:30,1')
        ->name('profiles.theme-love');

    Route::get('/friend-notes', [TestimonialController::class, 'create'])->name('testimonials.create');
    Route::post('/testimonials/{user}', [TestimonialController::class, 'store'])
        ->middleware('throttle:10,1')
        ->name('testimonials.store');
    Route::patch('/testimonials/{testimonial}', [TestimonialController::class, 'update'])->name('testimonials.update');
    Route::post('/testimonials/{testimonial}/reaction', [TestimonialController::class, 'react'])
        ->middleware('throttle:60,1')
        ->name('testimonials.react');
    Route::post('/testimonials/{testimonial}/comments', [TestimonialController::class, 'comment'])
        ->middleware('throttle:30,1')
        ->name('testimonials.comment');
    Route::delete('/testimonials/{testimonial}', [TestimonialController::class, 'destroy'])->name('testimonials.destroy');

    Route::get('/albums', [PhotoAlbumController::class, 'index'])->name('albums.index');
    Route::get('/albums/upload-choices', [PhotoAlbumController::class, 'uploadChoices'])->name('albums.upload-choices');
    Route::post('/albums', [PhotoAlbumController::class, 'store'])->name('albums.store');
    Route::post('/albums/{photoAlbum}/photos', [PhotoAlbumController::class, 'storePhoto'])
        ->middleware('throttle:20,1')
        ->name('albums.photos.store');
    Route::delete('/albums/{photoAlbum}', [PhotoAlbumController::class, 'destroy'])->name('albums.destroy');
    Route::delete('/photos/{profilePhoto}', [PhotoAlbumController::class, 'destroyPhoto'])->name('photos.destroy');

    Route::get('/music', [MusicController::class, 'index'])->name('music.index');
    Route::post('/music/soundtrack', [MusicController::class, 'soundtrack'])->name('music.soundtrack');
    Route::post('/music/tracks', [MusicController::class, 'storeTrack'])->middleware('throttle:20,1')->name('music.tracks');
    Route::post('/playlists', [MusicController::class, 'store'])->name('playlists.store');
    Route::delete('/playlists/{playlist}', [MusicController::class, 'destroy'])->name('playlists.destroy');
    Route::post('/playlists/{playlist}/tracks', [MusicController::class, 'storeTrack'])->middleware('throttle:20,1')->name('playlists.tracks.store');
    Route::delete('/playlist-tracks/{playlistTrack}', [MusicController::class, 'destroyTrack'])->name('playlist-tracks.destroy');

    Route::post('/bulletins', [BulletinController::class, 'store'])->name('bulletins.store');
    Route::patch('/bulletins/{bulletin}', [BulletinController::class, 'update'])->name('bulletins.update');
    Route::delete('/bulletins/{bulletin}', [BulletinController::class, 'destroy'])->name('bulletins.destroy');

    Route::get('/media/messages/{directMessage}/attachment', [MediaController::class, 'messageAttachment'])->name('media.message-attachment');
    Route::get('/messages', [MessageController::class, 'index'])->name('messages.index');
    Route::get('/messages/{user}', [MessageController::class, 'show'])->name('messages.show');
    Route::post('/messages/{user}', [MessageController::class, 'store'])
        ->middleware('throttle:30,1')
        ->name('messages.store');
    Route::patch('/messages/{directMessage}', [MessageController::class, 'update'])->name('messages.update');
    Route::delete('/messages/{directMessage}', [MessageController::class, 'destroy'])->name('messages.destroy');
    Route::post('/messages/{directMessage}/reaction', [MessageController::class, 'react'])
        ->middleware('throttle:60,1')
        ->name('messages.react');

    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/counts', [NotificationController::class, 'counts'])->name('notifications.counts');
    Route::patch('/notifications/read', [NotificationController::class, 'markAllRead'])->name('notifications.read');
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead'])->whereUuid('notification')->name('notifications.read-one');
    Route::patch('/notifications/profile-visits/read', [NotificationController::class, 'markProfileVisitsRead'])->name('notifications.profile-visits.read');

    Route::post('/content-reports', [ReportController::class, 'store'])
        ->middleware('throttle:10,1')
        ->name('content-reports.store');
});

Route::middleware(['auth', EnsureModerator::class])->prefix('moderation')->name('moderation.')->group(function () {
    Route::get('/reports', [ModerationController::class, 'index'])->name('reports.index');
    Route::get('/slam-book-entries/{entry}/sender', [ModerationController::class, 'slamBookSender'])->name('slam-book.sender');
    Route::patch('/reports/{contentReport}', [ModerationController::class, 'update'])->name('reports.update');
});

Route::prefix('{current_team}')
    ->middleware(['auth', 'verified', EnsureTeamMembership::class])
    ->group(function () {
        Route::get('dashboard', DashboardController::class)->name('dashboard');
    });

Route::middleware(['auth'])->group(function () {
    Route::post('invitations/{invitation}/accept', [TeamInvitationController::class, 'accept'])->name('invitations.accept');
    Route::delete('invitations/{invitation}', [TeamInvitationController::class, 'decline'])->name('invitations.decline');
});

require __DIR__.'/settings.php';
