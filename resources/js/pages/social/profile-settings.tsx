import ProfileVisitSharingSwitch from '@/components/profile-visit-sharing-switch';
import MessageSoundSwitch from '@/components/message-sound-switch';
import BioField from '@/components/bio-field';
import { Form, Link } from '@inertiajs/react';
import { Card, Field, SocialPage, Submit } from './ui';
type Profile = {
    username: string;
    avatarUrl: string | null;
    bio: string | null;
    location: string | null;
    isPrivate: boolean;
    showOnlineStatus: boolean;
    allowProfileVisits: boolean;
    showProfileVisits: boolean;
};
export default function ProfileSettings({ profile }: { profile: Profile }) {
    return (
        <SocialPage title="Edit profile">
            <Card title="Profile appearance">
                <p className="mb-3 text-sm text-slate-600">
                    Your theme follows you across AkonNi. Visitors see it on
                    your profile.
                </p>
                <Link
                    href="/profile/customize"
                    className="myvibe-primary inline-block rounded-full px-5 py-2.5 text-sm font-bold"
                >
                    Customize profile theme
                </Link>
            </Card>
            <Card title="Messages">
                <MessageSoundSwitch />
                <p className="mt-1 text-sm">
                    Control message chimes and profile soundtracks in this
                    browser.
                </p>
            </Card>
            <Card title="Profile visits">
                <ProfileVisitSharingSwitch />
            </Card>
            <Card title="Your profile">
                <div className="myvibe-inset mb-5 flex items-center gap-4 rounded-2xl bg-violet-50 p-4">
                    {profile.avatarUrl ? (
                        <img
                            src={profile.avatarUrl}
                            alt={`${profile.username}'s current profile picture`}
                            className="myvibe-avatar-shape size-20 rounded-2xl object-cover"
                        />
                    ) : (
                        <div className="myvibe-badge myvibe-avatar-shape flex size-20 items-center justify-center rounded-2xl bg-violet-100 text-2xl font-black text-violet-800">
                            {profile.username.slice(0, 1).toUpperCase()}
                        </div>
                    )}
                    <div>
                        <p className="font-bold text-slate-800">
                            {profile.avatarUrl
                                ? 'Your current profile picture'
                                : 'No profile picture saved yet'}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                            It appears at the top of your public profile.
                        </p>
                        <Link
                            href={`/members/${profile.username}`}
                            className="mt-2 inline-block text-sm font-bold text-violet-800 underline"
                        >
                            View your profile
                        </Link>
                    </div>
                </div>
                <Form
                    action="/profile/settings"
                    method="post"
                    encType="multipart/form-data"
                    className="grid gap-4 sm:grid-cols-2"
                >
                    {({ errors }) => (
                        <>
                            <Field
                                label="Username"
                                name="username"
                                required
                                defaultValue={profile.username}
                            />
                            <Field
                                label="Location"
                                name="location"
                                defaultValue={profile.location ?? ''}
                            />
                            <div className="min-w-0 sm:col-span-2">
                                <BioField
                                    key={profile.bio}
                                    initial={profile.bio}
                                    error={errors.bio}
                                    optional
                                />
                            </div>
                            <Field
                                label="Profile image"
                                name="avatar"
                                type="file"
                            />
                            {errors.avatar && (
                                <p
                                    className="text-sm font-medium text-rose-700 sm:col-span-2"
                                    role="alert"
                                >
                                    {errors.avatar}
                                </p>
                            )}
                            <div className="grid gap-2 text-sm sm:col-span-2">
                                {[
                                    [
                                        'profile_is_private',
                                        'Private profile',
                                        profile.isPrivate,
                                    ],
                                    [
                                        'show_online_status',
                                        'Show online status',
                                        profile.showOnlineStatus,
                                    ],
                                    [
                                        'allow_profile_visits',
                                        'Record visits to my profile',
                                        profile.allowProfileVisits,
                                    ],
                                    [
                                        'show_profile_visits',
                                        'Show my recent visitors',
                                        profile.showProfileVisits,
                                    ],
                                ].map(([key, label, checked]) => (
                                    <label
                                        key={String(key)}
                                        className="flex gap-2"
                                    >
                                        <input
                                            type="hidden"
                                            name={String(key)}
                                            value="0"
                                        />
                                        <input
                                            type="checkbox"
                                            name={String(key)}
                                            value="1"
                                            defaultChecked={Boolean(checked)}
                                        />
                                        {String(label)}
                                    </label>
                                ))}
                            </div>
                            <div>
                                <Submit>Save profile</Submit>
                            </div>
                        </>
                    )}
                </Form>
            </Card>
        </SocialPage>
    );
}
