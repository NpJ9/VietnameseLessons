"""Paint the pictures.   python tools/art/build.py [name …]   (no names = all of them)
Each function in tools/art/scenes/*.py is one picture: go_home → img/go-home.webp plus a small copy in img/thumb/.
The quiz landscapes come from ink.py (ink-…) and garden.py (jiangnan-…); they are only painted when named.
Needs the drawing library in ~/.claude/skills/claude-drawing/lib, numpy and Pillow."""
import importlib, os, sys, tempfile, traceback, zlib
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE / 'scenes'))
IMG = HERE.parents[1] / 'img'
LANDSCAPES = {'ink': 'ink', 'jiangnan': 'garden'}


def scenes():
    out = {}
    for f in sorted((HERE / 'scenes').glob('*.py')):
        m = importlib.import_module(f.stem)
        for k, v in vars(m).items():
            if callable(v) and getattr(v, '__module__', '') == f.stem and not k.startswith('_'): out[k.strip('_').replace('_', '-')] = v
    return out


def landscape(name):
    from PIL import Image
    style, one = name.split('-', 1)
    with tempfile.TemporaryDirectory() as d:
        importlib.import_module(LANDSCAPES[style]).SCENES[one]().save(f'{d}/a.png')
        with Image.open(f'{d}/a.png') as im: return im.convert('RGB').resize((900, 1200))


def paint(name, out=IMG):
    from stage import Stage
    try:
        if name.split('-')[0] in LANDSCAPES: im = landscape(name)
        else: a = Stage(zlib.crc32(name.encode()) % 9973); scenes()[name](a); im = a.composite().convert('RGB')
        (out / 'thumb').mkdir(parents=True, exist_ok=True); im.save(out / f'{name}.webp', quality=78, method=6); im.resize((240, 320)).save(out / 'thumb' / f'{name}.webp', quality=74, method=6)
        return name, None
    except Exception: return name, traceback.format_exc(limit=-3)


if __name__ == '__main__':
    out = Path(os.environ.get('ART_OUT', IMG)); all_ = [*scenes()]; bad = 0
    all_ += [w for w in sys.argv[1:] if w.split('-')[0] in LANDSCAPES]; want = [w for w in all_ if not sys.argv[1:] or w in sys.argv[1:]]
    for w in set(sys.argv[1:]) - set(all_): print('no such picture:', w); bad += 1
    with ProcessPoolExecutor(8) as ex:
        for name, err in ex.map(paint, want, [out] * len(want)):
            if err: print('✗', name, err); bad += 1
    print(len(want), 'painted,', bad, 'problems'); sys.exit(bool(bad))
