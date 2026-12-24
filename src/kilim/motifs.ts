// The kilim's vocabulary. Each motif is drawn in a 40 x 36 cell with straight
// edges only, as a stack of flat shapes from the field up. The figures are the
// ones weavers across Anatolia and Kurdistan have always used: the hand, hands
// on hips, the chest, the eye, the tree of life, the hourglass, running water,
// the earring, the comb and the ram's horn, one for each of the first ten units.
//
// A shape names the *slot* it is dyed with, not a colour, so one drawing serves
// every palette, the bare outline on the loom and the single-colour icon.

export const CELL_W = 40;
export const CELL_H = 36;

/** gap: the triangles between medallions. med: the medallion. fig: the figure. eye: its small bright centre. */
export type Slot = 'gap' | 'med' | 'fig' | 'eye';

export interface Shape {
  slot: Slot;
  d: string;
  /** Set for hooks and horns, which are drawn as a thick mitred line instead of a filled shape. */
  stroke?: number;
}

export type MotifName =
  | 'hand' | 'hips' | 'chest' | 'eye' | 'tree' | 'hourglass' | 'water' | 'earring' | 'comb' | 'horn'
  | 'sun' | 'flame' | 'mountain' | 'wheat' | 'tulip' | 'star' | 'heart' | 'book' | 'bird' | 'snake' | 'paw' | 'house';

type Pt = [number, number];

const n = (v: number) => String(Math.round(v * 100) / 100);
const across = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [CELL_W - x, y]);
const down = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x, CELL_H - y]);

