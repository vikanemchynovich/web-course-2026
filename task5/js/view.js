import { PHASE, state } from './model.js';

const PAD_FREQUENCIES = [415.3, 310.0, 252.0, 209.0];   // частоты классического Simon
let audioContext = null;

export const elements = {
  board: document.getElementById('board'),
  pads: document.querySelectorAll('.pad'),
  start: document.getElementById('start'),
  level: document.getElementById('level'),
  levelStat: document.getElementById('level-stat'),
  bestStat: document.getElementById('best-stat'),
  status: document.getElementById('status'),
  progress: document.getElementById('progress'),
  soundToggle: document.getElementById('sound-toggle'),
};

export function getAudioContext() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
}

function playTone(frequency, durationMs, type = 'triangle', volume = 0.22) {
  if (!state.soundOn) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const end = now + durationMs / 1000;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(end + 0.05);
  } catch (error) {
    // Звук — необязательное украшение: если браузер не дал его воспроизвести, игра продолжается
  }
}

export function playPadTone(pad, durationMs) {
  playTone(PAD_FREQUENCIES[pad], durationMs);
}

export function playErrorTone() {
  playTone(110, 450, 'sawtooth', 0.18);
}

/** Точки под полем: сколько шагов в раунде и какой сейчас показывается или вводится */
function createProgressDot(_, index) {
  const dot = document.createElement('li');
  dot.className = 'progress__dot';
  const { phase, showIndex, playerIndex } = state;

  if (phase === PHASE.SHOWING && index === showIndex) dot.classList.add('is-current');
  if ((phase === PHASE.INPUT || phase === PHASE.PAUSE) && index < playerIndex) dot.classList.add('is-done');
  if (phase === PHASE.INPUT && index === playerIndex) dot.classList.add('is-current');
  if (phase === PHASE.OVER && index < playerIndex) dot.classList.add('is-done');
  if (phase === PHASE.OVER && index === playerIndex) dot.classList.add('is-failed');
  return dot;
}

export function render() {
  const { phase, sequence, litPad, best, soundOn, message } = state;
  const level = sequence.length;
  const canPress = phase === PHASE.INPUT;

  elements.pads.forEach((pad, index) => {
    pad.classList.toggle('active', litPad === index);
    pad.setAttribute('aria-disabled', String(!canPress));
  });

  elements.board.classList.toggle('is-input', canPress);
  elements.board.classList.toggle('is-over', phase === PHASE.OVER);
  elements.board.classList.toggle('is-showing', phase === PHASE.SHOWING);

  elements.level.textContent = String(level);
  elements.levelStat.textContent = String(level);
  elements.bestStat.textContent = String(best);
  elements.start.textContent = phase === PHASE.IDLE || phase === PHASE.OVER ? 'Старт' : 'Заново';

  elements.status.textContent = message;
  elements.status.classList.toggle('status--over', phase === PHASE.OVER);

  elements.progress.replaceChildren(...Array.from({ length: level }, createProgressDot));

  elements.soundToggle.textContent = soundOn ? 'Звук: вкл' : 'Звук: выкл';
  elements.soundToggle.setAttribute('aria-pressed', String(soundOn));
}