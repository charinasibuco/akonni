import { createContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { createActivity, type Activity } from '@/lib/polling';
import { counts } from '@/routes/notifications';

export const PollingContext = createContext<{
    activity: Activity | null;
    sessionIssue?: ReturnType<Activity['getSessionIssue']>;
    inbox?: { messages: number };
}>({ activity: null });

const noSessionIssue = () => undefined;
const noSubscription = () => () => {};

export function usePollingActivity(userId: number | undefined) {
    const activity = useMemo(
        () => (userId ? createActivity(userId) : null),
        [userId],
    );
    useEffect(() => activity?.start(counts.url()), [activity]);
    const sessionIssue = useSyncExternalStore(
        activity?.subscribeSession ?? noSubscription,
        activity?.getSessionIssue ?? noSessionIssue,
        noSessionIssue,
    );
    return { activity, sessionIssue };
}
