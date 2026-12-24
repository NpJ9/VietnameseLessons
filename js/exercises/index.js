// Exercise registry and the quiz frame that steps through a list of exercises.
// The frame never moves: painting, progress, question, and a bar at the bottom that
// always holds the answer and the one main button (Check → Next).
import { el, toast } from '../ui.js';
import { icon } from '../icons.js';
import { ring } from '../charts.js';
import { play } from '../sound.js';
import { isSaved, toggleSaved, recordAnswers } from '../store.js';
import { loadWords, artFor, artURL, SCENES } from '../words.js';
import * as choose from './choose.js';
import * as gap from './gap.js';
import * as reorder from './reorder.js';
import * as match from './match.js';
import * as translate from './translate.js';
import * as tone from './tone.js';
import * as writing from './writing.js';

export const TYPES = { choose, gap, reorder, match, translate, tone, writing };

const PRAISE = ['Đúng rồi!', 'Chính xác!', 'Giỏi lắm!', 'Tuyệt vời!'];

// The Vietnamese in a question, for picking its painting.
function viText(item) {
  switch (item.type) {
    case 'choose': return item.vi || (item.optionsLang === 'en' ? '' : item.options[item.answer]);
    case 'gap': return item.text.replace('___', item.answers[0]);
    case 'translate': return item.direction === 'vi-en' ? item.prompt : item.answers[0];
    case 'reorder': return item.words.join(' ');
    default: return '';
  }
}

// ☆ / ★ toggle: adds the question to (or removes it from) My test.
export function saveToggle(item, from = '') {
  const btn = el('button', { type: 'button', class: 'save-q' });
  const draw = (on) => {
    btn.replaceChildren(icon(on ? 'star-on' : 'star'), el('span', {}, on ? 'In My test' : 'Add to My test'));
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on ? 'Tap to remove from My test' : 'Add this question to My test';
  };
  btn.addEventListener('click', () => {
    const now = toggleSaved(item, from);
    if (now === null) return toast("Couldn't save.", 'error');
    draw(now);
  });
  draw(isSaved(item));
  return btn;
}

// Run exercises one at a time. Resolves with { correct, total, score, results, written }.
// ctx: { gradeMode, from, forms?, wordOf?, lead?: { icon, label, run }, onskip? }
//   from   labels where the questions came from (lesson id, "practice", …)
//   wordOf Map from question to the daily word it's about, for its painting
//   lead   the button at the top left (stop, or back to the slide before)
//   onskip adds a Skip button (writing only)
// Each exercise module's render(area, item, ctx) returns a Promise that resolves once I've answered.
// Writing is self-checked, so it's counted in `written`, not in the score.
export async function runSet(container, items, ctx) {
  const words = await loadWords().catch(() => []);
  const results = [];
  let written = 0;
  let combo = 0;
  let shownAt = 0;
  let onMain = null;

  // ---------- The frame ----------
  const art = el('div', { class: 'quiz-art', 'aria-hidden': 'true' });
  const segs = el('div', { class: 'segs', role: 'progressbar', 'aria-label': 'Questions done', 'aria-valuemin': '0', 'aria-valuemax': String(items.length) }, items.map(() => el('span')));
  segs.classList.toggle('is-single', items.length < 2);
  const comboChip = el('span', { class: 'combo', 'aria-hidden': 'true' });
  const star = el('span', { class: 'quiz-star' });
  const area = el('div', { class: 'exercise' });
  const fb = el('div', { class: 'feedback', 'aria-live': 'polite' });
  const extra = el('span', { class: 'quiz-extra' });
  const main = el('button', { class: 'btn quiz-main-btn', type: 'button', onclick: () => { if (performance.now() - shownAt > 250) onMain?.(); } });
  const bar = el('div', { class: 'quiz-bar' }, el('span', { class: 'fb-mark', 'aria-hidden': 'true' }), fb, el('div', { class: 'quiz-actions' }, extra, main));

  container.replaceChildren(el('div', { class: 'quiz' },
    art,
    el('div', { class: 'quiz-body' },
      el('div', { class: 'quiz-head' },
        ctx.lead && el('button', { class: 'icon-btn', type: 'button', 'aria-label': ctx.lead.label, title: ctx.lead.label, onclick: ctx.lead.run }, icon(ctx.lead.icon)),
        segs, comboChip, star),
      area,
      el('div', { class: 'quiz-foot' }, bar))));

  // What exercises use to talk to the frame.
  const ui = {
    // kind: 'ok' | 'warn' | 'bad' | '' ; no nodes = just the word for it
    say(kind, ...nodes) {
      bar.dataset.kind = kind;
      bar.firstChild.replaceChildren(kind ? icon(kind === 'bad' ? 'close' : 'check') : '');
      const word = { ok: PRAISE[results.length % PRAISE.length], warn: 'Gần đúng', bad: 'Chưa đúng' }[kind];
      fb.replaceChildren(...[word && el('strong', { class: 'fb-word', lang: 'vi' }, word), ...nodes].filter(Boolean));
      if (kind) showArt(ctx.wordOf?.get(items[at])?.art ?? artFor(viText(items[at]), words, shown));
      if (kind) segs.children[at]?.setAttribute('class', kind === 'bad' ? 'is-bad' : 'is-ok');
    },
    action(label, run, { disabled = false } = {}) {
      main.textContent = label;
      main.disabled = disabled;
      main.classList.toggle('is-hidden', !label);
      onMain = run;
    },
    enable(on) { main.disabled = !on; },
    extra(label, run) {
      extra.replaceChildren(...(label ? [el('button', { class: 'btn btn-secondary', type: 'button', onclick: run }, label)] : []));
    },
    press: () => main.click(),
  };

  // A landscape while I answer (the word's own painting would give it away), then the painting.
  const sceneFrom = Math.floor(Math.random() * SCENES.length);
  let at = 0;
  let shown = null;
  function showArt(name) {
    if (name === shown) return;
    shown = name;
    const img = el('img', { src: artURL(name), alt: '', width: '900', height: '1200' });
    art.append(img);
    setTimeout(() => { while (art.children.length > 1 && art.lastChild !== art.firstChild) art.firstChild.remove(); }, 500);
  }
  const sceneOf = (i) => SCENES[(sceneFrom + i) % SCENES.length];

  // 1–6 pick an option.
  const onKey = (e) => {
    if (!area.isConnected) return document.removeEventListener('keydown', onKey);
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea')) return;
    if (/^[1-9]$/.test(e.key)) area.querySelectorAll('.option:not(:disabled)')[e.key - 1]?.click();
  };
  document.addEventListener('keydown', onKey);

  // ---------- One question after another ----------
  for (; at < items.length; at++) {
    const item = items[at];
    segs.setAttribute('aria-valuenow', String(at));
    segs.children[at].className = 'is-now';
    star.replaceChildren(...(TYPES[item.type] ? [saveToggle(item, ctx.from ?? '')] : []));
    showArt(sceneOf(at));
    if (items[at + 1]) new Image().src = artURL(sceneOf(at + 1));
    ui.say('');
    ui.action('');
    ui.extra('');
    const holder = el('div', { class: `ex ex-${item.type}` });
    area.replaceChildren(holder);
    area.scrollTop = 0;

    const mod = TYPES[item.type];
    if (!mod) holder.append(el('p', { class: 'error-text' }, `Unknown exercise type "${item.type}". Skipped.`));
    const res = mod ? await mod.render(holder, item, { ...ctx, ui }) : { correct: false, skipped: true };
    if (res.ungraded) { segs.children[at].className = 'is-ok'; written++; continue; }

    if (!res.skipped) {
      play(res.correct ? 'right' : 'wrong');
      combo = res.correct ? combo + 1 : 0;
      comboChip.replaceChildren(...(combo >= 3 ? [icon('flame'), String(combo)] : []));
      comboChip.classList.toggle('is-on', combo >= 3);
    }
    shownAt = performance.now(); // so a held Enter key doesn't run past the answer
    const next = new Promise((r) => ui.action(at === items.length - 1 ? 'Finish' : 'Next', r));
    // Typed answers keep the focus (and the phone's keyboard) where it is; Enter moves on from there.
    if (!area.contains(document.activeElement) || !document.activeElement.matches('input')) main.focus({ preventScroll: true });
    await next;
    // Read res.correct now: some exercises let me overrule the grade before moving on.
    if (!res.skipped) results.push({ item, correct: !!res.correct, tonesOff: !!res.tonesOff });
  }
  document.removeEventListener('keydown', onKey);
  recordAnswers(results);
  const correct = results.filter((r) => r.correct).length;
  const total = results.length;
  const score = total ? correct / total : 1;
  if (container.isConnected) play('done', score);
  return { correct, total, score, results, written };
}

