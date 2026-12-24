"""Build assets/fonts/FerbunKilim.ttf, the app's own display typeface.

The letters are cut the way kilim motifs are: straight edges and 45-degree
corners only. Every closed counter is a lozenge, every arch is a tent, and the
circumflex of e, i and u is a mountain peak, large enough that nobody mistakes
ê for e, because in Kurdish those are different letters.

Run:  python tools/build-kilim-font.py      (needs: pip install fonttools skia-pathops)
"""

import os
import sys
import unicodedata

import pathops
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM, U = 1000, 50  # one drawing unit is 50 font units
X, CAP, DESC = 10, 14, -4
S, T = 4, 4.4      # stem widths, lowercase and capital


# ---- pieces of cloth ---------------------------------------------------------
def box(x, y, w, h, tl=0, tr=0, br=0, bl=0, c=None):
    if c is not None:
        tl = tr = br = bl = c
    return [(x, y + bl), (x, y + h - tl), (x + tl, y + h), (x + w - tr, y + h), (x + w, y + h - tr), (x + w, y + br), (x + w - br, y), (x + bl, y)]


def loz(cx, cy, rx, ry):
    return [(cx - rx, cy), (cx, cy + ry), (cx + rx, cy), (cx, cy - ry)]


def tent(x, w, top, y=-0.2):
    return [(x, y), (x, top - w / 2), (x + w / 2, top), (x + w, top - w / 2), (x + w, y)]


def pit(x, w, bottom, y):
    return [(x, y), (x, bottom + w / 2), (x + w / 2, bottom), (x + w, bottom + w / 2), (x + w, y)]


def tri(*p):
    return list(p)


def clockwise(poly):
    """Every piece wound the same way, so overlapping pieces add up instead of cancelling."""
    area = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]))
    return poly[::-1] if area > 0 else poly


def mirror(poly, w):
    return [(w - x, y) for x, y in poly]


class Glyph:
    def __init__(self, width, add, cut=(), then=(), lsb=0.75, rsb=0.75):
        self.w, self.add, self.cut, self.then, self.lsb, self.rsb = width, list(add), list(cut), list(then), lsb, rsb

    def path(self, dx=0.0, dy=0.0):
        def mk(polys):
            p = pathops.Path()
            pen = p.getPen()
            for poly in map(clockwise, polys):
                pen.moveTo(((poly[0][0] + dx) * U, (poly[0][1] + dy) * U))
                for q in poly[1:]:
                    pen.lineTo(((q[0] + dx) * U, (q[1] + dy) * U))
                pen.closePath()
            return p
        out = pathops.op(mk(self.add), pathops.Path(), pathops.PathOp.UNION)
        if self.cut:
            out = pathops.op(out, mk(self.cut), pathops.PathOp.DIFFERENCE)
        if self.then:
            out = pathops.op(out, mk(self.then), pathops.PathOp.UNION)
        return out


G = {}

