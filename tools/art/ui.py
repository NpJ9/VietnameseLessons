"""The site's own bits of brushwork, saved as see-through masks so CSS can colour them:
python tools/art/ui.py → img/ui/mist.webp (hills along the foot of every page), img/ui/stroke.webp (the current page)."""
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


def save(a, name):
    a = np.clip(a, 0, 1); im = np.zeros((*a.shape, 4), np.uint8); im[..., 3] = (a * 255).astype(np.uint8); Image.fromarray(im).save(OUT / name, quality=70, alpha_quality=60, method=6)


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
    save(A, 'mist.webp')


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


if __name__ == '__main__': OUT.mkdir(parents=True, exist_ok=True); mist(); stroke()
