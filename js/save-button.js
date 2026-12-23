// "+" saves "Vietnamese = English" to the bank as one note. Only on click, never automatically.
import { el, toast } from './ui.js';
import { getBank, addEntry, splitNote } from './store.js';
import { norm } from './vi.js';
import { icon } from './icons.js';
import { play } from './sound.js';

// onsave runs after a save, for pages that list the bank.
export function saveButton(item, onsave) {
  const inBank = () => getBank().some((e) => norm(splitNote(e.text).front) === norm(item.vi));
  const btn = el('button', { type: 'button', class: 'icon-btn save-btn' });
  const draw = () => {
    const has = inBank();
    btn.replaceChildren(icon(has ? 'check' : 'plus'));
    btn.disabled = has;
    btn.title = has ? 'In your bank' : 'Save to bank';
    btn.setAttribute('aria-label', btn.title);
  };
  btn.addEventListener('click', () => {
    if (!addEntry(`${item.vi} = ${item.en}`)) return toast("Couldn't save.", 'error');
    play('save');
    toast('Saved to bank.', 'ok', 1800);
    draw();
    onsave?.();
  });
  draw();
  return btn;
}
