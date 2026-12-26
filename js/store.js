// localStorage wrapper. Every read/write is in try/catch: storage can be
// blocked (private mode, full disk) and must never crash the app.
import { nfc, norm } from './vi.js';
import { changed } from './sync.js';

const LEGACY_BANK = 'vd.bank.v1';
const KEYS = {
  bank: 'vd.bank.v2',
  progress: 'vd.progress.v1',
  settings: 'vd.settings.v1',
  saved: 'vd.saved.v1',
};

export const REGIONS = ['all', 'north', 'central', 'south'];
export const GRADE_MODES = ['strict', 'tone-lenient', 'ignore-marks'];

// What counts as a day's work, in the order shown on Today.
export const DAILY = ['words', 'lesson', 'practice', 'writing'];
const freshDaily = (date) => ({ date, ...Object.fromEntries(DAILY.map((k) => [k, false])) });

const DEFAULT_SETTINGS = { gradeMode: 'strict', showEnglish: true, toneColours: false, sound: true, storyEnglish: false };
const emptyProgress = () => ({
  lessons: {},
  units: {}, // module tests: { [unit n]: { bestScore, lastScore, lastDone } }
  days: [],
  daily: freshDaily(''),
  log: {}, // { [date]: how many of the day's activities I ticked }, for the calendar
  words: { day: null, seen: {} }, // see words.js; seen: { [word]: { first, last, right, wrong } }
  types: {}, // answers per question type: { [type]: { right, total } }
  stories: {}, // stories read to the end: { [id]: { times, last } }
});

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    const val = JSON.parse(raw);
    return val ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    changed(key);
    return true;
  } catch {
    return false;
  }
}

// ---------- Settings ----------

export function getSettings() {
  const s = { ...DEFAULT_SETTINGS, ...read(KEYS.settings, {}) };
  if (!GRADE_MODES.includes(s.gradeMode)) s.gradeMode = 'strict';
  return s;
}

export function setSettings(patch) {
  return write(KEYS.settings, { ...getSettings(), ...patch });
}

// ---------- Progress ----------

export function getProgress() {
  const p = read(KEYS.progress, null);
  if (!p || typeof p !== 'object') return emptyProgress();
  const full = { ...emptyProgress(), ...p };
  full.words = { ...emptyProgress().words, ...p.words };
  return full;
}

export function saveProgress(p) {
  return write(KEYS.progress, p);
}

export function resetProgress() {
  return write(KEYS.progress, emptyProgress());
}

// Local-time date as YYYY-MM-DD (toISOString would give UTC, which is wrong at night in Da Nang).
export function today(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(dateStr, n) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return today(new Date(y, m - 1, d + n));
}

// Today's checklist. If the stored one is from another day, it starts fresh.
export function getDaily() {
  const p = getProgress();
  const t = today();
  if (p.daily?.date !== t) {
    p.daily = freshDaily(t);
    saveProgress(p);
  }
  return p.daily;
}

// Tick (or untick) one of today's activities. Ticking also marks today active.
export function setDaily(kind, value = true) {
  const p = getProgress();
  const t = today();
  if (p.daily?.date !== t) p.daily = freshDaily(t);
  p.daily[kind] = !!value;
  const ticked = DAILY.filter((k) => p.daily[k]).length;
  const days = new Set(p.days);
  if (value) days.add(t);
  else if (!ticked && !Object.values(p.stories).some((s) => s.last === t)) days.delete(t);
  p.days = [...days].sort();
  p.log = { ...p.log, [t]: ticked };
  if (!ticked) delete p.log[t];
  return saveProgress(p);
}

export function recordLesson(id, score) {
  const p = getProgress();
  const prev = p.lessons[id];
  p.lessons[id] = {
    done: true,
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    lastDone: today(),
  };
  saveProgress(p);
  return setDaily('lesson', true);
}

// Count answers per question type, for the accuracy chart. results: [{ item, correct }]
export function recordAnswers(results) {
  if (!results.length) return true;
  const p = getProgress();
  for (const { item, correct } of results) {
    const t = p.types[item.type] ?? { right: 0, total: 0 };
    p.types[item.type] = { right: t.right + (correct ? 1 : 0), total: t.total + 1 };
  }
  return saveProgress(p);
}

