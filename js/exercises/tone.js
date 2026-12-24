// Tone exercises.
//   { ask: "name-the-tone", word: "má" }
//   { ask: "pick-the-word", tone: "hỏi", options: ["ma", "mả", "mã"] }
// Words are shown with plainVi (no tone colours) so the answer isn't given away.
// Every tone is drawn as the shape the voice makes, and played once I've answered.
import { el, plainVi } from '../ui.js';
import { toneOf, TONES, TONE_INFO } from '../vi.js';
import { toneShape } from '../icons.js';
import { playTone } from '../sound.js';
import { optionTiles } from './common.js';

const after = (tone) => setTimeout(() => playTone(tone), 450); // once the right/wrong chord has landed

export function render(container, item, { ui }) {
  return new Promise((resolve) => {
    const pickWord = item.ask === 'pick-the-word';
    const tone = pickWord ? item.tone : toneOf(item.word);
    const answer = pickWord ? item.options.findIndex((w) => toneOf(w) === tone) : TONES.indexOf(tone);

    const tiles = pickWord
      ? optionTiles(item.options, { lang: 'vi', onpick: pick, draw: (w) => [w, el('span', { class: 'opt-shape' }, toneShape(toneOf(w)))] })
      : optionTiles(TONES, { lang: 'vi', onpick: pick, draw: (t) => [toneShape(t), `${t} ${TONE_INFO[t].mark}`] });

    container.append(
      el('div', { class: 'ask' }, pickWord
        ? [el('p', { class: 'tone-ask', lang: 'vi' }, toneShape(tone), item.tone), el('p', { class: 'prompt' }, TONE_INFO[tone].desc)]
        : [el('p', { class: 'prompt' }, 'Which tone?'), plainVi(item.word, 'p', 'tone-word')]),
      el('div', { class: `options ${pickWord ? 'options-words' : 'options-tones'}`, role: 'group', 'aria-label': pickWord ? 'Words' : 'Tones' }, tiles.buttons));

    function pick(i) {
      const correct = pickWord ? toneOf(item.options[i]) === tone : i === answer;
      tiles.mark(correct ? i : answer, i);
      ui.say(correct ? 'ok' : 'bad', !pickWord && el('p', {}, el('span', { lang: 'vi' }, tone), ` · ${TONE_INFO[tone].desc}`));
      after(tone);
      resolve({ correct });
    }
  });
}
