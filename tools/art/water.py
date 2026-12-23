"""Watercolour: cold-press paper, transparent glazes, soft blooms and hard dried edges."""
from common import W, H
import copy
import numpy as np
from watercolor import Watercolor, hexc
from core import blob_pts, spline, curve

class Fast(Watercolor):
    """Same painter, but small marks are worked out on their own patch of the canvas, not all of it."""
    def view(self, x0, y0, x1, y1):
        x0, y0, x1, y1 = max(0, int(x0)), max(0, int(y0)), min(self.W, int(x1)), min(self.H, int(y1))
        if x1 - x0 < 8 or y1 - y0 < 8: return None, None
        q = copy.copy(self); sl = np.s_[y0:y1, x0:x1]
        q.H, q.W = y1 - y0, x1 - x0
        for k in ('img', 'base', 'tooth', 'XX', 'YY'): setattr(q, k, getattr(self, k)[sl])
        return q, sl

    def stroke(self, pts, width, *a, **k):
        P = np.asarray(pts, float); m = width * 2.5 + 14
        q, sl = self.view(P[:, 0].min() - m, P[:, 1].min() - m, P[:, 0].max() + m, P[:, 1].max() + m)
        if q is not None: Watercolor.stroke(q, P - [sl[1].start, sl[0].start], width, *a, **k)

    def glaze(self, mask, *a, **k):
        ys, xs = np.nonzero(mask.max(1) > 0.004)[0], np.nonzero(mask.max(0) > 0.004)[0]
        if not len(ys): return
        q, sl = self.view(xs[0] - 16, ys[0] - 16, xs[-1] + 17, ys[-1] + 17)
        if q is not None: Watercolor.glaze(q, mask[sl], *a, **k)

def new(seed):
    p = Fast(W, H, seed=seed)
    p.paper()
    return p

def ell(cx, cy, rx, ry, a0=0, a1=2 * np.pi, n=60):
    t = np.linspace(a0, a1, n)
    return [(cx + rx * np.cos(k), cy + ry * np.sin(k)) for k in t]

def wash_bg(p, c1, c2, seed=0, s=0.3):
    r = np.random.default_rng(seed)
    for c, k in ((c1, 0), (c2, 1)):
        p.glaze(p.blobs([(r.uniform(120, 780), r.uniform(160, 1000), r.uniform(150, 270), r.uniform(120, 230)) for _ in range(6)], rough=0.4, soft=26, ragged=0.5), hexc(c), s, edge=0.12, gran=0.4, bloom=2)

def g(p, pts, c, s=0.8, soft=1.6, ragged=0.12, edge=0.5, bloom=0, gran=0.3, cut=None):
    """One painted shape. Strong shapes reserve clean paper first (cut), so colours underneath don't muddy them."""
    P = np.asarray(pts, float); m = soft * 4 + 14
    full = np.zeros((p.H, p.W), np.float32)
    q, sl = p.view(P[:, 0].min() - m, P[:, 1].min() - m, P[:, 0].max() + m, P[:, 1].max() + m)
    if q is None: return full
    mk = q.shape(P - [sl[1].start, sl[0].start], soft=soft, ragged=ragged)
    if cut if cut is not None else s >= 0.65:
        q.img += (q.base - q.img) * mk[..., None]
    Watercolor.glaze(q, mk, hexc(c), s, edge=edge, gran=gran, bloom=bloom)
    full[sl] = mk
    return full

def leaf(p, x, y, a, L, w, c, s=0.8):
    g(p, Watercolor.petal_pts(x, y, a, L, w), c, s, soft=1.4, bloom=1)
    p.line(spline([(x, y), (x + np.cos(a) * L * 0.9, y + np.sin(a) * L * 0.9)], 6), 1.6, strength=0.35)

