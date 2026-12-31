import assert from 'node:assert/strict';
import test from 'node:test';
import {
    playbackTime,
    setAudioPlayback,
    setListenerVolume,
} from '../resources/js/lib/audio-controls.ts';

test('opening the disk resumes only paused audio and closing it pauses only playing audio', async () => {
    const calls = [];
    const player = {
        paused: false,
        currentTime: 9,
        play() {
            calls.push('play');
            this.paused = false;
        },
        pause() {
            calls.push('pause');
            this.paused = true;
        },
    };
    await setAudioPlayback(player, true);
    assert.deepEqual(calls, []);
    await setAudioPlayback(player, false);
    await setAudioPlayback(player, false);
    await setAudioPlayback(player, true);
    assert.deepEqual(calls, ['pause', 'play']);
    assert.equal(player.currentTime, 9);
});

test('volume adjustments unmute the listener without changing the saved soundtrack', () => {
    const song = { volume: 35 };
    const player = { volume: song.volume / 100, muted: true };
    setListenerVolume(player, 72);
    assert.equal(player.volume, 0.72);
    assert.equal(player.muted, false);
    assert.equal(song.volume, 35);
});

test('compact playback time supports missing metadata and long tracks', () => {
    assert.equal(playbackTime(NaN), '0:00');
    assert.equal(playbackTime(Infinity), '0:00');
    assert.equal(playbackTime(65.9), '1:05');
    assert.equal(playbackTime(3600), '60:00');
});
