"""The painter behind every picture: watercolour shapes with a fine ink line, on warm rice paper.
It builds on JiangnanGarden, so tiled roofs, willows, lakes and blossom can sit beside figures and objects.
Coordinates are pixels on a 900×1200 canvas. Colours are '#rrggbb' or a name in COL."""
import os, sys
from functools import lru_cache
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SKILL = Path(os.environ.get('CLAUDE_DRAWING', Path.home() / '.claude' / 'skills' / 'claude-drawing'))
sys.path.insert(0, str(SKILL / 'lib'))
from core import blob_pts, fbm1d, noise2d, spline
from jiangnan import JiangnanGarden

W, H = 900, 1200
COL = dict(paper='#f5eee0', ink='#2c3135', grey='#8d9190', mist='#a9b1ae', white='#fbf8f1', cream='#f1e4c8', sand='#e6d2a8',
           red='#c9432f', rose='#dc8f95', pink='#efb9bd', orange='#dd8442', gold='#d9a441', yellow='#ecc65c', straw='#ddb872',
           jade='#3f8b73', green='#6f9d57', leaf='#8db466', dark='#2b5a4b', teal='#4d9aa0', sky='#9cc0d3', blue='#4d7fa8', navy='#2f4a6b',
           plum='#7d5272', lilac='#a994b8', brown='#8a5c3c', wood='#a87a50', bark='#5d4a3d', stone='#b9b5a8', steel='#9aa6ad', skin='#f6d2ae', hair='#2d2b2e', silver='#c3c4c4')
rgb = lambda c: np.array([int(COL.get(c, c).lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255 if isinstance(c, str) else np.asarray(c, np.float32)
mix = lambda a, b, t: rgb(a) * (1 - t) + rgb(b) * t


@lru_cache(None)
def field(scale, octaves, seed):
    return noise2d(H, W, scale, octaves, seed)


@lru_cache(None)
def tooth():
    a = np.random.default_rng(5).random((H, W)).astype(np.float32)
    t = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1)), np.float32)
    t = (t - t.mean()) / t.std()
    return 0.7 * t + 0.6 * (field(7, 2, 3) - 0.5) * 4


@lru_cache(None)
def font(size, kind='brush'):
    for f in {'brush': ('seguisb.ttf', 'arial.ttf'), 'serif': ('georgiab.ttf', 'times.ttf')}[kind]:
        p = Path('C:/Windows/Fonts') / f
        if p.exists(): return ImageFont.truetype(str(p), int(size))
    return ImageFont.load_default(int(size))


def ell(cx, cy, rx, ry=None, rot=0.0, a0=0.0, a1=360.0, n=48):
    ry = rx if ry is None else ry; t = np.radians(np.linspace(a0, a1, n)); r = np.radians(rot)
    x, y = np.cos(t) * rx, np.sin(t) * ry
    return np.stack([cx + x * np.cos(r) - y * np.sin(r), cy + x * np.sin(r) + y * np.cos(r)], 1)


def rr(x0, y0, x1, y1, r=8, rot=0.0):
    r = min(r, abs(x1 - x0) / 2, abs(y1 - y0) / 2); q = []
    for cx, cy, a in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)): q.append(ell(cx, cy, r, r, 0, a, a + 90, 7))
    return turn(np.vstack(q), (x0 + x1) / 2, (y0 + y1) / 2, rot)


def turn(P, cx, cy, deg):
    if not deg: return np.asarray(P, float)
    a = np.radians(deg); P = np.asarray(P, float) - (cx, cy)
    return np.stack([cx + P[:, 0] * np.cos(a) - P[:, 1] * np.sin(a), cy + P[:, 0] * np.sin(a) + P[:, 1] * np.cos(a)], 1)


def sm(pts, per=8):
    """smooth closed outline through a few points"""
    P = np.asarray(pts, float); Q = spline(np.vstack([P[-2:], P, P[:2]]), per)
    return Q[2 * per:(2 + len(P)) * per]


