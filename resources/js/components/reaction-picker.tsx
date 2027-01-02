import {
    lazy,
    Suspense,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type RefObject,
} from 'react';
import { Plus, X } from 'lucide-react';
import { usePage } from '@inertiajs/react';
import ReactionIcon from '@/components/reaction-icon';
import {
    legacyReactions,
    reactionCaption,
    reactionInfo,
    reactionPickerPosition,
    reactionTypes,
    type Reaction,
} from '@/lib/reactions';

const Catalog = lazy(() => import('@/components/reaction-catalog'));

export function positionReactionPopover(
    panel: HTMLDivElement,
    anchor: HTMLElement,
) {
    const viewport = window.visualViewport;
    if (!panel.matches(':popover-open')) panel.showPopover();

    function position() {
        if (!panel || !anchor) return;
        const width = viewport?.width ?? window.innerWidth;
        const height = viewport?.height ?? window.innerHeight;
        panel.style.maxWidth = `${width - 16}px`;
        panel.style.maxHeight = `${height - 16}px`;
        const { left, top, visible } = reactionPickerPosition(
            anchor.getBoundingClientRect(),
            panel.getBoundingClientRect(),
            {
                left: viewport?.offsetLeft ?? 0,
                top: viewport?.offsetTop ?? 0,
                width,
                height,
            },
        );
        panel.style.left = `${left}px`;
        panel.style.top = `${top}px`;
        panel.style.visibility = visible ? 'visible' : 'hidden';
    }

    position();
    const observer = new ResizeObserver(position);
    observer.observe(panel);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    return () => {
        observer.disconnect();
        window.removeEventListener('resize', position);
        window.removeEventListener('scroll', position, true);
        viewport?.removeEventListener('resize', position);
        viewport?.removeEventListener('scroll', position);
        if (panel.matches(':popover-open')) panel.hidePopover();
    };
}

type BarProps = {
    reaction: Reaction | null;
    choose: (type: Reaction) => void;
    busy?: boolean;
    message?: boolean;
};

export function ReactionBar({ reaction, choose, busy, message }: BarProps) {
    const enabled = usePage().props.expandedReactionsEnabled;
    const [expanded, setExpanded] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const more = useRef<HTMLButtonElement>(null);
    const title = useId();

    useLayoutEffect(() => {
        if (!expanded || !dialog.current) return;
        const panel = dialog.current;
        panel.showModal();
        return () => panel.close();
    }, [expanded]);

    function closeCatalog() {
        dialog.current?.close();
        more.current?.focus({ preventScroll: true });
        setExpanded(false);
    }

    function select(type: Reaction) {
        closeCatalog();
        choose(type);
    }

    return (
        <div
            className="reaction-bar"
            data-expanded-reactions={enabled}
            role="group"
            aria-label={message ? 'React to message' : 'Quick reactions'}
        >
            {(enabled ? reactionTypes : legacyReactions).map((type) => {
                const { label } = reactionInfo(type);
                const active = reaction === type;
                return (
                    <button
                        key={type}
                        type="button"
                        disabled={busy}
                        aria-pressed={active}
                        aria-label={
                            active
                                ? `Remove ${label} reaction`
                                : message
                                  ? `React with ${label}`
                                  : label
                        }
                        title={active ? `Remove ${label} reaction` : label}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => select(type)}
                    >
                        <ReactionIcon type={type} size={19} />
                    </button>
                );
            })}
            {enabled ? (
                <button
                    type="button"
                    ref={more}
                    className="reaction-more"
                    aria-label="More emoji"
                    title="More emoji"
                    aria-haspopup="dialog"
                    aria-expanded={expanded}
                    disabled={busy}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => {
                        event.currentTarget.focus({ preventScroll: true });
                        setExpanded(true);
                    }}
                >
                    <Plus size={18} aria-hidden="true" />
                </button>
            ) : (
                reaction &&
                !legacyReactions.includes(reaction) && (
                    <button
                        type="button"
                        disabled={busy}
                        aria-label={`Remove ${reactionInfo(reaction).label} reaction`}
                        title="Remove reaction"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => select(reaction)}
                    >
                        <X size={18} aria-hidden="true" />
                    </button>
                )
            )}
            {enabled && expanded && (
                <dialog
                    ref={dialog}
                    className="reaction-catalog"
                    aria-labelledby={title}
                    onCancel={(event) => {
                        event.preventDefault();
                        closeCatalog();
                    }}
                    onKeyDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                        if (event.target === event.currentTarget)
                            closeCatalog();
                    }}
                >
                    <div className="grid gap-3 p-3">
                        <div className="flex items-center justify-between gap-2">
                            <h2 id={title} className="text-sm font-bold">
                                Choose an emoji
                            </h2>
                            <button
                                type="button"
                                aria-label="Close emoji picker"
                                onClick={closeCatalog}
                            >
                                Close
                            </button>
                        </div>
                        <Suspense
                            fallback={<p role="status">Loading emoji…</p>}
                        >
                            <Catalog reaction={reaction} choose={select} />
                        </Suspense>
                    </div>
                </dialog>
            )}
        </div>
    );
}

export function ReactionPicker({
    trigger,
    pickerId,
    setOpen,
    ...props
}: BarProps & {
    trigger: RefObject<HTMLButtonElement | null>;
    pickerId: string;
    setOpen: (open: boolean) => void;
}) {
    const popup = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        if (!popup.current || !trigger.current) return;
        const stop = positionReactionPopover(popup.current, trigger.current);
        function dismissOutside(event: PointerEvent) {
            if (!(event.target instanceof Node)) return;
            if (
                !popup.current?.contains(event.target) &&
                !trigger.current?.contains(event.target)
            )
                setOpen(false);
        }
        document.addEventListener('pointerdown', dismissOutside, true);
        return () => {
            stop();
            document.removeEventListener('pointerdown', dismissOutside, true);
        };
    }, [trigger, setOpen]);

    return (
        <div
            ref={popup}
            id={pickerId}
            className="discussion-picker"
            popover="manual"
            role="group"
            aria-label="Choose a reaction"
        >
            <ReactionBar {...props} />
        </div>
    );
}

export function ReactionControl({
    reaction,
    choose,
    label,
}: BarProps & { label: string }) {
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const pickerId = useId();
    function close() {
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
    }

    return (
        <div
            onKeyDown={(event) => {
                if (event.key === 'Escape' && open) close();
            }}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                    setOpen(false);
            }}
        >
            <button
                type="button"
                ref={trigger}
                aria-label={label}
                aria-expanded={open}
                aria-controls={open ? pickerId : undefined}
                className="myvibe-secondary inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold"
                onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true });
                    setOpen(!open);
                }}
            >
                {reaction && <ReactionIcon type={reaction} />}
                {reaction ? reactionCaption(reaction) : 'React'}
            </button>
            {open && (
                <ReactionPicker
                    trigger={trigger}
                    pickerId={pickerId}
                    setOpen={setOpen}
                    reaction={reaction}
                    choose={(type) => {
                        close();
                        choose(type);
                    }}
                />
            )}
        </div>
    );
}
