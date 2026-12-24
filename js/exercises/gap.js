// Fill the gap. { text: "Em chào ___ ạ.", en, answers, hint? }
import { el, renderVi } from '../ui.js';
import { answerInput, gradeOnSubmit, renderDiff, isNear } from './common.js';

export function render(container, item, { ui, gradeMode }) {
  const [before, after = ''] = item.text.split('___');
  const longest = Math.max(...item.answers.map((a) => [...a].length));
  const input = answerInput({
    lang: 'vi', 'aria-label': 'Missing word', class: 'answer-input gap-input',
    style: `width: ${Math.max(4, longest + 2)}ch`,
  });
  // The hint appears where its button was.
  const hint = el('p', { class: 'hint-line' }, item.hint && el('button', {
    class: 'link-btn', type: 'button',
    onclick: () => { hint.replaceChildren(item.hint); input.focus(); },
  }, 'Hint'));

  const form = el('form', { class: 'ask' },
    item.en && el('p', { class: 'prompt' }, item.en),
    // The input is glued to the punctuation after it, so a lone "." never wraps.
    el('p', { class: 'gap-line', lang: 'vi' }, renderVi(before.trimEnd()), ' ', input, /^\s/.test(after) ? ' ' : '', renderVi(after.trimStart())),
    item.hint && hint);
  container.append(form);
  requestAnimationFrame(() => input.focus({ preventScroll: true }));

  return gradeOnSubmit(form, input, {
    ui, accepted: item.answers, mode: gradeMode,
    // The whole sentence, with the right word in its place.
    showWrong: (answer, best) => el('p', { class: 'answer-shown', lang: 'vi' },
      before, isNear(answer, best) ? renderDiff(answer, best, 'vi', 'strong') : el('strong', {}, best), after),
  });
}
