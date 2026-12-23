// Five daily words as a slideshow: meet each word → activities built from the
// words' own sentences → writing → done.  #/words opens the start, #/words/3 the third word.
import { el, renderVi } from '../ui.js';
import { knownForms } from '../content.js';
import { getSettings, recordWords, setDaily } from '../store.js';
import { loadWords, getDay, wordsOf, artURL, findWord } from '../words.js';
import { dailySet, writingFromWords } from '../practice-gen.js';
import { runSet, scoreText, saveToggle } from '../exercises/index.js';
import * as writingEx from '../exercises/writing.js';
import { slideshow, slideArt } from '../slides.js';
import { saveButton } from '../save-button.js';
import { icon } from '../icons.js';
import { play } from '../sound.js';

// A sentence with the day's word picked out.
function sentenceWith(s, word) {
  const p = renderVi(s.vi, 'p', 'word-sentence');
  const at = findWord(s.vi, word);
  if (at) [...p.querySelectorAll('.syl')].slice(at[0], at[0] + at[1]).forEach((n) => n.classList.add('is-word'));
  return p;
}

export async function render(container, nParam) {
  const all = await loadWords();
  const five = wordsOf(all, getDay(all).ids);
  let set = dailySet(five);
  let writing = writingFromWords(five);
  let result = null;
  let writingDone = false;

  const slides = [
    ...five.map((w, i) => ({ kind: 'word', section: 'Five words', n: i + 1, of: five.length, w })),
    { kind: 'activities', section: 'Activities' },
    { kind: 'writing', section: 'Writing' },
    { kind: 'summary', section: 'Done' },
  ];
  const at = (kind) => slides.findIndex((s) => s.kind === kind);

  // Right and wrong answers for each word (matching and tones aren't about one word).
  function perWord(r) {
    const out = Object.fromEntries(five.map((w) => [w.vi, { right: 0, wrong: 0 }]));
    for (const { item, correct } of r.results) {
      const w = set.wordOf.get(item);
      if (w) out[w.vi][correct ? 'right' : 'wrong']++;
    }
    return out;
  }

  const draw = {
    word(card, { w }) {
      card.classList.add('has-art');
      card.append(
        slideArt(artURL(w.art)),
        el('div', { class: 'slide-body' },
          el('div', { class: 'slide-top' }, el('span'), saveButton(w)),
          el('div', { class: 'word-main' },
            renderVi(w.vi, 'h2', 'slide-vi'),
            el('p', { class: 'en-opt slide-en' }, w.en)),
          el('ul', { class: 'word-sentences' }, w.sentences.map((s) => el('li', {},
            sentenceWith(s, w.vi),
            el('p', { class: 'en-opt' }, s.en))))));
    },

    activities(card) {
      const area = el('div', { class: 'slide-ex' });
      card.append(area);
      if (result) return score(area);
      runSet(area, set.items, { gradeMode: getSettings().gradeMode, from: 'words' }).then((r) => {
        if (!area.isConnected) return; // moved away mid-way
        result = r;
        recordWords(perWord(r), r.score);
        show.go(1);
      });
    },

    async writing(card) {
      const area = el('div', { class: 'slide-ex' });
      card.append(area);
      if (writingDone) {
        area.append(el('div', { class: 'slide-center' }, el('span', { class: 'done-mark' }, icon('check'))));
        return;
      }
      const forms = await knownForms();
      if (!area.isConnected) return;
      area.append(el('div', { class: 'ex-head' }, el('span'), saveToggle(writingEx.toItem(writing), 'words')));
      writingEx.render(area, writing, { forms }).then(() => {
        writingDone = true;
        setDaily('writing', true);
        play('done');
        if (area.isConnected) show.go(1);
      });
    },

    summary(card) {
      const per = result ? perWord(result) : {};
      card.append(el('div', { class: 'slide-center' },
        el('p', { class: 'big-score' }, result ? scoreText(result) : ''),
        el('ul', { class: 'word-recap' }, five.map((w, i) => {
          const ok = result && !per[w.vi].wrong;
          return el('li', {},
            el('button', { type: 'button', onclick: () => show.show(i, -1) },
              el('img', { src: artURL(w.art, true), alt: '', width: '240', height: '320' }),
              el('span', { class: 'word-recap-vi', lang: 'vi' }, w.vi),
              result && el('span', { class: `word-recap-mark ${ok ? 'is-ok' : 'is-miss'}` }, icon(ok ? 'check' : 'close'), el('span', { class: 'sr-only' }, ok ? 'all right' : 'missed one'))));
        })),
        el('div', { class: 'row center' },
          el('a', { class: 'btn', href: '#/today' }, 'Finish'),
          el('button', { class: 'btn btn-secondary', type: 'button', onclick: again }, 'Practise again'))));
    },
  };

  function score(area) {
    area.replaceChildren(el('div', { class: 'slide-center' },
      el('p', { class: 'big-score' }, scoreText(result)),
      el('button', { class: 'btn btn-secondary', type: 'button', onclick: again }, 'Practise again')));
  }

  function again() {
    result = null;
    writingDone = false;
    set = dailySet(five);
    writing = writingFromWords(five);
    show.show(at('activities'));
  }

  const show = slideshow({
    title: 'Five daily words', back: '#/today', slides, draw,
    locked: () => slides[show.index()].kind === 'activities' && !result,
    skip: () => slides[show.index()].kind === 'writing' && !writingDone,
    swipe: ['word'],
  });
  container.append(show.node);
  const n = Number(nParam);
  show.show(n >= 1 && n <= five.length ? n - 1 : 0);
  return show.cleanup;
}
