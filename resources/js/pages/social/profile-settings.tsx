import ProfileVisitSharingSwitch from '@/components/profile-visit-sharing-switch';
import BioField from '@/components/bio-field';
import AvatarEditor, { type AvatarCrop } from '@/components/avatar-editor';
import { Form, Head, Link } from '@inertiajs/react';
import Heading from '@/components/heading';
import { update } from '@/routes/profile-settings';
import { edit as customize } from '@/routes/profile-themes';
import { show } from '@/routes/profiles';
import { Field, Submit } from './ui';
type Profile = {
    username: string;
    avatarUrl: string | null;
    avatarCrop?: AvatarCrop | null;
    bio: string | null;
    location: string | null;
    isPrivate: boolean;
    showOnlineStatus: boolean;
    allowProfileVisits: boolean;
    showProfileVisits: boolean;
};
export default function ProfileSettings({ profile }: { profile: Profile }) {
    return (
        <>
            <Head title="Edit profile" />
            <section className="space-y-4">
                <Heading
                    variant="small"
                    title="Public profile"
                    description="Manage the profile information other members can see."
                />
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
                        <p className="font-bold">
                            {profile.avatarUrl
                                ? 'Your current profile picture'
                                : 'No profile picture saved yet'}
                        </p>
                        <p className="myvibe-muted mt-1 text-sm">
                            It appears at the top of your public profile.
                        </p>
                        <Link
                            href={show(profile.username)}
                            className="myvibe-link mt-2 inline-block text-sm font-bold underline"
                        >
                            View your profile
                        </Link>
                        <div>
                            <AvatarEditor
                                inline
                                savedUrl={profile.avatarUrl}
                                savedCrop={profile.avatarCrop}
                            />
                        </div>
                    </div>
                </div>
                <Form
                    action={update()}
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
                            <fieldset className="grid gap-2 border-t border-current/15 pt-3 text-sm sm:col-span-2">
                                <legend className="pr-2 text-sm font-bold">
                                    Privacy and visibility
                                </legend>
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
                            </fieldset>
                            {Object.entries(errors)
                                .filter(([field]) => field !== 'bio')
                                .map(([field, error]) => (
                                    <p
                                        key={field}
                                        role="alert"
                                        className="text-sm sm:col-span-2"
                                    >
                                        {error}
                                    </p>
                                ))}
                            <div>
                                <Submit>Save profile</Submit>
                            </div>
                        </>
                    )}
                </Form>
            </section>
            <section className="space-y-3 border-t border-current/15 pt-5">
                <Heading variant="small" title="Profile visits" />
                <ProfileVisitSharingSwitch />
            </section>
            <section className="space-y-3 border-t border-current/15 pt-5">
                <Heading
                    variant="small"
                    title="Profile theme"
                    description="Your theme follows you across AkonNi. Visitors see it on your profile."
                />
                <Link
                    href={customize()}
                    className="myvibe-primary inline-block rounded-full px-5 py-2.5 text-sm font-bold"
                >
                    Customize profile theme
                </Link>
            </section>
        </>
    );
}