def fruit():
    p = new(4)
    wash_bg(p, '#f3d9a0', '#cfe0c4', 2, 0.26)
    g(p, ell(450, 1010, 370, 58), '#8d95b6', 0.35, soft=16, edge=0.1)
    for x, y, r, c1, c2 in ((280, 800, 175, '#f2b632', '#e2752c'), (610, 780, 190, '#e8527c', '#b3245c')):
        m = g(p, blob_pts(x, y, r, r * 1.12, rough=0.05, seed=int(x)), c1, 0.85, bloom=2)
        p.glaze(m * np.clip((p.XX - x + (p.YY - y)) / (r * 1.4), 0, 1), hexc(c2), 0.75, edge=0.1, bloom=1)
    for a in np.linspace(0.3, 5.9, 13):      # dragon fruit scales
        x, y = 610 + 170 * np.cos(a), 780 + 190 * np.sin(a)
        leaf(p, x, y, a - 0.4, 92, 30, '#86a84a', 0.8)
    for x, y, r in ((400, 970, 78), (530, 1000, 72), (250, 1000, 66)):
        m = g(p, ell(x, y, r * 1.15, r), '#9dc04b', 0.85, bloom=1)
        p.glaze(m * np.clip((p.YY - y + 10) / r, 0, 1), hexc('#4f8a3a'), 0.7, edge=0.1)
    cx, cy = 460, 520                          # papaya half
    m = g(p, blob_pts(cx, cy, 130, 235, rough=0.03, seed=3, rot=0.45), '#f0913a', 0.85, bloom=2)
    g(p, blob_pts(cx, cy + 6, 56, 140, rough=0.08, seed=5, rot=0.45), '#c9541f', 0.6)
    r = np.random.default_rng(1)
    for _ in range(46):
        t = r.uniform(-1, 1); u = r.uniform(-1, 1) * np.sqrt(1 - t * t)
        x, y = cx - 0.43 * t * 118 + 0.9 * u * 40, cy + 0.9 * t * 118 + 0.43 * u * 40
        g(p, ell(x, y, 11, 9), '#2f2a2c', 0.9, soft=1)
    leaf(p, 300, 640, -2.2, 210, 78, '#6f9a45'); leaf(p, 640, 600, -0.8, 220, 80, '#4f8a55')
    return p

def coffee():
    p = new(6)
    wash_bg(p, '#cfe0dd', '#f4dcb0', 5, 0.3)
    g(p, [(0, 900), (900, 860), (900, 1200), (0, 1200)], '#b98a5c', 0.55, soft=5, ragged=0.3, bloom=2)
    g(p, ell(480, 1050, 260, 40), '#5a4668', 0.45, soft=14, edge=0.1)
    gl = [(310, 520), (590, 520), (566, 1040), (334, 1040)]
    g(p, gl, '#dbe7ea', 0.55, bloom=1)
    g(p, [(328, 900), (573, 900), (565, 1032), (335, 1032)], '#f2e2c4', 0.95)
    m = g(p, [(318, 690), (582, 690), (573, 912), (328, 912)], '#6d3b1f', 0.95, bloom=2)
    p.glaze(m * np.clip((p.YY - 690) / 240, 0, 1), hexc('#c98a4e'), 0.4, edge=0.05)
    for x, y, a in ((400, 720, 0.2), (490, 750, -0.3), (440, 820, 0.5), (520, 840, 0.1)):   # ice
        c, s = np.cos(a) * 46, np.sin(a) * 46
        q = [(x - c + s, y - s - c), (x + c + s, y + s - c), (x + c - s, y + s + c), (x - c - s, y - s + c)]
        p.lift(p.shape(q, soft=2, ragged=0.05), 0.5); p.line(q + q[:1], 2, hexc('#7b8ea0'), 0.45)
    # phin filter on top
    g(p, [(270, 505), (630, 505), (618, 530), (282, 530)], '#8c98a6', 0.9)
    g(p, [(335, 360), (565, 360), (552, 506), (348, 506)], '#a9b5c1', 0.85, bloom=1)
    g(p, [(500, 360), (565, 360), (552, 506), (490, 506)], '#5c6878', 0.6)
    g(p, ell(450, 358, 124, 22), '#7a8796', 0.9); g(p, ell(450, 336, 20, 15), '#4c5664', 0.95)
    p.line(gl + gl[:1], 3, hexc('#6b7d8c'), 0.6)
    p.lift(p.band([(345, 560), (362, 1010)], 10), 0.7)
    for dx in (-60, 10, 70):
        p.lift(p.band(spline([(450 + dx, 310), (430 + dx, 240), (470 + dx, 170), (445 + dx, 90)], 14), 14, soft=8), 0.5)
        p.stroke(spline([(450 + dx, 310), (430 + dx, 240), (470 + dx, 170), (445 + dx, 90)], 14), 8, hexc('#aab4bd'), 0.35, dry=0.4)
    r = np.random.default_rng(3)
    for _ in range(15):
        x, y = r.uniform(620, 860), r.uniform(990, 1140)
        g(p, blob_pts(x, y, 24, 16, rough=0.05, seed=int(x), rot=r.uniform(0, 3)), '#5a3018', 0.9, soft=1.2)
        p.line([(x - 13, y - 3), (x + 13, y + 3)], 2.4, hexc('#2c1408'), 0.7)
    return p