// Finish today's words. perWord: { [word]: { right, wrong } }
export function recordWords(perWord, score) {
  const p = getProgress();
  const t = today();
  for (const [id, { right, wrong }] of Object.entries(perWord)) {
    const s = p.words.seen[id] ?? { first: t, right: 0, wrong: 0 };
    p.words.seen[id] = { first: s.first, last: t, right: s.right + right, wrong: s.wrong + wrong };
  }
  if (p.words.day?.date === t) p.words.day.score = Math.max(p.words.day.score ?? 0, score);
  saveProgress(p);
  return setDaily('words', true);
}

// One flashcard answer for a daily word.
export function recordCard(id, ok) {
  const p = getProgress();
  const t = today();
  const s = p.words.seen[id] ?? { first: t, right: 0, wrong: 0 };
  p.words.seen[id] = { first: s.first, last: t, right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) };
  return saveProgress(p);
}

// A story read to the end. It counts as an active day, but isn't on the checklist.
export function recordStory(id) {
  const p = getProgress();
  const t = today();
  p.stories = { ...p.stories, [id]: { times: (p.stories[id]?.times ?? 0) + 1, last: t } };
  p.days = [...new Set([...p.days, t])].sort();
  return saveProgress(p);
}

// A module test counts as passed at this score or better.
export const TEST_PASS = 0.8;

export function recordUnitTest(n, score) {
  const p = getProgress();
  const prev = p.units?.[n];
  p.units = { ...p.units, [n]: { bestScore: Math.max(prev?.bestScore ?? 0, score), lastScore: score, lastDone: today() } };
  saveProgress(p);
  return setDaily('practice', true);
}