# ---- lowercase ---------------------------------------------------------------
G['a'] = Glyph(11.4, [box(0, 0, 11.4, 10, tl=1.6, tr=3, bl=2.4)], [tri((-.1, 7.9), (7.2, 6.75), (-.1, 5.6)), loz(5.5, 3.15, 1.9, 1.35)])
G['b'] = Glyph(12, [box(0, 0, S, 14), box(0, 0, 12, 10, tr=3, br=3)], [loz(6.4, 5, 2.2, 2.9)])
G['c'] = Glyph(10.8, [box(0, 0, 10.8, 10, c=3)], [loz(5.8, 5, 2, 2.9), tri((10.9, 6.8), (5.4, 5), (10.9, 3.2)), box(5.8, 4, 5.1, 2)])
G['d'] = Glyph(12, [box(8, 0, S, 14), box(0, 0, 12, 10, tl=3, bl=3)], [loz(5.6, 5, 2.2, 2.9)])
G['e'] = Glyph(12, [box(0, 0, 12, 10, c=3)], [tri((4, 6.1), (6.05, 8.15), (8.1, 6.1)), tri((12.1, 4.3), (4.3, 4.3), (5.9, 2.6), (12.1, 2.6))])
G['f'] = Glyph(8.6, [[(1.9, 0), (5.9, 0), (5.9, 11.2), (8.9, 11.2), (8.9, 14), (4.7, 14), (1.9, 11.2)], box(0, 7.4, 8.5, 2.6)])
G['g'] = Glyph(12, [box(0, 0, 12, 10, tl=3, bl=3), [(8, 1), (12, 1), (12, -1.6), (9.6, -4), (1.4, -4), (1.4, -1.5), (8, -1.5)]], [loz(5.6, 5, 2.2, 2.9)])
G['h'] = Glyph(11.2, [box(0, 0, S, 14), box(0, 0, 11.2, 10, tr=3)], [tent(4, 3.2, 7.6)])
G['dotlessi'] = Glyph(4, [box(0, 0, S, 10)])
G['i'] = Glyph(4, [box(0, 0, S, 10), loz(2, 13.1, 2.2, 2.2)])
G['j'] = Glyph(5.2, [[(1.2, 10), (5.2, 10), (5.2, -1.6), (2.8, -4), (-1.4, -4), (-1.4, -1.5), (1.2, -1.5)], loz(3.2, 13.1, 2.2, 2.2)])
G['k'] = Glyph(11.9, [box(0, 0, S, 14), [(3.4, 5.1), (7.3, 10), (12.1, 10), (8.3, 5.1), (12.3, 0), (7.5, 0)]], rsb=.3)
G['l'] = Glyph(5.6, [[(0, 14), (4, 14), (4, 2.6), (5.9, 2.6), (5.9, 0), (2.2, 0), (0, 2.2)]], rsb=.5)
G['m'] = Glyph(18, [box(0, 0, 18, 10, tr=3)], [tent(4, 3, 7.5), tent(11, 3, 7.5)])
G['n'] = Glyph(11.2, [box(0, 0, 11.2, 10, tr=3)], [tent(4, 3.2, 7.6)])
G['o'] = Glyph(12, [box(0, 0, 12, 10, c=3)], [loz(6, 5, 2.2, 2.9)])
G['p'] = Glyph(12, [box(0, -4, S, 14), box(0, 0, 12, 10, tr=3, br=3)], [loz(6.4, 5, 2.2, 2.9)])
G['q'] = Glyph(12, [box(8, -4, S, 14), box(0, 0, 12, 10, tl=3, bl=3)], [loz(5.6, 5, 2.2, 2.9)])
G['r'] = Glyph(7.8, [[(0, 0), (4, 0), (4, 4.6), (6.4, 7), (8, 7), (8, 10), (0, 10)]], rsb=.35)
G['s'] = Glyph(10.4, [box(0, 0, 10.4, 10, tl=2.6, tr=1.2, br=2.6, bl=1.2)], [tri((10.5, 7.75), (3.7, 6.95), (10.5, 5.7)), tri((-.1, 2.25), (6.7, 3.05), (-.1, 4.3))])
G['t'] = Glyph(8.8, [[(1.9, 11.4), (4.3, 13.4), (5.9, 13.4), (5.9, 2.6), (8.8, 2.6), (8.8, 0), (4.5, 0), (1.9, 2.6)], box(0, 7.4, 8.8, 2.6)])
G['u'] = Glyph(11.2, [box(0, 0, 11.2, 10, bl=3)], [pit(4, 3.2, 2.4, 10.1)])
G['v'] = Glyph(12.4, [[(0, 10), (4.5, 10), (6.2, 4), (7.9, 10), (12.4, 10), (8.8, 0), (3.6, 0)]], lsb=.2, rsb=.2)
G['w'] = Glyph(18.4, [[(0, 10), (4.4, 10), (5.8, 4.4), (7.2, 10), (11.2, 10), (12.6, 4.4), (14, 10), (18.4, 10), (15.3, 0), (10.6, 0), (9.2, 5), (7.8, 0), (3.1, 0)]], lsb=.2, rsb=.2)
G['x'] = Glyph(12.2, [[(0, 10), (4.9, 10), (12.2, 0), (7.3, 0)], [(7.3, 10), (12.2, 10), (4.9, 0), (0, 0)]], lsb=.2, rsb=.2)
G['y'] = Glyph(12.4, [[(0, 10), (4.5, 10), (6.4, 4.3), (7.9, 10), (12.4, 10), (7.4, -4), (2.9, -4), (4.3, -.1), (3.6, 0)]], lsb=.2, rsb=.2)
G['z'] = Glyph(10.4, [box(0, 0, 10.4, 2.7), box(0, 7.3, 10.4, 2.7), [(0, 2.6), (5.2, 7.4), (10.4, 7.4), (5.2, 2.6)]])

