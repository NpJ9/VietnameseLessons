"""Draws the app icon and splash seal from the site's own seal (the "ệ" in index.html) and font.

    python mobile/assets/make_icons.py        # needs Pillow, fonttools and brotli

Only needed again if the seal changes: the results are committed in android/ and ios/.
"""
import io
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

MOBILE = Path(__file__).resolve().parent.parent
RES = MOBILE / 'android/app/src/main/res'
IOS = MOBILE / 'ios/App/App/Assets.xcassets'
FONT = MOBILE.parent / 'fonts/lora-vietnamese.woff2'
RED, CREAM = '#b5352a', '#fff6ea'


def font(size):
    f = TTFont(FONT)
    f.flavor = None
    buf = io.BytesIO()
    f.save(buf)
    buf.seek(0)
    ft = ImageFont.truetype(buf, size)
    ft.set_variation_by_axes([700])
    return ft


def glyph(img, size, colour):
    """An ệ centred by its ink, not by its line box."""
    d = ImageDraw.Draw(img)
    f = font(size)
    l, t, r, b = d.textbbox((0, 0), 'ệ', font=f)
    d.text(((img.width - r - l) / 2, (img.height - b - t) / 2), 'ệ', font=f, fill=colour)


def full_bleed(n):
    img = Image.new('RGB', (n, n), RED)
    glyph(img, int(n * 0.66), CREAM)
    return img


def foreground(n, colour):
    """Android adaptive layer: the launcher may crop anything outside the middle 61%."""
    img = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    glyph(img, int(n * 0.44), colour)
    return img


def seal(n):
    """The carved seal from the site's side bar: uneven corners and a thin inner line."""
    k = 4
    N = n * k
    img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    def block(inset, fill):
        x0, x1 = inset, N - inset - 1
        radii = [max(0, int(N * r / 38 - inset)) for r in (7, 5, 8, 4)]  # tl tr br bl, as in style.css
        m = Image.new('L', (N, N), 0)
        md = ImageDraw.Draw(m)
        md.rectangle([x0, x0, x1, x1], fill=255)
        for (cx, cy, sx, sy), r in zip([(x0, x0, 1, 1), (x1, x0, -1, 1), (x1, x1, -1, -1), (x0, x1, 1, -1)], radii):
            box = sorted([cx, cx + sx * r]), sorted([cy, cy + sy * r])
            md.rectangle([box[0][0], box[1][0], box[0][1], box[1][1]], fill=0)
            ox, oy = cx + sx * r, cy + sy * r
            md.pieslice([ox - r, oy - r, ox + r, oy + r], 0, 360, fill=255)
        img.paste(Image.new('RGBA', (N, N), fill), (0, 0), m)

    line = '#e9bcb2'  # the cream line at 70% over the red
    block(0, RED)
    block(int(N * 2 / 38), line)
    block(int(N * 3 / 38), RED)
    glyph(img, int(N * 0.55), CREAM)
    return img.resize((n, n), Image.LANCZOS)


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, optimize=True)


for name, scale in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    n = int(108 * scale)
    save(foreground(n, CREAM), RES / f'mipmap-{name}/ic_launcher_foreground.png')
    save(foreground(n, '#ffffff'), RES / f'mipmap-{name}/ic_launcher_monochrome.png')
    # The splash icon sits in a 288dp box whose middle 192dp circle is what shows.
    box = Image.new('RGBA', (int(288 * scale),) * 2, (0, 0, 0, 0))
    s = seal(int(112 * scale))
    box.paste(s, ((box.width - s.width) // 2,) * 2, s)
    save(box, RES / f'drawable-{name}/splash_seal.png')

save(full_bleed(1024), IOS / 'AppIcon.appiconset/AppIcon-512@2x.png')
for i in (1, 2, 3):
    save(seal(112 * i), IOS / f'Splash.imageset/seal@{i}x.png')
print('Icons written.')
