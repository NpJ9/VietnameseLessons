// The short stories (data/stories.txt) and what each word in them means (data/story-words.txt).
//   # id | title | English title      starts a story; a blank line starts a page
//   Vietnamese = English              one line; words that belong together are joined with _
//   em{younger brother}               a meaning just for here, instead of the one in story-words.txt
// Each story has three paintings, img/story-<id>-1 to -3, shared out evenly over its pages.
import { nfc } from './vi.js';

export const PICTURES = 3;
const WORD = /([\p{L}\p{M}]+(?:_[\p{L}\p{M}]+)*)(?:\{([^}]*)\})?/gu;

export function parseStories(text) {
  const stories = [];
  let page = null;
  for (const raw of nfc(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { page = null; continue; }
    if (line.startsWith('# ')) {
      const [id, vi, en] = line.slice(2).split(' | ');
      stories.push({ id, vi, en, pages: [] });
      page = null;
      continue;
    }
    if (!page) stories.at(-1).pages.push(page = []);
    const [vi, en = ''] = line.split(' = ');
    page.push({ vi, en });
  }
  return stories;
}

export function parseMeanings(text) {
  const rows = nfc(text).split(/\r?\n/).filter((l) => l.includes(' | ') && !l.startsWith('#'));
  return new Map(rows.map((l) => l.split(' | ').map((s) => s.trim())));
}

// A line as pieces in order: plain strings (spaces, punctuation) and words { vi, en }.
export function pieces(line, meanings) {
  const out = [];
  let at = 0;
  for (const m of line.matchAll(WORD)) {
    if (m.index > at) out.push(line.slice(at, m.index));
    at = m.index + m[0].length;
    const shown = m[1].replaceAll('_', ' ');
    // Names are listed with their capitals; anything else may only have one for starting a sentence.
    const key = [shown, shown[0].toLowerCase() + shown.slice(1), shown.toLowerCase()].find((k) => meanings.has(k)) ?? shown.toLowerCase();
    out.push({ shown, vi: key, en: m[2] ?? meanings.get(key) ?? '' });
  }
  if (at < line.length) out.push(line.slice(at));
  return out;
}

export const storyArt = (story, page) => `story-${story.id}-${Math.floor((page * PICTURES) / story.pages.length) + 1}`;

let loading = null;
export function loadStories() {
  const get = async (url) => {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${url} (${res.status})`);
    return res.text();
  };
  loading ||= Promise.all([get('data/stories.txt'), get('data/story-words.txt')])
    .then(([stories, words]) => ({ stories: parseStories(stories), meanings: parseMeanings(words) }))
    .catch((err) => { loading = null; throw err; });
  return loading;
}