# ---- capitals ----------------------------------------------------------------
G['A'] = Glyph(13.8, [[(0, 0), (0, 8.2), (5.4, 14), (8.4, 14), (13.8, 8.2), (13.8, 0), (9.4, 0), (9.4, 3.3), (4.4, 3.3), (4.4, 0)]], [loz(6.9, 8, 2.1, 2.1)])
G['B'] = Glyph(12.6, [box(0, 0, 12.6, 14, tr=3, br=3)], [loz(6.6, 10.3, 2, 1.5), loz(6.8, 4, 2.2, 1.8), tri((12.7, 8.4), (11.3, 7.3), (12.7, 6.2))])
G['C'] = Glyph(12.4, [box(0, 0, 12.4, 14, c=4)], [loz(6.8, 7, 2.4, 4.2), box(6.8, 5.5, 5.8, 3), tri((12.5, 9.4), (6, 7), (12.5, 4.6))])
G['D'] = Glyph(13.2, [box(0, 0, 13.2, 14, tr=4.4, br=4.4)], [loz(6.9, 7, 2.5, 4.3)])
G['E'] = Glyph(10.8, [box(0, 0, 10.8, 14)], [tri((10.9, 11), (4.4, 9.9), (10.9, 8.5)), tri((10.9, 5.5), (4.4, 4.1), (10.9, 3))], rsb=.6)
G['F'] = Glyph(10.8, [box(0, 0, 10.8, 14)], [tri((10.9, 11), (4.4, 9.9), (10.9, 8.5)), [(10.9, 5.5), (4.4, 4.3), (4.4, -.1), (10.9, -.1)]], rsb=.3)
G['G'] = Glyph(13, [box(0, 0, 13, 14, tl=4, tr=3, bl=4, br=2)], [tri((13.1, 10.6), (4.4, 7.2), (6.6, 3), (9, 3), (9, 5.2), (7.2, 5.2), (7.2, 7.8), (13.1, 7.8))])
G['H'] = Glyph(13.4, [box(0, 0, 13.4, 14)], [[(4.4, -.2), (4.4, 4.2), (6.7, 5.5), (9, 4.2), (9, -.2)], [(4.4, 14.2), (4.4, 9.8), (6.7, 8.5), (9, 9.8), (9, 14.2)]])
G['I'] = Glyph(4.4, [box(0, 0, T, 14)])
G['J'] = Glyph(9.6, [[(5.2, 14), (9.6, 14), (9.6, 3.6), (6, 0), (2.4, 0), (-.3, 2.7), (-.3, 5), (3.2, 5), (4.2, 3.4), (5.2, 4.4)]])
G['K'] = Glyph(13.4, [box(0, 0, T, 14), [(3.8, 7.1), (8.6, 14), (13.9, 14), (9, 7.1), (14, 0), (8.7, 0)]], rsb=0)
G['L'] = Glyph(10.4, [box(0, 0, T, 14), box(0, 0, 10.4, 3.1)], rsb=.4)
G['M'] = Glyph(17.4, [[(0, 0), (0, 14), (4.6, 14), (8.7, 8), (12.8, 14), (17.4, 14), (17.4, 0), (13, 0), (13, 7), (8.7, .8), (4.4, 7), (4.4, 0)]])
G['N'] = Glyph(13.6, [[(0, 0), (0, 14), (4.4, 14), (9.2, 6.6), (9.2, 14), (13.6, 14), (13.6, 0), (9.2, 0), (4.4, 7.4), (4.4, 0)]])
G['O'] = Glyph(14, [box(0, 0, 14, 14, c=4.2)], [loz(7, 7, 2.6, 4.2)])
G['P'] = Glyph(12.4, [box(0, 0, T, 14), box(0, 4.4, 12.4, 9.6, tr=3, br=3)], [loz(6.7, 9.2, 2.1, 1.9)], rsb=.4)
G['Q'] = Glyph(14, [box(0, 0, 14, 14, c=4.2), [(7.6, 3.4), (10.6, 5), (14.6, -1.4), (10.4, -2.4)]], [loz(6.8, 7.4, 2.5, 3.8)])
G['R'] = Glyph(13, [box(0, 0, T, 14), box(0, 4.4, 12.4, 9.6, tr=3, br=3), [(5, 5.4), (9.7, 5.4), (13.4, 0), (8.6, 0)]], [loz(6.7, 9.2, 2.1, 1.9)], rsb=.3)
G['S'] = Glyph(12, [box(0, 0, 12, 14, tl=3.4, tr=2, br=3.4, bl=2)], [tri((12.1, 10.9), (4.1, 9.8), (12.1, 8)), tri((-.1, 3.1), (7.9, 4.2), (-.1, 6))])
G['T'] = Glyph(12.8, [box(0, 10.9, 12.8, 3.1), box(4.2, 0, T, 14)], lsb=.4, rsb=.4)
G['U'] = Glyph(13.2, [box(0, 0, 13.2, 14, bl=4, br=4)], [pit(4.4, 4.4, 3, 14.1)])
G['V'] = Glyph(14, [[(0, 14), (4.9, 14), (7, 5.2), (9.1, 14), (14, 14), (9.8, 0), (4.2, 0)]], lsb=.1, rsb=.1)
G['W'] = Glyph(21, [[(0, 14), (4.8, 14), (6.4, 5.6), (8.2, 14), (12.8, 14), (14.6, 5.6), (16.2, 14), (21, 14), (17.4, 0), (12.2, 0), (10.5, 7), (8.8, 0), (3.6, 0)]], lsb=.1, rsb=.1)
G['X'] = Glyph(13.8, [[(0, 14), (5.3, 14), (13.8, 0), (8.5, 0)], [(8.5, 14), (13.8, 14), (5.3, 0), (0, 0)]], lsb=.1, rsb=.1)
G['Y'] = Glyph(13.6, [[(0, 14), (5, 14), (6.8, 9.6), (8.6, 14), (13.6, 14), (9, 5), (9, 0), (4.6, 0), (4.6, 5)]], lsb=.1, rsb=.1)
G['Z'] = Glyph(11.8, [box(0, 0, 11.8, 3.1), box(0, 10.9, 11.8, 3.1), [(0, 3), (6.4, 11), (11.8, 11), (5.4, 3)]])

