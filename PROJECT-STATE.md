# Project state

Snapshot so you (or Claude) can pick this up cold. **Last updated: 25 Dec 2026.**
Update the "Where I left off" and "Next up" sections whenever you stop.

## Where I left off

- **26 Dec**: the app is now called **ViệtNow** everywhere: page title, all ten logos, phone app and its icon (an ệ with a red dot). The app id is still `app.vercel.vietnow`, so it installs over the old one.
- **26 Dec**: **Stories**, a new tab with 20 short stories ([data/stories.txt](data/stories.txt)): 14 legends and folk tales, 6 everyday ones. Three paintings each. Tap a word for its meaning, tap the blurred line for the English. Written by Claude, **not checked by a native speaker**.
- **25 Dec (opening screen)**: opening the site or app shows a cover: a misty bay, the logo putting itself together, then the tone marks dropping onto "VietNow". **Ten logos to choose from** with the pill at the bottom (arrows, ← → keys or swipe). The choice is kept on that device and also shows in the side bar and browser tab. To see the cover again: the logo in the side bar, or the one at the top of Settings.
- **25 Dec**: Android and iPhone apps in [mobile/](mobile/README.md), made with Capacitor from this same code. They work offline and merge with other devices afterwards. GitHub Actions builds and checks both on each push. The website is unchanged.
- **24 Dec (third round)**: everything simplified around one rule: **a page is the height of the screen**.
  - No scrolling on desktop, tablet or an upright phone. Only Settings on very small phones, and pages on a phone held sideways, still scroll a little.
  - **Quizzes** have a fixed frame: painting, progress, question, and a bar at the bottom with the answer and one button (Check → Next). Nothing moves when I answer.
  - **Practice** is eight painted games; tap one to start. **Lessons** has speech bubbles, tone shapes, and a tile for each unit.
  - Sounds only in quizzes and card study. Hover only changes a border colour.
  - Gone: the week and unit meters, the sound button in the side bar (it's in Settings), the Bank's typing row (now an **Add** button), long bank scrolling (now pages: arrows, ← → keys or swipe).
- **24 Dec (second round)**: the Bank is now flashcards, the whole site has a cleaner look, and there are sound effects.
  - **Bank**: a wall of painted cards that turn over, in three decks (Saved, Daily words, Shaky). **Study** goes through a deck one card at a time: Got it / Still shaky, by button, arrow keys or swipe.
  - Bank cards, daily words and games are all the same painted card.
  - **Sound**: sine-wave chords with reverb.
- **24 Dec (first round)**: five daily words ([data/words.txt](data/words.txt), 500 words), paintings in `img/`, charts on Progress.
- **24 Dec (watercolour)**: every word has its own watercolour that shows what it means (496 pictures; only true synonyms like chờ/đợi share one). All pictures are watercolour or ink wash; the older cyanotype, sunlit and general pictures are gone. The site now looks like rice paper: ink text, jade accent, red seal, ink hills along the foot of each page. In a quiz a landscape shows while I answer, then the word's picture.
- **33 lessons**: Units 0-10, 3 lessons each. Lessons and daily words are all written by Claude, **none checked by a native speaker yet**.
- `tests.html`: **158/158 passing**.

## Next up

0. **Pick a logo.** Then: take out the pill and the other nine, use it as the phone apps' icon and splash (`mobile/assets/make_icons.py` draws the ệ from the Nón lá logo), and set it as the icon in `index.html`.
1. Go through [content/TODO-check.md](content/TODO-check.md) with my partner (the daily words section first, since I see those every day; Unit 10 Da Nang words and Unit 9 texting matter most). Fix the lesson files, then set `"verified": true` in each one checked.
2. Use it daily for a week and note what's annoying.
3. Ideas not started (ask before building; see PLAN.md §11 for things deliberately out of scope):
   - a tiny `serve.py` that turns off browser caching during development (stale CSS/JS kept causing confusion)
   - more lessons per unit

## Where it lives

- Code: `NpJ9/VietnameseLessons` on GitHub (`origin`). Push finished work to `main`.
- Site: Vercel, imported from that repo. Each push to `main` redeploys. `vercel.json` says it's a plain static site; `.vercelignore` leaves out `server.py`, `tools/` and the notes.
- Database: Supabase project `VietNow` (table `kv`, set up from `data/supabase.sql`). Free projects pause after about a week without use; if sync stops, restore it in the Supabase dashboard.
- The old repo, `jackthejellyfish/VietLessons`, is kept as the remote `old-jackthejellyfish`. Its site still shows an older version. Don't push there.

## How to run

```sh
python server.py                # site + SQLite progress (data/progress.db, git-ignored); replaces http.server
```

- App: http://localhost:8000
- Tests: http://localhost:8000/tests.html (must be all green after any change)
- **If the page looks old after an edit, press Ctrl+F5.** The simple server lets the browser cache files.

## How I like it (design rules learned along the way)

- **Minimal UI.** No helper text, intros or explanations unless they're essential. Fewest controls possible.
- **Vietnamese is the star.** Big (lesson slides up to about 77px on desktop, 35px on phone); English and notes small and grey.
- **Use the full page width.** No narrow centred column.
- **No scroll wheel.** Every page fits the screen; long lists get pages or a swipe row, not a longer page.
- **Nothing shifts.** Keep room for feedback before it appears. Never insert things above or beside what I'm looking at.
- **Calm hover**: a border or text colour, nothing that grows, lifts or moves.
- **Look**: watercolour and ink wash only. Rice paper, ink, a jade accent, Lora for titles and big Vietnamese; vermilion (`--seal`) only for the seal and today / next. The paintings bring the colour, so keep everything around them plain.
- **Pictures match the word.** A picture must show what its word means, not just decorate.
- **Lessons are a slideshow**, one big card at a time, not a list of cards.
- **Exercises fill the card**: big tiles, big words, big inputs.
- **The bank is one free-text note per entry**, not a form with fields, shown as flashcards.
- **Sounds only in quizzes** (and card study): soft, reverby sine chords, never harsh, all in one key so they can overlap.
- No frameworks, no npm, no build step, no audio files, no accounts (PLAN.md §0–1 still apply). `mobile/` is the one exception: it uses npm to wrap the site, and the site never depends on it.

## Changes from the plan

| Plan said                                                                          | Now                                                                                                                                                                                                                           |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bank entry has `vi, en, note, tags, region, source` fields; add form with 6 inputs | One `text` note per entry: `Vietnamese = meaning`, or meaning on line 2. `splitNote()` in `store.js` splits it into front/back for practice. Key is now `vd.bank.v2`; old v1 data migrates automatically (v1 kept as backup). |
| `+ Save` opens a quick-edit form                                                   | One click saves `vi = en` straight to the bank (still only on click).                                                                                                                                                         |
| Lesson is a stepped page with sections                                             | Slideshow: one card per dialogue line → per phrase → grammar → exercises → writing → done. Arrow keys, ← → buttons, swipe on touch.                                                                                           |
| "unverified" badge on lessons                                                      | Removed from the UI. `verified` stays in the JSON just for tracking.                                                                                                                                                          |
| Lessons page: units with lesson cards                                              | A tile per unit with progress dots; the picked unit's lessons sit in a panel with one Continue button.                                                                                                                         |
| Build Units 0–1, then pause for review                                             | User asked for all units at once. Units 2–10 were written without review.                                                                                                                                                     |
| Today: 5 quick questions from finished lessons                                     | Replaced by the five daily words. Lesson questions are still in Practice → Lessons.                                                                                                                                           |
| Review bank flip cards live on the Practice page                                   | They're the Bank page itself now (`#/bank`, `#/bank/study/<deck>`). Practice links to them.                                                                                                                                   |
| No audio                                                                           | Sound effects, made in the browser with Web Audio (no files). Still no recorded speech.                                                                                                                                       |
| Bank page has export/import                                                        | Export/import only in Settings (covers bank + progress + settings).                                                                                                                                                           |

Small extras not in the plan:

- **My test**: starred questions, stored as the exact exercise item in `vd.saved.v1` (`{ key, item, from, added }`, de-duped by `JSON.stringify(item)`). The toggle lives in the runner (`saveToggle` in `js/exercises/index.js`), so any new place that uses `runSet` gets it for free. Included in Export/Import (merged).
- **Writing in My test**: `writingEx.toItem(lesson.writing)` gives `{ type: 'writing', prompt, model, hint? }`. `writing` is in the runner's `TYPES`; it resolves `{ ungraded: true }`, so `runSet` counts it in `written` (not the score) and skips the extra Next press. In a lesson, `onskip` adds a Skip button. `scoreText` shows "… · 2 written". Writing loads `knownForms()` itself when `ctx.forms` isn't passed. Not allowed in lesson `exercises` (validator still rejects it there).
- **Module tests**: `js/pages/test.js`, route `#/test/<unit n>`. All exercises from the unit's lessons, shuffled; results per lesson at the end. Stored in `progress.units[n] = { bestScore, lastScore, lastDone }` via `recordUnitTest` (ticks Practice). Pass = `TEST_PASS` (0.8) in `store.js`. `unitProgress(unit, progress)` in `content.js`. Shown in the unit's panel on Lessons and on the last lesson's summary.
- **Flashcards**: `js/flashcards.js`. `deckCards(deck, words)` builds the Saved, Daily words and Shaky decks; `flipCard` is one card; `study` runs a deck (shaky cards first). Saved cards set the note's `shaky` flag; daily words add to `progress.words.seen` through `recordCard`, so they also feed "Shaky words" in Practice. `noteArt` picks the painting (see Paintings).
- **Opening screen**: `js/opening.js` (the cover, shown when the address is Today) and `js/logos.js` (the ten logos as SVG). `js/wordmarks.js` is made by `tools/make_wordmarks.py`: "Tiếng Việt" as outlines with the marks separate, so no extra fonts load. The `a-*` classes in a logo say how each part arrives ("Opening" in `css/style.css`). It covers the wait for the database. A link to a lesson skips it. **Keep it smooth on phones:** the page underneath isn't built until the intro has played (`await introDone` in `js/app.js`), nothing moves until the hills are ready, things that fill the screen use pictures saved in their colours, not CSS masks, and on touch screens the boat and birds move in tiny steps (drifting smoothly redraws the screen 60 times a second for as long as it's open).
- **Sound**: `js/sound.js`. `play(name)` for effects, `playTone(tone)` after a tone question (a glide in the shape of that tone, Northern). Only the quiz frame, the exercises and card study call it. To add one, add a line to `SOUNDS`; `tests.html` checks it's in key and doesn't clip. Setting: `sound` in `vd.settings.v1`.
- **Page height**: `.fit` in `css/style.css` is `--vh` minus `--tabs`. `--vh` is the visible height (`js/app.js` shrinks it while a phone's keyboard is open). `.focus` pages (lessons, quizzes, study) hide the phone tab bar. Text on cards is sized with container units (`cqw`, `cqh`), so it shrinks to fit.
- **Quiz frame**: `runSet` in `js/exercises/index.js` builds it once and exercises fill `.exercise`. They talk to it through `ctx.ui`: `say(kind, ...nodes)` for the answer bar, `action(label, run)` for the main button, `extra(label, run)` for a second one. Keys 1–6 pick an option, Enter is the main button.
- **Match game**: `matchItems(pairs, n)` in `practice-gen.js`, five short pairs a round.
- **Daily words**: `js/words.js`. A word's id is the word itself. `getDay(words, { redraw })` keeps today's five in `progress.words.day = { date, ids, score }`; `pickWords` prefers words not met yet. `progress.words.seen[word] = { first, last, right, wrong }` feeds "Words met" and "Words to go over". The activities come from `dailySet` in `practice-gen.js`.
- **Chart data**: `progress.log[date]` is how many of that day's checklist items were ticked, `progress.types[type] = { right, total }`. Both start from this version, so older days show as active but light.
- **Charts**: `js/charts.js` has `ring`, `calendar`, `lineChart`, `accuracyBars`, with one shared tooltip. The calendar's four greens were checked for contrast and colour blindness in light and dark; re-check if you change them.
- **Paintings**: `artForNote(front, back, words, fallback)` finds the word an entry is or means, else `artFor` takes the most telling word in it. `EXTRA` in `js/words.js` handles phrases that don't mean what their words do ("không sao"). `SCENES` are the landscapes, `unitArt(n)` gives one picture per unit.
- **Painting code** (`tools/art/`): `brush.py` (washes, lines, hills) → `people.py` (figures: pose, mood, hands) → `things.py`, `town.py` (objects, places) → `stage.py` (settings). Each function in `scenes/*.py` is one picture, about 0.4 s each. Don't name a scenes file after a Python module (`numbers.py` breaks numpy). `ui.py` makes the hills and the brush stroke in `img/ui/`.
- vi→en translate questions have a "Mine is right too" button (English answers vary).
- Optional lesson fields: `tags`; `optionsLang` and `vi` on `choose`; `leftLang` and `rightLang` on `match`.
- Lessons tagged `texting` (Unit 9) are excluded from the writing check's word list, because their unmarked words would hide real mistakes.

## Where things are

```
index.html, tests.html       app shell; tests + lesson validator
css/style.css, fonts.css     all styles in one layer (tokens at the top); self-hosted font
js/app.js                    hash router; pages export render() and may return a cleanup fn
js/store.js                  localStorage (try/catch), bank notes + splitNote, progress,
                             daily checklist, streaks, export/import
js/words.js                  daily words: parse, pick, today's five, met / shaky, paintings
js/stories.js                reads the short stories and splits lines into tappable words
js/slides.js                 the slideshow shared by lessons, daily words and stories, and the thin top bar
js/vi.js                     NFC, stripTones, stripAll, toneOf, grade, diff, didYouMean
js/ui.js                     el(), renderVi(), tone popover, toasts, applySettings
js/flashcards.js             flashcard decks, the turning card, study mode
js/sound.js                  sound effects and reverb (Web Audio)
js/opening.js, logos.js      opening screen; the ten logos (wordmarks.js: the name as outlines)
js/icons.js, save-button.js  line icons; the + button that saves a line to the bank
js/content.js                loads units/lessons (NFC), knownForms() for writing checks
js/validate.js               lesson file validator (used by tests.html)
js/charts.js                 ring, calendar, line chart, accuracy bars
js/practice-gen.js           builds questions from words, lessons or bank notes
js/pages/*.js                today, words, lessons, lesson, stories, story, test (module test), practice, bank, progress, settings
js/exercises/*.js            choose, gap, translate, reorder, match, tone, writing, common, index (the quiz frame + result screen)
data/words.txt               the 500 daily words (format: README "Adding a word")
data/stories.txt             the 20 stories (format: README "Adding a story")
data/story-words.txt         what each word in them means
data/units.json              unit order + lesson ids
data/lessons/uXX-lYY.json    lesson content (format: README "Adding a lesson")
img/, img/thumb/             paintings, full size and small
tools/check_words.py         checks data/words.txt
tools/check_stories.py       checks data/stories.txt, its meanings and pictures
tools/art/                   scripts that paint img/ (tales.py: tigers, dragons, palaces, costumes)
content/TODO-check.md        everything to verify with a native speaker
```

Data is kept in the browser and synced to Supabase when `js/config.js` is filled in: `vd.bank.v2`, `vd.saved.v1` (My test), `vd.progress.v1`, `vd.settings.v1`. Back up with Settings → Export.

## Gotchas

- **Caching**: after editing CSS/JS, hard-refresh (Ctrl+F5). It caught out testing more than once.
- **Specificity**: the generic `input:not([type=radio]):not([type=checkbox])` rule is fairly specific. Override inputs with `input.some-class`, not just `.some-class`.
- **Writing check (`didYouMean`)** only flags words whose unmarked form matches a known word. Any unmarked word in lesson content (or the English side of a note) weakens it.
- Exercise modules resolve a result object; the runner reads `res.correct` only when Next is pressed, so translate's "Mine is right too" can change it.
- The tone popover is mouse/touch only (making every syllable a tab stop would be too noisy).

## History

| Commit    | What                                                                           |
| --------- | ------------------------------------------------------------------------------ |
| `d1adfe8` | Phase 1: shell, store, vi.js + tests, settings, bank                           |
| `8c85c09` | Phases 2–4: lesson engine, all exercises, practice, today, progress, Units 0–1 |
| `aff6fdd` | Phase 5: accessibility, README, deploy notes                                   |
| `4569a47` | Single-note bank, less text, bigger Vietnamese, Units 2–10                     |
| `0a61fda` | Lesson slideshow, full-width layout                                            |
| `4e0e191` | Lessons page as a path; unverified badges removed                              |
| `adcf936` | Exercises fill the slide                                                       |
| `6dee044` | PROJECT-STATE.md                                                               |
| `d551b02` | My test: ☆ on questions, My test card in Practice                              |
| `a35149c` | Prominent "Add to My test" pill on every question                              |
| `8fc3975` | Module tests, progress charts, writing in My test                              |
| `b9c8d68` | Progress sync: local SQLite server and Supabase backend                        |
| `8869c58` | Supabase connected for cross-device sync                                       |
| `84b1699` | Five daily words, first visual overhaul, paintings, progress charts            |
| `f5d4148` | Bank as flashcards, cleaner design, sound effects                              |
| `edf0fd3` | Every page fits the screen, quizzes hold still, sounds only in quizzes         |
| `357e46c` | A watercolour for every word; rice paper, ink and jade look                    |