def pho():
    p = new(9)
    wash_bg(p, '#f2cfa6', '#d2dfc6', 8, 0.28)
    cx, cy = 450, 660
    g(p, ell(cx + 16, cy + 40, 392, 380), '#6a6a92', 0.35, soft=18, edge=0.1)
    g(p, ell(cx, cy, 372, 366), '#e9eef0', 0.6, bloom=1)
    p.glaze(p.shape(ell(cx, cy, 366, 360), soft=2) - p.shape(ell(cx, cy, 338, 332), soft=2) , hexc('#2f5f9e'), 0.85, edge=0.4)
    p.glaze(np.clip(p.shape(ell(cx, cy, 326, 320), soft=1.5) - p.shape(ell(cx, cy, 316, 310), soft=1.5), 0, 1), hexc('#2f5f9e'), 0.7)
    m = g(p, ell(cx, cy, 300, 294), '#dba04a', 0.8, bloom=3)
    r = np.random.default_rng(12)
    for _ in range(34):
        a = r.uniform(0, 6.28); d = r.uniform(20, 210); x, y = cx + d * np.cos(a), cy + d * np.sin(a) + 30
        b = r.uniform(0, 6.28); L = r.uniform(60, 130)
        q = spline([(x, y), (x + L * np.cos(b), y + L * np.sin(b) * 0.6), (x + L * np.cos(b + 1.1), y + L * np.sin(b + 1.1))], 12)
        p.lift(p.band(q, 10, soft=1.5) * m, 0.75); p.line(q, 1.8, hexc('#a9803f'), 0.4)
    for x, y, a in ((330, 600, 0.3), (430, 540, -0.2), (360, 740, 0.7), (540, 790, 0.1)):
        g(p, blob_pts(x, y, 86, 44, rough=0.16, seed=int(x), rot=a), '#a4533f', 0.85, bloom=1)
        p.line(spline([(x - 55, y - 8), (x, y + 10), (x + 60, y + 4)], 8), 3, hexc('#e6b9a4'), 0.8)
    for x, y, a in ((560, 560, -0.4), (620, 640, 0.6), (520, 640, 2.6), (600, 520, -1.3), (640, 590, 0.1)):
        leaf(p, x, y, a, 96, 40, '#4f8f45', 0.9)
    for _ in range(26):
        x, y = cx + r.normal(0, 110), cy + r.normal(0, 110)
        p.glaze(np.clip(p.shape(ell(x, y, 13, 12), soft=1) - p.shape(ell(x, y, 6, 5), soft=1), 0, 1), hexc('#5fa03f'), 0.9)
    for x, y in ((420, 850), (470, 480), (290, 680), (590, 720)):
        g(p, ell(x, y, 18, 12), '#cf2d24', 0.95, soft=1)
    for d in (0, 34):
        p.stroke([(600 + d, 60), (820 + d * 0.5, 620)], 17, hexc('#7a3b22'), 0.95, dry=0.12, taper=(0.02, 0.2))
    g(p, blob_pts(150, 1090, 92, 70, rough=0.05, seed=4), '#a6c650', 0.85, bloom=1)
    g(p, ell(150, 1090, 66, 48), '#dfe9a4', 0.8)
    return p