# ---- figures (one width, so a counter never jitters) ----------------------------
FW = 11.8
G['zero'] = Glyph(FW, [box(0, 0, FW, 14, c=3.4)], [loz(FW / 2, 7, 1.9, 3.9)])
G['one'] = Glyph(FW, [[(4.4, 0), (8.8, 0), (8.8, 14), (5.4, 14), (1.6, 10.8), (1.6, 7.6), (4.4, 9.2)]])
G['two'] = Glyph(FW, [box(0, 0, FW, 3.1), box(0, 7.4, FW, 6.6, tl=3, tr=3), [(0, 3), (6, 8.2), (FW, 8.2), (6, 3)]], [tri((-.1, 9.9), (7, 10.4), (6, 7.3), (-.1, 7.3))])
G['three'] = Glyph(FW, [box(0, 0, FW, 14, tl=2, tr=3, br=3, bl=2)], [[(-.1, 11), (7.2, 10.1), (5.6, 8.5), (3, 8.5), (3, 5.7), (5.6, 5.7), (7.2, 4), (-.1, 3)], tri((FW + .1, 8.4), (FW - 1.3, 7.1), (FW + .1, 5.8))])
G['four'] = Glyph(FW, [[(5.9, 0), (10.1, 0), (10.1, 14), (5, 14), (0, 6), (0, 2.8), (5.9, 2.8)], box(0, 2.8, FW, 3)], [tri((3.9, 5.7), (5.9, 5.7), (5.9, 9))])
G['five'] = Glyph(FW, [box(0, 0, FW, 14, br=3.4, bl=2, tr=0)], [tri((FW + .1, 11), (4.2, 11), (4.2, 9), (FW - 3, 9), (FW + .1, 6)), tri((-.1, 5.7), (7.2, 4.4), (-.1, 3.1))])
G['six'] = Glyph(FW, [box(0, 0, FW, 14, tl=4.6, tr=1.6, br=3.4, bl=3.4)], [loz(6, 4.6, 2, 2), tri((FW + .1, 11), (4.3, 9.4), (FW - 3, 9.4), (FW + .1, 6.2))])
G['seven'] = Glyph(FW, [[(0, 14), (FW, 14), (FW, 10.8), (7, 0), (2.2, 0), (6.8, 10.9), (0, 10.9)]])
G['eight'] = Glyph(FW, [box(0, 0, FW, 14, c=3)], [loz(FW / 2, 10.3, 1.9, 1.5), loz(FW / 2, 4, 2, 1.8), tri((-.1, 8.4), (1.2, 7.3), (-.1, 6.2)), tri((FW + .1, 8.4), (FW - 1.2, 7.3), (FW + .1, 6.2))])
G['nine'] = Glyph(FW, [box(0, 0, FW, 14, br=4.6, bl=1.6, tl=3.4, tr=3.4)], [loz(FW - 6, 9.4, 2, 2), tri((-.1, 3), (FW - 4.3, 4.6), (3, 4.6), (-.1, 7.8))])

