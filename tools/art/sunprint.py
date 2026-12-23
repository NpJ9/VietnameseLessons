"""Cyanotype sun prints: everyday things laid on Prussian-blue paper, as pale silhouettes."""
from common import W, H
import numpy as np
from cyanotype import Cyanotype
from core import spline, blob_pts

def new(seed):
    c = Cyanotype(W, H, seed=seed)
    c.coat(44, 44, W - 44, H - 48)
    return c

def ell(cx, cy, rx, ry=None, a0=0, a1=2 * np.pi, n=72):
    t = np.linspace(a0, a1, n); ry = ry or rx
    return np.stack([cx + rx * np.cos(t), cy + ry * np.sin(t)], 1)

def rrect(x0, y0, x1, y1, r):
    out = []
    for cx, cy, a in ((x1 - r, y0 + r, -np.pi / 2), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, np.pi / 2), (x0 + r, y0 + r, np.pi)):
        out.append(ell(cx, cy, r, r, a, a + np.pi / 2, 10))
    return np.vstack(out)

def T(pts, cx, cy, rot=0.0, s=1.0):
    P = np.asarray(pts, float) * s; c, n = np.cos(rot), np.sin(rot)
    return np.stack([cx + P[:, 0] * c - P[:, 1] * n, cy + P[:, 0] * n + P[:, 1] * c], 1)

def diff(c, a, b): return np.clip(c.shapes(a) - c.shapes(b), 0, 1)

def sprig(c, pts, n=9, L=70, wd=22, op=0.72, lift=0.6, side=0.95):
    """a leafy twig: keeps every print botanical"""
    q = spline(pts, 18); leaves, ribs = [], []
    for k in range(n):
        i = int((0.12 + 0.86 * k / n) * (len(q) - 2)); d = q[i + 1] - q[i]; a = np.arctan2(d[1], d[0]) + (side if k % 2 else -side)
        l = L * (1.05 - 0.5 * k / n); leaves.append(Cyanotype.leaf_pts(q[i][0], q[i][1], a, l, wd * (1.05 - 0.4 * k / n)))
        ribs.append([tuple(q[i]), (q[i][0] + np.cos(a) * l * 0.9, q[i][1] + np.sin(a) * l * 0.9)])
    d = q[-1] - q[-3]; leaves.append(Cyanotype.leaf_pts(*q[-1], np.arctan2(d[1], d[0]), L * 0.6, wd * 0.7))
    c.place(c.shapes(leaves), opacity=op, texture=0.18, lift=lift); c.place(c.lines(ribs, 1.6), opacity=0.45, lift=lift)
    c.line(q, 4.5, opacity=0.95, taper=True, lift=lift)

def fern():
    c = new(3)
    for base, mid, tip, L0, n in (((470, 1150), (420, 640), (560, 130), 235, 22), ((180, 1130), (170, 860), (270, 560), 110, 14), ((760, 1130), (770, 900), (690, 640), 110, 13)):
        r = spline([base, mid, tip], 40); bl, rb = [], []
        for k in range(n * 2):
            s = 0.08 + 0.9 * k / (n * 2); i = int(s * (len(r) - 2)); d = r[i + 1] - r[i]; d /= np.linalg.norm(d) + 1e-6
            side = 1 if k % 2 else -1; L = L0 * np.sin(np.pi * (0.15 + 0.85 * s)) ** 0.7
            a = np.arctan2(d[1], d[0]) + side * 1.12
            tt = np.linspace(0, 1, 50); u = np.array([np.cos(a), np.sin(a)]); nn = np.array([-u[1], u[0]])
            mid_ = r[i] + np.outer(tt * L, u) + np.outer(tt ** 2 * L * 0.16, d)
            h = (6 + L * 0.085) * np.sqrt(1 - tt * 0.98) * (0.62 + 0.38 * np.abs(np.sin(np.pi * tt * max(4, L / 15))))
            bl.append(np.vstack([mid_ + nn * h[:, None], (mid_ - nn * h[:, None])[::-1]])); rb.append(mid_)
        c.place(c.shapes(bl), opacity=0.86, texture=0.16); c.place(c.lines(rb, 1.6), opacity=0.5); c.line(r, 7, taper=True)
    return c

