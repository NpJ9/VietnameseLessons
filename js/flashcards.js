// Flashcards: a painted front with the Vietnamese, the meaning on the back.
// Used by the Bank page (a wall of them) and its study mode (one at a time).
import { el, renderVi, toast, shuffle } from './ui.js';
import { getBank, updateEntry, splitNote, recordCard, setDaily } from './store.js';
import { norm } from './vi.js';
import { artFor, artURL, metWords, shakyWords, getDay, wordsOf } from './words.js';
import { icon } from './icons.js';
import { play } from './sound.js';

export const DECKS = { saved: 'Saved', daily: 'Daily words', shaky: 'Shaky' };

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Decks ----------

// The painting for a note: one its English names outright ("to fly a kite" → watercolour-kite),
// else the one for its most telling Vietnamese word, else any, but always the same one.
export function noteArt(front, back, id, words) {
  const english = back.toLowerCase().split(/[^a-z]+/);
  const named = [...new Set(words.map((w) => w.art))].find((a) => english.includes(a.split('-')[1]));
  return named ?? artFor(front, words, spareArt(id, words));
}

function spareArt(id, words) {
  const arts = [...new Set(words.map((w) => w.art))];
  let h = 7;
  for (const c of id) h = (h * 31 + c.codePointAt(0)) % 100003;
  return arts[h % arts.length] ?? 'ink-mountain';
}

const artCache = new Map(); // note text → painting (matching against 500 words isn't free)

export function savedCards(words) {
  return getBank()
    .sort((a, b) => (a.added < b.added ? 1 : a.added > b.added ? -1 : 0))
    .map((e) => {
      const { front, back } = splitNote(e.text);
      const [meaning, ...rest] = back.split('\n');
      if (!artCache.has(e.text)) artCache.set(e.text, noteArt(front, meaning ?? '', e.id, words));
      return { kind: 'saved', id: e.id, key: e.id, text: e.text, front, meaning, note: rest.join('\n').trim(), shaky: e.shaky, art: artCache.get(e.text) };
    });
}

// Today's five first, then every daily word I've met.
export function dailyCards(words) {
  const met = metWords(words);
  const shaky = new Set(shakyWords(met).map((m) => m.word));
  const list = [...new Set([...wordsOf(words, getDay(words).ids), ...met.map((m) => m.word)])];
  return list.map((w) => ({
    kind: 'daily', id: w.vi, key: `w:${w.vi}`, text: `${w.vi} ${w.en}`, front: w.vi, meaning: w.en, note: '',
    sentence: w.sentences[0], shaky: shaky.has(w), art: w.art, word: w,
  }));
}

export function deckCards(deck, words) {
  if (deck === 'saved') return savedCards(words);
  if (deck === 'daily') return dailyCards(words);
  const seen = new Set();
  return [...savedCards(words), ...dailyCards(words)].filter((c) => {
    if (!c.shaky || seen.has(norm(c.front))) return false;
    return seen.add(norm(c.front));
  });
}

// ---------- One card ----------

