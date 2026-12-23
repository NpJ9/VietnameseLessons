// The 500 common words behind "5 daily words", and which painting suits a phrase.
// Source: data/words.txt, one word per line:
//   word | English | painting | sentence = English | sentence = English
// A word's id is the word itself.
import { nfc, wordKey } from './vi.js';
import { getProgress, saveProgress, today } from './store.js';
import { shuffle } from './ui.js';

let listPromise = null;

export function parseWords(text) {
  const words = [];
  let theme = '';
  for (const raw of nfc(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#')) { theme = line.slice(1).trim(); continue; }
    const [vi, en, art, ...sents] = line.split('|').map((s) => s.trim());
    words.push({
      vi, en, art, theme,
      sentences: sents.map((s) => {
        const [v, e] = s.split(' = ');
        return { vi: v.trim(), en: (e ?? '').trim() };
      }),
    });
  }
  return words;
}

export function loadWords() {
  listPromise ||= fetch('data/words.txt', { cache: 'no-cache' })
    .then((res) => {
      if (!res.ok) throw new Error(`data/words.txt (${res.status})`);
      return res.text();
    })
    .then(parseWords)
    .catch((err) => { listPromise = null; throw err; });
  return listPromise;
}

export const artURL = (art, thumb = false) => `img/${thumb ? 'thumb/' : ''}${art}.webp`;

// Where a word (one or more syllables) sits in a sentence: [first syllable, count], or null.
export function findWord(sentence, word) {
  const s = nfc(sentence).split(/\s+/).map(wordKey);
  const w = nfc(word).split(/\s+/).map(wordKey);
  for (let i = 0; i + w.length <= s.length; i++) {
    if (w.every((x, j) => s[i + j] === x)) return [i, w.length];
  }
  return null;
}

// ---------- Today's five ----------

export const PER_DAY = 5;

// Random, but words I haven't met come first, then the ones I met longest ago.
// Avoids two words with the same painting or the same English where it can.
export function pickWords(words, seen = {}, exclude = [], n = PER_DAY) {
  const skip = new Set(exclude);
  const pool = words.filter((w) => !skip.has(w.vi));
  const order = [
    ...shuffle(pool.filter((w) => !seen[w.vi])),
    ...shuffle(pool.filter((w) => seen[w.vi])).sort((a, b) => (seen[a.vi].last < seen[b.vi].last ? -1 : seen[a.vi].last > seen[b.vi].last ? 1 : 0)),
  ];
  const picked = [];
  for (const strict of [true, false]) {
    for (const w of order) {
      if (picked.length >= n) return picked;
      if (picked.includes(w)) continue;
      if (strict && picked.some((p) => p.art === w.art || p.en === w.en)) continue;
      picked.push(w);
    }
  }
  return picked;
}

// { date, ids, score } for today. Draws five new ones if it's a new day.
export function getDay(words, { redraw = false } = {}) {
  const p = getProgress();
  const t = today();
  const known = new Set(words.map((w) => w.vi));
  const old = p.words.day;
  const ok = old?.date === t && old.ids?.length === PER_DAY && old.ids.every((id) => known.has(id));
  if (ok && !redraw) return old;
  const day = {
    date: t,
    ids: pickWords(words, p.words.seen, redraw ? old?.ids : []).map((w) => w.vi),
    score: null,
  };
  p.words = { ...p.words, day };
  saveProgress(p);
  return day;
}

export const wordsOf = (words, ids) => ids.map((id) => words.find((w) => w.vi === id)).filter(Boolean);

// Words I've met, newest first: [{ word, first, last, right, wrong }]
export function metWords(words, progress = getProgress()) {
  return words
    .filter((w) => progress.words.seen[w.vi])
    .map((w) => ({ word: w, ...progress.words.seen[w.vi] }))
    .sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : 0));
}

// Met words I still get wrong at least a quarter of the time, worst first.
export function shakyWords(met) {
  const rate = (m) => m.right / (m.right + m.wrong);
  return met.filter((m) => m.wrong > 0 && rate(m) < 0.75).sort((a, b) => rate(a) - rate(b) || b.wrong - a.wrong);
}

// ---------- A painting for any phrase ----------

// These themes say little about what a sentence is about, so they only win if nothing else does.
const VAGUE = new Set(['Small words', 'People', 'Numbers and money']);
const VAGUE_WORDS = new Set(['là', 'có', 'ở', 'đi', 'cho', 'làm', 'được', 'đã', 'đang', 'sẽ', 'rồi', 'chưa', 'phải', 'nên', 'muốn', 'từ', 'đây', 'đâu', 'hay', 'ra', 'vào', 'lên', 'về', 'mới', 'vừa', 'bài', 'để', 'bị', 'lấy', 'bỏ', 'qua', 'sao', 'còn', 'trong', 'trên']);
const vague = (w) => VAGUE.has(w.theme) || VAGUE_WORDS.has(w.vi);

// The painting for the most telling common word in a phrase, or `fallback`.
export function artFor(text, words, fallback) {
  let best = null;
  for (const w of words) {
    if (vague(w) || !findWord(text, w.vi)) continue;
    if (!best || w.vi.length > best.vi.length) best = w;
  }
  return best?.art ?? fallback;
}

// One painting per unit, in course order.
const UNIT_ART = ['ink-birds', 'jiangnan-gate', 'jiangnan-house', 'watercolour-pho', 'watercolour-market', 'cyanotype-clock',
  'ink-path', 'watercolour-flowers', 'watercolour-tea', 'cyanotype-phone', 'watercolour-sea'];
export const unitArt = (n) => UNIT_ART[n] ?? 'ink-mountain';