def sea():
    p = new(14)
    p.gradient_wash(0, 520, hexc('#6fb0d8'), hexc('#f7e2c0'), strength=0.65, soft_bottom=20)
    for x, y in ((230, 190), (640, 130), (720, 300)):
        p.lift(p.blobs([(x + d, y + abs(d) * 0.12, 74, 36) for d in (-90, -30, 40, 100)], soft=12), 0.75)
    g(p, [(0, 520)] + [(x, 488 - 58 * np.exp(-((x - 700) / 170) ** 2) - 20 * np.sin(x / 90)) for x in range(0, 920, 20)] + [(900, 520)], '#6f8fae', 0.6, soft=3)
    Y = np.clip((p.YY - 520) / 4, 0, 1) * np.clip((960 + 24 * np.sin(p.XX / 120) - p.YY) / 10, 0, 1)
    p.glaze(Y, hexc('#2f9db0'), 0.75, edge=0.1, gran=0.4, bloom=3)
    p.glaze(Y * np.clip(1 - (p.YY - 520) / 260, 0, 1), hexc('#1d5f94'), 0.7, edge=0.05)
    r = np.random.default_rng(5)
    for _ in range(50):
        y = r.uniform(540, 900); x = r.uniform(-40, 860); L = r.uniform(50, 60 + (y - 520) * 0.6)
        p.lift(p.band(spline([(x, y), (x + L / 2, y - 5), (x + L, y)], 8), 2 + (y - 520) / 110, soft=1.4), 0.6)
    g(p, [(0, 968)] + [(x, 968 + 24 * np.sin(x / 120)) for x in range(0, 920, 20)] + [(900, 1200), (0, 1200)], '#ecc78d', 0.7, soft=3, bloom=2, gran=0.8)
    p.lift(p.band(spline([(-20, 950), (200, 978), (450, 940), (700, 975), (930, 950)], 20), 26, soft=4), 0.95)
    # round basket boat (thuyền thúng)
    g(p, ell(450, 1085, 200, 30), '#6a5a78', 0.45, soft=10, edge=0.1)
    m = g(p, ell(450, 1000, 176, 56) [:31] + [(330, 1065), (450, 1090), (570, 1065)][::1], '#8a5a33', 0.0)
    g(p, [(274, 990)] + list(map(tuple, spline([(274, 990), (320, 1078), (450, 1098), (580, 1078), (626, 990)], 14))), '#a8713d', 0.95, bloom=1)
    g(p, ell(450, 990, 178, 48), '#5f3c22', 0.9); p.glaze(p.shape(ell(450, 998, 158, 38)), hexc('#2f8fa0'), 0.35)
    for k in range(9):
        x = 300 + k * 37
        p.line(spline([(x, 1012), (x + (450 - x) * 0.12, 1086)], 6), 3, hexc('#5f3c22'), 0.6)
    p.stroke([(360, 1000), (700, 820)], 10, hexc('#7a4b28'), 0.9, dry=0.15, taper=(0.02, 0.1))
    g(p, blob_pts(712, 812, 40, 24, rough=0.05, seed=1, rot=-0.5), '#7a4b28', 0.9)
    return p

