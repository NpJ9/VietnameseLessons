// Sound effects: soft sine-wave chords through a reverb, made on the fly (no audio files).
// Everything is in D major, so sounds that overlap still fit together.
//   play('right')      play('step', 3)      playTone('sắc')
import { getSettings } from './store.js';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83]; // D E F♯ A B …

// notes: [midi, start (s)]; level: loudness of each note; len: seconds to fade; attack: seconds to swell
const SOUNDS = {
  tap: () => ({ notes: [[74, 0], [81, 0]], level: 0.05, len: 0.3 }),
  nav: (i = 0) => ({ notes: [[SCALE[i % 6], 0], [SCALE[i % 6] + 12, 0.02]], level: 0.08, len: 0.55 }),
  next: () => ({ notes: [[69, 0], [74, 0.04]], level: 0.06, len: 0.4 }),
  back: () => ({ notes: [[74, 0], [69, 0.04]], level: 0.06, len: 0.4 }),
  flip: () => ({ notes: [[69, 0], [74, 0.05], [76, 0.1]], level: 0.08, len: 0.6 }),
  unflip: () => ({ notes: [[76, 0], [74, 0.05], [69, 0.1]], level: 0.07, len: 0.5 }),
  step: (n = 0) => ({ notes: [[SCALE[Math.min(n, 9)], 0], [SCALE[Math.min(n, 9)] + 12, 0.02]], level: 0.09, len: 0.7 }),
  miss: () => ({ notes: [[59, 0], [64, 0.03]], level: 0.09, len: 0.4, attack: 0.03 }),
  right: () => ({ notes: [[62, 0], [69, 0.05], [74, 0.1], [78, 0.15], [81, 0.2]], level: 0.09, len: 1.2 }),
  wrong: () => ({ notes: [[66, 0], [62, 0.08], [59, 0.16]], level: 0.1, len: 1, attack: 0.04 }),
  shaky: () => ({ notes: [[64, 0], [67, 0.05], [71, 0.1]], level: 0.08, len: 0.8, attack: 0.03 }),
  save: () => ({ notes: [[69, 0], [74, 0.05], [76, 0.1], [81, 0.15]], level: 0.07, len: 1 }),
  deal: () => ({ notes: [[74, 0], [76, 0.06], [78, 0.12], [81, 0.18], [83, 0.24]], level: 0.07, len: 0.7 }),
  on: () => ({ notes: [[69, 0], [76, 0.07]], level: 0.08, len: 0.7 }),
  off: () => ({ notes: [[76, 0], [69, 0.07]], level: 0.07, len: 0.5 }),
  // Finishing: a wide Dmaj9, or a warmer Gmaj9 after a rough round.
  done: (score = 1) => (score >= 0.6
    ? { notes: [[50, 0], [57, 0.07], [62, 0.14], [66, 0.21], [73, 0.28], [76, 0.35], [81, 0.42]], level: 0.09, len: 2.6 }
    : { notes: [[55, 0], [59, 0.09], [62, 0.18], [66, 0.27], [69, 0.36]], level: 0.09, len: 2.2, attack: 0.04 }),
};
export const SOUND_NAMES = Object.keys(SOUNDS);
export const notesOf = (name) => SOUNDS[name]().notes.map((n) => n[0]);

// The six tones as pitch glides (Northern shapes): [seconds, semitones from the middle].
// `cut` is a catch in the voice: a gap in the middle (ngã) or a sudden stop (nặng).
const TONE_SHAPES = {
  ngang: { points: [[0, 0], [0.5, 0]] },
  huyền: { points: [[0, -2], [0.55, -6]] },
  sắc: { points: [[0, 0], [0.18, 0.5], [0.5, 6]] },
  hỏi: { points: [[0, -1], [0.28, -6], [0.6, 0]] },
  ngã: { points: [[0, 1], [0.18, 0], [0.24, 3], [0.52, 8]], cut: 0.2 },
  nặng: { points: [[0, -2], [0.22, -7]], stop: true },
};

