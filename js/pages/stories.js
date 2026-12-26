// Stories: a shelf of painted covers, the easiest first. It moves sideways: swipe, the arrows, or ← →.
import { el, calm } from '../ui.js';
import { getProgress } from '../store.js';
import { loadStories } from '../stories.js';
import { artURL } from '../words.js';
import { icon } from '../icons.js';

let place = 0; // where the shelf was, for coming back from a story

export async function render(container) {
  const { stories } = await loadStories();
  const read = getProgress().stories;

  const shelf = el('ul', { class: 'shelf', 'aria-label': 'Stories' }, stories.map((s) => {
    const art = `story-${s.id}-1`;
    return el('li', {}, el('a', { class: 'story-card', href: `#/story/${s.id}` },
      el('img', { src: artURL(art, true), srcset: `${artURL(art, true)} 240w, ${artURL(art)} 900w`, sizes: '(min-width: 1200px) 18vw, (min-width: 900px) 22vw, (min-width: 640px) 30vw, 46vw', alt: '', width: '240', height: '320', loading: 'lazy' }),
      el('span', { class: 'story-name', lang: 'vi' }, s.vi),
      el('span', { class: 'story-sub muted' }, s.en),
      read[s.id] && el('span', { class: 'story-read' }, icon('check'), el('span', { class: 'sr-only' }, 'read'))));
  }));

  const turn = (by) => shelf.scrollBy({ left: by * shelf.clientWidth, behavior: calm() ? 'auto' : 'smooth' });
  const prev = el('button', { class: 'icon-btn', type: 'button', title: 'Back (←)', 'aria-label': 'Earlier stories', onclick: () => turn(-1) }, icon('left'));
  const next = el('button', { class: 'icon-btn', type: 'button', title: 'More (→)', 'aria-label': 'More stories', onclick: () => turn(1) }, icon('right'));
  const settle = () => {
    place = shelf.scrollLeft;
    prev.disabled = place < 4;
    next.disabled = place > shelf.scrollWidth - shelf.clientWidth - 4;
  };
  shelf.addEventListener('scroll', settle, { passive: true });
  const onKey = (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    turn(by);
  };
  document.addEventListener('keydown', onKey);

  container.append(el('section', { class: 'wrap fit' },
    el('header', { class: 'page-head' }, el('h1', {}, 'Stories'), el('div', { class: 'head-tools shelf-arrows' }, prev, next)),
    shelf));
  shelf.scrollTo({ left: place, behavior: 'instant' });
  settle();
  return () => document.removeEventListener('keydown', onKey);
}
