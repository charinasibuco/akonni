import assert from 'node:assert/strict';
import test from 'node:test';
import { switchFriendNoteDraft } from '../resources/js/lib/friend-notes.ts';

void test('each prompt restores the unfinished note when selected again', () => {
    const first = switchFriendNoteDraft(
        {},
        null,
        'A freeform note',
        'core_memory',
    );
    assert.equal(first.body, 'Core memory with you:\n');

    const second = switchFriendNoteDraft(
        first.drafts,
        first.selectedPrompt,
        `${first.body}Our first trip`,
        'three_words',
    );
    assert.equal(second.body, '3 words to describe you:\n');

    const restored = switchFriendNoteDraft(
        second.drafts,
        second.selectedPrompt,
        `${second.body}Kind, funny, thoughtful`,
        'core_memory',
    );
    assert.equal(restored.body, 'Core memory with you:\nOur first trip');

    const free = switchFriendNoteDraft(
        restored.drafts,
        restored.selectedPrompt,
        restored.body,
        'core_memory',
    );
    assert.equal(free.selectedPrompt, null);
    assert.equal(free.body, 'A freeform note');

    const secondRestored = switchFriendNoteDraft(
        free.drafts,
        free.selectedPrompt,
        free.body,
        'three_words',
    );
    assert.equal(
        secondRestored.body,
        '3 words to describe you:\nKind, funny, thoughtful',
    );
});
