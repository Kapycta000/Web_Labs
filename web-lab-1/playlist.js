const players = document.querySelectorAll('.track audio');

for (const player of players) {
  const track = player.closest('.track');

  player.addEventListener('play', () => {
    for (const other of players) {
      if (other !== player) other.pause();
    }
    track.classList.add('track_is-playing');
  });

  player.addEventListener('pause', () => track.classList.remove('track_is-playing'));
  player.addEventListener('ended', () => track.classList.remove('track_is-playing'));
}
