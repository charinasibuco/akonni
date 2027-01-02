import assert from 'node:assert/strict';
import test from 'node:test';
import { reactionCaption, reactionInfo, rememberEmojiName, summarizeReactions } from '../resources/js/lib/reactions.ts';

void test('selected reactions show readable captions without repeating the emoji', () => {
    assert.equal(reactionCaption('sad'), 'Sad');
    assert.equal(reactionInfo('👍🏽').emoji, '👍🏽');
    assert.equal(reactionCaption('👍🏽'), null);
    rememberEmojiName('👍🏽', 'thumbs up');
    assert.equal(reactionCaption('👍🏽'), 'thumbs up');
    assert.equal(reactionInfo('👍🏽').emoji, '👍🏽');
});

void test('empty reaction counts leave the summary empty', () => {
    assert.deepEqual(summarizeReactions({ love: 0, haha: 0 }), {
        ranked: [],
        total: 0,
    });
});

void test('the leading icons reflect popularity and the total includes every reaction', () => {
    const summary = summarizeReactions({
        support: 5,
        love: 2,
        happy: 0,
        haha: 3,
        wow: 2,
    });
    assert.equal(summary.total, 12);
    assert.deepEqual(summary.ranked, ['support', 'haha', 'love', 'wow']);
});

void test('expanded reactions are counted and ranked alongside named reactions', () => {
    const summary = summarizeReactions({ '👍🏽': 2, love: 1, '👨‍👩‍👧‍👦': 4, sad: 0 });
    assert.equal(summary.total, 7);
    assert.deepEqual(summary.ranked, ['👨‍👩‍👧‍👦', '👍🏽', 'love']);
});
