export type DailyDose = {
    category: 'joke' | 'motivation' | 'quote';
    author: string | null;
    attribution: string;
    sourceUrl: string | null;
};

export function DailyDoseMessage({
    dose,
    body,
}: {
    dose: DailyDose;
    body: string;
}) {
    return (
        <div className="daily-dose-message relative isolate mt-2 grid gap-2 overflow-hidden p-3 wrap-anywhere sm:p-4">
            <img
                src="/images/themes/dreamy-cloud.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 -z-20 size-full object-cover"
            />
            <p className="leading-relaxed whitespace-pre-wrap">{body}</p>
            <p className="text-xs">
                {dose.author && <>{dose.author} · </>}
                {dose.sourceUrl ? (
                    <a
                        className="underline underline-offset-2"
                        href={dose.sourceUrl}
                    >
                        {dose.attribution}
                    </a>
                ) : (
                    dose.attribution
                )}
            </p>
        </div>
    );
}