# ---- punctuation -------------------------------------------------------------
G['period'] = Glyph(3.8, [loz(1.9, 1.9, 1.9, 1.9)])
G['comma'] = Glyph(3.8, [[(0, 1.9), (1.9, 3.8), (3.8, 1.9), (3.8, .6), (1.4, -2.6), (-.4, -2.6), (1.2, .7)]])
G['colon'] = Glyph(3.8, [loz(1.9, 1.9, 1.9, 1.9), loz(1.9, 8.1, 1.9, 1.9)])
G['semicolon'] = Glyph(3.8, [[(0, 1.9), (1.9, 3.8), (3.8, 1.9), (3.8, .6), (1.4, -2.6), (-.4, -2.6), (1.2, .7)], loz(1.9, 8.1, 1.9, 1.9)])
G['exclam'] = Glyph(4.4, [[(0, 14), (4.4, 14), (3.4, 5.2), (1, 5.2)], loz(2.2, 1.95, 2, 2)])
G['question'] = Glyph(10.6, [box(0, 6.6, 10.6, 7.4, tl=2.4, tr=3, br=2.6), box(3.2, 5, 4, 3)], [[(-.1, 10.8), (6.6, 10.2), (5.4, 9), (3.2, 9), (3.2, 6), (-.1, 6)]], [loz(5.2, 1.95, 2, 2)])
G['quoteright'] = Glyph(3.4, [[(.6, 14), (3.6, 14), (3.6, 11.6), (1.4, 8.6), (-.2, 8.6), (.6, 11.2)]])
G['quoteleft'] = Glyph(3.4, [[(3, 8.6), (0, 8.6), (0, 11), (2.2, 14), (3.8, 14), (3, 11.4)]])
G['quotedblright'] = Glyph(8, [[(.6, 14), (3.6, 14), (3.6, 11.6), (1.4, 8.6), (-.2, 8.6), (.6, 11.2)], [(5.2, 14), (8.2, 14), (8.2, 11.6), (6, 8.6), (4.4, 8.6), (5.2, 11.2)]])
G['quotedblleft'] = Glyph(8, [[(3, 8.6), (0, 8.6), (0, 11), (2.2, 14), (3.8, 14), (3, 11.4)], [(7.6, 8.6), (4.6, 8.6), (4.6, 11), (6.8, 14), (8.4, 14), (7.6, 11.4)]])
G['quotesingle'] = Glyph(3, [[(0, 14), (3, 14), (2.4, 8.8), (.6, 8.8)]])
G['quotedbl'] = Glyph(7.4, [[(0, 14), (3, 14), (2.4, 8.8), (.6, 8.8)], [(4.4, 14), (7.4, 14), (6.8, 8.8), (5, 8.8)]])
G['hyphen'] = Glyph(6.4, [box(0, 3.8, 6.4, 2.8)])
G['endash'] = Glyph(10, [box(0, 3.9, 10, 2.6)])
G['slash'] = Glyph(8.4, [[(0, -1.6), (3.4, -1.6), (8.4, 15), (5, 15)]], lsb=.3, rsb=.3)
G['parenleft'] = Glyph(5.6, [[(5.6, 15.4), (2.4, 15.4), (0, 11), (0, 2.4), (2.4, -2), (5.6, -2), (3.8, 2.4), (3.8, 11)]])
G['parenright'] = Glyph(5.6, [mirror([(5.6, 15.4), (2.4, 15.4), (0, 11), (0, 2.4), (2.4, -2), (5.6, -2), (3.8, 2.4), (3.8, 11)], 5.6)])
G['equal'] = Glyph(9.6, [box(0, 6, 9.6, 2.6), box(0, 1.4, 9.6, 2.6)])
G['underscore'] = Glyph(9, [box(0, -2.4, 9, 2.4)], lsb=0, rsb=0)
G['plus'] = Glyph(9.6, [box(0, 3.6, 9.6, 2.8), box(3.4, .2, 2.8, 9.6)])
G['percent'] = Glyph(17, [box(0, 6.4, 7.6, 7.6, c=2.2), box(9.4, 0, 7.6, 7.6, c=2.2), [(3.4, 0), (6.2, 0), (13.6, 14), (10.8, 14)]], [loz(3.8, 10.2, 1.3, 1.8), loz(13.2, 3.8, 1.3, 1.8)])
G['periodcentered'] = Glyph(3.4, [loz(1.7, 5.4, 1.7, 1.7)])
G['ellipsis'] = Glyph(13.4, [loz(1.9, 1.9, 1.9, 1.9), loz(6.7, 1.9, 1.9, 1.9), loz(11.5, 1.9, 1.9, 1.9)])
G['ampersand'] = Glyph(14.2, [box(0, 0, 11.4, 8, tl=2.4, bl=3, br=0), box(1, 6.6, 9, 7.4, c=2.4), box(7.4, 4.8, 6.8, 2.8), box(7.4, 0, 4, 7)], [loz(5.5, 10.3, 1.6, 1.6), loz(5.4, 4, 1.8, 1.7), [(8.6, 14.1), (10.1, 14.1), (10.1, 7.6), (8.6, 8.8)]])
G['arrowright'] = Glyph(13, [box(0, 5.6, 9, 2.8), [(6.2, 12.2), (9.8, 12.2), (14.2, 7), (9.8, 1.8), (6.2, 1.8), (10.4, 7)]])
G['multiply'] = Glyph(9, [[(0, 7.4), (2, 9.4), (9, 2.4), (7, .4)], [(7, 9.4), (9, 7.4), (2, .4), (0, 2.4)]])

