"""Build the two interface fonts in assets/fonts from Kufam.

Kufam (Original Type, SIL Open Font License 1.1) is one of the few families that
covers Kurdish completely in both alphabets: Hawar Latin and every extra Sorani
letter in Arabic script. Its capital V and W are uncial, though, and to someone
learning to read Kurdish a W that looks like a rounded M is a different letter,
so those two are redrawn with straight strokes at the weight of the font's own I.

React Native cannot set variable font axes, so each weight becomes its own file.

Run:  python tools/build-ui-fonts.py path/to/Kufam[wght].ttf      (needs: pip install fonttools skia-pathops)
Source: https://github.com/google/fonts/tree/main/ofl/kufam
"""

import os
import sys

import pathops
from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

WEIGHTS = {'Medium': 500, 'Bold': 700}
KEEP = [(0x20, 0x7E), (0xA0, 0x17F), (0x18F, 0x18F), (0x1E00, 0x1EFF), (0x2010, 0x2027), (0x2030, 0x203A), (0x20AC, 0x20AC), (0x2190, 0x2193),
        (0x2212, 0x2212), (0x300, 0x33F), (0x600, 0x6FF), (0x200C, 0x200F), (0xFB50, 0xFDFF), (0xFE70, 0xFEFC)]


def bounds(font, name):
    pen = BoundsPen(font.getGlyphSet())
    font.getGlyphSet()[name].draw(pen)
    return pen.bounds


def draw(font, name, polys, side):
    path = pathops.Path()
    pen = path.getPen()
    for poly in polys:
        pen.moveTo(poly[0])
        for p in poly[1:]:
            pen.lineTo(p)
        pen.closePath()
    path = pathops.op(path, pathops.Path(), pathops.PathOp.UNION)
    out = TTGlyphPen(None)
    path.draw(out)
    font['glyf'][name] = out.glyph()
    right = max(x for poly in polys for x, _ in poly)
    font['hmtx'][name] = (round(right + side), round(side))


def straighten(font):
    x0, _, x1, cap = bounds(font, 'I')
    stem = x1 - x0
    side = stem * .12  # sidebearing, tight because the strokes lean away

    def vee(x, width, slant):
        """Two strokes of even weight leaning into a flat foot."""
        s, foot, mid = stem * slant, stem * 1.04, x + width / 2
        inner = cap * (1 - (width / 2 - s) / (width / 2 - foot / 2))
        return [(x, cap), (x + s, cap), (mid, inner), (x + width - s, cap), (x + width, cap), (mid + foot / 2, 0), (mid - foot / 2, 0)]

    draw(font, 'V', [vee(side, cap * .92, 1.06)], side)
    half, s = cap * .74, 1.02
    draw(font, 'W', [vee(side, half, s), vee(side + half - stem * s, half, s)], side)

def rename(font, style):
    family = 'Ferbun Kufam'
    for rec in list(font['name'].names):
        if rec.nameID in (1, 16):
            rec.string = f'{family} {style}' if rec.nameID == 1 else family
        elif rec.nameID in (2, 17):
            rec.string = 'Regular' if rec.nameID == 2 else style
        elif rec.nameID == 4:
            rec.string = f'{family} {style}'
        elif rec.nameID == 6:
            rec.string = f'FerbunKufam-{style}'
        elif rec.nameID == 3:
            rec.string = f'FerbunKufam-{style};modified from Kufam'
        elif rec.nameID == 25:
            font['name'].names.remove(rec)


def main(source, out_dir):
    for style, weight in WEIGHTS.items():
        font = instancer.instantiateVariableFont(TTFont(source), {'wght': weight}, inplace=False)
        straighten(font)
        rename(font, style)
        opts = subset.Options()
        opts.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'liga', 'rlig', 'init', 'medi', 'fina', 'calt', 'tnum', 'lnum']
        opts.name_IDs = ['*']
        opts.hinting = False
        opts.notdef_outline = True
        cutter = subset.Subsetter(opts)
        cutter.populate(unicodes=[c for a, b in KEEP for c in range(a, b + 1)])
        cutter.subset(font)
        out = os.path.join(out_dir, f'FerbunKufam-{style}.ttf')
        font.save(out)
        print(f'{out}: {len(font.getGlyphOrder())} glyphs, {os.path.getsize(out) / 1024:.0f} KB')


if __name__ == '__main__':
    main(sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'fonts'))
