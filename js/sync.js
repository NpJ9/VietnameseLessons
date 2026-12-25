// Keeps localStorage and a database in step, so progress survives clearing the
// browser and follows you between devices.
//
// localStorage stays the fast working copy. Every change is also sent to the
// database, and on load (and when you come back to the tab) the newer side of
// each key wins. Two backends, picked by js/config.js:
//   - Supabase, if SUPABASE_URL is set (works on any host and device; no sign-in)
//   - server.py's SQLite, otherwise (local only)
// With neither (plain static hosting), this does nothing.
//
// The phone apps (mobile/) also have to work offline. There, each key that has changed since the
// database last had it is marked as owed. Owed keys are sent when there's a connection again, and
// merged (merge.js) if another device changed them meanwhile. None of that runs on the website.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const KEYS = ['vd.bank.v2', 'vd.progress.v1', 'vd.settings.v1', 'vd.saved.v1'];
const META = 'vd.sync.v1'; // { [key]: last-change time (ms) }

const useCloud = !!(SUPABASE_URL && SUPABASE_KEY);
const inApp = useCloud && !!globalThis.Capacitor; // set by the phone apps before any page script
const OWED = 'vd.sync.owed.v1'; // apps only: { [key]: time of the last copy the database and I agreed on }

let live = false; // true once we've reconciled with the database
const timers = new Map();

const getJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const setJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const meta = () => getJSON(META) || {};
const owed = () => (inApp && getJSON(OWED)) || {};

function setOwed(key, since) {
  const o = owed();
  if (since == null) delete o[key];
  else o[key] ??= since;
  setJSON(OWED, o);
}

// ---------- Supabase backend ----------

const headers = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` };

const cloud = {
  async pull() {
    let res;
    try {
      res = await fetch(`${SUPABASE_URL}/rest/v1/kv?select=key,value,updated`, { headers, signal: AbortSignal.timeout(inApp ? 3000 : 5000) });
    } catch { throw new Error('down'); }
    if (!res.ok) throw new Error('down');
    const out = {};
    for (const r of await res.json()) out[r.key] = { value: r.value, updated: Number(r.updated) };
    return out;
  },
  async push(key, value, updated, keepalive) {
    return fetch(`${SUPABASE_URL}/rest/v1/kv?on_conflict=key`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ key, value, updated }),
      keepalive,
    });
  },
};

// ---------- server.py backend ----------

const local = {
  async pull() {
    let res;
    try {
      res = await fetch('/api/state', { signal: AbortSignal.timeout(2000) });
    } catch { throw new Error('down'); }
    if (res.status === 404) { const e = new Error('none'); e.none = true; throw e; }
    if (!res.ok) throw new Error('down');
    return res.json();
  },
  async push(key, value, updated, keepalive) {
    await fetch('/api/state/' + key, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value, updated }),
      keepalive,
    });
  },
};

const backend = useCloud ? cloud : local;

// ---------- Shared logic ----------

function put(key, keepalive = false) {
  const raw = localStorage.getItem(key);
  if (raw == null) return;
  const time = meta()[key] || Date.now();
  backend.push(key, JSON.parse(raw), time, keepalive)
    .then((res) => { if (inApp && res?.ok && meta()[key] === time) setOwed(key, null); })
    .catch(() => {});
}

// Called by store.js after every successful write.
export function changed(key) {
  const m = meta();
  if (inApp) {
    setOwed(key, m[key] || 0);
    m[key] = Math.max(Date.now(), (m[key] || 0) + 1); // a phone's clock can be wrong
    setJSON(META, m);
    if (!live) return; // catchUp will send it
  } else {
    if (!live) return; // never stamp or push before we've seen the database's copy
    m[key] = Date.now();
    setJSON(META, m);
  }
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => { timers.delete(key); put(key); }, 300));
}

// Compare each key with the database; the newer side wins.
// Returns true if anything in localStorage was replaced.
async function reconcile() {
  const { merge, same } = inApp ? await import('./merge.js') : {};
  const server = await backend.pull();
  const m = meta();
  const o = owed();
  let replaced = false;
  for (const key of KEYS) {
    const s = server[key];
    const mine = localStorage.getItem(key);
    const mineTime = m[key] || 0;
    if (s && mine != null && key in o && s.updated > o[key] && s.updated !== mineTime) {
      // Changed here and somewhere else.
      const before = JSON.parse(mine);
      const next = merge(key, before, s.value);
      if (!same(next, before)) replaced = true;
      setJSON(key, next);
      m[key] = Math.max(Date.now(), s.updated + 1);
      setJSON(META, m);
      put(key);
      continue;
    }
    if (inApp && s && mine != null && key in o && s.updated !== mineTime) {
      // Changed only here, perhaps before this device ever saw the database.
      m[key] = Math.max(mineTime, s.updated + 1);
      setJSON(META, m);
      put(key);
      continue;
    }
    if (inApp && s) setOwed(key, null);
    if (s && (mine == null || s.updated > mineTime)) {
      const next = JSON.stringify(s.value);
      if (next !== mine) replaced = true;
      try { localStorage.setItem(key, next); m[key] = s.updated; } catch { /* blocked */ }
    } else if (mine != null && (!s || mineTime > s.updated)) {
      m[key] = mineTime || Date.now();
      setJSON(META, m);
      put(key);
    }
  }
  setJSON(META, m);
  return replaced;
}

addEventListener('pagehide', () => {
  for (const [key, t] of timers) { clearTimeout(t); put(key, true); }
  timers.clear();
});

// Apps only: reach the database again after being offline or in the background.
let catching = false;
let retry = 0;
async function catchUp() {
  if (catching) return;
  catching = true;
  clearTimeout(retry);
  try {
    const replaced = await reconcile();
    live = true;
    // Show another device's work, but never by reloading in the middle of something.
    if (replaced && !document.querySelector('.focus, dialog[open]')) location.reload();
  } catch {
    live = false;
    retry = setTimeout(catchUp, 20000);
  }
  catching = false;
}
if (inApp) addEventListener('online', catchUp);

// Coming back to the tab after a while (e.g. you used another device): pull, and reload if it changed.
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (inApp && !live) return catchUp();
  if (!live || Date.now() - hiddenAt < 30000) return;
  for (const [key, t] of timers) { clearTimeout(t); timers.delete(key); put(key); }
  if (inApp) return catchUp();
  try { if (await reconcile()) location.reload(); } catch { /* offline: keep going */ }
});

// Run once before the first render.
// Returns 'ok', 'none' (no database here) or 'down'.
export async function initSync() {
  try {
    await reconcile();
  } catch (e) {
    if (e.none) return 'none';
    if (inApp) retry = setTimeout(catchUp, 20000);
    return 'down';
  }
  live = true;
  return 'ok';
}
