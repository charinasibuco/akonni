import { Form, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    FileAudio,
    ImagePlus,
    Paperclip,
    Send,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import MemberAvatar from '@/components/member-avatar';
import { usePhotoPreparation } from '@/hooks/use-photo-preparation';
import { photoAccept, preparePhoto } from '@/lib/prepare-photo';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';
import { index, store } from '@/routes/messages';
import { show } from '@/routes/profiles';

export type Contact = {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
};
type AttachmentType = 'image' | 'audio';

export type Message = {
    attachment?: { type: AttachmentType; url: string } | null;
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
    const tools = useRef<HTMLDetailsElement>(null);
    const photo = usePhotoPreparation();
    const [attachment, setAttachment] = useState<{
        file: File;
        type: AttachmentType;
    } | null>(null);
    const [thumbnail, setThumbnail] = useState<{ file: File; url: string }>();
    useEffect(() => {
        if (attachment?.type !== 'image') return;
        const url = URL.createObjectURL(attachment.file);
        setThumbnail({ file: attachment.file, url });
        return () => URL.revokeObjectURL(url);
    }, [attachment]);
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
            <header className="flex shrink-0 items-center gap-3 border-b border-(--myvibe-panel-border) p-2.5 sm:p-4">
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
                        data-message-attachment={message.attachment?.type}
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
                        {message.body && (
                            <p className="whitespace-pre-wrap">
                                {message.body}
                            </p>
                        )}
                        {message.attachment?.type === 'image' && (
                            <a
                                href={message.attachment.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Open attached photo"
                            >
                                <img
                                    src={message.attachment.url}
                                    alt="Photo attached to message"
                                    className="max-h-64 max-w-full rounded-lg object-contain"
                                    loading="lazy"
                                />
                            </a>
                        )}
                        {message.attachment?.type === 'audio' && (
                            <audio
                                controls
                                preload="none"
                                src={message.attachment.url}
                                className="w-full max-w-full"
                                aria-label="Audio message"
                            />
                        )}
                        <small className="mt-1 block text-xs opacity-85">
                            {message.createdAt}
                        </small>
                    </li>
                ))}
            </ol>
            <Form
                action={store(contact.id)}
                onBefore={() => !photo.pending}
                options={{ preserveScroll: true }}
                transform={(data) =>
                    attachment
                        ? { ...data, [attachment.type]: attachment.file }
                        : data
                }
                onSuccess={() => {
                    onDraft('');
                    setAttachment(null);
                    input.current?.focus();
                }}
                className="message-composer shrink-0 border-t border-(--myvibe-panel-border) p-2.5 sm:p-3"
            >
                {({ processing, progress, errors }) => (
                    <>
                        <div className="flex items-end gap-2">
                            <details
                                ref={tools}
                                className="relative shrink-0"
                                onKeyDown={(event) => {
                                    if (
                                        event.key === 'Escape' &&
                                        tools.current?.open
                                    ) {
                                        tools.current.open = false;
                                        tools.current
                                            .querySelector('summary')
                                            ?.focus();
                                    }
                                }}
                            >
                                <summary
                                    aria-label="Attach a file"
                                    title="Attach a file"
                                    className="myvibe-secondary grid size-11 cursor-pointer list-none place-items-center rounded-lg [&::-webkit-details-marker]:hidden"
                                >
                                    <Paperclip size={18} aria-hidden="true" />
                                </summary>
                                <div className="myvibe-panel absolute bottom-full left-0 z-10 mb-1 w-44 rounded-lg border p-1 shadow-lg">
                                    {(
                                        [
                                            {
                                                type: 'image',
                                                icon: ImagePlus,
                                                label: 'Attach photo',
                                                accept: photoAccept,
                                            },
                                            {
                                                type: 'audio',
                                                icon: FileAudio,
                                                label: 'Attach audio',
                                                accept: '.mp3,.wav,.ogg,.oga',
                                            },
                                        ] as const
                                    ).map(
                                        ({
                                            type,
                                            icon: Icon,
                                            label,
                                            accept,
                                        }) => (
                                            <label
                                                key={type}
                                                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 font-semibold focus-within:outline-2"
                                            >
                                                <Icon
                                                    size={17}
                                                    aria-hidden="true"
                                                />
                                                {label}
                                                <input
                                                    type="file"
                                                    aria-label={label}
                                                    disabled={
                                                        processing ||
                                                        photo.pending
                                                    }
                                                    className="sr-only"
                                                    accept={accept}
                                                    onChange={(event) => {
                                                        const file =
                                                            event.currentTarget
                                                                .files?.[0];
                                                        event.currentTarget.value =
                                                            '';
                                                        if (tools.current)
                                                            tools.current.open = false;
                                                        if (!file) return;
                                                        if (type === 'image') {
                                                            void photo.prepare(
                                                                (report) =>
                                                                    preparePhoto(
                                                                        file,
                                                                        photo
                                                                            .limits
                                                                            .attachment,
                                                                        false,
                                                                        report,
                                                                    ),
                                                                (prepared) => {
                                                                    setAttachment(
                                                                        {
                                                                            file: prepared,
                                                                            type,
                                                                        },
                                                                    );
                                                                },
                                                                {
                                                                    files: [
                                                                        file,
                                                                    ],
                                                                },
                                                            );
                                                        } else {
                                                            photo.reset();
                                                            setAttachment({
                                                                file,
                                                                type,
                                                            });
                                                        }
                                                    }}
                                                />
                                            </label>
                                        ),
                                    )}
                                </div>
                            </details>
                            <textarea
                                name="body"
                                ref={input}
                                value={draft}
                                onChange={(event) =>
                                    onDraft(event.target.value)
                                }
                                readOnly={processing}
                                rows={2}
                                maxLength={2000}
                                aria-label={'Message ' + contact.name}
                                placeholder="Write a message…"
                                className="min-w-0 flex-1 resize-none border p-2 text-sm sm:p-3"
                            />
                            <button
                                type="submit"
                                className="myvibe-primary flex items-center gap-2 px-4 py-3 text-sm disabled:opacity-60"
                                aria-label="Send message"
                                disabled={
                                    processing ||
                                    photo.pending ||
                                    !(draft.trim() || attachment)
                                }
                            >
                                <Send size={17} aria-hidden />
                                <span className="hidden sm:inline">
                                    {processing ? 'Sending…' : 'Send'}
                                </span>
                            </button>
                        </div>
                        {attachment && (
                            <div className="myvibe-inset mt-2 flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-xs">
                                {attachment.type === 'image' &&
                                thumbnail?.file === attachment.file ? (
                                    <img
                                        src={thumbnail.url}
                                        alt="Selected photo"
                                        className="size-8 rounded object-cover"
                                    />
                                ) : (
                                    <FileAudio size={19} aria-hidden="true" />
                                )}
                                <span className="min-w-0 flex-1 truncate">
                                    {attachment.type === 'image'
                                        ? 'Photo ready to send'
                                        : attachment.file.name}
                                </span>
                                <button
                                    type="button"
                                    className="grid size-8 shrink-0 place-items-center"
                                    aria-label="Remove attachment"
                                    disabled={processing || photo.pending}
                                    onClick={() => setAttachment(null)}
                                >
                                    <X size={17} aria-hidden="true" />
                                </button>
                            </div>
                        )}
                        {(photo.pending ||
                            (processing && attachment?.type === 'image')) && (
                            <div className="flex items-center gap-2">
                                {photo.previews.map(({ file, image }) => (
                                    <PhotoThumbnail
                                        key={file.name}
                                        file={file}
                                        image={image}
                                    />
                                ))}
                                <PhotoUploadFeedback
                                    message={photo.message}
                                    uploading={processing}
                                    percentage={progress?.percentage}
                                />
                            </div>
                        )}
                        {(photo.error ||
                            errors.body ||
                            errors.image ||
                            errors.audio) && (
                            <p role="alert" className="mt-2 text-sm">
                                {photo.error ||
                                    errors.body ||
                                    errors.image ||
                                    errors.audio}
                            </p>
                        )}
                    </>
                )}
            </Form>
        </section>
    );
}
