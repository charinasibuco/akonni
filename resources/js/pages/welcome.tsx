import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowRight, Music2 } from 'lucide-react';
import AkonNiLogo from '@/components/myvibe-logo';
import { Button } from '@/components/ui/button';
import { getProfileThemeStyle } from '@/lib/profile-theme';
import { dashboard, home, login, register } from '@/routes';

const highlights = [
    {
        image: '/images/feature-profile.webp',
        imageAlt: 'A personalized profile on a phone beside colour swatches',
        eyebrow: 'MAKE IT YOURS',
        title: 'A page with your personality',
        description:
            'Build a profile that feels like you, from the colours to the little details.',
    },
    {
        image: '/images/feature-music.webp',
        imageAlt: 'Blue headphones resting beside a vinyl record',
        eyebrow: 'SET THE MOOD',
        title: 'Your music, your moment',
        description:
            'Give your space a soundtrack and share the songs you have on repeat.',
    },
    {
        image: '/images/feature-friends.webp',
        imageAlt: 'Three friends laughing together at an outdoor café',
        eyebrow: 'FIND YOUR PEOPLE',
        title: 'Keep your circle close',
        description:
            'Reconnect with friends and catch up on the things they want to share.',
    },
];

export default function Welcome() {
    const { auth, currentTeam, activeTheme, canRegister } = usePage().props;
    const theme = getProfileThemeStyle(activeTheme?.styles);
    const dashboardUrl = currentTeam ? dashboard(currentTeam.slug) : '/';

    return (
        <>
            <Head title="Your space. Your music. Your vibe." />
            <div
                style={theme}
                className={`min-h-screen overflow-hidden bg-[#faf9ff] text-[#242144] lg:overflow-clip${theme ? ' myvibe-site-theme myvibe-welcome-theme' : ''}`}
            >
                <header className="relative z-10 border-b border-indigo-100/80 bg-white/90 backdrop-blur lg:sticky lg:top-0">
                    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
                        <Link
                            href={home()}
                            aria-label="AkonNi home"
                            className="block w-40 shrink-0 rounded-xl bg-[var(--myvibe-panel-color,white)] sm:w-48"
                        >
                            <AkonNiLogo className="h-auto w-full" />
                        </Link>
                        <nav
                            aria-label="Account navigation"
                            className="flex items-center gap-2 sm:gap-3"
                        >
                            <a
                                href="#the-vibe"
                                className="hidden rounded-full px-4 py-2 text-sm font-bold text-[#5b5780] transition hover:bg-indigo-50 sm:inline-flex"
                            >
                                The vibe
                            </a>
                            {auth.user ? (
                                <Button
                                    asChild
                                    className="rounded-full bg-[#302b68] px-5 font-bold text-white hover:bg-[#443c89]"
                                >
                                    <Link href={dashboardUrl}>
                                        Go to AkonNi
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Link
                                        href={login()}
                                        className="rounded-full px-4 py-2 text-sm font-bold text-[#4c4777] transition hover:bg-indigo-50"
                                    >
                                        Log in
                                    </Link>
                                    {canRegister && (
                                        <Button
                                            asChild
                                            className="rounded-full bg-[#302b68] px-5 font-bold text-white shadow-md shadow-indigo-950/15 hover:bg-[#443c89]"
                                        >
                                            <Link href={register()}>
                                                Join AkonNi
                                            </Link>
                                        </Button>
                                    )}
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                <main>
                    <section className="relative isolate">
                        <div className="pointer-events-none absolute top-12 -left-36 -z-10 size-96 rounded-full bg-[#c4b8ff]/30 blur-3xl" />
                        <div className="pointer-events-none absolute top-32 -right-36 -z-10 size-96 rounded-full bg-[#f7c4dd]/35 blur-3xl" />
                        <div className="mx-auto grid min-h-[620px] max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-20">
                            <div className="myvibe-welcome-intro max-w-2xl">
                                <h1 className="text-4xl leading-[1.08] font-black tracking-tight text-[#28244f] sm:text-5xl lg:text-6xl">
                                    A space for{' '}
                                    <span className="bg-gradient-to-r from-[#2675ec] via-[#8b4ed5] to-[#cf42aa] bg-clip-text text-transparent">
                                        being you.
                                    </span>
                                </h1>
                                <p className="mt-6 max-w-xl text-base leading-7 text-[#666482] sm:text-lg sm:leading-8">
                                    AkonNi means “This is mine” in Ilonggo. Make
                                    this corner of the internet your own with
                                    the music, colours, and moments that feel
                                    like you.
                                </p>
                                <div className="mt-8 flex flex-wrap items-center gap-3">
                                    {auth.user ? (
                                        <Button
                                            asChild
                                            size="lg"
                                            className="h-12 rounded-full bg-gradient-to-r from-[#286ce0] to-[#704dc5] px-7 font-bold text-white shadow-lg shadow-indigo-900/20 hover:brightness-110"
                                        >
                                            <Link href={dashboardUrl}>
                                                Head to your space
                                                <ArrowRight aria-hidden="true" />
                                            </Link>
                                        </Button>
                                    ) : canRegister ? (
                                        <>
                                            <Button
                                                asChild
                                                size="lg"
                                                className="h-12 rounded-full bg-gradient-to-r from-[#286ce0] to-[#704dc5] px-7 font-bold text-white shadow-lg shadow-indigo-900/20 hover:brightness-110"
                                            >
                                                <Link href={register()}>
                                                    Find your vibe
                                                    <ArrowRight aria-hidden="true" />
                                                </Link>
                                            </Button>
                                            <Link
                                                href={login()}
                                                className="rounded-full px-5 py-3 text-sm font-bold text-[#554f87] transition hover:bg-white"
                                            >
                                                I already have an account
                                            </Link>
                                        </>
                                    ) : (
                                        <Button
                                            asChild
                                            size="lg"
                                            className="h-12 rounded-full bg-gradient-to-r from-[#286ce0] to-[#704dc5] px-7 font-bold text-white shadow-lg shadow-indigo-900/20 hover:brightness-110"
                                        >
                                            <Link href={login()}>
                                                Log in
                                                <ArrowRight aria-hidden="true" />
                                            </Link>
                                        </Button>
                                    )}
                                </div>
                                <p className="mt-5 text-xs font-medium text-[#84819f]">
                                    Your space. Your music. Your vibe.
                                </p>
                            </div>

                            <div className="relative mx-auto mb-14 w-full max-w-[620px]">
                                <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-[#4c92ff]/20 via-[#b065e1]/20 to-[#e875b1]/20 blur-xl" />
                                <div className="relative rounded-[2rem] border border-white bg-[var(--myvibe-panel-color,white)] p-3 shadow-[0_30px_90px_-35px_rgba(74,58,139,0.42)] sm:p-5">
                                    <AkonNiLogo className="h-auto w-full" />
                                </div>
                                <div className="absolute -bottom-14 left-2 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/95 px-4 py-3 shadow-xl shadow-indigo-950/10 sm:-left-7 sm:px-5">
                                    <span className="flex size-10 items-center justify-center rounded-full bg-[#fff0d4] text-[#aa762b]">
                                        <Music2
                                            className="size-5"
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span>
                                        <span className="block text-xs font-extrabold text-[#373260]">
                                            YOUR SPACE, YOUR RULES
                                        </span>
                                        <span className="mt-0.5 block text-[11px] text-[#85819e]">
                                            Make it unmistakably you
                                        </span>
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section
                        id="the-vibe"
                        className="border-y border-indigo-100/80 bg-white/75 lg:scroll-mt-20"
                    >
                        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
                            <div className="mx-auto max-w-2xl text-center">
                                <p className="text-xs font-extrabold tracking-[0.2em] text-[#796eae]">
                                    MADE FOR YOUR PEOPLE
                                </p>
                                <h2 className="mt-3 text-3xl font-black tracking-tight text-[#28244f] sm:text-4xl">
                                    A social space with a little more soul
                                </h2>
                                <p className="mt-4 text-sm leading-6 text-[#74718e] sm:text-base">
                                    The familiar feeling of making a profile
                                    your own, brought into a safer, more
                                    thoughtful space.
                                </p>
                            </div>

                            <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
                                {highlights.map(
                                    ({
                                        image,
                                        imageAlt,
                                        eyebrow,
                                        title,
                                        description,
                                    }) => (
                                        <article
                                            key={title}
                                            className="overflow-hidden rounded-3xl border border-indigo-100/80 bg-white shadow-sm shadow-indigo-950/[0.03]"
                                        >
                                            <img
                                                src={image}
                                                alt={imageAlt}
                                                width={768}
                                                height={512}
                                                loading="lazy"
                                                decoding="async"
                                                className="aspect-[3/2] w-full border-b border-indigo-100/80 bg-indigo-50 object-cover"
                                            />
                                            <div className="p-5 sm:p-6">
                                                <p className="text-[10px] font-extrabold tracking-[0.16em] text-[#837ca9]">
                                                    {eyebrow}
                                                </p>
                                                <h3 className="mt-2 text-lg font-extrabold text-[#302c59]">
                                                    {title}
                                                </h3>
                                                <p className="mt-2 text-sm leading-6 text-[#77748f]">
                                                    {description}
                                                </p>
                                            </div>
                                        </article>
                                    ),
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="mx-auto flex max-w-7xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-20">
                        <div className="flex size-12 items-center justify-center rounded-2xl bg-[#eeeaff] text-[#7568ba]">
                            <ArrowDown className="size-5" aria-hidden="true" />
                        </div>
                        <h2 className="mt-5 max-w-2xl text-3xl font-black tracking-tight text-[#28244f] sm:text-4xl">
                            Your next favourite place is yours to make.
                        </h2>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-[#74718e] sm:text-base">
                            {canRegister || auth.user
                                ? 'Create your profile and make yourself at home.'
                                : 'Registration is temporarily closed. Please check back later.'}
                        </p>
                        {!auth.user && canRegister && (
                            <Button
                                asChild
                                size="lg"
                                className="mt-7 h-12 rounded-full bg-[#302b68] px-8 font-bold text-white shadow-lg shadow-indigo-950/15 hover:bg-[#443c89]"
                            >
                                <Link href={register()}>
                                    Create your account
                                    <ArrowRight aria-hidden="true" />
                                </Link>
                            </Button>
                        )}
                    </section>
                </main>

                <footer className="border-t border-indigo-100 bg-white/70">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs font-medium text-[#85819e] sm:flex-row sm:px-6 lg:px-8">
                        <p>© {new Date().getFullYear()} AkonNi</p>
                        <p>Your space. Your music. Your vibe.</p>
                    </div>
                </footer>
            </div>
        </>
    );
}
