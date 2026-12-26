"""The site's own bits of brushwork, saved see-through (the stroke is black: a mask for CSS to colour):
python tools/art/ui.py → img/ui/mist.webp (hills along the foot of every page; also -dark), img/ui/stroke.webp (the current page),
img/ui/cover-1.webp and cover-2.webp (the opening screen's far and near peaks; also -dark)."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
OUT = Path(__file__).resolve().parents[2] / 'img/ui'


def noise(shape, cell, rng, oct=3):
    out = np.zeros(shape, np.float32); amp = 1
    for _ in range(oct):
        g = rng.random((max(2, shape[0] // cell + 2), max(2, shape[1] // cell + 2))).astype(np.float32)
        out += amp * np.asarray(Image.fromarray(g).resize((shape[1], shape[0]), Image.BICUBIC)); amp /= 2; cell = max(2, cell // 2)
    return (out - out.min()) / (out.max() - out.min())


def save(a, name, colour=(0, 0, 0)):
    a = np.clip(a, 0, 1); im = np.zeros((*a.shape, 4), np.uint8); im[..., :3] = colour; im[..., 3] = (a * 255).astype(np.uint8); Image.fromarray(im).save(OUT / name, quality=70, alpha_quality=60, method=6)


def mist(W=2000, H=480):
    """four ridges of ink, dark along the crest and fading down into mist"""
    rng = np.random.default_rng(5); x = np.arange(W); y = np.arange(H)[:, None]; A = np.zeros((H, W), np.float32)
    for i, (base, amp, dark, fall) in enumerate(((210, 120, .26, 190), (290, 110, .36, 170), (375, 90, .5, 150), (455, 60, .68, 130))):
        r = np.zeros(W)
        for k in range(9): r += np.exp(-((x - rng.uniform(-100, W + 100)) / rng.uniform(70, 230)) ** 2) * rng.uniform(.35, 1)
        r = base - amp * r / r.max() + (np.interp(x, np.linspace(0, W, 260), rng.normal(0, 1, 260)) * 2.2)
        d = y - r[None]; m = np.clip(d / 2 + .5, 0, 1); ink = dark * np.exp(-np.clip(d, 0, None) / fall) * (.72 + .5 * noise((H, W), 160, rng))
        A = A * (1 - m * .82) + ink * m
    A *= 1 - .1 * noise((H, W), 5, rng, 1)
    save(A, 'mist.webp', (52, 74, 74)); save(A, 'mist-dark.webp', (150, 184, 178))


def stroke(W=640, H=150):
    """one flat stroke of a wide dry brush"""
    rng = np.random.default_rng(9); x = np.linspace(0, 1, W)[None]; y = np.linspace(-1, 1, H)[:, None]
    hair = np.interp(np.arange(H), np.linspace(0, H, 60), rng.random(60))[:, None]
    start = .02 + .05 * hair + .03 * np.abs(y); end = .99 - .2 * hair ** 2 - .05 * np.abs(y) ** 3
    edge = .84 + .07 * np.sin(x * 5 + 1) + .05 * (noise((1, W), 40, rng) - .5) * 2
    body = np.clip((edge - np.abs(y)) * 22, 0, 1) * np.clip((x - start) * 60, 0, 1) * np.clip((end - x) * 34, 0, 1)
    dry = np.clip((x - .45) * 1.7, 0, 1) * np.clip((noise((H, 1), 5, rng, 1) - .52) * 5, 0, 1) * (.5 + .5 * noise((H, W), 60, rng))
    a = body * (1 - .85 * dry) * (.86 + .14 * noise((H, W), 30, rng))
    save(np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255, 'stroke.webp')


# These move, so they're saved in their colours: a mask would be worked out again on every frame.
COVER = {1: {'': (109, 143, 138), '-dark': (63, 92, 89)}, 2: {'': (70, 112, 106), '-dark': (42, 71, 68)}}


def cover(W=2000, H=640):
    """limestone peaks like Hạ Long's: steep sides, round tops, standing in mist. One picture for each distance"""
    x = np.arange(W); y = np.arange(H)[:, None]
    for n, (seed, count, tall, wide, dark, fall, base) in enumerate(((3, 15, 430, (45, 105), .34, 330, 640), (14, 11, 330, (50, 120), .52, 250, 660)), 1):
        rng = np.random.default_rng(seed); A = np.zeros((H, W), np.float32)
        spots = (np.arange(count) + rng.uniform(.15, .85, count)) * W / count
        for c in rng.permutation(count):  # peaks overlap in no special order, each lost in mist at its foot
            w = rng.uniform(*wide); h = tall * rng.uniform(.38, 1)
            u = np.abs(x - spots[c] - 14 * np.sin(x / 37 + c)) / w
            r = h * np.exp(-u ** 2.6 * .8) + h * .3 * np.exp(-((x - spots[c] - w * rng.uniform(-1.3, 1.3)) / (w * .7)) ** 2)
            r = base - r + np.interp(x, np.linspace(0, W, 420), rng.normal(0, 1, 420)) * 2.4 + 5 * (noise((1, W), 26, rng)[0] - .5) * 2
            d = y - r[None]; m = np.clip(d / 1.6 + .5, 0, 1) * np.clip((base - r[None]) / 24, 0, 1)
            streak = noise((H, W), 34, rng, 2); streak = np.clip((streak - .5) * 1.6, -.5, .5)  # upright creases in the rock
            ink = dark * np.exp(-np.clip(d, 0, None) / fall) * (.78 + .35 * noise((H, W), 150, rng) + .4 * streak * np.exp(-np.clip(d, 0, None) / 110))
            ink += dark * .28 * np.exp(-np.clip(d, 0, None) / 7) # a darker line where the brush first touched
            A = A * (1 - m * .8) + ink * m
        A *= np.clip((H - y) / 90, 0, 1) ** .8
        A *= 1 - .1 * noise((H, W), 5, rng, 1)
        for look, c in COVER[n].items(): save(A, f'cover-{n}{look}.webp', c)


if __name__ == '__main__': OUT.mkdir(parents=True, exist_ok=True); mist(); stroke(); cover()
