import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { login } from '@/routes';
import type { TeamInvitationContext } from '@/types';

export default function RegistrationClosed({
    teamInvitation,
}: {
    teamInvitation?: TeamInvitationContext | null;
}) {
    return (
        <>
            <Head title="Registration temporarily closed" />
            <Button
                asChild
                className="h-11 w-full rounded-xl bg-gradient-to-r from-[#286ce0] to-[#704dc5] font-bold text-white shadow-md shadow-indigo-900/15 hover:brightness-110"
            >
                <Link
                    href={
                        teamInvitation
                            ? login.url({
                                  query: { invitation: teamInvitation.code },
                              })
                            : login()
                    }
                >
                    Log in to AkonNi
                </Link>
            </Button>
        </>
    );
}

RegistrationClosed.layout = {
    title: 'Registration is temporarily closed',
    description:
        'Thanks for your interest in AkonNi! Please check back later. If you already have an account, you can still log in.',
};
