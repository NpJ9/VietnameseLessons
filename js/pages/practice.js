// Practice: pick where questions come from and what kind, then run a session.
import { el, shuffle } from '../ui.js';
import { loadAllLessons, knownForms } from '../content.js';
import { getBank, getProgress, getSettings, setDaily, getSaved, removeSaved } from '../store.js';
import { runSet, scoreText, summarize, saveToggle, TYPE_LABELS } from '../exercises/index.js';
import * as writingEx from '../exercises/writing.js';
import { fromLessons, fromBank, fromWords, writingFromLessons, writingFromBank, writingFromWords } from '../practice-gen.js';
import { loadWords, getDay, wordsOf, metWords, shakyWords, artURL } from '../words.js';
import { deckCards } from '../flashcards.js';
import { icon } from '../icons.js';
import { play } from '../sound.js';

const TYPES = [
  ['quiz', 'Quiz', 'cyanotype-compass'],
  ['tone', 'Tones', 'ink-birds'],
  ['gap', 'Gaps', 'cyanotype-key'],
  ['translate', 'Translate', 'jiangnan-bridge'],
  ['writing', 'Writing', 'cyanotype-letter'],
];
// Remembered while the app is open.
const choice = { source: 'today', type: 'quiz', n: 5, testN: 10 };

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
  const shakyMet = shakyWords(metAll).map((m) => m.word);
  // Where questions come from: [label, how many, question maker, writing maker, message when empty]
  const SOURCES = {
    today: ["Today's words", five.length, (t, n) => fromWords(five, t, n), () => writingFromWords(five), ''],
    met: ['Words met', met.length, (t, n) => fromWords(met, t, n), () => writingFromWords(met), "Finish today's five words first."],
    shaky: ['Shaky words', shakyMet.length, (t, n) => fromWords(shakyMet, t, n), () => writingFromWords(shakyMet), 'Nothing to go over.'],
    lessons: ['Lessons', lessons.length, (t, n) => fromLessons(lessons, t, n), () => writingFromLessons(lessons), 'Finish a lesson first.'],
    bank: ['Bank', bank.length, (t, n) => fromBank(bank, t, n), () => writingFromBank(bank), 'Your bank is empty.'],
  };

  if (SOURCES[source]) choice.source = source;
  if (choice.source === 'shaky' && !shakyMet.length) choice.source = 'today';

  const session = el('div', { class: 'card session', hidden: true });
  const msg = el('p', { class: 'warn-text', 'aria-live': 'polite' });

  // A row of choices; one is always picked.
  const seg = (name, label, options, picked, onpick, cls = 'seg') => el('div', { class: cls, role: 'radiogroup', 'aria-label': label },
    options.map(([value, text, n]) => el('label', {},
      el('input', { type: 'radio', name, value: String(value), checked: value === picked, onchange: () => { msg.textContent = ''; onpick(value); } }),
      el('span', {}, text, n != null && el('span', { class: 'seg-n' }, ` ${n}`)))));

  const chooser = el('section', { class: 'card stack' },
    seg('source', 'From', Object.entries(SOURCES).filter(([k, [, n]]) => n || k !== 'shaky').map(([k, [label, n]]) => [k, label, n]),
      choice.source, (v) => { choice.source = v; }, 'chips-row'),
    el('div', { class: 'type-tiles', role: 'radiogroup', 'aria-label': 'Type' },
      TYPES.map(([v, label, art]) => el('label', { class: 'type-tile' },
        el('input', { type: 'radio', name: 'ptype', value: v, checked: choice.type === v, onchange: () => { msg.textContent = ''; choice.type = v; } }),
        el('img', { src: artURL(art), alt: '', width: '900', height: '1200' }),
        el('span', {}, label))),
    ),
    el('div', { class: 'start-row' },
      seg('n', 'Number of questions', [[5, '5'], [10, '10'], [20, '20']], choice.n, (v) => { choice.n = v; }),
      el('button', { class: 'btn btn-big', type: 'button', onclick: start }, 'Start'),
    ),
    msg,
  );

  // ---------- Flashcards live on the Bank page; this is the short way in ----------
  const deck = deckCards(bank.length ? 'saved' : 'daily', allWords);
  const flashcards = el('a', { class: 'card fan-card', href: `#/bank/study/${bank.length ? 'saved' : 'daily'}` },
    el('span', { class: 'fan', 'aria-hidden': 'true' }, [...new Set(deck.map((c) => c.art))].slice(0, 3).map((a) => el('img', { src: artURL(a, true), alt: '', width: '240', height: '320' }))),
    el('span', {}, el('span', { class: 'fan-title' }, 'Flashcards'), el('span', { class: 'muted' }, `${deck.length} cards`)));

  // ---------- My test: questions I've starred ----------
  const saved = getSaved();
  const testCount = el('span', { class: 'muted count' }, saved.length ? String(saved.length) : '');
  const testList = el('ul', { class: 'saved-list' }, saved.map((s) => el('li', {},
    el('span', { class: 'badge' }, TYPE_LABELS[s.item.type] ?? s.item.type),
    el('span', { class: 'saved-text', lang: 'vi' }, summarize(s.item)),
    el('button', {
      type: 'button', class: 'icon-btn icon-danger', title: 'Remove', 'aria-label': 'Remove',
      onclick: (e) => {
        removeSaved(s.key);
        e.currentTarget.closest('li').remove();
        testCount.textContent = String(getSaved().length);
      },
    }, icon('close')))));
  const myTest = el('section', { class: 'card stack-sm' },
    el('h2', {}, 'My test ', testCount),
    saved.length
      ? el('div', { class: 'row' },
          seg('testn', 'Number of questions', [[5, '5'], [10, '10'], [0, 'All']], choice.testN, (v) => { choice.testN = v; }),
          el('button', { class: 'btn', type: 'button', onclick: startTest }, 'Start'))
      : el('p', { class: 'muted' }, 'Tap “Add to My test” on any question.'),
    saved.length > 0 && el('details', { class: 'saved-details' }, el('summary', {}, 'Questions'), testList),
  );

  const menu = el('div', { class: 'practice-menu' }, chooser, el('div', { class: 'practice-side' }, flashcards, myTest));
  container.append(el('section', { class: 'wrap stack' }, el('header', { class: 'page-head' }, el('h1', {}, 'Practice')), menu, session));

  function openSession() {
    menu.hidden = true;
    session.hidden = false;
    session.replaceChildren();
  }
  function closeSession() {
    // Counts may have changed, so redraw the page.
    container.replaceChildren();
    render(container);
  }
  const endButtons = (again) => el('div', { class: 'row' },
    el('button', { class: 'btn', type: 'button', onclick: again }, 'Again'),
    el('button', { class: 'btn btn-secondary', type: 'button', onclick: closeSession }, 'Back'),
  );

  async function startTest() {
    const all = shuffle(getSaved().map((s) => s.item));
    const n = choice.testN;
    const items = n ? all.slice(0, n) : all;
    if (!items.length) return;
    openSession();
    const area = el('div');
    session.append(el('button', { class: 'icon-btn stop-btn', type: 'button', 'aria-label': 'Stop', title: 'Stop', onclick: closeSession }, icon('close')), area);
    const r = await runSet(area, items, { gradeMode: getSettings().gradeMode, from: 'my-test' });
    if (!area.isConnected) return;
    setDaily('practice', true);
    session.replaceChildren(el('p', { class: 'big-score' }, scoreText(r)), endButtons(startTest));
    session.querySelector('.btn').focus();
  }

  async function start() {
    const [, count, questions, writing, ifEmpty] = SOURCES[choice.source];
    if (!count) return (msg.textContent = ifEmpty);

    if (choice.type === 'writing') {
      const w = writing();
      if (!w) return (msg.textContent = 'Not enough material yet.');
      openSession();
      const forms = await knownForms();
      session.append(el('div', { class: 'ex-head' },
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop', title: 'Stop', onclick: closeSession }, icon('close')),
        saveToggle(writingEx.toItem(w), choice.source === 'bank' ? 'bank' : 'practice')));
      await writingEx.render(session, w, { forms });
      if (!session.isConnected) return;
      setDaily('writing', true);
      play('done');
      session.replaceChildren(el('div', { class: 'slide-center' }, el('span', { class: 'done-mark' }, icon('check'))), endButtons(start));
      return;
    }

    const items = questions(choice.type, choice.n);
    if (!items.length) {
      msg.textContent = choice.source === 'bank' ? 'Not enough entries with a meaning (write “Vietnamese = meaning”).' : 'Not enough material yet.';
      return;
    }
    openSession();
    const area = el('div');
    session.append(el('button', { class: 'icon-btn stop-btn', type: 'button', 'aria-label': 'Stop', title: 'Stop', onclick: closeSession }, icon('close')), area);
    const r = await runSet(area, items, { gradeMode: getSettings().gradeMode, from: 'practice' });
    if (!area.isConnected) return;
    setDaily('practice', true);
    session.replaceChildren(el('p', { class: 'big-score' }, scoreText(r)), endButtons(start));
    session.querySelector('.btn').focus();
  }
}
