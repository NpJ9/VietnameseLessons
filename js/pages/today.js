// Today: the five daily words as paintings, then the next lesson and the day's checklist.
import { el } from '../ui.js';
import { loadAllLessons, loadUnits } from '../content.js';
import { getProgress, getDaily, setDaily, DAILY, streak } from '../store.js';
import { loadWords, getDay, wordsOf, artURL, unitArt } from '../words.js';
import { icon } from '../icons.js';

const LABELS = { words: 'Words', lesson: 'Lesson', practice: 'Practice', writing: 'Writing' };
const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

export async function render(container) {
  const [lessons, { units }, words] = await Promise.all([loadAllLessons(), loadUnits(), loadWords()]);
  const progress = getProgress();
  const nextLesson = lessons.find((l) => !progress.lessons[l.id]?.done);
  const lessonHref = nextLesson ? `#/lesson/${nextLesson.id}` : '#/lessons';
  const links = { words: '#/words', lesson: lessonHref, practice: '#/practice', writing: '#/practice' };
  const now = new Date();
  getDaily(); // starts a fresh checklist on a new day

  // ---------- Five words ----------
  const panels = el('ol', { class: 'panels', 'aria-label': "Today's five words" });
  function drawWords() {
    panels.replaceChildren(...wordsOf(words, getDay(words).ids).map((w, i) => el('li', { class: 'panel', style: `--i:${i}` },
      el('a', { href: `#/words/${i + 1}` },
        el('img', { src: artURL(w.art), alt: '', width: '900', height: '1200' }),
        el('span', { class: 'panel-text' },
          el('span', { class: 'panel-vi', lang: 'vi' }, w.vi),
          el('span', { class: 'panel-en en-opt' }, w.en),
          el('span', { class: 'panel-say' },
            el('span', { lang: 'vi' }, w.sentences[0].vi),
            el('span', { class: 'panel-en en-opt' }, w.sentences[0].en)))))));
  }
  drawWords();

  const days = el('a', { class: 'streak', href: '#/progress' });
  const drawDays = () => {
    const s = streak(getProgress().days);
    days.replaceChildren(icon('flame'), String(s));
    days.title = `${s} ${s === 1 ? 'day' : 'days'} in a row`;
    days.setAttribute('aria-label', days.title);
  };
  drawDays();

  // ---------- Next lesson ----------
  const unit = nextLesson && units.find((u) => u.lessons.includes(nextLesson.id));
  const lessonCard = el('a', { class: 'card next-card', href: lessonHref },
    el('img', { src: artURL(unitArt(unit?.n), true), srcset: `${artURL(unitArt(unit?.n), true)} 240w, ${artURL(unitArt(unit?.n))} 900w`, sizes: '92px', alt: '', width: '240', height: '320' }),
    el('span', { class: 'next-text' },
      el('span', { class: 'muted small' }, nextLesson ? 'Next lesson' : 'Lessons'),
      el('span', { class: 'next-title' }, nextLesson ? nextLesson.title : 'All done')),
    icon('right'));

  // ---------- Checklist (ticks itself; tick by hand for practice done elsewhere) ----------
  const d = getDaily();
  const checks = el('ul', { class: 'card checks', 'aria-label': "Today's activities" }, DAILY.map((key) => el('li', {},
    el('input', { type: 'checkbox', checked: !!d[key], 'aria-label': `${LABELS[key]} done`, onchange: (e) => { setDaily(key, e.target.checked); drawDays(); } }),
    el('a', { href: links[key] }, LABELS[key]))));

  container.append(el('section', { class: 'wrap fit today' },
    el('header', { class: 'page-head' },
      el('h1', { lang: 'vi' }, `${WEEKDAYS[now.getDay()]}, `,
        el('span', { class: 'date-long' }, `ngày ${now.getDate()} tháng ${now.getMonth() + 1}`),
        el('span', { class: 'date-short' }, `${now.getDate()}/${now.getMonth() + 1}`)),
      el('div', { class: 'head-tools' }, days,
        el('button', {
          class: 'icon-btn', type: 'button', title: 'Five different words', 'aria-label': 'Five different words',
          onclick: () => { getDay(words, { redraw: true }); drawWords(); },
        }, icon('shuffle'))),
      el('a', { class: 'btn btn-big head-main', href: '#/words' }, d.words ? 'Again' : 'Start')),
    panels,
    el('div', { class: 'today-row' }, lessonCard, checks)));
}
