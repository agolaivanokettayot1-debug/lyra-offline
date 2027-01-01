const $ = (id) => document.getElementById(id);

const els = {
  sourceInfo: $('sourceInfo'),
  addFiles: $('addFiles'),
  fileInput: $('fileInput'),
  art: $('art'),
  title: $('title'),
  artist: $('artist'),
  cur: $('cur'),
  dur: $('dur'),
  seek: $('seek'),
  play: $('play'),
  prev: $('prev'),
  next: $('next'),
  shuffle: $('shuffle'),
  repeat: $('repeat'),
};

const audio = new Audio();
audio.preload = 'metadata';

let tracks = [];             // { title, url }
let index = -1;
let isShuffle = false;
let isRepeat = false;

/* ---------- Helpers ---------- */

function fmt(seconds) {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function setPlayingUI(playing) {
  els.play.textContent = playing ? '❚❚' : '▶';
  els.art.classList.toggle('playing', playing);
}

function setTrackInfo(title, artist) {
  els.title.textContent = title;
  els.artist.textContent = artist;
}

function updateSourceInfo() {
  els.sourceInfo.textContent = tracks.length
    ? `Local Music • ${tracks.length} track${tracks.length === 1 ? '' : 's'}`
    : 'Local Music • Add files to begin';
}

/* ---------- Adding files ---------- */

els.addFiles.onclick = () => els.fileInput.click();

els.fileInput.onchange = () => {
  const added = [...els.fileInput.files].map((file) => ({
    title: file.name.replace(/\.[^.]+$/, ''),
    url: URL.createObjectURL(file),
  }));
  tracks = tracks.concat(added);
  els.fileInput.value = '';
  updateSourceInfo();
  if (index < 0 && tracks.length) loadTrack(0, false);
};

/* ---------- Playback ---------- */

function loadTrack(i, autoplay = true) {
  if (i < 0 || i >= tracks.length) return;

  index = i;
  const track = tracks[i];
  audio.src = track.url;
  setTrackInfo(track.title, 'Local file');
  updateMediaSession(track);

  if (autoplay) {
    audio.play().catch(() => setPlayingUI(false));
  } else {
    setPlayingUI(false);
  }
}

function nextTrack() {
  if (!tracks.length) return;
  if (isShuffle && tracks.length > 1) {
    let r;
    do { r = Math.floor(Math.random() * tracks.length); } while (r === index);
    loadTrack(r);
  } else if (index < tracks.length - 1) {
    loadTrack(index + 1);
  } else {
    loadTrack(0);
  }
}

function prevTrack() {
  if (!tracks.length) return;
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
  } else {
    loadTrack(index > 0 ? index - 1 : tracks.length - 1);
  }
}

audio.onplay = () => setPlayingUI(true);
audio.onpause = () => setPlayingUI(false);
audio.onended = () => {
  if (isRepeat) {
    audio.currentTime = 0;
    audio.play();
  } else {
    nextTrack();
  }
};

els.play.onclick = () => {
  if (index < 0) {
    if (tracks.length) loadTrack(0);
    return;
  }
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
};

els.next.onclick = nextTrack;
els.prev.onclick = prevTrack;

els.shuffle.onclick = () => {
  isShuffle = !isShuffle;
  els.shuffle.setAttribute('aria-pressed', String(isShuffle));
};

els.repeat.onclick = () => {
  isRepeat = !isRepeat;
  els.repeat.setAttribute('aria-pressed', String(isRepeat));
};

/* Seek bar */
els.seek.addEventListener('input', () => {
  if (isFinite(audio.duration)) {
    audio.currentTime = (els.seek.value / 1000) * audio.duration;
  }
});

/* Progress display */
setInterval(() => {
  const current = audio.currentTime;
  const duration = audio.duration;
  els.cur.textContent = fmt(current);
  els.dur.textContent = fmt(duration);
  els.seek.value = duration ? (current / duration) * 1000 : 0;
}, 500);

/* ---------- Media keys and OS controls ---------- */

function updateMediaSession(track) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: track.title,
    artist: 'Lyra',
    album: 'Local',
  });
  navigator.mediaSession.setActionHandler('play', () => audio.play());
  navigator.mediaSession.setActionHandler('pause', () => audio.pause());
  navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
  navigator.mediaSession.setActionHandler('nexttrack', nextTrack);
}

/* ---------- Init ---------- */

updateSourceInfo();
