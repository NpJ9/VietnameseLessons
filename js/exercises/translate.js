// Translate. { direction: "en-vi" | "vi-en", prompt, answers, free? }
import { el, renderVi } from '../ui.js';
import { answerInput, gradeOnSubmit } from './common.js';

export function render(container, item, { ui, gradeMode }) {
  const toVi = item.direction !== 'vi-en';
  const input = answerInput({
    lang: toVi ? 'vi' : 'en', 'aria-label': toVi ? 'Your Vietnamese' : 'Your English',
    placeholder: toVi ? 'Tiếng Việt' : 'English',
  });
  const form = el('form', {}, input);
  container.append(
    el('div', { class: 'ask' }, toVi ? el('p', { class: 'ex-vi' }, item.prompt) : renderVi(item.prompt, 'p', 'ex-vi')),
    form);
  requestAnimationFrame(() => input.focus({ preventScroll: true }));

  return gradeOnSubmit(form, input, {
    ui, accepted: item.answers,
    // English answers: tone handling is irrelevant, plain comparison.
    mode: toVi ? gradeMode : 'strict',
    lang: toVi ? 'vi' : 'en',
    onGraded: (res) => {
      // English (and any item marked `free`) can be phrased many ways, so let me overrule a "wrong" here.
      // The runner reads res.correct when I press Next.
      if ((!toVi || item.free) && !res.correct) {
        ui.extra('Mine is right too', () => { res.correct = true; ui.extra(''); ui.say('ok'); });
      }
    },
  });
}
