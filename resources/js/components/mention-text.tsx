import { Link } from '@inertiajs/react';
import { show } from '@/routes/profiles';
import { mentionTextParts } from '@/lib/mentions';

export default function MentionText({ text }: { text: string }) {
    const parts = mentionTextParts(text);

    return parts.map((part, index) =>
        part.username ? (
            <Link
                key={index}
                href={show(part.username)}
                className="font-semibold text-current underline underline-offset-2 hover:opacity-80"
            >
                {part.text}
            </Link>
        ) : (
            part.text
        ),
    );
}
