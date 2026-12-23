"""Sunlit greenery: flat painted leaves, sun-bleached whites, cool leaf shadows."""
from common import W, H
import numpy as np
from sunlitgreen import SunlitGreen
import sunlitgreen_window_seat as seat
import sunlitgreen_stream_steps as steps

nostage = lambda *a: None

ROOM = dict(
    size=(W, H), win=(215, 70, 800, 690), cols=2, transom=0.24, mid_at=0.42, cloud=(360, 330, 210, 90),
    far=dict(y=620, x0=170, step=54, n=13, r=(52, 50)),
    mid=[(290, 530, 100, 84, 0.04), (360, 480, 90, 76, 0), (250, 610, 110, 76, 0.08), (410, 600, 110, 76, 0.04), (520, 640, 100, 66, 0.06)],
    trunk=[[(700, 740), (690, 540), (670, 380), (655, 250)], 46, 23],
    limbs=[[[(680, 450), (600, 380), (530, 340)], 18, 7], [[(664, 340), (740, 250), (800, 190)], 15, 6]],
    near=[(640, 180, 150, 104, 0.0), (760, 130, 130, 96, 0.02), (540, 280, 112, 76, 0.08), (740, 340, 122, 96, 0.05),
          (630, 380, 106, 76, 0.12), (470, 130, 112, 76, 0.02), (790, 480, 96, 86, 0.12), (350, 100, 86, 56, 0.05)],
    patch=[(0, 160), (170, 130), (170, 640), (0, 690)], cross_x=(76, 90), cross_y=(330, 312, 12),
    curtain=(740, 895, 20, 900, 5),
    seat=dict(x0=170, x1=860, top=726, front=776, floor=920, xpad=10, panels=[(205, 500), (530, 825)]),
    vp=(500, 560), boards=20, cushion=(515, 730, 690, 56),
    pillows=[(310, 652, 176, 150, -8, 'check'), (470, 662, 156, 130, 6, 'white'), (735, 664, 146, 124, 10, 'orange')],
    book=(610, 718, 128, 52, -4), mug=(800, 728, 40, 44),
    floor_patch=[(170, 928), (860, 928), (900, 1110), (400, 1110)], bar=[(500, 928), (522, 928), (690, 1110), (660, 1110)],
    fig=dict(x=110, pot=1010, s=0.72, crown=[(100, 620, 80, 72, 0.04), (40, 690, 72, 68, 0.08), (160, 680, 72, 68, 0.0), (100, 760, 84, 64, 0.06),
                                            (165, 790, 60, 52, 0.04), (40, 820, 64, 56, 0.1), (130, 560, 60, 52, 0.02)]),
    hang=90, hang_len=0.6, stool=(600, 770, 1010), fg=(945, 1250, 0.72))

def _room(preset):
    P = seat.PRESETS[preset]
    g = SunlitGreen(W, H, seed=P['seed'], keep_stages=False, light=P['light']); g.finish()
    seat.scene(g, ROOM, P, nostage)
    return g

def window(): return _room('noon')
def evening(): return _room('late')

def stream():
    k = 900 / 1152; f = lambda v: v * k; fy = lambda y: y * 1200 / 2048
    def clump(c): return (f(c[0]), fy(c[1]), f(c[2]), fy(c[3]) * 1.25, c[4])
    A = steps.LAYOUTS['page']
    pt = lambda q: [(f(x), fy(y)) for x, y in q]
    L = dict(size=(W, H), line=740, sky_y1=600, cloud=(440, 320, 210, 90),
             far=[dict(y=440, dy=70, x0=-40, step=66, n=16, r=(74, 78), far=0.42, leaf=8), dict(y=555, dy=48, x0=-40, step=78, n=13, r=(82, 76), far=0.25, leaf=9)],
             bank=pt(A['bank']), steps=dict(n=9, x0=406, x1=250, w0=262, w1=112, rise=282),
             bush_l=[clump(c) for c in A['bush_l']], bush_r=[clump(c) for c in A['bush_r']], grass=[(195, 590, -4, 34, 300), (0, 900, 3, 30, 640)],
             bank_rocks=[(118, -6, 124, 46), (730, -5, 156, 54), (540, -2, 62, 24)],
             trunks=[(pt(a), w0 * k, w1 * k, c, d) for a, w0, w1, c, d in A['trunks']], limbs=[(pt(a), w0 * k, w1 * k, c, d) for a, w0, w1, c, d in A['limbs']],
             canopy=[clump(c) for c in A['canopy']], water=dict(pebbles=260, pebble_size=28, stroke=(120, 9)),
             boulders=[(235, 840, 125, 50), (640, 890, 148, 62), (130, 1090, 180, 84), (790, 1130, 156, 84), (470, 1000, 94, 38)],
             branch=[pt(b) for b in A['branch']], branch_leaf=66)
    g = SunlitGreen(W, H, seed=33, keep_stages=False, light=(-0.5, -0.75, 0.45)); g.finish()
    steps.scene(g, L, nostage)
    return g