def key():
    c = new(12)
    def one(x, y, rot, s):
        P = lambda q: T(q, x, y, rot, s)
        c.place(diff(c, [P(ell(0, -200, 96)), P(ell(-76, -238, 46)), P(ell(76, -238, 46)), P(ell(0, -300, 46))], [P(ell(0, -200, 52)), P(ell(0, -302, 20)), P(ell(-78, -240, 20)), P(ell(78, -240, 20))]), 0.97)
        c.place(c.shapes([P([(-17, -112), (17, -112), (17, 330), (-17, 330)]), P(rrect(-34, -112, 34, -84, 10)), P(rrect(-28, -64, 28, -46, 8)),
                          P([(15, 208), (100, 208), (100, 238), (70, 238), (70, 256), (100, 256), (100, 300), (15, 300)])]), 0.97)
    one(360, 600, 0.22, 1.25); one(630, 700, -0.32, 0.85)
    c.line(spline([(470, 230), (560, 130), (690, 210), (650, 330), (540, 300), (500, 420)], 24), 5, opacity=0.8, lift=0.8)
    sprig(c, [(130, 1120), (300, 1080), (500, 1090), (700, 1030)], 9, 84, 24)
    return c

def clock():
    c = new(18)
    x, y, R = 450, 640, 270
    c.place(diff(c, [ell(x, y, R + 34)], [ell(x, y, R)]), 0.97); c.place(c.shapes([ell(x, y, R)]), 0.34)
    c.place(c.shapes([rrect(x - 26, y - R - 84, x + 26, y - R - 28, 10), rrect(x - 42, y - R - 118, x + 42, y - R - 78, 14)]), 0.97)
    c.place(diff(c, [ell(x, y - R - 160, 60)], [ell(x, y - R - 160, 40)]), 0.95)
    marks = []
    for k in range(60):
        a = k * np.pi / 30; r0 = R - (54 if k % 5 == 0 else 28); w = 0.028 if k % 5 == 0 else 0.007
        marks.append([(x + r * np.cos(a + d), y + r * np.sin(a + d)) for r, d in ((r0, -w), (R - 14, -w), (R - 14, w), (r0, w))])
    c.place(c.shapes(marks), 0.95)
    for a, L, wd in ((-2.35, 150, 30), (-0.75, 214, 22)):
        c.place(c.shapes([Cyanotype.leaf_pts(x - 34 * np.cos(a), y - 34 * np.sin(a), a, L + 34, wd, tip=0.6)]), 1.0)
    c.place(c.shapes([ell(x, y, 20)]), 1.0)
    ch = spline([(x + 40, y - R - 190), (720, 130), (800, 330), (770, 560), (820, 800)], 26)
    c.place(np.clip(c.shapes([T(ell(0, 0, 15, 9), *ch[i], np.arctan2(*(ch[i + 1] - ch[i])[::-1])) for i in range(0, len(ch) - 1, 2)]) - c.shapes([ell(*ch[i], 4.5) for i in range(0, len(ch) - 1, 2)]), 0, 1), 0.92)
    sprig(c, [(120, 1110), (260, 1060), (420, 1070), (560, 1020)], 8, 76, 22)
    return c

def letter():
    c = new(27)
    q = lambda P: T(P, 430, 620, -0.12)
    c.place(c.shapes([q(rrect(-290, -190, 290, 200, 8))]), 0.62, texture=0.1)
    c.place(c.shapes([q([(-290, -186), (0, 60), (290, -186), (290, -196), (-290, -196)])]), 0.42)
    c.place(c.lines([q([(-290, 196), (-46, 22)]), q([(290, 196), (46, 22)]), q([(-290, -186), (0, 60), (290, -186)])], 4), 0.6)
    c.place(c.shapes([q(ell(0, 52, 44))]), 0.97)
    st = q(rrect(170, -150, 256, -52, 3)); c.place(c.shapes([st]), 0.6)
    p = lambda P: T(P, 640, 640, 0.42)
    f = spline([(0, 420), (-14, 100), (30, -300)], 40)
    L = np.array([(-6 - 74 * np.sin(np.pi * t) ** 0.6 * (1 - 0.3 * t), 200 - 560 * t) for t in np.linspace(0, 1, 40)]); R = np.array([(6 + 52 * np.sin(np.pi * t) ** 0.6, 200 - 560 * t) for t in np.linspace(0, 1, 40)])
    c.place(c.shapes([p(np.vstack([L, R[::-1]]))]), 0.7, texture=0.2, lift=0.6)
    c.place(c.lines([p([(0, 180 - k * 20), (-78 * np.sin(np.pi * (k / 26 + 0.02)) ** 0.6, 120 - k * 20)]) for k in range(26)] + [p([(0, 180 - k * 20), (56 * np.sin(np.pi * (k / 26 + 0.02)) ** 0.6, 130 - k * 20)]) for k in range(26)], 1.8), 0.4, lift=0.6)
    c.line(p([(0, 430), (0, 200), (4, -350)]), 10, taper=False)
    c.line(spline([(150, 940), (260, 900), (330, 960), (420, 910), (520, 960)], 16), 5, opacity=0.9)
    sprig(c, [(130, 250), (260, 190), (420, 220), (560, 170)], 8, 80, 24)
    return c

