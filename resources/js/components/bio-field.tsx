import { useId, useRef, useState, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { isDesktopSubmitKey } from '@/lib/text-input';

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export const bioLimit = 120;

export function bioLength(text: string) {
    return Array.from(segmenter.segment(text)).length;
}

export default function BioField({
    initial,
    error,
    optional = false,
    submitOnEnter = false,
}: {
    initial: string | null;
    error?: string;
    optional?: boolean;
    submitOnEnter?: boolean;
}) {
    const isMobile = useIsMobile();
    const [value, setValue] = useState(initial ?? '');
    const field = useRef<HTMLTextAreaElement>(null);
    const id = useId();
    const count = bioLength(value);
    const over = count > bioLimit;
    // Leave an unchanged legacy bio out of unrelated settings updates.
    const unchanged = optional && value === initial;
    const message =
        over && !unchanged
            ? 'Shorten your bio to 120 characters before saving.'
            : '';
    useEffect(() => {
        field.current?.setCustomValidity(message);
    }, [message]);

    return (
        <div className="grid min-w-0 grid-cols-1 gap-1 text-start text-sm">
            <label htmlFor={id} className="font-semibold">
                Bio
            </label>
            <textarea
                id={id}
                ref={field}
                name={unchanged ? undefined : 'bio'}
                rows={4}
                className="w-full min-w-0 resize-none border p-2 wrap-anywhere"
                aria-describedby={id + '-count'}
                aria-invalid={!!message || !!error}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={(event) => {
                    if (!submitOnEnter || !isDesktopSubmitKey(event, isMobile)) {
                        return;
                    }
                    event.preventDefault();
                    if (!event.repeat) {
                        event.currentTarget.form?.requestSubmit();
                    }
                }}
            />
            <div
                id={id + '-count'}
                className="myvibe-muted text-end text-xs tabular-nums"
                aria-live="polite"
            >
                {count} / {bioLimit}
            </div>
            {over && (
                <p className="text-xs font-semibold">
                    {message ||
                        'Your existing bio is preserved. Shorten it to 120 characters when editing.'}
                </p>
            )}
            {error && <p role="alert">{error}</p>}
        </div>
    );
}
