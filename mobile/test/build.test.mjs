// The copy of the website that goes inside the apps.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { buildWeb } from '../build.mjs';

let out;
const scripts = async (dir) => (await readdir(dir, { recursive: true })).filter((f) => f.endsWith('.js'));
before(async () => { out = await mkdtemp(join(tmpdir(), 'vd-www-')); await buildWeb({ out, sync: false }); });
after(() => rm(out, { recursive: true, force: true }));

test('the native layer loads before the app', async () => {
  const html = await readFile(join(out, 'index.html'), 'utf8');
  assert.ok(html.indexOf('src="native.js"') > 0 && html.indexOf('src="native.js"') < html.indexOf('src="js/app.js"'));
  assert.ok(html.indexOf('css/style.css') < html.indexOf('native.css'));
});

test('a test build has no database', async () => {
  for (const f of await scripts(out)) assert.doesNotMatch(await readFile(join(out, f), 'utf8'), /supabase\.co|sb_publishable/, f);
});

test('the real app has the database', async () => {
  const real = await mkdtemp(join(tmpdir(), 'vd-www-'));
  await buildWeb({ out: real });
  const text = (await Promise.all((await scripts(real)).map((f) => readFile(join(real, f), 'utf8')))).join('');
  await rm(real, { recursive: true, force: true });
  assert.match(text, /supabase\.co/);
  assert.equal(text.split('sb_publishable').length, 2, 'one copy of the sync code, or changes would be sent twice');
});

test('every file the app asks for is inside it, so it works offline', async () => {
  const { units } = JSON.parse(await readFile(new URL('../../data/units.json', import.meta.url), 'utf8'));
  const native = await readFile(join(out, 'native.js'), 'utf8');
  for (const id of units.flatMap((u) => u.lessons)) assert.ok(native.includes(`data/lessons/${id}.json`), id);
  const words = (await readFile(join(out, 'data/words.txt'), 'utf8')).split('\n').filter((l) => l.split('|').length > 3);
  assert.ok(words.length >= 500);
  for (const l of words) assert.ok(existsSync(join(out, `img/${l.split('|')[2].trim()}.webp`)), l);

  const stories = [...(await readFile(join(out, 'data/stories.txt'), 'utf8')).matchAll(/^# (\S+) \|/gm)].map((m) => m[1]);
  assert.ok(stories.length >= 20 && existsSync(join(out, 'data/story-words.txt')));
  for (const id of stories) for (const n of [1, 2, 3]) for (const dir of ['img', 'img/thumb']) assert.ok(existsSync(join(out, `${dir}/story-${id}-${n}.webp`)), `${id} ${n}`);

  const files = (await readdir(out, { recursive: true })).filter((f) => /\.(js|css|html)$/.test(f));
  for (const f of files) {
    const text = await readFile(join(out, f), 'utf8');
    const links = f.endsWith('.js') ? [...text.matchAll(/(?:from|import)\s*\(?["'](\.[^"']+)["']/g)] : [...text.matchAll(/(?:href|src)="([^"#:]+)"|url\(["']?([^"')#:]+)["']?\)/g)];
    for (const m of links) assert.ok(existsSync(join(out, f, '..', m[1] ?? m[2])), `${f} → ${m[1] ?? m[2]}`);
    if (!f.startsWith('native')) assert.doesNotMatch(text.replace(/<svg[^]*?<\/svg>/g, ''), /(?:src|href)="https?:|url\(["']?https?:/, f);
  }
});
