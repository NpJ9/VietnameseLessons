"""Turns "Tiếng Việt" into outlines, one style per logo: python tools/make_wordmarks.py <folder of fonts> → js/wordmarks.js

Outlines mean no extra fonts to download, and the tone marks are kept apart from the letters so the
opening screen can drop them into place. Needs fonttools and uharfbuzz. The fonts are all from
github.com/google/fonts (SIL Open Font Licence) and are only needed again to change a wordmark.
"""
import json
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = Path(sys.argv[1])
EM = 400  # units per em in the output; whole numbers are fine enough at this size
OUT = Path(__file__).resolve().parents[1] / 'js/wordmarks.js'
# logo id: (font file, axes, letter spacing in ems)
STYLES = {
    'thanh': ('bricolage.ttf', dict(wght=700, wdth=100, opsz=48), -0.02),
    'non': ('fraunces.ttf', dict(wght=600, SOFT=100, WONK=0, opsz=100), -0.01),
    'pho': ('phudu.ttf', dict(wght=700), 0.01),
    'sen': ('notodisplay.ttf', dict(wght=500, wdth=100), 0),
    'trong': ('yeseva.ttf', {}, 0.01),
    'den': ('playfair-i.ttf', dict(wght=600), 0),
    'trau': ('lexend.ttf', dict(wght=700), -0.03),
    'rong': ('charm.ttf', {}, 0),
    'vinh': ('lora.ttf', dict(wght=600), 0),
    'quat': ('playfair.ttf', dict(wght=700), 0),
}


def wordmark(file, axes, track):
    font = TTFont(FONTS / file)
    if axes: font = instantiateVariableFont(font, axes)
    tmp = FONTS / f'_{file}'; font.save(tmp)
    upem = font['head'].unitsPerEm; k = EM / upem
    glyphs, cmap, order = font.getGlyphSet(), font.getBestCmap(), font.getGlyphOrder()
    e = BoundsPen(glyphs); glyphs[cmap[ord('x')]].draw(e); xh = e.bounds[3] * k
    text = 'Tiếng Việt'
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(hb.Font(hb.Face(tmp.read_bytes())), buf, {'liga': False, 'calt': False})
    x, letters, marks, box = 0, [], [], [1e9, 1e9, -1e9, -1e9]
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        rec = DecomposingRecordingPen(glyphs); glyphs[order[info.codepoint]].draw(rec)
        contours, cur = [], []
        for op in rec.value:
            cur.append(op)
            if op[0] in ('closePath', 'endPath'): contours.append(cur); cur = []
        for c in contours:
            svg, b = SVGPathPen(glyphs, ntos=lambda v: str(round(v))), BoundsPen(glyphs)
            for pen in (svg, b):
                t = TransformPen(pen, (k, 0, 0, -k, x + pos.x_offset * k, -pos.y_offset * k))
                for name, args in c: getattr(t, name)(*args)
            x0, y0, x1, y1 = b.bounds
            box = [min(box[0], x0), min(box[1], y0), max(box[2], x1), max(box[3], y1)]
            marked = text[info.cluster] in 'ếệ' and (y1 < -xh * 0.97 or y0 > EM * 0.015)
            (marks.append((text[info.cluster], y0 > 0, x0, svg.getCommands())) if marked else letters.append(svg.getCommands()))
        x += pos.x_advance * k + track * EM
    tmp.unlink()
    pad = EM * 0.02
    vb = f'{box[0] - pad:.0f} {box[1] - pad:.0f} {box[2] - box[0] + pad * 2:.0f} {box[3] - box[1] + pad * 2:.0f}'
    return dict(box=vb, letters=''.join(letters), marks=[m[3] for m in marks])


marks = {name: wordmark(*style) for name, style in STYLES.items()}
OUT.write_text('// Made by tools/make_wordmarks.py. "Tiếng Việt" as outlines, with the tone marks apart from the letters.\n'
               'export const WORDMARKS = ' + json.dumps(marks, ensure_ascii=False, indent=1) + ';\n', encoding='utf8', newline='\n')
print({k: len(v['marks']) for k, v in marks.items()}, OUT.stat().st_size)
