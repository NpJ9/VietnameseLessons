// Combines two copies of my data when both have changed since they last matched, e.g. I studied on
// the phone offline and on the laptop meanwhile. Used only by the phone apps (see sync.js).
// It never drops work: at worst, something I deleted on one of them comes back.

const later = (a, b) => ((a ?? '') > (b ?? '') ? a : b);
const best = (a, b) => Math.max(a ?? 0, b ?? 0);

// Two { id: entry } maps; pick(a, b) settles ids that are in both.
function mergeMap(a = {}, b = {}, pick) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b ?? {})) out[k] = k in out ? pick(out[k], v) : v;
  return out;
}

function mergeList(a, b, id, pick) {
  const out = new Map(a.map((e) => [e[id], e]));
  for (const e of b) out.set(e[id], out.has(e[id]) ? pick(out.get(e[id]), e) : e);
  return [...out.values()];
}

// One day's record ({ date, … }): the later day wins, and pick settles the same day.
const mergeDay = (a, b, pick) => (!a || !b ? a ?? b ?? null : a.date === b.date ? pick(a, b) : a.date > b.date ? a : b);

const answered = (s) => (s.right ?? 0) + (s.wrong ?? 0);

function mergeProgress(a, b) {
  return {
    ...b, ...a,
    lessons: mergeMap(a.lessons, b.lessons, (x, y) => ({ ...y, ...x, done: !!(x.done || y.done), bestScore: best(x.bestScore, y.bestScore), lastDone: later(x.lastDone, y.lastDone) })),
    units: mergeMap(a.units, b.units, (x, y) => ({ ...(x.lastDone >= y.lastDone ? x : y), bestScore: best(x.bestScore, y.bestScore) })),
    days: [...new Set([...(a.days ?? []), ...(b.days ?? [])])].sort(),
    daily: mergeDay(a.daily, b.daily, (x, y) => mergeMap(x, y, (p, q) => p || q)),
    log: mergeMap(a.log, b.log, best),
    stories: mergeMap(a.stories, b.stories, (x, y) => ({ times: best(x.times, y.times), last: later(x.last, y.last) })),
    // Counts can't be added up (both copies include the shared past), so the longer history wins.
    types: mergeMap(a.types, b.types, (x, y) => (x.total >= y.total ? x : y)),
    words: {
      ...b.words, ...a.words,
      // Same day, different five: keep the finished one, else the one already in the database.
      day: mergeDay(a.words?.day, b.words?.day, (x, y) => ((x.score ?? -1) > (y.score ?? -1) ? x : y)),
      seen: mergeMap(a.words?.seen, b.words?.seen, (x, y) => ({
        ...(answered(x) >= answered(y) ? x : y),
        first: x.first < y.first ? x.first : y.first,
        last: later(x.last, y.last),
      })),
    },
  };
}

const MERGE = {
  'vd.bank.v2': (a, b) => mergeList(a, b, 'id', (x, y) => (x.updated >= y.updated ? x : y)),
  'vd.saved.v1': (a, b) => mergeList(a, b, 'key', (x) => x),
  'vd.progress.v1': mergeProgress,
  'vd.settings.v1': (a, b) => ({ ...b, ...a }),
};

// mine: this device's copy. theirs: the database's.
export function merge(key, mine, theirs) {
  if (mine == null || theirs == null) return mine ?? theirs;
  if (Array.isArray(mine) !== Array.isArray(theirs)) return theirs;
  return MERGE[key](mine, theirs);
}

// Equal whatever order the keys are in (the database doesn't keep it).
export function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
}
