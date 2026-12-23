// Bank: my notes as flashcards. Turn one over to see its meaning, or study the whole deck.
//   #/bank          the wall of cards     #/bank/study/<deck>   one at a time
import { el, toast } from '../ui.js';
import { addEntry, updateEntry, deleteEntry, importBank, findDuplicate, getBank } from '../store.js';
import { norm, stripAll } from '../vi.js';
import { loadWords } from '../words.js';
import { DECKS, deckCards, flipCard, study, glide } from '../flashcards.js';
import { saveButton } from '../save-button.js';
import { icon } from '../icons.js';
import { play } from '../sound.js';

const view = { deck: null, query: '' }; // remembered while the app is open

const noteBox = (attrs) => el('textarea', {
  lang: 'vi', class: 'vi-input note-input', 'aria-label': 'Note', placeholder: 'mô = where',
  autocapitalize: 'off', spellcheck: 'false', ...attrs,
});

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

  // ---------- Add ----------
  const box = noteBox({ rows: 1 });
  const grow = () => { box.style.height = 'auto'; box.style.height = `${box.scrollHeight + 2}px`; };
  const addForm = el('form', { class: 'composer' }, box, el('button', { class: 'btn', type: 'submit' }, icon('plus'), el('span', {}, 'Add')));
  addForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!box.value.trim()) return box.focus();
    const dup = findDuplicate(box.value);
    const entry = addEntry(box.value);
    if (!entry) return toast("Couldn't save.", 'error');
    if (dup) toast('Already in your bank (saved anyway).', 'warn');
    play('save');
    box.value = '';
    grow();
    box.focus();
    view.query = search.value = '';
    if (view.deck === 'saved') draw();
    else setDeck('saved');
  });
  box.addEventListener('input', grow);
  // Enter adds; Shift+Enter makes a new line. isComposing: Enter may be finishing a Telex/VNI word.
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); addForm.requestSubmit(); }
  });

  // ---------- Decks, search, shuffle, study ----------
  const tabs = el('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Deck' }, Object.entries(DECKS).map(([k, label]) => el('label', {},
    el('input', { type: 'radio', name: 'deck', value: k, checked: view.deck === k, onchange: () => setDeck(k) }),
    el('span', {}, label, ' ', el('span', { class: 'seg-n', dataset: { count: k } })))));
  const search = el('input', {
    type: 'search', placeholder: 'Search', 'aria-label': 'Search cards', class: 'search', autocomplete: 'off', spellcheck: 'false',
    value: view.query, oninput: () => { view.query = search.value; glide(grid, filter); },
  });
  const mix = el('button', {
    class: 'icon-btn', type: 'button', title: 'Shuffle', 'aria-label': 'Shuffle',
    onclick: () => {
      play('deal');
      glide(grid, () => {
        const list = [...grid.children];
        for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
        grid.append(...list);
      });
    },
  }, icon('shuffle'));
  const studyBtn = el('a', { class: 'btn btn-big' }, icon('bank'), 'Study');

  const grid = el('ul', { class: 'fc-grid' });
  const empty = el('p', { class: 'muted empty', 'aria-live': 'polite' });
  const nodes = new Map(); // key → { sig, item }: kept, so a redraw doesn't turn cards back

  function setDeck(deck) {
    view.deck = deck;
    tabs.querySelector(`[value="${deck}"]`).checked = true;
    draw();
  }

  function draw() {
    for (const k of Object.keys(DECKS)) tabs.querySelector(`[data-count="${k}"]`).textContent = String(load(k).length);
    const cards = load(view.deck);
    glide(grid, () => {
      grid.replaceChildren(...cards.map((c) => {
        const sig = `${c.text}|${c.shaky}`;
        const kept = nodes.get(c.key);
        if (kept?.sig === sig) return kept.item;
        const item = cardItem(c, kept?.fc.isFlipped());
        nodes.set(c.key, { sig, ...item });
        return item.item;
      }));
      filter();
    });
    studyBtn.href = `#/bank/study/${view.deck}`;
    studyBtn.hidden = mix.hidden = !cards.length;
  }

  // Search ignores tones and marks, on both sides of the card.
  function filter() {
    const q = stripAll(norm(view.query));
    let shown = 0;
    for (const li of grid.children) {
      li.hidden = !!q && !li.dataset.find.includes(q);
      if (!li.hidden) shown++;
    }
    empty.textContent = shown ? '' : grid.children.length ? 'No matches.' : view.deck === 'shaky' ? 'Nothing shaky.' : 'Write a phrase and its meaning to make your first card.';
    empty.hidden = !!shown;
  }

  function cardItem(c, flipped) {
    const btn = (name, label, onclick, extra = {}) => el('button', { type: 'button', class: 'icon-btn', title: label, 'aria-label': label, onclick, ...extra }, icon(name));
    const actions = c.kind === 'saved'
      ? [
          btn(c.shaky ? 'star-on' : 'star', 'Shaky', () => { play(c.shaky ? 'off' : 'on'); updateEntry(c.id, { shaky: !c.shaky }); draw(); nodes.get(c.key)?.item.querySelector('.fc-actions button')?.focus(); }, { 'aria-pressed': String(c.shaky) }),
          btn('edit', 'Edit', () => edit(c)),
          btn('trash', 'Delete', () => remove(c), { class: 'icon-btn icon-danger' }),
        ]
      : [saveButton(c.word, draw)];
    const fc = flipCard(c, { actions });
    if (flipped) fc.flip(true, true);
    return { fc, item: el('li', { dataset: { find: stripAll(norm(`${c.front} ${c.meaning} ${c.note}`)) } }, fc.node) };
  }

  function remove(c) {
    const entry = getBank().find((e) => e.id === c.id);
    if (!entry || !deleteEntry(c.id)) return toast("Couldn't delete.", 'error');
    play('back');
    draw();
    toast(`Deleted “${c.front}”.`, 'info', 6000, { label: 'Undo', run: () => { importBank([entry]); play('save'); if (grid.isConnected) draw(); } });
  }

  function edit(c) {
    const t = noteBox({ rows: Math.max(6, c.text.split('\n').length + 2), value: c.text });
    const form = el('form', { class: 'stack-sm' },
      el('h2', { id: 'edit-title' }, 'Edit card'), t,
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'submit' }, 'Save'),
        el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => dialog.close() }, 'Cancel')));
    const dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'edit-title' }, form);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!updateEntry(c.id, { text: t.value })) return toast(t.value.trim() ? "Couldn't save." : 'A card needs some text.', 'error');
      play('save');
      dialog.close();
      draw();
    });
    dialog.addEventListener('click', (ev) => { if (ev.target === dialog) dialog.close(); }); // the backdrop
    dialog.addEventListener('close', () => { dialog.remove(); nodes.get(c.key)?.item.querySelector('[title="Edit"]')?.focus(); });
    container.append(dialog);
    dialog.showModal();
    t.focus();
  }

  container.append(el('section', { class: 'wrap stack' },
    el('header', { class: 'page-head' }, el('h1', {}, 'Bank'), studyBtn),
    addForm,
    el('div', { class: 'toolbar' }, tabs, el('div', { class: 'toolbar-end' }, search, mix)),
    grid, empty));
  draw();
}
