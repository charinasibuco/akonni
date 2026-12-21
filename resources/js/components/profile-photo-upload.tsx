import { Form } from '@inertiajs/react';
import { useState } from 'react';
import { store as createAlbum } from '@/routes/albums';
import { store as uploadPhoto } from '@/routes/albums/photos';
import PhotoFileInput from '@/components/photo-file-input';
import {
    PhotoThumbnail,
    PhotoUploadFeedback,
} from '@/components/photo-upload-feedback';

type Album = { id: number; name: string; visibility: string };

export default function ProfilePhotoUpload({
    albums,
    close,
}: {
    albums: Album[];
    close: () => void;
}) {
    const [selection, setSelection] = useState<string>();
    const [photo, setPhoto] = useState<File | null>(null);
    const selected = selection ?? String(albums[0]?.id ?? 'new');
    const creating = selected === 'new';
    return (
        <Form
            key={selected}
            action={creating ? createAlbum() : uploadPhoto(Number(selected))}
            transform={(data) => (creating ? data : { ...data, photo })}
            onBefore={() => creating || !!photo}
            options={{ preserveScroll: true }}
            onSuccess={() => {
                if (creating) setSelection(undefined);
                else close();
            }}
            className="mb-4 grid min-w-0 grid-cols-1 gap-3 text-sm"
        >
            {({ processing, progress, errors }) => (
                <>
                    {albums.length > 0 && (
                        <label className="grid gap-1">
                            Album
                            <select
                                className="min-w-0 border p-2"
                                value={selected}
                                onChange={(event) => {
                                    setPhoto(null);
                                    setSelection(event.target.value);
                                }}
                            >
                                {albums.map((album) => (
                                    <option key={album.id} value={album.id}>
                                        {album.name} ({album.visibility})
                                    </option>
                                ))}
                                <option value="new">Create a new album</option>
                            </select>
                        </label>
                    )}
                    {creating ? (
                        <>
                            <p>
                                Create an album first to choose who can see your
                                photos.
                            </p>
                            <label className="grid gap-1">
                                Album name
                                <input
                                    className="min-w-0 border p-2"
                                    name="name"
                                    required
                                    maxLength={100}
                                    defaultValue="My photos"
                                />
                            </label>
                            <label className="grid gap-1">
                                Who can see this album?
                                <select
                                    name="visibility"
                                    defaultValue="friends"
                                    className="border p-2"
                                >
                                    <option value="friends">Friends</option>
                                    <option value="private">Only me</option>
                                    <option value="public">Everyone</option>
                                </select>
                            </label>
                        </>
                    ) : (
                        <>
                            <label className="grid gap-1">
                                Photo
                                <PhotoFileInput
                                    required
                                    disabled={processing}
                                    onPhoto={setPhoto}
                                    className="w-full min-w-0 border p-2 file:mr-2 file:cursor-pointer file:font-bold"
                                />
                            </label>
                            {photo && (
                                <div className="flex items-center gap-2">
                                    <PhotoThumbnail file={photo} />
                                    {processing && (
                                        <PhotoUploadFeedback
                                            uploading
                                            percentage={progress?.percentage}
                                        />
                                    )}
                                </div>
                            )}
                            <label className="grid gap-1">
                                Caption (optional)
                                <input
                                    className="min-w-0 border p-2"
                                    name="caption"
                                    maxLength={180}
                                />
                            </label>
                        </>
                    )}
                    {Object.entries(errors).map(([field, error]) => (
                        <p role="alert" key={field}>
                            {error}
                        </p>
                    ))}
                    <div className="flex flex-wrap gap-3">
                        <button
                            className="myvibe-primary px-4 py-2 font-bold"
                            disabled={processing || (!creating && !photo)}
                        >
                            {processing
                                ? 'Saving…'
                                : creating
                                  ? 'Create album'
                                  : 'Upload photo'}
                        </button>
                        <button
                            type="button"
                            disabled={processing}
                            onClick={close}
                        >
                            Cancel
                        </button>
                    </div>
                </>
            )}
        </Form>
    );
}