def tube(path, w0, w1=None, mid=None, smooth=True, cap=True):
    """outline of a thick line: width w0 → (mid) → w1, with round ends"""
    P = np.asarray(path, float); w1 = w0 if w1 is None else w1
    if smooth and len(P) > 2: P = spline(P, 10)
    else: P = np.vstack([np.stack([np.linspace(a[0], b[0], 9)[:-1], np.linspace(a[1], b[1], 9)[:-1]], 1) for a, b in zip(P, P[1:])] + [P[-1:]])
    d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6; n = np.stack([-d[:, 1], d[:, 0]], 1)
    k = np.linspace(0, 1, len(P)); hw = (np.interp(k, [0, .5, 1], [w0, mid, w1]) if mid else np.interp(k, [0, 1], [w0, w1]))[:, None] / 2
    def end(p, v, r): 
        a = np.arctan2(v[1], v[0]); return p + r * np.stack([np.cos(a + np.linspace(np.pi / 2, -np.pi / 2, 8)), np.sin(a + np.linspace(np.pi / 2, -np.pi / 2, 8))], 1)
    if not cap: return np.vstack([P + n * hw, (P - n * hw)[::-1]])
    return np.vstack([P + n * hw, end(P[-1], d[-1], hw[-1, 0]), (P - n * hw)[::-1], end(P[0], -d[0], hw[0, 0])])


