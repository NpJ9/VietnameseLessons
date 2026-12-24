// Five daily words as a slideshow: meet each word → activities built from the
// words' own sentences → writing → done.  #/words opens the start, #/words/3 the third word.
import { el, renderVi } from '../ui.js';
import { getSettings, recordWords, setDaily } from '../store.js';
import { loadWords, getDay, wordsOf, artURL, findWord } from '../words.js';
import { dailySet, writingFromWords } from '../practice-gen.js';
import { runSet, resultView } from '../exercises/index.js';
import * as writingEx from '../exercises/writing.js';
import { slideshow, slideArt } from '../slides.js';
import { saveButton } from '../save-button.js';
import { icon } from '../icons.js';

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
  let result = null;

  const slides = [
    ...five.map((w, i) => ({ kind: 'word', section: 'Five words', n: i + 1, of: five.length, w })),
    { kind: 'activities', section: 'Activities', own: true },
    { kind: 'writing', section: 'Writing', own: true },
    { kind: 'summary', section: 'Done', own: true },
  ];
  const lead = { icon: 'left', label: 'Previous', run: () => show.go(-1) };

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
      card.append(slideArt(artURL(w.art)), el('div', { class: 'slide-body' },
        saveButton(w),
        el('div', { class: 'slide-center' },
          renderVi(w.vi, 'h2', 'word-big'),
          el('p', { class: 'en-opt slide-en' }, w.en),
          el('ul', { class: 'word-sentences' }, w.sentences.map((s) => el('li', {},
            sentenceWith(s, w.vi),
            el('p', { class: 'en-opt muted' }, s.en)))))));
    },

    activities(card) {
      if (result) return score(card);
      runSet(card, set.items, { gradeMode: getSettings().gradeMode, from: 'words', wordOf: set.wordOf, lead }).then((r) => {
        if (!card.isConnected) return; // moved away mid-way
        result = r;
        recordWords(perWord(r), r.score);
        score(card);
      });
    },

    writing(card) {
      runSet(card, [writingEx.toItem(writingFromWords(five))], { from: 'words', lead, onskip: () => show.go(1) }).then(() => {
        setDaily('writing', true);
        if (card.isConnected) show.go(1);
      });
    },

    summary(card) {
      card.append(resultView(result, {
        extra: recap(),
        actions: [
          el('a', { class: 'btn btn-big', href: '#/today' }, 'Finish'),
          el('button', { class: 'btn btn-big btn-secondary', type: 'button', onclick: again }, 'Again')],
      }));
    },
  };

  // The five paintings, each with ✓ or ✗.
  function recap() {
    const per = result && perWord(result);
    return el('ul', { class: 'word-recap' }, five.map((w, i) => {
      const ok = per && !per[w.vi].wrong;
      return el('li', {}, el('button', { type: 'button', onclick: () => show.show(i, -1) },
        el('img', { src: artURL(w.art, true), alt: '', width: '240', height: '320' }),
        el('span', { class: 'word-recap-vi', lang: 'vi' }, w.vi),
        per && el('span', { class: `word-recap-mark ${ok ? 'is-ok' : 'is-miss'}` }, icon(ok ? 'check' : 'close'), el('span', { class: 'sr-only' }, ok ? 'all right' : 'missed one'))));
    }));
  }

  function score(card) {
    card.replaceChildren(resultView(result, {
      extra: recap(),
      actions: [
        el('button', { class: 'btn btn-big', type: 'button', onclick: () => show.go(1) }, 'Next'),
        el('button', { class: 'btn btn-big btn-secondary', type: 'button', onclick: again }, 'Again')],
    }));
    card.querySelector('.row .btn').focus({ preventScroll: true });
  }

  function again() {
    result = null;
    set = dailySet(five);
    show.show(five.length);
  }

  const show = slideshow({ title: 'Five daily words', back: '#/today', slides, draw });
  container.append(show.node);
  const n = Number(nParam);
  show.show(n >= 1 && n <= five.length ? n - 1 : 0);
  return show.cleanup;
}