def flowers():
    p = new(23)
    wash_bg(p, '#dfe3f2', '#f6e0d8', 4, 0.3)
    g(p, ell(470, 1080, 200, 34), '#7a7aa6', 0.4, soft=14, edge=0.1)
    m = g(p, list(map(tuple, spline([(396, 720), (380, 780), (300, 900), (340, 1040), (450, 1072), (560, 1040), (600, 900), (520, 780), (504, 720)], 12))), '#e6eef2', 0.7, bloom=1)
    p.glaze(m * np.clip((p.XX - 470) / 130, 0, 1), hexc('#8aa3c8'), 0.6, edge=0.05)
    r = np.random.default_rng(7)
    for x, y, a, L in ((380, 900, 0.4, 70), (450, 960, 2.2, 80), (510, 890, -2.6, 74), (430, 850, -0.6, 60), (460, 900, 1.2, 70)):
        leaf(p, x, y, a, L, 20, '#1f4f9c', 0.85)
    stems = [((450, 740), (300, 380)), ((450, 740), (470, 300)), ((450, 740), (640, 400)), ((450, 740), (200, 560)), ((450, 740), (700, 600)), ((450, 740), (560, 540)), ((450, 740), (370, 560))]
    for a, b in stems: p.stroke(curve(a, b, r.uniform(-30, 30), 18), 6, hexc('#5d7f45'), 0.85, dry=0.2)
    for x, y, a in ((330, 640, 3.5), (600, 640, -0.3), (420, 520, -2.2), (540, 460, -0.9), (260, 500, -2.6), (650, 520, -0.2)):
        leaf(p, x, y, a, 150, 46, '#6d9a58', 0.75)
    for (x, y), R, c1, c2 in ((stems[0][1], 120, '#f0a3b4', '#cf4a70'), (stems[1][1], 135, '#f7c7c4', '#e0607a'), (stems[2][1], 122, '#f3b487', '#d8623a'), (stems[3][1], 88, '#f6d06a', '#dd8a2a'), (stems[4][1], 90, '#f0a3b4', '#b83f72'), (stems[5][1], 96, '#fbe3da', '#e58a86'), (stems[6][1], 90, '#f3b0c4', '#cc4f7c')):
        off = r.uniform(0, 1)
        for ring, n, s in ((1.0, 7, 0.65), (0.68, 6, 0.6), (0.4, 5, 0.65)):
            for k in range(n):
                a = off + ring * 3 + k * 2 * np.pi / n
                g(p, Watercolor.petal_pts(x + np.cos(a) * R * 0.08, y + np.sin(a) * R * 0.08, a, R * ring, R * 0.4 * ring + 8), c1 if ring > 0.5 else c2, s, soft=1.6, cut=ring == 1.0 and k == 0)
        g(p, ell(x, y, R * 0.13, R * 0.13), '#a86a1e', 0.9)
    p.splatter(hexc('#e0607a'), 26, box=(60, 100, 840, 1100), size=(2, 6), strength=0.5)
    return p

def sunrise():
    p = new(31)
    p.gradient_wash(0, 640, hexc('#8fb4dc'), hexc('#ffc98a'), strength=0.75, soft_bottom=40)
    p.glaze(p.shape(ell(470, 420, 190, 190), soft=60), hexc('#ff9d5c'), 0.45, edge=0)
    g(p, ell(470, 430, 92, 92), '#ef5a36', 0.95, bloom=1)
    for base, amp, c, s, sh in ((560, 60, '#93a3cf', 0.5, 0), (640, 54, '#7d93b8', 0.6, 2), (700, 44, '#6b8f86', 0.7, 4)):
        g(p, [(0, 1200)] + [(x, base - amp * np.sin(x / 150 + sh) - 18 * np.sin(x / 47 + sh)) for x in range(0, 920, 20)] + [(900, 1200)], c, s, soft=6)
    cols = ['#b9cf62', '#8fb64a', '#cdd675', '#6fa24a', '#a8c653', '#5d9148', '#86ac3f']
    for k in range(8):                        # rice terraces
        y = 740 + k * 62; am = 24 + k * 5
        top = [(x, y + am * np.sin(x / (150 + k * 12) + k * 0.7)) for x in range(-20, 940, 20)]
        g(p, top + [(920, 1230), (-20, 1230)], cols[k % 7], 0.85, soft=2, bloom=1, gran=0.5)
        p.glaze(p.band([(x, yy + 16) for x, yy in top], 22, soft=9), hexc('#4d7f3c'), 0.35, edge=0)
        p.lift(p.band([(x, yy + 4) for x, yy in top], 7, soft=1.5), 0.75)
        p.line(top, 3, hexc('#3f6b35'), 0.55)
    x, y = 610, 965
    g(p, [(x - 22, y + 4), (x - 16, y - 58), (x + 12, y - 58), (x + 20, y + 4)], '#8a3f6e', 0.95)
    p.stroke(spline([(x, y), (x - 4, y - 48)], 6), 4, hexc('#6b3b63'), 0.95, dry=0.15, taper=(0.05, 0.2))
    g(p, [(x - 56, y - 50), (x - 2, y - 98), (x + 52, y - 50)], '#eec06a', 0.98, soft=1.2)
    return p

