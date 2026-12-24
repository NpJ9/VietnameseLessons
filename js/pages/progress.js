// Progress on one screen: headline numbers, active days, words met over time,
// accuracy by question type, and the words to go over. (Units are on the Lessons page.)
import { el } from '../ui.js';
import { loadAllLessons } from '../content.js';
import { getProgress, streak, longestStreak, today, addDays, DAILY } from '../store.js';
import { loadWords, metWords, shakyWords, artURL } from '../words.js';
import { calendar, lineChart, accuracyBars, fmtDay } from '../charts.js';
import { TYPE_LABELS } from '../exercises/index.js';
import { icon } from '../icons.js';

const MIN_ANSWERS = 5; // fewer than this says nothing about a question type
const pct = (x) => `${Math.round(x * 100)}%`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export async function render(container) {
  const [lessons, words] = await Promise.all([loadAllLessons(), loadWords()]);
  const p = getProgress();
  const t = today();
  const done = lessons.filter((l) => p.lessons[l.id]?.done);
  const met = metWords(words, p);

  const stat = (n, label) => el('div', { class: 'stat' }, el('span', { class: 'stat-n' }, n), el('span', { class: 'stat-l' }, label));
  const card = (cls, title, ...body) => el('section', { class: `card ${cls}` }, el('h2', {}, title), ...body);

  // ---------- Calendar: whole weeks, ending with this one ----------
  const days = new Set(p.days);
  const weeks = window.innerWidth < 640 ? 16 : 26;
  const monday = addDays(t, -((new Date(`${t}T12:00`).getDay() + 6) % 7));
  const start = addDays(monday, -(weeks - 1) * 7);
  const cal = [];
  for (let d = start; d <= t; d = addDays(d, 1)) {
    const n = days.has(d) ? p.log[d] : 0; // undefined: active before I kept counts
    cal.push({ date: d, level: n ?? 1, text: n ? `${n} of ${DAILY.length} done` : days.has(d) ? 'Active' : 'Nothing' });
  }
  const active = cal.filter((d) => days.has(d.date)).length;
  const span = cal.length - Math.max(0, cal.findIndex((d) => days.has(d.date))); // since the first active day shown

  // ---------- Words met, day by day ----------
  const weekAgo = addDays(t, -6);
  const thisWeek = met.filter((m) => m.first >= weekAgo).length;
  const points = [];
  if (met.length) {
    const first = met.reduce((a, m) => (m.first < a ? m.first : a), t);
    for (let d = first, n = 0; d <= t; d = addDays(d, 1)) {
      n += met.filter((m) => m.first === d).length;
      points.push({ date: d, value: n });
    }
  }
  const wordsCard = met.length
    ? card('words-card', `${plural(met.length, 'word')} met, ${thisWeek} in the last 7 days`,
        lineChart(points, { label: `Words met over time: ${met.length} so far`, unit: (v) => plural(v, 'word') }),
        el('button', { class: 'link-btn', type: 'button', onclick: allWords }, 'All words'))
    : card('words-card', 'Words met', el('p', { class: 'muted' }, "Finish today's five words to start this chart."), el('a', { class: 'btn btn-secondary', href: '#/words' }, 'Start'));

  // Every word in a table (also the chart's figures, for anyone who can't see it).
  function allWords() {
    const dialog = el('dialog', { class: 'dialog dialog-wide', 'aria-labelledby': 'words-title' },
      el('div', { class: 'dialog-head' }, el('h2', { id: 'words-title' }, 'All words'),
        el('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', title: 'Close', onclick: () => dialog.close() }, icon('close'))),
      el('div', { class: 'table-wrap', tabindex: '0' }, el('table', { class: 'table' },
        el('thead', {}, el('tr', {}, ['Word', 'Meaning', 'Right', 'Wrong', 'Last seen'].map((h) => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, met.map((m) => el('tr', {},
          el('td', { lang: 'vi' }, m.word.vi), el('td', {}, m.word.en),
          el('td', {}, String(m.right)), el('td', {}, String(m.wrong)), el('td', {}, fmtDay(m.last))))))));
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => dialog.remove());
    container.append(dialog);
    dialog.showModal();
  }

  // ---------- Accuracy by question type, weakest first ----------
  const types = Object.entries(p.types)
    .filter(([k, v]) => TYPE_LABELS[k] && v.total >= MIN_ANSWERS)
    .map(([k, v]) => ({ label: TYPE_LABELS[k], ...v }))
    .sort((a, b) => a.right / a.total - b.right / b.total);
  const weakest = types[0];
  const typesCard = card('types-card',
    types.length > 1 && weakest.right < weakest.total ? `${weakest.label} questions are the hardest` : 'Accuracy by question',
    types.length ? accuracyBars(types) : el('p', { class: 'muted' }, 'Shows up after a few activities.'));

  // ---------- Words I keep getting wrong ----------
  const shaky = shakyWords(met);
  const shakyCard = card('shaky-card', shaky.length ? `${plural(shaky.length, 'word')} to go over` : 'Words to go over',
    shaky.length
      ? el('ul', { class: 'shaky-words' }, shaky.slice(0, 5).map((m) => el('li', { title: `${m.word.en}: ${m.right} of ${m.right + m.wrong} right` },
          el('img', { src: artURL(m.word.art, true), alt: '', width: '240', height: '320' }),
          el('span', { class: 'shaky-vi', lang: 'vi' }, m.word.vi),
          el('span', { class: 'muted small' }, `${m.right}/${m.right + m.wrong}`))))
      : el('p', { class: 'muted' }, 'Nothing here. Nice.'),
    shaky.length > 0 && el('a', { class: 'btn btn-secondary', href: '#/practice/shaky' }, 'Practise these'));

  container.append(el('section', { class: 'wrap fit' },
    el('header', { class: 'page-head' }, el('h1', {}, 'Progress')),
    el('div', { class: 'card stats' },
      stat(String(streak(p.days)), 'days in a row'),
      stat(String(longestStreak(p.days)), 'longest run'),
      stat(String(met.length), 'words met'),
      stat(`${done.length}/${lessons.length}`, 'lessons done')),
    el('div', { class: 'progress-grid' },
      card('cal-card', active ? `Active on ${active} of the last ${plural(span, 'day')}` : 'Active days',
        calendar(cal, 'Active days'),
        el('p', { class: 'cal-key' }, 'Less', [0, 1, 2, 3, 4].map((l) => el('span', { class: `cal-day cal-${l}`, 'aria-hidden': 'true' })), 'More')),
      wordsCard, typesCard, shakyCard)));
}
