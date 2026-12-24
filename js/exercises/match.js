// Match pairs. { pairs: [[left, right], ...], leftLang?, rightLang? }
// Tap one item on each side. Correct only if there were no mistakes.
import { el, shuffle } from '../ui.js';
import { icon } from '../icons.js';
import { play } from '../sound.js';

export function render(container, item, { ui }) {
  return new Promise((resolve) => {
    const pairs = item.pairs;
    let mistakes = 0;
    let matched = 0;
    const sel = { left: null, right: null };

    const make = (side, i, text, lang) => el('button', {
      type: 'button', class: 'match-item', lang, 'aria-pressed': 'false',
      dataset: { side, i: String(i) },
      onclick: (e) => choose(side, i, e.currentTarget),
    }, text);
    const col = (side, k, lang) => el('div', { class: 'match-col' }, shuffle(pairs.map((_, i) => i)).map((i) => make(side, i, pairs[i][k], lang)));

    function choose(side, i, btn) {
      const prev = sel[side];
      if (prev) prev.btn.setAttribute('aria-pressed', 'false');
      if (prev?.i === i) { sel[side] = null; return; } // tap again to deselect
      sel[side] = { i, btn };
      btn.setAttribute('aria-pressed', 'true');
      if (!sel.left || !sel.right) return;

      const { left, right } = sel;
      sel.left = sel.right = null;
      left.btn.setAttribute('aria-pressed', 'false');
      right.btn.setAttribute('aria-pressed', 'false');

      // Compare by text, so two pairs with the same English both work.
      if (pairs[left.i][1] === pairs[right.i][1]) {
        matched++;
        if (matched < pairs.length) play('step', matched);
        for (const b of [left.btn, right.btn]) {
          b.disabled = true;
          b.classList.add('is-matched');
          b.append(el('span', { class: 'match-tick' }, icon('check')));
        }
        if (matched === pairs.length) {
          const correct = mistakes === 0;
          ui.say(correct ? 'ok' : 'bad', !correct && el('p', {}, `${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}`));
          resolve({ correct });
        }
      } else {
        mistakes++;
        play('miss');
        for (const b of [left.btn, right.btn]) {
          b.classList.add('is-wrong');
          setTimeout(() => b.classList.remove('is-wrong'), 500);
        }
      }
    }

    container.append(el('div', { class: 'match-grid' }, col('left', 0, item.leftLang || 'vi'), col('right', 1, item.rightLang || 'en')));
  });
}
