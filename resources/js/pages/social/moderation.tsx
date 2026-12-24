import { Form, useHttp } from '@inertiajs/react';
import { useState } from 'react';
import { sender as slamBookSender } from '@/routes/moderation/slam-book';
import { Card, SocialPage, Submit } from './ui';
type Report = {
    id: number;
    targetType: string;
    targetId: number;
    reason: string;
    details: string | null;
    summary: string;
    reporter: { name: string; username: string };
    createdAt: string | null;
};

function SlamBookSender({ entryId }: { entryId: number }) {
    const { submit, processing } = useHttp();
    const [identity, setIdentity] = useState<{
        name: string;
        username: string;
    } | null>(null);
    const [error, setError] = useState(false);

    return (
        <div className="mt-2 text-sm">
            {identity ? (
                <p>
                    Sender: {identity.name} (@{identity.username})
                </p>
            ) : (
                <button
                    type="button"
                    disabled={processing}
                    className="font-bold underline"
                    onClick={async () => {
                        try {
                            setIdentity(
                                (await submit(slamBookSender(entryId))) as {
                                    name: string;
                                    username: string;
                                },
                            );
                            setError(false);
                        } catch {
                            setError(true);
                        }
                    }}
                >
                    Reveal sender for investigation
                </button>
            )}
            {error && (
                <p role="alert" className="text-red-600">
                    Could not load sender identity.
                </p>
            )}
        </div>
    );
}
export default function Moderation({ reports }: { reports: Report[] }) {
    return (
        <SocialPage title="Moderation queue">
            <Card title={`${reports.length} reports to review`}>
                {reports.length ? (
                    <ul className="space-y-4">
                        {reports.map((r) => (
                            <li key={r.id} className="rounded-2xl border p-4">
                                <p className="text-xs font-bold text-rose-700 uppercase">
                                    {r.targetType} · {r.reason} · {r.createdAt}
                                </p>
                                <p className="mt-2 whitespace-pre-wrap">
                                    {r.summary}
                                </p>
                                <p className="mt-2 text-sm text-slate-500">
                                    Reported by {r.reporter.name}: {r.details}
                                </p>
                                {r.targetType === 'slam_book_entry' && (
                                    <SlamBookSender entryId={r.targetId} />
                                )}
                                <div className="mt-3 flex gap-2">
                                    {['resolved', 'dismissed'].map((status) => (
                                        <Form
                                            key={status}
                                            action={`/moderation/reports/${r.id}`}
                                            method="patch"
                                        >
                                            <input
                                                type="hidden"
                                                name="status"
                                                value={status}
                                            />
                                            <Submit>
                                                {status === 'resolved'
                                                    ? 'Resolve and remove'
                                                    : 'Dismiss'}
                                            </Submit>
                                        </Form>
                                    ))}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-slate-500">The queue is clear.</p>
                )}
            </Card>
        </SocialPage>
    );
}