// Returns { node, flip(on), isFlipped() }. onflip runs after each turn.
export function flipCard(card, { big = false, actions = [], onflip } = {}) {
  let on = false;
  const size = card.front.length > 34 ? 'is-longer' : card.front.length > 13 ? 'is-long' : '';
  const front = el('button', { type: 'button', class: 'fc-face fc-front', onclick: () => flip(true) },
    big
      ? el('img', { src: artURL(card.art), alt: '', width: '900', height: '1200', draggable: 'false' })
      : el('img', { src: artURL(card.art, true), srcset: `${artURL(card.art, true)} 240w, ${artURL(card.art)} 900w`, sizes: '240px', alt: '', width: '240', height: '320', loading: 'lazy', draggable: 'false' }),
    card.shaky && el('span', { class: 'fc-mark', title: 'Shaky' }, icon('star-on'), el('span', { class: 'sr-only' }, 'Shaky')),
    el('span', { class: 'fc-text' }, renderVi(card.front, 'span', `fc-vi ${size}`), el('span', { class: 'sr-only' }, 'Turn over')));
  const cover = el('button', { type: 'button', class: 'fc-cover', 'aria-label': 'Turn back', onclick: () => flip(false) });
  const back = el('div', { class: 'fc-face fc-back', inert: true },
    big && el('img', { class: 'fc-strip', src: artURL(card.art), alt: '', width: '900', height: '1200', draggable: 'false' }),
    cover,
    el('div', { class: 'fc-body' },
      renderVi(card.front, 'p', 'fc-again'),
      card.meaning
        ? el('p', { class: `fc-meaning ${card.meaning.length > 40 ? 'is-long' : ''}` }, card.meaning)
        : el('p', { class: 'fc-note' }, 'No meaning yet'),
      card.note && el('p', { class: 'fc-note' }, card.note),
      card.sentence && el('div', { class: 'fc-sentence' }, renderVi(card.sentence.vi, 'p'), el('p', { class: 'fc-note' }, card.sentence.en))),
    actions.length > 0 && el('div', { class: 'fc-actions' }, actions));
  const node = el('div', { class: `fc ${big ? 'fc-big' : ''}` }, el('div', { class: 'fc-inner' }, front, back));

  function flip(to, quiet = false) {
    if (to === on) return;
    on = to;
    const hadFocus = node.contains(document.activeElement);
    node.classList.toggle('is-flipped', on);
    front.inert = on;
    back.inert = !on;
    if (hadFocus) (on ? cover : front).focus({ preventScroll: true });
    if (!quiet) play(on ? 'flip' : 'unflip');
    onflip?.(on);
  }
  return { node, flip, isFlipped: () => on, focus: () => front.focus({ preventScroll: true }) };
}

