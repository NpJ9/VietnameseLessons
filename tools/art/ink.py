"""Ink wash (水墨): bare paper, black ink, one touch of vermilion per picture."""
from common import W, H
import numpy as np
from inkpaint import Painting, spline
from core import blob_pts

def new(seed):
    p = Painting(W, H, seed=seed)
    p.paper()
    return p

def mountain():
    p = new(11)
    p.sun(640, 250, 52)
    p.wash(p.ridge(640, peaks=[(150, 210, 150), (760, 250, 170)], rough=16, seed=1), dens=0.16, decay=150, tex=90, seed=2)
    p.mist(640, 80, 0.7)
    r = p.ridge(860, peaks=[(420, 520, 130), (300, 300, 110), (590, 260, 120)], rough=26, seed=3)
    p.wash(r, dens=0.42, decay=230, tex=110, edge=0.45, mist_y=840, mist_h=120, seed=4)
    p.cun(r, 220, 680, n=150, max_y=800)
    p.moss(r, 220, 680, n=60)
    p.mist(870, 90, 0.85)
    f = p.ridge(1120, peaks=[(60, 210, 190), (860, 170, 210)], rough=20, seed=5)
    p.wash(f, dens=0.6, decay=120, tex=90, edge=0.5, seed=6)
    p.moss(f, 0, 900, n=90)
    p.birds([(250, 330, 1.0), (300, 306, 0.8), (345, 338, 0.7)])
    return p

def _boat(p, x, y, s=1.0):
    q = lambda pts: spline([(x + a * s, y + b * s) for a, b in pts], 12)
    p.stroke(q([(-150, -12), (-70, 14), (50, 16), (150, -20)]), 10 * s, 0.88, dry=0.2, taper=(0.1, 0.2))
    p.stroke(q([(-130, -4), (0, 8), (130, -13)]), 3 * s, 0.5, dry=0.4)
    p.stroke(q([(6, -6), (40, -52), (92, -50), (116, -12)]), 6 * s, 0.75, dry=0.3)
    for k in range(6):
        p.stroke([(x + (22 + k * 15) * s, y - 46 * s), (x + (24 + k * 15) * s, y - 8 * s)], 1.5 * s, 0.5, dry=0.4)
    fx, fy = x - 70 * s, y - 14 * s
    p.stroke(spline([(fx - 10 * s, fy), (fx - 3 * s, fy - 28 * s), (fx + 5 * s, fy - 42 * s)], 8), 9 * s, 0.8, dry=0.2, taper=(0.1, 0.3))
    p.stroke(spline([(fx - 24 * s, fy - 44 * s), (fx + 4 * s, fy - 66 * s), (fx + 30 * s, fy - 43 * s)], 8), 4.4 * s, 0.9, dry=0.15, taper=(0.1, 0.1))
    p.stroke(spline([(fx + 4 * s, fy - 30 * s), (fx - 60 * s, fy - 130 * s), (fx - 170 * s, fy - 190 * s)], 14), 2 * s, 0.7, dry=0.2, taper=(0.05, 0.6))
    p.stroke(spline([(x - 170 * s, y + 30 * s), (x, y + 40 * s), (x + 170 * s, y + 27 * s)], 10), 1.8 * s, 0.2, dry=0.6)

