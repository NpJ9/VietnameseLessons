"""Beasts, buildings and costumes for the folk tales. Each takes the painter first; x is the middle, y the ground, s the length, d the way it faces."""
import numpy as np
from brush import ell, rr, sm, tube, turn, mix, W, H, spline
from things import A

INK = 'ink'
def _eye(a, f, x, y, s, r=.018): a.E(*f((x, y))[0], s * r + 1, s * r * 1.15 + 1, INK, line=0); a.E(*f((x + .006, y - .008))[0], s * r * .35, s * r * .35, 'white', line=0, edge=0, wob=0)

# ---------- beasts ----------
def _cathead(a, f, s, hx, hy, c, stripes, mood, lt='#fbeed6'):
    g = lambda *P: f(*[(hx + p, hy + q) for p, q in P])
    for e in (-1, 1): a.E(*g((e * .15, -.15))[0], s * .065, s * .065, c); a.E(*g((e * .15, -.145))[0], s * .032, s * .032, lt, line=0)
    a.S(g((-.22, 0), (-.17, -.15), (0, -.2), (.17, -.15), (.22, 0), (.19, .12), (0, .19), (-.19, .12)), c)
    a.S(g((-.13, .06), (0, .02), (.13, .06), (.12, .15), (0, .185), (-.12, .15)), lt, line=0)
    if stripes:
        for e in (-1, 1): [a.pen(g((e * .21, k), (e * .13, k + .015)), s * .018 + 1, INK, .9) for k in (-.03, .035, .1)]
        a.pen(g((-.05, -.135), (.05, -.135)), s * .016 + 1, INK, .9); a.pen(g((-.035, -.1), (.035, -.1)), s * .015 + 1, INK, .9); a.pen(g((0, -.17), (0, -.075)), s * .015 + 1, INK, .9)
    for e in (-1, 1):
        if mood == 'happy': a.pen(g((e * .085 - .03, -.01), (e * .085, -.035), (e * .085 + .03, -.01)), s * .012 + 1.5, INK)
        else: a.E(*g((e * .085, -.015))[0], s * .026, s * .03, 'white', line=1.4); a.E(*g((e * .085, -.012))[0], s * .014, s * .02, INK, line=0)
        if mood in ('angry', 'scared'): b = .03 if mood == 'angry' else -.025; a.pen(g((e * .13, -.07 - b), (e * .045, -.07 + b * .3)), s * .013 + 1.5, INK)
    a.S(g((-.03, .055), (.03, .055), (0, .085)), '#8a4a3f', line=1)
    if mood == 'scared': a.E(*g((0, .13))[0], s * .035, s * .035, '#8f3230', line=1.6)
    else: a.pen(g((-.05, .105), (-.025, .12), (0, .09), (.025, .12), (.05, .105)), s * .01 + 1.2, INK)
    [a.pen(g((e * .09, .1 + k), (e * .24, .08 + k * 2)), 1.8, INK, .5) for e in (-1, 1) for k in (0, .025)]

def tiger(a, x, y, s, d=1, stripes=True, pose='stand', mood='calm', c='#e6a03f'):
    f = a.q(x, y, s, 0, d); tail = lambda *P: (a.pen(f(*P), s * .065, c, .98), [a.pen([p + (-s * .03, 0), p + (s * .03, 0)], s * .02, INK, .9) for p in spline(np.asarray(f(*P)), 6)[6::5]] if stripes else None)
    if pose == 'sit':
        tail((-.22, -.08), (-.44, -.06), (-.54, -.22), (-.46, -.36)); a.S(f((-.28, 0), (-.32, -.24), (-.18, -.5), (.12, -.52), (.24, -.24), (.24, 0)), c); a.S(f((-.03, -.48), (.12, -.44), (.15, -.18), (.0, -.12)), '#fbeed6', line=0)
        [a.S(f((k - .06, 0), (k - .05, -.18), (k + .06, -.18), (k + .09, 0)), c) for k in (.0, .16)]
        if stripes: [a.pen(f((-.3 + i * .015, -.12 - i * .09), (-.17 + i * .012, -.14 - i * .085)), s * .022, INK, .88) for i in range(5)]
        return _cathead(a, f, s, .02, -.66, c, stripes, mood)
    tail((-.42, -.44), (-.6, -.46), (-.66, -.66), (-.56, -.78))
    for k, o in ((-.34, -.05), (.2, .06)): a.T(f((k, -.3), (k + o, 0)), s * .1, s * .08, mix(c, 'brown', .2), smooth=False)
    a.S(f((-.46, -.42), (-.32, -.54), (.05, -.52), (.3, -.54), (.34, -.34), (.1, -.24), (-.2, -.24), (-.42, -.28)), c); a.S(f((-.25, -.27), (.05, -.29), (.22, -.27), (.05, -.235)), '#fbeed6', line=0)
    for k, o in ((-.26, .06), (.28, -.02)): a.T(f((k, -.32), (k + o, 0)), s * .11, s * .09, c, smooth=False); a.E(*f((k + o + .02, -.015))[0], s * .055, s * .03, c)
    if stripes: [a.pen(f((k, -.52 + .015 * abs(k * 4)), (k + .02, -.44), (k - .005, -.37)), s * .024, INK, .88) for k in (-.34, -.24, -.14, -.04, .06, .15)]; [a.pen(f((k - .035, v), (k + .035, v)), s * .016, INK, .8) for k, v in ((-.23, -.2), (-.21, -.13), (.27, -.2), (.265, -.13))]
    _cathead(a, f, s, .38, -.6, c, stripes, mood)

