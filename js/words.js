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

// How much each theme says about a sentence: a thing or a place beats a verb, a verb beats "very".
const TELLING = {
  'Food and drink': 3, 'Home and things': 3, 'Places and travel': 3, 'Nature and weather': 3, 'Work, study, life': 3, 'Feelings and body': 3,
  Verbs: 2, Describing: 2, Time: 2, People: 1, 'Numbers and money': 1, 'Small words': 0,
};
// Words that turn up everywhere, or that usually mean something other than their picture.
const VAGUE_WORDS = new Set(['là', 'có', 'ở', 'đi', 'cho', 'làm', 'được', 'đã', 'đang', 'sẽ', 'rồi', 'chưa', 'phải', 'nên', 'muốn', 'từ', 'đây', 'đâu', 'hay', 'ra', 'vào', 'lên', 'về', 'mới', 'vừa', 'bài', 'để', 'bị', 'lấy', 'bỏ', 'qua', 'còn', 'trong', 'trên', 'dùng', 'việc', 'câu', 'đồ', 'năm', 'no', 'đá', 'chuyện', 'tập', 'quán']);
const TITLES = new Set(['người', 'bạn', 'anh', 'chị', 'em', 'con', 'cháu', 'ông', 'bà', 'cô', 'chú', 'bác', 'mình', 'mọi người', 'ai', 'họ']);
const telling = (w) => (VAGUE_WORDS.has(w.vi) ? 0.5 : w.theme === 'People' && !TITLES.has(w.vi) ? 3 : ['nóng', 'lạnh', 'mát'].includes(w.vi) ? 2 : TELLING[w.theme] ?? 1);

const plain = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/^\s*(to|a|an|the)\s+/, '').trim();
// English words that are too loose to match on ("spring onions", "right, I'm off").
const LOOSE = new Set(['like', 'right', 'well', 'spring', 'see', 'bad', 'time', 'call', 'close']);
const glosses = (w) => w.en.split(',').map(plain).filter((e) => e.length > 1);

// Paintings for things that come up in lessons and notes but aren't among the 500 words,
// and for phrases that don't mean what their words do.
const EXTRA = [
  { art: 'fly-kite', vi: ['diều'] },
  { art: 'pho', vi: ['mì', 'mì quảng', 'tô'] },
  { art: 'pay', vi: ['thanh toán'] },
  { art: 'where', vi: ['đi mô', 'mô'] },
  { art: 'draught-beer', vi: ['nhậu'] },
  { art: 'can', vi: ['không sao', 'khong sao'] },
  { art: 'surprised', vi: ['trời ơi'] },
  { art: 'phone', vi: ['mã QR'] },
  { art: 'greet', vi: ['tạm biệt'] },
  { art: 'sleep', vi: ['buồn ngủ'] },
  { art: 'travel', vi: ['nước nào'] },
  { art: 'fruit', vi: ['trái cây'] },
  { art: 'vegetables', vi: ['hành'] },
  { art: 'rice', vi: ['an com'] },
  { art: 'love', vi: ['dễ thương'] },
  { art: 'correct', vi: ['đúng rồi', 'chắc chắn'] },
  { art: 'go-home', vi: ['về trước', 'xin phép về', 'về cẩn thận'] },
];

// The painting for the most telling common word in a phrase, or `fallback`.
// With its English too, a word can also match by meaning ("two bowls of mì Quảng" → bowl).
export function artFor(text, words, fallback, en = '') {
  const extra = EXTRA.find((x) => x.vi.some((v) => findWord(text, v)));
  if (extra) return extra.art;
  const english = en.toLowerCase().replace(/\(.*?\)/g, '').split(/[^a-z]+/).filter((e) => !LOOSE.has(e)).flatMap((e) => [e, e.replace(/s$/, '')]);
  let best = null;
  let top = -1;
  for (const w of words) {
    if (w.vi === 'sao') continue; // "star" on its own, but "why" or "matter" in a sentence
    let score = findWord(text, w.vi) ? telling(w) + w.vi.length / 100 : -1;
    if (score < 0 && en && telling(w) >= 2 && glosses(w).some((g) => english.includes(g))) score = telling(w) - 0.6;
    if (score > top) { best = w; top = score; }
  }
  return best?.art ?? fallback;
}

// The painting for a whole entry: the word it is, or the word it means, else as above.
export function artForNote(front, back, words, fallback) {
  const same = (a, b) => nfc(a).toLowerCase().replace(/[.!?…]+$/, '').trim() === nfc(b).toLowerCase();
  const meanings = back.split(/[,;/]/).map(plain);
  const own = words.find((w) => same(front, w.vi)) ?? words.find((w) => meanings.includes(glosses(w)[0])) ?? words.find((w) => w.vi !== 'sao' && glosses(w).some((g) => meanings.includes(g)));
  return own?.art ?? artFor(front, words, fallback, back);
}

// Landscapes, for when there's no word to show, or when showing it would give the answer away.
export const SCENES = ['ink-mountain', 'jiangnan-lotus', 'ink-path', 'jiangnan-gate', 'ink-boat', 'jiangnan-house', 'ink-pine',
  'jiangnan-bridge', 'ink-birds', 'jiangnan-lantern', 'ink-bamboo'];

// One painting per unit, in course order.
const UNIT_ART = ['listen', 'introduce', 'meet', 'restaurant', 'market', 'arrange', 'be', 'like', 'family', 'message', 'bridge'];
export const unitArt = (n) => UNIT_ART[n] ?? 'ink-mountain';
