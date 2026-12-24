"""Storybook people. A figure is posed by saying where its hands and feet go (in hundredths of its height,
x to the right and up from the ground between its feet); elbows and knees follow by themselves."""
import numpy as np
from brush import Art, ell, sm, tube, mix, rgb, spline

SHAPES = dict(  # hip, shoulder, head centre, head radius, shoulder half-width, waist, hem, limb thickness
    man=(45, 73, 88, 10.4, 11.5, 9.2, 9.6, 1.08), woman=(45, 72, 87.5, 10.6, 9.4, 7.0, 9.4, 0.94),
    boy=(35, 61, 81, 15.5, 10.8, 9.6, 10.4, 1.12), girl=(35, 60, 80.5, 15.8, 9.8, 8.4, 11.0, 1.04),
    grandpa=(43, 70, 85, 10.8, 11, 9.8, 10.4, 1.0), grandma=(42, 68, 83.5, 11, 10, 9.4, 11, 1.0))
HAIR = dict(man='short', woman='long', boy='short', girl='bob', grandpa='bald', grandma='bun')


def bend(p, q, l1, l2, s):
    p, q = np.asarray(p, float), np.asarray(q, float); d = q - p; L = np.hypot(*d)
    if L > (l1 + l2) * 0.995: q = p + d / L * (l1 + l2) * 0.995; d = q - p; L = np.hypot(*d)
    k = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(0, l1 * l1 - k * k)); n = np.array([-d[1], d[0]]) / L
    return p + d / L * k + n * h * s, q