def buffalo(a, x, y, s, d=1, mood='calm', c='#6d7276'):
    f = a.q(x, y, s, 0, d); dk = mix(c, 'ink', .3)
    a.pen(f((-.44, -.6), (-.52, -.42), (-.48, -.24)), s * .025, c, .95); [a.P(tube(f((k, -.35), (k, 0)), s * .085, s * .07, smooth=False), dk if i < 2 else c) for i, k in enumerate((-.24, .24, -.33, .14))]; [a.E(*f((k, -.015))[0], s * .045, s * .025, 'ink') for k in (-.24, .24, -.33, .14)]
    a.S(f((-.46, -.52), (-.32, -.68), (.0, -.67), (.3, -.74), (.4, -.52), (.2, -.27), (-.24, -.25), (-.44, -.34)), c); a.S(f((.26, -.72), (.12, -.7), (.18, -.6), (.3, -.64)), dk)
    a.S(f((.26, -.78), (.4, -.85), (.52, -.78), (.62, -.54), (.55, -.44), (.42, -.47), (.3, -.6)), c); a.S(f((.46, -.56), (.57, -.61), (.65, -.52), (.57, -.43), (.46, -.46)), mix(c, 'white', .3))
    [a.P(f(*sm(np.array(P), 6).tolist()), '#d8cba8', '#8a7a5a') for P in ([(.33, -.8), (.2, -.92), (-.02, -.93), (.18, -.99), (.38, -.87)], [(.44, -.83), (.6, -.94), (.8, -.88), (.64, -1.02), (.42, -.89)])]
    if mood == 'laugh': a.pen(f((.4, -.7), (.43, -.735), (.46, -.7)), s * .014 + 1.5, INK); a.S(f((.5, -.48), (.61, -.5), (.57, -.36), (.49, -.4)), '#8f3230'); [a.P(f((k, -.49), (k + .025, -.492), (k + .024, -.46), (k + .002, -.46)), 'white', line=1) for k in (.52, .55)]
    else: _eye(a, f, .43, -.7, s)
    a.E(*f((.6, -.53))[0], s * .012, s * .01, INK, line=0)

def horse(a, x, y, s, d=1, c='#b98254', mane='#4a3a33', saddle='red', run=False, fire=False):
    f = a.q(x, y, s, 0, d); dk = mix(c, 'ink', .22); far, near = (((-.3, -.52, .0), (.24, .5, -.06)), ((-.34, -.5, -.02), (.2, .42, -.1))) if run else (((-.26, -.28, 0), (.27, .28, 0)), ((-.34, -.36, 0), (.17, .16, 0)))
    leg = lambda k, e, u, col: (a.T(f((k, -.45), ((k + e) / 2 + (.05 if run else .02), -.24), (e, u - .03)), s * .085, s * .045, col), a.E(*f((e + .01, u - .02))[0], s * .035, s * .025, 'ink'))
    a.S(f((-.38, -.62), (-.54, -.66 if run else -.56), (-.68, -.5 if run else -.3), (-.62, -.34 if run else -.12), (-.52, -.44 if run else -.32), (-.4, -.52)), mane)
    [leg(*q, dk) for q in far]; a.S(f((-.43, -.56), (-.28, -.68), (.05, -.63), (.26, -.7), (.34, -.52), (.2, -.38), (-.2, -.37), (-.42, -.42)), c); [leg(*q, c) for q in near]
    a.S(f((.13, -.62), (.25, -.84), (.36, -1.0), (.47, -1.04), (.6, -.93), (.73, -.79), (.71, -.7), (.6, -.72), (.49, -.78), (.42, -.64), (.33, -.48)), c); a.S(f((.08, -.64), (.15, -.86), (.3, -1.04), (.42, -1.08), (.36, -.96), (.26, -.8), (.2, -.62)), mane); a.S(f((.4, -1.02), (.41, -1.14), (.48, -1.03)), c)
    a.pen(f((.62, -.92), (.56, -.76)), s * .014 + 1, 'red', .9); a.pen(f((.57, -.8), (.3, -.7), (.1, -.72)), s * .012 + 1, 'red', .85); _eye(a, f, .53, -.92, s); a.E(*f((.69, -.77))[0], s * .012, s * .01, INK, line=0)
    if saddle: a.S(f((-.2, -.68), (.0, -.67), (.05, -.66), (.05, -.5), (-.08, -.46), (-.21, -.5)), saddle); a.pen(f((-.2, -.52), (-.08, -.48), (.05, -.52)), s * .015, 'gold')
    if fire: [a.S(f(*[(.72 + u * k, -.74 + v * k) for u, v in ((0, -.02), (.2, -.16), (.5, -.12), (.42, 0), (.62, .1), (.34, .1), (.4, .24), (.12, .1))]), c1, c2) for k, c1, c2 in ((1, 'orange', 'red'), (.6, 'yellow', 'orange'))]
    return f((-.08, -.68))[0]