def boat():
    p = new(2026)
    YY, XX, rng = p.YY, p.XX, p.rng
    MX, MY, MR, hz = 560, 300, 92, 690
    d = np.hypot(XX - MX, YY - MY)
    sky = 0.36 * np.clip(1 - YY / hz, 0, 1) ** 0.7 * (0.6 + 0.4 * p.noise2d(200, 4, 3)) * np.clip((hz - YY) / 140, 0, 1) ** 0.7
    sky *= (1 - np.clip((MR - d) / 3, 0, 1)) * (1 - 0.55 * np.exp(-np.clip(d - MR, 0, None) / 90))
    p.over(p.D, sky)
    p.wash(p.ridge(hz + 60, peaks=[(110, 190, 170), (330, 120, 130), (840, 150, 130)], rough=12, seed=21), dens=0.24, decay=50, tex=90, seed=22)
    np.multiply(p.D, 1 - np.clip((YY - hz) / 5, 0, 1), out=p.D)
    for i in range(12):
        y = hz + 26 + i * 20; h = 80 * (1 - i / 14)
        p.stroke(spline([(MX - h, y), (MX, y + 1), (MX + h, y)], 10), 2, 0.18, dry=0.55, taper=(0.3, 0.3))
    for _ in range(34):
        x = rng.uniform(20, 860); y = rng.uniform(hz + 40, 1150); ln = rng.uniform(40, 150)
        p.stroke(spline([(x, y), (x + ln / 2, y + 1), (x + ln, y)], 8), 1.6, 0.18, dry=0.6, taper=(0.3, 0.3))
    _boat(p, 440, 900, 1.35)
    p.dot(476, 846, 7, red=True)
    return p

def path():
    p = new(33)
    p.wash(p.ridge(520, peaks=[(220, 210, 170), (690, 260, 180)], rough=14, seed=1), dens=0.17, decay=160, tex=100, seed=2)
    p.mist(540, 80, 0.8)
    r = p.ridge(800, peaks=[(700, 170, 220), (120, 120, 160)], rough=20, seed=3)
    p.wash(r, dens=0.3, decay=140, tex=90, mist_y=800, mist_h=90, seed=4)
    p.pagoda(705, 612)
    # one winding road, wide near us and thin at the top
    c = [(300, 1200), (560, 1080), (300, 960), (560, 860), (470, 780), (640, 690), (700, 630)]
    road = spline(c, 26)
    for off, ink in ((-1, 0.45), (1, 0.5)):
        n = len(road)
        pts = [(x + off * 62 * (1 - i / n) ** 1.4, y) for i, (x, y) in enumerate(road)]
        p.stroke(pts, 4, ink, dry=0.45, taper=(0.05, 0.5))
    rng = p.rng
    for _ in range(80):
        i = int(rng.integers(0, len(road) - 10)); x, y = road[i]; k = 1 - i / len(road)
        side = rng.choice([-1, 1]); x += side * (80 * k + rng.uniform(10, 110))
        h = 34 * k + 6
        p.stroke([(x, y), (x + rng.normal(0, 7), y - h)], 2.4, 0.5, dry=0.4, taper=(0.05, 0.8))
    x, y = 470, 1010                      # the walker: straw hat, red scarf, staff
    p.stroke(spline([(x, y), (x - 6, y - 60), (x + 4, y - 108)], 10), 34, 0.82, dry=0.2, taper=(0.12, 0.25))
    p.stroke([(x - 8, y - 10), (x - 18, y + 34)], 8, 0.85, dry=0.2)
    p.stroke([(x + 6, y - 10), (x + 20, y + 30)], 8, 0.85, dry=0.2)
    p.stroke(spline([(x - 48, y - 92), (x + 4, y - 134), (x + 54, y - 90)], 12), 9, 0.92, dry=0.12, taper=(0.1, 0.1))
    p.stroke(spline([(x - 2, y - 96), (x - 34, y - 78), (x - 62, y - 88)], 8), 9, 0.9, dry=0.2, red=True)
    p.stroke([(x + 40, y - 92), (x + 52, y + 36)], 3, 0.75, dry=0.25)
    return p