def bicycle():
    c = new(35)
    A, B, R = (245, 760), (655, 760), 158
    for x, y in (A, B):
        c.place(diff(c, [ell(x, y, R)], [ell(x, y, R - 15)]), 0.97); c.place(c.lines([[(x, y), (x + (R - 12) * np.cos(a), y + (R - 12) * np.sin(a))] for a in np.linspace(0, 2 * np.pi, 25)[:-1]], 2.4), 0.6); c.place(c.shapes([ell(x, y, 15)]), 1)
    bb, seat, head = (420, 770), (368, 548), (590, 530)
    c.place(np.maximum(c.lines([[A, bb, (578, 575)], [A, (376, 580)], [bb, seat], [(376, 580), (584, 556)], [head, B]], 12), 0), 0.98)
    c.place(diff(c, [ell(*bb, 46)], [ell(*bb, 30)]), 0.95); c.place(c.lines([[A[0:2], (420, 726)], [(245, 775), (420, 814)]], 4), 0.8)
    c.place(c.lines([[bb, (470, 832)], [(446, 832), (498, 832)]], 9), 0.95)
    c.place(c.shapes([T(blob_pts(0, 0, 62, 17, rough=0.02), 364, 540, -0.06)]), 1); c.place(c.lines([[head, (578, 470)]], 10), 0.98)
    c.line(spline([(520, 440), (570, 452), (620, 440), (650, 478)], 12), 11)
    c.place(c.shapes([[(610, 500), (742, 500), (726, 610), (628, 610)]]), 0.5); c.place(c.lines([[(610 + k * 26, 500), (628 + k * 19, 610)] for k in range(6)] + [[(612, 530), (738, 530)], [(616, 560), (734, 560)], [(622, 588), (730, 588)]], 4), 0.75)
    for x, y, r in ((640, 450, 44), (700, 420, 50), (735, 465, 38), (672, 385, 36)):
        c.place(c.shapes([Cyanotype.leaf_pts(x, y, a, r, r * 0.62, tip=0.7) for a in np.linspace(0, 2 * np.pi, 8)[:-1]]), 0.72, lift=0.8); c.place(c.shapes([ell(x, y, r * 0.2)]), 1)
    c.line([(90, 930), (815, 930)], 4, opacity=0.7)
    sprig(c, [(110, 330), (250, 260), (400, 270), (540, 210)], 9, 78, 22); sprig(c, [(800, 1110), (640, 1060), (460, 1070), (300, 1030)], 9, 74, 22)
    return c

def coins():
    c = new(44)
    r = np.random.default_rng(3)
    for x, y, R in ((300, 420, 130), (560, 330, 104), (610, 600, 142), (330, 720, 112), (540, 890, 126), (250, 980, 92)):
        a = r.uniform(-0.5, 0.5); s = R * 0.25
        c.place(diff(c, [ell(x, y, R)], [T(rrect(-s, -s, s, s, 3), x, y, a)]), 0.8, texture=0.14)
        c.place(diff(c, [ell(x, y, R)], [ell(x, y, R * 0.88)]), 0.85); c.place(diff(c, [T(rrect(-s - 11, -s - 11, s + 11, s + 11, 4), x, y, a)], [T(rrect(-s, -s, s, s, 3), x, y, a)]), 0.85)
        c.place(c.shapes([T(blob_pts(0, 0, R * 0.1, R * 0.19, rough=0.25, seed=k), x + R * 0.57 * np.cos(a + k * np.pi / 2), y + R * 0.57 * np.sin(a + k * np.pi / 2), a) for k in range(4)]), 0.6)
    c.line(spline([(120, 160), (220, 300), (300, 420), (450, 360), (560, 330), (660, 450), (610, 600), (450, 660), (330, 720), (420, 820), (540, 890), (400, 960), (250, 980), (180, 1100)], 22), 7, opacity=0.9, lift=0.5)
    sprig(c, [(800, 1120), (780, 960), (790, 800), (740, 660)], 8, 70, 20)
    return c

