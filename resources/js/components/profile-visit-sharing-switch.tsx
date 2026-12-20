import { router, usePage } from '@inertiajs/react';
import { useId, useState } from 'react';
import { visitSharing } from '@/routes/profile-settings';

export default function ProfileVisitSharingSwitch() {
    const { auth } = usePage().props;
    const enabled = auth.sharesProfileVisits === true;
    const hint = useId();
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState('');

    function toggle() {
        router.visit(visitSharing(), {
            data: { share_profile_visits: !enabled },
            preserveScroll: true,
            preserveState: true,
            onStart: () => {
                setSaving(true);
                setStatus('');
            },
            onSuccess: () =>
                setStatus(
                    enabled
                        ? 'Profile visits are private.'
                        : 'Profile visit sharing is on.',
                ),
            onError: () =>
                setStatus('Could not save your preference. Please try again.'),
            onFinish: () => setSaving(false),
        });
    }

    return (
        <div>
            <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-describedby={hint}
                disabled={saving}
                onClick={toggle}
                className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
            >
                Share my profile visits
                <span
                    aria-hidden="true"
                    className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full border ${
                        enabled
                            ? 'border-transparent bg-(--myvibe-button-background,#514a88) text-(--myvibe-button-text,white)'
                            : 'border-current text-(--myvibe-muted-color,#625d7c)'
                    }`}
                >
                    <span
                        className={`size-4 rounded-full bg-current motion-safe:transition-transform ${enabled ? 'translate-x-5.5' : 'translate-x-0.5'}`}
                    />
                </span>
            </button>
            <p id={hint} className="myvibe-muted text-sm">
                When on, your name can appear in Recent visitors on profiles you
                visit. This only applies to new visits and respects the other
                person’s privacy settings.
            </p>
            <p role="status" className="myvibe-muted text-sm">
                {status}
            </p>
        </div>
    );
}
