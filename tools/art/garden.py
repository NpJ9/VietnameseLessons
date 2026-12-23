"""Jiangnan garden style: dark tiles, white walls, red lanterns, still jade water."""
from common import W, H
import numpy as np
from jiangnan import JiangnanGarden

def new(seed):
    g = JiangnanGarden(W, H, seed=seed, keep_stages=False)
    g.camera(horizon=520, eye=3.0, focal=1100)
    return g

def back(g, y=560, seed=1):
    g.sky(top='#7ea4c0', bottom='#d3dfd8', y1=y, clouds=0.8, seed=seed)
    g.hills([(-40, y - 230), (200, y - 300), (430, y - 240), (660, y - 330), (940, y - 250)], base=y, colour='#86a6a6', far=0.66, seed=seed + 1)
    g.haze(y - 230, y - 80, y + 20, strength=0.4, seed=seed + 2)
    r = np.random.default_rng(seed)
    for i, x in enumerate(range(-30, 960, 90)):
        g.foliage(g.crown(x, y - 90 + r.uniform(-20, 14), 190, 150, n=16, size=(0.16, 0.36), seed=30 + i), ('jade', 'spring', 'far', 'olive')[i % 4], leaf=(3, 5), density=1.05, far=0.32, seed=60 + i)
    g.haze(y - 130, y - 10, y + 40, strength=0.25, seed=seed + 3)

def lake(g, y, seed=110):
    bank = (y + 3 * np.sin(np.arange(W, dtype=np.float32) / 61)).astype(np.float32); src = g.C.copy()
    g.lake(y - 5, H, bank=bank, seed=seed); g.reflect(bank, strength=0.82, blur=(2, 8), ripple=2.4, src=src, seed=seed + 1)
    g.ripples((0, y, W, H), n=500, light='#dcebe6', dark='#2f6358', alpha=0.28, seed=seed + 2)
    return bank

def pads(g, spots, flowers, seed=130):
    r = np.random.default_rng(seed); P = []
    for cx, cz, n in spots:
        for _ in range(n): P.append((cx + r.normal(0, 0.42), cz + r.normal(0, 0.6), r.uniform(0.13, 0.28)))
    g.lily_pads(P, flowers=flowers, seed=seed + 1)

def house():
    g = new(5); back(g, 600)
    g.stonework(120, 716, 780, 760, course=(13, 14), block=(40, 90), damp=0.5, seed=63)
    yy = np.arange(H, dtype=np.float32)[:, None]; xx = np.arange(W, dtype=np.float32)[None]
    g.fill(((yy > 470) & (yy < 716) & (xx > 150) & (xx < 750)).astype(np.float32), '#1c2522')
    for x0, x1 in ((166, 336), (564, 734)):
        g.wall(x0, 650, x1, 716, 'plaster', stains=0.1, damp=0.6, seed=x0); xm = (x0 + x1) / 2
        for a, b in ((x0, xm), (xm, x1)): g.lattice(a, 520, b, 650, 'lantern', cell=13, bar=2.4, frame=4.5, back='paper')
    for i in range(4): a = 350 + i * 50; g.lattice(a, 516, a + 50, 716, 'grid', cell=12, bar=2.1, frame=4, kind='door', seed=70 + i)
    for a, b in ((166, 336), (350, 550), (564, 734)): g.fretwork(a, b, 494, h=20, cell=9)
    g.beam(150, 750, 472, 494)
    for x in (158, 343, 557, 742): g.column(x, 472, 716, 17)
    g.roof(450, 300, 462, 380, 780, upturn=64, flare=44, rows=52, courses=16, ridge_h=22, soffit=13, shadow=58, seed=64)
    for x in (300, 600): g.lantern(x, 468, h=54, cord=16)
    for x, c in ((210, 'porcelain'), (690, 'porcelain')):
        rx, ry = g.pot(x, 716, 40, 34, c, band='#5a7fa8'); g.foliage(np.array([[rx - 9, ry - 18, 20, 18], [rx + 11, ry - 22, 20, 20], [rx, ry - 38, 17, 17]], np.float32), 'spring', leaf=(5, 9), seed=x)
    g.steps(360, 540, 716, n=4, rise=11, tread=7, grow=6, seed=95)
    for i, (x, y, w, h) in enumerate(((20, 690, 240, 170), (890, 680, 230, 190))): g.foliage(g.crown(x, y, w, h, n=14, seed=50 + i), 'deep', leaf=(5, 9), far=0.08, seed=51 + i)
    lake(g, 762); pads(g, ((-0.9, 8.5, 12), (1.3, 7.2, 10), (0.4, 11, 8)), [(-0.7, 8.0, 0.24), (1.2, 7.6, 0.24), (0.5, 10.4, 0.2)])
    g.blossom_branch([(940, 90), (780, 70), (600, 130), (450, 96)], 20, 4, 'pink', flowers=62, spread=32, size=(15, 24), twigs=6, seed=151)
    g.petals((60, 60, 880, 1150), n=60, kind='pink', size=(4, 8), seed=153); g.grain(1.0)
    return g

