import assert from 'node:assert/strict';
import test from 'node:test';
import { lastOnline } from '../resources/js/lib/friend-activity.ts';

void test('last seen advances from minutes to hours and days at the correct boundaries', () => {
    const active = 1700000000;
    for (const [minutes, expected] of [
        [8, '8 min'],
        [59, '59 min'],
        [60, '1 hour'],
        [1439, '23 hours'],
        [1440, '1 day'],
        [2880, '2 days'],
    ]) {
        assert.equal(
            lastOnline(active, active + minutes * 60),
            'Last online ' + expected + ' ago',
        );
    }
});
