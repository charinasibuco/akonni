import {
    createContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useSyncExternalStore,
} from 'react';
import { lockPrivateHistory } from '@/lib/history-privacy';
import { createActivity, type Activity } from '@/lib/polling';
import { counts } from '@/routes/notifications';

export const PollingContext = createContext<{
    activity: Activity | null;
    sessionIssue?: ReturnType<Activity['getSessionIssue']>;
    inbox?: { messages: number };
    unreadNotifications?: number;
    syncUnreadNotifications?: (count: number) => void;
}>({ activity: null });

const noSessionIssue = () => undefined;
const noSubscription = () => () => {};

export function usePollingActivity(userId: number | undefined) {
    const activity = useMemo(
        () => (userId ? createActivity(userId) : null),
        [userId],
    );
    useEffect(() => {
        if (!activity) return;
        const stop = activity.start(counts.url());
        const unsubscribe = activity.subscribeSignOut(() => {
            activity.endSession('changed');
        });
        return () => {
            unsubscribe();
            stop();
        };
    }, [activity]);
    const sessionIssue = useSyncExternalStore(
        activity?.subscribeSession ?? noSubscription,
        activity?.getSessionIssue ?? noSessionIssue,
        noSessionIssue,
    );
    useLayoutEffect(() => {
        if (sessionIssue === 'expired' || sessionIssue === 'changed') {
            lockPrivateHistory();
        }
    }, [sessionIssue]);
    return { activity, sessionIssue };
}
