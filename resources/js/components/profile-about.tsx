import { Form } from '@inertiajs/react';
import { Ellipsis, Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import BioField, { bioLength, bioLimit } from '@/components/bio-field';
import { about } from '@/routes/profile-settings';

export default function ProfileAbout({
    bio,
    location,
    isOwner,
}: {
    bio: string | null;
    location: string | null;
    isOwner: boolean;
}) {
    const preview = useRef<HTMLParagraphElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const [editing, setEditing] = useState(false);
    const [clipped, setClipped] = useState(false);
    useEffect(() => {
        const text = preview.current;
        if (!text) return;
        const measure = () => setClipped(text.scrollHeight > text.clientHeight);
        const observer = new ResizeObserver(measure);
        observer.observe(text);
        document.fonts.addEventListener('loadingdone', measure);
        measure();
        return () => {
            observer.disconnect();
            document.fonts.removeEventListener('loadingdone', measure);
        };
    }, [bio]);
    if (!bio && !isOwner) return null;

    return (
        <div className="cover-bio">
            <p
                ref={preview}
                className="line-clamp-3 min-w-0 wrap-anywhere whitespace-pre-wrap md:line-clamp-2"
            >
                {bio || 'Add a bio'}
            </p>
            {bio && (clipped || bioLength(bio) > bioLimit) && (
                <button
                    type="button"
                    aria-label="Read full bio"
                    title="Read full bio"
                    aria-haspopup="dialog"
                    onClick={() => dialog.current?.showModal()}
                >
                    <Ellipsis size={17} aria-hidden />
                </button>
            )}
            {isOwner && (
                <button
                    type="button"
                    aria-label="Edit bio"
                    title="Edit bio"
                    aria-haspopup="dialog"
                    onClick={() => {
                        setEditing(true);
                        dialog.current?.showModal();
                    }}
                >
                    <Pencil size={16} aria-hidden />
                </button>
            )}
            <dialog
                ref={dialog}
                onClose={() => setEditing(false)}
                aria-label={editing ? 'Edit bio' : 'About me'}
                className="myvibe-panel m-auto max-h-[85dvh] w-[min(90vw,28rem)] overflow-auto p-5 text-start text-sm backdrop:bg-black/40"
            >
                {editing && isOwner ? (
                    <Form
                        action={about()}
                        options={{ preserveScroll: true }}
                        onSuccess={() => dialog.current?.close()}
                        className="grid grid-cols-1 gap-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <h2 className="text-lg font-bold">Edit bio</h2>
                                <BioField
                                    initial={bio}
                                    error={errors.bio}
                                    submitOnEnter
                                />
                                <label className="grid gap-1">
                                    Location
                                    <input
                                        name="location"
                                        maxLength={120}
                                        defaultValue={location ?? ''}
                                        className="min-w-0 border p-2"
                                    />
                                </label>
                                {errors.location && (
                                    <p role="alert">{errors.location}</p>
                                )}
                                <div className="flex flex-wrap justify-end gap-3">
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => dialog.current?.close()}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        disabled={processing}
                                        className="myvibe-primary px-4 py-2"
                                    >
                                        {processing
                                            ? 'Saving…'
                                            : 'Save changes'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                ) : (
                    <>
                        <h2 className="text-lg font-bold">About me</h2>
                        <p className="my-4 wrap-anywhere whitespace-pre-wrap">
                            {bio}
                        </p>
                        <button
                            type="button"
                            className="myvibe-primary px-4 py-2"
                            onClick={() => dialog.current?.close()}
                        >
                            Close
                        </button>
                    </>
                )}
            </dialog>
        </div>
    );
}
