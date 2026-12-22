import assert from 'node:assert/strict';
import test from 'node:test';
import { mentionTextParts } from '../resources/js/lib/mentions.ts';

void test('tagged display names and legacy username mentions stay linked', () => {
    assert.deepEqual(
        mentionTextParts('Coffee with @[Ayb Pirkl](ayb-pirkl) and @legacy'),
        [
            { text: 'Coffee with ' },
            { text: 'Ayb Pirkl', username: 'ayb-pirkl' },
            { text: ' and ' },
            { text: '@legacy', username: 'legacy' },
        ],
    );
});
