// The apps' offline sync, run against a pretend database and two pretend devices.
import assert from 'node:assert/strict';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = fileURLToPath(new URL('../..', import.meta.url));
let dir;
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'vd-sync-'));
  await cp(join(SITE, 'js'), join(dir, 'js'), { recursive: true });
  await writeFile(join(dir, 'package.json'), '{"type":"module"}');
  await writeFile(join(dir, 'js/config.js'), "export const SUPABASE_URL = 'https://db.test';\nexport const SUPABASE_KEY = 'k';\n");
});
after(() => rm(dir, { recursive: true, force: true }));

const PROGRESS = 'vd.progress.v1';
const BANK = 'vd.bank.v2';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;

// The database. Like Postgres jsonb, it doesn't keep the order of keys.
function database() {
  const rows = new Map();
  const shuffled = (v) => (Array.isArray(v) ? v.map(shuffled) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, shuffled(x)])) : v);
  return {
    rows,
    get: (key) => rows.get(key)?.value,
    set: (key, value, updated = Date.now()) => rows.set(key, { key, value, updated }),
    async fetch(url, opts = {}) {
      if (!url.startsWith('https://db.test/rest/v1/kv')) throw new Error(`unexpected request: ${url}`);
      if (opts.method === 'POST') { const r = JSON.parse(opts.body); rows.set(r.key, { ...r, value: shuffled(r.value) }); return { ok: true }; }
      return { ok: true, json: async () => structuredClone([...rows.values()]) };
    },
  };
}

// One launch of the app (or the website). disk outlives a launch, like a phone's storage.
async function launch(db, disk, { online = true, app = true } = {}) {
  const listeners = {};
  const on = (type, fn) => { (listeners[type] ??= []).push(fn); };
  const d = { online, reloads: 0, busy: false, requests: 0 };
  globalThis.localStorage = { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => disk.set(k, String(v)), removeItem: (k) => disk.delete(k) };
  globalThis.addEventListener = on;
  globalThis.document = { hidden: false, addEventListener: on, querySelector: () => (d.busy ? {} : null) };
  globalThis.location = { reload: () => { d.reloads++; } };
  globalThis.fetch = async (...a) => { d.requests++; if (!d.online) throw new TypeError('offline'); return db.fetch(...a); };
  if (app) globalThis.Capacitor = {}; else delete globalThis.Capacitor;
  // store.js must share the same sync.js, so give each launch its own copy of the folder.
  const js = join(dir, `run${++n}`);
  await cp(join(dir, 'js'), js, { recursive: true });
  const url = (f) => pathToFileURL(join(js, f)).href;
  d.store = await import(url('store.js'));
  d.status = await (await import(url('sync.js'))).initSync();
  d.fire = async (type) => { for (const f of listeners[type] ?? []) await f(); await wait(20); };
  d.settle = () => wait(350);
  return d;
}

test('online: a change reaches the database', async () => {
  const db = database();
  const phone = await launch(db, new Map());
  assert.equal(phone.status, 'ok');
  phone.store.addEntry('chào = hello');
  await phone.settle();
  assert.equal(db.get(BANK).length, 1);
});

test('work done after starting offline is sent when the connection returns', async () => {
  const db = database(), disk = new Map();
  const a = await launch(db, disk);
  a.store.recordLesson('u00-l01', 0.5);
  await a.settle();

  const b = await launch(db, disk, { online: false });
  assert.equal(b.status, 'down');
  b.store.recordLesson('u00-l02', 1);
  await b.settle();
  assert.equal(db.get(PROGRESS).lessons['u00-l02'], undefined);
  b.online = true;
  await b.fire('online');
  assert.deepEqual(Object.keys(db.get(PROGRESS).lessons).sort(), ['u00-l01', 'u00-l02']);
  assert.equal(b.reloads, 0, 'nothing new came in, so no reload');
});

test('work done offline is sent on the next launch, if the app was closed first', async () => {
  const db = database(), disk = new Map();
  await launch(db, disk);
  const b = await launch(db, disk, { online: false });
  b.store.addEntry('cảm ơn = thank you');
  await launch(db, disk);
  await wait(20);
  assert.equal(db.get(BANK)[0].text, 'cảm ơn = thank you');
});

test('losing the connection part-way through loses nothing', async () => {
  const db = database(), disk = new Map();
  const a = await launch(db, disk);
  a.online = false;
  a.store.recordLesson('u01-l01', 0.8);
  await a.settle();
  a.online = true;
  await a.fire('online');
  assert.equal(db.get(PROGRESS).lessons['u01-l01'].bestScore, 0.8);
});