def elephant(a, x, y, s, d=1, c='#98a0a5'):
    f = a.q(x, y, s, 0, d); dk = mix(c, 'ink', .25); a.pen(f((-.4, -.58), (-.5, -.4), (-.47, -.24)), s * .022, c)
    [a.T(f((k, -.38), (k, -.02)), s * .15, s * .135, col, smooth=False) for k, col in ((-.16, dk), (.26, dk), (-.3, c), (.12, c))]; [a.E(*f((k + o, -.03))[0], s * .018, s * .014, 'cream', line=1) for k in (-.3, .12) for o in (-.03, .01, .05)]
    a.S(f((-.42, -.42), (-.4, -.66), (-.14, -.79), (.18, -.75), (.36, -.6), (.32, -.32), (-.08, -.26), (-.38, -.3)), c); a.T(f((.52, -.7), (.64, -.5), (.63, -.25), (.72, -.13), (.8, -.2)), s * .15, s * .055, c)
    a.S(f((.2, -.78), (.36, -.92), (.54, -.84), (.62, -.64), (.52, -.5), (.36, -.46), (.22, -.56)), c); a.S(f((.5, -.55), (.62, -.45), (.78, -.46), (.62, -.39), (.47, -.48)), 'cream'); a.S(f((.24, -.84), (.06, -.8), (.02, -.6), (.12, -.44), (.26, -.5), (.32, -.68)), mix(c, 'rose', .15)); _eye(a, f, .46, -.72, s, .014)
    a.S(f((-.26, -.78), (.02, -.8), (.06, -.5), (-.26, -.48)), 'red'); a.pen(f((-.25, -.52), (.05, -.54)), s * .02, 'gold')

def dragon(a, path, w, c='#3f8b73', c2='#1f5a53', head=1.0, d=1, rot=0, fire=0, belly='#e8cf8a', legs=()):
    """a long body along path (tail first), with the head at the end"""
    P = spline(np.asarray(path, float), 16); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.stack([-T[:, 1], T[:, 0]], 1) * d
    k = np.linspace(0, 1, n); hw = (np.interp(k, [0, .12, .5, .9, 1], [.06, .4, .5, .4, .36]) * w)[:, None]
    for i in range(6, n - 6, 7): p = P[i] - N[i] * hw[i]; a.S([p - T[i] * w * .2, p - N[i] * w * .34 - T[i] * w * .12, p + T[i] * w * .2], 'gold', 'orange', line=1.6)
    e = P[0]; a.S([e + T[0] * w * .3, e - T[0] * w * .5 - N[0] * w * .4, e - T[0] * w * .25, e - T[0] * w * .8, e - T[0] * w * .2 + N[0] * w * .1, e - T[0] * w * .4 + N[0] * w * .5], 'gold', 'orange')
    for i, side in legs: i = int(i * n); p = P[i] + N[i] * hw[i] * .6; q = p + N[i] * w * .55 * side + T[i] * w * .2; a.T([p, q], w * .3, w * .2, c, c2, smooth=False); [a.pen([q, q + N[i] * w * .2 * side + T[i] * w * v], w * .08, 'gold') for v in (-.15, .05, .25)]
    a.P(np.vstack([P + N * hw, (P - N * hw)[::-1]]), c, c2, line=2.4); a.P(np.vstack([P + N * hw * .96, (P + N * hw * .45)[::-1]]), belly, mix(belly, 'orange', .4), line=0, s=.9)
    for i in range(4, n - 3, 3):
        for v in ((-.6, -.05) if i % 2 else (-.3, .2)): p = P[i] + N[i] * hw[i] * v; a.pen([p - T[i] * w * .07 - N[i] * w * .07, p + T[i] * w * .05, p - T[i] * w * .07 + N[i] * w * .07], w * .022 + .6, c2, .65)
    x, y = P[-1]; s = w * 1.7 * head; f = a.q(x, y, s, rot, d)
    if fire: [a.S(f(*[(.62 + u * q * fire, .1 + v * q * fire) for u, v in ((0, -.05), (.5, -.36), (1.0, -.3), (1.5, -.42), (1.3, -.1), (1.7, .08), (1.15, .2), (1.25, .42), (.6, .25))]), c1, c3) for q, c1, c3 in ((1, 'orange', 'red'), (.66, 'yellow', 'orange'), (.35, '#fff3c4', 'yellow'))]
    [a.S(f((-.2, -.2), (-.5, -.52 + v), (-.85, -.5 + v * 1.6), (-.55, -.3 + v), (-.3, .02)), 'gold', 'orange') for v in (-.1, .2, .5)]; [a.P(tube(f((-.08, -.34), (-.2, -.7), (-.45 - o, -.88), (-.6 - o, -.82)), s * .1, s * .03), 'cream', 'sand') for o in (0, .1)]
    a.S(f((-.3, .16), (.15, .1), (.52, .2), (.56, .3), (.3, .36), (-.1, .36), (-.34, .3)), c, c2); a.S(f((-.05, .1), (.25, .06), (.5, .14), (.45, .24), (.1, .26)), '#a8352c', line=1.4); [a.P(f((u, .06), (u + .06, .06), (u + .03, .17)), 'white', line=1.2) for u in (.2, .34, .5)]
    a.S(f((-.42, .16), (-.4, -.2), (-.14, -.42), (.12, -.34), (.26, -.2), (.5, -.24), (.68, -.1), (.66, .06), (.3, .08), (-.05, .14)), c, c2); a.E(*f((.06, -.2))[0], s * .09, s * .1, 'white'); a.E(*f((.09, -.19))[0], s * .045, s * .06, INK, line=0); a.pen(f((-.06, -.32), (.08, -.35), (.2, -.26)), s * .05, c2); a.E(*f((.6, -.1))[0], s * .03, s * .025, INK, line=0)
    [a.pen(f((.6, .02), (.8, -.05 + v), (.95, .15 + v), (1.1, .05 + v)), s * .025 + 1, 'gold', .95) for v in (-.12, .12)] if not fire else None

