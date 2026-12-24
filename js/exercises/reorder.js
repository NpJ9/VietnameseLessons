// Put the words in order. { en, words } — words[] is the correct order.
// Each word is one chip that flies between its own slot below and the sentence above.
import { el, renderVi, shuffle, fly } from '../ui.js';
import { norm } from '../vi.js';

export function render(container, item, { ui }) {
  return new Promise((resolve) => {
    const words = item.words;
    // Shuffle until the order differs from the answer (when that's possible).
    let order = shuffle(words.map((_, i) => i));
    for (let t = 0; t < 10 && words.length > 1 && order.every((v, i) => words[v] === words[i]); t++) order = shuffle(order);

    const placed = []; // indices into words, in the order I tapped them
    const answerBox = el('div', { class: 'chips answer-chips', 'aria-label': 'Your sentence', role: 'group' });
    const chips = words.map((w, i) => el('button', { type: 'button', class: 'chip-word', lang: 'vi', onclick: () => move(i) }, w));
    const slots = words.map((_, i) => el('span', { class: 'chip-slot' }, chips[i]));
    const pool = el('div', { class: 'chips', 'aria-label': 'Words to use', role: 'group' }, order.map((i) => slots[i]));
    container.append(el('div', { class: 'ask' }, el('p', { class: 'translate-src' }, item.en)), answerBox, pool);

    // Hold every slot open and keep room for the whole sentence, so nothing moves while I build it.
    const hold = () => {
      for (const s of slots) { s.style.width = ''; s.style.height = ''; }
      if (placed.length) return;
      for (const [i, s] of slots.entries()) { s.style.width = `${chips[i].offsetWidth}px`; s.style.height = `${chips[i].offsetHeight}px`; }
      answerBox.style.height = `${pool.offsetHeight + 18}px`;
    };
    hold();
    document.fonts?.ready.then(hold);

    function move(i) {
      const k = placed.indexOf(i);
      fly(chips, () => {
        if (k < 0) { placed.push(i); answerBox.append(chips[i]); }
        else { placed.splice(k, 1); slots[i].append(chips[i]); }
      });
      if (k < 0) (pool.querySelector('.chip-word') ?? chips[i]).focus({ preventScroll: true });
      ui.enable(placed.length === words.length);
    }

    ui.action('Check', () => {
      const correct = norm(placed.map((i) => words[i]).join(' ')) === norm(words.join(' '));
      for (const c of chips) c.disabled = true;
      answerBox.classList.add(correct ? 'is-right' : 'is-wrong');
      ui.say(correct ? 'ok' : 'bad', !correct && renderVi(words.join(' '), 'p', 'answer-shown'));
      resolve({ correct });
    }, { disabled: true });
  });
}
