import assert from 'node:assert/strict';
import test from 'node:test';
import { profileSectionFromHash } from '../resources/js/lib/profile-sections.ts';

void test('profile shortcuts and direct links open the corresponding mobile content section', () => {
    for (const [hash, section] of [
        ['', 'updates'],
        ['#profile-top', 'updates'],
        ['#profile-updates', 'updates'],
        ['#profile-testimonials', 'notes'],
        ['#profile-slam-book', 'slam-book'],
        ['#slam-book-entry-42', 'slam-book'],
        ['#profile-friends', 'friends'],
        ['#profile-media', 'photos'],
        ['#profile-photos', 'photos'],
        ['#profile-music', 'music'],
        ['#profile-bulletins', 'bulletins'],
        ['#profile-visitors', 'visitors'],
        ['#profile-options', 'options'],
    ]) {
        assert.equal(profileSectionFromHash(hash), section);
    }
});
