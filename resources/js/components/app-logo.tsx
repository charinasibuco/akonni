import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import AkonNiLogo from '@/components/myvibe-logo';
import { getProfileThemeStyle } from '@/lib/profile-theme';

export default function AppLogo() {
    // The mobile sidebar renders in a portal outside the themed shell.
    const theme = getProfileThemeStyle(usePage().props.activeTheme?.styles);

    return (
        <span
            style={{
                ...theme,
                backgroundColor: 'var(--myvibe-panel-color, white)',
            }}
            className="block rounded-md p-1 group-data-[collapsible=icon]:p-0"
        >
            <AppLogoIcon className="hidden size-6 group-data-[collapsible=icon]:block" />
            <AkonNiLogo className="h-auto w-36 group-data-[collapsible=icon]:hidden" />
        </span>
    );
}
