// One lesson as a slideshow: one big card at a time.
// Slides: each dialogue line → each key phrase → grammar → examples → exercises → writing → done.
import { el, renderVi, REGION_LABELS } from '../ui.js';
import { loadLesson, loadUnits, lessonOrder } from '../content.js';
import { getSettings, recordLesson, setDaily } from '../store.js';
import { runSet, resultView } from '../exercises/index.js';
import * as writingEx from '../exercises/writing.js';
import { loadWords, artForNote, artURL, unitArt } from '../words.js';
import { slideshow, slideArt } from '../slides.js';
import { saveButton } from '../save-button.js';

export async function render(container, id) {
  let lesson;
  try {
    lesson = await loadLesson(id);
  } catch {
    container.append(el('section', { class: 'wrap stack' },
      el('h1', {}, 'Lesson not found'),
      el('a', { class: 'btn', href: '#/lessons' }, 'All lessons')));
    return;
  }
  const order = await lessonOrder();
  const nextId = order[order.indexOf(id) + 1];
  // Last lesson of a unit: the summary offers the module test.
  const unit = (await loadUnits()).units.find((u) => u.lessons.includes(id));
  const testUnit = unit && unit.lessons[unit.lessons.length - 1] === id ? unit : null;

  // Each line and phrase gets the painting for its most telling word, or the unit's own.
  const words = await loadWords().catch(() => []);
  const art = (vi, en) => slideArt(artURL(artForNote(vi, en, words, unitArt(unit?.n))));

  // ---------- The slide list ----------
  const lines = lesson.dialogue.lines;
  const speakers = [...new Set(lines.map((l) => l.who))];
  const slides = [
    ...lines.map((line, i) => ({ kind: 'line', section: 'Dialogue', n: i + 1, of: lines.length, line, prev: lines[i - 1] })),
    ...lesson.phrases.map((p, i) => ({ kind: 'phrase', section: 'Phrases', n: i + 1, of: lesson.phrases.length, p })),
    { kind: 'grammar', section: 'Grammar' },
    { kind: 'examples', section: 'Examples' },
    { kind: 'exercises', section: 'Exercises', own: true },
    { kind: 'writing', section: 'Writing', own: true },
    { kind: 'summary', section: 'Done', own: true },
  ];
  const lead = { icon: 'left', label: 'Previous', run: () => show.go(-1) };
  let result = null; // from runSet, once the exercises are finished

  const enOpt = (text) => el('p', { class: 'en-opt slide-en' }, text);
  const note = (text) => text && el('p', { class: 'slide-note' }, text);

  // A line of dialogue as a speech bubble; the second speaker answers from the right.
  function bubble(line, big) {
    const k = speakers.indexOf(line.who);
    return el('div', { class: `say ${k % 2 ? 'say-right' : ''} ${big ? 'say-big' : 'say-prev'}` },
      el('span', { class: `say-who who-${k % 3}`, 'aria-hidden': 'true' }, [...line.who][0]),
      el('div', { class: 'say-bubble' },
        big && el('span', { class: 'say-name' }, line.who),
        renderVi(line.vi, 'p', big ? 'slide-vi' : ''),
        big && enOpt(line.en)));
  }

  // ---------- Slide renderers: each fills the card ----------
  const draw = {
    line(card, s) {
      card.classList.add('has-art');
      card.append(art(s.line.vi, s.line.en), el('div', { class: 'slide-body' },
        saveButton(s.line),
        el('div', { class: 'slide-center chat' }, s.prev && bubble(s.prev, false), bubble(s.line, true), note(s.line.note))));
    },

    phrase(card, { p }) {
      card.classList.add('has-art');
      card.append(art(p.standard || p.vi, p.en), el('div', { class: 'slide-body' },
        saveButton(p),
        el('div', { class: 'slide-center' },
          (p.register !== 'neutral' || p.region !== 'all') && el('span', { class: 'meta' },
            p.register !== 'neutral' && el('span', { class: 'badge' }, p.register),
            p.region !== 'all' && el('span', { class: 'badge badge-region' }, REGION_LABELS[p.region])),
          renderVi(p.vi, 'p', 'slide-vi'),
          p.standard && el('p', { class: 'standard' }, '= ', renderVi(p.standard)),
          enOpt(p.en),
          note(p.note))));
    },

    grammar(card) {
      card.classList.add('has-art');
      card.append(slideArt(artURL(unitArt(unit?.n))), el('div', { class: 'slide-body' },
        el('div', { class: 'slide-center slide-left' },
          el('h2', { class: 'grammar-title' }, lesson.grammar.title),
          el('p', { class: 'explain' }, lesson.grammar.explain))));
    },

    examples(card) {
      const list = lesson.grammar.examples;
      card.classList.add('has-art');
      card.append(slideArt(artURL(unitArt(unit?.n))), el('div', { class: 'slide-body' }, el('div', { class: 'slide-center' },
        el('ul', { class: `examples ${list.length > 4 ? 'is-many' : ''}` }, list.map((ex) => el('li', {}, renderVi(ex.vi, 'p', 'example-vi'), el('p', { class: 'en-opt muted' }, ex.en)))))));
    },

    exercises(card) {
      if (result) return score(card);
      runSet(card, lesson.exercises, { gradeMode: getSettings().gradeMode, from: id, lead }).then((r) => {
        if (!card.isConnected) return; // moved away mid-way
        result = r;
        recordLesson(id, r.score);
        score(card);
      });
    },

    writing(card) {
      runSet(card, [writingEx.toItem(lesson.writing)], { from: id, lead, onskip: () => show.go(1) }).then(() => {
        setDaily('writing', true);
        if (card.isConnected) show.go(1);
      });
    },

    summary(card) {
      card.append(resultView(result, {
        actions: [
          testUnit && el('a', { class: 'btn btn-big', href: `#/test/${testUnit.n}` }, 'Module test'),
          nextId && el('a', { class: `btn btn-big ${testUnit ? 'btn-secondary' : ''}`, href: `#/lesson/${nextId}` }, 'Next lesson'),
          el('a', { class: `btn btn-big ${nextId || testUnit ? 'btn-secondary' : ''}`, href: '#/lessons' }, 'All lessons')],
      }));
    },
  };

  function score(card) {
    card.replaceChildren(resultView(result, {
      actions: [
        el('button', { class: 'btn btn-big', type: 'button', onclick: () => show.go(1) }, 'Next'),
        el('button', { class: 'btn btn-big btn-secondary', type: 'button', onclick: () => { result = null; show.show(show.index()); } }, 'Again')],
    }));
    card.querySelector('.btn').focus({ preventScroll: true });
  }

  const show = slideshow({ title: lesson.title, back: '#/lessons', slides, draw });
  container.append(show.node);
  show.show(0);
  return show.cleanup; // the router calls this when leaving the page
}
