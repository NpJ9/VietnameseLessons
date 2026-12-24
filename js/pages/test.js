// Module test: every exercise from one unit's lessons, shuffled, in one run.
// #/test/3 → Unit 3. Best score is kept in progress.units; 80% counts as passed.
import { el, shuffle } from '../ui.js';
import { loadUnits, loadLesson, unitProgress } from '../content.js';
import { getProgress, getSettings, recordUnitTest, TEST_PASS } from '../store.js';
import { runSet, resultView } from '../exercises/index.js';
import { artURL, unitArt } from '../words.js';
import { slideArt } from '../slides.js';
import { icon } from '../icons.js';

const pct = (x) => `${Math.round(x * 100)}%`;

export async function render(container, nParam) {
  const { units } = await loadUnits();
  const ui = units.findIndex((u) => String(u.n) === nParam);
  const unit = units[ui];
  if (!unit) {
    container.append(el('section', { class: 'wrap stack' },
      el('h1', {}, 'Test not found'),
      el('a', { class: 'btn', href: '#/lessons' }, 'All lessons')));
    return;
  }
  const lessons = (await Promise.all(unit.lessons.map((id) => loadLesson(id).catch(() => null)))).filter(Boolean);
  const nextUnit = units[ui + 1];

  // Remember which lesson each question came from, for the breakdown at the end.
  const lessonOf = new Map();
  for (const l of lessons) for (const ex of l.exercises) lessonOf.set(ex, l);
  const all = [...lessonOf.keys()];

  const page = el('article', { class: 'wrap fit focus' });
  container.append(page);
  intro();

  function intro() {
    const st = unitProgress(unit, getProgress());
    page.replaceChildren(el('section', { class: 'card session has-art' },
      slideArt(artURL(unitArt(unit.n))),
      el('div', { class: 'slide-body' }, el('div', { class: 'slide-center' },
        el('p', { class: 'muted' }, `Unit ${unit.n} test`),
        el('h1', { class: 'intro-title' }, unit.title),
        el('p', { class: 'muted' }, `${all.length} questions · ${pct(TEST_PASS)} to pass`),
        st.test && el('p', { class: st.passed ? 'ok-text' : 'muted' }, `Best ${pct(st.test.bestScore)}`),
        el('div', { class: 'row center' },
          el('button', { class: 'btn btn-big', type: 'button', onclick: start }, st.test ? 'Retake' : 'Start'),
          el('a', { class: 'btn btn-big btn-secondary', href: '#/lessons' }, 'Back'))))));
    page.querySelector('.btn').focus({ preventScroll: true });
  }

  async function start() {
    const card = el('div', { class: 'card session' });
    page.replaceChildren(card);
    const r = await runSet(card, shuffle(all), {
      gradeMode: getSettings().gradeMode, from: `test-u${String(unit.n).padStart(2, '0')}`,
      lead: { icon: 'close', label: 'Stop', run: intro },
    });
    if (!card.isConnected) return; // stopped, or left the page
    recordUnitTest(unit.n, r.score);
    results(card, r);
  }

  function results(card, r) {
    const passed = r.score >= TEST_PASS;
    // Per-lesson score, so I know which lesson to go back to.
    const per = lessons.map((l) => {
      const mine = r.results.filter((x) => lessonOf.get(x.item) === l);
      const ok = mine.filter((x) => x.correct).length;
      return { l, ok, n: mine.length, score: mine.length ? ok / mine.length : 1 };
    });
    card.replaceChildren(resultView(r, {
      extra: el('ol', { class: 'steps test-breakdown' }, per.map(({ l, ok, n, score }) => el('li', {},
        el('a', { class: 'step', href: `#/lesson/${l.id}` },
          el('span', { class: `step-n ${score >= TEST_PASS ? 'is-ok' : 'is-miss'}` }, icon(score >= TEST_PASS ? 'check' : 'close')),
          el('span', { class: 'step-name' }, l.title),
          el('span', { class: 'muted small' }, `${ok}/${n}`))))),
      actions: [
        passed && nextUnit && el('a', { class: 'btn btn-big', href: `#/lesson/${nextUnit.lessons[0]}` }, `Unit ${nextUnit.n}`),
        el('button', { class: `btn btn-big ${passed && nextUnit ? 'btn-secondary' : ''}`, type: 'button', onclick: start }, 'Again'),
        el('a', { class: 'btn btn-big btn-secondary', href: '#/lessons' }, 'Done')],
    }));
    card.querySelector('.row .btn').focus({ preventScroll: true });
  }
}
