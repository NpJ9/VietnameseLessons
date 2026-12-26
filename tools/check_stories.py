"""Checks data/stories.txt and data/story-words.txt:   python tools/check_stories.py
Every word needs a meaning, every line an English half, and every story three pictures.
`--missing` prints only the words that have no meaning yet."""
import re, sys, unicodedata
from pathlib import Path
sys.stdout.reconfigure(encoding='utf8')
ROOT = Path(__file__).resolve().parents[1]
WORD = re.compile(r'([^\W\d]+(?:_[^\W\d]+)*)(?:\{([^}]*)\})?')
read = lambda f: (ROOT / 'data' / f).read_text(encoding='utf8') if (ROOT / 'data' / f).exists() else ''
bad, meanings, missing, used, stories = [], {}, {}, set(), []
for n, line in enumerate(read('story-words.txt').splitlines(), 1):
    if not line.strip() or line.startswith('#'): continue
    if line.count(' | ') != 1: bad.append(f'story-words.txt:{n} should be "word | meaning": {line}'); continue
    vi, en = line.split(' | ')
    if vi in meanings: bad.append(f'story-words.txt:{n} "{vi}" is there twice')
    meanings[vi] = en
for name in ('stories.txt', 'story-words.txt'):
    if read(name) != unicodedata.normalize('NFC', read(name)): bad.append(f'{name} is not NFC')
gap = True
for n, line in enumerate(read('stories.txt').splitlines(), 1):
    if not line.strip(): gap = True; continue
    if line.startswith('#'):
        if line.count(' | ') != 2: bad.append(f'stories.txt:{n} should be "# id | title | English"')
        stories.append([line[2:].split(' | ')[0], [], 0]); gap = True; continue
    vi, _, en = line.partition(' = ')
    if not en: bad.append(f'stories.txt:{n} has no English')
    if gap: stories[-1][1].append(0); gap = False
    stories[-1][1][-1] += 1
    for w, own in WORD.findall(vi):
        w = w.replace('_', ' '); stories[-1][2] += w.count(' ') + 1; key = w if w in meanings else w[0].lower() + w[1:] if w[0].lower() + w[1:] in meanings else w.lower(); used.add(key)
        if not own and key not in meanings: missing.setdefault(key, f'{stories[-1][0]}: {vi}')
if '--missing' in sys.argv: print('\n'.join(f'{k} | \t{v}' for k, v in sorted(missing.items()))); sys.exit()
bad += [f'no meaning for "{k}" ({v})' for k, v in missing.items()] + [f'never used: "{k}"' for k in meanings if k not in used]
for s, pages, words in stories:
    if len(pages) % 3: bad.append(f'{s} has {len(pages)} pages; it needs a multiple of three, one picture for each third')
    if max(pages) > 3: bad.append(f'{s} has a page with more than three lines')
    bad += [f'no picture img/story-{s}-{i}.webp' for i in (1, 2, 3) if not (ROOT / f'img/story-{s}-{i}.webp').exists()]
print('\n'.join(bad) or 'All good.'); print(len(stories), 'stories,', len(meanings), 'meanings;', 'syllables:', ' '.join(str(w) for *_, w in stories)); sys.exit(bool(bad))
