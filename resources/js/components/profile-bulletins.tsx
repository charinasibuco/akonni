import { ImagePicker } from '@/components/discussion-input-tools';
import { PostPhotos } from '@/components/post-photos';
import { Form } from '@inertiajs/react';
import { Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Card, Field, Submit } from '@/pages/social/ui';
import { destroy, store, update } from '@/routes/bulletins';
import { useIsMobile } from '@/hooks/use-mobile';
import { isDesktopSubmitKey } from '@/lib/text-input';

export type Bulletin = {
    id: number;
    title: string;
    body: string;
    imageUrl: string | null;
    visibility: 'public' | 'friends' | 'private';
};

const visibilityLabels = {
    public: 'Everyone',
    friends: 'Friends',
    private: 'Just me',
};

export default function ProfileBulletins({
    bulletins,
    canManage,
}: {
    bulletins: Bulletin[];
    canManage: boolean;
}) {
    const isMobile = useIsMobile();
    const dialog = useRef<HTMLDialogElement>(null);
    const [draft, setDraft] = useState<Bulletin | null>();
    const [image, setImage] = useState<File | null>(null);
    const [imagePending, setImagePending] = useState(false);
    const [removeImage, setRemoveImage] = useState(false);
    const title = draft ? 'Edit bulletin' : 'New bulletin';

    function open(bulletin: Bulletin | null) {
        setDraft(bulletin);
        setImage(null);
        setRemoveImage(false);
        dialog.current?.showModal();
    }

    if (!canManage && !bulletins.length) return null;

    return (
        <Card
            id="profile-bulletins"
            title="Bulletins"
            action={
                canManage && (
                    <button
                        type="button"
                        className="myvibe-secondary inline-flex min-h-9 items-center gap-1 px-2.5 text-xs font-bold"
                        aria-haspopup="dialog"
                        aria-label="New bulletin"
                        onClick={() => open(null)}
                    >
                        <Plus size={15} aria-hidden="true" /> New
                    </button>
                )
            }
        >
            {bulletins.length ? (
                <ul className="grid max-h-96 gap-3 overflow-y-auto overscroll-contain pr-1">
                    {bulletins.map((bulletin) => (
                        <li
                            key={bulletin.id}
                            className="myvibe-inset rounded-xl p-3 wrap-anywhere"
                        >
                            <h3 className="font-bold">{bulletin.title}</h3>
                            {bulletin.body && (
                                <p className="mt-1 text-sm whitespace-pre-wrap">
                                    {bulletin.body}
                                </p>
                            )}
                            {bulletin.imageUrl && (
                                <PostPhotos urls={[bulletin.imageUrl]} />
                            )}
                            {canManage && (
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                                    <span className="myvibe-muted mr-auto">
                                        {visibilityLabels[bulletin.visibility]}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label={`Edit bulletin: ${bulletin.title}`}
                                        aria-haspopup="dialog"
                                        title="Edit bulletin"
                                        className="myvibe-secondary grid size-9 place-items-center rounded-lg"
                                        onClick={() => open(bulletin)}
                                    >
                                        <Pencil size={16} aria-hidden="true" />
                                    </button>
                                    <Form
                                        action={destroy(bulletin.id)}
                                        options={{ preserveScroll: true }}
                                        onBefore={() =>
                                            window.confirm(
                                                `Remove “${bulletin.title}”?`,
                                            )
                                        }
                                    >
                                        {({ processing }) => (
                                            <button
                                                type="submit"
                                                disabled={processing}
                                                aria-label={`Remove bulletin: ${bulletin.title}`}
                                                title="Remove bulletin"
                                                className="myvibe-secondary grid size-9 place-items-center rounded-lg"
                                            >
                                                <Trash2
                                                    size={16}
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        )}
                                    </Form>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="myvibe-muted flex items-center gap-2 text-sm">
                    <Megaphone size={15} aria-hidden="true" /> No bulletins yet.
                </p>
            )}
            {canManage && (
                <dialog
                    ref={dialog}
                    aria-label={title}
                    onClose={() => {
                        setDraft(undefined);
                        setImage(null);
                        setImagePending(false);
                    }}
                    className="myvibe-panel m-auto max-h-[88dvh] w-[min(94vw,28rem)] overflow-auto p-4 text-start backdrop:bg-black/50 sm:p-5"
                >
                    {draft !== undefined && (
                        <Form
                            action={draft ? update.url(draft.id) : store.url()}
                            method="post"
                            transform={(data) => ({
                                ...data,
                                ...(draft ? { _method: 'patch' } : {}),
                                image,
                                remove_image: removeImage,
                            })}
                            disableWhileProcessing
                            onBefore={() => !imagePending}
                            options={{ preserveScroll: true }}
                            onSuccess={() => dialog.current?.close()}
                            className="grid gap-3"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <h2 className="text-lg font-bold">
                                        {title}
                                    </h2>
                                    <Field
                                        label="Headline"
                                        name="title"
                                        defaultValue={draft?.title ?? ''}
                                        maxLength={120}
                                        required
                                    />
                                    <label className="grid gap-1 text-sm font-semibold">
                                        Bulletin
                                        <textarea
                                            name="body"
                                            defaultValue={draft?.body ?? ''}
                                            required={
                                                !image &&
                                                !(
                                                    draft?.imageUrl &&
                                                    !removeImage
                                                )
                                            }
                                            rows={4}
                                            maxLength={2000}
                                            onKeyDown={(event) => {
                                                if (
                                                    !isDesktopSubmitKey(
                                                        event,
                                                        isMobile,
                                                    )
                                                )
                                                    return;
                                                event.preventDefault();
                                                if (
                                                    !processing &&
                                                    !imagePending &&
                                                    !event.repeat
                                                ) {
                                                    event.currentTarget.form?.requestSubmit();
                                                }
                                            }}
                                            className="w-full resize-none rounded-xl border p-2"
                                            placeholder="News for your friends"
                                        />
                                    </label>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <ImagePicker
                                            file={image}
                                            onChange={setImage}
                                            onPreparing={setImagePending}
                                        />
                                        {!image &&
                                            draft?.imageUrl &&
                                            !removeImage && (
                                                <div className="flex items-center gap-2">
                                                    <img
                                                        src={draft.imageUrl}
                                                        alt="Current bulletin photo"
                                                        className="size-12 rounded-lg object-cover"
                                                    />
                                                    <button
                                                        type="button"
                                                        className="myvibe-secondary grid size-9 place-items-center rounded-lg"
                                                        title="Remove bulletin photo"
                                                        aria-label="Remove bulletin photo"
                                                        onClick={() =>
                                                            setRemoveImage(true)
                                                        }
                                                    >
                                                        <Trash2
                                                            size={16}
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                </div>
                                            )}
                                        {!image &&
                                            (!draft?.imageUrl ||
                                                removeImage) && (
                                                <span className="myvibe-muted text-xs">
                                                    Optional photo · JPG, PNG or
                                                    WebP
                                                </span>
                                            )}
                                    </div>
                                    <label className="grid gap-1 text-sm font-semibold">
                                        Visibility
                                        <select
                                            name="visibility"
                                            aria-label="Visibility"
                                            defaultValue={
                                                draft?.visibility ?? 'public'
                                            }
                                            className="w-fit rounded-xl border p-2"
                                        >
                                            {Object.entries(
                                                visibilityLabels,
                                            ).map(([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    {Object.values(errors).map((error) => (
                                        <p
                                            role="alert"
                                            key={error}
                                            className="text-sm"
                                        >
                                            {error}
                                        </p>
                                    ))}
                                    <div className="flex flex-wrap justify-end gap-3">
                                        <button
                                            type="button"
                                            disabled={
                                                processing || imagePending
                                            }
                                            className="myvibe-link text-sm"
                                            onClick={() =>
                                                dialog.current?.close()
                                            }
                                        >
                                            Cancel
                                        </button>
                                        <Submit>
                                            {draft
                                                ? 'Save changes'
                                                : 'Post bulletin'}
                                        </Submit>
                                    </div>
                                </>
                            )}
                        </Form>
                    )}
                </dialog>
            )}
        </Card>
    );
}
