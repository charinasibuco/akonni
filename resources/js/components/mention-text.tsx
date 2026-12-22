import { Link } from '@inertiajs/react';
import { show } from '@/routes/profiles';

export default function MentionText({ text }: { text: string }) {
    const parts = text.split(
        /((?<![\p{L}\p{N}_.@-])@[a-z\d_]+(?:[.-]+[a-z\d_]+)*)/giu,
    );

    return parts.map((part, index) =>
        index % 2 === 1 ? (
            <Link
                key={index}
                href={show(part.slice(1).toLowerCase())}
                className="font-semibold text-current underline underline-offset-2 hover:opacity-80"
            >
                {part}
            </Link>
        ) : (
            part
        ),
    );
}