def market():
    p = new(41)
    wash_bg(p, '#f5d7a0', '#c9dde2', 6, 0.3)
    for k in range(9):                          # striped awning
        x = -20 + k * 108
        g(p, [(x, 120), (x + 108, 120), (x + 122, 330), (x + 4, 330)], ('#d8503c', '#f7ead2')[k % 2], 0.85, soft=1.8)
        g(p, ell(x + 63, 330, 59, 28), ('#d8503c', '#f7ead2')[k % 2], 0.85, soft=1.8)
    def seller(x, y, s, shirt):
        g(p, [(x - 105 * s, y + 260 * s), (x - 84 * s, y + 90 * s), (x - 34 * s, y + 42 * s), (x + 34 * s, y + 42 * s), (x + 84 * s, y + 90 * s), (x + 105 * s, y + 260 * s)], shirt, 0.95, bloom=1)
        for d in (-1, 1): p.line(spline([(x + d * 62 * s, y + 110 * s), (x + d * 50 * s, y + 190 * s), (x + d * 8 * s, y + 235 * s)], 8), 4, hexc('#3b2b4a'), 0.35)
        g(p, ell(x, y + 14 * s, 42 * s, 50 * s), '#e0a77c', 0.95)
        g(p, [(x - 128 * s, y + 6 * s), (x, y - 108 * s), (x + 128 * s, y + 6 * s), (x, y + 24 * s)], '#ecc577', 0.98, soft=1.4)
        g(p, [(x + 6 * s, y - 104 * s), (x + 128 * s, y + 6 * s), (x + 16 * s, y + 22 * s)], '#b98a45', 0.55, soft=2)
        for t in (0.3, 0.55, 0.8): p.line(spline([(x - 128 * s * t, y - 108 * s + 114 * s * t), (x, y - 108 * s + 130 * s * t), (x + 128 * s * t, y - 108 * s + 114 * s * t)], 8), 1.8, hexc('#8b6530'), 0.5)
    seller(290, 560, 1.0, '#7d5aa0'); seller(640, 590, 0.95, '#2f7f8c')
    r = np.random.default_rng(2)
    def basket(cx, cy, w, cols):
        for _ in range(26):
            x, y = cx + r.uniform(-w * 0.8, w * 0.8), cy - r.uniform(0, 58)
            q = g(p, ell(x, y, 34, 32), str(r.choice(cols)), 0.95, soft=1.3)
            p.glaze(q * np.clip((p.YY - y) / 40, 0, 1), hexc('#7a3a2a'), 0.35, edge=0)
        g(p, [(cx - w, cy), (cx + w, cy), (cx + w * 0.8, cy + 130), (cx - w * 0.8, cy + 130)], '#b98247', 0.98, bloom=1)
        for k in range(4): p.line(spline([(cx - w * (1 - k * 0.05), cy + 14 + k * 32), (cx, cy + 24 + k * 32), (cx + w * (1 - k * 0.05), cy + 14 + k * 32)], 8), 3, hexc('#6f4720'), 0.6)
        g(p, [(cx - w - 10, cy - 10), (cx + w + 10, cy - 10), (cx + w + 6, cy + 14), (cx - w - 6, cy + 14)], '#8d5c2c', 0.95)
    basket(190, 900, 150, ['#e8a62c', '#f0bf46', '#e08a2a']); basket(700, 910, 150, ['#7fae44', '#a3c653', '#5d9440']); basket(450, 1020, 170, ['#d13f3a', '#e2624a', '#c32f4a'])
    return p