def glasses():
    c = new(53)
    for sd in (-1, 1):
        q = [T(rrect(-205, -270, 205, 270, 6), 450 + sd * 172, 770, sd * 0.045)]
    P = [(450, 500), (300, 470), (110, 505), (110, 1035), (300, 1000), (450, 1035), (600, 1000), (790, 1035), (790, 505), (600, 470)]
    c.place(c.shapes([P]), 0.55, texture=0.1); c.line([(450, 500), (450, 1035)], 7, opacity=0.7)
    r = np.random.default_rng(1); ln = []
    for sd in (0, 1):
        for k in range(12):
            x0 = 150 + sd * 340; y = 560 + k * 36; w = 262 * (r.uniform(0.5, 1) if k % 4 == 3 else 1)
            ln.append(spline([(x0, y + (0 if sd else 6)), (x0 + w / 2, y - 8), (x0 + w, y + (6 if sd else -2))], 8))
    c.place(c.lines(ln, 6), 0.6)
    for x in (300, 590):
        c.place(diff(c, [T(ell(0, 0, 124, 106), x, 330, 0)], [T(ell(0, 0, 104, 87), x, 330, 0)]), 0.98); c.place(c.shapes([ell(x, 330, 104, 87)]), 0.3)
    c.line(spline([(418, 312), (445, 286), (472, 312)], 10), 17); c.line(spline([(178, 310), (130, 250), (150, 170), (240, 150)], 14), 14, opacity=0.95); c.line(spline([(712, 310), (770, 250), (750, 170), (660, 150)], 14), 14, opacity=0.95)
    return c

def dandelion():
    c = new(62)
    rng = np.random.default_rng(9); X, Y, R = 420, 470, 235; bk, fl = [], []
    for _ in range(360):
        v = rng.normal(size=3); v /= np.linalg.norm(v); l = np.hypot(v[0], v[1]) + 1e-6; u = v[:2] / l
        b0 = np.array([X, Y]) + u * 12 * l; b1 = np.array([X, Y]) + u * R * 0.62 * l; bk.append([b0, b1]); a0 = np.arctan2(u[1], u[0])
        for f in range(13):
            a = a0 + (f / 12 - 0.5) * 2; L = R * 0.4 * rng.uniform(0.8, 1.05) * (0.55 + 0.45 * l); fl.append([b1, b1 + np.array([np.cos(a), np.sin(a)]) * L])
    c.place(c.lines(fl, 1.5), 0.32, lift=1.1); c.place(c.lines(bk, 1.6), 0.6, lift=0.8); c.place(c.shapes([ell(X, Y, 13)]), 1)
    c.line(spline([(X, Y + 10), (X + 24, 760), (X - 10, 1160)], 20), 9, lift=0.8)
    for x, y, a, s in ((700, 330, -0.7, 1.2), (780, 200, -0.5, 1.0), (640, 170, -1.0, 0.9), (790, 520, -0.4, 0.9), (740, 690, -0.6, 0.8)):
        u = np.array([np.cos(a), np.sin(a)]); q = np.array([x, y]); b = q + u * 78 * s
        c.place(c.shapes([Cyanotype.leaf_pts(*q, a + np.pi, 28 * s, 8 * s)]), 0.95); c.line([q, b], 2, opacity=0.8)
        c.place(c.lines([[b, b + np.array([np.cos(a + d), np.sin(a + d)]) * 52 * s] for d in np.linspace(-1.15, 1.15, 17)], 1.5), 0.62, lift=0.8)
    for a, L in ((-2.6, 260), (-0.5, 280), (-2.2, 180), (-1.0, 200)): c.place(c.shapes([Cyanotype.leaf_pts(412, 1130, a, L, 62, serrate=0.5)]), 0.72, texture=0.18)
    return c