def turtle(a, x, y, s, d=1, c='#d9a441', c2='#9a6a24'):
    f = a.q(x, y, s, 0, d); sk = '#b9b06a'
    a.S(f((-.4, -.12), (-.56, -.06), (-.6, .0), (-.4, -.02)), sk); a.S(f((.26, -.2), (.42, -.34), (.56, -.44), (.7, -.4), (.73, -.28), (.62, -.2), (.48, -.16), (.34, -.08)), sk); [a.S(f((k - .1, -.14), (k + .08, -.14), (k + .14 * e, .06), (k - .06 + .1 * e, .08)), sk) for k, e in ((-.24, -1), (.24, 1))]
    a.S(f((-.46, -.12), (-.4, -.34), (-.2, -.5), (.04, -.53), (.26, -.42), (.4, -.22), (.42, -.1), (0, -.04)), c, c2); a.S(f((-.48, -.14), (0, -.08), (.44, -.13), (.4, -.04), (0, .01), (-.44, -.04)), mix(c, 'white', .3))
    [a.pen(f(*P), s * .012 + 1, c2, .8, smooth=False) for P in ([(-.3, -.4), (-.2, -.28), (-.28, -.13)], [(-.2, -.28), (.02, -.28), (.1, -.12)], [(.02, -.28), (.1, -.48)], [(-.1, -.5), (-.2, -.28)], [(.02, -.28), (.24, -.3), (.32, -.14)], [(-.2, -.28), (-.42, -.26)], [(-.08, -.1), (-.02, -.28)], [(.24, -.3), (.27, -.4)])]
    _eye(a, f, .62, -.34, s, .02); a.pen(f((.72, -.29), (.64, -.26), (.6, -.27)), s * .01 + 1.2)

def toad(a, x, y, s, c='#8f9a4e', mood='calm', arms=None):
    """facing us; arms = where each hand goes, in body units"""
    f = a.q(x, y, s); dk = mix(c, 'ink', .25)
    for e in (-1, 1): a.S(f((e * .3, -.32), (e * .56, -.26), (e * .6, -.06), (e * .4, 0), (e * .28, -.08)), dk); a.S(f((e * .3, 0), (e * .42, -.07), (e * .66, -.03), (e * .62, .03), (e * .34, .04)), c)
    a.S(f((-.36, -.02), (-.4, -.3), (-.3, -.58), (0, -.68), (.3, -.58), (.4, -.3), (.36, -.02), (0, .02)), c); a.S(f((-.24, -.02), (-.27, -.24), (0, -.36), (.27, -.24), (.24, -.02)), '#eee2b4', line=0)
    for e in (-1, 1):
        a.E(*f((e * .2, -.66))[0], s * .12, s * .12, c)
        if mood == 'happy': a.pen(f((e * .2 - .055, -.65), (e * .2, -.7), (e * .2 + .055, -.65)), s * .02 + 1.5, INK)
        else: a.E(*f((e * .2, -.67))[0], s * .08, s * .085, '#f6e7a0', line=1.8); a.E(*f((e * .19, -.665))[0], s * .035, s * .055, INK, line=0)
        if mood == 'brave': a.pen(f((e * .31, -.8), (e * .1, -.755)), s * .035, dk)
        hand = arms[e] if arms else (e * .22, -.02); a.T(f((e * .3, -.32), ((e * .3 + hand[0]) / 2 + e * .07, (-.32 + hand[1]) / 2), hand), s * .11, s * .085, c); [a.E(*f((hand[0] + u, hand[1] + .015))[0], s * .035, s * .025, c, line=1.6) for u in (-.05, 0, .05)]
    if mood == 'happy': a.S(f((-.2, -.5), (0, -.46), (.2, -.5), (.1, -.38), (-.1, -.38)), '#8f3230')
    else: a.pen(f((-.26, -.5), (-.12, -.46), (.12, -.46), (.26, -.5)), s * .018 + 1.5, INK)
    [a.E(*f((u, v))[0], s * r, s * r * .8, dk, line=1.2) for u, v, r in ((-.3, -.42, .025), (.32, -.36, .028), (-.34, -.28, .02), (.05, -.6, .022), (-.05, -.565, .016), (.29, -.47, .018))]; [a.E(*f((u, -.545))[0], s * .01, s * .009, INK, line=0) for u in (-.03, .03)]

def bear(a, x, y, s, c='#6d5444'):
    f = a.q(x, y, s); [a.S(f((e * .1, 0), (e * .14, -.16), (e * .34, -.14), (e * .36, 0)), c) for e in (-1, 1)]; a.S(f((-.3, -.06), (-.34, -.36), (-.16, -.58), (.16, -.58), (.34, -.36), (.3, -.06), (0, 0)), c); a.S(f((-.16, -.1), (-.17, -.32), (0, -.42), (.17, -.32), (.16, -.1)), mix(c, 'cream', .4), line=0); [a.T(f((e * .25, -.48), (e * .38, -.32), (e * .3, -.2)), s * .13, s * .11, c) for e in (-1, 1)]
    [a.E(*f((e * .19, -.9))[0], s * .08, s * .08, c) for e in (-1, 1)]; a.E(*f((0, -.74))[0], s * .25, s * .22, c); a.E(*f((0, -.68))[0], s * .11, s * .085, mix(c, 'cream', .5), line=1.4); a.E(*f((0, -.715))[0], s * .035, s * .025, INK, line=0); a.pen(f((-.04, -.65), (0, -.635), (.04, -.65)), 3); [_eye(a, f, e * .1, -.79, s) for e in (-1, 1)]
