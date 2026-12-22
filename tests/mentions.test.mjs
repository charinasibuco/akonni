import assert from 'node:assert/strict';
import test from 'node:test';
import {
    findMentionQuery,
    mentionTextParts,
    parseMentions,
    selectMention,
    updateMentionText,
} from '../resources/js/lib/mentions.ts';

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

void test('typing three letters or a username can select a linked display name', () => {
    assert.equal(findMentionQuery('With Ay', 7), null);
    const person = { name: 'Ayb Pirkl', username: 'ayb-pirkl' };
    for (const draft of ['With Ayb', 'With @ayb']) {
        const selected = selectMention(
            draft,
            findMentionQuery(draft, draft.length),
            person,
        );
        assert.equal(parseMentions(selected.value).text, 'With Ayb Pirkl ');
        assert.deepEqual(mentionTextParts(selected.value), [
            { text: 'With ' },
            { text: 'Ayb Pirkl', username: 'ayb-pirkl' },
            { text: ' ' },
        ]);
        assert.equal(
            updateMentionText(selected.value, 'With Ayb Pirkl 😊'),
            `${selected.value}😊`,
        );
    }
});
