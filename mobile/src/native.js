// What the phone apps need on top of the website. build.mjs bundles this into www/native.js,
// which runs before js/app.js. The website never loads it.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import packed from 'packed-data';

globalThis.PACKED = packed; // every lesson, for js/content.js
document.documentElement.classList.add('native', Capacitor.getPlatform());

// ---------- Splash: stays up until the opening screen (or the first page) is drawn ----------
const page = document.getElementById('app');
new MutationObserver((_, seen) => {
  if (!page.firstElementChild && !document.querySelector('.cover')) return;
  seen.disconnect();
  requestAnimationFrame(() => requestAnimationFrame(() => SplashScreen.hide()));
}).observe(document.body, { childList: true, subtree: true });

// ---------- Android's back button (or back swipe) ----------
// Close what's open; from a tab go to Today; from Today leave the app.
function go(hash) {
  if (location.hash === hash) dispatchEvent(new HashChangeEvent('hashchange')); // draw the page again
  else location.hash = hash;
}

export function back() {
  if (document.querySelector('.cover:not(.leaving)')) return App.minimizeApp();
  const dialog = document.querySelector('dialog[open]');
  if (dialog) return dialog.close();
  const pop = document.querySelector('#tone-pop:not([hidden])');
  if (pop) { pop.hidden = true; return; }
  if (document.querySelector('.focus')) {
    const close = document.querySelector('.focus .focus-bar a, .focus .quiz-head [aria-label="Stop"]');
    if (close) return close.click();
    return go(document.querySelector('.side a.active')?.getAttribute('href') ?? '#/today');
  }
  if (!/^#\/today$|^#?\/?$/.test(location.hash)) return go('#/today');
  App.minimizeApp();
}
if (Capacitor.getPlatform() === 'android') App.addListener('backButton', back);

// ---------- Export: a web view can't download files, so offer the share sheet instead ----------
document.addEventListener('click', async (e) => {
  const a = e.target.closest?.('a[download]');
  if (!a) return;
  e.preventDefault();
  try {
    const text = await (await fetch(a.href)).text();
    const { uri } = await Filesystem.writeFile({ path: a.download, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: a.download, files: [uri] });
  } catch (err) {
    if (/cancel/i.test(err?.message)) return; // closed the share sheet
    const { toast } = await import('../../js/ui.js');
    toast("Couldn't export.", 'error');
  }
}, true);