def bamboo():
    p = new(8)
    rng = p.rng
    p.over(p.D, 0.07 * p.noise2d(260, 4, 5) * np.clip(1 - np.abs(p.XX - 480) / 460, 0, 1))
    def leaf(x, y, a, L, ink):
        dx, dy = np.cos(a), np.sin(a)
        p.stroke(spline([(x, y), (x + dx * L * 0.5 - dy * 6, y + dy * L * 0.5 + dx * 6), (x + dx * L, y + dy * L + 8)], 12), L * 0.17, ink, dry=0.16, taper=(0.16, 0.75))
    for x0, lean, w, ink in ((250, 40, 26, 0.2), (690, -50, 22, 0.17), (560, 60, 40, 0.62), (410, -14, 32, 0.5)):
        y = 1230.0
        while y > -40:
            h = 150 + rng.uniform(-14, 20); t = 1 - y / 1200
            x = x0 + lean * t; x2 = x0 + lean * (t + h / 1200)
            p.stroke([(x, y), ((x + x2) / 2, y - h / 2), (x2, y - h + 10)], w, ink, dry=0.32, taper=(0.02, 0.02))
            p.stroke(spline([(x2 - w * 0.6, y - h + 5), (x2, y - h - 1), (x2 + w * 0.6, y - h + 5)], 8), 4, min(1, ink + 0.3), dry=0.2)
            if ink > 0.4 and rng.random() < 0.75:
                s = rng.choice([-1, 1]); bx, by = x2 + s * rng.uniform(110, 170), y - h - rng.uniform(40, 100)
                p.stroke(spline([(x2, y - h), ((x2 + bx) / 2, y - h - 40), (bx, by)], 10), 3.5, 0.7, dry=0.3, taper=(0.05, 0.5))
                for k in range(6):
                    leaf(bx - s * k * 16, by + k * 9, (0.9 if s > 0 else np.pi - 0.9) + rng.normal(0, 0.42), rng.uniform(90, 150), rng.uniform(0.62, 0.95))
            y -= h
    p.sun(770, 330, 40)
    return p

def birds():
    p = new(19)
    rng = p.rng
    p.over(p.D, 0.08 * p.noise2d(240, 4, 2))
    br = spline([(-20, 860), (190, 800), (420, 760), (640, 690), (920, 640)], 24)
    p.stroke(br, 34, 0.7, dry=0.5, taper=(0.02, 0.5))
    for i, dx, dy in ((30, -60, -190), (52, 90, -170), (76, 60, -150), (64, 110, 100)):
        i = min(i, len(br) - 1); x, y = br[i]
        tw = spline([(x, y), (x + dx * 0.5, y + dy * 0.6), (x + dx, y + dy)], 12)
        p.stroke(tw, 9, 0.65, dry=0.45, taper=(0.03, 0.7))
        for k in range(4, len(tw), 4):
            a, b = tw[k]
            for _ in range(3):
                p.dot(a + rng.normal(0, 16), b + rng.normal(0, 14), rng.uniform(5, 11), red=True, ink=0.75)
    def bird(x, y, f, s):
        P = lambda pts: spline([(x + f * a * s, y + b * s) for a, b in pts], 14)
        p.stroke(P([(-64, 26), (-20, 6), (24, -22), (44, -46)]), 62 * s, 0.62, dry=0.18, taper=(0.35, 0.25))
        p.stroke(P([(-120, 78), (-70, 34), (-10, 0)]), 26 * s, 0.9, dry=0.3, taper=(0.3, 0.4))
        p.stroke(P([(30, -56), (52, -60), (64, -48)]), 40 * s, 0.85, dry=0.1, taper=(0.3, 0.3))
        p.stroke(P([(74, -56), (98, -50)]), 9 * s, 0.95, dry=0.05, taper=(0.05, 0.6))
        for a in (0, 16):
            p.stroke([(x + f * a * s, y + 30 * s), (x + f * (a + 4) * s, y + 60 * s)], 3.4 * s, 0.85, dry=0.2)
    bird(330, 706, 1, 1.25)
    bird(580, 636, -1, 1.1)
    return p