// Three and a half seconds of decaying noise that gets duller as it fades: a small hall.
function impulse(ctx) {
  const n = Math.floor(ctx.sampleRate * 3.5);
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      low += (Math.random() * 2 - 1 - low) * (0.5 - 0.42 * t);
      d[i] = low * Math.min(1, i / (ctx.sampleRate * 0.012)) * (1 - t) * Math.exp(-4 * t);
    }
  }
  return buf;
}

// input → dry + reverb → limiter → speakers. Works on a live or an offline context.
export function makeRoom(ctx) {
  const input = ctx.createGain();
  input.gain.value = 1.6;
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 1.3;
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -12;
  limit.ratio.value = 8;
  input.connect(limit);
  input.connect(reverb).connect(wet).connect(limit);
  limit.connect(ctx.destination);
  return input;
}

// One note: two sines a hair apart (one each side) plus a faint octave for sparkle.
function note(ctx, out, freq, at, { level, len, attack = 0.012 }) {
  for (const [mult, cents, pan, gain] of [[1, -3, -0.35, 0.5], [1, 3, 0.35, 0.5], [2, 0, 0, 0.1]]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq * mult;
    osc.detune.value = cents;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level * gain, at + attack);
    env.gain.exponentialRampToValueAtTime(level * gain * 0.001, at + attack + len);
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    osc.connect(env).connect(side).connect(out);
    osc.start(at);
    osc.stop(at + attack + len + 0.02);
  }
}

// Put a sound on a context's timeline. Returns when it ends (without the reverb tail).
export function schedule(ctx, out, name, arg, at = ctx.currentTime) {
  const s = SOUNDS[name](arg);
  for (const [midi, start] of s.notes) note(ctx, out, hz(midi), at + start, s);
  return at + Math.max(...s.notes.map((n) => n[1])) + s.len;
}

export function scheduleTone(ctx, out, tone, at = ctx.currentTime) {
  const { points, cut, stop } = TONE_SHAPES[tone];
  const end = at + points[points.length - 1][0];
  for (const [mult, level] of [[1, 0.07], [2, 0.015]]) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.setValueAtTime(hz(60 + points[0][1]) * mult, at);
    for (const [t, semi] of points.slice(1)) osc.frequency.exponentialRampToValueAtTime(hz(60 + semi) * mult, at + t);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + 0.03);
    if (cut) {
      env.gain.setValueAtTime(level, at + cut - 0.03);
      env.gain.linearRampToValueAtTime(level * 0.08, at + cut);
      env.gain.linearRampToValueAtTime(level, at + cut + 0.05);
    }
    env.gain.setValueAtTime(level, end - (stop ? 0.02 : 0.12));
    env.gain.linearRampToValueAtTime(0, end + (stop ? 0.01 : 0.1));
    osc.connect(env).connect(out);
    osc.start(at);
    osc.stop(end + 0.15);
  }
  return end;
}

// ---------- Live playback ----------
let ctx = null;
let room = null;
let sleepTimer = 0;
let lastPlayed = 0;

async function live(put) {
  if (!getSettings().sound) return;
  lastPlayed = performance.now();
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      room = makeRoom(ctx);
    }
    if (ctx.state !== 'running') {
      const asked = performance.now();
      await ctx.resume();
      if (performance.now() - asked > 400) return; // the browser held it back; too late to make sense
    }
    const end = put(ctx, room);
    // Let the audio hardware sleep once the reverb has died away.
    clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => ctx.suspend(), (end - ctx.currentTime + 4.5) * 1000);
  } catch { /* no audio here: stay silent */ }
}

export const play = (name, arg) => live((c, out) => schedule(c, out, name, arg));
export const playTone = (tone) => TONE_SHAPES[tone] && live((c, out) => scheduleTone(c, out, tone));

// A quiet sound for every ordinary press. Anything that already made its own sound is left alone.
export function initSounds() {
  document.addEventListener('click', (e) => {
    const t = e.target.closest?.('a[href], button, summary, input, select');
    if (!t || t.type === 'submit' || performance.now() - lastPlayed < 80) return;
    if (t.matches('input[type="checkbox"]')) return play(t.checked ? 'on' : 'off');
    if (t.matches('input:not([type="radio"]), select')) return;
    const nav = [...document.querySelectorAll('[data-nav]')].indexOf(t);
    if (nav >= 0) play('nav', nav);
    else play('tap');
  });
}
