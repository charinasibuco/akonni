import { reactionInfo, type Reaction } from '@/lib/reactions';

export default function ReactionIcon({
    type,
    size = 18,
}: {
    type: Reaction;
    size?: number;
}) {
    return (
        <span
            aria-hidden="true"
            className="reaction-symbol"
            data-reaction={type}
            style={{ fontSize: size }}
        >
            {reactionInfo(type).emoji}
        </span>
    );
}
