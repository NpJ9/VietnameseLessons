// Multiple choice. { prompt, vi?, options, answer, why?, optionsLang? }
import { el, renderVi } from '../ui.js';
import { optionTiles } from './common.js';

export function render(container, item, { ui }) {
  return new Promise((resolve) => {
    const tiles = optionTiles(item.options, { lang: item.optionsLang || 'vi', onpick: pick });
    container.append(
      el('div', { class: 'ask' },
        el('p', { class: 'prompt' }, item.prompt),
        item.vi && renderVi(item.vi, 'p', 'ex-vi')),
      el('div', { class: 'options', role: 'group', 'aria-label': 'Options' }, tiles.buttons));

    function pick(i) {
      const correct = i === item.answer;
      tiles.mark(item.answer, i);
      ui.say(correct ? 'ok' : 'bad', item.why && el('p', {}, item.why));
      resolve({ correct });
    }
  });
}