def fish():
    p = new(52)
    p.glaze(np.ones((H, W), np.float32) * np.clip(0.6 + 0.4 * (p.YY / H), 0, 1), hexc('#8cc7c4'), 0.6, edge=0, gran=0.5, bloom=5, variation=0.5)
    r = np.random.default_rng(3)
    for _ in range(8): p.lift(p.band(spline([(r.uniform(-50, 600), y := r.uniform(40, 1150)), (r.uniform(300, 700), y + 20), (r.uniform(500, 960), y)], 12), r.uniform(4, 12), soft=6), 0.35)
    def koi(pts, w, c, spots, seed):
        S = spline(pts, 22); n = len(S)
        t = np.linspace(0, 1, n); half = w * np.sin(np.pi * np.clip(t * 0.86 + 0.1, 0, 1)) ** 0.75
        T = np.gradient(S, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], 1)
        L, R = S + N * half[:, None], S - N * half[:, None]
        g(p, [tuple(q) for q in np.vstack([L, R[::-1]]) + np.array([26, 40])], '#3f7f8c', 0.4, soft=12, edge=0)
        a = np.arctan2(T[-1][1], T[-1][0])
        for d, k in ((-0.42, 1.5), (0.42, 1.5), (0, 1.15)): g(p, Watercolor.petal_pts(*S[-6], a + d, w * 2.0 * k, w * 0.62), c, 0.6, soft=2)
        for i, sd in ((n // 4, 1), (n // 4, -1), (n * 6 // 10, 1), (n * 6 // 10, -1)):
            q = S[i] + N[i] * sd * half[i] * 0.8; aa = np.arctan2(T[i][1], T[i][0]) + sd * 0.95
            g(p, Watercolor.petal_pts(q[0], q[1], aa, w * 1.25, w * 0.5), c, 0.6, soft=2)
        body = p.shape(np.vstack([L, R[::-1]]), soft=1.6, ragged=0.08); p.lift(body, 0.95)
        p.glaze(body, hexc('#fbe9da'), 0.7, edge=0.5)
        rr = np.random.default_rng(seed)
        p.glaze(body * p.blobs([(S[int(i)][0] + rr.normal(0, w * 0.2), S[int(i)][1] + rr.normal(0, w * 0.2), w * 0.8, w * 0.62) for i in spots], rough=0.35, soft=3), hexc(c), 0.98, edge=0.6, bloom=2)
        for sd in (1, -1):
            e = S[n // 14] + N[n // 14] * sd * half[n // 14] * 0.72; g(p, ell(e[0], e[1], 8, 8), '#1c1c22', 0.98, soft=1)
        p.line(S[n // 6: n * 9 // 10], 2.6, hexc('#8d4326'), 0.4)
    koi([(560, 180), (420, 300), (360, 470), (470, 640)], 82, '#e2542c', (3, 22, 34, 52), 1)
    koi([(330, 1020), (480, 930), (600, 770), (560, 580)], 76, '#e98a2a', (8, 26, 48), 2)
    for x, y, R in ((120, 230, 120), (770, 1010, 140), (800, 860, 80), (90, 960, 90)):
        a0 = r.uniform(0, 6); g(p, [(x, y)] + ell(x, y, R, R * 0.92, a0, a0 + 5.8), '#4d8f56', 0.9, bloom=2)
        for k in range(7): p.line([(x, y), (x + R * 0.85 * np.cos(a0 + 0.4 + k * 0.8), y + R * 0.8 * np.sin(a0 + 0.4 + k * 0.8))], 2, hexc('#24573a'), 0.5)
    return p

def kite():
    p = new(61)
    p.gradient_wash(0, 1050, hexc('#5aa3dc'), hexc('#e4f0ee'), strength=0.75, soft_bottom=60)
    for x, y, s in ((230, 640, 1.2), (690, 500, 1.0), (560, 820, 1.3), (120, 300, 0.7)):
        p.lift(p.blobs([(x + d * s, y - (70 - abs(d) * 0.5) * 0.5 * s, 70 * s, 48 * s) for d in (-110, -55, 0, 55, 110)], soft=9), 0.9)
    g(p, [(0, 1040)] + [(x, 1050 - 40 * np.sin(x / 170)) for x in range(0, 920, 20)] + [(900, 1200), (0, 1200)], '#86ad4a', 0.85, soft=3, bloom=3, gran=0.5)
    A = np.array([(470, 130), (680, 340), (520, 560), (330, 330)], float); c = np.array([500, 330.0])
    for k, col in enumerate(('#e2452f', '#f2b22e', '#2f7fb8', '#ef7f3a')):
        g(p, [tuple(c), tuple(A[k]), tuple(A[(k + 1) % 4])], col, 0.95, soft=1.4, bloom=1)
    p.line([tuple(A[0]), tuple(A[2])], 3, strength=0.7); p.line([tuple(A[3]), tuple(A[1])], 3, strength=0.7)
    tail = spline([(520, 560), (600, 660), (500, 740), (590, 830)], 16); p.stroke(tail, 4, hexc('#b03a2a'), 0.9, dry=0.1)
    for i in (12, 24, 36, 46):
        x, y = tail[min(i, len(tail) - 1)]
        for a in (0.5, 3.6): g(p, Watercolor.petal_pts(x, y, a, 44, 24), '#f2b22e' if i % 24 else '#e2452f', 0.95)
    p.line(spline([(500, 330), (400, 620), (280, 850), (236, 985)], 20), 2, hexc('#445'.replace('445', '444455')), 0.7)
    for x, y, shirt, h in ((220, 1070, '#d8432f', 1.0), (330, 1088, '#2f6fae', 0.82)):
        p.stroke([(x, y), (x + 2, y - 62 * h)], 34 * h, hexc(shirt), 0.95, dry=0.1, taper=(0.05, 0.2))
        p.stroke([(x + 4, y - 50 * h), (x + 22, y - 88 * h)], 9, hexc('#e0a77c'), 0.95, dry=0.1)
        for d in (-9, 10): p.stroke([(x + d, y - 4), (x + d * 1.6, y + 40 * h)], 10 * h, hexc('#444455'), 0.9, dry=0.1)
        g(p, ell(x, y - 88 * h, 20 * h, 22 * h), '#2b2024', 0.95, soft=1.2)
    return p

def tea():
    p = new(73)
    wash_bg(p, '#dfe7d2', '#f3dcc0', 9, 0.32)
    g(p, [(0, 860), (900, 830), (900, 1200), (0, 1200)], '#a9785a', 0.5, soft=5, ragged=0.3, bloom=2)
    g(p, ell(450, 930, 330, 42), '#584a70', 0.45, soft=14, edge=0.1)
    x, y = 420, 730
    p.stroke(spline([(x - 200, y - 40), (x - 330, y - 100), (x - 330, y + 70), (x - 180, y + 90)], 16), 26, hexc('#e4edf0'), 0.95, dry=0.05, taper=(0.02, 0.02))
    p.line(spline([(x - 200, y - 40), (x - 336, y - 104), (x - 336, y + 74), (x - 180, y + 94)], 16), 4, hexc('#2f5f9e'), 0.7)
    g(p, list(map(tuple, spline([(x + 170, y + 40), (x + 270, y - 30), (x + 320, y - 130), (x + 356, y - 122), (x + 316, y + 20), (x + 180, y + 120)], 10))), '#e4edf0', 0.95)
    m = g(p, ell(x, y + 20, 226, 186), '#e8f0f2', 0.95, bloom=1)
    p.glaze(m * np.clip((p.XX - x + (p.YY - y) * 0.6) / 240, 0, 1), hexc('#8aa3c8'), 0.6, edge=0.05)
    g(p, ell(x, y - 152, 112, 30), '#d3e0e6', 0.98); g(p, ell(x, y - 192, 24, 24), '#2f5f9e', 0.95)
    for a in np.linspace(0, 6.28, 9)[:-1]: leaf(p, x + 18 * np.cos(a), y + 30 + 18 * np.sin(a), a, 78, 24, '#1f4f9c', 0.9)
    for k in range(9):
        b = 0.35 + k * 0.3; g(p, ell(x + 210 * np.cos(b), y + 20 + 170 * np.sin(b), 9, 9), '#1f4f9c', 0.85, soft=1.2)
    for cx, cy in ((250, 1010), (640, 1030)):
        g(p, ell(cx, cy + 74, 120, 20), '#584a70', 0.45, soft=8, edge=0.1)
        g(p, list(map(tuple, spline([(cx - 96, cy - 14), (cx - 70, cy + 66), (cx, cy + 82), (cx + 70, cy + 66), (cx + 96, cy - 14)], 12))), '#e8f0f2', 0.98)
        g(p, ell(cx, cy - 14, 96, 24), '#c98a35', 0.95); p.line(ell(cx, cy - 14, 97, 25), 4, hexc('#2f5f9e'), 0.75)
        for dx in (-20, 20):
            p.stroke(spline([(cx + dx, cy - 50), (cx + dx - 18, cy - 100), (cx + dx + 14, cy - 150)], 12), 8, hexc('#b8bfc6'), 0.35, dry=0.4)
    return p

SCENES = dict(fruit=fruit, coffee=coffee, pho=pho, sea=sea, flowers=flowers, sunrise=sunrise, market=market, fish=fish, kite=kite, tea=tea)
