import assert from 'node:assert/strict';
import test from 'node:test';
import {
    existingPostPhotos,
    fallbackPhotoTile,
    submissionPhotos,
} from '../resources/js/lib/post-editor-photos.ts';

function gallery(count) {
    const photos = Array.from({ length: count }, (_, index) => ({
        url: '/media/posts/7/image/' + index,
        thumbnailUrl: '/media/posts/7/image/' + index + '?thumbnail=1',
    }));
    return { photos, imageUrls: photos.map((photo) => photo.url) };
}

for (const count of [1, 6, 10]) {
    void test(
        'editor keeps original sources separate from ' +
            count +
            ' tile previews',
        () => {
            const post = gallery(count);
            const entries = existingPostPhotos(post);
            assert.deepEqual(
                entries.map((entry) => entry.tileUrl),
                post.photos.map((photo) => photo.thumbnailUrl),
            );
            assert.deepEqual(
                entries.map((entry) => entry.originalUrl),
                post.imageUrls,
            );
            assert.deepEqual(
                submissionPhotos(entries).keep_images,
                entries.map((entry) => entry.index),
            );
            assert.deepEqual(submissionPhotos(entries).images, []);
        },
    );
}

void test('absent or mismatched metadata falls back to the corresponding original', () => {
    const post = gallery(3);
    post.photos[0].thumbnailUrl = null;
    post.photos[1] = post.photos[2];
    post.photos.pop();
    assert.deepEqual(
        existingPostPhotos(post).map((entry) => entry.tileUrl),
        post.imageUrls,
    );
    assert.deepEqual(
        existingPostPhotos({ imageUrls: post.imageUrls }).map(
            (entry) => entry.tileUrl,
        ),
        post.imageUrls,
    );
});

void test('a failed preview falls back once and a failed original stops loading', () => {
    const entries = existingPostPhotos(gallery(2));
    const fallback = fallbackPhotoTile(entries, entries[0]);
    assert.equal(fallback[0].tileUrl, entries[0].originalUrl);
    assert.equal(fallback[1], entries[1]);
    assert.deepEqual(fallbackPhotoTile(fallback, entries[0]), fallback);
    const failed = fallbackPhotoTile(fallback, fallback[0]);
    assert.equal(failed[0].tileUrl, undefined);
    assert.equal(failed[0].originalUrl, entries[0].originalUrl);
    assert.deepEqual(submissionPhotos(failed), submissionPhotos(entries));
});

void test('reordering, removal, replacement and adding a file preserve the original indexes', () => {
    const entries = existingPostPhotos(gallery(4));
    const replacement = new File(['edited'], 'edited.webp');
    const added = new File(['added'], 'new.jpg');
    const edited = [
        entries[3],
        { id: entries[1].id, file: replacement },
        entries[0],
        { id: 'new-0', file: added },
    ];
    assert.deepEqual(submissionPhotos(edited), {
        manage_images: true,
        keep_images: [3, 0],
        images: [replacement, added],
        photo_order: [0, 2, 1, 3],
    });
    assert.deepEqual(fallbackPhotoTile(edited, entries[1]), edited);
    assert.equal(edited[0].tileUrl, entries[3].tileUrl);
    assert.equal(edited[2].id, entries[0].id);
});
