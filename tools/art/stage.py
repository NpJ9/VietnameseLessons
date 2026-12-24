"""Ready-made settings: a figure at a table, a figure on its own, a still life, a garden."""
import numpy as np
from brush import ell, rr, sm, tube, turn, mix, rgb, W, H, spline
from town import Studio

A = np.array


class Stage(Studio):
    def desk(self, kind='woman', edge=830, room=True, x=450, h=1000, wood='#b98a5c', back=None, **k):
        """someone behind a table. Add what is on the table, then call p.arms()"""
        if room: self.wash(-10, H + 200, back or '#dfe6da', mix(back or '#dfe6da', 'white', .5), .7, 20); self.bloom(x, 420, 400, 380, 'leaf', .18, 2)
        y = edge + .42 * h if kind[:3] in ('man', 'wom', 'gra') else edge + .33 * h
        p = self.who(kind, x, y, h, late='lr', legs=False, **{'top': dict(woman='red', man='blue', girl='rose', boy='gold', grandma='plum', grandpa='brown')[kind], **k})
        self.top(edge, wood); p.arms = lambda q='lr': [p.arm(i) for i in q]; return p
    def still(self, c='sky', y=880, floor=True, hill=.3):
        """rice paper, faint ink hills and a loose bloom of colour behind one object"""
        self.hills(500, '#93a09e', hill); self.bloom(450, 590, 420, 430, c, .36, self.seed % 6)
        if floor: self.wash(y, H + 200, mix('sand', c, .25), mix('sand', 'brown', .22), .62, 26)
    def cloth(self, y=760, c='jade', wall='#ece9da'):
        """a table laid with a cloth: food goes here"""
        self.wash(-10, y + 20, wall, mix(wall, 'white', .5), .8, 20); self.hills(480, '#93a09e', .22); self.top(y); x = np.linspace(-20, W + 20, 30); self.P(np.vstack([np.stack([x, y + 70 + 8 * np.sin(x / 90)], 1), [(W + 20, H + 20), (-20, H + 20)]]), mix(c, 'white', .45), mix(c, 'white', .15), line=1.6)
        for k in np.linspace(-.6, 1.6, 12): self.pen([(W * (.5 + (k - .5) * .7), y + 72), (W * k, H)], 3, 'white', .45)
    def garden(self, y=880, wall=True, tree=True, seed=0):
        """a white garden wall, soft trees behind, moss in front"""
        self.wash(-10, y - 60, '#a9cbd2', '#eef0dd', .8, 60); self.hills(430, '#8fa29c', .4)
        for i, x in enumerate((60, 300, 560, 830)): self.foliage(self.crown(x, y - 400 - 50 * (i % 2), 330, 260, n=9, seed=self.seed + i), ['far', 'spring', 'jade', 'spring'][i], leaf=(7, 12), far=.45, seed=self.seed + i + 9)
        if wall: self.wall(0, y - 330, W, y, damp=.4); self.R(-20, y - 362, W + 20, y - 322, '#7b8583', '#59625f', r=3); [self.pen([(x, y - 360), (x, y - 326)], 4, 'ink', .4) for x in range(10, W, 30)]
        self.meadow(y, '#b6c48c', '#7d9a62')
    def outdoors(self, y=880, top='#8fb6cc', low='#e9e6d3', trees=True):
        self.day(y - 200, top, low); self.meadow(y)
        if trees: self.bush(40, y + 10, 260, 170, 'spring', .35, 3); self.bush(870, y + 6, 280, 190, 'jade', .35, 4)
    def pads(self, P, flowers=()):
        """lily pads (x, y, size) with a lotus on some"""
        for i, (x, y, r) in enumerate(P):
            self.E(x + 5, y + r * .12, r * 1.05, r * .4, '#3f7f76', line=0, s=.45); an = 40 + i * 77 % 280; self.P(np.vstack([ell(x, y, r, r * .36, 0, an + 14, an + 346, 40), [(x, y)]]), '#8fb968', '#4f8a57'); [self.pen([(x, y), (x + np.cos(t) * r * .85, y + np.sin(t) * r * .3)], 2, 'dark', .4) for t in np.radians(np.linspace(an + 40, an + 320, 7))]
        for i in flowers: x, y, r = P[i]; self.lotus_(x, y - 2, r * 1.25, 'pink')
    def bubble_text(self, s, x, y, w, h, tail=(0, 1), size=60, c='ink'): self.bubble(x, y, w, h, tail); self.text(s, x, y, size, c)
    def headphones(self, p, c='red'):
        F = p.face; self.pen(F(ell(0, -.05, 1.1, 1.18, 0, 190, 350)), p.u * 1.3, c, .97); [self.P(F(ell(e * 1.05, .1, .2, .32)), c) for e in (-1, 1)]
    def magnifier(self, x, y, r, rot=45): self.P(turn(tube([(x + r, y), (x + r * 2.4, y)], r * .24, r * .3, smooth=False), x, y, rot), 'bark'); self.E(x, y, r, r, '#d8ebee', '#b4d3da', s=.55); self.pen(ell(x, y, r, r, 0, 0, 372), r * .17, 'gold', .97); self.pen(ell(x, y, r * .72, r * .72, 0, 195, 250), r * .08, 'white', .9)
    def sofa(self, x, y, w, c='jade'): self.R(x - w * .46, y - w * .42, x + w * .46, y - w * .1, c, r=26); [self.R(x + e * w * .46 - w * .06, y - w * .28, x + e * w * .46 + w * .06, y - w * .03, c, r=22) for e in (-1, 1)]; self.R(x - w * .41, y - w * .2, x + w * .41, y - w * .06, mix(c, 'white', .15), r=14)
    def stairs(self, x0, y0, n, dx, dy, w=0, c='stone'):
        """side view, rising from (x0, y0) by dx, dy each"""
        for i in range(n): X = x0 + i * dx; Y = y0 - (i + 1) * dy; a, b = sorted((X, X + dx if not w else X + w)); self.R(a, Y, x0 + n * dx if dx > 0 else b, y0 + 20, c, r=2) if dx > 0 else self.R(x0 + n * dx, Y, b if b > x0 + n * dx else a, y0 + 20, c, r=2)
    def light_(self, x, y, h, on='green'):
        """traffic light"""
        self.R(x - h * .025, y - h * .6, x + h * .025, y, 'bark'); self.R(x - h * .11, y - h, x + h * .11, y - h * .42, 'ink', r=14)
        for i, c in enumerate(('red', 'gold', 'green')): Y = y - h * (.9 - i * .19); (self.light(x, Y, h * .28, dict(red='#ff9a86', gold='#ffe08f', green='#bdf0a4')[c], .7) if on == c else None); self.E(x, Y, h * .07, h * .07, c if on == c else mix(c, 'ink', .7))
    def bench(self, x, y, w, c='wood'): [self.R(x + e * w * .38 - 8, y - w * .24, x + e * w * .38 + 8, y, 'bark') for e in (-1, 1)]; self.R(x - w / 2, y - w * .27, x + w / 2, y - w * .22, c); [self.R(x - w / 2, y - w * k, x + w / 2, y - w * (k - .06), c) for k in (.52, .42)]
    def mirror_(self, x, y, w, h): self.S([(x - w / 2, y - h * .1), (x - w / 2, y - h * .75), (x, y - h), (x + w / 2, y - h * .75), (x + w / 2, y - h * .1), (x, y)], 'gold', 'brown'); self.S([(x - w * .43, y - h * .12), (x - w * .43, y - h * .73), (x, y - h * .95), (x + w * .43, y - h * .73), (x + w * .43, y - h * .12), (x, y - h * .04)], '#d6e8ea', '#a9cad2')
    def suds(self, x, y, s, n=14): g = np.random.default_rng(int(x)); [self.E(x + g.uniform(-1, 1) * s, y + g.uniform(-.5, .5) * s, r, r, '#f6fbfb', '#b9d8e0', s=.85, line=1.4) for r in g.uniform(.08, .24, n) * s]
    def cane(self, p, q='r'): h = p.HR_ if q == 'r' else p.HL; self.pen([(h[0] + p.u * 5 * p.d, h[1] - p.u * 1), (h[0] + p.u * 3 * p.d, h[1] - p.u * 4), (h[0], h[1] - p.u * 2), (h[0] + p.u * 1 * p.d, p.y)], p.u * 1.4, 'bark', .97)
