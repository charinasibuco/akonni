import { Form } from '@inertiajs/react';
import MemberAvatar from '@/components/member-avatar';
import { Card, SocialPage, Submit } from './ui';
export default function SharedTheme({
    theme,
}: {
    theme: {
        name: string;
        styles: Record<string, string | number>;
        author: { name: string; username: string; avatarUrl: string | null };
    };
}) {
    return (
        <SocialPage title={`Shared theme: ${theme.name}`}>
            <Card
                title={`Made by ${theme.author.name}`}
                action={<MemberAvatar {...theme.author} />}
            >
                <div
                    className="rounded-2xl p-8 text-center"
                    style={{
                        backgroundColor: String(theme.styles.background),
                        color: String(theme.styles.text),
                        border: `3px ${theme.styles.border === 'dashed' ? 'dashed' : 'solid'} ${theme.styles.accent}`,
                        fontFamily:
                            theme.styles.font === 'serif'
                                ? 'serif'
                                : theme.styles.font === 'mono'
                                  ? 'monospace'
                                  : 'sans-serif',
                    }}
                >
                    <h2 className="text-3xl font-black">
                        Your space, your way
                    </h2>
                    <p className="mt-3">
                        Theme preview · {theme.styles.pattern} pattern
                    </p>
                </div>
                <Form
                    action={window.location.pathname + '/apply'}
                    method="post"
                    className="mt-4"
                >
                    <Submit>Use this theme</Submit>
                </Form>
            </Card>
        </SocialPage>
    );
}
