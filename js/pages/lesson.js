// One lesson as a slideshow: one big card at a time.
// Slides: each dialogue line → each key phrase → grammar → exercises → writing → done.
import { el, renderVi, REGION_LABELS } from '../ui.js';
import { loadLesson, loadUnits, lessonOrder, knownForms } from '../content.js';
import { getSettings, recordLesson, setDaily } from '../store.js';
import { runSet, scoreText, saveToggle } from '../exercises/index.js';
import * as writingEx from '../exercises/writing.js';
import { loadWords, artFor, artURL, unitArt } from '../words.js';
import { slideshow, slideArt } from '../slides.js';
import { saveButton } from '../save-button.js';
import { icon } from '../icons.js';
import { play } from '../sound.js';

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
  const art = (vi) => slideArt(artURL(artFor(vi, words, unitArt(unit?.n))));

  // ---------- The slide list ----------
  const lines = lesson.dialogue.lines;
  const slides = [
    ...lines.map((line, i) => ({ kind: 'line', section: lesson.dialogue.title, n: i + 1, of: lines.length, line, prev: lines[i - 1] })),
    ...lesson.phrases.map((p, i) => ({ kind: 'phrase', section: 'Key phrases', n: i + 1, of: lesson.phrases.length, p })),
    { kind: 'grammar', section: 'Grammar' },
    { kind: 'exercises', section: 'Exercises' },
    { kind: 'writing', section: 'Writing' },
    { kind: 'summary', section: 'Done' },
  ];

  let exResult = null;   // { correct, total, score } once exercises are finished
  let writingDone = false;
  let recorded = false;

  const enOpt = (text) => el('p', { class: 'en-opt slide-en' }, text);
  const note = (text) => text && el('p', { class: 'note slide-note' }, text);

  // ---------- Slide renderers: each fills the card ----------
  const draw = {
    line(card, s) {
      card.classList.add('has-art');
      card.append(
        art(s.line.vi),
        el('div', { class: 'slide-body' },
          el('div', { class: 'slide-top' }, el('span', { class: 'who' }, s.line.who), saveButton(s.line)),
          el('div', { class: 'slide-center' },
            s.prev && renderVi(s.prev.vi, 'p', 'slide-prev'),
            renderVi(s.line.vi, 'p', 'slide-vi'),
            enOpt(s.line.en),
            note(s.line.note))));
    },

    phrase(card, s) {
      const p = s.p;
      card.classList.add('has-art');
      card.append(
        art(p.standard || p.vi),
        el('div', { class: 'slide-body' },
          el('div', { class: 'slide-top' },
            el('span', { class: 'meta' },
              p.register !== 'neutral' && el('span', { class: 'badge' }, p.register),
              p.region !== 'all' && el('span', { class: 'badge badge-region' }, REGION_LABELS[p.region])),
            saveButton(p)),
          el('div', { class: 'slide-center' },
            renderVi(p.vi, 'p', 'slide-vi'),
            p.standard && el('p', { class: 'standard' }, '= ', renderVi(p.standard)),
            enOpt(p.en),
            note(p.note))));
    },

    grammar(card) {
      const g = lesson.grammar;
      card.append(el('div', { class: 'slide-center slide-grammar' },
        el('h2', { class: 'grammar-title' }, g.title),
        el('p', { class: 'explain' }, g.explain),
        el('ul', { class: 'examples' }, g.examples.map((ex) =>
          el('li', {}, renderVi(ex.vi, 'p', 'example-vi'), enOpt(ex.en))))));
    },

    exercises(card) {
      const area = el('div', { class: 'slide-ex' });
      card.append(area);
      if (exResult) return showScore(area);
      runSet(area, lesson.exercises, { gradeMode: getSettings().gradeMode, lessonId: id }).then((r) => {
        if (!area.isConnected) return; // moved away mid-way
        exResult = r;
        showScore(area);
        show.refresh();
        show.focusNext();
      });
    },

    async writing(card) {
      const area = el('div', { class: 'slide-ex' });
      card.append(area);
      if (writingDone) {
        area.append(el('div', { class: 'slide-center' },
          el('span', { class: 'done-mark' }, icon('check')),
          el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => { writingDone = false; show.show(show.index()); } }, 'Again')));
        return;
      }
      const forms = await knownForms();
      if (!area.isConnected) return;
      area.append(el('div', { class: 'ex-head' }, el('span'), saveToggle(writingEx.toItem(lesson.writing), id)));
      writingEx.render(area, lesson.writing, { forms }).then(() => {
        writingDone = true;
        setDaily('writing', true);
        play('done');
        if (area.isConnected) show.go(1);
      });
    },

    summary(card) {
      if (!recorded && exResult) {
        recordLesson(id, exResult.score);
        recorded = true;
      }
      card.append(el('div', { class: 'slide-center' },
        el('span', { class: 'done-mark' }, icon('check')),
        el('p', { class: 'big-score' }, exResult ? scoreText(exResult) : ''),
        el('div', { class: 'row center' },
          testUnit && el('a', { class: 'btn', href: `#/test/${testUnit.n}` }, 'Module test'),
          nextId && el('a', { class: testUnit ? 'btn btn-secondary' : 'btn', href: `#/lesson/${nextId}` }, 'Next lesson'),
          el('a', { class: nextId || testUnit ? 'btn btn-secondary' : 'btn', href: '#/lessons' }, 'All lessons'),
          el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => { exResult = null; recorded = false; show.show(slides.findIndex((s) => s.kind === 'exercises')); } }, 'Redo exercises'),
        )));
    },
  };

  function showScore(area) {
    area.replaceChildren(el('div', { class: 'slide-center' },
      el('p', { class: 'big-score' }, scoreText(exResult)),
      el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => { exResult = null; show.show(show.index()); } }, 'Redo')));
  }

  const show = slideshow({
    title: lesson.title, back: '#/lessons', slides, draw,
    locked: () => slides[show.index()].kind === 'exercises' && !exResult,
    skip: () => slides[show.index()].kind === 'writing' && !writingDone,
    swipe: ['line', 'phrase', 'grammar'],
  });
  container.append(show.node);
  show.show(0);

  // Router calls this when leaving the page.
  return show.cleanup;
}
