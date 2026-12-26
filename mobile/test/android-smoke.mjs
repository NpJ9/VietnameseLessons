// Drives the installed Android app on an emulator the way I would: open it, go back, go offline, export.
//   node test/android-smoke.mjs <app.apk> <folder for screenshots>
// Use a --no-sync build, or this would touch my real progress.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [apk, shots] = process.argv.slice(2);
const ID = 'app.vercel.vietnow';
mkdirSync(shots, { recursive: true });

// GitHub shows ::error lines to everyone, but the full log only to me.
process.on('uncaughtException', (err) => { console.log(`::error::Android: ${[err.message, err.stdout, err.stderr].filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 600)}`); process.exit(1); });

const adb = (...args) => execFileSync('adb', args, { encoding: 'utf8', timeout: 180000 });
const sh = (cmd) => adb('shell', cmd);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let shotNo = 0;
// Pictures are for me to look at. The emulator sometimes drops the connection during one, so try again, and go on without it if need be: the steps in between are what's tested.
async function shot(name) {
  const file = join(shots, `${++shotNo}-${name}.png`);
  for (let i = 0; i < 4; i++) {
    try { return writeFileSync(file, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26, timeout: 60000 })); } catch { await sleep(5000); adb('wait-for-device'); }
  }
  console.log(`::warning::Android: no picture of ${name}`);
}
const front = () => sh('dumpsys activity activities').match(/topResumedActivity=.*/)?.[0] ?? '';

// What's on the screen, as { text, x, y } (read through Android's accessibility tree).
function screen() {
  let xml;
  try { xml = sh('rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml > /dev/null 2>&1; cat /sdcard/ui.xml 2> /dev/null'); } catch { return []; } // nothing drawn yet
  return [...xml.matchAll(/<node [^>]*>/g)].flatMap(([node]) => {
    const at = (name) => node.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? '';
    const [l, t, r, b] = at('bounds').match(/\d+/g)?.map(Number) ?? [];
    return [at('text'), at('content-desc')].filter(Boolean).map((text) => ({ text, x: (l + r) / 2, y: (t + b) / 2 }));
  });
}