def gate():
    g = new(7); back(g, 470)
    def inside(m):
        g.fill(m, '#dbe8e2'); g.foliage(g.crown(450, 560, 420, 260, n=14, seed=51), 'spring', leaf=(5, 9), far=0.05, light=0.18, seed=52)
        g.blossom_tree([([(560, 860), (548, 720), (520, 620)], 14, 6)], g.crown(540, 600, 250, 190, n=9, seed=53), 'pink', petal=(4, 7), light=0.15, seed=54)
        y = np.arange(H, dtype=np.float32)[:, None]; g.fill(((y > 800)).astype(np.float32) * np.ones((1, W), np.float32), '#cfc8b6'); g.steps(400, 500, 800, n=5, rise=9, tread=9, grow=9, seed=5)
        for k in range(6): x = 292 + k * 17; g.stroke([(x, 830), (x + 4, 640), (x + 12, 470)], 5, 3, colour='#6f8f45')
        g.foliage(np.array([[310, 520, 50, 60], [350, 600, 46, 50], [300, 680, 36, 40]], np.float32), 'spring', leaf=(10, 17), aspect=0.28, droop=0.9, light=0.1, seed=58)
        g.rock(610, 800, 34, 48, seed=57)
    g.wall(0, 360, 900, 985, 'plaster', stains=0.7, damp=0.7, seed=60); g.stonework(0, 960, 900, 992, course=(16, 16), block=(60, 120), seed=61)
    g.round_window(450, 680, 232, ring=18, inside=inside, ground=905, reveal=13)
    g.dapple(0, 360, 900, 960, amount=0.34, scale=36, cover=0.55, falloff=(60, 420, 700), seed=65); g.coping(-20, 920, 360, h=46, seed=62)
    y = np.arange(H, dtype=np.float32)[:, None]; g.fill((y > 988).astype(np.float32) * np.ones((1, W), np.float32), '#b9b6a8'); g.stonework(0, 988, 900, 1200, course=(38, 60), block=(110, 220), damp=0.4, seed=66)
    g.dapple(0, 988, 900, 1200, amount=0.4, scale=40, cover=0.5, seed=67)
    for x in (150, 750): g.lantern(x, 418, h=96, cord=30)
    K = np.array([[20, 1090, 130, 120], [130, 1150, 120, 90], [870, 1080, 130, 130], [770, 1160, 120, 80]], np.float32); g.foliage(K, 'deep', leaf=(11, 19), veins=True, seed=140)
    g.blossom_tree([], np.array([[60, 1040, 80, 50], [840, 1040, 90, 56]], np.float32), 'azalea', petal=(5, 9), leaves=0.2, seed=142); g.grain(1.0)
    return g

def bridge():
    g = new(9); back(g, 560)
    for i, (x, y, w, h, rp) in enumerate(((60, 530, 260, 170, 'jade'), (840, 520, 280, 190, 'deep'), (450, 556, 240, 80, 'spring'))): g.foliage(g.crown(x, y, w, h, n=14, seed=20 + i), rp, leaf=(4, 7), far=0.16, seed=24 + i)
    g.willow(([(150, 620), (160, 500), (200, 390), (214, 310)], 32, 16), [([(212, 320), (130, 250), (20, 240)], 9, 3), ([(214, 310), (290, 250), (390, 260)], 9, 3), ([(212, 330), (300, 310), (430, 340)], 7, 3)],
             strands=700, length=(130, 290), leaf=(4, 7), far=0.06, sway=0.3, tips=610, crown=g.crown(200, 250, 420, 140, n=12, seed=80), gap=2.4, splay=(0.06, 0.3), crown_anchor=0.3, seed=81)
    lake(g, 600)
    P = [(-1.9, 6.4), (0.9, 9.5), (-1.5, 14.0), (0.9, 20.0), (0.2, 30.0)]
    g.bridge(P, width=1.3, deck=0.3, rail=0.5, post=1.6, reflection=True, rails='rear', seed=120); g.bridge(P, width=1.3, deck=0.3, rail=0.5, post=1.6, rails='rear', seed=121)
    pads(g, ((1.6, 6.6, 12), (-1.3, 9.6, 8), (2.4, 9.4, 9)), [(1.5, 6.8, 0.22), (2.3, 9.2, 0.22), (-1.2, 9.2, 0.18)])
    g.egret(690, 330, s=74, pose='fly', facing=-1, seed=135)
    g.blossom_branch([(940, 40), (800, 90), (640, 70), (520, 130)], 18, 4, 'pink', flowers=56, spread=32, size=(15, 24), twigs=6, seed=151); g.petals((300, 60, 880, 1100), n=50, kind='pink', size=(4, 8), seed=153); g.grain(1.0)
    return g