def shirt():
    c = new(71)
    P = [(330, 330), (390, 300), (450, 345), (510, 300), (570, 330), (770, 470), (690, 610), (610, 556), (612, 990), (288, 990), (290, 556), (210, 610), (130, 470)]
    c.place(c.shapes([P]), 0.6, texture=0.16)
    c.place(c.lines([P + P[:1], [(450, 345), (450, 990)], [(290, 556), (300, 440)], [(610, 556), (600, 440)], [(330, 330), (392, 420), (450, 345), (508, 420), (570, 330)], [(228, 580), (150, 440)], [(672, 580), (750, 440)]], 6), 0.7)
    c.place(c.shapes([[(330, 330), (390, 300), (450, 345), (392, 420)], [(570, 330), (510, 300), (450, 345), (508, 420)]]), 0.6)
    c.place(c.shapes([ell(450, 470 + k * 104, 14) for k in range(5)]), 1); c.place(diff(c, [rrect(500, 560, 586, 670, 8)], [rrect(508, 580, 578, 662, 6)]), 0.6)
    c.line(spline([(450, 296), (450, 232), (492, 206), (470, 158), (424, 176)], 14), 10); c.line(spline([(250, 380), (450, 288), (650, 380)], 12), 10, opacity=0.9)
    sprig(c, [(120, 1110), (320, 1070), (560, 1100), (780, 1050)], 11, 74, 21)
    return c

def medicine():
    c = new(83)
    c.place(c.shapes([rrect(240, 480, 500, 1010, 40)]), 0.4); c.place(diff(c, [rrect(240, 480, 500, 1010, 40)], [rrect(254, 494, 486, 996, 32)]), 0.6); c.place(c.shapes([rrect(300, 420, 440, 490, 8), rrect(286, 350, 454, 430, 12)]), 0.95)
    c.place(c.shapes([rrect(240, 640, 500, 880, 2)]), 0.72); c.place(np.clip(c.shapes([rrect(346, 690, 394, 830, 4), rrect(300, 736, 440, 784, 4)]), 0, 1), 0.98)
    for x, y, a in ((610, 960, 0.5), (690, 880, -0.6), (600, 830, 1.3), (720, 1010, 0.1)):
        c.place(c.shapes([T(rrect(-52, -21, 52, 21, 20), x, y, a)]), 0.6); c.place(c.shapes([T(rrect(-52, -21, 0, 21, 14), x, y, a)]), 0.85)
    for x, y in ((560, 1070), (650, 1080), (780, 940)): c.place(c.shapes([ell(x, y, 26)]), 0.92)
    sprig(c, [(620, 760), (640, 560), (700, 380), (690, 170)], 13, 116, 40, side=0.85); sprig(c, [(130, 760), (150, 560), (130, 380), (190, 220)], 9, 84, 26)
    return c

def compass():
    c = new(94)
    x, y, R = 450, 600, 300
    c.place(diff(c, [ell(x, y, R + 26)], [ell(x, y, R)]), 0.95); c.place(diff(c, [ell(x, y, R - 40)], [ell(x, y, R - 46)]), 0.8)
    c.place(c.lines([[(x + (R - 38) * np.cos(a), y + (R - 38) * np.sin(a)), (x + (R - 6) * np.cos(a), y + (R - 6) * np.sin(a))] for a in np.linspace(0, 2 * np.pi, 73)[:-1]], 3), 0.75)
    for k in range(8):
        a = k * np.pi / 4 - np.pi / 2; L = 236 if k % 2 == 0 else 150; w = 34 if k % 2 == 0 else 24; tip = (x + L * np.cos(a), y + L * np.sin(a))
        for sd, o in ((1, 0.9), (-1, 0.42)): c.place(c.shapes([[(x, y), (x + w * 1.4 * np.cos(a + sd * np.pi / 4), y + w * 1.4 * np.sin(a + sd * np.pi / 4)), tip]]), o)
    c.place(c.shapes([ell(x, y, 18)]), 1); c.place(diff(c, [ell(x, y - R - 70, 52)], [ell(x, y - R - 70, 34)]), 0.95)
    sprig(c, [(150, 1110), (340, 1060), (540, 1090), (760, 1030)], 11, 84, 25)
    return c

