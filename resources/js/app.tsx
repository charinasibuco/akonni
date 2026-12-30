import { createInertiaApp, router } from '@inertiajs/react';
import LoadingIndicator from '@/components/loading-indicator';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import MyVibeLayout from '@/layouts/myvibe-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { watchHistoryPrivacy } from '@/lib/history-privacy';
import { watchAccountChanges } from '@/lib/polling';
import { dashboard, login } from '@/routes';

const appName = 'AkonNi';

const stopWatchingHistory = watchHistoryPrivacy(router, {
    dashboard: (slug) => dashboard.url(slug),
    login: login.url(),
});
const stopWatchingAccounts = watchAccountChanges(router);
import.meta.hot?.dispose(stopWatchingAccounts);
import.meta.hot?.dispose(stopWatchingHistory);

void createInertiaApp({
    title: (title) =>
        title && !document.querySelector('.recovery-screen')
            ? `${title} - ${appName}`
            : appName,
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
                return null;
            case name === 'social/profile-settings':
                return [MyVibeLayout, SettingsLayout];
            case name === 'dashboard':
            case name.startsWith('social/'):
            case name.startsWith('profiles/'):
                return MyVibeLayout;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
            case name.startsWith('teams/'):
                return [MyVibeLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <LoadingIndicator />
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#6954af',
        delay: 100,
    },
});

// This will set light / dark mode on load...
initializeTheme();
