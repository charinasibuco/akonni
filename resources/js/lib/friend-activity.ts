export function lastOnline(lastActiveAt: number, now: number) {
    const minutes = Math.max(0, Math.floor((now - lastActiveAt) / 60));
    if (minutes < 60) return 'Last online ' + minutes + ' min ago';
    const hours = Math.floor(minutes / 60);
    if (hours < 24)
        return (
            'Last online ' + hours + (hours === 1 ? ' hour' : ' hours') + ' ago'
        );
    const days = Math.floor(hours / 24);
    return 'Last online ' + days + (days === 1 ? ' day' : ' days') + ' ago';
}
