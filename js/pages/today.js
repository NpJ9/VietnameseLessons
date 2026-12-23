// Today: the five daily words as hanging paintings, then the next lesson, the checklist and the week.
import { el, toast } from '../ui.js';
import { loadAllLessons, loadUnits } from '../content.js';
import { getProgress, getDaily, setDaily, DAILY, streak, today, addDays } from '../store.js';
import { loadWords, getDay, wordsOf, artURL, unitArt } from '../words.js';
import { ring } from '../charts.js';
import { icon } from '../icons.js';
import { play } from '../sound.js';

const LABELS = { words: 'Five words', lesson: 'Lesson', practice: 'Practice', writing: 'Writing' };
const LINKS = { words: '#/words', practice: '#/practice', writing: '#/practice' };
const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const WEEK_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export async function render(container) {
  const [lessons, { units }, words] = await Promise.all([loadAllLessons(), loadUnits(), loadWords()]);
  const progress = getProgress();
  const nextLesson = lessons.find((l) => !progress.lessons[l.id]?.done);
  const now = new Date();

  // ---------- Five words ----------
  const panels = el('ol', { class: 'panels', 'aria-label': "Today's five words" });
  const actions = el('div', { class: 'hero-actions' });

  function drawWords(unroll) {
    const day = getDay(words);
    panels.classList.toggle('unroll', unroll);
    panels.replaceChildren(...wordsOf(words, day.ids).map((w, i) => el('li', { class: 'panel', style: `--i:${i}` },
      el('a', { href: `#/words/${i + 1}` },
        el('img', { src: artURL(w.art), alt: '', width: '900', height: '1200' }),
        el('span', { class: 'panel-text' },
          el('span', { class: 'panel-vi', lang: 'vi' }, w.vi),
          el('span', { class: 'panel-en en-opt' }, w.en),
          el('span', { class: 'panel-more', lang: 'vi' }, w.sentences[0].vi))))));
    const done = getDaily().words;
    actions.replaceChildren(...[
      el('a', { class: 'btn btn-big', href: '#/words' }, done ? 'Go over them again' : 'Start'),
      done && day.score != null && el('span', { class: 'hero-score' }, `Best ${Math.round(day.score * 100)}%`),
      el('button', {
        class: 'icon-btn', type: 'button', title: 'Five different words', 'aria-label': 'Five different words',
        onclick: () => {
          play('deal');
          getDay(words, { redraw: true });
          drawWords(true);
          toast('Five new words.', 'ok', 1500);
        },
      }, icon('shuffle')),
    ].filter(Boolean));
  }
  getDaily(); // starts a fresh checklist on a new day
  drawWords(true);

  // ---------- Next lesson ----------
  const unit = nextLesson && units.find((u) => u.lessons.includes(nextLesson.id));
  const lessonCard = el('a', { class: 'card art-card', href: nextLesson ? `#/lesson/${nextLesson.id}` : '#/lessons' },
    el('img', { src: artURL(unitArt(unit?.n)), alt: '', width: '900', height: '1200', loading: 'lazy' }),
    el('span', { class: 'art-card-text' },
      nextLesson && el('span', { class: 'muted small' }, `Unit ${unit.n}: ${unit.title}`),
      el('span', { class: 'art-card-title' }, nextLesson ? nextLesson.title : 'All lessons done'),
      el('span', { class: 'btn btn-secondary' }, nextLesson ? 'Next lesson' : 'See lessons')));

  // ---------- Checklist (ticks itself; tick by hand for practice done elsewhere) ----------
  const checkCard = el('section', { class: 'card day-card', 'aria-label': "Today's activities" });
  const weekCard = el('section', { class: 'card week-card', 'aria-label': 'This week' });

  function drawDay() {
    const d = getDaily();
    const ticked = DAILY.filter((k) => d[k]).length;
    checkCard.replaceChildren(
      ring({
        segments: DAILY.map((k) => (d[k] ? 'on' : 'off')), size: 116, width: 11,
        label: `${ticked} of ${DAILY.length} done today`,
        center: el('span', { class: 'ring-n' }, `${ticked}/${DAILY.length}`),
      }),
      el('ul', { class: 'checklist' }, DAILY.map((key) => el('li', {},
        el('label', { class: 'check' },
          el('input', {
            type: 'checkbox', checked: !!d[key], 'aria-label': LABELS[key],
            onchange: (e) => { setDaily(key, e.target.checked); drawDay(); checkCard.querySelectorAll('input')[DAILY.indexOf(key)].focus(); },
          })),
        el('a', { href: LINKS[key] ?? (nextLesson ? `#/lesson/${nextLesson.id}` : '#/lessons') }, LABELS[key])))));

    const p = getProgress();
    const t = today();
    const s = streak(p.days);
    const active = new Set(p.days);
    weekCard.replaceChildren(
      el('p', { class: 'streak' }, el('span', { class: 'streak-n' }, String(s)), ` ${s === 1 ? 'day' : 'days'} in a row`),
      el('ol', { class: 'week', 'aria-label': 'Last 7 days' }, Array.from({ length: 7 }, (_, i) => {
        const ds = addDays(t, i - 6);
        const on = active.has(ds);
        return el('li', { class: `${on ? 'on' : ''} ${ds === t ? 'is-today' : ''}` },
          el('span', { class: 'week-dot' }, on && icon('check')),
          el('span', { class: 'week-l', lang: 'vi' }, WEEK_SHORT[new Date(`${ds}T12:00`).getDay()]),
          el('span', { class: 'sr-only' }, on ? 'active' : 'no activity'));
      })));
  }
  drawDay();

  container.append(el('section', { class: 'wrap today' },
    el('header', { class: 'page-head today-head' },
      el('h1', { lang: 'vi' }, `${WEEKDAYS[now.getDay()]}, ngày ${now.getDate()} tháng ${now.getMonth() + 1}`),
      actions),
    panels,
    el('div', { class: 'today-row' }, lessonCard, checkCard, weekCard)));
}
