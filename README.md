# ViệtNow

Coming back to this? Start with [PROJECT-STATE.md](PROJECT-STATE.md).

A personal, daily-use Vietnamese study site. Plain HTML, CSS and JavaScript (ES modules). No build step, no dependencies, no backend. Everything you do is saved in your browser. See [PLAN.md](PLAN.md) for the full plan.

## Run locally

ES modules and `fetch` need a web server. Opening `index.html` straight from disk won't work.

```sh
python server.py                  # serves the site + saves your data to data/progress.db
```

Then open:

- <http://localhost:8000/> for the app
- <http://localhost:8000/tests.html> for the tests: the `vi.js` text helpers, streak dates, and a validator for every lesson file. Everything should be green.

## Using it

| Page | What it's for |
|---|---|
| **Today** | Your five daily words, the next lesson, the daily checklist (Five words / Lesson / Practice / Writing) and your streak. The checklist ticks itself, and you can tick it by hand for practice done elsewhere. It resets each day. |
| **Five daily words** | Five random words from a list of 500 common ones: meet each in real sentences, then 12 activities and a short writing task using them. The shuffle button on Today draws a different five. |
| **Lessons** | A path: the next lesson up top, units below. Tap a unit to open it. |
| **Lesson** | Dialogue → Key phrases → Grammar → Exercises → Writing → Summary. **+** saves that line to your bank. Nothing goes in unless you tap it. |
| **Stories** | Twenty short stories: Vietnamese legends and folk tales, and a few everyday ones around Đà Nẵng. The easiest come first, and each takes a few minutes. Tap a word for its meaning (**+** saves it to your bank). The English under each line is blurred until you tap it; **EN** shows it all. The last page lists the words you looked up. |
| **Practice** | Pick where questions come from (today's words, words met, shaky ones, finished lessons or your bank), then tap a game: quiz, match, tones, gaps, translate, writing or flashcards. **My test** runs the questions you've starred (tap ☆ on any question, anywhere). Keys 1–6 pick an answer, Enter goes on. |
| **Bank** | Your notes as flashcards. Press **Add**, write `Vietnamese = meaning` and press Enter (Shift+Enter for a second line of notes). ← → or a swipe turns the page. Tap a card to turn it over; star, edit or delete it from the back. Decks: Saved, Daily words, Shaky. **Study** goes through a deck: Space turns the card, → is *Got it*, ← is *Still shaky*, or swipe. Search works without tones (`di dau` finds `Đi đâu đấy?`). |
| **Progress** | Streaks, an activity calendar, words met, accuracy by question type, words to go over, and scores per unit. |
| **Settings** | Grading mode, quiz sounds, show English, tone colours, export/import, reset progress. |

Tap any Vietnamese word to see its tone and how to say it, and to hear the tone's shape.

**Grading modes.** *Strict*: tones and marks must be right. *Tone-lenient*: a wrong tone passes, with a warning. *Ignore all marks*: only letters count. Answers are checked when you press Enter or **Check**, never while you type, so Telex/VNI input works normally.

## Backing up your data

Everything lives in this browser's `localStorage`: `vd.bank.v2`, `vd.saved.v1` (My test), `vd.progress.v1` and `vd.settings.v1`. (An old `vd.bank.v1` from the first version is converted automatically and left in place as a backup.) Clearing site data, or using another browser or device, means starting empty.

- **Settings → Export all data** downloads one JSON file with your bank, progress and settings. Do this regularly.
- **Settings → Import…** merges the bank by entry id (entries you already have are skipped). If the file also has progress and settings, it asks whether to replace yours.

Data is per site address: `localhost:8000`, `localhost:8765` and your deployed URL each have their own separate storage. Export from one and import into the other to move data.

## Adding a word

Add a line to [data/words.txt](data/words.txt) under any `# Theme`:

```
word | English | painting | Vietnamese sentence. = English. | Second sentence. = English.
```

`painting` is a file name from `img/` without `.webp`. Both sentences must contain the word. Then check the file:

```sh
python tools/check_words.py
```

The app reads the file directly, so there's nothing to build. Changing the spelling of a word starts its history again.

**Repainting pictures.** Each function in `tools/art/scenes/*.py` paints one picture: `go_home` makes `img/go-home.webp`. `python tools/art/build.py go-home` repaints it; with no names it repaints them all (a few minutes). It needs numpy, Pillow and the [claude-drawing skill](https://github.com/cloveric/claude-drawing-skill) in `~/.claude/skills/claude-drawing`. The app itself doesn't need any of this.

## Adding a story

Add it to [data/stories.txt](data/stories.txt), in order of difficulty. A blank line starts a new page:

```
# id | Tên truyện | English title

Ngày_xưa, có hai anh_em. = Once upon a time, there were two brothers.
Anh{he} rất nghèo. = He was very poor.
```

`_` joins words that belong together. `{…}` gives a word a meaning just for that spot. Every other word needs a line in [data/story-words.txt](data/story-words.txt) (`word | meaning`). Each story has three paintings, `img/story-<id>-1` to `-3`, shared out over its pages: draw them in `tools/art/scenes/stories.py`. Then check it all:

```sh
python tools/check_stories.py            # --missing lists the words that still need a meaning
```

## Adding a lesson

1. Copy an existing file in `data/lessons/` and rename it to the new id, e.g. `u02-l01.json` (`u` + two-digit unit, `-l` + two-digit lesson).
2. Fill it in. [data/lessons/u01-l01.json](data/lessons/u01-l01.json) is the reference, and [PLAN.md](PLAN.md) sections 3, 6 and 8 cover the format and content rules. Set `"verified": false`.
3. Add the id to its unit's `lessons` list in [data/units.json](data/units.json), in the order it should appear.
4. Open `tests.html`. The validator checks required fields, NFC encoding and every exercise's shape, and names the line or field that's wrong.
5. Add anything you're unsure about to [content/TODO-check.md](content/TODO-check.md).

Optional fields beyond the plan:

- `tags` on a lesson (lessons tagged `texting` are left out of the writing check's word list, because their words are deliberately unmarked).
- `optionsLang: "en"` on a `choose` exercise whose options are English.
- `vi` on a `choose` exercise shows a Vietnamese line above the options.
- `leftLang` and `rightLang` on `match` (defaults `vi` and `en`).

Exercise types:

```jsonc
{ "type": "choose",    "prompt": "…", "options": ["…","…","…"], "answer": 1, "why": "…" }
{ "type": "gap",       "text": "Em chào ___ ạ.", "en": "…", "answers": ["anh"], "hint": "…" }
{ "type": "reorder",   "en": "…", "words": ["Cho","anh","một","ly","cà phê","nhé"] }  // correct order
{ "type": "match",     "pairs": [["anh","older man"],["chị","older woman"]] }
{ "type": "translate", "direction": "en-vi", "prompt": "…", "answers": ["…"] }          // or "vi-en"
{ "type": "tone",      "ask": "name-the-tone", "word": "má" }                           // one syllable
{ "type": "tone",      "ask": "pick-the-word", "tone": "hỏi", "options": ["ma","mả","mã"] }
```

**Verifying content.** Go through `content/TODO-check.md` with your partner, fix the lesson file, then change `"verified": false` to `true` (the app doesn't show this; it's just for keeping track).

## Sync across devices (Supabase)

Free, about 5 minutes, and only needed once. Your progress is then stored in the cloud and follows you between phone and laptop with no login.

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. *SQL Editor → New query*: paste [data/supabase.sql](data/supabase.sql) and Run.
3. *Project Settings → API Keys*: copy the Project URL and the `anon` / publishable key into [js/config.js](js/config.js).
4. Deploy (see below). No sign-in is needed.

There's no sign-in: anyone with the site's link and key could read or overwrite your progress, so don't share the link. Without these values the app falls back to `server.py` (local only).

## Deploying

This project's home is `NpJ9/VietnameseLessons`, deployed with Vercel, and synced through the Supabase project `VietNow`.

It's a static site: deploy the folder as it is. There's no build command and no output directory.

**Vercel**
1. Push the repo to GitHub.
2. In Vercel: *Add New → Project*, import the repo. [vercel.json](vercel.json) already sets it up as a plain static site, so change nothing.
3. Deploy. Each push to `main` redeploys.

**GitHub Pages**
1. Push the repo to GitHub.
2. *Settings → Pages → Build and deployment*: Source **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. The site appears at `https://<user>.github.io/<repo>/`. All paths are relative, so the sub-path works. `.nojekyll` stops GitHub from processing the files.

Your data doesn't travel with the deploy unless sync is set up (above); otherwise export locally and import on the live site.

## Phone apps

The Android and iPhone apps are built from this same code. See [mobile/README.md](mobile/README.md) to install or change them.

## Files

```
index.html            app shell
tests.html            tests + lesson validator
css/                  all styles (light/dark tokens at the top of style.css), font faces
fonts/, img/          self-hosted font, paintings
js/app.js             hash router
js/store.js           localStorage wrapper, export/import, progress and streak
js/words.js           the five daily words
js/stories.js         reads the short stories
js/slides.js          slideshow used by lessons, daily words and stories
js/sync.js            keeps progress in step with the database
js/merge.js           joins two devices' offline work (phone apps only)
js/vi.js              Vietnamese text helpers (NFC, tones, grading, diff)
js/ui.js              DOM helpers, renderVi, tone popover, toasts
js/flashcards.js      flashcard decks and study mode
js/sound.js           quiz sounds (Web Audio, no files)
js/charts.js          progress charts
js/content.js         loads units and lessons
js/validate.js        lesson file validator
js/practice-gen.js    builds practice questions from words, lessons or the bank
js/pages/*.js         one module per page
js/exercises/*.js     one module per exercise type, plus the runner
data/words.txt        the daily words
data/stories.txt      the short stories (data/story-words.txt: what their words mean)
data/units.json       unit order and lesson ids
data/lessons/*.json   lesson content
tools/                word list and story checkers, painting scripts
content/TODO-check.md things to verify with a native speaker
mobile/               the Android and iPhone apps
```

## Credits

- Fonts: [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro) and [Lora](https://github.com/cyrealtype/Lora-Cyrillic), SIL Open Font License ([fonts/OFL.txt](fonts/OFL.txt)).
- Word choice was checked against the Vietnamese frequency list in [FrequencyWords](https://github.com/hermitdave/FrequencyWords).
- Paintings made with the [claude-drawing skill](https://github.com/cloveric/claude-drawing-skill).