def rain():
    p = new(71)
    rng = p.rng
    p.over(p.D, 0.34 * np.clip(1 - p.YY / 620, 0, 1) ** 0.8 * (0.5 + 0.5 * p.noise2d(190, 4, 3)))
    p.wash(p.ridge(720, peaks=[(160, 160, 170), (720, 210, 200)], rough=14, seed=4), dens=0.2, decay=120, tex=90, seed=5)
    p.mist(720, 90, 0.8)
    for _ in range(230):
        x, y = rng.uniform(-60, 960), rng.uniform(0, 1100); L = rng.uniform(50, 150)
        p.stroke([(x, y), (x - L * 0.24, y + L)], rng.uniform(0.9, 1.8), rng.uniform(0.14, 0.34), dry=0.5, taper=(0.3, 0.4))
    x, y = 450, 990                       # figure under a red umbrella
    p.stroke(spline([(x, y), (x - 8, y - 110), (x + 6, y - 236)], 12), 74, 0.84, dry=0.18, taper=(0.1, 0.35))
    for a in (-16, 16):
        p.stroke([(x + a, y - 10), (x + a * 1.3, y + 56)], 12, 0.88, dry=0.2, taper=(0.02, 0.2))
    p.stroke([(x + 32, y - 126), (x + 26, y - 330)], 5, 0.85, dry=0.15, taper=(0.02, 0.02))
    dome = lambda k: spline([(x + 26 - 190 * k, y - 236 + 10 * (1 - k)), (x + 26 - 120 * k, y - 318), (x + 26, y - 350), (x + 26 + 120 * k, y - 318), (x + 26 + 190 * k, y - 236 + 10 * (1 - k))], 16)
    for w in np.linspace(0.06, 1, 13):
        p.stroke(dome(w), 24, 0.75, dry=0.12, red=True, taper=(0.04, 0.04))
    for k in (0.35, 0.7, 1.0):
        p.stroke(dome(k), 2.6, 0.75, dry=0.2, taper=(0.05, 0.05))
    for _ in range(26):
        a, b = rng.uniform(40, 860), rng.uniform(1040, 1170); r = rng.uniform(16, 44)
        p.stroke(spline([(a - r, b), (a, b + r * 0.22), (a + r, b)], 8), 1.8, 0.35, dry=0.4)
    return p

def pine():
    p = new(52)
    p.sun(230, 260, 44)
    p.wash(p.ridge(700, peaks=[(200, 150, 160), (700, 120, 200)], rough=12, seed=2), dens=0.14, decay=120, tex=80, seed=3)
    p.mist(720, 90, 0.8)
    r = p.ridge(1080, peaks=[(620, 190, 210)], rough=22, seed=6)
    p.wash(r, dens=0.62, decay=150, tex=60, edge=0.55, seed=7)
    p.cun(r, 330, 900, n=80)
    p.pine((620, 920), (430, 330), bend=95, trunk_w=34,
           branches=[((560, 640), (300, 590), 26), ((545, 560), (760, 500), -24), ((505, 470), (250, 430), 20),
                     ((480, 420), (650, 350), -18), ((440, 350), (320, 270), 12)],
           extra_tufts=[(430, 320), (480, 300), (380, 570), (690, 520), (330, 420), (590, 360), (270, 600), (800, 490), (370, 280)])
    p.birds([(690, 330, 0.9), (740, 352, 0.7)])
    return p

def circle():
    p = new(5)
    a = np.linspace(-1.9, 4.0, 90)
    r = 270 + 10 * np.sin(a * 2.2)
    pts = np.stack([450 + r * np.cos(a), 580 + r * 1.02 * np.sin(a)], 1)
    p.stroke(pts, 74, 0.93, dry=0.62, taper=(0.03, 0.55))
    p.stroke(pts[4:60], 40, 0.55, dry=0.5, taper=(0.05, 0.6))
    for _ in range(16):
        t = p.rng.uniform(2.6, 4.2); d = p.rng.uniform(300, 380)
        p.dot(450 + d * np.cos(t), 580 + d * np.sin(t), p.rng.uniform(1.5, 5), 0.7)
    p.dot(640, 930, 15, red=True)
    return p

SCENES = dict(mountain=mountain, boat=boat, path=path, bamboo=bamboo, birds=birds, rain=rain, pine=pine, circle=circle)
