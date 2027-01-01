import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TeamInvitationAlert from '@/components/team-invitation-alert';
import TextLink from '@/components/text-link';
import TurnstileWidget from '@/components/turnstile-widget';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { login } from '@/routes';
import { store } from '@/routes/register';
import type { TeamInvitationContext } from '@/types';

type Props = {
    ageGateCountries: Record<
        string,
        { name: string; minimum_age: number; latest_birth_date: string }
    >;
    passwordRules: string;
    invitationOnly?: boolean;
    teamInvitation?: TeamInvitationContext | null;
    turnstileSiteKey: string | null;
};

export default function Register({
    ageGateCountries,
    passwordRules,
    invitationOnly,
    teamInvitation,
    turnstileSiteKey,
}: Props) {
    const [countryCode, setCountryCode] = useState('');
    const [birthDate, setBirthDate] = useState('');
    const { latest_birth_date: latestBirthDate, minimum_age: minimumAge } =
        ageGateCountries[countryCode] ?? {};
    const ageWarning =
        latestBirthDate &&
        /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
        birthDate > latestBirthDate
            ? `You must be at least ${minimumAge} years old to create an AkonNi account for the selected country.`
            : undefined;

    return (
        <>
            <Head title="Register" />
            <Form
                {...store.form()}
                resetOnSuccess={[
                    'password',
                    'password_confirmation',
                    'invitation_code',
                ]}
                disableWhileProcessing
                className="flex flex-col gap-6"
            >
                {({ processing, errors, clearErrors }) => (
                    <>
                        {teamInvitation && (
                            <TeamInvitationAlert action="Register" />
                        )}

                        <div className="grid gap-6">
                            {invitationOnly && (
                                <div className="grid gap-2">
                                    <Label htmlFor="invitation_code">
                                        Invitation code
                                    </Label>
                                    <Input
                                        id="invitation_code"
                                        name="invitation_code"
                                        type="password"
                                        autoComplete="off"
                                        required
                                        maxLength={48}
                                        className="h-11 rounded-xl border-[#dedbef] bg-white"
                                    />
                                    <p className="text-sm">
                                        Use the code and email address from your
                                        AkonNi invitation.
                                    </p>
                                    <InputError
                                        message={errors.invitation_code}
                                    />
                                </div>
                            )}
                            <div className="grid gap-2">
                                <Label htmlFor="name">Name</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="name"
                                    name="name"
                                    placeholder="Full name"
                                    className="h-11 rounded-xl border-[#dedbef] bg-white focus-visible:border-[#7462c5] focus-visible:ring-[#7462c5]/20"
                                />
                                <InputError
                                    message={errors.name}
                                    className="mt-2"
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">Email address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    required
                                    tabIndex={2}
                                    autoComplete="email"
                                    name="email"
                                    placeholder="email@example.com"
                                    className="h-11 rounded-xl border-[#dedbef] bg-white focus-visible:border-[#7462c5] focus-visible:ring-[#7462c5]/20"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="country_code">Country</Label>
                                <select
                                    id="country_code"
                                    name="country_code"
                                    required
                                    defaultValue=""
                                    onChange={(event) => {
                                        setCountryCode(
                                            event.currentTarget.value,
                                        );
                                        clearErrors('date_of_birth');
                                    }}
                                    tabIndex={3}
                                    className="h-11 rounded-xl border border-[#dedbef] bg-white px-3 text-sm focus-visible:border-[#7462c5] focus-visible:ring-2 focus-visible:ring-[#7462c5]/20 focus-visible:outline-none"
                                >
                                    <option value="" disabled>
                                        Select your country
                                    </option>
                                    {Object.entries(ageGateCountries).map(
                                        ([code, country]) => (
                                            <option key={code} value={code}>
                                                {country.name}
                                            </option>
                                        ),
                                    )}
                                </select>
                                <InputError message={errors.country_code} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="date_of_birth">
                                    Date of birth
                                </Label>
                                <Input
                                    id="date_of_birth"
                                    type="date"
                                    required
                                    tabIndex={4}
                                    autoComplete="bday"
                                    name="date_of_birth"
                                    onChange={(event) => {
                                        setBirthDate(event.currentTarget.value);
                                        clearErrors('date_of_birth');
                                    }}
                                    aria-invalid={Boolean(
                                        errors.date_of_birth || ageWarning,
                                    )}
                                    aria-describedby="birth-date-note birth-date-warning"
                                    className="h-11 rounded-xl border-[#dedbef] bg-white focus-visible:border-[#7462c5] focus-visible:ring-[#7462c5]/20"
                                />
                                <div id="birth-date-warning" aria-live="polite">
                                    <InputError
                                        message={
                                            errors.date_of_birth ?? ageWarning
                                        }
                                    />
                                </div>
                                <p
                                    id="birth-date-note"
                                    className="text-xs text-muted-foreground"
                                >
                                    Akonni uses your date of birth to check your
                                    age and does not store it. The minimum age
                                    varies by country in the EU. Outside the EU,
                                    Akonni requires you to be at least 16.
                                </p>
                            </div>

                            <div className="flex items-start gap-3">
                                <input
                                    id="age_attestation"
                                    type="checkbox"
                                    name="age_attestation"
                                    value="1"
                                    required
                                    tabIndex={5}
                                    className="mt-1 size-4 rounded border-[#dedbef] accent-[#5b4ca5] focus-visible:ring-2 focus-visible:ring-[#7462c5]/30"
                                />
                                <div className="grid gap-1">
                                    <Label
                                        htmlFor="age_attestation"
                                        className="font-normal"
                                    >
                                        I confirm that my date of birth is
                                        accurate and I meet the minimum age
                                        requirement for my country.
                                    </Label>
                                    <InputError
                                        message={errors.age_attestation}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password">Password</Label>
                                <PasswordInput
                                    id="password"
                                    required
                                    tabIndex={6}
                                    autoComplete="new-password"
                                    name="password"
                                    placeholder="Password"
                                    passwordrules={passwordRules}
                                    className="h-11 rounded-xl border-[#dedbef] bg-white focus-visible:border-[#7462c5] focus-visible:ring-[#7462c5]/20"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">
                                    Confirm password
                                </Label>
                                <PasswordInput
                                    id="password_confirmation"
                                    required
                                    tabIndex={7}
                                    autoComplete="new-password"
                                    name="password_confirmation"
                                    placeholder="Confirm password"
                                    passwordrules={passwordRules}
                                    className="h-11 rounded-xl border-[#dedbef] bg-white focus-visible:border-[#7462c5] focus-visible:ring-[#7462c5]/20"
                                />
                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>

                            <TurnstileWidget
                                key={turnstileSiteKey ?? 'turnstile-disabled'}
                                action="register"
                                error={errors.captcha}
                                siteKey={turnstileSiteKey}
                            />

                            <Button
                                type="submit"
                                className="mt-2 h-11 w-full rounded-xl bg-gradient-to-r from-[#286ce0] to-[#704dc5] font-bold text-white shadow-md shadow-indigo-900/15 hover:brightness-110"
                                tabIndex={8}
                                data-test="register-user-button"
                            >
                                {processing && <Spinner />}
                                Create account
                            </Button>
                        </div>

                        <div className="text-center text-sm text-muted-foreground">
                            Already have an account?{' '}
                            <TextLink
                                href={
                                    teamInvitation
                                        ? login.url({
                                              query: {
                                                  invitation:
                                                      teamInvitation.code,
                                              },
                                          })
                                        : login()
                                }
                                data-test="team-invitation-login-link"
                                tabIndex={9}
                            >
                                Log in
                            </TextLink>
                        </div>
                    </>
                )}
            </Form>
        </>
    );
}

Register.layout = {
    registration: true,
    title: 'Create an account',
    description: 'Enter your details below to create your account',
};
