import type { Auth } from '@/types/auth';
import type { Team } from '@/types/teams';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            canRegister: boolean;
            expandedReactionsEnabled: boolean;
            photoLimits: {
                profile: number;
                attachment: number;
                postTotal: number;
            };
            auth: Auth;
            slamBookEnabled: boolean;
            activeTheme: {
                id: number;
                name: string;
                lovers_count?: number;
                styles: Record<string, string | number | null>;
            } | null;
            sidebarOpen: boolean;
            currentTeam: Team | null;
            teams: Team[];
            [key: string]: unknown;
        };
    }
}
