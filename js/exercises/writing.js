// Free writing with self-assessment. { prompt, model, hint? }
// ctx.forms: Map from knownForms(), used to flag words that look like a known
// word with marks missing or wrong (loaded here if not passed in).
// There's no automatic score: the result is { ungraded: true, ... }.
import { el, renderVi } from '../ui.js';
import { nfc, didYouMean } from '../vi.js';
import { knownForms } from '../content.js';

const CHECKS = ['Pronouns', 'Particles', 'Tones'];

// A lesson's writing block as a runnable exercise item (for My test).
// Built field by field so the same prompt always gives the same saved key.
export function toItem(w) {
  const item = { type: 'writing', prompt: w.prompt, model: w.model };
  if (w.hint) item.hint = w.hint;
  return item;
}

export function render(container, writing, { ui, forms, onskip }) {
  const formsReady = forms ? Promise.resolve(forms) : knownForms().catch(() => new Map());
  return new Promise((resolve) => {
    const area = el('textarea', {
      id: 'writing-text', lang: 'vi', class: 'writing-input', 'aria-label': 'Your Vietnamese', placeholder: 'Tiếng Việt',
      autocapitalize: 'sentences', autocorrect: 'off', spellcheck: 'false',
      oninput: () => ui.enable(!!area.value.trim()),
    });
    const hint = writing.hint && el('p', { class: 'hint-line' }, el('button', {
      class: 'link-btn', type: 'button', onclick: () => { hint.replaceChildren(writing.hint); area.focus(); },
    }, 'Hint'));
    const form = el('div', { class: 'write' }, el('div', { class: 'ask' }, el('p', { class: 'prompt' }, writing.prompt), hint), area);
    const result = el('div', { class: 'write', hidden: true, tabindex: '-1' });
    container.append(form, result);
    edit();

    function edit() {
      result.hidden = true;
      form.hidden = false;
      ui.say('');
      ui.extra(onskip && 'Skip', onskip);
      ui.action('Check', async () => {
        area.value = nfc(area.value).trim();
        showResult(area.value, await formsReady);
      }, { disabled: !area.value.trim() });
      requestAnimationFrame(() => area.focus({ preventScroll: true }));
    }

    function showResult(text, known) {
      // Wrap each syllable, then flag the ones that look like a known word with wrong marks.
      const mine = renderVi(text, 'p', 'writing-out');
      const flags = [];
      for (const syl of mine.querySelectorAll('.syl')) {
        const guesses = didYouMean(syl.textContent, known);
        if (guesses.length) {
          syl.classList.add('flagged');
          syl.title = `Did you mean ${guesses.join(' or ')}?`;
          flags.push([syl.textContent.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''), guesses]);
        }
      }
      const boxes = CHECKS.map((c, i) => el('label', { class: 'tick-chip' },
        el('input', { type: 'checkbox', id: `wcheck-${i}` }), el('span', {}, c)));

      result.replaceChildren(...[
        el('div', { class: 'compare' },
          el('div', { class: 'note-card' }, el('h3', {}, 'Yours'), mine),
          el('div', { class: 'note-card is-model' }, el('h3', {}, 'Model'), renderVi(writing.model, 'p', 'writing-out'))),
        flags.length > 0 && el('p', { class: 'flags', lang: 'vi' }, flags.slice(0, 4).map(([w, g]) => el('span', {},
          `${w} → `, ...g.flatMap((x, i) => [i ? ' / ' : '', el('strong', {}, x)]), '?'))),
        el('div', { class: 'row center', role: 'group', 'aria-label': 'Check yourself' }, boxes),
      ].filter(Boolean));
      form.hidden = true;
      result.hidden = false;
      result.focus({ preventScroll: true });
      ui.extra('Edit', edit);
      ui.action('Done', () => resolve({ done: true, ungraded: true, text, checks: boxes.map((b) => b.querySelector('input').checked) }));
    }
  });
}
