// The slideshow frame shared by lessons and daily words: one big card at a time.
// Move with the arrow buttons, the arrow keys, or a sideways swipe on touch screens.
import { el, applySettings } from './ui.js';
import { getSettings, setSettings } from './store.js';
import { icon } from './icons.js';
import { play } from './sound.js';

// Compact "EN" toggle: highlighted while English is shown.
export function enToggle() {
  const btn = el('button', { class: 'en-toggle', type: 'button', title: 'Show / hide English', 'aria-label': 'Show English' }, 'EN');
  const draw = () => btn.setAttribute('aria-pressed', String(getSettings().showEnglish));
  btn.addEventListener('click', () => {
    setSettings({ showEnglish: !getSettings().showEnglish });
    applySettings();
    draw();
  });
  draw();
  return btn;
}

// slides: [{ kind, section, n?, of? }]
// draw:   { [kind]: (card, slide) => void } fills an empty card
// locked: () => true while Next must wait (unfinished exercises)
// skip:   () => true when Next means "skip this" (writing not done yet)
// swipe:  kinds that can be swiped (the reading slides)
// Returns { node, show(i), go(±1), refresh(), index(), cleanup() }.
export function slideshow({ title, back, slides, draw, locked = () => false, skip = () => false, swipe = [] }) {
  let idx = 0;
  const label = el('span', { class: 'slide-label' });
  const count = el('span', { class: 'slide-count', 'aria-live': 'polite' });
  const bar = el('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Progress', 'aria-valuemin': '1', 'aria-valuemax': String(slides.length) }, el('span'));
  const stage = el('div', { class: 'slide-stage' });
  const prevBtn = el('button', { class: 'nav-btn', type: 'button', 'aria-label': 'Previous', title: 'Previous (←)', onclick: () => go(-1) }, icon('left'));
  const nextBtn = el('button', { class: 'nav-btn nav-next', type: 'button', title: 'Next (→)', onclick: () => go(1) });
  const nav = el('div', { class: 'slide-nav' }, prevBtn, count, nextBtn);

  function refresh() {
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = locked() || idx === slides.length - 1;
    const skipping = skip();
    nextBtn.replaceChildren(skipping ? 'Skip' : icon('right'));
    nextBtn.setAttribute('aria-label', skipping ? 'Skip' : 'Next');
    nextBtn.classList.toggle('nav-skip', skipping);
    nav.classList.toggle('is-last', idx === slides.length - 1);
  }

  function go(step) {
    const to = idx + step;
    if (to < 0 || to >= slides.length || (step > 0 && locked())) return;
    play(step > 0 ? 'next' : 'back');
    show(to, step);
  }

  function show(i, dir = 0) {
    idx = i;
    const s = slides[i];
    label.textContent = s.section;
    count.textContent = s.of ? `${s.n} / ${s.of}` : `${i + 1} / ${slides.length}`;
    bar.setAttribute('aria-valuenow', String(i + 1));
    bar.firstChild.style.width = `${((i + 1) / slides.length) * 100}%`;
    const card = el('div', { class: `slide slide-${s.kind} ${dir > 0 ? 'in-right' : dir < 0 ? 'in-left' : ''}` });
    stage.replaceChildren(card);
    draw[s.kind](card, s);
    refresh();
  }

  // Arrow keys (not while typing, and not mid-exercise where they'd lose progress).
  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (locked()) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  document.addEventListener('keydown', onKey);

  let start = null;
  stage.addEventListener('pointerdown', (e) => {
    start = e.pointerType === 'touch' && swipe.includes(slides[idx].kind) ? [e.clientX, e.clientY] : null;
  });
  stage.addEventListener('pointerup', (e) => {
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    start = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  });

  const node = el('article', { class: 'wrap lesson' },
    el('header', { class: 'lesson-bar' },
      el('a', { href: back, class: 'icon-btn', 'aria-label': 'Back', title: 'Back' }, icon('left')),
      el('h1', {}, title),
      enToggle()),
    el('div', { class: 'slide-head' }, label, bar),
    stage,
    nav);

  return {
    node, show, go, refresh,
    index: () => idx,
    focusNext: () => nextBtn.focus(),
    cleanup: () => document.removeEventListener('keydown', onKey),
  };
}

// A painting beside the words on a slide. Decorative: the words say what matters.
export function slideArt(src) {
  return el('img', { class: 'slide-art', src, alt: '', width: '900', height: '1200', decoding: 'async' });
}
