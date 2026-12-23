"""Check data/words.txt: format, duplicates, paintings exist, every sentence uses its word.
Optional: python tools/check_words.py vi_50k.txt  (hermitdave/FrequencyWords) lists common words that are missing."""
import collections, re, sys, unicodedata
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
nfc = lambda s: unicodedata.normalize('NFC', s)
key = lambda s: re.sub(r'[^\w\s]', ' ', nfc(s).lower()).split()

def has(sentence, word):
    s, w = key(sentence), key(word)
    return sum(s[i:i + len(w)] == w for i in range(len(s) - len(w) + 1))

bad, words, theme, ens = [], {}, '', collections.Counter()
for n, line in enumerate((ROOT / 'data/words.txt').read_text(encoding='utf8').splitlines(), 1):
    line = nfc(line).strip()
    if not line: continue
    if line.startswith('#'): theme = line[1:].strip(); continue
    p = [x.strip() for x in line.split('|')]
    if len(p) != 5: bad.append(f'{n}: {len(p)} fields'); continue
    w, en, art, *sents = p
    if w.lower() in words: bad.append(f'{n}: duplicate {w}')
    if not (ROOT / f'img/{art}.webp').exists(): bad.append(f'{n}: no picture {art}')
    for s in sents:
        if s.count(' = ') != 1: bad.append(f'{n}: needs one " = ": {s}'); continue
        if not has(s.split(' = ')[0], w): bad.append(f'{n}: "{w}" not in: {s}')
    words[w.lower()] = (theme, art); ens[en.lower()] += 1
print(len(words), 'words', dict(collections.Counter(t for t, _ in words.values())))
print('same English:', [e for e, c in ens.items() if c > 1])
print('paintings used:', len({a for _, a in words.values()}), collections.Counter(a.split('-')[0] for _, a in words.values()))
if len(sys.argv) > 1:
    syl = {s for w in words for s in w.split()}
    top = [l.split()[0] for l in Path(sys.argv[1]).read_text(encoding='utf8').splitlines()[:600]]
    print('top-300 not covered:', ' '.join(t for t in top[:300] if t not in syl))
    print('single-syllable words here that are in the top 1000:', sum(1 for w in words if ' ' not in w and w in {l.split()[0] for l in Path(sys.argv[1]).read_text(encoding='utf8').splitlines()[:1000]}), 'of', sum(' ' not in w for w in words))
print('\n'.join(bad) or 'OK'); sys.exit(bool(bad))
