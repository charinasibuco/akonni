import { useState } from 'react';
import { useInitials } from '@/hooks/use-initials';

export default function MemberAvatar({
    name,
    avatarUrl,
}: {
    name: string;
    avatarUrl?: string | null;
}) {
    const initials = useInitials();
    const [failed, setFailed] = useState<string>();
    return (
        <span
            aria-hidden
            className="myvibe-avatar-shape myvibe-badge inline-grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-muted align-middle text-xs font-bold"
        >
            {avatarUrl && failed !== avatarUrl ? (
                <img
                    src={avatarUrl}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                    onError={() => setFailed(avatarUrl)}
                />
            ) : (
                initials(name)
            )}
        </span>
    );
}