# ---- marks, centred on x = 0, sitting on y = 0 --------------------------------
M = {
    'circumflex': [[(-4.3, 0), (0, 4.2), (4.3, 0), (1.5, 0), (0, 1.5), (-1.5, 0)]],
    'caron': [[(-4.3, 3.8), (0, 0), (4.3, 3.8), (1.5, 3.8), (0, 2.4), (-1.5, 3.8)]],
    'dieresis': [loz(-2.7, 1.8, 1.9, 1.9), loz(2.7, 1.8, 1.9, 1.9)],
    'dotaccent': [loz(0, 1.9, 2.1, 2.1)],
    'breve': [[(-4, 3.4), (-1.5, 0), (1.5, 0), (4, 3.4), (1.6, 3.4), (.6, 2.2), (-.6, 2.2), (-1.6, 3.4)]],
    'acute': [[(-1.8, 0), (1, 0), (3.4, 3.8), (.2, 3.8)]],
    'grave': [[(1.8, 0), (-1, 0), (-3.4, 3.8), (-.2, 3.8)]],
    'tilde': [[(-4.2, .2), (-4.2, 1.8), (-2.4, 3.2), (1.2, 1.9), (2.2, 3), (4.2, 3), (4.2, 1.4), (2.4, 0), (-1.2, 1.3), (-2.2, .2)]],
    'ring': [[(-2.6, 2), (0, 4.6), (2.6, 2), (0, -.6)]],
    'macron': [box(-3.8, .6, 7.6, 2.2)],
}
CEDILLA = [(-1, .4), (1.6, .4), (1.6, -.7), (3.4, -2.2), (1.7, -4), (-2.2, -4), (-2.2, -2.3), (.2, -2.3), (-1, -1.4)]


