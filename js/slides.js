// The slideshow frame shared by lessons and daily words: one big card at a time, always the size of the screen.
// Move with the arrow buttons, the arrow keys, or a sideways swipe on touch screens.
import { el, applySettings } from './ui.js';
import { getSettings, setSettings } from './store.js';
import { icon } from './icons.js';

// Compact "EN" toggle: highlighted while English is shown.
// Stories keep a setting of their own, since they start with the English hidden.
export function enToggle(setting = 'showEnglish', onchange = applySettings) {
  const btn = el('button', { class: 'en-toggle', type: 'button', title: 'Show / hide English', 'aria-label': 'Show English' }, 'EN');
  const draw = () => btn.setAttribute('aria-pressed', String(getSettings()[setting]));
  btn.addEventListener('click', () => {
    setSettings({ [setting]: !getSettings()[setting] });
    onchange();
    draw();
  });
  draw();
  return btn;
}

// slides: [{ kind, section, n?, of?, own? }]
//   own: the slide has its own buttons (exercises, writing, the end), so the arrows step aside
// draw:   { [kind]: (card, slide) => void } fills an empty card
// end:    what sits at the end of the top bar
// Returns { node, show(i), go(±1), index(), cleanup() }.
export function slideshow({ title, back, slides, draw, end = enToggle() }) {
  let idx = 0;
  const label = el('span', { class: 'slide-label', 'aria-live': 'polite' });
  const bar = el('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Progress', 'aria-valuemin': '1', 'aria-valuemax': String(slides.length) }, el('span'));
  const stage = el('div', { class: 'slide-stage' });
  const prevBtn = el('button', { class: 'nav-btn', type: 'button', 'aria-label': 'Previous', title: 'Previous (←)', onclick: () => go(-1) }, icon('left'));
  const nextBtn = el('button', { class: 'nav-btn nav-next', type: 'button', 'aria-label': 'Next', title: 'Next (→)', onclick: () => go(1) }, icon('right'));
  const nav = el('div', { class: 'slide-nav' }, prevBtn, nextBtn);

  function go(step) {
    const to = idx + step;
    if (to >= 0 && to < slides.length) show(to, step);
  }

  function show(i, dir = 0) {
    idx = i;
    const s = slides[i];
    label.textContent = s.of ? `${s.section} ${s.n}/${s.of}` : s.section;
    bar.setAttribute('aria-valuenow', String(i + 1));
    bar.firstChild.style.width = `${((i + 1) / slides.length) * 100}%`;
    prevBtn.disabled = i === 0;
    nav.hidden = !!s.own;
    const card = el('div', { class: `slide slide-${s.kind} ${dir > 0 ? 'in-right' : dir < 0 ? 'in-left' : ''}` });
    stage.replaceChildren(card);
    draw[s.kind](card, s);
  }

  const onKey = (e) => {
    if (slides[idx].own || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  document.addEventListener('keydown', onKey);

  let start = null;
  stage.addEventListener('pointerdown', (e) => { start = e.pointerType === 'touch' && !slides[idx].own ? [e.clientX, e.clientY] : null; });
  stage.addEventListener('pointerup', (e) => {
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  });

  const node = el('article', { class: 'wrap fit focus lesson' }, focusBar({ back, title, label, bar, end }), stage, nav);
  return { node, show, go, index: () => idx, cleanup: () => document.removeEventListener('keydown', onKey) };
}

// The thin bar on top of anything that takes over the screen: ✕, name and progress.
export function focusBar({ back, title, label, bar, end }) {
  return el('header', { class: 'focus-bar' },
    el('a', { href: back, class: 'icon-btn', 'aria-label': 'Close', title: 'Close' }, icon('close')),
    el('div', { class: 'focus-mid' },
      el('div', { class: 'focus-names' }, el('h1', {}, title), label),
      bar),
    end);
}

// A painting beside the words on a slide. Decorative: the words say what matters.
export function slideArt(src) {
  return el('img', { class: 'slide-art', src, alt: '', width: '900', height: '1200', decoding: 'async' });
}