export function poly(pts: Pt[]): string {
  return `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
}
const line = (pts: Pt[]) => `M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`;
/** The shape and its mirror image. */
const pair = (pts: Pt[]) => poly(pts) + poly(across(pts));
const four = (pts: Pt[]) => pair(pts) + pair(down(pts));
const linePair = (pts: Pt[]) => line(pts) + line(across(pts));

export function lozenge(cx: number, cy: number, rx: number, ry: number = rx): string {
  return poly([[cx - rx, cy], [cx, cy - ry], [cx + rx, cy], [cx, cy + ry]]);
}
const box = (x: number, y: number, w: number, h: number) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

// Medallions reach the edges of their cell, so finished neighbours join into one chain.
const HEX = poly([[0, 18], [9, 3], [31, 3], [40, 18], [31, 33], [9, 33]]);
const DIAMOND = poly([[0, 18], [20, 1.5], [40, 18], [20, 34.5]]);
const HEX_GAPS = pair([[0, 3], [5.6, 3], [0, 12.4]]) + pair([[0, 33], [5.6, 33], [0, 23.6]]);
const DIAMOND_GAPS = pair([[0, 1.5], [14, 1.5], [0, 13]]) + pair([[0, 34.5], [14, 34.5], [0, 23]]);

const inHex = (...figure: Shape[]): Shape[] => [{ slot: 'gap', d: HEX_GAPS }, { slot: 'med', d: HEX }, ...figure];
const fig = (d: string, stroke?: number): Shape => ({ slot: 'fig', d, stroke });
const eye = (d: string): Shape => ({ slot: 'eye', d });
const med = (d: string): Shape => ({ slot: 'med', d });

const finger = (x: number, top: number) => poly([[x, 18], [x, top + 1.5], [x + 1.5, top], [x + 3, top + 1.5], [x + 3, 18]]);
const tooth = (x: number, tip: number, root: number) => poly([[x, root], [x, tip + (tip < root ? 1.7 : -1.7)], [x + 1.7, tip], [x + 3.4, tip + (tip < root ? 1.7 : -1.7)], [x + 3.4, root]]);
const TEETH = [8.4, 13.35, 18.3, 23.25, 28.2];
const ray = (deg: number) => {
  const a = (deg * Math.PI) / 180, b = a + Math.PI / 2;
  const at = (r: number, side: number): Pt => [20 + Math.cos(a) * r * 1.06 + Math.cos(b) * side, 18 + Math.sin(a) * r + Math.sin(b) * side];
  return poly([at(7.2, -2.5), at(13.6, 0), at(7.2, 2.5)]);
};
const kernels = (y: number) => pair([[19.4, y + 4.4], [14.2, y + 1.2], [14.2, y - 3.4], [19.4, y - .2]]);

export const MOTIFS: Record<MotifName, Shape[]> = {
  hand: inHex(
    fig(box(11.6, 17, 16.8, 9.4) + poly([[14.4, 26.4], [25.6, 26.4], [23, 30], [17, 30]]) + finger(11.6, 12) + finger(15.05, 9.2) + finger(18.5, 7) + finger(21.95, 9.2) + finger(25.4, 12)),
    eye(lozenge(20, 21.4, 3.4, 3)),
  ),
  hips: inHex(
    fig(lozenge(20, 8, 3.2) + poly([[12.4, 12.2], [27.6, 12.2], [21.8, 18.2], [30, 30], [10, 30], [18.2, 18.2]])),
    fig(linePair([[15, 13.55], [9, 13.55], [6.6, 16], [6.6, 20.4], [9, 22.8], [12, 22.8]]), 2.7),
    eye(lozenge(20, 25.2, 3, 2.8)),
  ),
  chest: inHex(
    fig(box(9.4, 7, 21.2, 22)), med(four([[11.8, 9.4], [18.8, 9.4], [11.8, 16.6]]) + box(19, 9.4, 2, 17.2) + box(11.8, 17, 16.4, 2)),
    eye(lozenge(20, 18, 5)), med(lozenge(20, 18, 2)),
  ),
  eye: [
    { slot: 'gap', d: DIAMOND_GAPS }, med(DIAMOND), fig(lozenge(20, 18, 14.6, 12)), { slot: 'gap', d: lozenge(20, 18, 10, 8.2) }, eye(lozenge(20, 18, 6, 5)), med(lozenge(20, 18, 2.4, 2)),
  ],
  tree: inHex(
    fig(box(18.7, 9, 2.6, 18.6) + poly([[13.6, 30], [20, 24.6], [26.4, 30]])),
    fig(linePair([[20, 23.6], [12, 16.6]]) + linePair([[20, 18.4], [13, 12.2]]) + linePair([[20, 13.2], [15.4, 9]]), 2.3),
    eye(lozenge(20, 7.6, 2.6) + lozenge(11, 15.8, 2.3) + lozenge(29, 15.8, 2.3) + lozenge(12.6, 10.8, 1.9) + lozenge(27.4, 10.8, 1.9)),
  ),
  hourglass: inHex(
    fig(poly([[9.4, 6], [30.6, 6], [21, 18], [30.6, 30], [9.4, 30], [19, 18]])),
    med(poly([[15.6, 8.6], [24.4, 8.6], [20, 13.8]]) + poly([[15.6, 27.4], [24.4, 27.4], [20, 22.2]])),
    eye(pair([[7, 18], [10.8, 14], [14.6, 18], [10.8, 22]])),
  ),
  water: inHex(
    fig(line([[29.4, 13.8], [29.4, 9.6], [27.2, 7.6], [13, 7.6], [10, 10.4], [10, 14.4], [13, 17.2], [27, 18.8], [30, 21.6], [30, 25.6], [27, 28.4], [12.8, 28.4], [10.6, 26.4], [10.6, 22.2]]), 3.6),
    eye(lozenge(20, 12.7, 2.2, 2) + lozenge(20, 23.3, 2.2, 2)),
  ),
  earring: inHex(
    fig(poly([[20, 9.6], [30, 21.6], [10, 21.6]]) + lozenge(12.4, 27, 2.3, 3) + lozenge(20, 28, 2.3, 3.2) + lozenge(27.6, 27, 2.3, 3)),
    fig(lozenge(20, 7.6, 3.4)), med(lozenge(20, 7.6, 1.3)), eye(poly([[20, 13.6], [25, 19.6], [15, 19.6]])),
  ),
  comb: inHex(
    fig(box(8.4, 15.4, 23.2, 5.2) + TEETH.map((x) => tooth(x, 6.6, 16) + tooth(x, 29.4, 20)).join('')), eye(lozenge(20, 18, 5, 4.4)), fig(lozenge(20, 18, 1.8, 1.6)),
  ),
  horn: inHex(
    fig(linePair([[20, 27], [20, 13.2], [14.8, 8], [9.8, 8], [7.4, 10.6], [7.4, 15], [9.8, 17.4], [13.6, 17.4], [13.6, 13.4]]), 2.9),
    eye(lozenge(20, 26.6, 4.2, 4)), fig(lozenge(20, 26.6, 1.6, 1.5)),
  ),

  // Emblems: story covers, badges and the mark each learner signs with.
  sun: inHex(fig([0, 45, 90, 135, 180, 225, 270, 315].map(ray).join('') + poly([[17.6, 12.2], [22.4, 12.2], [25.8, 15.6], [25.8, 20.4], [22.4, 23.8], [17.6, 23.8], [14.2, 20.4], [14.2, 15.6]])), eye(lozenge(20, 18, 3.6))),
  flame: inHex(fig(poly([[20, 4.6], [27.6, 14.4], [27.6, 22.4], [20, 31], [12.4, 22.4], [12.4, 16.6], [16, 12.8], [17.8, 15.6]])), eye(poly([[20, 16.4], [24, 22], [20, 27.2], [16, 22]]))),
  mountain: inHex(fig(poly([[6.6, 27], [16.2, 9], [21.6, 19.4], [25.2, 13.4], [33.4, 27], [30.8, 30], [9.2, 30]])), eye(poly([[16.2, 9], [19.7, 15.8], [17.6, 17.6], [15.9, 15.9], [14.3, 17.6], [12.6, 15.8]]))),
  wheat: inHex(fig(box(19.2, 10, 1.6, 20.4) + lozenge(20, 7.4, 2.3, 3.6) + kernels(12.4) + kernels(17.6) + kernels(22.8)), eye(box(15.6, 27.4, 8.8, 2.2))),
  tulip: inHex(fig(poly([[12.4, 7.4], [16.4, 11.4], [20, 6], [23.6, 11.4], [27.6, 7.4], [27.6, 16.2], [22.6, 21.2], [17.4, 21.2], [12.4, 16.2]]) + box(19, 20.6, 2, 9.8) + pair([[19.4, 30.4], [12, 23.4], [12, 27.4], [15.4, 30.4]])), eye(lozenge(20, 15, 2.6, 3.4))),
  star: inHex(fig(box(11.4, 9.4, 17.2, 17.2) + lozenge(20, 18, 12.4)), med(lozenge(20, 18, 6.6)), eye(lozenge(20, 18, 3.8))),
  heart: inHex(fig(poly([[20, 30], [8.4, 18.2], [8.4, 11.6], [12.6, 7.4], [16.2, 7.4], [20, 11.2], [23.8, 7.4], [27.4, 7.4], [31.6, 11.6], [31.6, 18.2]])), eye(lozenge(20, 18.4, 4.2))),
  book: inHex(fig(pair([[19, 12], [8.2, 8], [8.2, 24.8], [19, 28.8]])), eye(lozenge(13.6, 18.4, 2.4, 3) + lozenge(26.4, 18.4, 2.4, 3))),
  bird: inHex(fig(lozenge(20, 7.8, 2.8, 3) + poly([[17, 10.4], [23, 10.4], [24.6, 21], [20, 26], [15.4, 21]]) + pair([[17.6, 11.6], [6.6, 8.4], [8.8, 12.8], [5.6, 14.6], [9.8, 17.6], [8.2, 21], [16.6, 19.4]]) + poly([[20, 23], [25.4, 30.4], [14.6, 30.4]])), eye(lozenge(20, 16.4, 2.4, 3.2))),
  snake: inHex(fig(line([[11.6, 28.4], [26.4, 28.4], [29.4, 25.4], [26.4, 22.4], [13.6, 19.8], [10.6, 16.6], [13.6, 13.4], [22, 11.8]]), 3.3), fig(lozenge(25.6, 10, 5, 3.8)), eye(lozenge(25.6, 10, 2, 1.7) + lozenge(20, 25.4, 1.7, 1.4) + lozenge(18, 16.8, 1.7, 1.4))),
  paw: inHex(fig(poly([[12.4, 22.6], [16.6, 18.4], [23.4, 18.4], [27.6, 22.6], [27.6, 25.8], [23.6, 29.6], [16.4, 29.6], [12.4, 25.8]]) + lozenge(10.6, 15.8, 2.5, 3.6) + lozenge(16.7, 10.4, 2.6, 4) + lozenge(23.3, 10.4, 2.6, 4) + lozenge(29.4, 15.8, 2.5, 3.6)), eye(lozenge(20, 24, 3.2, 2.8))),
  house: inHex(fig(poly([[20, 5.6], [31.8, 16.6], [31.8, 30], [8.2, 30], [8.2, 16.6]])), med(poly([[16.8, 30], [16.8, 23.2], [20, 20], [23.2, 23.2], [23.2, 30]])), eye(lozenge(20, 14.2, 2.8))),
};

/** One figure per unit, by the number of the unit: the ten that both tracks have, then those added to Kurmanji. */
export const UNIT_MOTIFS: MotifName[] = ['hand', 'hips', 'chest', 'eye', 'tree', 'hourglass', 'water', 'earring', 'comb', 'horn', 'book', 'bird', 'tulip', 'sun', 'star', 'wheat'];

export const unitMotif = (index: number): MotifName => UNIT_MOTIFS[((index % UNIT_MOTIFS.length) + UNIT_MOTIFS.length) % UNIT_MOTIFS.length];

/** The line a perfect lesson's extra thread follows, just inside the medallion. */
export const THREAD: Record<'hex' | 'diamond', string> = {
  hex: poly([[2.6, 18], [10.2, 5.2], [29.8, 5.2], [37.4, 18], [29.8, 30.8], [10.2, 30.8]]),
  diamond: poly([[3.2, 18], [20, 4.2], [36.8, 18], [20, 31.8]]),
};
export const threadFor = (name: MotifName) => (name === 'eye' ? THREAD.diamond : THREAD.hex);

/** Emblems for things the data names with an icon: avatars, story covers, themes, badges. */
export const AVATAR_MOTIF: Record<string, MotifName> = { sunny: 'sun', flame: 'flame', triangle: 'mountain', leaf: 'wheat', flower: 'tulip', star: 'star', heart: 'heart', book: 'book' };

export const STORY_MOTIF: Record<string, MotifName> = {
  home: 'house', flame: 'flame', paw: 'paw', triangle: 'mountain', sunny: 'sun', basket: 'earring', leaf: 'horn', 'partly-sunny': 'tree', medkit: 'heart',
  'color-palette': 'eye', pulse: 'hand', storefront: 'comb', football: 'star', business: 'chest', school: 'book',
};

export const THEME_MOTIF: Record<string, MotifName> = {
  greetings: 'hand', family: 'hips', body: 'horn', home: 'house', clothing: 'comb', food: 'wheat', nature: 'tree', animals: 'paw', description: 'eye', numbers: 'star',
  time: 'hourglass', verbs: 'water', emotions: 'heart', places: 'mountain', education: 'book', culture: 'flame', function: 'chest',
};

export const BADGE_MOTIF: Record<string, MotifName> = { horn: 'horn', sahmaran: 'snake', sun: 'sun', tree: 'tree', fire: 'flame', eagle: 'bird', kilim: 'book' };
