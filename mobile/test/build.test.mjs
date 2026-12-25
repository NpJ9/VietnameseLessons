// The copy of the website that goes inside the apps.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { buildWeb } from '../build.mjs';

let out;
before(async () => { out = await mkdtemp(join(tmpdir(), 'vd-www-')); await buildWeb({ out, sync: false }); });
after(() => rm(out, { recursive: true, force: true }));

test('the native layer loads before the app', async () => {
  const html = await readFile(join(out, 'index.html'), 'utf8');
  assert.ok(html.indexOf('src="native.js"') > 0 && html.indexOf('src="native.js"') < html.indexOf('src="js/app.js"'));
  assert.ok(html.indexOf('css/style.css') < html.indexOf('native.css'));
});

test('a test build has no database', async () => {
  assert.doesNotMatch(await readFile(join(out, 'js/config.js'), 'utf8'), /https?:|sb_/);
});

test('every file the app asks for is inside it, so it works offline', async () => {
  const { units } = JSON.parse(await readFile(join(out, 'data/units.json'), 'utf8'));
  for (const id of units.flatMap((u) => u.lessons)) assert.ok(existsSync(join(out, `data/lessons/${id}.json`)), id);
  const words = (await readFile(join(out, 'data/words.txt'), 'utf8')).split('\n').filter((l) => l.split('|').length > 3);
  assert.ok(words.length >= 500);
  for (const l of words) assert.ok(existsSync(join(out, `img/${l.split('|')[2].trim()}.webp`)), l);

  const files = (await readdir(out, { recursive: true })).filter((f) => /\.(js|css|html)$/.test(f));
  for (const f of files) {
    const text = await readFile(join(out, f), 'utf8');
    const links = f.endsWith('.js') ? [...text.matchAll(/(?:from|import)\s*\(?'(\.[^']+)'/g)] : [...text.matchAll(/(?:href|src)="([^"#:]+)"|url\(["']?([^"')#:]+)["']?\)/g)];
    for (const m of links) assert.ok(existsSync(join(out, f, '..', m[1] ?? m[2])), `${f} → ${m[1] ?? m[2]}`);
    if (!f.startsWith('native')) assert.doesNotMatch(text.replace(/<svg[^]*?<\/svg>/g, ''), /(?:src|href)="https?:|url\(["']?https?:/, f);
  }
});
