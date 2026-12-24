import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeReactions } from '../resources/js/lib/reactions.ts';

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