class Composite:
    def __init__(self, base, mark, dy, cut=()):
        self.base, self.mark, self.dy, self.cut = G[base], mark, dy, cut
        half = max(abs(x) for poly in mark for x, _ in poly)
        over = max(0, half - (self.base.w / 2 + min(self.base.lsb, .5)))
        self.w, self.lsb, self.rsb = self.base.w, self.base.lsb + over, self.base.rsb + over

    def path(self, dx=0.0, dy=0.0):
        cx = self.base.w / 2
        mark = Glyph(0, [[(x + cx, y + self.dy) for x, y in poly] for poly in self.mark], [[(x + cx, y + self.dy) for x, y in poly] for poly in self.cut])
        return pathops.op(self.base.path(dx, dy), mark.path(dx, dy), pathops.PathOp.UNION)


NAMES = {ord(ch): ch for ch in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'}
NAMES.update({ord(ch): n for n, ch in zip(('zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'), '0123456789')})
NAMES.update({ord(ch): n for ch, n in {
    '.': 'period', ',': 'comma', ':': 'colon', ';': 'semicolon', '!': 'exclam', '?': 'question', '\u2019': 'quoteright',
    '\u2018': 'quoteleft', '\u201d': 'quotedblright', '\u201c': 'quotedblleft', "'": 'quotesingle', '"': 'quotedbl', '-': 'hyphen',
    '\u2013': 'endash', '\u2014': 'endash', '/': 'slash', '(': 'parenleft', ')': 'parenright', '+': 'plus', '%': 'percent',
    '\u00b7': 'periodcentered', '\u2026': 'ellipsis', '&': 'ampersand', '\u2192': 'arrowright', '\u00d7': 'multiply', '\u0131': 'dotlessi', '=': 'equal', '_': 'underscore',
}.items()})

ACCENTED = {
    'circumflex': 'aeiouAEIOUcCgGhHjJsSwWyY', 'dieresis': 'aeiouyAEIOUY', 'acute': 'aeiouyAEIOUYcCnNsSzZ', 'grave': 'aeiouAEIOU',
    'tilde': 'anoANO', 'caron': 'cCsSzZrReEnN', 'breve': 'gGaA', 'ring': 'aAuU', 'dotaccent': 'IzZ', 'macron': 'aeiouAEIOU',
}
COMBINING = {'circumflex': '\u0302', 'dieresis': '\u0308', 'acute': '\u0301', 'grave': '\u0300', 'tilde': '\u0303', 'caron': '\u030c',
             'breve': '\u0306', 'ring': '\u030a', 'dotaccent': '\u0307', 'macron': '\u0304'}


def compose():
    for mark, letters in ACCENTED.items():
        for ch in letters:
            c = unicodedata.normalize('NFC', ch + COMBINING[mark])
            if len(c) != 1:
                continue
            tall = ch.isupper() or ch in 'bdfhklt'
            name = f'uni{ord(c):04X}'
            G[name] = Composite('dotlessi' if ch == 'i' else ch, M[mark], (CAP if tall else X) + (.7 if tall else .9), [loz(0, 2, 1, 1)] if mark == 'ring' else ())
            NAMES[ord(c)] = name
    for ch, cp in {'s': 0x15F, 'S': 0x15E, 'c': 0xE7, 'C': 0xC7, 't': 0x163, 'T': 0x162}.items():
        G[f'uni{cp:04X}'] = Composite(ch, [CEDILLA], 0)
        NAMES[cp] = f'uni{cp:04X}'
    # Sorani written in Latin letters: the dark l.
    bar = [(-1.6, 5.4), (6.4, 9.6), (6.4, 7), (-1.6, 2.8)]
    G['lslash'] = Glyph(5.6, G['l'].add + [bar], lsb=1.8, rsb=1)
    NAMES[0x142] = 'lslash'
    G['Lslash'] = Glyph(10.4, G['L'].add + [[(-1.6, 6), (8, 10.6), (8, 7.8), (-1.6, 3.2)]], lsb=1.8, rsb=.4)
    NAMES[0x141] = 'Lslash'
    G['germandbls'] = Glyph(12, [box(0, 0, 12, 14, tl=3, tr=3, br=3)], [loz(6, 10.2, 1.7, 1.6), loz(6.4, 4.4, 2, 1.7), [(4, -.1), (4, 2.6), (6, 2.6), (6, -.1)], tri((12.1, 8.6), (10.6, 7.4), (12.1, 6.2))])
    NAMES[0xDF] = 'germandbls'
    G['oslash'] = Glyph(12, G['o'].add, G['o'].cut, [[(.6, -1), (3, -1), (11.4, 11), (9, 11)]])
    NAMES[0xF8] = 'oslash'


def build(out):
    compose()
    order = ['.notdef', 'space', 'nbspace'] + sorted(G)
    glyphs, metrics = {}, {}
    for name in order:
        pen = TTGlyphPen(None)
        if name == '.notdef':
            Glyph(9, [box(0, 0, 9, 14)], [box(2, 2, 5, 10)]).path(1).draw(pen)
            adv = 11
        elif name in ('space', 'nbspace'):
            adv = 5.2
        else:
            g = G[name]
            g.path(g.lsb).draw(pen)
            adv = g.w + g.lsb + g.rsb
        glyphs[name] = pen.glyph()
        metrics[name] = round(adv * U)

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({32: 'space', 160: 'nbspace', **NAMES})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (metrics[n], glyphs[n].xMin if glyphs[n].numberOfContours else 0) for n in order})
    fb.setupHorizontalHeader(ascent=1000, descent=-250)
    fb.setupNameTable({
        'familyName': 'Ferbun Kilim', 'styleName': 'Regular', 'uniqueFontIdentifier': 'FerbunKilim-Regular',
        'fullName': 'Ferbun Kilim', 'psName': 'FerbunKilim-Regular', 'version': 'Version 1.000', 'copyright': 'Drawn for F\u00earb\u00fbn.',
    })
    fb.setupOS2(sTypoAscender=1000, sTypoDescender=-250, sTypoLineGap=0, usWinAscent=1000, usWinDescent=250,
                sxHeight=X * U, sCapHeight=CAP * U, usWeightClass=900)
    fb.setupPost()

    soft = 'a c d e g o q s uni00EA uni00E7 uni015F uni00F6'
    pairs = {
        'T': (soft + ' u r m n p v w x y z uni00FB', 1.7), 'V': (soft + ' A', 1.1), 'W': (soft + ' A', .8), 'Y': (soft + ' A u uni00FB', 1.5), 'P': (soft + ' A period comma', .7),
        'F': (soft + ' A period comma', .9), 'L': ('T V W Y v y', 1.4), 'K': (soft + ' v w y', .7), 'R': ('T V Y v y', .4), 'A': ('T V W Y v w y', 1),
        'r': (soft + ' period comma', .5), 'f': (soft, .4), 'k': (soft, .6), 'v': (soft + ' period comma', .5), 'w': (soft, .4), 'x': (soft, .5), 'y': (soft + ' period comma', .6),
        'z': ('a c d e o q', .2), 'a': ('v w y', .4), 'o': ('v w x y', .5), 'b': ('v w x y', .5), 'p': ('v w x y', .5), 'e': ('v w x y', .4), 'uni00EA': ('v w x y', .4), 't': (soft, .2),
        'n': ('v w y', .2), 'h': ('v w y', .2),
    }
    rules = '\n'.join(f'pos {a} [{b}] {-round(k * U)};' for a, (b, k) in pairs.items())
    addOpenTypeFeaturesFromString(fb.font, f'languagesystem DFLT dflt;\nlanguagesystem latn dflt;\nfeature kern {{\n{rules}\n}} kern;')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    fb.save(out)
    print(f'{out}: {len(order)} glyphs, {os.path.getsize(out) / 1024:.1f} KB')


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'assets', 'fonts', 'FerbunKilim.ttf'))
