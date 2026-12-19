import { Form, Link } from '@inertiajs/react';
import { ArrowLeft, Send } from 'lucide-react';
import { useEffect, useRef } from 'react';
import MemberAvatar from '@/components/member-avatar';
import { index, store } from '@/routes/messages';
import { show } from '@/routes/profiles';

export type Contact = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
};
export type Message = {
    id: number;
    body: string;
    isMine: boolean;
    createdAt: string | null;
};

export default function Conversation({
    contact,
    messages,
    draft,
    onDraft,
}: {
    contact: Contact;
    messages: Message[];
    draft: string;
    onDraft: (value: string) => void;
}) {
    const history = useRef<HTMLOListElement>(null);
    const input = useRef<HTMLTextAreaElement>(null);
    const newest = messages.at(-1)?.id;
    useEffect(() => {
        const list = history.current;
        if (list) list.scrollTop = list.scrollHeight;
    }, [newest, contact.id]);

    return (
        <section
            className="myvibe-panel flex min-h-0 min-w-0 flex-col overflow-hidden"
            aria-label={'Conversation with ' + contact.name}
        >
            <header className="flex items-center gap-3 border-b border-(--myvibe-panel-border) p-4">
                <Link
                    href={index()}
                    preserveState
                    preserveScroll
                    aria-label="Back to inbox"
                    className="myvibe-link p-1 lg:hidden"
                >
                    <ArrowLeft size={20} />
                </Link>
                <Link
                    className="flex min-w-0 items-center gap-3"
                    href={show(contact.username)}
                >
                    <MemberAvatar {...contact} />
                    <div className="min-w-0">
                        <h2 className="truncate font-bold">{contact.name}</h2>
                        <p className="myvibe-muted truncate text-xs">
                            @{contact.username}
                        </p>
                    </div>
                </Link>
            </header>
            <ol
                ref={history}
                aria-label="Message history"
                aria-live="polite"
                className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4"
            >
                {messages.length === 0 && (
                    <li className="myvibe-muted py-8 text-center text-sm">
                        Send a message to start your conversation.
                    </li>
                )}
                {messages.map((message) => (
                    <li
                        key={message.id}
                        className={
                            'w-fit max-w-[85%] rounded-(--myvibe-panel-radius) px-4 py-2.5 text-sm wrap-anywhere ' +
                            (message.isMine
                                ? 'ml-auto bg-(--myvibe-button-background) text-(--myvibe-button-text)'
                                : 'myvibe-secondary')
                        }
                    >
                        <span className="sr-only">
                            {message.isMine ? 'You' : contact.name}{' '}
                        </span>
                        <p className="whitespace-pre-wrap">{message.body}</p>
                        <small className="mt-1 block text-xs opacity-85">
                            {message.createdAt}
                        </small>
                    </li>
                ))}
            </ol>
            <Form
                action={store(contact.id)}
                options={{ preserveScroll: true }}
                onSuccess={() => {
                    onDraft('');
                    input.current?.focus();
                }}
                className="border-t border-(--myvibe-panel-border) p-3"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="flex items-end gap-2">
                            <textarea
                                name="body"
                                ref={input}
                                value={draft}
                                onChange={(event) =>
                                    onDraft(event.target.value)
                                }
                                readOnly={processing}
                                rows={2}
                                required
                                maxLength={2000}
                                aria-label={'Message ' + contact.name}
                                placeholder="Write a message…"
                                className="min-w-0 flex-1 resize-none border p-3 text-sm"
                            />
                            <button
                                type="submit"
                                className="myvibe-primary flex items-center gap-2 px-4 py-3 text-sm disabled:opacity-60"
                                aria-label="Send message"
                                disabled={processing || !draft.trim()}
                            >
                                <Send size={17} aria-hidden />
                                <span className="hidden sm:inline">
                                    {processing ? 'Sending…' : 'Send'}
                                </span>
                            </button>
                        </div>
                        {errors.body && (
                            <p role="alert" className="mt-2 text-sm">
                                {errors.body}
                            </p>
                        )}
                    </>
                )}
            </Form>
        </section>
    );
}
