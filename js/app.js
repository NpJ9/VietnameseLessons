// Hash router: #/bank → pages/bank.js, #/lesson/u01-l01 → pages/lesson.js with "u01-l01".
// Each page module exports render(container, ...params) and may return a cleanup function.
import { storageWorks } from './store.js';
import { initSync } from './sync.js';
import { applySettings, initTonePopover } from './ui.js';
import { icon } from './icons.js';
import { initOpening } from './opening.js';

const PAGES = {
  today: { title: 'Today', load: () => import('./pages/today.js') },
  words: { title: 'Five daily words', load: () => import('./pages/words.js'), nav: 'today' },
  lessons: { title: 'Lessons', load: () => import('./pages/lessons.js') },
  lesson: { title: 'Lesson', load: () => import('./pages/lesson.js'), nav: 'lessons' },
  test: { title: 'Module test', load: () => import('./pages/test.js'), nav: 'lessons' },
  practice: { title: 'Practice', load: () => import('./pages/practice.js') },
  stories: { title: 'Stories', load: () => import('./pages/stories.js') },
  story: { title: 'Story', load: () => import('./pages/story.js'), nav: 'stories' },
  bank: { title: 'Bank', load: () => import('./pages/bank.js') },
  progress: { title: 'Progress', load: () => import('./pages/progress.js') },
  settings: { title: 'Settings', load: () => import('./pages/settings.js') },
};

const main = document.getElementById('app');
let cleanup = null;
let current = 0; // guards against a slow page load finishing after a newer one

function parseHash() {
  const [name, ...params] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: name || 'today', params: params.map(decodeURIComponent) };
}

async function route() {
  const { name, params } = parseHash();
  const page = PAGES[name];
  if (!page) {
    location.replace('#/today');
    return;
  }
  const token = ++current;

  if (typeof cleanup === 'function') cleanup();
  cleanup = null;

  for (const a of document.querySelectorAll('[data-nav]')) {
    const active = a.dataset.nav === (page.nav || name);
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = `${page.title} · ViệtNow`;

  try {
    const mod = await page.load();
    if (token !== current) return;
    main.replaceChildren();
    const undo = await mod.render(main, ...params);
    if (token !== current) return typeof undo === 'function' && undo();
    cleanup = undo;
    main.firstElementChild?.classList.add('page-in');
    // Move focus to the new page's heading so screen readers announce it
    // (not on first load, where focus should stay at the top of the page).
    if (token > 1 && !main.contains(document.activeElement)) {
      const h1 = main.querySelector('h1');
      if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
    }
  } catch (err) {
    console.error(err);
    if (token !== current) return;
    main.replaceChildren();
    const p = document.createElement('p');
    p.className = 'wrap error-text';
    p.textContent = `Couldn't load this page: ${err.message}`;
    main.append(p);
  }
  window.scrollTo(0, 0);
}

const introDone = initOpening(); // before the wait for the database, so there's something to look at

// Restore from the database (if server.py is running) before anything reads localStorage.
if ((await initSync()) === 'down') document.getElementById('sync-warning').hidden = false;
if (!storageWorks()) document.getElementById('storage-warning').hidden = false;
applySettings();
for (const a of document.querySelectorAll('[data-nav]')) a.prepend(icon(a.dataset.nav));
initTonePopover();

// When a phone's keyboard opens, shrink the page to the space above it, so the question
// and the Check button both stay in view.
const vv = window.visualViewport;
let tallest = 0;
vv?.addEventListener('resize', () => {
  if (vv.scale > 1.05) return; // pinch-zoomed
  tallest = Math.max(tallest, window.innerHeight);
  const open = tallest - vv.height > 120 && !!document.activeElement?.matches('input, textarea');
  document.documentElement.style.setProperty('--vh', open ? `${vv.height}px` : '');
  if (open) window.scrollTo(0, 0);
  if (!open) tallest = window.innerHeight;
});

// The skip link can't use a plain #app href: the router would treat it as a route.
document.querySelector('.skip').addEventListener('click', (e) => {
  e.preventDefault();
  main.focus();
});
window.addEventListener('hashchange', route);
await introDone; // building the page during the intro makes it stutter on phones
if (!current) route();
