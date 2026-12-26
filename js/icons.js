// Line icons, drawn on a 24×24 grid. They take the text colour around them.
const PATHS = {
  today: '<path d="M4 4v16M9 4v16M14 4v16M20 4v16M3 4h18M3 20h18"/>', // five hanging panels
  lessons: '<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2zM12 6.5v13"/>',
  stories: '<path d="M4 5.5c4-2 12-2 16 0M4 5.5V18c4-2 12-2 16 0V5.5M7.5 14.500l3-4 2.500 3 1.500-1.800 2 2.500"/>', // a hanging scroll with hills on it
  practice: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1zM14 7l3 3"/>',
  bank: '<rect x="4" y="7" width="12" height="14" rx="2.5"/><path d="M8.5 3.5H17A3 3 0 0 1 20 6.5V16"/>',
  progress: '<path d="M4 20h16M7 16v-4M12 16V6M17 16v-7"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  shuffle: '<path d="M4 7h3c4 0 6 10 10 10h3M4 17h3c1.5 0 2.7-1.4 3.7-3M13.3 10c1-1.6 2.2-3 3.7-3h3M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  star: '<path d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/>',
  'star-on': '<path fill="currentColor" d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"/>',
  edit: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10.2 11v5M13.8 11v5"/>',
  repeat: '<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L20 9.5M20 4.5v5h-5M19.5 12a7.5 7.5 0 0 1-13 5.1L4 14.5M4 19.5v-5h5"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
  flame: '<path d="M12 3.5c.6 3.2 5.5 5.2 5.5 10.2a5.5 5.5 0 0 1-11 0c0-2 1-3.4 2.2-4.6.3 1.6 1 2.3 1.8 2.6C10.200 8.500 10.600 5.700 12 3.500z"/>',
  flag: '<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>',
};

// The six tones as the shape the voice makes (Northern).
const TONE_PATHS = {
  ngang: '<path d="M4 12h24"/>',
  huyền: '<path d="M4 7c8 1 16 4 24 10"/>',
  sắc: '<path d="M4 17c10-.5 18-4 24-12"/>',
  hỏi: '<path d="M4 9c3 7 6 9.500 11 9.500S24 15 28 6"/>',
  ngã: '<path d="M4 14c4 1 7 1.500 9.500 1.500M18.500 12C22 10.500 26 7 28 3.500"/>',
  nặng: '<path d="M6 7c6 .5 9 3 11 8"/><circle cx="18" cy="20.500" r="1.200" fill="currentColor"/>',
};
export function toneShape(tone) {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="tone-shape" data-tone="${tone}" viewBox="0 0 32 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${TONE_PATHS[tone]}</svg>`;
  return t.content.firstChild;
}

export function icon(name, cls = '') {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${PATHS[name]}</svg>`;
  return t.content.firstChild;
}