def bee(a, x, y, s, d=1):
    f = a.q(x, y, s, 0, d); [a.S(f((0, -.1), (-.24 + o, -.52), (.06 + o, -.56), (.12, -.12)), '#dfeceb', '#b7d2d6', s=.85) for o in (-.05, .15)]; a.S(f((-.42, .04), (-.25, -.17), (.1, -.18), (.24, 0), (.1, .19), (-.25, .17)), 'yellow', 'gold'); [a.pen(f((k, -.17), (k + .03, 0), (k, .17)), s * .07, INK) for k in (-.24, -.08, .08)]; a.E(*f((.3, 0))[0], s * .15, s * .15, 'yellow', 'gold'); _eye(a, f, .35, -.03, s, .03); [a.pen(f((.33, -.14), (.42, -.3 - o), (.5, -.3 - o)), 3) for o in (0, .06)]
def crab(a, x, y, s, c='#d0573c'):
    f = a.q(x, y, s); [a.pen(f((e * .24, -.12 - i * .04), (e * .44, -.2 - i * .05 + .06), (e * (.5 - i * .02), -.0 - i * .02)), s * .05, c) for e in (-1, 1) for i in range(3)]; [(a.T(f((e * .26, -.26), (e * .44, -.42), (e * .4, -.52)), s * .08, s * .08, c), a.S(f((e * .4, -.5), (e * .56, -.56), (e * .54, -.78), (e * .46, -.64), (e * .36, -.76), (e * .3, -.6)), c)) for e in (-1, 1)]; a.S(f((-.32, -.2), (-.2, -.36), (.2, -.36), (.32, -.2), (.2, -.05), (-.2, -.05)), c); [(a.pen(f((e * .09, -.34), (e * .1, -.46)), s * .025, c), a.E(*f((e * .1, -.48))[0], s * .05, s * .05, 'white', line=1.6), a.E(*f((e * .1, -.48))[0], s * .022, s * .025, INK, line=0)) for e in (-1, 1)]; a.pen(f((-.08, -.17), (0, -.14), (.08, -.17)), 3)
def bigbird(a, x, y, s, d=1, rot=0, c='#2f8a7a', wing='#1f6270', eagle=False):
    """a great bird in flight, wings raised"""
    f = a.q(x, y, s, rot, d); w2 = '#b98a4a' if eagle else 'gold'
    if not eagle: [a.S(f((-.26, .04), (-.6, .06 + v), (-.98, .0 + v * 2.2), (-.62, .12 + v), (-.24, .12)), cc, 'orange') for v, cc in ((-.08, 'gold'), (.06, 'red'), (.18, 'gold'))]
    else: a.S(f((-.24, 0), (-.58, -.05), (-.62, .14), (-.24, .13)), wing)
    def pinions(ox, col, spread):
        for i, (t, L) in enumerate(zip(np.radians(np.linspace(*spread, 7)), (.5, .62, .7, .74, .74, .68, .56))):
            e = (ox + np.cos(t) * L, -.02 + np.sin(t) * L); m = (ox + np.cos(t + .16) * L * .6, -.02 + np.sin(t + .16) * L * .6); n = np.array([-np.sin(t), np.cos(t)]) * .06
            a.S(f((ox, 0), (m[0] - n[0], m[1] - n[1]), e, (m[0] + n[0], m[1] + n[1])), mix(col, w2, .3) if i % 2 else col)
        a.S(f((ox + .1, .02), (ox + .06, -.24), (ox - .08, -.34), (ox - .22, -.22), (ox - .2, .04)), mix(col, w2, .45))
    pinions(.12, mix(wing, INK, .25), (-140, -72))
    a.S(f((-.34, .05), (-.1, -.12), (.18, -.14), (.32, -.24), (.46, -.2), (.5, -.08), (.34, .06), (.06, .18), (-.2, .15)), c)
    pinions(.02, wing, (-172, -96))
    a.S(f((.46, -.2), (.6, -.13), (.58, -.05), (.46, -.09)), 'gold', 'orange'); _eye(a, f, .4, -.14, s, .02)
    if eagle: a.pen(f((.34, -.2), (.44, -.17)), s * .02, INK); a.S(f((.28, -.22), (.42, -.24), (.48, -.18), (.36, -.12)), 'cream', line=0, s=.0)
    else: [a.S(f((.36, -.22), (.28 - o, -.4), (.36 - o, -.44), (.42, -.23)), 'gold') for o in (0, .1)]
    [a.pen(f((k, .15), (k - .04, .27), (k + .04, .3)), s * .02 + 1, 'orange') for k in (-.04, .06)]
def python_(a, path, w, d=1, rot=0, c='#7a9a4e'):
    P = spline(np.asarray(path, float), 14); a.P(tube(P, w * .2, w * .8, w, smooth=False), c, '#3f5f34', line=2.4)
    for i in range(6, len(P) - 4, 6): a.E(*P[i], w * .24, w * .2, '#c9b25a', '#6d5a2c', line=1.6)
    x, y = P[-1]; f = a.q(x, y, w * 1.5, rot, d); a.pen(f((.6, .08), (.85, .1), (.98, .02)), 4, 'red'); a.pen(f((.85, .1), (.98, .18)), 4, 'red'); a.S(f((-.3, -.24), (.1, -.34), (.5, -.22), (.68, 0), (.5, .16), (0, .26), (-.3, .2)), c, '#3f5f34'); a.E(*f((.22, -.14))[0], w * .15, w * .14, 'yellow'); a.E(*f((.24, -.14))[0], w * .05, w * .11, INK, line=0); a.pen(f((.64, .04), (.4, .1), (.15, .08)), 3.4)

