// Builds practice exercises from the daily words, completed lessons or my bank.
// Types: quiz, tone, gap, translate, mixed. Writing prompts are built separately.
import { shuffle } from './ui.js';
import { syllables, wordKey, toneOf, norm } from './vi.js';
import { lessonTexts } from './content.js';
import { splitNote } from './store.js';
import { findWord } from './words.js';

const pickN = (arr, n) => shuffle(arr).slice(0, n);

// Remove duplicates by a key function.
function uniqueBy(arr, key) {
  const seen = new Set();
  return arr.filter((x) => {
    const k = key(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// ---------- Tone items from any Vietnamese text ----------
function toneItems(texts, n) {
  const words = uniqueBy(texts.flatMap(syllables).map(wordKey).filter((w) => w && /\p{L}/u.test(w)), (w) => w);
  if (words.length < 3) return [];
  const items = [];
  for (const w of pickN(words, n)) {
    const t = toneOf(w);
    const others = uniqueBy(words.filter((x) => toneOf(x) !== t), toneOf); // one word per other tone
    // Every other item: "which word has tone X?" when there are distractors.
    if (items.length % 2 === 1 && others.length >= 2) {
      items.push({ type: 'tone', ask: 'pick-the-word', tone: t, options: shuffle([w, ...pickN(others, 2)]) });
    } else {
      items.push({ type: 'tone', ask: 'name-the-tone', word: w });
    }
  }
  return items;
}

// ---------- Rounds of matching: five short pairs at a time ----------
// pairs: [[vi, en], …]. n counts pairs, so 10 is two rounds (when there are enough).
const isShort = ([vi, en]) => vi && en && [...vi].length <= 26 && en.length <= 30; // fits a small phone
export function matchItems(pairs, n) {
  const short = pairs.filter(isShort);
  const pool = shuffle(uniqueBy(uniqueBy(short, (p) => norm(p[0])), (p) => norm(p[1]))).slice(0, n);
  const rounds = [];
  for (let i = 0; i < pool.length; i += 5) rounds.push(pool.slice(i, i + 5));
  // A last round of one or two isn't a game: leave it out.
  return rounds.filter((r) => r.length >= 3).map((r) => ({ type: 'match', pairs: r }));
}

// ---------- Gap items: blank one word of a sentence ----------
function gapFrom(vi, en) {
  const parts = syllables(vi);
  if (parts.length < 2) return null;
  const candidates = parts.map((p, i) => [i, wordKey(p)]).filter(([, w]) => w);
  if (!candidates.length) return null;
  const [i] = candidates[Math.floor(Math.random() * candidates.length)];
  // Split "đấy?" into lead punctuation / word / trailing punctuation, and keep the punctuation.
  const [, lead, answer, trail] = parts[i].match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u);
  const blanked = parts.map((p, j) => (j === i ? `${lead}___${trail}` : p));
  return { type: 'gap', text: blanked.join(' '), en, answers: [answer] };
}

// ---------- From lessons ----------
function lessonPairs(lessons) {
  // Vietnamese/English pairs I can be tested on.
  return uniqueBy(lessons.flatMap((l) => [
    ...l.phrases.map((p) => ({ vi: p.vi, en: p.en })),
    ...l.dialogue.lines.map((d) => ({ vi: d.vi, en: d.en })),
    ...l.grammar.examples.map((g) => ({ vi: g.vi, en: g.en })),
  ]), (p) => norm(p.vi));
}

export function fromLessons(lessons, type, n = 5) {
  if (!lessons.length) return [];
  const exercises = lessons.flatMap((l) => l.exercises);
  const pairs = lessonPairs(lessons);
  switch (type) {
    case 'quiz':
      return pickN(exercises.filter((e) => ['choose', 'match', 'reorder', 'tone'].includes(e.type)), n);
    case 'tone':
      return toneItems(lessons.flatMap(lessonTexts), n);
    case 'match':
      return matchItems(lessons.flatMap((l) => l.phrases).map((p) => [p.vi, p.en]), n);
    case 'gap':
      return pickN([
        ...exercises.filter((e) => e.type === 'gap'),
        ...pairs.map((p) => gapFrom(p.vi, p.en)).filter(Boolean),
      ], n);
    case 'translate':
      return pickN([
        ...exercises.filter((e) => e.type === 'translate'),
        ...lessons.flatMap((l) => l.phrases).map((p) => ({ type: 'translate', direction: 'en-vi', prompt: p.en, answers: [p.vi] })),
      ], n);
    case 'mixed':
    default: {
      const mix = [
        ...pickN(exercises, n),
        ...toneItems(lessons.flatMap(lessonTexts), 2),
        ...pickN(pairs.map((p) => gapFrom(p.vi, p.en)).filter(Boolean), 2),
      ];
      return pickN(mix, n);
    }
  }
}

// ---------- From the bank ----------
function bankChoose(entry, bank) {
  const others = pickN(uniqueBy(bank.filter((e) => e.id !== entry.id), (e) => norm(e.en)), 2);
  if (others.length < 2) return null;
  const toEn = Math.random() < 0.5;
  const options = shuffle([entry, ...others]);
  return toEn
    ? { type: 'choose', prompt: 'What does this mean?', vi: entry.vi, options: options.map((e) => e.en), optionsLang: 'en', answer: options.indexOf(entry), why: entry.note || undefined }
    : { type: 'choose', prompt: `Which one means “${entry.en}”?`, options: options.map((e) => e.vi), answer: options.indexOf(entry), why: entry.note || undefined };
}

// Bank notes become { vi, en } pairs; only notes with a meaning part can be quizzed.
function bankPairs(bank) {
  return bank.map((e) => {
    const { front, back } = splitNote(e.text);
    return { id: e.id, vi: front, en: back, shaky: e.shaky };
  });
}

export function fromBank(rawBank, type, n = 5) {
  const all = bankPairs(rawBank);
  if (type === 'tone') return toneItems(all.map((e) => e.vi), n);
  const bank = all.filter((e) => e.en);
  if (!bank.length) return [];
  if (type === 'match') return matchItems(bank.map((e) => [e.vi, e.en]), n);
  // Shaky entries come up first.
  const ordered = [...shuffle(bank.filter((e) => e.shaky)), ...shuffle(bank.filter((e) => !e.shaky))];
  switch (type) {
    case 'quiz': {
      const items = ordered.slice(0, n).map((e) => bankChoose(e, bank)).filter(Boolean);
      const short = uniqueBy(bank, (e) => e.en).map((e) => [e.vi, e.en]).filter(isShort);
      if (short.length >= 4 && n >= 4) items.splice(n - 1, 1, { type: 'match', pairs: pickN(short, 4) });
      return items.slice(0, n);
    }
    case 'gap':
      return ordered.map((e) => gapFrom(e.vi, e.en)).filter(Boolean).slice(0, n);
    case 'translate':
      return ordered.slice(0, n).map((e) => ({ type: 'translate', direction: 'en-vi', prompt: e.en, answers: [e.vi] }));
    default:
      return pickN([...fromBank(rawBank, 'quiz', n), ...fromBank(rawBank, 'gap', 2), ...fromBank(rawBank, 'translate', 2)], n);
  }
}

// ---------- Writing prompts ----------
export function writingFromLessons(lessons) {
  const withWriting = lessons.filter((l) => l.writing);
  return withWriting.length ? withWriting[Math.floor(Math.random() * withWriting.length)].writing : null;
}

export function writingFromBank(rawBank) {
  const bank = bankPairs(rawBank);
  if (!bank.length) return null;
  const picks = [...shuffle(bank.filter((e) => e.shaky)), ...shuffle(bank.filter((e) => !e.shaky))].slice(0, 3);
  return {
    prompt: `Write 2–3 sentences using: ${picks.map((e) => e.vi).join(' · ')}`,
    model: picks.map((e) => e.vi).join(' / '),
  };
}

// ---------- From common words (words.js): every question uses one of the word's own sentences ----------

// The sentence split into chips, keeping a word like "cà phê" in one piece.
function chips(sentence, word) {
  const parts = syllables(sentence);
  const at = findWord(sentence, word);
  if (at) parts.splice(at[0], at[1], parts.slice(at[0], at[0] + at[1]).join(' '));
  // A capital would give away the first chip (but keep names: "Đà Nẵng", "Tết").
  const name = /^\p{Lu}/u;
  if (parts[0] !== 'Tết' && !(parts[1] && name.test(parts[1])) && !/ \p{Lu}/u.test(parts[0])) {
    parts[0] = parts[0].charAt(0).toLocaleLowerCase('vi') + parts[0].slice(1);
  }
  return parts;
}

export function wordGap(w, s) {
  const at = findWord(s.vi, w.vi);
  if (!at) return null;
  const parts = syllables(s.vi);
  const found = parts.slice(at[0], at[0] + at[1]).join(' ');
  const [, lead, answer, trail] = found.match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u);
  parts.splice(at[0], at[1], `${lead}___${trail}`);
  return parts.length > 1 ? { type: 'gap', text: parts.join(' '), en: s.en, answers: [answer], hint: w.en } : null;
}

export function wordReorder(w, s) {
  const words = chips(s.vi, w.vi);
  return words.length >= 3 && words.length <= 9 ? { type: 'reorder', en: s.en, words } : null;
}

// free: there's usually more than one natural way to say it, so I can overrule the grade.
const wordTranslate = (w, s) => ({ type: 'translate', direction: 'en-vi', prompt: s.en, answers: [s.vi], free: true });

function wordChoose(w, s, pool) {
  const wrong = pickN(uniqueBy(pool.filter((x) => x !== w).map((x) => pickN(x.sentences, 1)[0].en).filter((en) => en !== s.en), (en) => en), 2);
  if (wrong.length < 2) return null;
  const options = shuffle([s.en, ...wrong]);
  return { type: 'choose', prompt: 'What does this mean?', vi: s.vi, options, optionsLang: 'en', answer: options.indexOf(s.en) };
}

const wordMatch = (words) => ({ type: 'match', pairs: words.map((w) => [w.vi, w.en]) });

const BUILD = { choose: wordChoose, gap: wordGap, reorder: wordReorder, translate: wordTranslate };

// The daily session. Each word comes up twice, in two different sentences:
// first to recognise it, then to use it. Returns { items, wordOf: Map(item → word) }.
export function dailySet(five) {
  const wordOf = new Map();
  const make = (types, w, s) => {
    for (const t of types) {
      const item = BUILD[t](w, s, five);
      if (item) { wordOf.set(item, w); return item; }
    }
    return null;
  };
  const words = shuffle(five);
  const first = [['choose'], ['gap'], ['choose'], ['gap'], ['choose']];
  const second = [['gap'], ['reorder', 'gap'], ['reorder', 'gap'], ['translate'], ['gap']];
  const items = [
    wordMatch(five),
    ...words.map((w, i) => make(first[i % 5], w, w.sentences[0])),
    ...toneItems(five.map((w) => w.vi), 1),
    // Same words in a different order, with their other sentence.
    ...shuffle(words.map((w, i) => make(second[i % 5], w, w.sentences[1]))),
  ].filter(Boolean);
  return { items, wordOf };
}

// Practice page: questions from any set of words (today's five, or all I've met).
export function fromWords(words, type, n = 5) {
  if (!words.length) return [];
  if (type === 'tone') return toneItems(words.map((w) => w.vi), n);
  if (type === 'match') return matchItems(words.map((w) => [w.vi, w.en]), n);
  const build = { quiz: ['choose', 'reorder'], gap: ['gap'], translate: ['translate'] }[type] ?? ['choose', 'gap', 'reorder', 'translate'];
  const pairs = shuffle(words.flatMap((w) => w.sentences.map((s) => [w, s])));
  const items = [];
  for (const [w, s] of pairs) {
    if (items.length >= n) break;
    // With only one or two words there's nothing to choose between, so fall back to a gap.
    const item = BUILD[build[items.length % build.length]](w, s, words) ?? wordGap(w, s);
    if (item) items.push(item);
  }
  if (type === 'quiz' && n >= 5 && words.length >= 4) items.splice(items.length - 1, 1, wordMatch(pickN(uniqueBy(words, (w) => w.en), 5))); // ends on a round of matching
  return items;
}

export function writingFromWords(words) {
  const three = pickN(words, 3);
  if (!three.length) return null;
  return {
    prompt: `Write 2–3 sentences about your day using: ${three.map((w) => w.vi).join(', ')}`,
    model: three.map((w) => w.sentences[1].vi).join('\n'),
    hint: three.map((w) => `${w.vi} = ${w.en}`).join(', '),
  };
}
