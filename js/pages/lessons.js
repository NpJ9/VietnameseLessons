// Lessons: every unit as a painted tile, and the picked unit's lessons beside them.
import { el } from '../ui.js';
import { loadUnits, loadAllLessons, unitProgress } from '../content.js';
import { getProgress } from '../store.js';
import { artURL, unitArt } from '../words.js';
import { ring } from '../charts.js';
import { icon } from '../icons.js';

export async function render(container) {
  const { units } = await loadUnits();
  const byId = new Map((await loadAllLessons()).map((l) => [l.id, l]));
  const progress = getProgress();
  const done = (id) => !!progress.lessons[id]?.done;

  const order = units.flatMap((u) => u.lessons).filter((id) => byId.has(id));
  const nextId = order.find((id) => !done(id));
  const doneCount = order.filter(done).length;
  const current = units.find((u) => u.lessons.includes(nextId)) ?? units[0];

  // ---------- The picked unit ----------
  const panel = el('section', { class: 'card unit-panel', 'aria-live': 'polite' });
  function open(unit) {
    const ids = unit.lessons.filter((id) => byId.has(id));
    const st = unitProgress(unit, progress);
    const go = ids.find((id) => !done(id));
    const step = (href, next, ok, mark, name, score) => el('li', {}, el('a', { class: `step ${next ? 'is-next' : ''}`, href },
      el('span', { class: `step-n ${ok ? 'is-ok' : ''}` }, ok ? icon('check') : mark),
      el('span', { class: 'step-name' }, name),
      score != null && el('span', { class: 'muted small' }, `${Math.round(score * 100)}%`)));
    panel.replaceChildren(
      el('img', { class: 'unit-panel-art', src: artURL(unitArt(unit.n)), alt: '', width: '900', height: '1200' }),
      el('div', { class: 'unit-panel-body' },
        el('p', { class: 'muted small' }, `Unit ${unit.n}`),
        el('h2', { class: 'unit-title' }, unit.title),
        el('ol', { class: 'steps' },
          ids.map((id, i) => step(`#/lesson/${id}`, id === go, done(id), String(i + 1), byId.get(id).title, done(id) ? progress.lessons[id].bestScore : null)),
          step(`#/test/${unit.n}`, !go && !st.passed, st.passed, icon('flag'), 'Module test', st.test?.bestScore)),
        el('a', { class: 'btn btn-big', href: go ? `#/lesson/${go}` : `#/test/${unit.n}` }, go ? (st.done || doneCount ? 'Continue' : 'Start') : 'Module test')));
    for (const b of tiles.querySelectorAll('.unit-tile')) b.setAttribute('aria-pressed', String(b.dataset.unit === String(unit.n)));
  }

  // ---------- All units ----------
  const tiles = el('ol', { class: 'unit-tiles' },
    units.map((u) => {
      const st = unitProgress(u, progress);
      return el('li', {}, el('button', {
        type: 'button', class: `unit-tile ${st.passed ? 'is-passed' : ''}`, dataset: { unit: String(u.n) }, title: u.title,
        'aria-label': `Unit ${u.n}: ${u.title}, ${st.done} of ${st.total} done`, onclick: () => open(u),
      },
        el('img', { src: artURL(unitArt(u.n), true), srcset: `${artURL(unitArt(u.n), true)} 240w, ${artURL(unitArt(u.n))} 900w`, sizes: '(min-width: 900px) 300px, 90px', alt: '', width: '240', height: '320' }),
        el('span', { class: 'unit-tile-name' }, u.title),
        el('span', { class: 'dots', 'aria-hidden': 'true' }, u.lessons.map((id) => el('span', { class: done(id) ? 'on' : '' })))));
    }),
    el('li', { class: 'unit-total' }, ring({
      fraction: doneCount / order.length, size: 76, width: 11, label: `${doneCount} of ${order.length} lessons done`,
      center: el('span', { class: 'ring-n' }, `${doneCount}/${order.length}`),
    })));

  container.append(el('section', { class: 'wrap fit' },
    el('header', { class: 'page-head' }, el('h1', {}, 'Lessons')),
    el('div', { class: 'lessons-layout' }, panel, tiles)));
  open(current);
}
