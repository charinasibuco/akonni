import { Link } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronRight,
    LayoutGrid,
    X,
    type LucideIcon,
} from 'lucide-react';
import { useId, useRef } from 'react';

type Shortcut = {
    label: string;
    detail?: string;
    href: string;
    icon: LucideIcon;
};

export default function MobileShortcutsSheet({
    title,
    items,
    variant = 'bar',
    triggerLabel,
    active = false,
}: {
    title: string;
    items: Shortcut[];
    variant?: 'bar' | 'tab';
    triggerLabel?: string;
    active?: boolean;
}) {
    const sheet = useRef<HTMLDialogElement>(null);
    const heading = useId();
    function close() {
        sheet.current?.close();
    }

    return (
        <div className={variant === 'tab' ? 'contents' : 'mobile-shortcuts'}>
            {variant === 'tab' ? (
                <button
                    type="button"
                    className="akonni-profile-more"
                    aria-haspopup="dialog"
                    aria-current={active ? 'location' : undefined}
                    onClick={() => sheet.current?.showModal()}
                >
                    {triggerLabel ?? 'More'}
                    <ChevronDown
                        size={14}
                        className="shrink-0"
                        aria-hidden="true"
                    />
                </button>
            ) : (
                <button
                    type="button"
                    className="mobile-shortcuts-trigger"
                    aria-haspopup="dialog"
                    onClick={() => sheet.current?.showModal()}
                >
                    <LayoutGrid size={18} aria-hidden="true" />
                    <span>{title}</span>
                    <ChevronRight size={17} aria-hidden="true" />
                </button>
            )}
            <dialog
                ref={sheet}
                className="myvibe-panel mobile-shortcuts-sheet"
                aria-labelledby={heading}
                onClick={(event) => {
                    if (event.target === event.currentTarget) close();
                }}
            >
                <div className="min-w-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-start whitespace-normal">
                    <div className="mb-2 flex items-center justify-between gap-2">
                        <h2 id={heading} className="text-lg font-bold">
                            {title}
                        </h2>
                        <button
                            type="button"
                            className="myvibe-secondary grid size-11 shrink-0 place-items-center rounded-full"
                            aria-label="Close shortcuts"
                            autoFocus
                            onClick={close}
                        >
                            <X size={20} aria-hidden="true" />
                        </button>
                    </div>
                    <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
                        {items.map(({ label, detail, href, icon: Icon }) => {
                            const content = (
                                <>
                                    <Icon
                                        size={20}
                                        className="shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-bold">
                                            {label}
                                        </span>
                                        {detail && (
                                            <span className="myvibe-muted line-clamp-2 text-xs leading-snug wrap-anywhere">
                                                {detail}
                                            </span>
                                        )}
                                    </span>
                                    <ChevronRight
                                        size={16}
                                        className="shrink-0"
                                        aria-hidden="true"
                                    />
                                </>
                            );
                            const className =
                                'mobile-shortcut-link flex min-h-12 min-w-0 items-center gap-3 rounded-xl px-2 py-2 text-start text-sm';
                            return (
                                <li key={label}>
                                    {href.startsWith('#') ? (
                                        <a
                                            href={href}
                                            className={className}
                                            onClick={close}
                                        >
                                            {content}
                                        </a>
                                    ) : (
                                        <Link
                                            href={href}
                                            className={className}
                                            onClick={close}
                                        >
                                            {content}
                                        </Link>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </dialog>
        </div>
    );
}
