export function playbackTime(seconds: number) {
    const total = Number.isFinite(seconds)
        ? Math.max(0, Math.floor(seconds))
        : 0;
    const minutes = Math.floor(total / 60);
    return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

export function setAudioPlayback(player: HTMLAudioElement, play: boolean) {
    if (play === !player.paused) return;
    if (play) return player.play();
    player.pause();
}

export function setListenerVolume(player: HTMLAudioElement, percent: number) {
    player.volume = Math.min(100, Math.max(0, percent)) / 100;
    player.muted = false;
}
