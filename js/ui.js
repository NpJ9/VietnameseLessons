// Small DOM helpers shared by every page.
import { nfc, toneOf, TONE_INFO } from './vi.js';
import { getSettings } from './store.js';
import { toneShape } from './icons.js';

// el('button', { class: 'btn', onclick: fn }, 'Save') → <button class="btn">Save</button>
// Attributes starting with "on" become event listeners; null/false are skipped.
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className = v;
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k === 'value') continue; // set after children, so <select> has its options
    else if (k in node && typeof v !== 'string') node[k] = v; // e.g. checked, hidden
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : String(c));
  }
  if (attrs && attrs.value != null) node.value = attrs.value;
  return node;
}

// Vietnamese text with each syllable in <span class="syl" data-tone="…">.
// Spaces and line breaks are kept as plain text between the spans.
export function renderVi(text, tag = 'span', extraClass = '') {
  const wrap = el(tag, { lang: 'vi', class: `vi ${extraClass}`.trim() });
  for (const part of nfc(text).split(/(\s+)/)) {
    if (!part) continue;
    if (/^\s+$/.test(part)) wrap.append(part);
    else wrap.append(el('span', { class: 'syl', 'data-tone': toneOf(part) }, part));
  }
  return wrap;
}

// Brief message at the bottom. type: 'info' | 'ok' | 'warn' | 'error'
// action: { label, run } adds a button, e.g. Undo.
export function toast(message, type = 'info', ms = 3500, action = null) {
  let box = document.getElementById('toasts');
  if (!box) {
    box = el('div', { id: 'toasts', 'aria-live': 'polite' });
    document.body.append(box);
  }
  const t = el('div', { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' }, el('span', {}, message),
    action && el('button', { type: 'button', class: 'toast-action', onclick: () => { t.remove(); action.run(); } }, action.label));
  box.append(t);
  setTimeout(() => {
    t.classList.add('leaving');
    setTimeout(() => t.remove(), 300);
  }, ms);
}

// Save an object as a .json file via a temporary download link.
export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Open a file picker and resolve with the parsed JSON (or null if cancelled).
export function pickJSONFile() {
  return new Promise((resolve, reject) => {
    const input = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return resolve(null);
      try {
        resolve(JSON.parse(await file.text()));
      } catch {
        reject(new Error('That file is not valid JSON.'));
      }
    });
    document.body.append(input);
    input.click();
  });
}

export { today } from './store.js';

// Vietnamese text with no syllable spans: no tone colours, no popover.
// Used where showing the tone would give away a quiz answer.
export function plainVi(text, tag = 'span', extraClass = '') {
  return el(tag, { lang: 'vi', class: `vi ${extraClass}`.trim() }, nfc(text));
}

// Fisher–Yates shuffle, returns a new array.
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Move things in the page (change) and let each node travel from where it was to where it is now.
export function fly(nodes, change) {
  if (calm()) return change();
  const old = nodes.map((n) => n.getBoundingClientRect());
  change();
  nodes.forEach((n, i) => {
    const r = n.getBoundingClientRect();
    const dx = old[i].left - r.left, dy = old[i].top - r.top;
    if (dx || dy) n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, {}], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}

// Body classes driven by settings: tone colours on/off, English shown/hidden.
export function applySettings(s = getSettings()) {
  document.body.classList.toggle('tone-colours', !!s.toneColours);
  document.body.classList.toggle('hide-en', !s.showEnglish);
}

// ---------- Tone popover ----------
// One popover for the whole app. A single document-level click listener
// (event delegation) catches clicks on any .syl, wherever it is.
let pop = null;
let popFor = null;

function hidePop() {
  if (pop) pop.hidden = true;
  popFor = null;
}

function showPop(syl) {
  const tone = syl.dataset.tone;
  const info = TONE_INFO[tone];
  if (!info) return;
  if (!pop) {
    pop = el('div', { id: 'tone-pop', role: 'status' });
    document.body.append(pop);
  }
  pop.replaceChildren(
    el('span', { class: 'pop-head' },
      el('span', { lang: 'vi', class: 'pop-mark', 'data-tone': tone }, info.mark),
      el('strong', { lang: 'vi' }, tone),
      el('span', {}, info.desc),
      toneShape(tone),
    ),
    el('span', { class: 'pop-how' }, info.how),
  );
  popFor = syl;
  placePop(pop, syl);
}

// Shows a popover under some text, or above it where there's no room below.
export function placePop(box, target) {
  box.hidden = false;
  const lines = target.getClientRects(); // a phrase can run over two lines: point at the first
  const r = lines[0] ?? target.getBoundingClientRect();
  const w = box.offsetWidth, h = box.offsetHeight;
  const maxLeft = document.documentElement.clientWidth - w - 8;
  const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, maxLeft));
  const top = r.bottom + 6 + h > window.innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6;
  box.style.left = `${left + window.scrollX}px`;
  box.style.top = `${top + window.scrollY}px`;
}

export function initTonePopover() {
  document.addEventListener('click', (e) => {
    const syl = e.target.closest?.('.syl');
    // Skip syllables inside buttons/links/labels: there the click means something else.
    if (!syl || syl.closest('button, a, label, [role="button"], [data-no-pop]')) {
      if (!e.target.closest?.('#tone-pop')) hidePop();
      return;
    }
    if (popFor === syl) hidePop();
    else showPop(syl);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hidePop(); });
  window.addEventListener('resize', hidePop);
  window.addEventListener('hashchange', hidePop);
}

export const REGION_LABELS = { all: 'All regions', north: 'North', central: 'Central', south: 'South' };
