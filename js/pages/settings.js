import { el, toast, downloadJSON, pickJSONFile, today, applySettings } from '../ui.js';
import { TONES, TONE_INFO } from '../vi.js';
import { play } from '../sound.js';
import { getSettings, setSettings, exportAll, importAll, hasExtras, resetProgress } from '../store.js';

const MODES = [
  ['strict', 'Strict', 'tones must be right'],
  ['tone-lenient', 'Tone-lenient', 'wrong tone passes, with a warning'],
  ['ignore-marks', 'Ignore marks', 'letters only'],
];

export function render(container) {
  const settings = getSettings();
  const save = (patch) => {
    if (!setSettings(patch)) return toast("Couldn't save.", 'error');
    applySettings();
  };

  const modeGroup = el('fieldset', { class: 'card' },
    el('legend', {}, 'Grading'),
    MODES.map(([value, label, help]) =>
      el('label', { class: 'radio' },
        el('input', { type: 'radio', name: 'gradeMode', value, checked: settings.gradeMode === value, onchange: () => save({ gradeMode: value }) }),
        el('span', {}, el('strong', {}, label), el('span', { class: 'muted radio-help' }, help)),
      )),
  );

  const toggle = (key, label) => el('label', { class: 'switch-row' }, label,
    el('input', { type: 'checkbox', role: 'switch', class: 'switch', checked: !!settings[key], onchange: (e) => { save({ [key]: e.target.checked }); if (key === 'sound') { window.dispatchEvent(new Event('soundchange')); play('on'); } } }));

  const displayCard = el('fieldset', { class: 'card' },
    el('legend', {}, 'Display and sound'),
    toggle('sound', 'Sound effects'),
    toggle('showEnglish', 'Show English'),
    toggle('toneColours', 'Tone colours'),
    el('p', { class: 'tone-legend', 'aria-label': 'Tone colour key' },
      TONES.map((t) => el('span', { class: 'legend-syl', 'data-tone': t, lang: 'vi' }, `${TONE_INFO[t].mark} ${t}`))),
  );

  const dataCard = el('section', { class: 'card stack-sm' },
    el('h2', {}, 'Data'),
    el('div', { class: 'row' },
      el('button', { class: 'btn', onclick: () => downloadJSON(`tieng-viet-daily-${today()}.json`, exportAll()) }, 'Export'),
      el('button', { class: 'btn btn-secondary', onclick: onImport }, 'Import…'),
      el('button', { class: 'btn btn-danger-quiet', onclick: () => {
        if (!confirm('Reset lessons, words and streak? Your bank stays.')) return;
        if (resetProgress()) toast('Progress reset.', 'ok');
      } }, 'Reset progress'),
    ),
  );

  // The Sound button in the side bar changes the same setting.
  const syncSound = () => { displayCard.querySelector('input').checked = getSettings().sound; };
  window.addEventListener('soundchange', syncSound);

  container.append(el('section', { class: 'wrap stack' },
    el('header', { class: 'page-head' }, el('h1', {}, 'Settings')),
    el('div', { class: 'settings-grid' }, modeGroup, displayCard, dataCard)));
  return () => window.removeEventListener('soundchange', syncSound);
}

async function onImport() {
  try {
    const data = await pickJSONFile();
    if (!data) return;
    const replaceOthers = hasExtras(data) &&
      confirm('Also replace your progress and settings with the ones in this file?\n(Cancel = only merge the bank.)');
    const r = importAll(data, { replaceOthers });
    toast(`Bank: ${r.added} added, ${r.skipped} already there.`, 'ok', 5000);
    if (replaceOthers) {
      applySettings();
      window.dispatchEvent(new HashChangeEvent('hashchange')); // redraw with imported settings
    }
  } catch (err) {
    toast(err.message, 'error', 6000);
  }
}