def lotus():
    g = new(13); g.camera(horizon=60, eye=3.0, focal=1100)
    g.sky(top='#7ea4c0', bottom='#cfdcd6', y1=120, seed=1)
    for i, x in enumerate(range(-20, 960, 100)): g.foliage(g.crown(x, 90, 200, 170, n=14, seed=i), ('jade', 'deep', 'spring')[i % 3], leaf=(4, 7), far=0.2, seed=40 + i)
    lake(g, 170); r = np.random.default_rng(4); P = []
    for cx, cz, n in ((-1.4, 6.2, 9), (1.3, 5.4, 9), (-0.4, 9.5, 10), (1.9, 9.0, 9), (-2.3, 10.5, 8), (0.6, 14, 12), (-0.9, 3.9, 5)):
        for _ in range(n): P.append((cx + r.normal(0, 0.46), cz + r.normal(0, 0.55), r.uniform(0.2, 0.42)))
    g.lily_pads(P, flowers=[(0.9, 9.0, 0.3), (-1.7, 9.4, 0.28), (1.9, 12, 0.26), (-0.3, 13, 0.24)], seed=131)
    g.lotus(470, 640, 175, 'pink', seed=3); g.lotus(230, 830, 105, 'pink', seed=5); g.lotus(700, 930, 120, 'white', seed=6)
    g.petals((60, 300, 860, 1150), n=26, kind='pink', size=(6, 12), water=True, seed=136); g.reeds(-10, 170, lambda x: 1210 + 0 * x, n=26, height=(160, 420), ramp_='deep', lean=0.25, width=0.05, seed=144); g.reeds(790, 920, lambda x: 1210 + 0 * x, n=20, height=(140, 360), ramp_='deep', lean=0.25, width=0.05, seed=145)
    g.grain(1.0)
    return g

def lantern():
    """Tết: red lanterns and peach blossom over a white wall."""
    g = new(17); g.wall(0, 0, 900, 1200, 'plaster', stains=0.6, damp=0.5, seed=2)
    g.fill(np.ones((H, W), np.float32), '#22384f', alpha=0.72)
    y = np.arange(H, dtype=np.float32)[:, None]; x = np.arange(W, dtype=np.float32)[None]
    for cx, cy, R in ((290, 420, 330), (610, 640, 340), (450, 250, 240)): g.fill(np.exp(-(((x - cx) ** 2 + (y - cy) ** 2) / (2 * (R * 0.55) ** 2))).astype(np.float32), '#f0a45a', alpha=0.5)
    g.roof(450, -190, 120, 760, 1240, upturn=30, flare=30, rows=46, courses=15, ridge_h=20, soffit=16, shadow=40, seed=64)
    for lx, h, c in ((290, 210, 150), (610, 230, 340), (110, 120, 330), (800, 120, 180)): g.lantern(lx, 124, h=h, cord=c, seed=int(lx))
    g.blossom_branch([(-40, 1120), (140, 1000), (330, 960), (500, 860), (700, 850), (880, 760)], 34, 6, 'pink', flowers=130, spread=52, size=(20, 34), leaves=0.3, twigs=12, seed=151)
    g.blossom_branch([(940, 1190), (780, 1120), (620, 1120), (470, 1060)], 24, 5, 'pink', flowers=60, spread=46, size=(18, 32), twigs=7, seed=152)
    g.petals((40, 200, 880, 1190), n=60, kind='pink', size=(6, 12), seed=153); g.grain(1.0)
    return g

SCENES = dict(house=house, gate=gate, bridge=bridge, lotus=lotus, lantern=lantern)