test('phone offline and laptop online on the same day: both keep their work', async () => {
  const db = database(), disk = new Map();
  const setup = await launch(db, disk);
  setup.store.recordLesson('u00-l01', 0.6);
  setup.store.addEntry('một = one');
  await setup.settle();

  const phone = await launch(db, disk, { online: false });
  phone.store.recordLesson('u00-l02', 1);
  phone.store.addEntry('hai = two');

  const laptop = structuredClone(db.get(PROGRESS));
  laptop.lessons['u00-l03'] = { done: true, bestScore: 0.9, lastDone: phone.store.today() };
  laptop.lessons['u00-l01'].bestScore = 1;
  laptop.daily.writing = true;
  await wait(5);
  db.set(PROGRESS, laptop);
  db.set(BANK, [...db.get(BANK), { id: 'b_laptop', text: 'ba = three', shaky: false, added: '', updated: '' }]);

  phone.online = true;
  await phone.fire('online');
  for (const p of [db.get(PROGRESS), JSON.parse(disk.get(PROGRESS))]) {
    assert.deepEqual(Object.keys(p.lessons).sort(), ['u00-l01', 'u00-l02', 'u00-l03']);
    assert.equal(p.lessons['u00-l01'].bestScore, 1);
    assert.equal(p.daily.lesson && p.daily.writing, true);
  }
  assert.deepEqual(db.get(BANK).map((e) => e.text).sort(), ['ba = three', 'hai = two', 'một = one']);
  assert.equal(phone.reloads, 1);

  // And it settles: the next launch has nothing left to send or change.
  const rows = JSON.stringify([...db.rows]);
  const next = await launch(db, disk);
  await next.settle();
  assert.equal(next.requests, 1);
  assert.equal(JSON.stringify([...db.rows]), rows);
});

test("opening the app offline on a new day doesn't wipe the laptop's evening", async () => {
  const db = database(), disk = new Map();
  await (await launch(db, disk)).settle();
  const phone = await launch(db, disk, { online: false });
  phone.store.getDaily(); // Today does this as soon as it's drawn: it writes a fresh checklist
  const evening = { ...phone.store.getProgress(), lessons: { 'u02-l01': { done: true, bestScore: 1, lastDone: '2026-01-01' } }, days: ['2026-01-01'] };
  db.set(PROGRESS, evening, Date.now() - 60000);
  phone.online = true;
  await phone.fire('online');
  assert.equal(db.get(PROGRESS).lessons['u02-l01'].bestScore, 1);
  assert.deepEqual(db.get(PROGRESS).days, ['2026-01-01']);
});

test('a brand-new install, first opened offline, gets my progress and overwrites none of it', async () => {
  const db = database();
  db.set(PROGRESS, { lessons: { 'u03-l01': { done: true, bestScore: 0.7, lastDone: '2026-12-01' } }, days: ['2026-12-01'], daily: { date: '2026-12-01', lesson: true } }, 1000);
  const phone = await launch(db, new Map(), { online: false });
  phone.store.getDaily();
  phone.store.setSettings({ sound: false });
  phone.online = true;
  await phone.fire('online');
  assert.equal(phone.store.getProgress().lessons['u03-l01'].bestScore, 0.7);
  assert.equal(db.get(PROGRESS).lessons['u03-l01'].bestScore, 0.7);
  assert.equal(phone.store.getSettings().sound, false);
});

test("another device's work never reloads the app in the middle of a lesson, and isn't overwritten", async () => {
  const db = database(), disk = new Map();
  const phone = await launch(db, disk);
  phone.store.recordLesson('u00-l01', 1);
  await phone.settle();
  const other = structuredClone(db.get(PROGRESS));
  other.lessons['u05-l01'] = { done: true, bestScore: 1, lastDone: '2026-12-25' };
  db.set(PROGRESS, other, Date.now() + 5);
  phone.busy = true;
  await phone.fire('online');
  assert.equal(phone.reloads, 0);
  phone.store.recordLesson('u00-l02', 1);
  await phone.settle();
  assert.deepEqual(Object.keys(db.get(PROGRESS).lessons).sort(), ['u00-l01', 'u00-l02', 'u05-l01']);
});

test('a phone whose clock is behind still gets its changes in', async () => {
  const db = database(), disk = new Map();
  db.set(BANK, [], Date.now() + 3600_000);
  const phone = await launch(db, disk);
  phone.store.addEntry('bốn = four');
  await phone.settle();
  await launch(db, disk);
  assert.equal(db.get(BANK).length, 1);
  assert.equal(JSON.parse(disk.get(BANK)).length, 1);
});

test('the website is unchanged: offline changes stay local, and it keeps no list of what it owes', async () => {
  const db = database(), disk = new Map();
  const web = await launch(db, disk, { online: false, app: false });
  assert.equal(web.status, 'down');
  web.store.addEntry('năm = five');
  web.online = true;
  await web.fire('online');
  assert.equal(web.requests, 1);
  assert.equal(disk.has('vd.sync.owed.v1') || disk.has('vd.sync.v1'), false);
});
