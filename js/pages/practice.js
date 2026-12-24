// Practice: pick where questions come from, then tap a game to start it.
import { el, shuffle, toast } from '../ui.js';
import { loadAllLessons, knownForms } from '../content.js';
import { getBank, getProgress, getSettings, setDaily, getSaved, removeSaved } from '../store.js';
import { runSet, resultView, summarize, TYPE_LABELS } from '../exercises/index.js';
import * as writingEx from '../exercises/writing.js';
import { fromLessons, fromBank, fromWords, writingFromLessons, writingFromBank, writingFromWords } from '../practice-gen.js';
import { loadWords, getDay, wordsOf, metWords, shakyWords, artURL } from '../words.js';
import { deckCards } from '../flashcards.js';
import { icon } from '../icons.js';

const GAMES = [
  ['quiz', 'Quiz', 'cyanotype-compass'],
  ['match', 'Match', 'cyanotype-butterfly'],
  ['tone', 'Tones', 'ink-birds'],
  ['gap', 'Gaps', 'cyanotype-key'],
  ['translate', 'Translate', 'jiangnan-bridge'],
  ['writing', 'Writing', 'sunlit-desk'],
  ['cards', 'Flashcards', 'watercolour-kite'],
  ['saved', 'My test', 'jiangnan-lantern'],
];
// Remembered while the app is open.
const choice = { source: 'today', n: 5 };

// #/practice/shaky opens with that source picked.
export async function render(container, source) {
  const progress = getProgress();
  const doneIds = new Set(Object.keys(progress.lessons).filter((id) => progress.lessons[id].done));
  const lessons = (await loadAllLessons()).filter((l) => doneIds.has(l.id));
  const bank = getBank();
  const allWords = await loadWords();
  const five = wordsOf(allWords, getDay(allWords).ids);
  const metAll = metWords(allWords);
  const met = metAll.map((m) => m.word);
  const shaky = shakyWords(metAll).map((m) => m.word);
  // Where questions come from: [label, how many, question maker, writing maker, flashcard deck, message when empty]
  const words = (list) => [(t, n) => fromWords(list, t, n), () => writingFromWords(list)];
  const SOURCES = {
    today: ['Today', five.length, ...words(five), 'daily', ''],
    met: ['Words met', met.length, ...words(met), 'daily', "Finish today's five words first."],
    shaky: ['Shaky', shaky.length, ...words(shaky), 'shaky', 'Nothing to go over.'],
    lessons: ['Lessons', lessons.length, (t, n) => fromLessons(lessons, t, n), () => writingFromLessons(lessons), 'saved', 'Finish a lesson first.'],
    bank: ['Bank', bank.length, (t, n) => fromBank(bank, t, n), () => writingFromBank(bank), 'saved', 'Your bank is empty.'],
  };
  if (SOURCES[source]) choice.source = source;
  if (!SOURCES[choice.source][1]) choice.source = 'today';

  // A row of choices; one is always picked.
  const pick = (name, label, options, picked, onpick, cls) => el('div', { class: cls, role: 'radiogroup', 'aria-label': label },
    options.map(([value, text]) => el('label', {},
      el('input', { type: 'radio', name, value: String(value), checked: value === picked, onchange: () => onpick(value) }),
      el('span', {}, text))));

  const savedCount = el('span', { class: 'game-n' });
  const drawSaved = () => { savedCount.textContent = getSaved().length || ''; editSaved.hidden = !getSaved().length; };
  const editSaved = el('button', { type: 'button', class: 'icon-btn game-edit', title: 'Edit My test', 'aria-label': 'Edit My test', onclick: openSaved }, icon('edit'));

  const games = el('ul', { class: 'games' }, GAMES.map(([type, label, art]) => el('li', { class: 'game' },
    el('button', { type: 'button', class: 'game-play', dataset: { game: type }, onclick: () => play(type) },
      el('img', { src: artURL(art), alt: '', width: '900', height: '1200' }),
      el('span', { class: 'game-name' }, label, type === 'saved' && savedCount)),
    type === 'saved' && editSaved)));
  drawSaved();

  container.append(el('section', { class: 'wrap fit' },
    el('header', { class: 'page-head' },
      el('h1', {}, 'Practice'),
      pick('n', 'Number of questions', [[5, '5'], [10, '10'], [20, '20']], choice.n, (v) => { choice.n = v; }, 'seg')),
    pick('source', 'Questions from', Object.entries(SOURCES).filter(([, [, n]]) => n).map(([k, [label]]) => [k, label]),
      choice.source, (v) => { choice.source = v; }, 'seg seg-wide'),
    games));

  // ---------- My test: the questions I've starred ----------
  function openSaved() {
    const list = el('ul', { class: 'saved-list' }, getSaved().map((s) => el('li', {},
      el('span', { class: 'badge' }, TYPE_LABELS[s.item.type] ?? s.item.type),
      el('span', { class: 'saved-text', lang: 'vi' }, summarize(s.item)),
      el('button', {
        type: 'button', class: 'icon-btn icon-danger', title: 'Remove', 'aria-label': 'Remove',
        onclick: (e) => {
          removeSaved(s.key);
          e.currentTarget.closest('li').remove();
          drawSaved();
          if (!getSaved().length) dialog.close();
        },
      }, icon('close')))));
    const dialog = el('dialog', { class: 'dialog', 'aria-labelledby': 'saved-title' },
      el('div', { class: 'dialog-head' }, el('h2', { id: 'saved-title' }, 'My test'),
        el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', title: 'Close', onclick: () => dialog.close() }, icon('close'))),
      list);
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => dialog.remove());
    container.append(dialog);
    dialog.showModal();
  }

  // ---------- Playing ----------
  function makeItems(type) {
    if (type === 'saved') return shuffle(getSaved().map((s) => s.item)).slice(0, choice.n);
    const [, , questions, writing] = SOURCES[choice.source];
    if (type !== 'writing') return questions(type, choice.n);
    const w = writing();
    return w ? [writingEx.toItem(w)] : [];
  }

  async function play(type) {
    if (type === 'cards') {
      const deck = SOURCES[choice.source][4];
      location.hash = `#/bank/study/${deckCards(deck, allWords).length ? deck : 'daily'}`;
      return;
    }
    const items = makeItems(type);
    if (!items.length) {
      return toast(type === 'saved' ? 'Star a question to add it to your test.'
        : choice.source === 'bank' ? 'Add more cards with a meaning first.' : 'Not enough words yet.');
    }
    const card = el('div', { class: 'card session' });
    container.replaceChildren(el('section', { class: 'wrap fit focus' }, card));
    window.scrollTo(0, 0);
    const forms = items.some((i) => i.type === 'writing') ? await knownForms() : undefined;
    const r = await runSet(card, items, {
      gradeMode: getSettings().gradeMode, forms,
      from: type === 'saved' ? 'my-test' : choice.source === 'bank' ? 'bank' : 'practice',
      lead: { icon: 'close', label: 'Stop', run: menu },
    });
    if (!card.isConnected) return;
    setDaily(r.total ? 'practice' : 'writing', true);
    card.replaceChildren(resultView(r, {
      actions: [
        el('button', { class: 'btn btn-big', type: 'button', onclick: () => play(type) }, 'Again'),
        el('button', { class: 'btn btn-big btn-secondary', type: 'button', onclick: menu }, 'Done')],
    }));
    card.querySelector('.btn').focus({ preventScroll: true });
  }

  // Counts may have changed, so draw the page again.
  function menu() {
    container.replaceChildren();
    render(container);
  }
}