// Consecutive active days ending today (or yesterday, so the streak isn't
// "broken" in the morning before you've done anything).
export function streak(days, t = today()) {
  const set = new Set(days);
  let d = set.has(t) ? t : addDays(t, -1);
  let n = 0;
  while (set.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function longestStreak(days) {
  const sorted = [...new Set(days)].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

// ---------- Bank ----------
// An entry is one free-text note: { id, text, shaky, added, updated }.
// v1 entries had separate vi/en/note/tags/region/source fields; they're
// converted to text on first read (the v1 key is left untouched as a backup).

export function getBank() {
  let b = read(KEYS.bank, null);
  if (b == null) {
    const old = read(LEGACY_BANK, null);
    if (Array.isArray(old) && old.length) {
      b = old.map(cleanEntry).filter(Boolean);
      saveBank(b);
    }
  }
  return Array.isArray(b) ? b : [];
}

// Split a note into a front (the Vietnamese) and back (the meaning):
// either side of " = " or " - " on the first line, or else first line vs the rest.
export function splitNote(text) {
  const t = nfc(text).trim();
  const nl = t.indexOf('\n');
  const first = nl < 0 ? t : t.slice(0, nl);
  const m = first.match(/^(.+?)\s+[=–—-]\s+(.+)$/);
  if (m) return { front: m[1].trim(), back: (m[2] + (nl < 0 ? '' : t.slice(nl))).trim() };
  if (nl > 0) return { front: first.trim(), back: t.slice(nl + 1).trim() };
  return { front: t, back: '' };
}

function saveBank(bank) {
  return write(KEYS.bank, bank);
}

function newId(bank) {
  const taken = new Set(bank.map((e) => e.id));
  let t = Date.now();
  while (taken.has('b_' + t)) t++;
  return 'b_' + t;
}

// Turn any input (a new-style entry or an old vi/en one) into a valid entry, or null if empty.
export function cleanEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = typeof raw.text === 'string'
    ? nfc(raw.text).trim()
    : [raw.vi && raw.en ? `${raw.vi} = ${raw.en}` : raw.vi || raw.en, raw.note]
        .map((s) => nfc(s).trim()).filter(Boolean).join('\n');
  if (!text) return null;
  const now = new Date().toISOString();
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : '',
    text,
    shaky: !!raw.shaky,
    added: typeof raw.added === 'string' ? raw.added : now,
    updated: typeof raw.updated === 'string' ? raw.updated : now,
  };
}

// Existing entry with the same front (ignoring case/spacing), other than `exceptId`.
export function findDuplicate(text, exceptId = null) {
  const k = norm(splitNote(text).front);
  return getBank().find((e) => e.id !== exceptId && norm(splitNote(e.text).front) === k) || null;
}

// Returns the saved entry, or null if empty or storage failed.
export function addEntry(text) {
  const bank = getBank();
  const entry = cleanEntry({ text, shaky: false });
  if (!entry) return null;
  entry.id = newId(bank);
  bank.push(entry);
  return saveBank(bank) ? entry : null;
}

export function updateEntry(id, patch) {
  const bank = getBank();
  const i = bank.findIndex((e) => e.id === id);
  if (i < 0) return null;
  const entry = cleanEntry({ ...bank[i], ...patch, id, added: bank[i].added, updated: null });
  if (!entry) return null;
  bank[i] = entry;
  return saveBank(bank) ? entry : null;
}

export function deleteEntry(id) {
  return saveBank(getBank().filter((e) => e.id !== id));
}

// Merge entries by id: new ids are added, existing ids skipped.
// Returns { added, skipped, invalid } or null if storage failed.
export function importBank(entries) {
  const bank = getBank();
  const ids = new Set(bank.map((e) => e.id));
  let added = 0, skipped = 0, invalid = 0;
  for (const raw of Array.isArray(entries) ? entries : []) {
    const entry = cleanEntry(raw);
    if (!entry) { invalid++; continue; }
    if (!entry.id) entry.id = newId(bank);
    if (ids.has(entry.id)) { skipped++; continue; }
    ids.add(entry.id);
    bank.push(entry);
    added++;
  }
  if (added && !saveBank(bank)) return null;
  return { added, skipped, invalid };
}

// ---------- Export / import of everything ----------

// ---------- My test: questions I've starred ----------
// Each entry: { key, item, from, added }. `item` is the exercise exactly as it
// was shown, so it can be run again later; `key` identifies it for de-duping.

export const itemKey = (item) => JSON.stringify(item);

export function getSaved() {
  const s = read(KEYS.saved, []);
  return Array.isArray(s) ? s.filter((e) => e && e.item && typeof e.key === 'string') : [];
}

export function isSaved(item) {
  const k = itemKey(item);
  return getSaved().some((e) => e.key === k);
}

// Add if missing, remove if present. Returns true if it's now saved (null if storage failed).
export function toggleSaved(item, from = '') {
  const k = itemKey(item);
  const saved = getSaved();
  const i = saved.findIndex((e) => e.key === k);
  if (i >= 0) saved.splice(i, 1);
  else saved.push({ key: k, item, from, added: new Date().toISOString() });
  return write(KEYS.saved, saved) ? i < 0 : null;
}

export function removeSaved(key) {
  return write(KEYS.saved, getSaved().filter((e) => e.key !== key));
}

function importSaved(entries) {
  const saved = getSaved();
  const keys = new Set(saved.map((e) => e.key));
  for (const e of Array.isArray(entries) ? entries : []) {
    if (!e?.item || typeof e.item.type !== 'string') continue;
    const k = itemKey(e.item);
    if (keys.has(k)) continue;
    keys.add(k);
    saved.push({ key: k, item: e.item, from: String(e.from ?? ''), added: typeof e.added === 'string' ? e.added : new Date().toISOString() });
  }
  return write(KEYS.saved, saved);
}

export function exportAll() {
  return {
    app: 'tieng-viet-daily',
    version: 1,
    exported: new Date().toISOString(),
    bank: getBank(),
    saved: getSaved(),
    progress: getProgress(),
    settings: getSettings(),
  };
}

// Accepts a full export, { bank: [...] }, or a bare array of entries.
// The bank and My test are always merged; progress/settings are replaced only if asked.
export function importAll(data, { replaceOthers = false } = {}) {
  const entries = Array.isArray(data) ? data : data?.bank;
  if (!Array.isArray(entries)) throw new Error('No bank entries found in this file.');
  const result = importBank(entries);
  if (!result) throw new Error('Could not save. Browser storage may be full or blocked.');
  if (!Array.isArray(data) && Array.isArray(data.saved)) importSaved(data.saved);
  if (replaceOthers && !Array.isArray(data)) {
    if (data.progress && typeof data.progress === 'object') saveProgress({ ...emptyProgress(), ...data.progress });
    if (data.settings && typeof data.settings === 'object') setSettings(data.settings);
  }
  return result;
}

// True if the file has progress or settings that could be imported.
export function hasExtras(data) {
  return !Array.isArray(data) && !!(data?.progress || data?.settings);
}

// Quick check that storage works at all, for a warning banner.
export function storageWorks() {
  try {
    const k = 'vd.test';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}
