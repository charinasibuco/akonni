<?php

namespace App\Models;

use App\Concerns\HasTeams;
use App\Services\AvatarVariants;
use App\Services\ImageLifecycle;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property int|null $current_team_id
 * @property string $username
 * @property string|null $bio
 * @property string|null $location
 * @property string|null $avatar_path
 * @property string|null $avatar_original_path
 * @property array{x: float, y: float, zoom: float}|null $avatar_crop
 * @property array{source: string, path: string|null, x: int, y: int, fit?: string, zoom?: float}|null $profile_cover
 * @property bool $profile_is_private
 * @property bool $show_online_status
 * @property bool $allow_profile_visits
 * @property Carbon|null $share_profile_visits_from
 * @property bool $show_profile_visits
 * @property Carbon|null $last_active_at
 * @property bool $is_moderator
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Team|null $currentTeam
 * @property-read Collection<int, Team> $ownedTeams
 * @property-read Collection<int, Membership> $teamMemberships
 * @property-read Collection<int, Team> $teams
 */
#[Fillable([
    'name',
    'email',
    'password',
    'current_team_id',
    'username',
    'bio',
    'location',
    'avatar_path',
    'profile_is_private',
    'show_online_status',
    'allow_profile_visits',
    'show_profile_visits',
    'last_active_at',
])]
#[Hidden([
    'password',
    'two_factor_secret',
    'two_factor_recovery_codes',
    'remember_token',
    'profile_cover',
    'soundtrack',
    'bio',
    'location',
    'avatar_path',
    'avatar_original_path',
    'avatar_crop',
    'profile_is_private',
    'show_online_status',
    'allow_profile_visits',
    'show_profile_visits',
    'share_profile_visits_from',
    'last_active_at',
    'is_moderator',
    'invitation_verification_required',
])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasTeams, Notifiable, TwoFactorAuthenticatable;

    public const COVER_IMAGES = [
        'dreamy-cloud' => 'Dreamy Cloud',
        'music-beat' => 'Music Beat',
        'rock-rebel' => 'Rock Rebel',
        'blue-sadness' => 'Blue Sadness',
    ];

    /** @return array{source: string, url: string|null, x: int, y: int, fit: string, zoom: float} */
    public function profileCover(): array
    {
        $cover = $this->profile_cover;
        $source = $cover['source'] ?? 'default';

        return [
            'source' => $source,
            'url' => match ($source) {
                'default' => null,
                'upload' => route('media.cover', [$this->username, 'v' => substr(sha1($cover['path']), 0, 12)]),
                default => "/images/themes/{$source}.webp",
            },
            'x' => $cover['x'] ?? 50,
            'y' => $cover['y'] ?? 50,
            'zoom' => (float) ($cover['zoom'] ?? 1),
            'fit' => $source === 'upload' ? ($cover['fit'] ?? 'contain') : 'cover',
        ];
    }

    public function needsInvitationVerification(): bool
    {
        return $this->invitation_verification_required && ! $this->hasVerifiedEmail();
    }

    public function avatarUrl(): ?string
    {
        return $this->avatar_path ? route('media.avatar', [$this->username, 'v' => $this->avatarVersion()]) : null;
    }

    public function avatarVersion(): ?string
    {
        return $this->avatar_path ? substr(sha1($this->avatar_path), 0, 12) : null;
    }

    public function delete(): ?bool
    {
        return DB::transaction(function (): ?bool {
            $user = static::query()->lockForUpdate()->find($this->id);
            if (! $user) {
                return null;
            }

            $paths = collect([
                $user->avatar_path,
                $user->avatar_original_path,
                ...($user->avatar_path ? AvatarVariants::paths($user->id, $user->avatar_path) : []),
                $user->profile_cover['path'] ?? null,
            ])
                ->merge(SocialPost::query()->where(fn ($query) => $query->where('user_id', $user->id)->orWhere('profile_user_id', $user->id))->whereNotNull('image_path')->get(['image_path', 'extra_image_paths', 'photo_details'])->flatMap(fn (SocialPost $post): array => $post->storedImagePaths()))
                ->merge(PostComment::query()->where(fn ($query) => $query->where('user_id', $user->id)
                    ->orWhereIn('social_post_id', SocialPost::query()->where('user_id', $user->id)->orWhere('profile_user_id', $user->id)->select('id')))
                    ->whereNotNull('image_path')->pluck('image_path'))
                ->merge(DirectMessage::query()->where(fn ($query) => $query->where('sender_id', $user->id)->orWhere('recipient_id', $user->id))
                    ->whereNotNull('attachment_path')->pluck('attachment_path'))
                ->merge(Bulletin::query()->where('user_id', $user->id)->whereNotNull('image_path')->pluck('image_path'))
                ->merge(Testimonial::query()->where(fn ($query) => $query->where('author_id', $user->id)->orWhere('profile_user_id', $user->id))
                    ->whereNotNull('image_path')->pluck('image_path'))
                ->merge(ProfilePhoto::query()->where(fn ($query) => $query->where('user_id', $user->id)
                    ->orWhereIn('photo_album_id', $user->photoAlbums()->select('id')))
                    ->lockForUpdate()->get(['id', 'user_id', 'path', 'image_variants'])->flatMap(fn (ProfilePhoto $photo) => $photo->storedImagePaths()))
                ->merge(
                    PlaylistTrack::query()->whereIn('playlist_id', $user->playlists()->select('id'))
                        ->whereNotNull('audio_path')->pluck('audio_path')
                )
                ->merge($user->profileThemes()->get(['styles'])->map(function (ProfileTheme $theme): ?string {
                    $wallpaperUrl = $theme->styles['wallpaper_url'] ?? null;
                    $wallpaperPath = is_string($wallpaperUrl) ? parse_url($wallpaperUrl, PHP_URL_PATH) : null;

                    return is_string($wallpaperPath)
                        ? 'profiles/wallpapers/'.basename($wallpaperPath)
                        : null;
                }))
                ->filter(static fn (mixed $path): bool => is_string($path) && $path !== '')
                ->unique()
                ->values();

            $deleted = parent::delete();
            if ($deleted && $paths->isNotEmpty()) {
                DB::afterCommit(fn () => ImageLifecycle::release($paths->all()));
            }

            return $deleted;
        });
    }

    protected static function booted(): void
    {
        static::creating(function (User $user): void {
            if (! array_key_exists('share_profile_visits_from', $user->getAttributes())) {
                $user->share_profile_visits_from = now();
            }

            if ($user->username) {
                return;
            }

            $baseUsername = Str::limit(Str::slug($user->name) ?: 'member', 24, '');
            $username = $baseUsername;
            $suffix = 1;

            while (static::query()->where('username', $username)->exists()) {
                $number = '-'.$suffix++;
                $username = Str::substr($baseUsername, 0, 30 - Str::length($number)).$number;
            }

            $user->username = $username;
        });
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'invitation_verification_required' => 'boolean',
            'password' => 'hashed',
            'profile_cover' => 'array',
            'avatar_crop' => 'array',
            'soundtrack' => 'array',
            'two_factor_confirmed_at' => 'datetime',
            'profile_is_private' => 'boolean',
            'show_online_status' => 'boolean',
            'allow_profile_visits' => 'boolean',
            'show_profile_visits' => 'boolean',
            'share_profile_visits_from' => 'datetime',
            'last_active_at' => 'datetime',
            'is_moderator' => 'boolean',
        ];
    }

    /**
     * Get the social posts authored by the user.
     *
     * @return HasMany<SocialPost, $this>
     */
    public function socialPosts(): HasMany
    {
        return $this->hasMany(SocialPost::class);
    }

    /**
     * Get the bulletins authored by the user.
     *
     * @return HasMany<Bulletin, $this>
     */
    public function bulletins(): HasMany
    {
        return $this->hasMany(Bulletin::class);
    }

    /**
     * Get testimonials left by the user.
     *
     * @return HasMany<Testimonial, $this>
     */
    public function writtenTestimonials(): HasMany
    {
        return $this->hasMany(Testimonial::class, 'author_id');
    }

    /**
     * Get testimonials displayed on the user's profile.
     *
     * @return HasMany<Testimonial, $this>
     */
    public function testimonials(): HasMany
    {
        return $this->hasMany(Testimonial::class, 'profile_user_id');
    }

    /**
     * Get the user's photo albums.
     *
     * @return HasMany<PhotoAlbum, $this>
     */
    public function photoAlbums(): HasMany
    {
        return $this->hasMany(PhotoAlbum::class);
    }

    /**
     * Get the user's playlists.
     *
     * @return HasMany<Playlist, $this>
     */
    public function playlists(): HasMany
    {
        return $this->hasMany(Playlist::class);
    }

    /**
     * Get profile themes owned by the user.
     *
     * @return HasMany<ProfileTheme, $this>
     */
    public function profileThemes(): HasMany
    {
        return $this->hasMany(ProfileTheme::class);
    }

    /**
     * Get friend requests sent by the user.
     *
     * @return HasMany<Friendship, $this>
     */
    public function sentFriendRequests(): HasMany
    {
        return $this->hasMany(Friendship::class, 'requester_id');
    }

    /**
     * Get friend requests received by the user.
     *
     * @return HasMany<Friendship, $this>
     */
    public function receivedFriendRequests(): HasMany
    {
        return $this->hasMany(Friendship::class, 'addressee_id');
    }

    /**
     * Determine whether a user is a friend.
     */
    public function isFriendWith(self $other): bool
    {
        return Friendship::query()
            ->where('status', 'accepted')
            ->where(function ($query) use ($other): void {
                $query->where('requester_id', $this->id)
                    ->where('addressee_id', $other->id);
            })
            ->orWhere(function ($query) use ($other): void {
                $query->where('status', 'accepted')
                    ->where('requester_id', $other->id)
                    ->where('addressee_id', $this->id);
            })
            ->exists();
    }

    /**
     * Determine whether either user has blocked the other.
     */
    public function hasBlockedRelationshipWith(self $other): bool
    {
        return UserBlock::query()
            ->where(fn ($query) => $query
                ->where('blocker_id', $this->id)
                ->where('blocked_id', $other->id))
            ->orWhere(fn ($query) => $query
                ->where('blocker_id', $other->id)
                ->where('blocked_id', $this->id))
            ->exists();
    }
}