async function until(what, check, seconds = 40) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    let found;
    try { found = await check(); } catch (err) { console.log('no answer from the phone:', String(err.message).slice(0, 200)); }
    if (found) return found;
    await sleep(700);
  }
  await shot('failed');
  // Why Android thinks the app is stuck, and how busy the emulator is.
  try { console.log(`::notice::Android: ${sh('logcat -d -b events -s am_anr am_crash; cat /proc/loadavg').replace(/\s+/g, ' ').slice(0, 900)}`); } catch { /* no answer */ }
  console.log(`::error::Android: ${what} didn't happen. On screen: ${screen().map((n) => n.text).join(' | ').slice(0, 600)} [${front()}]`);
  process.exit(1);
}
const see = (re, seconds) => until(`seeing ${re}`, () => screen().find((n) => re.test(n.text)), seconds);
async function tap(re) { const n = await see(re); sh(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`); }
const back = () => sh('input keyevent KEYCODE_BACK');
const launch = () => sh(`am start -W -n ${ID}/.MainActivity`);
const animations = (on) => { for (const k of ['window_animation', 'transition_animation', 'animator_duration']) sh(`settings put global ${k}_scale ${on ? 1 : 0}`); };
async function enter() { await tap(/^Bắt đầu$/); await see(/^Five/); }
// Java crashes start with FATAL EXCEPTION and a Process line; native ones with *** and a ">>> name <<<" line.
function findCrashes(log) {
  const lines = log.split('\n').map((l) => l.replace(/^\w\/[^(]*\(\s*\d+\): ?/, '').trim());
  return lines.flatMap((l, i) => {
    if (!/FATAL EXCEPTION|^\*\*\* \*\*\*/.test(l)) return [];
    const part = lines.slice(i + 1, i + 25);
    const who = part.join('\n').match(/^Process: ([^\s,]+)|>>> (\S+) <<</m);
    const name = who?.[1] ?? who?.[2] ?? 'something';
    return [{ who: name, ours: name === 'something' || name.startsWith(ID) || /webview/i.test(name), why: part.slice(0, 9).join(' ').slice(0, 500) }];
  });
}
const ok = (msg) => console.log(`✔ ${msg}`);

console.log('WebView', sh('dumpsys webviewupdate').match(/Current WebView package.*/)?.[0]);
// A new emulator can say it has started before it's able to install anything.
await until('installing', async () => {
  try { return /Success/.test(adb('install', '-r', apk)); } catch (err) { console.log('install:', String(err.stderr || err.message).trim().slice(0, 300)); await sleep(4000); return false; }
}, 240);
// STILL=1 leaves the moving intro out, for an emulator that can't draw it.
animations(!process.env.STILL);
launch();
await sleep(9000);
await shot('opening');
await until('the opening screen staying up', () => front().includes(ID), 10);
// Android can only list what's on the screen while nothing moves, and the opening screen's boat never stops.
animations(false);
sh(`am force-stop ${ID}`);
launch();
await see(/^Bắt đầu$/, 90);
await tap(/^Next logo$/);
await see(/^2\/10$/);
await enter();
await sleep(1500);
await shot('today');
ok('opens on the opening screen, and Start goes to Today');

await tap(/^Lessons$/);
await see(/^(Start|Continue)$/);
await shot('lessons');
await tap(/^(Start|Continue)$/);
await see(/^Close$/);
await sleep(800);
await shot('lesson');
back();
await see(/^(Start|Continue)$/);
ok('back closes a lesson');
back();
await see(/^Five/);
ok('back from a tab goes to Today');
back();
await until('leaving the app', () => !front().includes(ID), 15);
ok('back from Today leaves the app');

sh('cmd connectivity airplane-mode enable');
sh(`am force-stop ${ID}`);
await sleep(1500);
launch();
await enter();
ok('opens with no connection');
await tap(/^Practice$/);
await tap(/Translate/);
await see(/^Stop$/);
await sleep(800);
await shot('quiz-offline');
const field = screen().find((n) => /Vietnamese|English|answer/i.test(n.text));
if (field) { sh(`input tap ${Math.round(field.x)} ${Math.round(field.y)}`); await sleep(2000); await shot('keyboard'); }
if (/mInputShown=true/.test(sh('dumpsys input_method'))) { back(); await sleep(1000); }
back();
await until('Practice after stopping a quiz', () => !screen().some((n) => n.text === 'Stop'));
ok('a quiz works offline, and back stops it');

await tap(/^Stories$/);
await see(/^Con mèo của bà/);
await shot('stories');
await tap(/^Con mèo của bà/);
await tap(/^mèo$/);
await see(/^cat$/);
await sleep(800);
await shot('story');
back();
await see(/^Con mèo của bà/);
ok('a story opens offline, a word shows its meaning, and back returns to the shelf');

await tap(/^Settings$/);
await tap(/^Export$/);
await until('the share sheet', () => /chooser|resolver/i.test(front()), 20);
await sleep(1500);
await shot('export');
ok('Export opens the share sheet');
back();
await until('coming back from the share sheet', () => front().includes(ID), 15);

sh('cmd uimode night yes');
await sleep(1000);
sh(`am force-stop ${ID}`);
launch();
await see(/^Bắt đầu$/);
await sleep(1000);
await shot('opening-dark');
await enter();
await sleep(1500);
await shot('dark');
sh('settings put system accelerometer_rotation 0; settings put system user_rotation 1');
await sleep(3000);
await shot('sideways');
// Other programs on the emulator crash too, so say which one it was. Only the app, or the web view it runs in, fails the check.
const crashes = findCrashes(adb('logcat', '-d', '-v', 'brief', '-b', 'crash'));
for (const c of crashes) console.log(`::${c.ours ? 'error' : 'notice'}::Android: ${c.who} crashed. ${c.why}`);
if (crashes.some((c) => c.ours)) process.exit(1);
ok('dark mode, sideways, no crashes');
