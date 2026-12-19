import { Form } from '@inertiajs/react';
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