def cutlery():
    c = new(101)
    c.place(c.shapes([T(blob_pts(0, 0, 88, 124, rough=0.01), 280, 330)]), 0.9); c.place(diff(c, [T(ell(0, 0, 70, 104), 280, 330)], [T(ell(0, 0, 63, 97), 280, 330)]), 0.5)
    c.place(c.shapes([[(262, 440), (298, 440), (304, 960), (310, 1050), (250, 1050), (256, 960)]]), 0.9)
    for x0, x1 in ((430, 470), (500, 520)): c.place(c.shapes([[(x0 - 7, 190), (x0 + 7, 190), (x1 + 14, 1060), (x1 - 14, 1060)]]), 0.95); c.place(c.shapes([[(x1 - 12, 900), (x1 + 12, 900), (x1 + 14, 1060), (x1 - 14, 1060)]]), 0.5)
    for k in range(4): c.place(c.shapes([rrect(608 + k * 38, 200, 628 + k * 38, 400, 9)]), 0.9)
    c.place(c.shapes([np.vstack([[(608, 380), (742, 380)], ell(675, 420, 67, 74, 0, np.pi, 20)]), [(658, 480), (692, 480), (704, 1050), (646, 1050)]]), 0.9)
    sprig(c, [(140, 1130), (330, 1110), (560, 1130), (780, 1090)], 11, 54, 17)
    return c

def phone():
    c = new(113)
    q = lambda P: T(P, 440, 590, -0.13)
    c.place(c.shapes([q(rrect(-190, -370, 190, 370, 46))]), 0.88); c.place(diff(c, [q(rrect(-168, -340, 168, 340, 28))], [q(rrect(-160, -332, 160, 332, 24))]), 0.6)
    neg = c.shapes([q(rrect(-160, -332, 160, 332, 24))])
    c.trans = np.clip(c.trans + neg * 0.5, 0, 1)  # the lit screen lets the sun through
    for x0, y0, x1, y1, o in ((-134, -270, 70, -196, 0.8), (-60, -166, 134, -92, 0.95), (-134, -62, 20, 12, 0.8), (-90, 42, 134, 156, 0.95), (-134, 186, 40, 260, 0.8)): c.place(c.shapes([q(rrect(x0, y0, x1, y1, 26))]), o)
    c.line(spline([(488, 960), (520, 1080), (680, 1090), (790, 960), (720, 800), (800, 640), (740, 460)], 24), 9, opacity=0.95)
    sprig(c, [(720, 400), (700, 280), (740, 180), (700, 110)], 7, 72, 24); sprig(c, [(110, 1090), (130, 930), (110, 800)], 6, 62, 20)
    return c

def butterfly():
    c = new(127)
    def fly(x, y, rot, s):
        P = lambda q: T(q, x, y, rot, s); up, lo, sp, ve = [], [], [], []
        for m in (1, -1):
            U = spline([(6, -20), (70, -190), (210, -270), (300, -220), (260, -90), (150, -10), (6, 10)], 12) * [m, 1]; D = spline([(6, 0), (130, 0), (210, 70), (190, 170), (130, 200), (110, 270), (80, 190), (30, 120), (6, 40)], 12) * [m, 1]
            up.append(P(U)); lo.append(P(D))
            for t in np.linspace(0.12, 0.9, 9): ve += [P([(8 * m, -8), U[int(t * (len(U) - 1))]]), P([(8 * m, 12), D[int(t * (len(D) - 1))]])]
            sp += [P(ell(m * a, b, r)) for a, b, r in ((232, -200, 18), (250, -150, 14), (240, -108, 11), (170, 120, 15), (140, 160, 11), (180, 80, 11))]
        c.place(c.shapes(up), 0.62, texture=0.2, lift=0.4); c.place(c.shapes(lo), 0.52, texture=0.2, lift=0.6); c.place(c.lines(ve, 2.4), 0.5); c.place(c.shapes(sp), 0.8)
        c.place(c.shapes([P(blob_pts(0, 20, 13, 88, rough=0.02)), P(ell(0, -80, 16))]), 1)
        for m in (1, -1): c.line(P(spline([(0, -90), (m * 34, -160), (m * 70, -196)], 10)), 3.4, opacity=0.9)
    fly(440, 480, -0.24, 1.12); fly(640, 900, 0.5, 0.52); fly(220, 880, -0.7, 0.4)
    sprig(c, [(330, 1140), (390, 980), (430, 820)], 7, 80, 24)
    return c

SCENES = dict(fern=fern, key=key, clock=clock, letter=letter, bicycle=bicycle, coins=coins, glasses=glasses, dandelion=dandelion, shirt=shirt, medicine=medicine, compass=compass, cutlery=cutlery, phone=phone, butterfly=butterfly)