# ---------- buildings and plants ----------
def hut(a, x, y, w, door=True, c='#dcc08c'):
    """a thatched house"""
    h = w * .4; a.R(x - w * .4, y - h, x + w * .4, y, c, '#b08c55', r=2); [a.pen([(x + k * w, y - h), (x + k * w, y)], 3, 'brown', .4) for k in np.linspace(-.36, .36, 10)]; [a.R(x + e * w * .4 - w * .02, y - h, x + e * w * .4 + w * .02, y, 'wood') for e in (-1, 1)]
    if door: a.R(x - w * .09, y - h * .82, x + w * .09, y, '#5b4030', r=2); a.R(x + w * .18, y - h * .7, x + w * .31, y - h * .32, '#5b4030', r=2); [a.pen([(x + w * (.18 + .0325 * i), y - h * .7), (x + w * (.18 + .0325 * i), y - h * .32)], 4, 'wood') for i in range(1, 4)]
    a.S([(x - w * .56, y - h * .82), (x - w * .4, y - h * 1.2), (x - w * .22, y - h * 1.78), (x, y - h * 1.86), (x + w * .22, y - h * 1.78), (x + w * .4, y - h * 1.2), (x + w * .56, y - h * .82), (x + w * .3, y - h * .78), (x - w * .3, y - h * .78)], '#c99c55', '#8a6638')
    g = np.random.default_rng(int(x)); [a.pen([(x + t * w * .22, y - h * 1.74), (x + t * w * .38, y - h * 1.25), (x + t * w * .52, y - h * .84)], 2.6, 'brown', .45) for t in np.concatenate([np.linspace(-.95, .95, 17), g.uniform(-.9, .9, 8)])]; a.pen([(x - w * .23, y - h * 1.78), (x, y - h * 1.85), (x + w * .23, y - h * 1.78)], w * .03, 'brown')
def palace(a, x, y, w, c='#a8392c', roof='#6b7a78', cols=6, base=True):
    h = w * .42
    if base: [a.R(x - w * (.5 + .03 * i), y - w * .03 * (3 - i), x + w * (.5 + .03 * i), y - w * .03 * (2 - i), 'stone', r=2) for i in range(3)]; y -= w * .09
    a.R(x - w * .43, y - h, x + w * .43, y, '#7a3026', '#4f211d', r=1)
    for k in np.linspace(-.42, .42, cols): a.R(x + k * w - w * .02, y - h, x + k * w + w * .02, y, c, r=3)
    for k in (np.linspace(-.42, .42, cols)[:-1] + .42 / (cols - 1)): a.R(x + k * w - w * .045, y - h * .72, x + k * w + w * .045, y - h * .04, '#e6b45a', '#b8752f', r=1, line=1.6); [a.pen([(x + k * w + o * w, y - h * .72), (x + k * w + o * w, y - h * .04)], 2.4, 'brown', .7) for o in (-.02, .0, .02)]
    a.R(x - w * .45, y - h, x + w * .45, y - h * .86, 'gold', 'orange', r=2)
    for k, Y in ((1, y - h), (.66, y - h * 1.52)):
        if k < 1: a.R(x - w * .28, Y - 2, x + w * .28, Y + h * .22, '#7a3026', r=1); [a.R(x + q * w - w * .012, Y, x + q * w + w * .012, Y + h * .22, c, r=1) for q in (-.26, -.13, 0, .13, .26)]
        r = w * .56 * k; a.S([(x - r * 1.04, Y - h * .14), (x - r * .86, Y + h * .04), (x, Y + h * .06), (x + r * .86, Y + h * .04), (x + r * 1.04, Y - h * .14), (x + r * .72, Y - h * .16), (x + r * .52, Y - h * .42 * k ** .3), (x - r * .52, Y - h * .42 * k ** .3), (x - r * .72, Y - h * .16)], roof); [a.pen([(x + q * r * .52, Y - h * .4), (x + q * r * .72, Y - h * .16), (x + q * r * .88, Y + h * .03)], 2.4, INK, .4) for q in np.linspace(-.95, .95, 17)]; a.pen([(x - r * .55, Y - h * .44), (x, Y - h * .41), (x + r * .55, Y - h * .44)], w * .014, mix(roof, 'ink', .4))
def bamboo(a, x, y, h, w=22, c='#7fae58', lean=0, seg=95, leaves=True, seed=0):
    g = np.random.default_rng(int(x) + seed); n = max(2, int(h / seg)); X = lambda k: x + lean * k ** 1.5
    for i in range(n): k0, k1 = i / n, (i + 1) / n; a.T([(X(k0), y - h * k0 - 3), (X(k1), y - h * k1 + 3)], w * (1 - .3 * k0), w * (1 - .3 * k1) * .94, c, '#4d8049', smooth=False); a.pen([(X(k1) - w * .55 * (1 - .3 * k1), y - h * k1), (X(k1) + w * .55 * (1 - .3 * k1), y - h * k1)], 5, '#3d6b41')
    if leaves:
        for i in range(int(n * .45), n + 1): e = g.choice((-1, 1)); p = (X(i / n), y - h * i / n); q = (p[0] + e * g.uniform(40, 90), p[1] - g.uniform(10, 50)); a.pen([p, q], 4, '#5f9150'); [a.leaf_(q[0], q[1], g.uniform(50, 85), (0 if e > 0 else 180) + r, '#8dbb62', 'dark', w=.2, vein=False) for r in (-30 * e, 15 * e, 55 * e)]
