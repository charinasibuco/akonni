import { Link } from '@inertiajs/react';
import {
    Palette,
    Shield,
    UserRound,
    Settings,
    SunMoon,
    Users,
} from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { TeamSwitcher } from '@/components/team-switcher';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editPublicProfile } from '@/routes/profile-settings';
import { edit as editProfileTheme } from '@/routes/profile-themes';
import { edit as editSecurity } from '@/routes/security';
import { index as teams } from '@/routes/teams';
import type { NavItem } from '@/types';

const settingsGroups: { title: string; items: NavItem[] }[] = [
    {
        title: 'Profile',
        items: [
            {
                title: 'Edit profile',
                href: editPublicProfile(),
                icon: UserRound,
            },
            { title: 'Profile theme', href: editProfileTheme(), icon: Palette },
        ],
    },
    {
        title: 'Account',
        items: [
            { title: 'Account details', href: edit(), icon: Settings },
            { title: 'Security', href: editSecurity(), icon: Shield },
            { title: 'App appearance', href: editAppearance(), icon: SunMoon },
            { title: 'Teams', href: teams(), icon: Users },
        ],
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="myvibe-panel myvibe-settings-panel mx-auto w-full max-w-5xl min-w-0 rounded-2xl p-4 sm:p-6">
            <h2 className="mb-4 text-xl font-bold">Account settings</h2>

            <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
                <aside className="w-full min-w-0 lg:w-52 lg:shrink-0">
                    <nav className="grid gap-3" aria-label="Settings">
                        {settingsGroups.map((group) => (
                            <div key={group.title} className="grid gap-1">
                                <h3 className="myvibe-muted px-2 text-xs font-bold tracking-wide uppercase">
                                    {group.title}
                                </h3>
                                <div className="grid grid-cols-2 gap-1 lg:grid-cols-1">
                                    {group.items.map((item) => (
                                        <Button
                                            key={toUrl(item.href)}
                                            size="sm"
                                            variant="ghost"
                                            asChild
                                            className={cn(
                                                'min-h-11 w-full justify-start px-2 text-left whitespace-normal',
                                                {
                                                    'myvibe-secondary':
                                                        isCurrentOrParentUrl(
                                                            item.href,
                                                        ),
                                                },
                                            )}
                                        >
                                            <Link
                                                href={item.href}
                                                aria-current={
                                                    isCurrentOrParentUrl(
                                                        item.href,
                                                    )
                                                        ? 'page'
                                                        : undefined
                                                }
                                            >
                                                {item.icon && (
                                                    <item.icon className="h-4 w-4" />
                                                )}
                                                {item.title}
                                            </Link>
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </nav>
                    {isCurrentOrParentUrl(teams()) && (
                        <div className="mt-3">
                            <TeamSwitcher inHeader />
                        </div>
                    )}
                </aside>

                <Separator className="lg:hidden" />

                <div className="min-w-0 flex-1">
                    <section className="max-w-2xl space-y-6">
                        {children}
                    </section>
                </div>
            </div>
        </div>
    );
}
