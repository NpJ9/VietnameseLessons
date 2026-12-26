// The opening screen: a misty bay, the logo putting itself together, then "VietNow" getting its marks.
// It covers the page while progress syncs behind it. The pill at the bottom goes through the logos;
// the one showing is also used in the side bar and the browser tab.
import { calm, el } from './ui.js';
import { icon } from './icons.js';
import { LOGOS, favicon, getLogo, logoMark, logoTile, setLogo, wordmark } from './logos.js';

const BOAT = '<svg viewBox="0 0 120 60"><path d="M4 38C30 48 88 48 116 34C110 50 98 56 78 56H36C20 56 10 50 4 38Z"/><path d="M76 44C74 34 77 27 83 25C90 27 92 36 91 44Z"/><path d="M68 25L84 13L99 24C89 28 78 28 68 25Z"/><path d="M90 30L60 8M108 3L70 58" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const BIRDS = '<svg viewBox="0 0 120 50" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 24C12 16 18 17 22 23C27 16 33 15 39 20M48 12C52 6 57 7 60 11C64 6 69 5 73 9M62 36C67 29 72 30 75 35C79 29 85 28 90 32M92 18C95 14 99 14 101 17C104 13 108 13 111 15"/></svg>';
const drawn = (cls, svg) => { const d = el('div', { class: cls }); d.innerHTML = svg; return d; };

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const frame = () => new Promise((done) => requestAnimationFrame(done));

const HOME = /^#?\/?(today)?$/;
let screen = null;

// Put the chosen logo in the side bar and the tab.
export function wearLogo() {
  const logo = LOGOS[getLogo()];
  document.querySelector('.brand-mark')?.replaceChildren(logoTile(logo));
  document.querySelector('.brand-name')?.replaceChildren(wordmark(logo));
  const tab = document.querySelector('link[rel="icon"]');
  if (tab) tab.href = favicon(logo);
}

// Resolves once the intro has played, or straight away if I leave it early.
export function openCover() {
  if (screen) return;
  let left;
  const gone = new Promise((done) => { left = done; });
  const behind = [...document.querySelectorAll('.skip, .side, #app')];
  const art = el('div', { class: 'cover-logo' });
  const word = el('h1', { class: 'cover-word' });
  const tile = el('span', { class: 'cover-tile' });
  const name = el('span', { class: 'cover-name', lang: 'vi', 'aria-live': 'polite' });
  const count = el('span', { class: 'cover-count' });

  function show(i) {
    const logo = LOGOS[i];
    screen.dataset.logo = logo.id;
    art.replaceChildren(logoMark(logo)); // a new node, so it puts itself together again
    word.replaceChildren(wordmark(logo));
    tile.replaceChildren(logoTile(logo));
    name.textContent = logo.name;
    count.textContent = `${i + 1}/${LOGOS.length}`;
  }
  function turn(by) {
    setLogo((getLogo() + by + LOGOS.length) % LOGOS.length);
    screen.classList.add('quick'); // no need to wait for the hills again
    show(getLogo());
    wearLogo();
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (by) turn(by);
    else if (e.key === 'Escape' || (e.key === 'Enter' && !e.target.closest?.('button'))) close();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation(); // the page behind has arrow keys of its own
  }

  // Following a link elsewhere (the browser's back button, say) uncovers that page.
  const onHash = () => close(true);

  function close(stay = false) {
    if (!screen) return;
    const old = screen;
    screen = null;
    left();
    removeEventListener('keydown', onKey, true);
    removeEventListener('hashchange', onHash);
    for (const n of behind) n.inert = false;
    document.documentElement.classList.remove('has-cover');
    if (!stay && !HOME.test(location.hash)) location.hash = '#/today';
    document.getElementById('app').focus({ preventScroll: true });
    if (calm()) return old.remove();
    // The logo travels to its place in the side bar, or towards you where there's no side bar.
    old.classList.add('leaving');
    const from = art.getBoundingClientRect(), to = document.querySelector('.brand-mark').getBoundingClientRect();
    const move = to.width
      ? `translate(${to.x + to.width / 2 - from.x - from.width / 2}px, ${to.y + to.height / 2 - from.y - from.height / 2}px) scale(${to.width / from.width})`
      : 'scale(1.25)';
    art.animate([{}, { transform: move, opacity: to.width ? 1 : 0 }], { duration: 520, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    setTimeout(() => old.remove(), 560);
  }

  screen = el('div', { class: 'cover hold', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'ViệtNow' },
    el('div', { class: 'cover-scene', 'aria-hidden': 'true' },
      el('div', { class: 'cover-moon' }),
      el('div', { class: 'cover-hill h1' }), drawn('cover-birds', BIRDS), el('div', { class: 'cover-hill h2' }),
      el('div', { class: 'cover-water' }, el('div', { class: 'cover-hill h2' })), drawn('cover-boat', BOAT)),
    el('div', { class: 'cover-brand' }, art, word),
    el('div', { class: 'cover-foot' },
      el('button', { class: 'btn btn-big cover-start', type: 'button', lang: 'vi', onclick: () => close() }, 'Bắt đầu'),
      el('div', { class: 'cover-pick', role: 'group', 'aria-label': 'Logo' },
        el('button', { type: 'button', 'aria-label': 'Previous logo', onclick: () => turn(-1) }, icon('left')),
        tile, name, count,
        el('button', { type: 'button', 'aria-label': 'Next logo', onclick: () => turn(1) }, icon('right')))));

  let x0 = null, y0 = 0;
  screen.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
  screen.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
  }, { passive: true });

  show(getLogo());
  for (const n of behind) n.inert = true;
  document.documentElement.classList.add('has-cover');
  document.body.append(screen);
  addEventListener('keydown', onKey, true);
  addEventListener('hashchange', onHash);
  return Promise.race([gone, play(screen)]);
}

// Nothing moves until the hills are ready to draw, or the first moments would be skipped.
async function play(cover) {
  const art = [...cover.querySelectorAll('.cover-scene > .cover-hill')].map((hill) => {
    const img = new Image();
    img.src = getComputedStyle(hill).backgroundImage.slice(5, -2); // url("…")
    return img.decode();
  });
  await Promise.race([Promise.allSettled(art), wait(800)]);
  await Promise.race([frame().then(frame), wait(100)]); // no frames come in a background tab
  cover.classList.remove('hold');
  const moves = cover.getAnimations({ subtree: true }).filter((a) => a.effect.getComputedTiming().iterations !== Infinity);
  const played = Promise.race([Promise.allSettled(moves.map((a) => a.finished)), wait(4000)]);
  if (await tooSlow()) {
    for (const a of moves) a.finish(); // straight to the finished picture
    cover.classList.add('still');
  }
  await played;
  // The boat and birds redraw the whole screen for as long as it's open, so on a phone they rest after a while.
  if (matchMedia('(hover: none)').matches) setTimeout(() => cover.classList.add('still'), REST);
}

const REST = 20000;

// Fewer than about 16 frames a second as the intro starts.
async function tooSlow() {
  const end = performance.now() + 700;
  let frames = 0, on = true;
  const count = () => { frames++; if (on) requestAnimationFrame(count); };
  requestAnimationFrame(count);
  await wait(700);
  on = false;
  return document.visibilityState === 'visible' && (frames < 11 || performance.now() > end + 500);
}

// Opening the site at the front door shows the cover; a link to a lesson goes straight there.
export function initOpening() {
  wearLogo();
  document.querySelector('.side a.brand').addEventListener('click', (e) => { e.preventDefault(); openCover(); });
  if (HOME.test(location.hash)) return openCover();
}
