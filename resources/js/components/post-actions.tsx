import { Form } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { destroy, update } from '@/routes/posts';

const iconButton =
    'myvibe-secondary grid size-10 shrink-0 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60';

export default function PostActions({
    post,
}: {
    post: {
        id: number;
        body: string;
        visibility: string;
        imageUrls: string[];
    };
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [editing, setEditing] = useState(false);

    return (
        <div className="flex shrink-0 gap-1">
            <button
                type="button"
                aria-label="Edit post"
                aria-haspopup="dialog"
                title="Edit post"
                className={iconButton}
                onClick={() => {
                    setEditing(true);
                    dialog.current?.showModal();
                }}
            >
                <Pencil size={17} aria-hidden="true" />
            </button>
            <Form
                action={destroy(post.id)}
                options={{ preserveScroll: true }}
                onBefore={() => window.confirm('Delete this post?')}
            >
                {({ processing }) => (
                    <button
                        type="submit"
                        aria-label="Delete post"
                        title="Delete post"
                        className={iconButton}
                        disabled={processing}
                    >
                        <Trash2 size={17} aria-hidden="true" />
                    </button>
                )}
            </Form>
            <dialog
                ref={dialog}
                aria-label="Edit post"
                className="myvibe-panel m-auto max-h-[85dvh] w-[min(94vw,30rem)] overflow-auto p-4 text-start backdrop:bg-black/50 sm:p-5"
                onClose={() => setEditing(false)}
            >
                {editing && (
                    <Form
                        action={update(post.id)}
                        options={{ preserveScroll: true }}
                        onSuccess={() => dialog.current?.close()}
                        className="grid gap-3"
                    >
                        {({ errors, processing }) => (
                            <>
                                <h2 className="text-lg font-bold">Edit post</h2>
                                <label className="grid gap-1 text-sm font-semibold">
                                    Post text
                                    <textarea
                                        autoFocus
                                        name="body"
                                        defaultValue={post.body}
                                        required={!post.imageUrls.length}
                                        maxLength={1000}
                                        rows={5}
                                        className="w-full rounded-xl border p-2"
                                    />
                                </label>
                                <label className="grid gap-1 text-sm font-semibold">
                                    Who can see this post?
                                    <select
                                        name="visibility"
                                        defaultValue={post.visibility}
                                        className="w-fit rounded-xl border p-2"
                                    >
                                        <option value="public">Everyone</option>
                                        <option value="friends">Friends</option>
                                        <option value="private">Just me</option>
                                    </select>
                                </label>
                                {(errors.body || errors.visibility) && (
                                    <p role="alert" className="text-sm">
                                        {errors.body || errors.visibility}
                                    </p>
                                )}
                                <div className="flex flex-wrap justify-end gap-2">
                                    <button
                                        type="button"
                                        className="myvibe-secondary px-3 py-2 text-sm font-bold"
                                        disabled={processing}
                                        onClick={() => dialog.current?.close()}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="myvibe-primary px-3 py-2 text-sm font-bold disabled:opacity-60"
                                        disabled={processing}
                                    >
                                        Save changes
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}
            </dialog>
        </div>
    );
}