class Person:
    def __init__(s, a, x, y, h, kind='woman', top='red', bottom='navy', hair=None, hc=None, hat=None, look=0.4, mood='calm', pose='stand',
                 hl=None, hr=None, fl=None, fr=None, hip=None, lean=None, rot=0, dress=None, skirt=None, shoes='bark', sleeve=1.0, back='', el=None, er=None,
                 kl=None, kr=None, tilt=0, away=False, skin='skin', draw=True, prop=None, legs=True, collar=None, apron=None, scarf=None, barefoot=False, glasses=False, pattern=None, late=''):
        s.a, s.x, s.y, s.u, s.rot = a, x, y, h / 100, np.radians(rot); s.kind = kind; s.look = look; s.mood = mood; s.away = away; s.late = late
        s.HIP, s.SH, s.HC, s.HR, s.sw, s.ww, s.hw, s.th = SHAPES[kind]; s.d = d = 1 if look >= 0 else -1
        s.top, s.bottom, s.skin, s.shoes, s.sleeve, s.back = top, bottom, skin, shoes, sleeve, back; s.hair = hair or HAIR[kind]; s.hat = hat; s.dress, s.skirt = dress, skirt
        s.hc = hc or ('#c9c8c4' if kind[:5] == 'grand' else 'hair'); s.collar, s.apron, s.scarf, s.pattern = collar, apron, scarf, pattern; s.barefoot, s.glasses, s.haslegs = barefoot, glasses, legs
        kid = kind in ('boy', 'girl'); H, S = s.HIP, s.SH; w = s.sw; k = H / 45
        P = dict(stand=((0, H), (-5, 0), (5, 0), (-w - 4, H - 4), (w + 4, H - 4), 0), walk=((0, H - 1), (-13 * k * d, 2), (12 * k * d, 0), (-12 * d, H + 4), (13 * d, H + 7), 2 * d),
                 run=((0, H + 3), (-25 * k * d, 17 * k), (17 * k * d, 6), (-15 * d, H + 14), (16 * d, H + 22), 8 * d), sit=((0, 27 * k), (21 * k * d, 0), (16 * k * d, 0), (9 * d, 34 * k), (13 * d, 33 * k), 0),
                 floor=((0, 7), (20 * d, 2), (-14 * d, 2), (-w, 14), (w, 14), 0), squat=((-3 * d, 14 * k), (5 * d, 0), (0, 0), (12 * d, 14), (15 * d, 12), 8 * d),
                 jump=((0, H + 2), (-13, 9), (14, 13), (-w - 13, S + 16), (w + 13, S + 16), 0), kneel=((-4 * d, 22 * k), (-18 * k * d, 2), (3 * k * d, 0), (12 * d, 22), (14 * d, 20), 4 * d))[pose]
        s.pose = pose; s.hip = np.array(hip if hip is not None else P[0], float); s.fl, s.fr = fl or P[1], fr or P[2]; s.lean = P[5] if lean is None else lean
        if hip is not None and pose == 'stand' and fl is None: s.fl, s.fr = (hip[0] - 5, 0), (hip[0] + 5, 0)
        up = S - H; s.ch = s.hip + (s.lean, np.sqrt(max(1, up * up - min(up * .95, abs(s.lean)) ** 2))); s.hd = s.ch + (s.lean * 0.5 + tilt * 0.12, s.HC - S)
        s.tilt = tilt; g = lambda v, p: np.array(v if v is not None else (p[0] + s.hip[0] * (pose == 'stand'), p[1]), float); s.tl, s.tr = g(hl, P[3]), g(hr, P[4])
        s.kl, s.kr = kl if kl is not None else d, kr if kr is not None else d
        al = (15.2, 15) if not kid else (12.5, 12); s.sl, s.sr = s.ch + (-w + 2, -2.5), s.ch + (w - 2, -2.5)
        s.ejl, s.tl = s._elbow(s.sl, s.tl, al, -1, el); s.ejr, s.tr = s._elbow(s.sr, s.tr, al, 1, er)
        s.HL, s.HR_, s.C, s.R = s.pt(s.tl), s.pt(s.tr), s.pt(s.hd), s.HR * s.u; s.lw = 1.1 + 0.13 * s.u
        if draw: s.draw(prop)

    def _elbow(s, sh, hand, al, side, want):
        """the natural bend: elbow low and out, arm clear of the face"""
        best = None
        for sg in ((want,) if want is not None else (-1, 1)):
            e, h = bend(sh, hand, *al, sg); k = np.linspace(0, 1, 9)[:, None]; P = np.vstack([sh * (1 - k) + e * k, (e * (1 - k) + h * k)[:7]]); near = np.hypot(*(P - s.hd).T).min()
            cost = (e[1] - sh[1]) - .9 * side * (e[0] - sh[0]) + 6 * max(0, s.HR + 3 - near)
            if best is None or cost < best[0]: best = (cost, e, h)
        return best[1:]

    # local → page
    def m(s, P):
        P = np.atleast_2d(np.asarray(P, float)); c, n = np.cos(s.rot), np.sin(s.rot); X, U = P[:, 0], P[:, 1]
        return np.stack([s.x + s.u * (X * c + U * n), s.y - s.u * (U * c - X * n)], 1)
    def pt(s, p): return s.m([p])[0]
    def face(s, P):
        """head coordinates: units of head radius, y down, turned with the tilt"""
        P = np.atleast_2d(np.asarray(P, float)); t = np.radians(s.tilt); c, n = np.cos(t), np.sin(t)
        return s.m(np.stack([s.hd[0] + s.HR * (P[:, 0] * c - P[:, 1] * n), s.hd[1] - s.HR * (P[:, 0] * n + P[:, 1] * c)], 1))
    def shape(s, P, c, c2=None, smooth=True, head=False, **k):
        Q = (s.face if head else s.m)(sm(P) if smooth else P); k.setdefault('line', s.lw); k.setdefault('wob', 0.12 * s.u); return s.a.P(Q, c, c2, **k)

    def draw(s, prop=None):
        if s.hair in ('long', 'bob', 'tail', 'plait') and not s.away: s.hair_back()
        for q in s.back: s.arm(q)
        if s.haslegs: s.do_legs()
        s.torso()
        if s.hair in ('long', 'bob', 'tail', 'plait') and s.away: s.head()
        else: s.head()
        if prop: prop(s)
        for q in 'lr':
            if q not in s.back and q not in s.late: s.arm(q)

    def do_legs(s):
        long = s.dress in ('long', 'aodai') and s.pose in ('stand', 'walk'); bare = (s.skirt or s.dress) and s.dress != 'aodai'
        k = s.HIP / 45; L = (21.2 * k, 21.2 * k); order = [('l', s.fl, -1, s.kl), ('r', s.fr, 1, s.kr)]
        for q, f, side, kn in (order if s.d > 0 else order[::-1]):
            h = s.hip + (side * s.hw * 0.42, 0); knee, f = bend(h, (f[0], f[1] + 3), *L, kn); c = s.skin if bare else ('white' if s.dress == 'aodai' else s.bottom)
            if not long or s.dress == 'aodai':
                sh = s.barefoot; d = s.d if abs(s.look) > 0.15 or s.pose != 'stand' else side
                v = f - knee; v = v / (np.hypot(*v) + 1e-6); fw = np.array([-v[1], v[0]]) * d; fw = fw if fw[0] * d > 0 or s.pose in ('run', 'jump') else -fw
                b = lambda p, o: f + fw * p + v * o
                s.shape([b(-2.6, -1.6), b(1.5, -1.8), b(6.6, 0.8), b(7.2, 2.8), b(2, 3.1), b(-2.8, 2.9)], s.skin if sh else s.shoes)
                w = (5.4, 4.2) if bare else (9.6, 6.6); s.a.P(s.m(tube([h, knee, f - v * 0.4], w[0] * s.th, w[1] * s.th, smooth=True)), c, line=s.lw, wob=0.1 * s.u)

    def torso(s):
        h, c, a = s.hip, s.ch, s.a; col = s.top; w, ww, hw = s.sw, s.ww, s.hw; mid = h * 0.45 + c * 0.55
        s.a.P(s.m(tube([c + (0, -1), c * 0.45 + s.hd * 0.55], 6.2 * s.th, 5.8 * s.th, smooth=False)), s.skin, mix('skin', 'brown', 0.35), line=s.lw)
        hem = None
        if s.skirt and not s.dress:
            q = s.skirt if isinstance(s.skirt, (int, float)) else 24; s._skirt(h + (0, 4), q, s.bottom, hw * 0.86, hw * 1.55)
        pts = [c + (-3.6, 1.8), c + (-w + 1.2, 0.2), c + (-w - 0.2, -4), mid + (-ww, 0), h + (-hw, 2), h + (-hw * 0.9, -4), h + (0, -4.8), h + (hw * 0.9, -4), h + (hw, 2), mid + (ww, 0), c + (w + 0.2, -4), c + (w - 1.2, 0.2), c + (3.6, 1.8), c + (0, 0.4)]
        if s.dress:
            q = dict(short=24, long=5, aodai=9).get(s.dress, 24) * s.HIP / 45
            if s.dress == 'aodai' and s.pose != 'sit':
                s._frock = s.m(sm([mid + (-ww, 0), h + (-hw - .5, 0), (h[0] - hw - 2.5, q + 2), (h[0] - 2, q - 1), (h[0] + hw * .8, q + 1), h + (hw * 0.95, 0), mid + (ww, 0)]))
            else: s._skirt(h + (0, 5), q, col, ww * 1.12, hw * (1.7 if s.dress != 'aodai' else 1.1))
            pts[5:8] = [h + (-hw * .5, 1), h + (0, 0.6), h + (hw * .5, 1)]; pts[4] = h + (-ww * 1.0, 5); pts[8] = h + (ww * 1.0, 5)
        if s.dress and s._frock is not None: s.a.union([s._frock, s.m(sm(pts))], col, lw=s.lw * .8)
        else: s.shape(pts, col)
        if s.pattern == 'stripe':
            for k in np.linspace(0.12, 0.85, 6): p = h * (1 - k) + c * k; W_ = np.interp(k, [0, .55, 1], [hw, ww, w]) - 0.6; s.a.pen(s.m([p + (-W_, 0), p + (0, -0.8), p + (W_, 0)]), 0.9 * s.u, 'white', 0.75)
        if s.pattern == 'dots':
            r = np.random.default_rng(3)
            for k, z in zip(r.uniform(0.05, 0.9, 16), r.uniform(-.8, .8, 16)): p = s.pt(h * (1 - k) + c * k + (z * np.interp(k, [0, .55, 1], [hw, ww, w]), 0)); s.a.E(*p, 0.55 * s.u, c='white', line=0, edge=0, s=0.85)
        if s.away: return
        if s.collar or s.dress == 'aodai':
            k = s.collar or mix(col, 'ink', 0.2); s.shape([c + (-3.7, 2), c + (0, -.4), c + (3.7, 2), c + (3.4, 4), c + (-3.4, 4)], k, smooth=False)
        else: s.shape([c + (-3.4, 2.2), c + (0, -2.6), c + (3.4, 2.2)], s.skin, line=s.lw * .8, tone=0.75)
        if s.collar == 'white' or s.top == 'white':
            o = s.look * 1.5; a.pen(s.m([c + (o, -2), mid + (o * .7, -2), h + (o * .4, -3)]), s.lw * 0.8, 'ink', 0.45)
            for k in (.25, .5, .75): p = s.pt((c + (o, -2)) * (1 - k) + (h + (o * .4, -2)) * k); a.E(*p, .42 * s.u, c='grey', line=0)
        if s.apron: s.shape([c + (-5, -6), c + (5, -6), mid + (ww, -4), h + (hw, -10), h + (0, -12), h + (-hw, -10), mid + (-ww, -4)], s.apron)

    _frock = None
    def _skirt(s, h, q, c, w0, w1):
        if s.pose in ('sit', 'floor', 'kneel', 'squat'):
            d = s.d; k = s.HIP / 45; lap = {'sit': 23, 'floor': 22, 'kneel': 8, 'squat': 14}[s.pose] * k; s.shape([h + (-w0 * d, 0), h + (w0 * d, 0), h + (lap * d, -1), h + (lap * 1.06 * d, -9 * k), h + (lap * .8 * d, -14 * k), h + (0, -11 * k), h + (-w0 * 1.3 * d, -9 * k)], c); return
        x = h[0]; P = [h + (-w0, 0), h + (w0, 0), (x + (w0 + w1) / 2 + .6, (h[1] + q) / 2), (x + w1, q), (x + w1 * .4, q - 1.8), (x - w1 * .3, q - .8), (x - w1, q + .3), (x - (w0 + w1) / 2 - .6, (h[1] + q) / 2)]
        if s.dress: s._frock = s.m(sm(P)); return
        s.shape(P, c)
        for t in (-.45, .1, .5): s.a.pen(s.m([h + (w0 * t, -3), (x + w1 * t, q + 3)]), s.lw * .8, mix(c, 'ink', .5), 0.45)

    def arm(s, q):
        sh, el, hd = (s.sl, s.ejl, s.tl) if q == 'l' else (s.sr, s.ejr, s.tr); a = s.a; v = hd - el; v = v / (np.hypot(*v) + 1e-6); t = s.th; side = -1 if q == 'l' else 1
        n = np.array([-v[1], v[0]]); n = n if n[1] > 0 else -n
        s.shape([hd - v * 2.2 + n * 1.6, hd + v * .4 + n * 2.3, hd + v * 3 + n * 1.3, hd + v * 3.6 - n * .4, hd + v * 2 - n * 2.1, hd - v * 1.8 - n * 1.7], s.skin, tone=.4)
        s.a.P(s.m(tube([hd - v * .6 + n * .8, hd + v * 1.2 + n * 3], 1.7, 1.4, smooth=False)), s.skin, line=s.lw * .7, tone=.4)
        w = hd - v * 1.6
        if s.sleeve >= 0.9: s._tube([sh, el, w], 7.4 * t, 5.2 * t, side)
        else:
            s._tube([sh, el, w], 5.0 * t, 3.7 * t, side, s.skin); k = sh * (1 - s.sleeve) + el * s.sleeve if s.sleeve < .8 else el; s._tube([sh, (sh + k) / 2 + (0, .01), k], 7.6 * t, 7.4 * t, side)

    def _tube(s, path, w0, w1, side, c=None, lc=None):
        """a sleeve or bare arm: no line where it leaves the shoulder, and no gap inside a sharp elbow"""
        c = c or s.top; lc = lc if lc is not None else mix(c, '#1e2226', .7)
        P = spline(np.asarray(path, float), 10); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6; n = np.stack([-d[:, 1], d[:, 0]], 1); hw = np.linspace(w0, w1, len(P))[:, None] / 2
        t = np.linspace(0, 2 * np.pi, 20)[:-1]; ring = np.stack([np.cos(t), np.sin(t)], 1)
        s.a.P(s.m(tube(path, w0, w1)), c, line=0, wob=0, edge=0, also=[s.m(p + ring * h) for p, h in zip(P, hw)])
        for e in (-1, 1):
            E = P + n * hw * e; inner = (E[2, 0] - P[2, 0]) * side < 0; k = int(len(P) * (.3 if inner else .04))
            ok = (np.linalg.norm(E[:, None] - P[None], axis=2) / hw[:, 0][None]).min(1) > .93; ok[:k] = False; run = []
            for o, q in [*zip(ok, E), (False, None)]:
                if o: run.append(q)
                else:
                    if len(run) > 2: s.a.pen(s.m(np.array(run)), s.lw, lc, .72, smooth=False)
                    run = []
        E = P[-1]; a = np.arctan2(d[-1, 1], d[-1, 0]) + np.linspace(-np.pi / 2, np.pi / 2, 9); s.a.pen(s.m(E + np.stack([np.cos(a), np.sin(a)], 1) * w1 / 2), s.lw, lc, .72, smooth=False)

    # ---------- head ----------
    def hair_back(s):
        d = s.d; f = s.look * .15
        if s.hair == 'long': s.shape([(-.95 - f, -.4), (0, -1.12), (.95 - f, -.4), (1.12 - f, .6), (1.02 - f, 1.7), (.5 - f, 2.15), (-.5 - f, 2.15), (-1.02 - f, 1.7), (-1.12 - f, .6)], s.hc, head=True)
        if s.hair == 'bob': s.shape([(-1.02, -.4), (0, -1.12), (1.02, -.4), (1.2 - f, .35), (1.08 - f, .98), (0, 1.05), (-1.08 - f, .98), (-1.2 - f, .35)], s.hc, head=True)
        if s.hair == 'tail': s.shape([(-.7 * d, -.7), (-1.35 * d, -.75), (-1.75 * d, 0), (-1.6 * d, 1.05), (-1.3 * d, 1.2), (-1.2 * d, .3), (-.8 * d, -.2)], s.hc, head=True)
        if s.hair == 'plait':
            for e in (-1, 1):
                for i, (px, py) in enumerate(((1.02, .45), (1.12, .8), (1.16, 1.15), (1.14, 1.46))): s.a.P(s.face(ell(e * px, py, .25 - .025 * i, .24)), s.hc, line=s.lw * .7)
                s.a.P(s.face(ell(e * 1.13, 1.62, .13)), 'red', line=s.lw * .6)

    def head(s):
        a, f = s.a, s.look; lw = s.lw; F = s.face; d = s.d
        if s.away:
            s.shape([(-.92, -.3), (0, -1.06), (.92, -.3), (.9, .5), (.5, .98), (-.5, .98), (-.9, .5)], s.skin, head=True)
            for e in (-1, 1): a.P(F(ell(e * .94, .1, .14, .22)), s.skin, line=lw)
            lo = dict(long=2.1, bob=.95, tail=.7, bun=.62, short=.55, bald=.5, plait=.7).get(s.hair, .55)
            s.shape([(-1.0, -.2), (-.72, -.86), (0, -1.12), (.72, -.86), (1.0, -.2), (1.04, lo * .6), (.7, lo), (0, lo * 1.05), (-.7, lo), (-1.04, lo * .6)], s.hc, head=True)
            if s.hair == 'tail': s.shape([(-.2, -.2), (.2, -.2), (.38, .8), (.1, 1.7), (-.1, 1.7), (-.38, .8)], s.hc, head=True)
            if s.hair == 'bun': a.P(F(ell(0, -.75, .46, .4)), s.hc, line=lw)
            return s.dohat()
        ears = [e for e in (-1, 1) if e * f < .55]
        for e in ears: a.P(F(ell(e * (.93 - .1 * max(0, -e * f)) - f * .3 * (e * f < 0), .12, .15, .22)), s.skin, line=lw, tone=.7)
        s.shape([(-.88, -.35), (0, -1.0), (.88, -.35), (.9, .2), (.66 + .05 * f, .72), (.18 + .16 * f, .98), (-.18 + .16 * f, .98), (-.66 + .05 * f, .72), (-.9, .2)], s.skin, mix('skin', '#d98c66', .38), head=True, tone=.38)
        s.features(); s.hair_front()
        if s.scarf: c = s.ch; s.shape([c + (-5.5, 3.6), c + (0, 1), c + (5.5, 3.6), c + (6, .4), c + (0, -3), c + (-6, .4)], s.scarf); s.shape([c + (2.5, 0), c + (5.5, 0), c + (7, -11), c + (3, -11.5)], s.scarf, smooth=False)
        s.dohat()

    def features(s):
        a, F, f, lw = s.a, s.face, s.look, s.lw; md = s.mood; big = s.u > 13; ink = '#33241f'
        cx = f * .36; ex = .37 * (1 - .22 * abs(f)); ey = .1
        blush = dict(sick=.12, cold=.5, angry=.62, love=.65, hot=.75, shy=.7).get(md, .4)
        for e in (-1, 1): a.glaze(F(ell(cx + e * ex * 1.45, .44, .2, .14)), '#e8806f', blush, soft=.07 * s.R)
        closed = dict(happy='^', laugh='^', love='^', sleep='u', calmshut='u', relief='u', sick='-', yum='^', cry='u', pain='x', cold='-').get(md)
        for i, e in enumerate((-1, 1)):
            x = cx + e * ex; sx = 1 - .18 * (e * f > 0) * abs(f)
            if md == 'wink' and e > 0: k = '^'
            else: k = closed
            W_ = .15 * sx
            if k == '^': a.pen(F([(x - W_, ey + .05), (x, ey - .1), (x + W_, ey + .05)]), lw * 1.5, ink, .95)
            elif k == 'u':
                a.pen(F([(x - W_, ey - .02), (x, ey + .09), (x + W_, ey - .02)]), lw * 1.5, ink, .95)
                if big: [a.pen(F([(x + t * W_, ey + .05), (x + t * W_ * 1.5, ey + .14)]), lw, ink) for t in (-.7, 0, .7)]
            elif k == '-': a.pen(F([(x - W_, ey), (x, ey + .025), (x + W_, ey)]), lw * 1.5, ink, .95)
            elif k == 'x': a.pen(F([(x - e * -W_, ey - .08), (x - e * W_ * .8, ey), (x - e * -W_, ey + .08)]), lw * 1.5, ink, .95, smooth=False)
            else:
                r = dict(surprise=1.35, scared=1.3).get(md, 1.0); up = dict(think=-.05, up=-.06).get(md, 0)
                if big or md in ('surprise', 'scared'):
                    a.P(F(ell(x, ey, .155 * sx * r, .13 * r)), 'white', '#dfe3e3', line=lw * .8, lc=ink); a.P(F(ell(x + f * .04, ey + up + .01, .088 * sx, .105)), '#5a3b2b', '#24181a', line=0)
                    a.pen(F([(x - .17 * sx * r, ey - .02), (x, ey - .15 * r), (x + .17 * sx * r, ey - .02)]), lw * 1.7, ink, .95)
                else: a.P(F(ell(x, ey + up, .08 * sx, .115)), '#3a2724', ink, line=0)
                a.P(F(ell(x + .03, ey - .04 + up, .03, .035)), 'white', line=0, edge=0, wob=0)
            b = dict(angry=.13, sad=-.1, cry=-.12, worry=-.12, scared=-.13, pain=.1, sick=-.08, cold=-.08).get(md, 0); hi = dict(surprise=.1, scared=.07, laugh=.05, think=.05 * (e > 0)).get(md, 0) + (.03 if md == 'angry' else 0) * -1
            y = ey - .27 - hi; bw = .17 * sx; a.pen(F([(x - bw, y + e * b * .8 + .02), (x, y - .035), (x + bw, y - e * b * .8 + .02)]), lw * (1.7 if s.kind in ('man', 'grandpa', 'boy') else 1.25), s.hc if s.hc != 'hair' else ink, .85)
        nx = cx + f * .1; a.pen(F([(nx + .02, ey + .16), (nx + .06 * s.d, ey + .27), (nx - .03, ey + .29)]), lw * .9, '#a5603f', .8)
        mx, my = cx + f * .03, .56; m = lambda *P: F([(mx + p, my + q) for p, q in P]); red = '#b9483c'
        if md in ('laugh', 'happy', 'yum', 'sing', 'love', 'talk', 'shout'):
            w, h = dict(laugh=(.27, .25), happy=(.2, .16), yum=(.2, .14), sing=(.13, .22), love=(.2, .14), talk=(.12, .12), shout=(.2, .27))[md]
            a.P(m((-w, -.04), (-w * .5, -.025), (0, -.015), (w * .5, -.025), (w, -.04), (w * .8, h * .55), (w * .35, h), (-w * .35, h), (-w * .8, h * .55)), '#8f3230', '#6d2427', line=lw)
            if big or md == 'yum': a.P(F(ell(mx + (.08 if md == 'yum' else 0), my + h * .8, w * .5, h * .28)), 'rose', line=0)
        elif md in ('sad', 'worry', 'angry', 'pain', 'cry', 'cold'): a.pen(m((-.14, .06), (0, -.02), (.14, .06)), lw * 1.5, red, .95)
        elif md in ('surprise', 'scared'): a.P(F(ell(mx, my + .04, .085, .12)), '#8f3230', line=lw)
        elif md in ('think', 'sick', 'tired'): a.pen(m((-.1, .02), (0, 0), (.1, .02 if md == 'sick' else -.02)), lw * 1.5, red, .95)
        elif md == 'sleep': a.pen(m((-.07, 0), (0, .03), (.07, 0)), lw * 1.4, red, .95)
        else: a.pen(m((-.16, -.03), (-.07, .035), (.07, .035), (.16, -.03)), lw * 1.5, red, .95)
        if big and md in ('calm', 'think', 'sad', 'worry'): a.pen(m((-.05, .13), (.05, .13)), lw, '#c98a72', .6)
        if md == 'cry':
            for e in (-1, 1): a.S(F([(cx + e * ex * 1.15, .25), (cx + e * ex * 1.15 + .07, .45), (cx + e * ex * 1.15, .54), (cx + e * ex * 1.15 - .07, .45)]), '#a8d0e2', '#6fa9c8', line=lw * .7)
        if s.glasses:
            for e in (-1, 1): a.pen(F(ell(cx + e * ex * 1.02, ey + .02, .24, .22, 0, 0, 375)), lw * 1.3, 'ink', .9)
            a.pen(F([(cx - .13, ey), (cx + .13, ey)]), lw * 1.3)
        if s.kind[:5] == 'grand':
            for e in (-1, 1): a.pen(F([(cx + e * .27, .38), (cx + e * .34, .56)]), lw * .8, '#a5603f', .55); a.pen(F([(cx + e * .22, -.42), (cx, -.45)]), lw * .7, '#a5603f', .4)
        if s.hair == 'bald': s.shape([(mx - .3, .4), (mx, .46), (mx + .3, .4), (mx + .2, .55), (mx, .52), (mx - .2, .55)], '#e4e3de', head=True, line=lw * .6); s.shape([(mx - .22, .82), (mx + .22, .82), (mx + .14, 1.2), (mx, 1.42), (mx - .14, 1.2)], '#e4e3de', head=True, line=lw * .7)

    def hair_front(s):
        f, d = s.look, s.d; hc = s.hc; o = f * .2
        if s.hair == 'bald':
            for e in (-1, 1): s.shape([(e * .95, -.3), (e * 1.05, 0), (e * .98, .3), (e * .84, .1), (e * .82, -.2)], hc, head=True, line=s.lw * .7)
            return
        if s.hair in ('short',):
            P = [(-1.0, .12), (-1.06, -.35), (-.75, -.95), (0, -1.2), (.75, -.95), (1.06, -.35), (1.0, .12), (.86, -.02), (.8 + o * .3, -.34), (.4 + o, -.5), (.05 + o, -.42), (-.4 + o, -.56), (-.8 + o * .3, -.32), (-.86, -.02)]
        elif s.hair == 'bun': P = [(-.98, .06), (-1.02, -.4), (-.7, -.95), (0, -1.16), (.7, -.95), (1.02, -.4), (.98, .06), (.84, -.22), (.45 + o, -.58), (o, -.72), (-.45 + o, -.58), (-.84, -.22)]
        else: P = [(-1.0, .5), (-1.07, -.3), (-.75, -.95), (0, -1.18), (.75, -.95), (1.07, -.3), (1.0, .5), (.88, .1), (.72 + o * .5, -.3), (.2 + o, -.42), (-.1 + o, -.6), (-.35 + o, -.4), (-.74 + o * .5, -.28), (-.88, .1)]
        if s.hair == 'bun': s.a.P(s.face(ell(-.1 * d, -1.28, .4, .34)), hc, line=s.lw)
        s.shape(P, hc, head=True); lt = mix(hc, 'white', .3)
        for t in (-.5, -.1, .35): s.a.pen(s.face([(t * .5, -1.05), (t * 1.1, -.8), (t * 1.4 + o * .4, -.6)]), s.lw, lt, .5)

    def dohat(s):
        h, a, F = s.hat, s.a, s.face
        if not h: return
        if h == 'non':
            P = np.vstack([[(0, -2.15)], np.stack([np.linspace(1.85, -1.85, 24), -.42 + .22 * np.cos(np.linspace(-np.pi / 2, np.pi / 2, 24))], 1)])
            a.P(F(P), '#ecd9a6', '#bd9250', line=s.lw * 1.2, d=(.8, .4), tone=.35)
            for k in (.3, .5, .7, .87): a.pen(F([(-1.85 * k, -2.15 + 1.73 * k), (0, -2.15 + 1.94 * k), (1.85 * k, -2.15 + 1.73 * k)]), s.lw * .7, '#94703c', .5)
            for t in (-.6, -.2, .25, .65): a.pen(F([(0, -2.1), (1.8 * t, -.3 - .08 * abs(t))]), s.lw * .5, '#94703c', .35)
        if h == 'cap': s.shape([(-1.0, -.35), (-.8, -1.05), (0, -1.32), (.8, -1.05), (1.0, -.35), (0, -.55)], 'blue', head=True); s.shape([(.1 * s.d, -.5), (.9 * s.d, -.5), (1.6 * s.d, -.3), (.9 * s.d, -.28)], 'navy', head=True)
        if h == 'helmet': s.shape([(-1.1, -.12), (-1.02, -.85), (0, -1.42), (1.02, -.85), (1.1, -.12), (0, -.36)], 'red', head=True); a.pen(F([(-.95, -.1), (-.7, .7), (0, 1.02)]), s.lw * 1.4, 'ink', .7)
        if h == 'chef': s.shape([(-.85, -.5), (-.95, -1.15), (-1.15, -1.6), (-.6, -2.0), (0, -1.95), (.6, -2.0), (1.15, -1.6), (.95, -1.15), (.85, -.5), (0, -.65)], 'white', '#c9d0d3', head=True); a.pen(F([(-.9, -.95), (0, -1.08), (.9, -.95)]), s.lw, 'grey', .7)
        if h == 'straw': a.P(F(ell(0, -.55, 1.75, .36)), 'straw', line=s.lw); s.shape([(-.85, -.6), (-.7, -1.3), (0, -1.45), (.7, -1.3), (.85, -.6), (0, -.45)], 'straw', head=True); s.shape([(-.86, -.6), (0, -.45), (.86, -.6), (.8, -.85), (0, -.7), (-.8, -.85)], 'red', head=True)
        if h == 'party': s.shape([(-.55, -.85), (.05, -2.2), (.6, -.85), (0, -.72)], 'gold', 'orange', head=True, smooth=False); a.P(F(ell(.05, -2.2, .18)), 'red', line=s.lw)
        if h == 'grad': s.shape([(-.9, -.55), (.9, -.55), (.8, -.95), (-.8, -.95)], 'navy', head=True, smooth=False); s.shape([(-1.4, -1.02), (0, -1.38), (1.4, -1.02), (0, -.68)], 'navy', head=True, smooth=False); a.pen(F([(0, -1.02), (1.1, -.9), (1.15, -.3)]), s.lw * 1.6, 'gold')


