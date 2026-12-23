// Practice: pick a source and type, run a session. Also "Review bank" flip cards.
import { el, renderVi, toast, shuffle } from '../ui.js';
import { loadAllLessons, knownForms } from '../content.js';
import { getBank, getProgress, getSettings, updateEntry, setDaily, splitNote, getSaved, removeSaved } from '../store.js';
import { runSet, scoreText, summarize, saveToggle, TYPE_LABELS } from '../exercises/index.js';
import * as writingEx from '../exercises/writing.js';
import { fromLessons, fromBank, fromWords, writingFromLessons, writingFromBank, writingFromWords } from '../practice-gen.js';
import { loadWords, getDay, wordsOf, metWords, shakyWords, artURL } from '../words.js';
import { icon } from '../icons.js';

const TYPES = [
  ['quiz', 'Quiz', 'cyanotype-compass'],
  ['tone', 'Tones', 'ink-birds'],
  ['gap', 'Gaps', 'cyanotype-key'],
  ['translate', 'Translate', 'jiangnan-bridge'],
  ['writing', 'Writing', 'cyanotype-letter'],
];
// Remembered while the app is open.
const choice = { source: 'today', type: 'quiz', n: 5, reviewWhich: 'all' };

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
    shaky: ['Words to go over', shakyMet.length, (t, n) => fromWords(shakyMet, t, n), () => writingFromWords(shakyMet), 'Nothing to go over.'],
    lessons: ['Lessons', lessons.length, (t, n) => fromLessons(lessons, t, n), () => writingFromLessons(lessons), 'Finish a lesson first.'],
    bank: ['Bank', bank.length, (t, n) => fromBank(bank, t, n), () => writingFromBank(bank), 'Your bank is empty.'],
  };

  if (SOURCES[source]) choice.source = source;
  if (choice.source === 'shaky' && !shakyMet.length) choice.source = 'today';

  const session = el('div', { class: 'card session', hidden: true });
  const msg = el('p', { class: 'warn-text', 'aria-live': 'polite' });

  const radio = (name, value, label, checked, onchange) => el('label', { class: 'pill' },
    el('input', { type: 'radio', name, value, checked, onchange: () => { msg.textContent = ''; onchange(); } }), ' ', label);

  const chooser = el('section', { class: 'card stack' },
    el('div', { class: 'pills', role: 'radiogroup', 'aria-label': 'From' },
      Object.entries(SOURCES).filter(([k, [, n]]) => n || k !== 'shaky').map(([k, [label, n]]) => radio('source', k, `${label} (${n})`, choice.source === k, () => { choice.source = k; })),
    ),
    el('div', { class: 'type-tiles', role: 'radiogroup', 'aria-label': 'Type' },
      TYPES.map(([v, label, art]) => el('label', { class: 'type-tile' },
        el('input', { type: 'radio', name: 'ptype', value: v, checked: choice.type === v, onchange: () => { msg.textContent = ''; choice.type = v; } }),
        el('img', { src: artURL(art, true), alt: '', width: '240', height: '320' }),
        el('span', {}, label))),
    ),
    el('div', { class: 'row' },
      el('select', { id: 'p-n', class: 'select-inline', 'aria-label': 'Number of questions', value: String(choice.n), onchange: (e) => { choice.n = Number(e.target.value); } },
        ['5', '10', '20'].map((n) => el('option', { value: n }, `${n} questions`))),
      el('button', { class: 'btn btn-big', type: 'button', onclick: start }, 'Start'),
    ),
    msg,
  );

  const reviewMsg = el('p', { class: 'warn-text', 'aria-live': 'polite' });
  const review = el('section', { class: 'card stack-sm' },
    el('h2', {}, 'Review bank'),
    el('div', { class: 'row' },
      el('select', { id: 'r-which', class: 'select-inline', 'aria-label': 'Which cards', value: choice.reviewWhich, onchange: (e) => { choice.reviewWhich = e.target.value; } },
        el('option', { value: 'all' }, `All (${bank.length})`),
        el('option', { value: 'shaky' }, `Shaky (${bank.filter((e) => e.shaky).length})`)),
      el('button', { class: 'btn', type: 'button', onclick: startReview }, 'Start'),
    ),
    reviewMsg,
  );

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
          el('select', { class: 'select-inline', 'aria-label': 'Number of questions', value: String(choice.testN ?? 10), onchange: (e) => { choice.testN = Number(e.target.value); } },
            ['5', '10', '20'].map((n) => el('option', { value: n }, n)), el('option', { value: '0' }, 'All')),
          el('button', { class: 'btn', type: 'button', onclick: startTest }, 'Start'))
      : el('p', { class: 'muted' }, 'Tap “Add to My test” on any question.'),
    saved.length > 0 && el('details', { class: 'saved-details' }, el('summary', {}, 'Questions'), testList),
  );

  const menu = el('div', { class: 'practice-menu' }, chooser, el('div', { class: 'stack' }, myTest, review));
  container.append(el('section', { class: 'wrap stack' }, el('h1', {}, 'Practice'), menu, session));

  function openSession() {
    menu.hidden = true;
    session.hidden = false;
    session.replaceChildren();
  }
  function closeSession() {
    // Counts may have changed (shaky flags), so redraw the page.
    container.replaceChildren();
    render(container);
  }
  const endButtons = (again) => el('div', { class: 'row' },
    el('button', { class: 'btn', type: 'button', onclick: again }, 'Again'),
    el('button', { class: 'btn btn-secondary', type: 'button', onclick: closeSession }, 'Back'),
  );

  async function startTest() {
    const all = shuffle(getSaved().map((s) => s.item));
    const n = choice.testN ?? 10;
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

  function startReview() {
    const cards = shuffle(choice.reviewWhich === 'shaky' ? bank.filter((e) => e.shaky) : bank);
    if (!cards.length) return (reviewMsg.textContent = bank.length ? 'No shaky entries.' : 'Bank is empty.');
    openSession();
    let i = 0, got = 0, shaky = 0;

    const showCard = () => {
      if (i >= cards.length) {
        setDaily('practice', true);
        session.replaceChildren(el('p', { class: 'big-score' }, `${got} got, ${shaky} still shaky`), endButtons(startReview));
        session.querySelector('.btn').focus();
        return;
      }
      const e = cards[i];
      const { front, back } = splitNote(e.text);
      const backEl = el('p', { class: 'flip-back', hidden: true }, back || '');
      const answerBtns = el('div', { class: 'row', hidden: true },
        el('button', { class: 'btn', type: 'button', onclick: () => mark(false) }, 'Got it'),
        el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => mark(true) }, 'Still shaky'),
      );
      const showBtn = el('button', {
        class: 'btn', type: 'button',
        onclick: () => {
          backEl.hidden = false;
          answerBtns.hidden = false;
          showBtn.hidden = true;
          answerBtns.querySelector('button').focus();
        },
      }, 'Show');

      session.replaceChildren(
        el('div', { class: 'row space-between' },
          el('span', { class: 'muted small' }, `${i + 1} / ${cards.length}`),
          el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Stop', title: 'Stop', onclick: closeSession }, icon('close'))),
        el('div', { class: 'flip-card', 'aria-live': 'polite' }, renderVi(front, 'p', 'flip-vi'), backEl),
        el('div', { class: 'row' }, showBtn),
        answerBtns,
      );
      showBtn.focus();

      function mark(isShaky) {
        if (!updateEntry(e.id, { shaky: isShaky })) toast("Couldn't save.", 'error');
        if (isShaky) shaky++; else got++;
        i++;
        showCard();
      }
    };
    showCard();
  }
}
