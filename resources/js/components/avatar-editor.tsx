import { Form } from '@inertiajs/react';
import { Camera } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { avatar } from '@/routes/profile-settings';

export default function AvatarEditor() {
    const dialog = useRef<HTMLDialogElement>(null);
    const [preview, setPreview] = useState('');
    const [open, setOpen] = useState(false);
    useEffect(
        () => () => {
            if (preview) URL.revokeObjectURL(preview);
        },
        [preview],
    );
    return (
        <>
            <button
                type="button"
                className="myvibe-primary absolute right-[6%] bottom-[6%] grid size-9 place-items-center shadow-md max-md:-right-2 max-md:-bottom-1 max-md:size-7"
                aria-label="Edit profile picture"
                title="Edit profile picture"
                aria-haspopup="dialog"
                onClick={() => {
                    setOpen(true);
                    dialog.current?.showModal();
                }}
            >
                <Camera size={17} aria-hidden />
            </button>
            <dialog
                ref={dialog}
                aria-label="Edit profile picture"
                className="myvibe-panel m-auto max-h-[85dvh] w-[min(90vw,25rem)] overflow-auto p-5 text-start text-sm backdrop:bg-black/40"
                onClose={() => {
                    setOpen(false);
                    setPreview('');
                }}
            >
                {open && (
                    <Form
                        action={avatar()}
                        options={{ preserveScroll: true }}
                        onSuccess={() => dialog.current?.close()}
                        className="grid min-w-0 gap-4"
                    >
                        {({ processing, errors, clearErrors }) => (
                            <>
                                <strong className="text-lg">
                                    Edit profile picture
                                </strong>
                                {preview && (
                                    <img
                                        src={preview}
                                        alt="New profile picture preview"
                                        className="myvibe-avatar-shape mx-auto size-40 object-cover"
                                    />
                                )}
                                <label className="grid min-w-0 gap-2">
                                    Choose a new picture
                                    <input
                                        required
                                        type="file"
                                        name="avatar"
                                        className="w-full min-w-0 file:mr-2 file:cursor-pointer file:font-bold"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        disabled={processing}
                                        onChange={(event) => {
                                            clearErrors();
                                            const file =
                                                event.target.files?.[0];
                                            setPreview(
                                                file
                                                    ? URL.createObjectURL(file)
                                                    : '',
                                            );
                                        }}
                                    />
                                </label>
                                {errors.avatar && (
                                    <p role="alert">{errors.avatar}</p>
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
                                        type="submit"
                                        className="myvibe-primary px-4 py-2 font-bold disabled:opacity-60"
                                        disabled={!preview || processing}
                                    >
                                        {processing
                                            ? 'Saving…'
                                            : 'Save picture'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}
            </dialog>
        </>
    );
}