def banyan(a, x, y, h, w=None, seed=0):
    w = w or h; [a.branch([(x + o * h * .1, y), (x + o * h * .05, y - h * .25), (x + o * h * .16, y - h * .6)], h * .09, h * .04) for o in (-1, -.3, .4, 1)]; [a.pen([(x + k * w, y - h * .55), (x + k * w * 1.02, y - h * .25), (x + k * w, y - h * v)], h * .009 + 1, 'bark', .7) for k, v in ((-.3, .1), (-.24, .2), (.22, .16), (.3, .06), (.36, .22), (-.38, .24))]
    for e in (-1, 1): a.branch([(x + e * h * .03, y - h * .4), (x + e * w * .22, y - h * .58), (x + e * w * .38, y - h * .62)], h * .045, 5)
    a.foliage(a.crown(x, y - h * .74, w, h * .5, n=18, seed=a.seed + seed), 'deep', leaf=(7, 12), seed=a.seed + seed + 1)
def areca(a, x, y, h, w=30, vine=False):
    a.T([(x, y), (x + 4, y - h * .5), (x, y - h)], w * 1.15, w * .8, '#a9a08c', '#716a5c'); [a.pen([(x - w * .5, y - h * k), (x + w * .5, y - h * k - 3)], 3, 'bark', .5) for k in np.linspace(.04, .94, 16)]
    for an in (205, 180, 155, 128, 100, 75, 48, 25, 0, -25):
        t = np.radians(an); L = h * .34; e = (x + np.cos(t) * L, y - h - np.sin(t) * L * .75 + L * .25); m = (x + np.cos(t) * L * .5, y - h - np.sin(t) * L * .6 - L * .18); a.S([(x, y - h), (m[0], m[1] - h * .022), e, (m[0], m[1] + h * .035)], '#7fa854', '#3e7349')
    [a.E(x + u * w, y - h * .97 + v * w, w * .26, w * .32, 'orange' if (u * 10) % 3 < 1.5 else 'green') for u, v in ((-.9, .5), (-.5, .8), (.1, 1.0), (.6, .8), (.95, .4), (-.2, .4), (.4, .35))]
    if vine:
        t = np.linspace(0, 1, 60); P = np.stack([x + np.sin(t * 26) * w * .75, y - h * .8 * t], 1); a.pen(P, 6, '#4f8a57', .95)
        for i in range(3, 58, 4): e = 1 if i % 8 < 4 else -1; a.leaf_(P[i, 0], P[i, 1], w * 2.0, 40 if e > 0 else 140, '#7fb35c', 'dark', w=.75)
def khe(a, x, y, s, rot=0):
    """a star fruit"""
    f = a.q(x, y, s, rot); a.S(f((0, -.5), (.24, -.34), (.34, 0), (.2, .36), (0, .5), (-.2, .36), (-.34, 0), (-.24, -.34)), '#f0cb4a', '#c79a2c'); [a.pen(f((0, -.48), (k, 0), (0, .48)), s * .04 + 1, '#a97f22', .75) for k in (-.13, .13)]
def melon(a, x, y, r, cut=False):
    a.E(x, y, r, r * .86, '#5fa055', '#2f6b45'); [a.pen([(x + k * r * .25, y - r * .84), (x + k * r, y), (x + k * r * .25, y + r * .84)], r * .085, '#2a5a3c', .75) for k in (-.8, -.42, 0, .42, .8)]
    if cut: a.S([(x - r * .62, y - r * .2), (x, y - r * .5), (x + r * .62, y - r * .2), (x, y + r * .62)], 'white', '#cfe0b0'); a.S([(x - r * .5, y - r * .17), (x, y - r * .4), (x + r * .5, y - r * .17), (x, y + r * .47)], '#e2574c', '#c03f3f', line=0); [a.E(x + u * r, y + v * r, r * .04, r * .06, INK, line=0) for u, v in ((-.2, -.12), (.02, -.2), (.22, -.1), (-.06, .08), (.1, .12), (0, .28))]
def slice_(a, x, y, s, rot=0): f = a.q(x, y, s, rot); a.P(f(*[(np.cos(t) * .5, np.sin(t) * .5) for t in np.linspace(0, np.pi, 20)]), '#5fa055', '#2f6b45'); a.P(f(*[(np.cos(t) * .42, np.sin(t) * .42) for t in np.linspace(0, np.pi, 20)]), '#e2574c', '#c03f3f', line=0); [a.E(*f(p)[0], s * .018, s * .03, INK, line=0) for p in ((-.2, .1), (0, .14), (.2, .1), (-.09, .26), (.1, .26))]
def gold(a, x, y, s, n=10, seed=0):
    g = np.random.default_rng(int(x) + seed); P = sorted(((g.uniform(-1, 1), g.uniform(0, 1)) for _ in range(n)), key=lambda p: -p[1]); [a.P(sm([(x + u * s * (1 - v * .7) + np.cos(t) * s * r, y - v * s * .55 + np.sin(t) * s * r * .75) for t, r in zip(np.linspace(0, 2 * np.pi, 7)[:-1], g.uniform(.13, .24, 6))], 4), '#f0c84e', '#c4822c', line=1.8) for u, v in P]
