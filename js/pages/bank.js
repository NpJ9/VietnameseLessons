// Bank: my notes as flashcards. Turn one over to see its meaning, or study the whole deck.
//   #/bank          pages of cards, as many as fit the screen     #/bank/study/<deck>   one at a time
import { el, toast } from '../ui.js';
import { addEntry, updateEntry, deleteEntry, importBank, findDuplicate, getBank } from '../store.js';
import { norm, stripAll } from '../vi.js';
import { loadWords } from '../words.js';
import { DECKS, deckCards, flipCard, study } from '../flashcards.js';
import { saveButton } from '../save-button.js';
import { icon } from '../icons.js';

const view = { deck: null, query: '', page: 0 }; // remembered while the app is open
const GAP = 14;

export async function render(container, mode, deckName) {
  const words = await loadWords();
  const load = (deck) => deckCards(deck, words);

  if (mode === 'study' && DECKS[deckName]) {
    const cards = load(deckName);
    if (cards.length) return study(container, cards, { title: { saved: 'Saved cards', daily: 'Daily words', shaky: 'Shaky cards' }[deckName], back: '#/bank' });
    location.replace('#/bank');
    return;
  }

  view.deck ??= getBank().length ? 'saved' : 'daily';

  // ---------- Decks, search, shuffle ----------
  const tabs = el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Deck' }, Object.entries(DECKS).map(([k, label]) => el('label', {},
    el('input', { type: 'radio', name: 'deck', value: k, checked: view.deck === k, onchange: () => setDeck(k) }),
    el('span', {}, label, ' ', el('span', { class: 'seg-n', dataset: { count: k } })))));
  const search = el('input', {
    type: 'search', placeholder: 'Search', 'aria-label': 'Search cards', class: 'search', autocomplete: 'off', spellcheck: 'false',
    value: view.query, oninput: () => { view.query = search.value; view.page = 0; show(); },
  });
  const mix = el('button', {
    class: 'icon-btn', type: 'button', title: 'Shuffle', 'aria-label': 'Shuffle',
    onclick: () => {
      for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
      view.page = 0;
      show(1);
    },
  }, icon('shuffle'));
  const studyBtn = el('a', { class: 'btn btn-big' }, icon('bank'), 'Study');
  const addBtn = el('button', { class: 'btn btn-big btn-secondary', type: 'button', onclick: () => editor() }, icon('plus'), 'Add');

  // ---------- The wall: one page of cards ----------
  const grid = el('ul', { class: 'fc-grid' });
  const empty = el('p', { class: 'muted empty', 'aria-live': 'polite' });
  const wall = el('div', { class: 'wall' }, grid, empty);
  const count = el('span', { class: 'pager-n', 'aria-live': 'polite' });
  const prev = el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Previous cards', title: 'Previous (←)', onclick: () => turn(-1) }, icon('left'));
  const next = el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Next cards', title: 'Next (→)', onclick: () => turn(1) }, icon('right'));
  const pager = el('div', { class: 'pager' }, prev, count, next);

  let cards = [];
  let pages = 1;
  let size = 0; // cards on a page
  const nodes = new Map(); // key → { sig, item, fc }: kept, so a redraw doesn't turn cards back

  // As many rows and columns of card-shaped cards as the space holds.
  function measure() {
    const W = wall.clientWidth, H = wall.clientHeight;
    if (!W || !H) return;
    const most = Math.max(1, Math.floor((H + GAP) / (200 + GAP)));
    const high = (r) => (H - GAP * (r - 1)) / r;
    const across = (w) => Math.floor((W + GAP) / (w + GAP));
    let rows = most;
    let cols = Math.max(2, across(Math.min(high(most) * 0.72, 250)));
    // When the whole deck fits on one page, bigger cards fill the space it leaves.
    for (let r = 1; r <= most; r++) {
      const c = Math.max(2, Math.ceil(cards.length / r), across(high(r) * 0.9) + 1);
      if (c <= across(Math.max(150, high(r) * 0.45))) { rows = r; cols = c; break; }
    }
    if (size === rows * cols && grid.style.getPropertyValue('--cols') === String(cols)) return;
    const first = view.page * size;
    size = rows * cols;
    grid.style.setProperty('--cols', cols);
    grid.style.setProperty('--rows', rows);
    view.page = first ? Math.floor(first / size) : view.page;
    show();
  }

  function setDeck(deck) {
    view.deck = deck;
    view.page = 0;
    tabs.querySelector(`[value="${deck}"]`).checked = true;
    draw();
  }

  function draw() {
    for (const k of Object.keys(DECKS)) tabs.querySelector(`[data-count="${k}"]`).textContent = String(load(k).length);
    const order = new Map(cards.map((c, i) => [c.key, i])); // keep a shuffled order
    cards = load(view.deck).sort((a, b) => (order.get(a.key) ?? -1) - (order.get(b.key) ?? -1));
    studyBtn.href = `#/bank/study/${view.deck}`;
    studyBtn.hidden = mix.hidden = !cards.length;
    measure();
    show();
  }

  function show(dir = 0) {
    if (!size) return;
    // Search ignores tones and marks, on both sides of the card.
    const q = stripAll(norm(view.query));
    const found = q ? cards.filter((c) => stripAll(norm(`${c.front} ${c.meaning} ${c.note}`)).includes(q)) : cards;
    pages = Math.max(1, Math.ceil(found.length / size));
    view.page = Math.min(view.page, pages - 1);
    grid.replaceChildren(...found.slice(view.page * size, (view.page + 1) * size).map(cardItem));
    grid.classList.remove('in-left', 'in-right');
    if (dir) { void grid.offsetWidth; grid.classList.add(dir > 0 ? 'in-right' : 'in-left'); }
    empty.textContent = found.length ? '' : q ? 'No matches.' : view.deck === 'shaky' ? 'Nothing shaky.' : 'No cards yet.';
    empty.hidden = !!found.length;
    count.textContent = `${view.page + 1} / ${pages}`;
    prev.disabled = view.page === 0;
    next.disabled = view.page >= pages - 1;
    pager.classList.toggle('is-single', pages < 2);
  }

  function turn(step) {
    if (view.page + step < 0 || view.page + step >= pages) return;
    view.page += step;
    show(step);
  }

  function cardItem(c) {
    const sig = `${c.text}|${c.shaky}`;
    const kept = nodes.get(c.key);
    if (kept?.sig === sig) return kept.item;
    const btn = (name, label, onclick, extra = {}) => el('button', { type: 'button', class: 'icon-btn', title: label, 'aria-label': label, onclick, ...extra }, icon(name));
    const actions = c.kind === 'saved'
      ? [
          btn(c.shaky ? 'star-on' : 'star', 'Shaky', () => { updateEntry(c.id, { shaky: !c.shaky }); draw(); nodes.get(c.key)?.item.querySelector('.fc-actions button')?.focus(); }, { 'aria-pressed': String(c.shaky) }),
          btn('edit', 'Edit', () => editor(c)),
          btn('trash', 'Delete', () => remove(c), { class: 'icon-btn icon-danger' }),
        ]
      : [saveButton(c.word, draw)];
    const fc = flipCard(c, { actions });
    if (kept?.fc.isFlipped()) fc.flip(true);
    const item = el('li', {}, fc.node);
    nodes.set(c.key, { sig, fc, item });
    return item;
  }

  function remove(c) {
    const entry = getBank().find((e) => e.id === c.id);
    if (!entry || !deleteEntry(c.id)) return toast("Couldn't delete.", 'error');
    draw();
    toast(`Deleted “${c.front}”.`, 'info', 6000, { label: 'Undo', run: () => { importBank([entry]); if (grid.isConnected) draw(); } });
  }

  // ---------- Add or edit a card ----------
  function editor(c) {
    const box = el('textarea', {
      lang: 'vi', class: 'note-input', 'aria-label': 'Card', placeholder: 'mô = where', rows: 4, value: c?.text ?? '',
      autocapitalize: 'off', spellcheck: 'false',
    });
    const form = el('form', { class: 'stack-sm' },
      el('h2', { id: 'edit-title' }, c ? 'Edit card' : 'New card'), box,
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'submit' }, c ? 'Save' : 'Add'),
        el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => dialog.close() }, 'Cancel')));
    const dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'edit-title' }, form);
    // Enter saves; Shift+Enter makes a new line. isComposing: Enter may be finishing a Telex/VNI word.
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
    });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!box.value.trim()) return box.focus();
      const dup = !c && findDuplicate(box.value);
      if (!(c ? updateEntry(c.id, { text: box.value }) : addEntry(box.value))) return toast("Couldn't save.", 'error');
      if (dup) toast('Already in your bank (saved anyway).', 'warn');
      dialog.close();
      if (c) return draw();
      view.query = search.value = '';
      setDeck('saved');
    });
    dialog.addEventListener('click', (ev) => { if (ev.target === dialog) dialog.close(); }); // the backdrop
    dialog.addEventListener('close', () => { dialog.remove(); (c ? nodes.get(c.key)?.item.querySelector('[title="Edit"]') : addBtn)?.focus({ preventScroll: true }); });
    container.append(dialog);
    dialog.showModal();
    box.focus();
  }

  container.append(el('section', { class: 'wrap fit' },
    el('header', { class: 'page-head' }, el('h1', {}, 'Bank'), el('div', { class: 'head-tools' }, addBtn, studyBtn)),
    el('div', { class: 'toolbar' }, tabs, el('div', { class: 'toolbar-end' }, search, mix)),
    wall, pager));

  // ← → and a sideways swipe turn the page.
  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, dialog')) return;
    if (e.key === 'ArrowRight') turn(1);
    if (e.key === 'ArrowLeft') turn(-1);
  };
  document.addEventListener('keydown', onKey);
  let from = null;
  wall.addEventListener('pointerdown', (e) => { from = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null; });
  wall.addEventListener('pointerup', (e) => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    from = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
  });

  draw();
  measure();
  const watch = new ResizeObserver(measure);
  watch.observe(wall);
  return () => { document.removeEventListener('keydown', onKey); watch.disconnect(); };
}
