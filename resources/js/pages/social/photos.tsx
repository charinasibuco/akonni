import { Form } from '@inertiajs/react';
import PhotoFileInput from '@/components/photo-file-input';
import { Card, Field, SocialPage, Submit } from './ui';
type Photo = { id: number; caption: string | null; url: string };
type Album = {
    id: number;
    name: string;
    description: string | null;
    visibility: string;
    photoCount: number;
    photos: Photo[];
};
export default function Photos({ albums }: { albums: Album[] }) {
    return (
        <SocialPage title="Photo albums">
            <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
                <Card title="Start an album">
                    <Form action="/albums" method="post" className="grid gap-3">
                        <Field label="Album name" name="name" required />
                        <Field label="Description" name="description" />
                        <label className="grid gap-1 text-sm font-semibold">
                            Who can see it?
                            <select
                                name="visibility"
                                className="rounded-xl border p-2"
                            >
                                <option>public</option>
                                <option>friends</option>
                                <option>private</option>
                            </select>
                        </label>
                        <Submit>Create album</Submit>
                    </Form>
                </Card>
                <div className="space-y-4">
                    {albums.map((a) => (
                        <Card key={a.id} title={`${a.name} · ${a.photoCount}`}>
                            <p className="mb-3 text-sm text-slate-500">
                                {a.description}
                            </p>
                            <Form
                                action={`/albums/${a.id}/photos`}
                                method="post"
                                encType="multipart/form-data"
                                className="mb-4 flex flex-wrap items-end gap-3"
                            >
                                <label className="grid gap-1.5 text-sm font-semibold">
                                    Add photo (JPG, PNG, GIF, WebP)
                                    <PhotoFileInput
                                        name="photo"
                                        required
                                        className="w-full min-w-0 rounded-xl border p-2.5"
                                    />
                                </label>
                                <Field label="Caption" name="caption" />
                                <Submit>Upload</Submit>
                            </Form>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {a.photos.map((p) => (
                                    <figure key={p.id}>
                                        <img
                                            src={p.url}
                                            alt={p.caption ?? 'Album photo'}
                                            className="aspect-square w-full rounded-xl object-cover"
                                        />
                                        <figcaption className="mt-1 text-xs text-slate-500">
                                            {p.caption}
                                        </figcaption>
                                    </figure>
                                ))}
                            </div>
                        </Card>
                    ))}
                    {albums.length === 0 && (
                        <Card title="Your memories">
                            Your albums will appear here.
                        </Card>
                    )}
                </div>
            </div>
        </SocialPage>
    );
}