def sword(a, x, y, L, rot=0, blade=True, hilt=True, glow=True):
    """blade points up before turning; (x, y) = where blade meets hilt"""
    f = a.q(x, y, L, rot)
    if glow: a.light(*f((0, -.4))[0], L * .9, '#fff0b0', .55)
    if blade: a.P(f((-.035, 0), (-.04, -.7), (0, -.82), (.04, -.7), (.035, 0)), '#e6edee', '#9fb0b8'); a.pen(f((0, -.02), (0, -.72)), L * .01 + 1, 'steel')
    if hilt: a.P(f((-.13, -.02), (.13, -.02), (.12, .03), (-.12, .03)), 'gold', 'brown'); a.P(tube(f((0, .02), (0, .2)), L * .055, smooth=False), 'red'); a.E(*f((0, .22))[0], L * .04, L * .04, 'gold', 'brown')
def drum(a, x, y, s): a.S([(x - s * .5, y - s * .8), (x - s * .62, y - s * .4), (x - s * .5, y), (x + s * .5, y), (x + s * .62, y - s * .4), (x + s * .5, y - s * .8)], 'red', '#7d231d'); [a.pen([(x + k * s * .5, y - s * .78), (x + k * s * .62, y - s * .4), (x + k * s * .5, y - s * .02)], 3, '#5b1c18', .6) for k in (-.6, -.2, .2, .6)]; a.E(x, y - s * .8, s * .5, s * .12, 'cream', 'sand'); [a.E(x + np.cos(t) * s * .52, y - s * .74 + np.sin(t) * s * .12, s * .022, s * .022, 'gold', line=1) for t in np.linspace(.2, np.pi - .2, 9)]
def lute(a, x, y, s, rot=-30):
    f = a.q(x, y, s, rot); a.P(tube(f((0, 0), (0, -.95)), s * .06, s * .05, smooth=False), 'bark'); a.S(f((0, .3), (-.24, .22), (-.3, 0), (-.2, -.2), (0, -.27), (.2, -.2), (.3, 0), (.24, .22)), '#d59550', '#97562a'); a.E(*f((0, .0))[0], s * .07, s * .07, 'ink'); [a.pen(f((o, .2), (o, -.92)), 1.8, 'cream', .95) for o in (-.018, .018)]; [a.pen(f((-.07, -.82 - k), (.07, -.82 - k)), s * .025, 'gold') for k in (0, .07)]
def cloudbank(a, y, c='#fbfaf5', c2='#c9d5da', seed=0): g = np.random.default_rng(a.seed + seed); [a.cloud(x + g.uniform(-30, 30), y + g.uniform(-20, 26), g.uniform(260, 380), c, c2) for x in range(0, W + 100, 150)]; a.wash(y + 14, H + 200, c, c2, .96, 6)

# ---------- costumes (use as prop=…) ----------
def turban(c='navy'): return lambda p: (p.shape([(-1.02, -.18), (-1.0, -.7), (-.5, -1.14), (0, -1.24), (.5, -1.14), (1.0, -.7), (1.02, -.18), (.5, -.52), (0, -.6), (-.5, -.52)], c, head=True), [p.a.pen(p.face([(-.98, -.36 - k), (0, -.78 - k), (.98, -.36 - k)]), p.lw, mix(c, 'white', .3), .6) for k in (0, .2)])
def crown(p): p.shape([(-.92, -.42), (-1.0, -1.05), (-.55, -.98), (-.35, -1.5), (0, -1.12), (.35, -1.5), (.55, -.98), (1.0, -1.05), (.92, -.42), (0, -.68)], 'gold', 'orange', head=True, smooth=False); [p.a.E(*p.face([q])[0], p.R * .1, p.R * .1, c, line=p.lw * .7) for q, c in (((0, -.9), 'red'), ((-.55, -.76), 'jade'), ((.55, -.76), 'jade'))]
def tiara(p): p.shape([(-.7, -.72), (-.4, -1.05), (-.2, -.98), (0, -1.32), (.2, -.98), (.4, -1.05), (.7, -.72), (0, -.95)], 'gold', 'orange', head=True, smooth=False); p.a.E(*p.face([(0, -1.06)])[0], p.R * .08, p.R * .08, 'red', line=p.lw * .6)
def both(*fs): return lambda p: [f(p) for f in fs]
def king(a, x, y, h, **k): return a.man(x, y, h, **{'top': 'gold', 'dress': 'long', 'hair': 'short', 'collar': 'red', 'prop': crown, **k})
def oldking(a, x, y, h, **k): return a.grandpa(x, y, h, **{'top': 'gold', 'dress': 'long', 'collar': 'red', 'prop': crown, **k})
def but(a, x, y, h, **k): a.light(x, y - h * .6, h * .95, '#fff3c0', .5); p = a.grandpa(x, y, h, **{'top': '#f4efe0', 'dress': 'long', 'mood': 'happy', 'hr': (18, 44), **k}); a.cane(p); return p
def farmer(a, x, y, h, **k): return a.man(x, y, h, **{'top': '#8a6a4c', 'bottom': '#5a5148', 'barefoot': True, 'sleeve': .75, 'prop': turban('#6b5344'), **k})
