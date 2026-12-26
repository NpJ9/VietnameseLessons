// One story, a painted page at a time.  #/story/cay-khe
// Tap a word for its meaning, or the blurred line under a sentence for its English.
import { el, placePop } from '../ui.js';
import { getSettings, recordStory } from '../store.js';
import { loadStories, pieces, storyArt } from '../stories.js';
import { artURL } from '../words.js';
import { toneOf } from '../vi.js';
import { slideshow, slideArt, enToggle } from '../slides.js';
import { saveButton } from '../save-button.js';

const RECAP = 8; // how many looked-up words fit on the last page

export async function render(container, id) {
  const { stories, meanings } = await loadStories();
  const at = stories.findIndex((s) => s.id === id);
  if (at < 0) return location.replace('#/stories');
  const story = stories[at];
  const looked = new Map(); // words I tapped, newest last

  // ---------- A word's meaning ----------
  const pop = el('div', { id: 'word-pop', class: 'pop', role: 'status', hidden: true });
  let open = null;
  function closePop() {
    pop.hidden = true;
    open?.classList.remove('is-open');
    open = null;
  }
  function openPop(node, w) {
    closePop();
    looked.delete(w.vi);
    looked.set(w.vi, w);
    node.classList.add('is-open', 'is-looked');
    open = node;
    pop.replaceChildren(el('span', { class: 'word-pop-vi', lang: 'vi' }, w.vi), saveButton(w), el('span', { class: 'word-pop-en' }, w.en));
    placePop(pop, node);
  }
  const word = (w) => el('span', {
    class: `story-word ${looked.has(w.vi) ? 'is-looked' : ''}`, role: 'button', tabindex: '0',
    onclick: (e) => (open === e.currentTarget ? closePop() : openPop(e.currentTarget, w)),
    onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } },
  }, w.shown.split(' ').flatMap((s, i) => [i ? ' ' : null, el('span', { class: 'syl', 'data-tone': toneOf(s) }, s)]));

  // ---------- Pages ----------
  const english = () => show.node.classList.toggle('all-en', !!getSettings().storyEnglish);
  const draw = {
    page(card, { lines, art, i }) {
      closePop();
      card.classList.add('has-art');
      const img = slideArt(artURL(art));
      img.decoding = 'sync'; // two pages share a picture, and it shouldn't blink between them
      card.append(img, el('div', { class: 'slide-body' }, el('div', { class: 'story-lines' }, lines.map((l) => {
        const en = el('button', { type: 'button', class: 'story-en', 'aria-label': `English: ${l.en}`, onclick: () => en.classList.toggle('is-open') }, el('span', {}, l.en));
        return el('div', { class: 'story-line' }, el('p', { class: 'story-vi', lang: 'vi' }, pieces(l.vi, meanings).map((p) => (typeof p === 'string' ? p : word(p)))), en);
      }))));
      if (i + 1 < story.pages.length) new Image().src = artURL(storyArt(story, i + 1));
    },

    end(card) {
      closePop();
      recordStory(story.id);
      const next = stories[(at + 1) % stories.length];
      const words = [...looked.values()].slice(-RECAP);
      card.classList.add('has-art');
      card.append(slideArt(artURL(storyArt(story, story.pages.length - 1))), el('div', { class: 'slide-body' }, el('div', { class: 'slide-center story-end' },
        el('h2', { class: 'slide-vi', lang: 'vi' }, 'Hết'),
        words.length > 0 && el('ul', { class: 'story-looked' }, words.map((w) => el('li', {},
          el('span', { class: 'story-looked-vi', lang: 'vi' }, w.vi), el('span', { class: 'muted small' }, w.en), saveButton(w)))),
        el('div', { class: 'row' },
          el('a', { class: 'btn btn-big', href: `#/story/${next.id}` }, 'Next story'),
          el('a', { class: 'btn btn-big btn-secondary', href: '#/stories' }, 'Done')))));
    },
  };

  const slides = [
    ...story.pages.map((lines, i) => ({ kind: 'page', section: '', n: i + 1, of: story.pages.length, lines, i, art: storyArt(story, i) })),
    { kind: 'end', section: '', own: true },
  ];
  const show = slideshow({ title: story.vi, back: '#/stories', slides, draw, end: enToggle('storyEnglish', () => english()) });
  show.node.classList.add('story');
  show.node.querySelector('h1').lang = 'vi';
  english();
  container.append(show.node);
  document.body.append(pop);
  show.show(0);

  const outside = (e) => { if (open && !e.target.closest?.('.story-word, #word-pop')) closePop(); };
  const onKey = (e) => { if (e.key === 'Escape') closePop(); };
  document.addEventListener('click', outside);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', closePop);
  return () => {
    show.cleanup();
    pop.remove();
    document.removeEventListener('click', outside);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', closePop);
  };
}
