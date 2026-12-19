import { Form, Head, Link } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TeamInvitationAlert from '@/components/team-invitation-alert';
import TextLink from '@/components/text-link';
import TurnstileWidget from '@/components/turnstile-widget';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import type { TeamInvitationContext } from '@/types';

type Props = {
    status?: string;
    canResetPassword: boolean;
    canRegister: boolean;
    teamInvitation?: TeamInvitationContext | null;
    turnstileSiteKey: string | null;
};

export default function Login({
    status,
    canResetPassword,
    canRegister,
    teamInvitation,
    turnstileSiteKey,
}: Props) {
    return (
        <>
            <Head title="Log in" />

            {teamInvitation && (
                <TeamInvitationAlert
                    invitation={teamInvitation}
                    action="Log in"
                />
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-6">
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="email@example.com"
                                    className="h-11 rounded-xl border-[#dedbef] bg-white focus-visible:border-[#7462c5] focus-visible:ring-[#7462c5]/20"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center">
                                    <Label htmlFor="password">Password</Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="ml-auto text-sm"
                                            tabIndex={5}
                                        >
                                            Forgot password?
                                        </TextLink>
                                    )}
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="Password"
                                    className="h-11 rounded-xl border-[#dedbef] bg-white focus-visible:border-[#7462c5] focus-visible:ring-[#7462c5]/20"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center space-x-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label htmlFor="remember">Remember me</Label>
                            </div>

                            <TurnstileWidget
                                key={turnstileSiteKey ?? 'turnstile-disabled'}
                                action="login"
                                error={errors.captcha}
                                siteKey={turnstileSiteKey}
                            />

                            <Button
                                type="submit"
                                className="mt-2 h-11 w-full rounded-xl bg-gradient-to-r from-[#286ce0] to-[#704dc5] font-bold text-white shadow-md shadow-indigo-900/15 hover:brightness-110"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner />}
                                Log in
                            </Button>
                        </div>
                    </>
                )}
            </Form>

            {status && (
                <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-700">
                    {status}
                </div>
            )}

            {canRegister && (
                <p className="mt-6 text-center text-sm text-[#797690]">
                    New around here?{' '}
                    <Link
                        href={
                            teamInvitation
                                ? register.url({
                                      query: {
                                          invitation: teamInvitation.code,
                                      },
                                  })
                                : register()
                        }
                        className="font-bold text-[#5b4ca5] underline decoration-[#c6b8ee] underline-offset-4 hover:text-[#35296f]"
                    >
                        Create your account
                    </Link>
                </p>
            )}
        </>
    );
}

Login.layout = {
    title: 'Log in to your account',
    description: 'Enter your email and password below to log in',
};
