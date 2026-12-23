"""Paint the app's pictures: python tools/art/build.py [style[/scene] ...]
Writes img/<style>-<scene>.webp (900×1200) and a small img/thumb/ copy. Runs a few scenes at once."""
import importlib, os, sys, tempfile, time, traceback
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import common
from PIL import Image

OUT = Path(__file__).resolve().parents[2] / 'img'
STYLES = {'ink': 'ink', 'watercolour': 'water', 'jiangnan': 'garden', 'sunlit': 'sunlit', 'cyanotype': 'sunprint'}


def paint(style, name):
    t = time.time()
    try:
        with tempfile.TemporaryDirectory() as d:
            f = str(Path(d) / 'a.png')
            importlib.import_module(STYLES[style]).SCENES[name]().save(f)
            im = Image.open(f).convert('RGB')
        if im.size != (common.W, common.H): im = im.resize((common.W, common.H), Image.LANCZOS)
        im.save(OUT / f'{style}-{name}.webp', quality=80, method=5)
        im.resize((240, 320), Image.LANCZOS).save(OUT / 'thumb' / f'{style}-{name}.webp', quality=74, method=5)
        return f'{style}-{name} {time.time() - t:.1f}s'
    except Exception:
        return f'{style}-{name} FAILED\n{traceback.format_exc(limit=-3)}'


def main():
    (OUT / 'thumb').mkdir(parents=True, exist_ok=True)
    jobs = []
    for w in sys.argv[1:] or list(STYLES):
        style, _, one = w.partition('/')
        names = importlib.import_module(STYLES[style]).SCENES
        jobs += [(style, n) for n in names if not one or n == one]
    with ProcessPoolExecutor(max_workers=min(6, max(1, (os.cpu_count() or 2) // 2))) as ex:
        for f in as_completed([ex.submit(paint, *j) for j in jobs]): print(f.result(), flush=True)


if __name__ == '__main__':
    main()
