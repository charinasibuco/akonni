import AuthLayoutTemplate from '@/layouts/auth/auth-simple-layout';

export default function AuthLayout({
    title = '',
    description = '',
    children,
    registration,
}: {
    title?: string;
    description?: string;
    registration?: boolean;
    children: React.ReactNode;
}) {
    return (
        <AuthLayoutTemplate
            title={title}
            description={description}
            registration={registration}
        >
            {children}
        </AuthLayoutTemplate>
    );
}
