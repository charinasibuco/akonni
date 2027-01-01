import { Link } from '@inertiajs/react';
import { Heart, Sparkles, UserRound, UserRoundPlus } from 'lucide-react';
import AkonNiLogo from '@/components/myvibe-logo';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const reasonsToJoin = [
    'Make a page that feels like you',
    'Share the music you love',
    'Keep your people close',
];

export default function AuthSimpleLayout({
    children,
    title,
    description,
    registration,
}: AuthLayoutProps) {
    const Icon = registration ? UserRoundPlus : UserRound;
    return (
        <div className="relative min-h-screen overflow-hidden bg-[#f7f5ff] text-[#292550]">
            <div className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full bg-[#c4b8ff]/35 blur-3xl" />
            <div className="pointer-events-none absolute -right-32 -bottom-40 size-[30rem] rounded-full bg-[#f3c5df]/40 blur-3xl" />

            <div className="relative mx-auto grid min-h-screen max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-12">
                <aside className="hidden lg:block">
                    <Link
                        href={home()}
                        aria-label="Return to AkonNi home"
                        className="block w-full max-w-[560px] rounded-3xl border-4 border-white bg-white p-2 shadow-2xl shadow-indigo-950/15"
                    >
                        <AkonNiLogo className="h-auto w-full" />
                    </Link>
                    <div className="mt-8 max-w-xl">
                        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-xs font-extrabold tracking-[0.12em] text-[#655a9a]">
                            <Sparkles
                                className="size-3.5 text-[#b05ac1]"
                                aria-hidden="true"
                            />
                            YOUR SPACE IS WAITING
                        </p>
                        <h2 className="mt-4 text-4xl leading-tight font-black tracking-tight text-[#292550] xl:text-5xl">
                            Your people.
                            <br />
                            Your playlists.
                            <br />
                            Your kind of place.
                        </h2>
                        <p className="mt-4 max-w-md text-base leading-7 text-[#706c90]">
                            Make yourself at home in a social space built around
                            the things that make you, you.
                        </p>
                        <ul className="mt-6 grid gap-3">
                            {reasonsToJoin.map((reason) => (
                                <li
                                    key={reason}
                                    className="flex items-center gap-3 text-sm font-semibold text-[#514c78]"
                                >
                                    <span className="flex size-7 items-center justify-center rounded-full bg-white text-[#8e58b9] shadow-sm">
                                        <Heart
                                            className="size-3.5 fill-current"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    {reason}
                                </li>
                            ))}
                        </ul>
                    </div>
                </aside>

                <main className="mx-auto w-full max-w-md">
                    <Link
                        href={home()}
                        aria-label="Return to AkonNi home"
                        className="mx-auto mb-6 block w-full max-w-[300px] rounded-2xl border-4 border-white bg-white p-1 shadow-lg shadow-indigo-950/10 lg:hidden"
                    >
                        <AkonNiLogo className="h-auto w-full" />
                    </Link>

                    <div className="auth-card rounded-[2rem] border border-white/90 bg-white/95 p-6 shadow-[0_28px_80px_-34px_rgba(54,44,114,0.35)] backdrop-blur sm:p-9">
                        <div className="mb-7 text-center">
                            <span className="mx-auto flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4d8df0] to-[#9b50c6] text-white shadow-md shadow-indigo-900/15">
                                <Icon className="size-5" aria-hidden="true" />
                            </span>
                            <h1 className="mt-4 text-2xl font-black tracking-tight text-[#292550]">
                                {title}
                            </h1>
                            <p className="mt-2 text-sm leading-6 text-[#797690]">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>

                    <p className="mt-5 text-center text-xs font-medium text-[#817d9c]">
                        Your space. Your music. Your vibe.
                    </p>
                </main>
            </div>
        </div>
    );
}