// ---------- Study: one card at a time ----------
// Turn it over (tap, Space), then Got it (→, swipe right) or Still shaky (←, swipe left).
export function study(container, cards, { title, back }) {
  let queue = [];
  let i = 0;
  let missed = [];
  let current = null;
  let busy = false;

  const bar = el('div', { class: 'bar', role: 'progressbar', 'aria-label': 'Cards done', 'aria-valuemin': '0' }, el('span'));
  const count = el('span', { class: 'slide-label', 'aria-live': 'polite' });
  const stage = el('div', { class: 'study' });
  const shakyBtn = el('button', { type: 'button', class: 'study-btn is-shaky', title: 'Still shaky (←)', onclick: () => mark(false) }, icon('repeat'), el('span', {}, 'Still shaky'));
  const gotBtn = el('button', { type: 'button', class: 'study-btn is-got', title: 'Got it (→)', onclick: () => mark(true) }, icon('check'), el('span', {}, 'Got it'));

  container.append(el('article', { class: 'wrap lesson' },
    el('header', { class: 'lesson-bar' },
      el('a', { href: back, class: 'icon-btn', 'aria-label': 'Back', title: 'Back' }, icon('left')),
      el('h1', {}, title)),
    el('div', { class: 'slide-head' }, count, bar),
    stage));

  function progress() {
    count.textContent = `${Math.min(i + 1, queue.length)} / ${queue.length}`;
    bar.setAttribute('aria-valuemax', String(queue.length));
    bar.setAttribute('aria-valuenow', String(i));
    bar.firstChild.style.width = `${(i / queue.length) * 100}%`;
  }

  // Shaky cards come up first; the rest are shuffled.
  function start(list) {
    queue = [...shuffle(list.filter((c) => c.shaky)), ...shuffle(list.filter((c) => !c.shaky))];
    i = 0;
    missed = [];
    show(false);
  }

  function show(focus = true) {
    busy = false;
    progress();
    if (i >= queue.length) return summary();
    current = flipCard(queue[i], { big: true, onflip: (on) => { stage.classList.toggle('can-answer', on); if (on) gotBtn.focus({ preventScroll: true }); } });
    stage.classList.remove('can-answer');
    stage.replaceChildren(shakyBtn, el('div', { class: `study-deck left-${Math.min(3, queue.length - i)}` }, current.node), gotBtn);
    drag(current.node);
    if (queue[i + 1]) new Image().src = artURL(queue[i + 1].art); // ready for the next one
    if (focus) current.focus();
  }

  async function mark(got) {
    if (busy || !current?.isFlipped()) return;
    busy = true;
    const card = queue[i];
    const ok = card.kind === 'saved' ? updateEntry(card.id, { shaky: !got }) : recordCard(card.id, got);
    if (!ok) toast("Couldn't save.", 'error');
    card.shaky = !got;
    if (!got) missed.push(card);
    play(got ? 'step' : 'shaky', Math.min(9, i - missed.length + 1));
    const node = current.node;
    if (!calm()) {
      const x = (got ? 1 : -1) * Math.min(window.innerWidth * 0.6, 640);
      await node.animate(
        [{ transform: node.style.transform || 'none', opacity: 1 }, { transform: `translateX(${x}px) rotate(${got ? 14 : -14}deg)`, opacity: 0 }],
        { duration: 260, easing: 'cubic-bezier(.4,0,.8,.4)' }).finished.catch(() => {});
    }
    if (!stage.isConnected) return;
    i++;
    show();
  }

  // Swipe or drag a turned card. The sideways pull decides; a small one springs back.
  function drag(node) {
    let from = null;
    let moved = false;
    node.addEventListener('pointerdown', (e) => {
      moved = false;
      if (current.isFlipped() && !busy && !e.target.closest('.syl')) from = [e.clientX, e.clientY];
    });
    node.addEventListener('pointermove', (e) => {
      if (!from) return;
      const dx = e.clientX - from[0];
      if (!moved && Math.abs(dx) < 8) return;
      if (!moved) { moved = true; node.setPointerCapture(e.pointerId); node.classList.add('is-dragging'); }
      node.style.transform = `translateX(${dx}px) rotate(${dx / 28}deg)`;
      node.dataset.pull = dx > 60 ? 'got' : dx < -60 ? 'shaky' : '';
    });
    const end = (e) => {
      if (!from) return;
      const dx = e.clientX - from[0];
      from = null;
      node.classList.remove('is-dragging');
      node.dataset.pull = '';
      if (moved && e.type === 'pointerup' && Math.abs(dx) > 100) mark(dx > 0);
      else node.style.transform = '';
    };
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
    // A drag ends in a click; don't let it turn the card back.
    node.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  }

  function summary() {
    current = null;
    setDaily('practice', true);
    const again = missed;
    const got = queue.length - again.length;
    play('done', got / queue.length);
    bar.firstChild.style.width = '100%';
    count.textContent = 'Done';
    stage.classList.remove('can-answer');
    stage.replaceChildren(el('div', { class: 'card study-done' },
      el('p', { class: 'big-score' }, `Got ${got} of ${queue.length}`),
      again.length > 0 && el('ul', { class: 'study-missed' }, again.slice(0, 8).map((c) => el('li', {},
        el('img', { src: artURL(c.art, true), alt: '', width: '240', height: '320' }),
        el('span', {}, el('span', { class: 'study-missed-vi', lang: 'vi' }, c.front), el('span', { class: 'muted' }, c.meaning))))),
      el('div', { class: 'row center' },
        again.length > 0 && el('button', { class: 'btn', type: 'button', onclick: () => start(again) }, `Shaky ones again (${again.length})`),
        el('button', { class: again.length ? 'btn btn-secondary' : 'btn', type: 'button', onclick: () => start(cards) }, 'All again'),
        el('a', { class: 'btn btn-secondary', href: back }, 'Back to bank'))));
    stage.querySelector('.btn').focus({ preventScroll: true });
  }

  const onKey = (e) => {
    if (!current || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      if (current.isFlipped()) mark(e.key === 'ArrowRight');
      else current.flip(true);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      current.flip(!current.isFlipped());
    } else if (e.key === ' ' && !e.target.closest?.('button, a')) {
      e.preventDefault();
      current.flip(!current.isFlipped());
    }
  };
  document.addEventListener('keydown', onKey);
  start(cards);
  return () => document.removeEventListener('keydown', onKey);
}

// Rearrange children and let each one glide from its old place to its new one.
export function glide(box, change) {
  if (calm()) return change();
  const near = (r) => r.bottom > -300 && r.top < window.innerHeight + 300;
  const old = new Map([...box.children].map((n) => [n, n.getBoundingClientRect()]));
  change();
  for (const n of box.children) {
    const r = n.getBoundingClientRect();
    const o = old.get(n);
    if (!r.width || !near(r)) continue;
    if (!o || !o.width) n.animate([{ opacity: 0, transform: 'scale(.94)' }, {}], { duration: 260, easing: 'ease-out' });
    else if (o.left !== r.left || o.top !== r.top) n.animate([{ transform: `translate(${o.left - r.left}px, ${o.top - r.top}px)` }, {}], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