// The end of a round: a ring that fills, a word for it, and falling petals for a good score.
// r: from runSet (or null for something without a score). extra: more to show. actions: buttons.
export function resultView(r, { extra, actions = [], title } = {}) {
  const scored = r && r.total > 0;
  const good = !scored || r.score >= 0.8;
  const word = title ?? (!scored ? 'Xong rồi!' : r.score >= 0.9 ? 'Xuất sắc!' : r.score >= 0.6 ? 'Khá lắm!' : 'Cố lên!');
  return el('div', { class: 'result' },
    good && el('div', { class: 'petals', 'aria-hidden': 'true' }, Array.from({ length: 18 }, (_, i) =>
      el('span', { style: `left:${(i * 5.6 + Math.random() * 5).toFixed(1)}%;animation-delay:${(Math.random() * 0.9).toFixed(2)}s;--turn:${Math.round(Math.random() * 500 - 250)}deg;--drift:${Math.round(Math.random() * 90 - 45)}px` }))),
    scored
      ? ring({ fraction: r.score, size: 148, width: 9, label: scoreText(r), center: el('span', { class: 'result-pct' }, `${Math.round(r.score * 100)}%`) })
      : el('span', { class: 'done-mark' }, icon('check')),
    el('p', { class: 'big-score', lang: 'vi' }, word),
    scored && el('p', { class: 'muted result-n' }, `${r.correct} of ${r.total}${r.written ? ` · ${r.written} written` : ''}`),
    extra,
    el('div', { class: 'row center' }, actions));
}

// One-line description of a question, for the My test list.
export function summarize(item) {
  switch (item.type) {
    case 'choose': return item.vi ? `${item.vi} · ${item.prompt}` : item.prompt;
    case 'gap': return item.text;
    case 'translate': return item.prompt;
    case 'reorder': return `${item.words.join(' ')}`;
    case 'match': return item.pairs.map((p) => p[0]).join(' · ');
    case 'tone': return item.ask === 'pick-the-word' ? `${item.tone}: ${item.options.join(' / ')}` : item.word;
    case 'writing': return item.prompt;
    default: return item.type;
  }
}

export const TYPE_LABELS = { choose: 'Quiz', gap: 'Gap', translate: 'Translate', reorder: 'Order', match: 'Match', tone: 'Tone', writing: 'Writing' };

// "4 of 5 (80%)", plus "· 2 written" when there was writing in the set.
export function scoreText({ correct, total, written = 0 }) {
  const w = written ? `${written} written` : '';
  if (!total) return w || '0 of 0';
  return `${correct} of ${total} (${Math.round((correct / total) * 100)}%)${w ? ` · ${w}` : ''}`;
}