class People(Art):
    def who(self, kind, x, y, h, **k): return Person(self, x, y, h, kind, **k)
    def man(self, x, y, h, **k): return Person(self, x, y, h, 'man', **{'top': 'blue', 'bottom': '#5d5a57', **k})
    def woman(self, x, y, h, **k): return Person(self, x, y, h, 'woman', **{'top': 'red', 'bottom': 'navy', **k})
    def boy(self, x, y, h, **k): return Person(self, x, y, h, 'boy', **{'top': 'gold', 'bottom': 'navy', 'sleeve': .7, **k})
    def girl(self, x, y, h, **k): return Person(self, x, y, h, 'girl', **{'top': 'rose', 'dress': 'short', 'sleeve': .7, **k})
    def grandpa(self, x, y, h, **k): return Person(self, x, y, h, 'grandpa', **{'top': 'brown', 'bottom': '#6b6660', **k})
    def grandma(self, x, y, h, **k): return Person(self, x, y, h, 'grandma', **{'top': 'plum', 'bottom': 'ink', **k})
    def bust(self, kind='woman', x=450, y=560, r=215, mood='calm', **k):
        """head and shoulders: head centred on (x, y) with radius r"""
        hr, hc = {k_: (v[3], v[2]) for k_, v in SHAPES.items()}[kind]; u = r / hr; return self.who(kind, x, y + hc * u, u * 100, mood=mood, legs=False, **k)

    def hand(self, x, y, s, pose='open', rot=0, flip=1, c='skin', cuff=None):
        """one big hand, s = palm width; fingers point up before turning"""
        T_ = lambda P: turn_(np.asarray(P, float) * (flip, 1) * s + (x, y), x, y, rot); lw = 2.6; polys = []
        F = dict(open=[(-.42, -.5, -14, 1.0), (-.15, -.62, -4, 1.18), (.13, -.62, 5, 1.12), (.4, -.5, 15, .9)], stop=[(-.38, -.5, -3, 1.0), (-.13, -.6, -1, 1.15), (.12, -.6, 1, 1.1), (.37, -.5, 4, .9)],
                 point=[(-.36, -.5, -2, 1.2), (-.1, -.55, 0, .34), (.14, -.55, 0, .32), (.37, -.48, 0, .3)], fist=[(-.36, -.45, 0, .3), (-.12, -.5, 0, .33), (.13, -.5, 0, .32), (.37, -.45, 0, .3)],
                 ok=[(-.3, -.5, 28, .62), (-.1, -.6, -4, 1.1), (.14, -.6, 6, 1.1), (.4, -.5, 16, .9)], two=[(-.34, -.5, -12, 1.15), (-.08, -.58, 8, 1.2), (.16, -.52, 0, .32), (.37, -.46, 0, .3)])[pose]
        polys.append(sm([(-.52, -.5), (0, -.62), (.52, -.45), (.52, .1), (.34, .62), (-.3, .62), (-.52, .2)]) )
        polys.append(tube([(-.28, .62), (0, .6), (.3, .62), (.3, 1.4), (0, 1.4), (-.3, 1.4)][1:2] + [(0, 1.5)], .62, .66, smooth=False))
        for fx, fy, an, L in F: a = np.radians(an); polys.append(tube([(fx, fy + .15), (fx + np.sin(a) * L * .5, fy - np.cos(a) * L * .5), (fx + np.sin(a) * L, fy - np.cos(a) * L)], .255, .215))
        polys.append(tube([(-.35, .3), (-.72, -.02), (-.9, -.4)], .32, .24) if pose in ('open', 'stop', 'ok') else tube([(-.42, .25), (-.3, -.1), (.08, -.2)], .3, .24))
        polys = [T_(p) for p in polys]; self.union(polys if pose in ('open', 'stop', 'ok') else polys[:-1], c, lw=lw)
        if pose not in ('open', 'stop', 'ok'): self.P(polys[-1], c, line=lw, tone=.4)
        else: self.pen(T_([(-.3, .35), (-.05, 0), (.3, -.15)]), 2.4, '#b9704f', .5); self.pen(T_([(-.38, -.12), (0, -.05), (.36, -.3)]), 2.4, '#b9704f', .4)
        if cuff: self.P(T_([(-.44, 1.15), (.44, 1.15), (.52, 2.6), (-.52, 2.6)]), cuff, line=lw)
        return T_
    def union(self, polys, c, c2=None, lw=2.4, **k):
        """several shapes painted as one, with one outline round them all"""
        for p in polys: self.outline(np.asarray(p), lw * 2.3, mix(c, '#1e2226', .7), .85)
        m, sl = self._mask(polys, .6); lo, hi = np.min([np.min(p, 0) for p in polys], 0), np.max([np.max(p, 0) for p in polys], 0)
        yy = np.arange(sl[0].start, sl[0].stop)[:, None]; xx = np.arange(sl[1].start, sl[1].stop)[None]; n1 = self._n(90, 3, sl)
        t = np.clip(((xx - lo[0]) / (hi[0] - lo[0]) * .5 + (yy - lo[1]) / (hi[1] - lo[1]) * .8) / 1.3 + (n1 - .5) * .9, 0, 1)[..., None]
        c1 = rgb(c); dk = rgb(c2) if c2 is not None else mix(mix(c, '#39455c', .24), c, .3); from brush import tooth
        col = (c1 * (1 - t) + dk * t) * (1 - .022 * tooth()[sl])[..., None]; self.C[sl] += (col - self.C[sl]) * m[..., None]


def turn_(P, cx, cy, deg):
    from brush import turn
    return turn(P, cx, cy, deg)