class Art(JiangnanGarden):
    def __init__(self, seed=0, tint='paper'):
        super().__init__(W, H, seed=seed, keep_stages=False)
        self.camera(horizon=520, eye=3.0, focal=1100)
        self.haze_col = rgb('#c9d2cc'); self.n = 0
        r = self.rng; self.roll = (int(r.integers(H)), int(r.integers(W)))
        self.C[:] = rgb(tint) * (0.985 + 0.03 * field(260, 3, 9)[..., None])
        self.grain(0.55)

    # ---------- how paint lies ----------
    def _mask(self, polys, soft, pad=10):
        lo = np.min([np.min(p, 0) for p in polys], 0) - pad - soft * 3; hi = np.max([np.max(p, 0) for p in polys], 0) + pad + soft * 3
        x0, y0, x1, y1 = max(0, int(lo[0])), max(0, int(lo[1])), min(W, int(hi[0]) + 1), min(H, int(hi[1]) + 1)
        if x1 - x0 < 2 or y1 - y0 < 2: return None, None
        im = Image.new('L', ((x1 - x0) * 3, (y1 - y0) * 3), 0); d = ImageDraw.Draw(im)
        for p in polys: d.polygon(((np.asarray(p) - (x0, y0)) * 3).ravel().tolist(), fill=255)
        im = im.resize((x1 - x0, y1 - y0), Image.BOX)
        if soft > 0.3: im = im.filter(ImageFilter.GaussianBlur(soft))
        m = np.asarray(im, np.float32) / 255
        sl = np.s_[y0:y1, x0:x1]
        return (m * self._clip[sl] if self._clip is not None else m), sl

    def _n(self, scale, oct, sl):
        self.n += 1; f = field(scale, oct, 20 + self.n % 5)
        dy, dx = (self.roll[0] + 97 * self.n) % H, (self.roll[1] + 131 * self.n) % W
        back = lambda i, n: (lambda k: np.where(k < n, k, 2 * n - 1 - k))(i % (2 * n))      # there and back again, so no seams
        return f[np.ix_(back(np.arange(sl[0].start + dy, sl[0].stop + dy), H), back(np.arange(sl[1].start + dx, sl[1].stop + dx), W))]

    def wob(self, P, amt):
        P = np.asarray(P, float)
        if amt <= 0 or len(P) < 6: return P
        d = np.roll(P, -1, 0) - np.roll(P, 1, 0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6
        self.n += 1; k = fbm1d(len(P), max(8, len(P) / 7), 2, self.seed * 31 + self.n); k = k - np.linspace(0, k[-1] - k[0], len(P))
        return P + np.stack([-d[:, 1], d[:, 0]], 1) * (k * amt)[:, None]

    def P(self, pts, c, c2=None, s=0.97, line=2.0, lc=None, soft=0.6, edge=0.3, wob=1.6, d=(0.5, 0.86), tone=0.55, dry=0.0, also=()):
        """one watercolour shape: light where the sun hits, a deeper or second colour pooling away from it, a darker dried edge"""
        P = self.wob(pts, wob); m, sl = self._mask([P, *also], soft)
        if m is None: return P
        c1 = mix(c, 'white', 0.1); lum = float(rgb(c).mean()); dark = rgb(c2) if c2 is not None else mix(mix(c, '#39455c', 0.24), c, 0.25)
        lo, hi = P.min(0), P.max(0); yy = np.arange(sl[0].start, sl[0].stop)[:, None]; xx = np.arange(sl[1].start, sl[1].stop)[None]
        t = ((xx - lo[0]) / max(1, hi[0] - lo[0]) * d[0] + (yy - lo[1]) / max(1, hi[1] - lo[1]) * d[1]) / (abs(d[0]) + abs(d[1]) + 1e-6)
        if d[0] < 0 or d[1] < 0: t = t - min(0, d[0] / (abs(d[0]) + abs(d[1]))) - min(0, d[1] / (abs(d[0]) + abs(d[1])))
        n1, n2 = self._n(90, 3, sl), self._n(30, 3, sl)
        t = np.clip((t - 0.5 + (n1 - 0.5) * 0.9) * 1.5 + tone - 0.05, 0, 1)[..., None]
        col = c1 * (1 - t) + dark * t
        col = col + (rgb('paper') - col) * ((0.03 + 0.2 * lum) * np.clip((n2 - 0.54) * 3, 0, 1) * (1 - t[..., 0] * 0.6))[..., None]
        if edge:
            inner = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4.5)), np.float32) / 255
            col = col * (1 - edge * np.clip(m - inner, 0, 0.5) * 1.5)[..., None]
        T = tooth()[sl]; col = col * (1 - 0.022 * T)[..., None]
        A = m * s
        if dry: A = A * np.clip((T + 1.6 - 2.6 * dry + (n2 - .5) * 3) * 2, 0, 1)
        self.C[sl] += (col - self.C[sl]) * A[..., None]
        if line: self.outline(P, line, lc if lc is not None else mix(mix(c, dark, 0.5), '#1e2226', 0.66))
        return P

    def outline(self, P, w=2.0, c='ink', a=0.72, close=True):
        P = np.asarray(P, float); P = np.vstack([P, P[:1]]) if close else P
        seg = np.hypot(*np.diff(P, axis=0).T); L = np.concatenate([[0], np.cumsum(seg)])
        k = max(8, int(L[-1] / 7)); q = np.linspace(0, L[-1], k); Q = np.stack([np.interp(q, L, P[:, 0]), np.interp(q, L, P[:, 1])], 1)
        d = np.gradient(Q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6; nrm = np.stack([-d[:, 1], d[:, 0]], 1)
        self.n += 1; f = fbm1d(k, 9, 3, self.seed * 17 + self.n)
        hw = np.clip(w / 2 * (0.95 + 1.0 * f), 0.18, None)
        if not close: hw = hw * np.clip(np.minimum(np.linspace(0, 6, k), np.linspace(6, 0, k)), 0.25, 1)
        A, B = Q + nrm * hw[:, None], Q - nrm * hw[:, None]
        quads = np.stack([A[:-1], A[1:], B[1:], B[:-1]], 1)
        self._stamp(quads, c, a)

    def _stamp(self, quads, c, a, soft=0):
        m, sl = self._mask(list(quads), soft, 4)
        if m is None: return
        A = m * a * (1 - 0.06 * tooth()[sl]); self.C[sl] += (rgb(c) - self.C[sl]) * np.clip(A, 0, 1)[..., None]

    def pen(self, path, w=3, c='ink', a=0.85, w1=None, smooth=True):
        """a brush line that swells and thins"""
        P = np.asarray(path, float); P = spline(P, 10) if smooth and len(P) > 2 else P
        if len(P) == 2: P = np.stack([np.linspace(P[0, i], P[1, i], 8) for i in (0, 1)], 1)
        if w > 9:
            self.P(tube(P, w, w1, smooth=False), c, line=0, s=a, wob=w * 0.06, edge=0.15); return
        self.outline(P, w * 1.1, c, a, close=False)

    def glaze(self, pts, c, a=0.5, soft=6):
        """thin transparent colour over what is there"""
        m, sl = self._mask([np.asarray(pts, float)], soft)
        if m is not None: self.C[sl] *= 1 - (m * a * (0.8 + 0.4 * self._n(60, 3, sl)))[..., None] * (1 - rgb(c))

    def light(self, cx, cy, r, c='#ffe2a0', a=0.6):
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); m = np.exp(-(((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * (r * 0.5) ** 2))) * a
        self.C += (rgb(c) - self.C) * m[..., None]

    # shorthand: ellipse, box, thick line, text
    def E(self, cx, cy, rx, ry=None, c='red', c2=None, rot=0, **k): return self.P(ell(cx, cy, rx, ry, rot, 0, 354), c, c2, **k)
    def R(self, x0, y0, x1, y1, c='wood', c2=None, r=6, rot=0, **k): return self.P(rr(x0, y0, x1, y1, r, rot), c, c2, **{'wob': 1.2, **k})
    def T(self, path, w0, w1=None, c='wood', c2=None, mid=None, smooth=True, **k): return self.P(tube(path, w0, w1, mid, smooth), c, c2, **k)
    def S(self, pts, c, c2=None, **k): return self.P(sm(pts), c, c2, **k)
    def text(self, s, cx, cy, size=60, c='ink', rot=0, kind='brush', a=0.9):
        im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).text((cx, cy), s, font=font(size, kind), fill=255, anchor='mm', align='center')
        if rot: im = im.rotate(-rot, resample=Image.BICUBIC, center=(cx, cy))
        m = np.asarray(im, np.float32) / 255 * a * np.clip(1 - 0.07 * tooth(), 0, 1); self.C += (rgb(c) - self.C) * m[..., None]

    def composite(self):
        """the finished sheet: paper grain and a soft warm edge"""
        yy, xx = np.ogrid[-1:1:H * 1j, -1:1:W * 1j]; v = 1 - 0.05 * np.clip(xx ** 2 + yy ** 2 - 0.7, 0, 1); g = np.random.default_rng(self.seed).normal(0, 0.006, (H, W))
        C = (self.C * v[..., None] + g[..., None] - 0.005 * tooth()[..., None]) * np.array([1.012, 1.0, 0.985])
        C = np.clip(C, 0, 1) ** 0.9; g = C.mean(-1, keepdims=True); C = g + (C - g) * 1.1
        return Image.fromarray((np.clip(C, 0, 1) * 255 + 0.5).astype(np.uint8))

    # ---------- backgrounds ----------
    def ridge(self, y, peaks, c='#8f9a98', a=0.55, fade=170, seed=0, rough=6):
        """a soft ink mountain: dark along the top, melting into mist"""
        x = np.arange(W, dtype=np.float32); top = np.full(W, y, np.float32)
        for px, h, w in peaks: top -= h * np.exp(-((x - px) / w) ** 2)
        top += fbm1d(W, 160, 4, self.seed + seed) * rough; yy = np.arange(H, dtype=np.float32)[:, None]; d = yy - top[None]
        m = np.clip(d / 2.2, 0, 1) * np.exp(-np.clip(d, 0, None) / fade) * a * (0.82 + 0.36 * field(120, 4, 31 + seed % 3))
        m += np.exp(-np.clip(np.abs(d - 5) - 2, 0, None) / 7) * np.clip(d / 2.2, 0, 1) * a * 0.22
        self.C += (rgb(c) - self.C) * np.clip(m * (1 - 0.05 * tooth()), 0, 1)[..., None]

    def hills(self, y=520, c='#8f9a98', a=0.5, kind=0):
        """two or three misty ranges behind the subject"""
        r = np.random.default_rng(self.seed + kind); s = r.uniform(-70, 70, 6)
        self.ridge(y, [(170 + s[0], 210, 160), (700 + s[1], 270, 190)], c, a * 0.62, 190, 1)
        self.ridge(y + 110, [(-10 + s[2], 170, 170), (430 + s[3], 130, 170), (900 + s[4], 190, 170)], c, a, 150, 2)

    def wash(self, y0, y1, c, c2=None, a=0.7, soft=60):
        """a loose band of colour across the paper (sky, ground, wall)"""
        yy = np.arange(H, dtype=np.float32)[:, None]; n = field(200, 4, 40 + int(abs(y0)) % 4); e = (n - 0.5) * soft * 2.2
        m = np.clip((yy - y0 + e) / soft + 0.5, 0, 1) if y0 > 0 else 1.0
        m = m * (np.clip((y1 - yy + e) / soft + 0.5, 0, 1) if y1 < H else 1.0)
        t = np.clip((yy - max(0, y0)) / max(1, min(H, y1) - max(0, y0)) + (field(260, 3, 45) - 0.5) * 0.4, 0, 1)[..., None]
        col = rgb(c) * (1 - t) + rgb(c2 if c2 is not None else c) * t; A = m * a * (0.86 + 0.28 * field(90, 4, 46)) * (1 - 0.03 * tooth())
        self.C += (col - self.C) * np.clip(A, 0, 1)[..., None]

    def bloom(self, cx, cy, rx, ry=None, c='sky', a=0.35, seed=1):
        """a loose blot of colour behind the subject, with a dried edge"""
        ry = ry or rx; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); n = field(210, 4, 50 + seed % 6)
        d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2) + (n - 0.5) * 1.1
        m = np.clip((1 - d) / 0.22, 0, 1); m = m * (0.72 + 0.4 * field(80, 3, 57)) + np.exp(-((d - 0.93) / 0.045) ** 2) * 0.28
        self.C *= 1 - (np.clip(m * a, 0, 1))[..., None] * (1 - rgb(c))

    def shade(self, cx, cy, rx, ry=None, a=0.3, c='#6d7480'):
        self.glaze(ell(cx, cy, rx, ry or rx * 0.16), c, a, soft=max(5, rx * 0.08))

    def floor(self, y=880, c='sand', a=0.6, edge=True):
        self.wash(y, H + 200, c, mix(c, 'brown', 0.25), a, soft=18)

    def room(self, y=830, wall='#e4e6da', floor='#d9b98c'):
        self.wash(-10, y, wall, mix(wall, 'white', 0.4), 0.75, 16); self.wash(y, H + 200, floor, mix(floor, 'brown', 0.3), 0.8, 14)
        self.pen([(-10, y), (W + 10, y + 2)], 3, 'bark', 0.4)

    def day(self, y=640, top='#8fb6cc', low='#e9e6d3', c='#8f9a98', hill=0.45):
        self.wash(-10, y + 60, top, low, 0.85, 80); self.hills(y - 40, c, hill)

    def dusk(self, y=640): self.wash(-10, y + 60, '#8c93b5', '#f0bd93', 0.85, 80); self.hills(y - 40, '#8a7f95', 0.5)
    def night(self, y=1300, c='#2f4562', c2='#6c86a0'): self.wash(-10, y, c, c2, 0.94, 60)
    def stars(self, n=50, y1=600, c='#fbeec2', r=(1.5, 4)):
        g = np.random.default_rng(self.seed + 3)
        for x, y, s in zip(g.uniform(20, W - 20, n), g.uniform(20, y1, n), g.uniform(*r, n)): self.E(x, y, s, s, c, line=0, edge=0, wob=0)

    def grass(self, y, ramp='spring', n=130, h=(16, 44)): self.reeds(-10, W + 10, lambda x: y + 0 * x, n=n, height=h, ramp_=ramp, lean=0.3, width=0.1, seed=self.seed + 5)
    def meadow(self, y=860, c='#a9c07d', c2='#6f9660'):
        x = np.linspace(-20, W + 20, 40); top = y + fbm1d(40, 14, 3, self.seed + 8) * 16
        self.P(np.vstack([np.stack([x, top], 1), [(W + 20, H + 30), (-20, H + 30)]]), c, c2, line=0, d=(0, 1), tone=0.4)

    def tree(self, x, y, h=420, w=None, ramp='spring', trunk=26, lean=0, far=0.0, n=14, leaf=(6, 11), seed=0):
        """trunk standing at (x, y) with a leafy crown"""
        w = w or h * 0.8; t = (x + lean, y - h * 0.62)
        self.branch([(x, y), (x + lean * 0.3, y - h * 0.35), t], trunk, trunk * 0.5, far=far)
        for s in (-1, 1): self.branch([(x + lean * 0.4, y - h * 0.42), (x + lean + s * w * 0.18, y - h * 0.62), (x + lean + s * w * 0.27, y - h * 0.75)], trunk * 0.45, 3, far=far)
        self.foliage(self.crown(x + lean, y - h * 0.68, w, h * 0.62, n=n, seed=self.seed + seed), ramp, leaf=leaf, far=far, seed=self.seed + seed + 1)

    def bush(self, x, y, w=180, h=120, ramp='jade', far=0.0, seed=0, leaf=(5, 9)): self.foliage(self.crown(x, y - h * 0.45, w, h, n=10, seed=self.seed + seed), ramp, leaf=leaf, far=far, seed=self.seed + seed + 1)
    def spray(self, side=1, y=90, kind='pink', seed=0):
        """a branch of blossom reaching in from a top corner"""
        X = (lambda v: W - v) if side > 0 else (lambda v: v)
        self.blossom_branch([(X(-40), y), (X(110), y - 24), (X(260), y + 34), (X(390), y + 4)], 16, 4, kind, flowers=50, spread=30, size=(14, 23), twigs=6, seed=self.seed + seed + 51)
