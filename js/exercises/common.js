// Shared bits for exercises: answer tiles, the typed input, grading on submit, and the diff display.
import { el, renderVi } from '../ui.js';
import { icon } from '../icons.js';
import { grade, diff, norm } from '../vi.js';

// Tiles to pick from. The number on each one turns into ✓ or ✗ in the same spot, so nothing moves.
// draw(option, i) gives a tile's content. Returns { buttons, mark(rightIndex, pickedIndex) }.
export function optionTiles(options, { lang, onpick, draw = (o) => o }) {
  const keys = options.map((_, i) => el('span', { class: 'opt-key', 'aria-hidden': 'true' }, String(i + 1)));
  const buttons = options.map((o, i) => el('button', { type: 'button', class: 'option', lang, onclick: () => onpick(i) },
    keys[i], el('span', { class: 'opt-text' }, draw(o, i))));
  function mark(right, picked) {
    buttons.forEach((b, i) => {
      b.disabled = true;
      const state = i === right ? 'is-right' : i === picked ? 'is-wrong' : 'is-off';
      b.classList.add(state);
      if (state !== 'is-off') keys[i].replaceChildren(icon(i === right ? 'check' : 'close'));
    });
  }
  return { buttons, mark };
}

// Text input set up for Vietnamese typing: no autocorrect/capitalise/spellcheck.
export function answerInput(attrs = {}) {
  return el('input', {
    type: 'text', class: 'answer-input', autocomplete: 'off', autocapitalize: 'off',
    autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', ...attrs,
  });
}

const size = (parts, keep) => parts.filter(keep).reduce((n, s) => n + [...s.text].length, 0);
// Count of characters that aren't "same" in the diff: lower = closer.
const distance = (answer, expected) => size(diff(answer, expected), (s) => s.status !== 'same');

export function closest(answer, accepted) {
  return [...accepted].sort((a, b) => distance(answer, a) - distance(answer, b))[0];
}

// Near enough that marking up the mistakes helps (otherwise just show the answer).
export const isNear = (answer, expected) => size(diff(answer, expected), (s) => s.status === 'same' || s.status === 'tone') >= [...expected].length * 0.5;

// Corrected version of my answer with each kind of mistake highlighted.
export function renderDiff(answer, expected, lang = 'vi', tag = 'p') {
  const line = el(tag, { class: 'diff', lang });
  const show = (t) => (/^\s+$/.test(t) ? '␣' : t);
  for (const s of diff(answer, expected)) {
    if (s.status === 'same') line.append(s.text);
    else if (s.status === 'extra') line.append(el('del', { class: 'd-extra', title: 'You typed this; it isn\'t needed' }, show(s.text)));
    else if (s.status === 'missing') line.append(el('ins', { class: 'd-missing', title: 'Missing' }, show(s.text)));
    else line.append(el('mark', { class: `d-${s.status}`, title: `You typed "${s.typed}"` }, s.text));
  }
  return line;
}

// Wait for Enter or Check, then grade. Grading only on submit matters: Telex/VNI build letters
// over several keystrokes. Once graded, Enter goes to the next question.
// showWrong(answer, best): what to put in the bar when it's not right.
// Resolves with { correct, tonesOff, answer }.
export function gradeOnSubmit(form, input, { ui, accepted, mode, lang = 'vi', showWrong, onGraded }) {
  return new Promise((resolve) => {
    let given = null;
    // The input stays editable-looking so the phone's keyboard doesn't close and shove the page about.
    input.addEventListener('beforeinput', (e) => { if (given != null) e.preventDefault(); });
    input.addEventListener('input', () => {
      if (given != null) input.value = given;
      else ui.enable(!!input.value.trim());
    });
    ui.action('Check', () => form.requestSubmit(), { disabled: true });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (given != null) return ui.press();
      if (!input.value.trim()) return input.focus();
      const answer = given = input.value;

      const g = grade(answer, accepted, mode);
      const res = { correct: g.pass, tonesOff: g.result === 'tones-off', answer };
      const best = g.matched ?? closest(answer, accepted);
      const wrong = showWrong ?? ((a, b) => (isNear(a, b) ? renderDiff(a, b, lang) : lang === 'vi' ? renderVi(b, 'p', 'answer-shown') : el('p', { class: 'answer-shown' }, b)));
      input.classList.add(g.pass ? 'is-right' : 'is-wrong');

      if (g.result === 'correct') {
        // In ignore-marks mode a "correct" answer may still lack marks: show the real spelling.
        ui.say('ok', norm(answer) !== norm(best) && wrong(answer, best));
      } else if (g.result === 'tones-off') {
        ui.say(g.pass ? 'warn' : 'bad', wrong(answer, best));
      } else {
        ui.say('bad', wrong(answer, best));
      }
      onGraded?.(res, g);
      resolve(res);
    });
  });
}