def sky():
    """Lying in the grass, looking up: leaves all round, one big cloud."""
    g = SunlitGreen(W, H, seed=12, keep_stages=False, light=(-0.4, -0.8, 0.45)); g.finish()
    g.sky('#1f6ace', '#4a9ae6', '#bfe0f4', y0=0, y1=1050, mid_at=0.5)
    g.cloud(470, 700, 520, 250, seed=3); g.cloud(250, 390, 220, 90, seed=8); g.cloud(700, 300, 170, 66, seed=9)
    g.canopy([(x, 940 + 24 * np.sin(x / 90), 96, 70, 0.05) for x in range(-20, 940, 62)], leaf=8, far=0.32, seed=5, holes=0.2, fill=1.0)
    g.gradient(g.mask([np.array([(0, 990), (900, 975), (900, 1200), (0, 1200)], np.float32)]), '#7fb552', '#4f8d48', axis=0, p0=980, p1=1200)
    for y, h, n in ((1010, 40, 500), (1080, 70, 520), (1160, 110, 480), (1230, 170, 360)): g.grass(-10, 910, y, h, n=n, seed=y, width=6)
    g.limb([(-20, 330), (120, 210), (300, 130)], 34, 10, colour='#5f6460', lit='#a3a49a'); g.limb([(920, 250), (800, 150), (640, 70)], 30, 9, colour='#5f6460', lit='#a3a49a')
    g.canopy([(60, 90, 190, 150, 0.05), (240, 40, 170, 100, 0.0), (20, 300, 120, 150, 0.1), (850, 80, 190, 150, 0.03), (670, 20, 160, 90, 0.0), (900, 290, 110, 140, 0.09), (450, -10, 150, 60, 0.02)],
             leaf=22, seed=26, holes=1.0, fill=0.1, sub=2.5, glint=0.6, mottle=0.3, twigs=10, airy=1.0, levels=(0.0, 0.36, 0.5, 0.63, 0.76))
    return g

def desk():
    """A desk under a window: books, a cup, a plant."""
    g = SunlitGreen(W, H, seed=40, keep_stages=False, light=(-0.55, -0.72, 0.42)); g.finish()
    X0, Y0, X1, Y1 = 150, 70, 750, 640
    g.sky('#2470d0', '#4a93e0', '#a8d2f0', y0=Y0, y1=Y1, mid_at=0.45); g.cloud(330, 290, 220, 90, seed=4)
    g.canopy([(150 + i * 56, 590, 60, 56, 0.04) for i in range(12)], leaf=8, far=0.35, seed=5, holes=0.3, fill=1.0)
    g.limb([(640, 700), (640, 480), (610, 300)], 40, 20, colour='#6a665e', lit='#b8ad9c', bark=0.6)
    g.canopy([(610, 190, 150, 100, 0.0), (720, 150, 110, 90, 0.02), (520, 290, 110, 74, 0.08), (690, 340, 110, 90, 0.06), (480, 120, 100, 66, 0.02), (740, 480, 80, 80, 0.12)],
             leaf=20, seed=6, holes=1.1, fill=0.0, sub=2.5, glint=0.6, mottle=0.3, twigs=8, airy=1.0, levels=(0.0, 0.34, 0.47, 0.6, 0.74))
    wall = np.ones((H, W), np.float32); wall[Y0 - 22:Y1 + 30, X0 - 22:X1 + 22] = 0
    g.gradient(wall, '#d9dde6', '#e9e7e4', axis=0, p0=0, p1=900); g.strokes(wall, n=120, size=70, var=0.018, angle=-80, seed=3)
    g.face([(X0 - 22, Y0 - 22), (X1 + 22, Y0 - 22), (X1, Y0), (X0, Y0)], 'white_shade'); g.face([(X0 - 22, Y0 - 22), (X0, Y0), (X0, Y1), (X0 - 22, Y1 + 30)], 'white_half')
    g.face([(X1 + 22, Y0 - 22), (X1 + 22, Y1 + 30), (X1, Y1), (X1, Y0)], 'white_sun'); g.face([(X0 - 22, Y1 + 30), (X1 + 22, Y1 + 30), (X1, Y1), (X0, Y1)], 'white_sun')
    g.window(X0, Y0, X1, Y1, cols=2, rows=[0.26], frame=15, bar=9)
    g.box(front=[(0, 1050), (900, 1050), (900, 1200), (0, 1200)], top=[(0, 800), (900, 800), (900, 1050), (0, 1050)], tones=('#a98064', '#ddbf9d', '#8f6a55'))
    desk_ = g.mask([np.array([(0, 800), (900, 800), (900, 1050), (0, 1050)], np.float32)])
    g.strokes(desk_, n=80, size=120, var=0.03, angle=0, seed=5)
    g.book(460, 940, 400, 150, tilt=-3)
    for i, (w, c, t) in enumerate(((210, 'book_teal', 1), (190, 'book_mustard', -2), (200, 'book_red', 2), (170, 'blue_cloth', -1))): g.book(170, 850 - i * 36, w, 34, open_=False, cover=c, tilt=t)
    g.mug(720, 990, 92, 96)
    g.limb([(560, 1010), (690, 1036)], 9, 8, colour='orange_cloth', lit='#f7b27c')
    g.canopy([(790, 700, 74, 62, 0.04), (740, 640, 60, 54, 0.02), (840, 630, 60, 56, 0.02), (790, 580, 54, 48, 0.0)], leaf=20, seed=31, holes=0.5, fill=0.0, sub=2.2, glint=0.5, mottle=0.3, hole_colour='#e8e7e6', levels=(0.0, 0.36, 0.5, 0.63, 0.76))
    g.pot(790, 744, 116, 110, colour='#d8764a')
    g.dapple(desk_, cover=0.42, leaf=30, squash=0.5, scale=4, seed=19, flecks=0.3)
    return g

SCENES = dict(window=window, evening=evening, stream=stream, sky=sky, desk=desk)
