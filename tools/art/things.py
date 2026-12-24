"""Everything people sit on, eat, ride and carry. x is the middle, y the bottom (or the middle for flat things), s the size in pixels."""
import numpy as np
from brush import ell, rr, sm, tube, turn, mix, rgb, W, H
from people import People

A = np.array


class Painter(People):
    def q(self, x, y, s, rot=0, fx=1): return lambda *P: turn(A([(x + a * s * fx, y + b * s) for a, b in P], float), x, y, rot)

    # ---------- marks ----------
    def steam(self, x, y, s=120, n=3, c='#cfd6d4', a=.8):
        for i in range(n):
            t = np.linspace(0, 1, 14); X = x + (i - (n - 1) / 2) * s * .32 + np.sin(t * 6 + i) * s * .09; self.pen(np.stack([X, y - t * s * (.8 + .25 * (i % 2))], 1), s * .06, c, a)
    def arrow(self, P, w=26, c='red', head=2.2, **k):
        P = np.asarray(P, float); e = P[-1]; d = e - P[-2]; d = d / np.hypot(*d); n = A([-d[1], d[0]]); L = w * head
        body = tube(np.vstack([P[:-1], [e - d * L * .8]]), w * .75, w); tip = A([e - d * L + n * L * .72, e, e - d * L - n * L * .72]); self.union([body, tip], c, lw=1.8)
    def heart(self, x, y, s, c='red', rot=0, **k):
        t = np.linspace(0, 2 * np.pi, 50)[:-1]; self.P(turn(np.stack([x + s * .031 * 16 * np.sin(t) ** 3, y - s * .031 * (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t))], 1), x, y, rot), c, **k)
        self.pen(turn([(x - s * .33, y - s * .12), (x - s * .27, y - s * .27), (x - s * .14, y - s * .3)], x, y, rot), s * .03, 'white', .7)
    def star(self, x, y, r, c='gold', rot=0, n=5, k=.45, **kw):
        t = np.arange(n * 2) * np.pi / n - np.pi / 2; R = np.where(np.arange(n * 2) % 2, r * k, r); self.P(turn(np.stack([x + R * np.cos(t), y + R * np.sin(t)], 1), x, y, rot), c, **{'wob': 0, **kw})
    def spark(self, x, y, r, n=8, w=5, c='gold', r0=.55, a0=0):
        for t in np.linspace(0, 2 * np.pi, n, endpoint=False) + a0: self.pen([(x + np.cos(t) * r * r0, y + np.sin(t) * r * r0), (x + np.cos(t) * r, y + np.sin(t) * r)], w, c, .9)
    def tick(self, x, y, s, c='green'): self.union([tube([(x - s * .42, y), (x - s * .12, y + s * .34), (x + s * .5, y - s * .42)], s * .17, s * .15, smooth=False)], c)
    def cross(self, x, y, s, c='red'): self.union([tube([(x - s * .36, y - s * .36), (x + s * .36, y + s * .36)], s * .17, smooth=False), tube([(x + s * .36, y - s * .36), (x - s * .36, y + s * .36)], s * .17, smooth=False)], c)
    def ask(self, x, y, s, c='red', rot=0): self.text('?', x, y, s, c, rot, 'serif')
    def bubble(self, x, y, w, h, tail=(0, 1), c='white', think=False):
        """speech bubble; tail points towards (dx, dy) in half-sizes"""
        if think:
            for t in np.linspace(0, 2 * np.pi, 9, endpoint=False): self.outline(ell(x + np.cos(t) * w * .36, y + np.sin(t) * h * .32, w * .2, h * .24), 5, 'grey', .9)
            for t in np.linspace(0, 2 * np.pi, 9, endpoint=False): self.E(x + np.cos(t) * w * .36, y + np.sin(t) * h * .32, w * .2, h * .24, c, '#e6e6de', line=0, edge=0, wob=0)
            self.E(x, y, w * .42, h * .4, c, line=0, edge=0, tone=.2)
            for k, r in ((1.12, .06), (1.36, .035)): self.E(x + tail[0] * w * .5 * k, y + tail[1] * h * .5 * k, w * r * 1.4, w * r * 1.2, c)
            return
        b = A([x + tail[0] * w * .8, y + tail[1] * h * .85]); m = A([x + tail[0] * w * .2, y + tail[1] * h * .2]); d = b - m; n = A([-d[1], d[0]]) / np.hypot(*d) * min(w, h) * .13
        self.union([sm(rr(x - w / 2, y - h / 2, x + w / 2, y + h / 2, h * .42), 2), A([m + n, b, m - n])], c, '#e8e6db', lw=1.8)
    def lines(self, x, y, w, n=3, gap=30, c='grey', lw=5, a=.7):
        r = np.random.default_rng(int(x + y))
        for i in range(n): self.pen([(x, y + i * gap), (x + w * (r.uniform(.8, 1) if i < n - 1 else .55), y + i * gap)], lw, c, a)
    def wind(self, x, y, s, c='#8fa9b3', n=3, a=.8):
        for i in range(n):
            L = s * (1 - .2 * i); Y = y + i * s * .17; self.pen([(x, Y), (x + L * .35, Y - s * .04), (x + L * .7, Y + s * .02), (x + L * .92, Y - s * .02), (x + L, Y - s * .12), (x + L * .9, Y - s * .18), (x + L * .83, Y - s * .1)], s * .024 + 2, c, a)
    def rain(self, n=90, x0=0, x1=W, y0=0, y1=H, c='#7f9fb3', L=46, a=.55, seed=0):
        g = np.random.default_rng(self.seed + seed)
        for x, y, k in zip(g.uniform(x0, x1, n), g.uniform(y0, y1, n), g.uniform(.6, 1.2, n)): self.pen([(x, y), (x - L * k * .25, y + L * k)], 3.2, c, a)
    def zzz(self, x, y, s, c='navy'):
        for i in range(3): self.text('z', x + i * s * .7, y - i * s * .75, s * (1 + i * .35), c, -8, 'serif', .8)
    def motion(self, x, y, s, d=-1, n=3, c='grey'):
        for i in range(n): self.pen([(x, y + i * s * .3), (x + d * s * (1 - .25 * abs(i - 1)), y + i * s * .3)], 5, c, .6)
    def notes(self, x, y, s, n=3, c='ink'):
        for i in range(n):
            X, Y = x + i * s * 1.1, y - (i % 2) * s * .6 - i * s * .15; self.E(X, Y, s * .2, s * .15, c, rot=-20, line=0); self.pen([(X + s * .17, Y), (X + s * .17, Y - s * .75)], s * .07, c, .95); self.pen([(X + s * .17, Y - s * .75), (X + s * .42, Y - s * .55), (X + s * .4, Y - s * .3)], s * .09, c, .95)

    # ---------- sky and land ----------
    def sun(self, x, y, r, rays=True, c='#f2b13f', c2='#e07a3a'):
        self.light(x, y, r * 4, '#ffdf9a', .55)
        if rays:
            for i, t in enumerate(np.linspace(0, 2 * np.pi, 14, endpoint=False)): k = 1.75 if i % 2 else 1.5; self.T([(x + np.cos(t) * r * 1.22, y + np.sin(t) * r * 1.22), (x + np.cos(t) * r * k, y + np.sin(t) * r * k)], r * .13, r * .05, c, line=0, smooth=False)
        self.E(x, y, r, r, c, c2)
    def moon(self, x, y, r, full=False, c='#f6e3a5'):
        self.light(x, y, r * 4.4, '#fdeebb', .4)
        if full:
            self.E(x, y, r, r, c, '#dcc17c'); [self.E(x + a * r, y + b * r, k * r, k * r * .85, '#dcc383', line=0, s=.6, edge=0) for a, b, k in ((-.35, -.2, .2), (.3, .25, .26), (.1, -.5, .12), (-.25, .45, .13))]
        else: self.P(np.vstack([ell(x, y, r, r, 0, 40, 320), ell(x + r * .42, y, r * .78, r * .78, 0, 305, 55)[::1]]), c, '#dcc17c')
    def cloud(self, x, y, s, c='#fbfaf5', c2='#b4c3ca', line=1.6):
        self.union([ell(x - s * .3, y - s * .08, s * .22, s * .15), ell(x - s * .06, y - s * .2, s * .26, s * .22), ell(x + s * .23, y - s * .12, s * .24, s * .17), rr(x - s * .5, y - s * .14, x + s * .48, y + s * .06, s * .1)], c, c2, lw=line)
    def drops(self, x, y, s, n=5, c='#8fc0d8'):
        g = np.random.default_rng(int(x + y))
        for i in range(n): self.drop(x + (i - (n - 1) / 2) * s * .5 + g.uniform(-.1, .1) * s, y + g.uniform(0, .5) * s, s * .2, c)
    def drop(self, x, y, r, c='#8fc0d8', c2='#4d8fb5', **k): self.S([(x, y - r * 1.9), (x + r * .75, y - r * .3), (x + r * .8, y + r * .5), (x, y + r), (x - r * .8, y + r * .5), (x - r * .75, y - r * .3)], c, c2, **k)
    def sea(self, y, c='#8ec3cc', c2='#3f7f95', y1=H + 60, waves=26):
        self.wash(y, y1 + 200, c, c2, .92, 7); g = np.random.default_rng(self.seed + 6)
        for k in g.uniform(0, 1, waves):
            Y = y + 14 + (y1 - y) * k ** 1.4; X = g.uniform(-40, W); L = 40 + 130 * k
            if Y < H: self.pen([(X, Y), (X + L * .25, Y - 6 - 5 * k), (X + L * .5, Y), (X + L * .75, Y - 6 - 5 * k), (X + L, Y)], 2.5 + 3 * k, 'white', .6)
    def road(self, pts, w0, w1, c='#cfc7b6', c2='#a9a193', dash=True):
        """winding road, far end first"""
        Q = np.asarray(pts, float)
        if abs(Q[-1, 1] - Q[0, 1]) > abs(Q[-1, 0] - Q[0, 0]):       # running away from us: measure the width straight across
            from brush import spline; R = spline(Q, 14); k = np.linspace(0, 1, len(R))[:, None]; h = np.hstack([(w0 + (w1 - w0) * k) / 2, 0 * k]); self.P(np.vstack([R - h, (R + h)[::-1]]), c, c2, line=2, lc='bark')
        else: self.P(tube(pts, w0, w1, cap=False), c, c2, line=2, lc='bark')
        if dash:
            from brush import spline; P = spline(np.asarray(pts, float), 14); k = np.linspace(0, 1, len(P))
            for i in range(2, len(P) - 4, 6): self.P(tube(P[i:i + 4], (w0 + (w1 - w0) * k[i]) * .05 + 1, (w0 + (w1 - w0) * k[i + 3]) * .05 + 1, smooth=False, cap=False), 'white', line=0)
    def palm(self, x, y, h, lean=60, nuts=True):
        t = (x + lean, y - h); self.T([(x, y), (x + lean * .25, y - h * .5), t], h * .07, h * .04, '#a5835e')
        for k in np.linspace(.1, .92, 11): self.pen([(x + lean * k ** 1.7 - h * .025, y - h * k), (x + lean * k ** 1.7 + h * .025, y - h * k - 3)], 2.5, 'bark', .5)
        for an in (200, 235, 160, 128, -20, -52, 20, 52, 90):
            a = np.radians(an); L = h * .46; e = (t[0] + np.cos(a) * L, t[1] - np.sin(a) * L * .75 + L * .25); m = (t[0] + np.cos(a) * L * .55, t[1] - np.sin(a) * L * .6 - L * .12); P = np.asarray(tube([t, m, e], 6, 3)); self.P(sm([t, (m[0], m[1] - h * .035), e, (m[0], m[1] + h * .05)], 6), '#7fa854', '#3e7349')
            for j in (.3, .5, .7, .85):
                p = A(t) * (1 - j) ** 2 + 2 * j * (1 - j) * A(m) + j * j * A(e); self.pen([p, p + (np.cos(a) * 8 - 6, h * .055)], 2, 'dark', .6)
        if nuts: [self.E(t[0] + o, t[1] + h * .035, h * .035, h * .04, 'green', 'dark') for o in (-h * .04, h * .035, 0)]
    def cone(self, x, y, h, c='#4f8a63'):
        """a simple fir"""
        self.R(x - h * .035, y - h * .15, x + h * .035, y, 'bark'); [self.P([(x, y - h * (b + .36)), (x + h * w, y - h * b), (x + h * w * .3, y - h * (b - .02)), (x - h * w * .4, y - h * (b - .02)), (x - h * w, y - h * b)], c, 'dark') for b, w in ((.14, .24), (.36, .19), (.58, .13))]
    def flower(self, x, y, r, c='red', core='gold', n=5, stem=None, c2=None):
        if stem: self.pen([(x, y), (x + stem * .06, y + stem * .5), (x, y + stem)], max(4, r * .14), 'green', .95); self.leaf_(x + stem * .03, y + stem * .55, r * 1.1, 25); self.leaf_(x + stem * .02, y + stem * .7, r * 1.0, 155)
        for i in range(n): t = i * 2 * np.pi / n - np.pi / 2; self.E(x + np.cos(t) * r * .58, y + np.sin(t) * r * .58, r * .5, r * .36, c, c2, rot=np.degrees(t))
        self.E(x, y, r * .27, r * .27, core)
    def leaf_(self, x, y, L, rot=0, c='leaf', c2='dark', w=.42, vein=True):
        f = self.q(x, y, L, rot); self.S(f((0, 0), (.3, -w * .5), (.65, -w * .46), (1, 0), (.65, w * .42), (.3, w * .5)), c, c2)
        if vein: self.pen(f((0, 0), (.5, -.02), (.95, 0)), 2.6, 'dark', .6); [self.pen(f((k, 0), (k + .15, e * w * .32)), 1.8, 'dark', .45) for k in (.2, .4, .6) for e in (-1, 1)]
    def flowerpot(self, x, y, s, plant='green', c='#c67a4f'):
        """a pot with something growing; y is the ground"""
        if plant == 'green': [self.leaf_(x, y - s * .75, s * (.75 + .15 * (i % 2)), a) for i, a in enumerate((-90, -60, -120, -35, -145))]
        elif plant == 'sprout': self.pen([(x, y - s * .7), (x + 3, y - s * .95), (x, y - s * 1.12)], s * .05, 'green'); self.leaf_(x, y - s * 1.1, s * .35, -35); self.leaf_(x, y - s * 1.1, s * .35, -145)
        elif plant == 'wilt': self.pen([(x, y - s * .7), (x + s * .05, y - s * 1.2), (x + s * .3, y - s * 1.3), (x + s * .42, y - s * .95)], s * .045, '#8a7a4c'); self.flower(x + s * .43, y - s * .85, s * .16, '#a8886a', '#7a6547'); self.leaf_(x + s * .02, y - s * .95, s * .3, 60, '#b39a5c', '#80693c')
        elif plant: self.flower(x, y - s * 1.45, s * .3, plant, stem=s * .75)
        self.P([(x - s * .4, y - s * .62), (x + s * .4, y - s * .62), (x + s * .3, y), (x - s * .3, y)], c); self.R(x - s * .46, y - s * .74, x + s * .46, y - s * .58, c, r=5)

    # ---------- rooms ----------
    def table(self, x, y, w, h=260, c='wood', cloth=None):
        for e in (-1, 1): self.R(x + e * w * .43 - w * .025, y - h + 10, x + e * w * .43 + w * .025, y, c)
        self.R(x - w * .42, y - h + 24, x + w * .42, y - h + 56, mix(c, 'bark', .25)); self.R(x - w / 2, y - h, x + w / 2, y - h + 28, c)
        if cloth: self.P([(x - w * .5, y - h - 2), (x + w * .5, y - h - 2), (x + w * .52, y - h + 80), (x + w * .3, y - h + 70), (x, y - h + 84), (x - w * .3, y - h + 70), (x - w * .52, y - h + 80)], cloth)
    def top(self, y, c='#b98a5c'):
        """a table top filling the bottom of the picture"""
        self.wash(y, H + 200, c, mix(c, 'bark', .35), .9, 5); self.pen([(-10, y), (W + 10, y)], 4, 'bark', .6); g = np.random.default_rng(self.seed)
        for v in g.uniform(y + 20, H, 9): X = g.uniform(-100, 600); self.pen([(X, v), (X + 200, v + 5), (X + 420, v - 2)], 2.5, 'bark', .25)
    def chair(self, x, y, s, d=1, c='wood', back=True):
        """side view, seat at half height; d = way it faces"""
        X = lambda v: x + v * d * s
        self.T([(X(.24), y - s * .48), (X(.27), y)], s * .055, None, c, smooth=False); self.T([(X(-.24), y - s * .48), (X(-.29), y)], s * .055, None, c, smooth=False)
        if back: self.T([(X(-.24), y - s * .48), (X(-.27), y - s * .8), (X(-.33), y - s * 1.08)], s * .06, None, c)
        self.R(min(X(-.29), X(.3)), y - s * .53, max(X(-.29), X(.3)), y - s * .46, c, r=8)
    def chair2(self, x, y, s, c='wood'):
        """a chair seen from a little to the side"""
        f = self.q(x, y, s)
        for P in ([(-.3, -.5), (-.32, -1.12)], [(.2, -.55), (.2, -1.14)], [(-.3, -.5), (-.31, -.06)], [(.2, -.5), (.2, -.09)]): self.T(f(*P), s * .055, None, c, smooth=False)
        for k in (-1.08, -.92, -.76): self.T(f((-.3, k + .02), (.2, k)), s * .06, None, c, smooth=False)
        self.P(f((-.33, -.52), (.22, -.55), (.36, -.44), (-.24, -.4)), c, 'brown'); self.P(f((-.24, -.4), (.36, -.44), (.36, -.38), (-.24, -.34)), 'brown'); [self.T(f((a, -.38), (a, 0)), s * .055, None, c, smooth=False) for a in (-.2, .32)]
    def stool(self, x, y, w, h, c='red'):
        for e in (-1, 1): self.T([(x + e * w * .34, y - h + 8), (x + e * w * .44, y)], w * .11, None, c, smooth=False)
        self.R(x - w * .36, y - h * .5, x + w * .36, y - h * .4, c); self.R(x - w / 2, y - h, x + w / 2, y - h + w * .14, c, r=9)
    def bed(self, x, y, w, quilt='jade', c='wood', h=None):
        h = h or w * .3; self.R(x - w / 2 - 14, y - h * 1.75, x - w / 2 + 16, y, c, r=12); self.R(x + w / 2 - 16, y - h * 1.1, x + w / 2 + 14, y, c, r=12); self.R(x - w / 2, y - h * .5, x + w / 2, y - h * .2, c)
        self.R(x - w / 2 + 14, y - h * .86, x + w / 2 - 14, y - h * .42, 'white', '#cdd6d6', r=16); self.pillow(x - w * .36, y - h * 1.0, w * .24)
        if quilt: self.S([(x - w * .16, y - h * .92), (x + w * .2, y - h * 1.02), (x + w * .45, y - h * .9), (x + w * .47, y - h * .4), (x + w * .1, y - h * .32), (x - w * .17, y - h * .4)], quilt)
    def pillow(self, x, y, w, c='white', rot=0): self.S(turn([(x - w * .5, y - w * .2), (x, y - w * .24), (x + w * .5, y - w * .2), (x + w * .46, y), (x + w * .5, y + w * .2), (x, y + w * .22), (x - w * .5, y + w * .2), (x - w * .46, y)], x, y, rot), c, '#c5ced2')
    def shelf(self, x, y, w, c='wood'): self.R(x - w / 2, y, x + w / 2, y + 16, c)
    def window(self, x, y, w, h, view='day', open_=False, c='wood'):
        """x, y = middle"""
        x0, y0, x1, y1 = x - w / 2, y - h / 2, x + w / 2, y + h / 2; self.R(x0 - 18, y0 - 18, x1 + 18, y1 + 18, c, r=5)
        top, low = dict(day=('#9cc5dc', '#e4eee6'), night=('#2f4562', '#5a7592'), dusk=('#8f86ab', '#f2b88a'), dawn=('#f3c79a', '#f9e6bd'), rain=('#8a9aa6', '#b9c4c8')).get(view, ('#9cc5dc', '#e4eee6'))
        with self.clipped(self._full([rr(x0, y0, x1, y1, 2)])):
            self.P(rr(x0 - 5, y0 - 5, x1 + 5, y1 + 5, 2), top, low, line=0, d=(0, 1), edge=0)
            if view == 'day': self.cloud(x - w * .15, y - h * .18, w * .4, line=0); self.S([(x0 - 40, y1), (x - w * .2, y + h * .22), (x + w * .15, y + h * .32), (x1 + 40, y + h * .15), (x1 + 40, y1 + 40), (x0 - 40, y1 + 40)], 'leaf', 'green', line=0)
            if view == 'night': self.moon(x + w * .15, y - h * .18, w * .12); [self.E(x + a * w, y + b * h, 3, 3, '#fbeec2', line=0) for a, b in ((-.3, -.3), (-.1, -.05), (.33, .1), (-.35, .15), (.05, .25))]
            if view == 'dawn': self.sun(x, y + h * .2, w * .16); self.S([(x0 - 40, y1), (x - w * .2, y + h * .27), (x1 + 40, y + h * .3), (x1 + 40, y1 + 40), (x0 - 40, y1 + 40)], 'leaf', 'green', line=0)
            if view == 'dusk': self.sun(x, y + h * .12, w * .14, rays=False); self.S([(x0 - 40, y1), (x, y + h * .2), (x1 + 40, y + h * .3), (x1 + 40, y1 + 40), (x0 - 40, y1 + 40)], '#7b7590', line=0)
            if view == 'rain': self.rain(26, x0, x1, y0, y1, 'white', 40, .6)
        self.outline(rr(x0, y0, x1, y1, 2), 2.4, 'bark')
        if open_:
            for e in (-1, 1): self.P([(x + e * w / 2, y0), (x + e * w * .82, y0 - h * .06), (x + e * w * .82, y1 + h * .06), (x + e * w / 2, y1)], '#cfe2e4', '#a4c3c9'); self.pen([(x + e * w / 2, y0), (x + e * w * .82, y0 - h * .06), (x + e * w * .82, y1 + h * .06), (x + e * w / 2, y1)], 12, c, .95, smooth=False)
        else: self.R(x - 6, y0, x + 6, y1, c, r=1); self.R(x0, y - 6, x1, y + 6, c, r=1)
        self.R(x0 - 34, y1 + 14, x1 + 34, y1 + 36, c, r=4)
    def _full(self, polys):
        m, sl = self._mask(polys, .5); f = np.zeros((H, W), np.float32); f[sl] = m; return f
    def door(self, x, y, w, h, c='red', open_=0, inside='#f3d79a', frame='wood'):
        """x middle, y ground; open_ 0…1"""
        x0, x1, y0 = x - w / 2, x + w / 2, y - h; self.R(x0 - 22, y0 - 24, x1 + 22, y, frame, r=4)
        if open_:
            self.R(x0, y0, x1, y, inside, mix(inside, 'brown', .35), r=2); v = w * (1 - open_ * .55); k = h * .06 * open_
            P = [(x0, y0), (x0 + v * .55, y0 + k), (x0 + v * .55, y + k * .6), (x0, y)] if open_ > .4 else [(x0, y0), (x0 + v, y0 + k), (x0 + v, y + k * .6), (x0, y)]; self.P(P, c); ww = P[1][0] - x0
            for a, b in ((.1, .42), (.5, .9)): self.P([(x0 + ww * .2, y0 + h * a), (x0 + ww * .8, y0 + h * a + k * .7), (x0 + ww * .8, y0 + h * b), (x0 + ww * .2, y0 + h * b)], mix(c, 'ink', .15), line=1.6)
            self.E(x0 + ww * .9, y0 + h * .52, 9, 10, 'gold')
        else:
            self.R(x0, y0, x1, y, c, r=2); [self.R(x0 + w * a, y0 + h * b, x0 + w * (a + .33), y0 + h * d, mix(c, 'ink', .13), r=4, line=1.6) for a in (.12, .55) for b, d in ((.08, .42), (.5, .9))]; self.E(x1 - w * .06, y0 + h * .47, w * .035 + 3, w * .035 + 3, 'gold')
    def lamp(self, x, y, s, on=True, c='red'):
        """table lamp"""
        if on: self.light(x, y - s * .6, s * 1.7, '#ffe08f', .75)
        self.E(x, y - s * .03, s * .22, s * .05, 'wood'); self.R(x - s * .025, y - s * .6, x + s * .025, y - s * .03, 'wood'); self.P([(x - s * .17, y - s), (x + s * .17, y - s), (x + s * .33, y - s * .55), (x - s * .33, y - s * .55)], '#ffe19a' if on else c, '#f0b04e' if on else None)
    def bulb(self, x, y, r, on=True):
        if on: self.light(x, y, r * 4, '#ffe08f', .8); self.spark(x, y, r * 1.9, 10, 7, r0=.72)
        self.S([(x - r * .42, y + r * 1.15), (x - r * .55, y + r * .75), (x - r * .98, y + r * .1), (x - r * .7, y - r * .75), (x, y - r * 1.02), (x + r * .7, y - r * .75), (x + r * .98, y + r * .1), (x + r * .55, y + r * .75), (x + r * .42, y + r * 1.15)], '#fde9a6' if on else '#d9dedd', '#f3bd4e' if on else '#a9b3b6')
        self.pen([(x - r * .2, y + r * 1.0), (x - r * .32, y + r * .2), (x, y + r * .4), (x + r * .32, y + r * .2), (x + r * .2, y + r * 1.0)], 4, 'orange' if on else 'grey', .9); [self.R(x - r * .42, y + r * (1.12 + .17 * i), x + r * .42, y + r * (1.27 + .17 * i), 'steel', r=6) for i in range(3)]
    def switch(self, x, y, s, on=True):
        self.R(x - s * .35, y - s * .5, x + s * .35, y + s * .5, 'white', '#cfd3d0', r=16); self.R(x - s * .15, y - s * .26, x + s * .15, y + s * .26, '#e9e7dd', r=8); self.R(x - s * .13, y - s * .24 if on else y, x + s * .13, y if on else y + s * .24, 'jade' if on else 'red', r=7)

    # ---------- eating ----------
    def bowl(self, x, y, w, food=None, c='white', band='blue', ch=False):
        """y = foot of the bowl, w = width of the rim"""
        r = w / 2; ry = w * .13; ty = y - w * .46
        self.R(x - r * .42, y - w * .06, x + r * .42, y, c, '#b9c3c8')
        self.P(np.vstack([ell(x, ty, r, ry, 0, 180, 360), sm([(x + r, ty), (x + r * .86, ty + w * .24), (x + r * .42, y - w * .04), (x - r * .42, y - w * .04), (x - r * .86, ty + w * .24), (x - r, ty)])[8 * 0:8 * 5 + 1]]), c, '#c3ccd0')
        if band: self.pen([(x + r * np.cos(t) * .955, ty + w * .115 + np.sin(t) * ry * .95) for t in np.linspace(0, np.pi, 14)], w * .022, band, .75); [self.E(x + np.cos(t) * r * .8, ty + w * .2 + np.sin(t) * ry * .9, w * .025, w * .025, band, line=0, s=.8) for t in np.linspace(.35, np.pi - .35, 6)]
        self.E(x, ty, r, ry, c, '#d3dadc'); I = (x, ty + w * .01, r * .9, ry * .84)
        if food: getattr(self, 'in_' + food)(*I)
        if ch: self.sticks(x + r * .2, ty - w * .2, w * 1.0, -58)
    def in_rice(self, x, y, rx, ry):
        self.S([(x - rx, y + ry * .1), (x - rx * .75, y - ry * 1.5), (x - rx * .2, y - ry * 2.7), (x + rx * .35, y - ry * 2.5), (x + rx * .8, y - ry * 1.3), (x + rx, y + ry * .1), (x + rx * .5, y + ry * .85), (x - rx * .5, y + ry * .85)], 'white', '#d9dcd6'); g = np.random.default_rng(4)
        for a, b in zip(g.uniform(-.75, .75, 46), g.uniform(0, 1, 46)): self.E(x + a * rx, y + ry * .6 - b * (1 - a * a) * ry * 3.0, rx * .035, rx * .018, '#fffdf6', rot=g.uniform(0, 180), line=1, lc='#b5b3a4')
    def in_soup(self, x, y, rx, ry, c='#d9a45c'): self.E(x, y, rx, ry, c, mix(c, 'brown', .3), line=1.5)
    def in_broth(self, x, y, rx, ry): self.in_soup(x, y, rx, ry, '#dfbf7c'); [self.E(x + a * rx, y + b * ry, rx * .05, ry * .2, '#efd592', line=1) for a, b in ((-.6, .2), (.55, -.2), (.2, .6), (-.2, -.5))]
    def in_noodles(self, x, y, rx, ry, meat=True):
        self.in_soup(x, y, rx, ry, '#dcae66')
        for i in range(9): self.pen([(x - rx * .8 + i * rx * .1, y + ry * .3), (x - rx * .4 + i * rx * .12, y - ry * (.5 - .1 * (i % 3))), (x + rx * .1 + i * rx * .08, y + ry * (.45 - .1 * (i % 4))), (x + rx * .5 + i * rx * .04, y - ry * .2)], rx * .05, '#fbf5e2', .95)
        if meat: [self.S([(x + a * rx - rx * .2, y + b * ry), (x + a * rx, y + b * ry - ry * .5), (x + a * rx + rx * .22, y + b * ry - ry * .1), (x + a * rx, y + b * ry + ry * .4)], '#b9705a', '#8a4a3f') for a, b in ((-.42, -.1), (-.1, .15), (.18, -.25))]
        self.greens(x + rx * .42, y - ry * .1, rx * .35)
    def in_bun(self, x, y, rx, ry): self.in_noodles(x, y, rx, ry, False)
    def in_greens(self, x, y, rx, ry): [self.leaf_(x + a * rx, y + ry * .3, rx * .62, r) for a, r in ((-.5, -120), (-.25, -80), (.1, -100), (.35, -55), (-.1, -40), (.5, -75))]
    def in_salt(self, x, y, rx, ry): self.S([(x - rx * .85, y + ry * .2), (x - rx * .3, y - ry * 1.9), (x + rx * .1, y - ry * 2.3), (x + rx * .5, y - ry * 1.1), (x + rx * .85, y + ry * .2), (x, y + ry * .8)], '#fffefa', '#cfd6da')
    def in_sauce(self, x, y, rx, ry): self.in_soup(x, y, rx, ry, '#b5672e'); [self.E(x + a * rx, y + b * ry, rx * .09, ry * .2, 'red', line=1) for a, b in ((-.4, 0), (.1, .4), (.4, -.2), (-.05, -.4))]
    def in_scraps(self, x, y, rx, ry): [self.E(x + a * rx, y + b * ry, rx * .04, rx * .02, '#fffdf6', line=1.2) for a, b in ((-.3, .2), (.1, .4), (.35, -.1))]
    def greens(self, x, y, s): [self.leaf_(x, y, s * .8, r, w=.5) for r in (-150, -95, -40)]
    def sticks(self, x, y, L, rot=-50, c='#9c6238', gap=.05):
        for e in (-1, 1): self.P(turn(tube([(x - L / 2, y + e * L * gap), (x + L / 2, y + e * L * gap * .35)], L * .038, L * .022, smooth=False), x, y, rot), c)
    def plate(self, x, y, w, c='white', rim='blue'): self.E(x, y, w / 2, w * .17, c, '#c6cfd2'); self.pen(ell(x, y, w * .455, w * .147, 0, 0, 370), 3, rim, .6); self.E(x, y + w * .005, w * .33, w * .1, c, '#dbe0e0', line=1.2)
    def glass(self, x, y, h, c=None, level=.8, w=None, ice=False, foam=False, straw=False):
        w = w or h * .6; t = .5; P = lambda k: (x - w * (.38 + .12 * k), x + w * (.38 + .12 * k)); a, b = P(1); self.P([(a, y - h), (b, y - h), (x + w * .38, y), (x - w * .38, y)], '#e3edec', '#b9d0d3', s=.8)
        if straw: self.T([(x + w * .05, y - h * .1), (x + w * .4, y - h * 1.35)], w * .08, None, 'red', smooth=False)
        if c: l, r_ = P(level); self.P([(l + 5, y - h * level), (r_ - 5, y - h * level), (x + w * .38 - 6, y - 8), (x - w * .38 + 6, y - 8)], c, line=1.5); self.E(x, y - h * level, (r_ - l) / 2 - 5, w * .07, mix(c, 'white', .3), line=1.2)
        if ice: [self.R(x + i * w - w * .13, y - h * j - w * .13, x + i * w + w * .13, y - h * j + w * .13, '#eef5f5', '#c5dbe2', r=6, rot=k, s=.8) for i, j, k in ((-.18, level - .06, 15), (.17, level - .1, -20), (0, level - .28, 40))]
        if foam: self.union([ell(x + i * w * .22, y - h * level - w * .02, w * .17, w * .14) for i in (-1.6, -.7, .2, 1.1, 1.7)], 'white', '#e8dfc8')
        self.pen(ell(x, y - h, w / 2, w * .07, 0, 0, 370), 2.6, '#6c8288', .8); self.pen([(x - w * .36, y - h * .9), (x - w * .3, y - h * .15)], w * .05, 'white', .75)
    def mug(self, x, y, s, c='red', drink='#6b4229', full=True):
        self.pen(ell(x + s * .5, y - s * .45, s * .22, s * .25, 0, -100, 100), s * .11, c, .95); self.S([(x - s * .5, y - s * .85), (x + s * .5, y - s * .85), (x + s * .47, y - s * .2), (x + s * .32, y), (x - s * .32, y), (x - s * .47, y - s * .2)], c); self.E(x, y - s * .85, s * .5, s * .13, c); self.E(x, y - s * .84, s * .42, s * .095, drink if full else mix(c, 'white', .55), line=1.4)
    def teapot(self, x, y, s, c='jade'):
        self.pen(ell(x, y - s * .75, s * .42, s * .4, 0, 190, 350), s * .07, 'bark', .95); self.S([(x + s * .35, y - s * .3), (x + s * .62, y - s * .5), (x + s * .82, y - s * .72), (x + s * .74, y - s * .42), (x + s * .4, y - s * .1)], c); self.S([(x - s * .5, y - s * .35), (x - s * .3, y - s * .68), (x + s * .3, y - s * .68), (x + s * .5, y - s * .35), (x + s * .32, y), (x - s * .32, y)], c); self.S([(x - s * .27, y - s * .66), (x, y - s * .8), (x + s * .27, y - s * .66), (x, y - s * .61)], c); self.E(x, y - s * .82, s * .06, s * .06, c); self.flower(x - s * .05, y - s * .34, s * .13, 'white', 'gold')
    def teacup(self, x, y, w, c='jade', tea='#b98b3e'): self.P(np.vstack([ell(x, y - w * .62, w / 2, w * .1, 0, 180, 360), sm([(x + w / 2, y - w * .62), (x + w * .4, y - w * .15), (x + w * .2, y), (x - w * .2, y), (x - w * .4, y - w * .15), (x - w / 2, y - w * .62)])[:41]]), c); self.E(x, y - w * .62, w / 2, w * .1, c); self.E(x, y - w * .61, w * .43, w * .075, tea, line=1.2)
    def bottle(self, x, y, h, c='#4e7d4a', label='white', text='', cap='red', full=1):
        w = h * .3; self.S([(x - w * .2, y - h), (x + w * .2, y - h), (x + w * .2, y - h * .75), (x + w * .5, y - h * .58), (x + w * .5, y - h * .1), (x + w * .42, y), (x - w * .42, y), (x - w * .5, y - h * .1), (x - w * .5, y - h * .58), (x - w * .2, y - h * .75)], c); self.R(x - w * .23, y - h * 1.04, x + w * .23, y - h * .95, cap, r=4)
        if label: self.R(x - w * .49, y - h * .48, x + w * .49, y - h * .17, label, r=2); self.text(text, x, y - h * .32, w * .3, 'red') if text else None
        self.pen([(x - w * .34, y - h * .56), (x - w * .36, y - h * .1)], w * .07, 'white', .5)
    def wok(self, x, y, w, c='#4b4f54', food=None): self.T([(x + w * .45, y - w * .2), (x + w * .95, y - w * .3)], w * .06, None, 'wood', smooth=False); self.P(np.vstack([ell(x, y - w * .22, w / 2, w * .09, 0, 180, 360), sm([(x + w / 2, y - w * .22), (x + w * .3, y - w * .03), (x, y), (x - w * .3, y - w * .03), (x - w / 2, y - w * .22)])[:33]]), c); self.E(x, y - w * .22, w / 2, w * .09, mix(c, 'ink', .4)); (self.in_greens(x, y - w * .22, w * .4, w * .06) if food == 'greens' else None)
    def potto(self, x, y, w, c='red', lid=False):
        """a cooking pot"""
        for e in (-1, 1): self.R(x + e * w * .56 - w * .07, y - w * .42, x + e * w * .56 + w * .07, y - w * .34, 'bark', r=8)
        self.R(x - w / 2, y - w * .5, x + w / 2, y, c, r=w * .08); self.E(x, y - w * .5, w / 2, w * .1, mix(c, 'ink', .3))
        if lid: self.S([(x - w * .5, y - w * .5), (x, y - w * .72), (x + w * .5, y - w * .5), (x, y - w * .42)], c); self.E(x, y - w * .74, w * .06, w * .05, 'bark')
        else: self.in_soup(x, y - w * .495, w * .44, w * .075)
    def stove(self, x, y, w, h, c='steel'): self.R(x - w / 2, y - h, x + w / 2, y, c, r=8); [self.E(x + a * w, y - h * .72, w * .045, w * .045, 'ink') for a in (-.3, 0, .3)]; self.R(x - w * .38, y - h * .5, x + w * .38, y - h * .1, '#5b646b', r=8); self.R(x - w / 2 - 8, y - h - 14, x + w / 2 + 8, y - h, 'ink')
    def fire(self, x, y, s):
        for k, c, c2 in ((1, 'orange', 'red'), (.6, 'yellow', 'orange')): f = self.q(x, y, s * k); self.S(f((-.3, 0), (-.42, -.35), (-.18, -.62), (-.2, -.9), (.08, -.65), (.12, -1.05), (.36, -.6), (.42, -.28), (.28, 0)), c, c2)
    def knife(self, x, y, L, rot=0): f = self.q(x, y, L, rot); self.P(f((-.1, -.08), (.5, -.08), (.47, .02), (.35, .1), (-.1, .1)), '#dfe6e8', '#9fb0b8'); self.P(tube(f((-.5, -.03), (-.1, -.02)), L * .09, None, smooth=False), 'bark')
    def spoon(self, x, y, L, rot=0, c='steel'): f = self.q(x, y, L, rot); self.P(tube(f((-.5, 0), (.25, 0)), L * .05, None, smooth=False), c); self.P(turn(ell(x + L * .38, y, L * .17, L * .1), x, y, rot), c)
    def board(self, x, y, w): self.E(x, y, w / 2, w * .17, '#d5a873'); self.E(x, y - 14, w / 2, w * .17, '#e4c08e')
    def baguette(self, x, y, L, rot=0, filled=False):
        f = self.q(x, y, L, rot)
        if filled:
            self.S(f((-.5, .02), (-.3, .16), (0, .2), (.3, .16), (.5, .02), (.3, .04), (-.3, .04)), '#d8964c', '#a8642c'); [self.leaf_(*f((k, .03))[0], L * .2, rot + r, w=.6) for k, r in ((-.42, 20), (-.25, -10), (-.05, 15), (.12, -15), (.26, 20))]; [self.P(turn(ell(x + k * L, y - L * .01, L * .08, L * .035), x, y, rot), c) for k, c in ((-.3, '#d98a7c'), (-.12, 'red'), (.06, '#d98a7c'), (.24, 'orange'), (.36, '#d98a7c'))]
            self.S(f((-.5, -.02), (-.35, -.17), (0, -.23), (.35, -.17), (.5, -.02), (.3, -.03), (-.3, -.03)), '#e2a457', '#b26d30')
        else: self.S(f((-.5, 0), (-.36, -.12), (0, -.16), (.36, -.12), (.5, 0), (.36, .11), (0, .14), (-.36, .11)), '#e2a457', '#ad692e')
        for k in (-.28, -.1, .08, .26): self.pen(f((k - .04, -.12 - .02 * (filled)), (k + .05, -.04 - .06 * filled)), L * .018, '#fbe3b0', .9)
    def egg(self, x, y, s, c='#f1dcc0'): self.S([(x, y - s), (x + s * .27, y - s * .82), (x + s * .38, y - s * .4), (x + s * .24, y - s * .05), (x, y), (x - s * .24, y - s * .05), (x - s * .38, y - s * .4), (x - s * .27, y - s * .82)], c, '#cfa67c')
    def fried(self, x, y, s): self.S([(x - s * .5, y), (x - s * .3, y - s * .2), (x, y - s * .16), (x + s * .3, y - s * .22), (x + s * .5, y), (x + s * .3, y + s * .18), (x, y + s * .14), (x - s * .32, y + s * .2)], 'white', '#e2dfd0'); self.S([(x - s * .17, y), (x, y - s * .16), (x + s * .17, y), (x, y + s * .09)], '#f3b13c', '#dd8433')
    def fish(self, x, y, L, c='#7fa9b8', c2='#48748c', d=1, rot=0):
        f = self.q(x, y, L, rot, d); self.S(f((-.28, 0), (-.52, -.2), (-.46, 0), (-.52, .2)), c, c2); self.S(f((-.1, -.17), (.05, -.29), (.2, -.17), (.05, -.1)), c2); self.S(f((-.34, 0), (-.1, -.17), (.18, -.19), (.42, -.06), (.48, .02), (.4, .09), (.15, .18), (-.12, .14)), c, c2, d=(.2, .9)); self.S(f((.02, .05), (-.1, .15), (.04, .13)), c2)
        for i in range(3):
            for j in range(-1, 2): self.pen(f((-.14 + i * .1, j * .07 - .02), (-.18 + i * .1, j * .07 + .015), (-.14 + i * .1, j * .07 + .05)), L * .008 + 1, c2, .7)
        self.pen(f((.24, -.13), (.19, 0), (.24, .12)), L * .009 + 1, c2, .9); p = f((.34, -.04))[0]; self.E(*p, L * .032, L * .032, 'white'); self.E(*p, L * .017, L * .017, 'ink', line=0); self.pen(f((.47, .03), (.42, .05)), 2.5)
    def prawn(self, x, y, s, rot=0):
        f = self.q(x, y, s, rot); P = [(.3, -.32), (.02, -.42), (-.24, -.3), (-.33, -.02), (-.2, .24), (.05, .33)]; [self.pen(f((.32, -.32), (.55, -.5 - k), (.7, -.35 - k * 2)), 3, 'red', .8) for k in (0, .08)]
        for i in range(1, 6): p = P[i]; self.pen(f(p, (p[0] * .35 + .06, p[1] * .4 - .02)), s * .02 + 2, 'red', .8)
        self.S(f((.02, .33), (.25, .22), (.32, .34), (.24, .46)), 'red'); self.P(tube(f(*P), s * .27, s * .13), '#ee9a72', '#cf5b3c'); [self.pen(f((p[0] * 1.3, p[1] * 1.3 + .01), (p[0] * .72, p[1] * .7)), 3, 'red', .7) for p in P[1:]]; self.E(*f((.28, -.36))[0], s * .028, s * .028, 'ink', line=0)
    def chicken(self, x, y, s, d=1, c='#c98246'):
        f = self.q(x, y, s, 0, d); [self.pen(f((k, -.25), (k, 0), (k + .1, 0)), s * .025 + 1, 'orange', .95, smooth=False) for k in (-.06, .08)]; self.S(f((-.32, -.42), (-.6, -.75), (-.48, -.95), (-.3, -.85), (-.2, -.6)), '#4f6b5a', 'dark'); self.S(f((-.36, -.45), (-.1, -.52), (.12, -.62), (.17, -.92), (.3, -1.0), (.41, -.9), (.4, -.6), (.3, -.35), (.05, -.2), (-.22, -.25)), c, '#8d4a2b'); self.S(f((-.24, -.42), (.02, -.48), (.12, -.38), (-.05, -.28), (-.2, -.32)), mix(c, 'brown', .35)); self.S(f((.2, -.98), (.2, -1.1), (.27, -1.03), (.32, -1.13), (.36, -1.02), (.42, -1.05), (.38, -.94)), 'red'); self.P(f((.4, -.92), (.52, -.86), (.39, -.82)), 'gold'); self.S(f((.38, -.82), (.43, -.72), (.36, -.72)), 'red'); self.E(*f((.33, -.9))[0], s * .018, s * .02, 'ink', line=0)
    def cow(self, x, y, s, d=1, c='#c08a57'):
        f = self.q(x, y, s, 0, d); [self.P(tube(f((k, -.35), (k, 0)), s * .075, s * .06, smooth=False), c) for k in (-.32, -.2, .14, .26)]; self.pen(f((-.42, -.6), (-.5, -.4), (-.48, -.22)), s * .025, c, .95); self.S(f((-.44, -.55), (-.3, -.68), (.1, -.66), (.35, -.7), (.36, -.4), (.1, -.27), (-.3, -.28), (-.44, -.36)), c); [self.pen(f((.4, -.86), (.4 + e * .045, -.93), (.4 + e * .055, -.99)), s * .04, 'cream', .95) for e in (-1, 1)]; self.S(f((.28, -.8), (.14, -.84), (.2, -.72)), c); self.S(f((.27, -.8), (.4, -.88), (.54, -.8), (.6, -.56), (.52, -.48), (.4, -.52), (.3, -.62)), c); self.S(f((.44, -.6), (.56, -.64), (.62, -.54), (.54, -.46), (.44, -.5)), 'rose'); self.E(*f((.43, -.74))[0], s * .018, s * .022, 'ink', line=0)
    def meat(self, x, y, s): self.S([(x - s * .5, y), (x - s * .38, y - s * .28), (x, y - s * .34), (x + s * .4, y - s * .24), (x + s * .5, y + s * .06), (x + s * .25, y + s * .3), (x - s * .1, y + s * .22), (x - s * .36, y + s * .26)], '#fbe7dd', '#eec4b6'); self.S([(x - s * .42, y), (x - s * .32, y - s * .2), (x, y - s * .26), (x + s * .33, y - s * .17), (x + s * .42, y + s * .05), (x + s * .2, y + s * .22), (x - s * .1, y + s * .15), (x - s * .32, y + s * .18)], '#d06a5c', '#a83f3a'); self.pen([(x - s * .3, y - s * .05), (x - s * .05, y - s * .12), (x + s * .1, y + s * .02), (x + s * .3, y - s * .04)], s * .03, '#fbe7dd', .85); self.E(x + s * .2, y + s * .08, s * .06, s * .05, 'white')
    # fruit: x, y = middle
    def mango(self, x, y, s, rot=0): f = self.q(x, y, s, rot); self.S(f((-.5, .02), (-.32, -.3), (.05, -.36), (.4, -.2), (.5, .08), (.3, .3), (-.05, .32), (-.38, .24)), '#f0c04a', '#e07b3e'); self.pen(f((-.44, -.14), (-.52, -.26)), s * .05, 'bark'); self.leaf_(*f((-.5, -.24))[0], s * .5, rot - 35)
    def banana(self, x, y, s, rot=0, n=3):
        for i in range(n): f = self.q(x, y, s, rot + (i - (n - 1) / 2) * 16); self.S(f((-.45, -.3), (-.3, .02), (.02, .2), (.38, .16), (.52, .02), (.36, .0), (.08, -.02), (-.18, -.14), (-.34, -.34)), '#f3d258', '#dda53a'); self.pen(f((-.36, -.14), (-.05, .08), (.3, .1)), s * .015 + 1, '#b9862f', .5); self.E(*f((.5, .02))[0], s * .025, s * .025, 'bark', line=0)
        self.E(*self.q(x, y, s, rot)((-.42, -.36))[0], s * .07, s * .06, 'brown')
    def coconut(self, x, y, s, half=False):
        if half: self.E(x, y, s * .5, s * .5, '#8d6440', 'bark'); self.E(x, y - s * .03, s * .42, s * .37, 'white', '#d9dfd6'); self.E(x, y, s * .3, s * .24, '#dfe7e3', '#b4c9c7')
        else: self.S([(x - s * .48, y), (x - s * .34, y - s * .4), (x, y - s * .5), (x + s * .34, y - s * .4), (x + s * .48, y), (x + s * .3, y + s * .42), (x, y + s * .5), (x - s * .3, y + s * .42)], '#9cc163', '#4e8049')
    def ball_(self, x, y, r, c, c2=None, leaf=True):
        self.E(x, y, r, r * .95, c, c2); self.E(x - r * .35, y - r * .4, r * .16, r * .1, 'white', line=0, edge=0, s=.6, rot=-35)
        if leaf: self.pen([(x, y - r * .85), (x + r * .06, y - r * 1.15)], r * .1 + 1, 'bark'); self.leaf_(x + r * .05, y - r * 1.02, r * .7, -20)
    def orange(self, x, y, r): self.ball_(x, y, r, '#f0a445', '#d9702f')
    def apple(self, x, y, r): self.ball_(x, y, r, '#d9503f', '#a92f35')
    def lime(self, x, y, r, cut=False):
        if not cut: self.ball_(x, y, r, '#a9c75a', '#5f9147', False); return
        self.E(x, y, r, r, '#88b04c', '#5f9147'); self.E(x, y, r * .87, r * .87, '#f3f4d8', line=0); [self.P(sm([(x + np.cos(t + k) * r * q, y + np.sin(t + k) * r * q) for k, q in ((0, .12), (-.3, .74), (0, .8), (.3, .74))]), '#cfe08c', '#a5c55a', line=1.4) for t in np.linspace(0, 2 * np.pi, 8, endpoint=False)]
    def dragon(self, x, y, s): [self.leaf_(x + a * s, y + b * s, s * .3, r, '#e06a86', 'green', vein=False) for a, b, r in ((-.3, -.1, -150), (.3, -.1, -30), (-.32, .15, 175), (.32, .15, 5), (-.1, -.38, -110), (.12, -.38, -70))]; self.S([(x, y - s * .48), (x + s * .36, y - s * .12), (x + s * .32, y + s * .28), (x, y + s * .46), (x - s * .32, y + s * .28), (x - s * .36, y - s * .12)], '#e4718e', '#c03f66')
    def chilli(self, x, y, s, rot=0, c='#d8402f', c2='#a02727'): f = self.q(x, y, s, rot); self.S(f((-.38, -.1), (-.2, -.16), (.1, -.06), (.36, .12), (.52, .32), (.26, .2), (-.02, .1), (-.26, .08)), c, c2); self.S(f((-.44, -.08), (-.36, -.17), (-.26, -.13), (-.3, .04), (-.4, .04)), 'green'); self.pen(f((-.4, -.05), (-.5, -.12), (-.55, -.24)), s * .045, 'green'); self.pen(f((-.2, -.09), (.05, -.01), (.25, .1)), s * .025, 'white', .6)
    def bittermelon(self, x, y, s, rot=-20): f = self.q(x, y, s, rot); self.S(f((-.52, 0), (-.3, -.17), (0, -.2), (.32, -.15), (.54, .02), (.3, .16), (0, .19), (-.32, .15)), '#93ba5a', '#4b7f45'); [self.E(*f((a, b))[0], s * .04, s * .028, '#a8ca70', '#62954d', rot=rot, line=1.4) for a in np.linspace(-.36, .36, 8) for b in (-.09, 0, .09)]
    def cabbage(self, x, y, s): [self.S(self.q(x, y, s, r)((0, .3), (-.3, .05), (-.28, -.35), (0, -.52), (.28, -.35), (.3, .05)), c, 'green') for r, c in ((-42, '#8dbb62'), (42, '#8dbb62'), (-20, '#a5cc74'), (20, '#a5cc74'), (0, '#c4dd92'))]; [self.pen([(x, y + s * .3), (x + k * s * .5, y - s * .3)], s * .03, 'white', .8) for k in (-.8, -.35, 0, .35, .8)]; self.S([(x - s * .13, y + s * .1), (x + s * .13, y + s * .1), (x + s * .1, y + s * .36), (x - s * .1, y + s * .36)], 'white', '#d9e2c4')
    def basket(self, x, y, w, h=None, c='#c99a5b'):
        h = h or w * .45; self.P([(x - w / 2, y - h), (x + w / 2, y - h), (x + w * .4, y), (x - w * .4, y)], c)
        for i in range(1, 5): k = i / 5; self.pen([(x - w * (.5 - .1 * k), y - h * (1 - k)), (x, y - h * (1 - k) + 5), (x + w * (.5 - .1 * k), y - h * (1 - k))], 3, 'brown', .6)
        for t in np.linspace(-.44, .44, 11): self.pen([(x + t * w, y - h + 4), (x + t * w * .8, y - 3)], 2.6, 'brown', .5)
        self.R(x - w * .53, y - h - 12, x + w * .53, y - h + 10, c, r=9)
    def cake(self, x, y, w, candles=3):
        self.E(x, y, w * .62, w * .1, 'white', '#cfd6d6'); self.R(x - w / 2, y - w * .46, x + w / 2, y - w * .02, '#f6dcc2', '#dba98c', r=14); self.S([(x - w * .5, y - w * .48), (x, y - w * .54), (x + w * .5, y - w * .48), (x + w * .5, y - w * .3), (x + w * .36, y - w * .22), (x + w * .24, y - w * .32), (x + w * .1, y - w * .2), (x - w * .06, y - w * .31), (x - w * .2, y - w * .21), (x - w * .35, y - w * .32), (x - w * .5, y - w * .26)], '#f3b5ba', '#db7f8d')
        for i in range(candles): X = x + (i - (candles - 1) / 2) * w * .2; self.R(X - w * .018, y - w * .72, X + w * .018, y - w * .5, ['blue', 'jade', 'gold', 'lilac', 'red'][i % 5], r=3); self.light(X, y - w * .8, w * .35, '#ffdf8c', .5); self.S([(X, y - w * .87), (X + w * .03, y - w * .77), (X, y - w * .73), (X - w * .03, y - w * .77)], 'yellow', 'orange')
        for i in range(5): self.E(x + (i - 2) * w * .2, y - w * .1, w * .035, w * .035, 'red')
    def banhchung(self, x, y, s): self.R(x - s / 2, y - s / 2, x + s / 2, y + s / 2, '#6c9a4e', '#3d6b41', r=10); [self.pen(P, s * .025, 'red', .95, smooth=False) for P in ([(x - s * .17, y - s / 2), (x - s * .17, y + s / 2)], [(x + s * .17, y - s / 2), (x + s * .17, y + s / 2)], [(x - s / 2, y - s * .17), (x + s / 2, y - s * .17)], [(x - s / 2, y + s * .17), (x + s / 2, y + s * .17)])]
    def springroll(self, x, y, L, rot=0): self.P(turn(tube([(x - L / 2, y), (x + L / 2, y)], L * .26, smooth=False), x, y, rot), '#dfa350', '#b0692d'); [self.pen(turn([(x + k * L, y - L * .1), (x + (k + .08) * L, y + L * .1)], x, y, rot), 3, 'brown', .5) for k in (-.3, -.05, .2)]
