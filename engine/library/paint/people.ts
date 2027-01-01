// Bodies and clothes, drawn in ink and flat colour round the joints of a recorded movement.
// Cloth is a rubber band round the parts of the body that it covers. So every dress is right from every side, in every movement.
import { TAU, clamp, css, lerp, mixc, noise1, rnd, shade } from '../../src/util.ts';
import { ball, behindHead, head, neck, scarf, skinOf } from './head.ts';
import {
  Path2D,
  add,
  curve,
  join,
  mid,
  oval,
  part,
  poly,
  sub,
  tube,
  unit,
  without,
  wrap,
  type Color,
  type P2,
  type Shape,
  type V3,
} from './kit.ts';
import type { Joint, Side } from './moves.ts';
import { between, half, ink, stroke, type Look, type Pen } from './pen.ts';
import { THINGS } from './things.ts';

export type HandKind = 'rest' | 'open' | 'fist' | 'point' | 'pinch' | 'flat';

/** A thing in a hand. */
export interface Held {
  name: string;
  /** Angle of the swinging, for things that hang. */ swing?: number;
  /** How strong its lamp burns. */ on?: number;
  /** Where a stick stands on the ground. */ foot?: V3;
  /** Of a doll: who it shows, and how much of it is painted (0 = raw clay, 1 = all). */ who?: Look;
  paint?: number;
}

/** What the body does at a moment. */
export interface Doing {
  hands: Record<Side, HandKind>;
  held: Record<Side, Held | null>;
  /** How far loose cloth stays behind, in metres. */ lag: number;
  /** The two ends of a scarf. */ tails?: V3[][];
  /** Very near: only head and shoulders. */ bust?: boolean;
  /** The lamp in the hand is drawn later, over the light of the picture. */ lampLater?: boolean;
}

export interface Drawn {
  mouth: P2;
  head: P2;
  R: number;
  sweat: P2[];
  hands: Record<Side, P2>;
  /** Where the cord of a telephone receiver begins. */ cord?: P2;
}

export const OUTFITS = ['kambal', 'kurta', 'shirt', 'uniform', 'vest', 'coat', 'sweater', 'saree', 'kameez', 'nightie', 'frock', 'school', 'bandi'];
export const HAIR = ['none', 'bald', 'short', 'messy', 'boy', 'bun', 'braid', 'braids', 'ponytail', 'loose'];
export const BEARDS = ['none', 'stubble', 'mustache', 'beard', 'white-beard'];
export const WEARS = ['monkeycap', 'veil', 'glasses', 'bindi', 'nosepin', 'earrings', 'ribbons', 'muffler', 'shawl', 'bangles', 'cap', 'bag', 'ghunghat'];
export const PRINTS = ['stripes', 'checks', 'flowers', 'dots'];
/** What only the comic people can wear. They get their clothes from the look on the map, so names of the map are fine for them too. */
export const COMIC = {
  outfits: [...OUTFITS, 'sherwani', 'lehenga'],
  hair: [...HAIR, 'side', 'long', 'curly', 'bob'],
  wears: [...WEARS, 'safa', 'garland', 'jewels', 'necklace', 'gajra', 'maangtika', 'mehndi'],
  /** What of it is really drawn. The rest is known, but nobody sees it: then the check says so. */
  drawn: ['bag', 'bangles', 'bindi', 'cap', 'earrings', 'garland', 'ghunghat', 'glasses', 'mehndi', 'nosepin', 'safa', 'shawl', 'veil'],
};

/** What was agreed for the clothes: colours when the person has none. [cloth, second cloth, third, fourth, scarf, shoes] */
const USUAL: Record<string, string[]> = {
  kambal: ['#8d7455', '#c0452e', '#7a4427', '#dccfb2', '#c2352b', '#5a3826'],
  kurta: ['#cdb88e', '#ded4bd'],
  shirt: ['#7f93a0', '#4a4a52'],
  uniform: ['#a08a5a', '#a08a5a'],
  vest: ['#e4dcc8', '#c9bd9e'],
  coat: ['#5b5346', '#4a463e'],
  sweater: ['#66755a', '#54493e'],
  saree: ['#a8413c', '#d9a54a', '#6b2a38'],
  kameez: ['#3f7d77', '#dcc291', '#c9a15a'],
  nightie: ['#b7a6b8', '#8d7a90'],
  frock: ['#c98b3f', '#efe2c2', '#8d3f31'],
  school: ['#e6e2d6', '#3c4f6b', '#a33a32'],
  bandi: ['#e9dfc8', '#efe6d4', '#6a4a33'],
};

/** Colour number i of the clothes. The dead have no colours, only grey clay. */
export function cloth(l: Look, i: number): string {
  if (l.ghost) return ['#a5aaa0', '#8b918b', '#767c78', '#969b92', '#8b918b', '#6a6f6b'][i] ?? '#8b918b';
  const own = l.colors?.[i],
    usual = USUAL[l.outfit ?? 'kurta'] ?? USUAL.kurta;
  return own ?? usual[i] ?? (i === 4 ? '#b8392e' : i === 5 ? '#5a3826' : usual[i % usual.length]);
}

// ------------------------------------------------------------------ the measures of a body, in metres for a grown person
interface Frame {
  chest: [number, number];
  waist: [number, number];
  hips: [number, number];
  ball: number;
  arm: [number, number, number];
  leg: [number, number, number];
  belly: number;
}

export function frameOf(l: Look): Frame {
  const old = l.age === 'old';
  if (l.age === 'child')
    return {
      chest: [0.158, 0.13],
      waist: [0.15, 0.135],
      hips: [0.155, 0.135],
      ball: 0.056,
      arm: [0.05, 0.044, 0.036],
      leg: [0.076, 0.058, 0.042],
      belly: 0.012,
    };
  if (l.sex === 'f')
    return {
      chest: [0.142, 0.125],
      waist: old ? [0.142, 0.13] : [0.112, 0.1],
      hips: old ? [0.165, 0.145] : [0.158, 0.138],
      ball: 0.05,
      arm: [0.044, 0.037, 0.028],
      leg: [0.082, 0.058, 0.042],
      belly: old ? 0.02 : 0,
    };
  if (l.build === 'big')
    return {
      chest: [0.192, 0.165],
      waist: [0.232, 0.222],
      hips: [0.205, 0.175],
      ball: 0.07,
      arm: [0.066, 0.055, 0.04],
      leg: [0.102, 0.074, 0.05],
      belly: 0.055,
    };
  if (l.build === 'thin')
    return {
      chest: [0.15, 0.108],
      waist: [0.122, 0.095],
      hips: [0.135, 0.112],
      ball: 0.05,
      arm: [0.043, 0.036, 0.029],
      leg: [0.068, 0.05, 0.036],
      belly: 0,
    };
  return {
    chest: [0.17, 0.128],
    waist: [0.148, 0.122],
    hips: [0.155, 0.126],
    ball: 0.06,
    arm: [0.052, 0.044, 0.033],
    leg: [0.078, 0.057, 0.04],
    belly: 0.008,
  };
}

type Disc = [number, number, number, number];

/** A round part of the body as a disc on the paper. across = half width from the front, deep = half width from the side. */
function disc(p: Pen, q: V3, across: number, deep: number, high: number): Disc {
  const [x, y] = p.P(q),
    s = p.size;
  return [x, y, half(p, [1, 0], across * s, deep * s), high * s * p.k];
}

const dot = (p: Pen, q: V3, r: number): Disc => {
  const [x, y] = p.P(q),
    R = r * p.size * p.k;
  return [x, y, R, R];
};

const band = (discs: Disc[]): Shape => curve(wrap(discs, 20), true, 0.85);

/** Points of a leg: 0 = hip, 1 = knee, 2 = ankle. */
export function onLeg(p: Pen, side: Side, k: number): V3 {
  const { b } = p,
    hip = b[`${side}UpLeg`],
    knee = b[`${side}Leg`],
    foot = b[`${side}Foot`];
  return k <= 1 ? mid(hip, knee, k) : mid(knee, foot, k - 1);
}

const SIDES: Side[] = ['Left', 'Right'];

/** A point of a leg on the paper. We see the ground a little from above: a foot that is nearer to us lies lower. */
function legAt(p: Pen, side: Side, k: number): P2 {
  const q = onLeg(p, side, k),
    [x, y] = p.P(q);
  return [x, y + q[2] * GROUND * p.k * Math.min(1, k)];
}

const GROUND = 0.16;

/** The same as a round spot, for cloth that lies over the leg. */
const legDot = (p: Pen, side: Side, k: number, r: number): Disc => {
  const [x, y] = legAt(p, side, k),
    R = r * p.size * p.k;
  return [x, y, R, R];
};

const middle = (p: Pen, a: Joint, b: Joint, k = 0.5) => mid(p.b[a], p.b[b], k);

/** The thighs lie flat: the person sits. */
export const sits = (p: Pen) =>
  Math.abs(p.b.LeftUpLeg[1] - p.b.LeftLeg[1]) < 0.24 * p.size && Math.abs(p.b.RightUpLeg[1] - p.b.RightLeg[1]) < 0.24 * p.size;

/** The shoulder lies lower than the neck and a little nearer to it than the recorded joint. */
const shoulder = (p: Pen, side: Side): V3 => add(mid(p.b[`${side}Arm`], p.b.Neck, 0.1), [0, -0.034 * p.size, 0]);

/** The two halves of the trunk: neck to waist, waist to hips. "loose" = how far the cloth stands off. */
function trunk(p: Pen, loose = 0): { upper: Disc[]; lower: Disc[] } {
  const { b, look } = p,
    f = frameOf(look),
    s = p.size,
    fwd = (q: V3, k: number) => add(q, b.fwd, k * s);
  const chest = disc(p, fwd(middle(p, 'Spine', 'Spine1', 0.45), 0.006), f.chest[0] + loose * 0.4, f.chest[1] + loose * 0.5, 0.1);
  const waist = disc(p, fwd(middle(p, 'Hips', 'Spine', 0.35), f.belly), f.waist[0] + loose, f.waist[1] + loose, 0.07),
    hips = disc(p, middle(p, 'LeftUpLeg', 'RightUpLeg'), f.hips[0] + loose, f.hips[1] + loose, 0.075);
  const collar = dot(p, add(b.Neck, [0, 0.078 * s, 0]), 0.05),
    shoulders = SIDES.map(q => dot(p, shoulder(p, q), f.ball + loose * 0.3));
  return { upper: [collar, ...shoulders, chest, waist], lower: [waist, hips] };
}

/** Cuts cloth along its lower edge. The edge goes through one point on each leg and hangs a little. */
function hem(p: Pen, s: Shape, k: number, sag = 0.012): { shape: Shape; a: P2; b: P2 } {
  const l = legAt(p, 'Left', k),
    r = legAt(p, 'Right', k),
    [a, b] = l[0] < r[0] ? [l, r] : [r, l],
    far = 3 * p.k,
    calm = k > 1.2 ? 0.35 : 1,
    slope = calm * clamp((b[1] - a[1]) / Math.max(24, b[0] - a[0]), -0.5, 0.5),
    y = lerp((a[1] + b[1]) / 2, Math.max(a[1], b[1]), 1 - calm),
    x = (a[0] + b[0]) / 2;
  const line = (X: number) =>
    y + (X - x) * slope + sag * p.k * (Math.cos((X - x) / (0.2 * p.k)) + 0.35 * Math.sin((X - x) / (0.045 * p.k) + p.t * 2));
  const edge: P2[] = [];
  for (let i = 0; i <= 24; i++) {
    const X = lerp(s.box[0] - 4, s.box[2] + 4, i / 24);
    edge.push([X, line(X)]);
  }
  return {
    shape: without(s, poly([...edge, [s.box[2] + 4, y + far], [s.box[0] - 4, y + far]])),
    a: [s.box[0], line(s.box[0])],
    b: [s.box[2], line(s.box[2])],
  };
}

/** Folds: lines from one edge of the cloth to the other. They begin at different heights, so they never look like a comb. */
function folds(p: Pen, a: P2, b: P2, c: P2, d: P2, n: number, o: { bend?: number; dark?: number; seed?: number; from?: number } = {}) {
  const seed = o.seed ?? 0;
  for (let i = 0; i < n; i++) {
    const u = clamp((i + 0.5) / n + (0.55 / n) * (rnd(i + seed) * 2 - 1), 0.03, 0.97),
      up = between(a, b, u),
      to = between(c, d, clamp(u + 0.05 * (rnd(i * 5 + seed) - 0.5))),
      begin = (o.from ?? 0) + (1 - (o.from ?? 0)) * 0.55 * rnd(i * 3 + seed + 2) * (i % 3 ? 1 : 0.1);
    const from = between(up, to, begin),
      shake = 0.012 * p.k * noise1(p.t * 2.2, i + seed);
    stroke(
      p,
      [from, [lerp(from[0], to[0], 0.45) + (o.bend ?? 0.02) * p.k * (u - 0.5) * 2, lerp(from[1], to[1], 0.5)], [to[0] + shake, to[1]]],
      `rgba(34,18,24,${(o.dark ?? 0.26) * (0.6 + 0.8 * rnd(i * 3 + 1))})`,
      0.7 + 1.1 * rnd(i * 7),
    );
  }
}

/** A printed cloth. The print goes with the body, not with the picture. */
function printed(p: Pen, s: Shape, kind: string | undefined, col: string, at: P2) {
  if (!kind || p.flat) return;
  const g = p.g,
    u = p.k * p.size,
    [x0, y0, x1, y1] = s.box;
  g.fillStyle = css(col, 0.55);
  g.strokeStyle = css(col, 0.5);
  g.lineWidth = 0.006 * u;
  if (kind === 'flowers' || kind === 'dots') {
    const step = 0.052 * u;
    for (let j = Math.floor((y0 - at[1]) / step); j <= (y1 - at[1]) / step; j++)
      for (let i = Math.floor((x0 - at[0]) / step); i <= (x1 - at[0]) / step; i++) {
        const x = at[0] + (i + (j % 2 ? 0.5 : 0)) * step,
          y = at[1] + j * step,
          r = 0.0075 * u;
        if (kind === 'dots') {
          g.beginPath();
          g.arc(x, y, r, 0, TAU);
          g.fill();
          continue;
        }
        for (let q = 0; q < 4; q++) {
          g.beginPath();
          g.arc(x + Math.cos((q * TAU) / 4) * r, y + Math.sin((q * TAU) / 4) * r, r * 0.72, 0, TAU);
          g.fill();
        }
      }
    return;
  }
  const step = (kind === 'checks' ? 0.036 : 0.03) * u;
  g.beginPath();
  for (let x = at[0] + Math.floor((x0 - at[0]) / step) * step; x < x1; x += step) {
    g.moveTo(x, y0);
    g.lineTo(x + (y1 - y0) * 0.04 * p.dir, y1);
  }
  if (kind === 'checks')
    for (let y = at[1] + Math.floor((y0 - at[1]) / step) * step; y < y1; y += step) {
      g.moveTo(x0, y);
      g.lineTo(x1, y);
    }
  g.stroke();
}

// ------------------------------------------------------------------ arms and hands
/** Cuts the round end of a tube: a sleeve and a trouser leg end in a straight edge. */
function straight(s: Shape, pts: P2[], r: number[]): Shape {
  const n = pts.length - 1,
    e = pts[n],
    a = pts[n - 1],
    l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1,
    x = (e[0] - a[0]) / l,
    y = (e[1] - a[1]) / l;
  const w = r[n] * 1.5,
    q = (u: number, v: number): P2 => [e[0] + x * u - y * v, e[1] + y * u + x * v];
  return without(s, curve([q(0, -w), q(r[n] * 0.16, 0), q(0, w), q(w, w), q(w, -w)], true, 0.5));
}

/** A sleeve, an arm or a trouser leg: two tubes melted at the elbow or knee. So nothing gets lost, however far it bends. */
function limbShape(pts: P2[], r: number[], cut: boolean): Shape {
  if (pts.length < 3) return cut ? straight(tube(pts, r), pts, r) : tube(pts, r);
  const m = pts.length >> 1,
    low = tube(pts.slice(m), r.slice(m));
  return join([tube(pts.slice(0, m + 1), r.slice(0, m + 1)), cut ? straight(low, pts.slice(m), r.slice(m)) : low]);
}

/** Draws a limb. "open": no ink line round the start, so the cloth flows out of the shoulder without a ring. */
function limb(
  p: Pen,
  pts: P2[],
  r: number[],
  col: Color,
  at: V3,
  o: { open?: boolean; cut?: boolean; soft?: number; inside?: () => void } = {},
) {
  const s = limbShape(pts, r, !!o.cut);
  if (p.flat || !o.open) {
    ink(p, s, col, at, { soft: o.soft ?? p.k * 0.05, inside: o.inside });
    return;
  }
  const g = p.g,
    m = p.line * 4,
    away = new Path2D();
  away.rect(s.box[0] - m, s.box[1] - m, s.box[2] - s.box[0] + 2 * m, s.box[3] - s.box[1] + 2 * m);
  away.arc(pts[0][0], pts[0][1], r[0] * 1.12, 0, TAU);
  g.save();
  g.clip(away, 'evenodd');
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = '#140c12';
  g.lineWidth = p.line * 2;
  g.stroke(s.path);
  g.restore();
  ink(p, s, col, at, { line: 0, soft: o.soft ?? p.k * 0.05, inside: o.inside });
}

/** How the hand is turned: along the lower arm, the thumb to the body or to the front. */
export function handAxes(p: Pen, side: Side): { u: P2; v: P2; at: P2 } {
  const { b } = p,
    H = p.P(b[`${side}Hand`]),
    E = p.P(b[`${side}ForeArm`]);
  let u: P2 = [H[0] - E[0], H[1] - E[1]];
  const l = Math.hypot(u[0], u[1]),
    full = 0.1 * p.k * p.size;
  u = l < full ? [u[0] / full + p.dir * 0.25 * (1 - l / full), u[1] / full + 0.6 * (1 - l / full)] : [u[0] / l, u[1] / l];
  const m = Math.hypot(u[0], u[1]) || 1;
  u = [u[0] / m, u[1] / m];
  const N = p.P(b.Neck),
    inward = Math.sign(N[0] - H[0]) || 1,
    fromSide = Math.abs(b.fwd[0]) > 0.6,
    want: P2 = [fromSide ? p.dir : inward, -0.55],
    v: P2 = [-u[1], u[0]];
  return { u, v: v[0] * want[0] + v[1] * want[1] >= 0 ? v : [-v[0], -v[1]], at: H };
}

const FINGERS: Record<HandKind, { spread: number; curl: number[]; long: number; thumb: number }> = {
  rest: { spread: 0.012, curl: [0.3, 0.4, 0.5, 0.6], long: 0.86, thumb: 0.22 },
  open: { spread: 0.2, curl: [0, 0, 0, 0.05], long: 1, thumb: 1.05 },
  flat: { spread: 0.02, curl: [0, 0, 0, 0], long: 1, thumb: 0.35 },
  point: { spread: 0.02, curl: [0, 2.3, 2.4, 2.5], long: 1, thumb: 0.3 },
  pinch: { spread: 0.06, curl: [0.75, 0.9, 1.1, 1.3], long: 0.92, thumb: 0.35 },
  fist: { spread: 0, curl: [2, 2, 2, 2], long: 0.8, thumb: 0.2 },
};

/** A hand with palm, four fingers and a thumb. One ink line goes round all of it. */
export function handShape(p: Pen, side: Side, kind: HandKind): { shape: Shape; lines: P2[][]; tip: P2; palm: P2 } {
  const { u, v, at } = handAxes(p, side),
    L = 0.168 * p.size * p.k * (p.look.sex === 'f' ? 0.9 : p.look.build === 'big' ? 1.08 : 1),
    F = FINGERS[kind];
  const q = (x: number, y: number): P2 => [at[0] + (u[0] * x + v[0] * y) * L, at[1] + (u[1] * x + v[1] * y) * L],
    shapes: Shape[] = [curve([q(-0.04, 0.13), q(0.2, 0.19), q(0.47, 0.19), q(0.55, 0.02), q(0.47, -0.18), q(0.2, -0.18), q(-0.04, -0.13)])],
    lines: P2[][] = [];
  let tip = q(0.95, 0);
  [0.138, 0.046, -0.046, -0.135].forEach((y, i) => {
    const len = [0.46, 0.52, 0.47, 0.37][i] * F.long,
      a = (1.5 - i) * F.spread,
      c = F.curl[i],
      mid1: P2 = [0.46 + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5],
      end: P2 = [mid1[0] + Math.cos(a - c) * len * 0.5, mid1[1] + Math.sin(a - c) * len * 0.5];
    shapes.push(tube([q(0.4, y), q(...mid1), q(...end)], [0.062 * L, 0.056 * L, 0.044 * L]));
    if (!i) tip = q(...end);
    else lines.push([q(0.5, y + 0.052), q(mid1[0], mid1[1] + 0.055)]);
  });
  const t = F.thumb;
  if (kind === 'pinch')
    shapes.push(tube([q(0.08, 0.12), q(0.4, 0.26), q(0.72, 0.15)], [0.075 * L, 0.066 * L, 0.05 * L])); // the thumb meets the first finger
  else
    shapes.push(
      tube([q(0.08, 0.12), q(0.24, 0.2 + 0.1 * t), q(0.26 + 0.2 * (1.2 - t), 0.22 + 0.24 * t)], [0.075 * L, 0.068 * L, 0.05 * L]),
    );
  return { shape: join(shapes), lines, tip, palm: q(0.3, 0.02) };
}

function hand(p: Pen, side: Side, kind: HandKind, col: Color): P2 {
  const at = p.b[`${side}Hand`];
  if (kind === 'fist') {
    fist(p, p.P(at), col, at);
    return p.P(at);
  }
  const h = handShape(p, side, kind);
  ink(p, h.shape, col, at, { soft: p.k * 0.02, rim: p.k * 0.008, dark: 0.5 });
  if (!p.flat) for (const l of h.lines) stroke(p, l, 'rgba(40,18,16,.6)', 0.7);
  return h.tip;
}

/** A closed hand round a stick or a handle. */
export function fist(p: Pen, h: P2, col: Color, at: V3 | P2) {
  const k = p.k * p.size;
  ink(
    p,
    curve([
      [h[0] - k * 0.046, h[1] - k * 0.03],
      [h[0], h[1] - k * 0.052],
      [h[0] + k * 0.046, h[1] - k * 0.026],
      [h[0] + k * 0.044, h[1] + k * 0.028],
      [h[0], h[1] + k * 0.04],
      [h[0] - k * 0.046, h[1] + k * 0.026],
    ]),
    col,
    at,
    { soft: 8 },
  );
  if (!p.flat)
    for (const x of [-0.016, 0.006, 0.027])
      stroke(
        p,
        [
          [h[0] + x * k, h[1] - k * 0.006],
          [h[0] + (x + 0.003) * k, h[1] + k * 0.03],
        ],
        'rgba(30,14,14,.75)',
        0.8,
      );
}

interface Sleeve {
  col: Color;
  /** How far it goes: 1 = elbow, 2 = wrist. */ to: number;
  loose: number;
  cuff?: Color;
  print?: string;
  printCol?: string;
}

/** A whole arm: skin, thing in the hand, hand, sleeve. */
function arm(p: Pen, d: Doing, side: Side, sleeve: Sleeve | null, tone: number): P2 {
  const { b, look, k } = p,
    f = frameOf(look),
    s = p.size,
    S = p.P(add(shoulder(p, side), [0, -0.004 * s, 0])),
    E = p.P(b[`${side}ForeArm`]),
    H = p.P(b[`${side}Hand`]),
    skin = shade(skinOf(p), tone),
    R = (r: number) => r * s * k,
    held = d.held[side];
  const full = !!sleeve && sleeve.to >= 1.9;
  limb(
    p,
    full ? [between(E, H, 0.5), H] : [S, E, H],
    full ? [R(f.arm[1]), R(f.arm[2])] : [R(f.ball * 0.86), R(f.arm[1]), R(f.arm[2])],
    skin,
    b[`${side}ForeArm`],
    { open: !sleeve },
  );
  if (look.wears?.includes('bangles') && !p.flat)
    for (const u of [0.8, 0.85, 0.9]) {
      const c = between(E, H, u),
        l = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1,
        n: P2 = [-(H[1] - E[1]) / l, (H[0] - E[0]) / l],
        w = R(f.arm[2]) * 1.12;
      stroke(
        p,
        [
          [c[0] - n[0] * w, c[1] - n[1] * w],
          [c[0] + n[0] * w, c[1] + n[1] * w],
        ],
        u === 0.85 ? '#c4313a' : '#e2b450',
        1.9,
      );
    }
  const thing = held ? THINGS[held.name] : null;
  if (held && thing && !thing.front && !(d.lampLater && thing.light)) thing.draw(p, held, b[`${side}Hand`], side);
  const tip = hand(p, side, d.hands[side], skin);
  if (held && thing?.front) thing.draw(p, held, b[`${side}Hand`], side);
  if (sleeve) {
    const u = sleeve.to,
      end = u <= 1 ? between(S, E, u) : between(E, H, Math.min(0.96, u - 1)),
      w = sleeve.loose,
      pts = u <= 1 ? [S, between(S, E, u * 0.5), end] : [S, E, end],
      r =
        u <= 1
          ? [R(f.ball + w * 0.3), R(f.arm[0] + w), R(f.arm[0] + w * 1.1)]
          : [R(f.ball + w * 0.3), R(f.arm[1] + w), R(f.arm[2] + w * 1.15)];
    limb(p, pts, r, shade(sleeve.col, tone), b[`${side}ForeArm`], {
      open: true,
      cut: true,
      inside: () => {
        if (sleeve.print) printed(p, limbShape(pts, r, false), sleeve.print, sleeve.printCol ?? '#ffffff', S);
        const n = pts.length - 1,
          q = pts[n],
          a = pts[n - 1],
          l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1,
          x = (q[0] - a[0]) / l,
          y = (q[1] - a[1]) / l,
          W = r[n] * 1.3;
        if (sleeve.cuff) {
          p.g.strokeStyle = css(shade(sleeve.cuff as string, tone));
          p.g.lineWidth = R(0.018);
          p.g.beginPath();
          p.g.moveTo(q[0] - y * W, q[1] + x * W);
          p.g.lineTo(q[0] + y * W, q[1] - x * W);
          p.g.stroke();
        }
        // folds at the elbow
        if (u > 1)
          for (const [o, z] of [
            [-0.2, 0.9],
            [0.02, 1.1],
            [0.24, 0.8],
          ]) {
            const c: P2 = [
                E[0] + (o < 0 ? S[0] - E[0] : H[0] - E[0]) * Math.abs(o),
                E[1] + (o < 0 ? S[1] - E[1] : H[1] - E[1]) * Math.abs(o),
              ],
              m = r[1];
            stroke(
              p,
              [
                [c[0] - y * m, c[1] + x * m],
                [c[0] - y * m * 0.2 + x * m * 0.3, c[1] + x * m * 0.2 + y * m * 0.3],
                [c[0] + y * m * 0.4, c[1] - x * m * 0.4],
              ],
              'rgba(30,16,22,.36)',
              z,
            );
          }
      },
    });
  }
  return tip;
}

// ------------------------------------------------------------------ legs and feet
type Shoe = 'bare' | 'chappal' | 'shoes';

function foot(p: Pen, side: Side, kind: Shoe, tone: number) {
  const { b, look } = p,
    s = p.size,
    ankle = b[`${side}Foot`],
    toe = b[`${side}ToeBase`],
    way = unit(sub(toe, ankle)),
    low = (q: V3, dy = 0): V3 => [q[0], q[1] + dy * s, q[2]];
  // the floor is seen a little from above: what is nearer lies lower on the paper
  const P = (q: V3): P2 => {
      const [x, y] = p.P(q);
      return [x, y + q[2] * GROUND * p.k];
    },
    flat: V3 = unit([way[0], 0, way[2]]),
    at = (q: V3, r: number, ry = r): Disc => {
      const [x, y] = P(q);
      return [x, y, r * s * p.k, ry * s * p.k];
    };
  const heel = low(add(ankle, flat, -0.045 * s), -0.03),
    tip = low(add(toe, flat, 0.075 * s), 0.004),
    skin = shade(skinOf(p), tone),
    w = look.sex === 'f' ? 0.9 : 1,
    shoe = shade(cloth(look, 5), tone);
  const body = band([
    at(low(ankle, -0.004), 0.034 * w, 0.032),
    at(heel, 0.032 * w, 0.026),
    at(toe, 0.038 * w, 0.024),
    at(tip, 0.027 * w, 0.017),
  ]);
  if (kind === 'shoes') {
    ink(p, body, shoe, ankle, { soft: p.k * 0.025 });
    return;
  }
  if (kind === 'chappal')
    ink(
      p,
      band([at(low(heel, -0.018), 0.034 * w, 0.014), at(low(toe, -0.012), 0.041 * w, 0.014), at(low(tip, -0.01), 0.032 * w, 0.013)]),
      shoe,
      ankle,
      { soft: 5 },
    );
  ink(p, body, skin, ankle, { soft: p.k * 0.025 });
  if (p.flat) return;
  if (kind === 'chappal') stroke(p, [P(add(low(ankle, -0.022), flat, 0.01 * s)), P(low(toe, 0.026)), P(low(tip, 0.004))], css(shoe), 3.2);
  else
    for (const o of [-0.4, 0.1, 0.5]) {
      const q = P(add(tip, b.side, o * 0.035 * s));
      stroke(
        p,
        [
          [q[0], q[1] - 0.006 * p.k * s],
          [q[0], q[1] + 0.012 * p.k * s],
        ],
        'rgba(40,18,14,.55)',
        0.6,
      );
    }
}

function bareLeg(p: Pen, side: Side, tone: number) {
  const f = frameOf(p.look),
    r = (x: number) => x * p.size * p.k,
    a = onLeg(p, side, 0.2);
  limb(
    p,
    [legAt(p, side, 0.2), legAt(p, side, 1), legAt(p, side, 1.35), legAt(p, side, 2)],
    [r(f.leg[0] * 0.9), r(f.leg[1] * 0.92), r(f.leg[1]), r(f.leg[2] * 0.82)],
    shade(skinOf(p), tone),
    a,
  );
}

/** One leg of trousers, a pajama or a salwar. */
function trouser(p: Pen, side: Side, col: Color, loose: number, tone: number, to = 1.93) {
  const f = frameOf(p.look),
    r = (x: number) => x * p.size * p.k,
    pts = [0, 0.5, 1, 1.5, to].map(k => legAt(p, side, k));
  limb(
    p,
    pts,
    [
      r(f.leg[0] + loose * 0.5),
      r(f.leg[0] * 0.92 + loose * 0.8),
      r(f.leg[1] + loose),
      r(f.leg[1] * 0.92 + loose),
      r(f.leg[2] + loose * 0.9),
    ],
    shade(col as string, tone),
    onLeg(p, side, 1),
    {
      cut: true,
      soft: p.k * 0.045,
      inside: () => {
        const [, , K, , A] = pts,
          w = r(0.05);
        stroke(
          p,
          [
            [K[0] - w, K[1] - w * 0.2],
            [K[0], K[1] + w * 0.25],
            [K[0] + w * 0.8, K[1] - w * 0.3],
          ],
          'rgba(20,12,20,.3)',
          1,
        );
        stroke(
          p,
          [
            [A[0] - w, A[1] - w * 1.3],
            [A[0], A[1] - w * 0.8],
            [A[0] + w * 0.9, A[1] - w * 1.4],
          ],
          'rgba(20,12,20,.3)',
          1,
        );
      },
    },
  );
}

interface Skirt {
  col: string;
  /** 1 = to the knee, 1.9 = to the feet. */ to: number;
  flare: number;
  border?: string;
  border2?: string;
  print?: string;
  printCol?: string;
  lines?: number;
}

/** One cloth round both legs: dhoti, lungi, sari, frock, long shirt. */
function skirt(p: Pen, d: Doing, o: Skirt) {
  const f = frameOf(p.look),
    sit = sits(p),
    { lower } = trunk(p, 0.014),
    discs: Disc[] = [...lower],
    lag = d.lag * p.k * p.dir;
  for (const side of SIDES)
    for (const u of [0.4, 0.75, 1, 1.35, 1.7, 1.95]) {
      if (u > o.to + (sit ? 0.05 : 0.2)) continue;
      const q = legDot(
        p,
        side,
        Math.min(u, 2),
        f.leg[0] + 0.012 + o.flare * Math.pow(u / Math.max(1, o.to), 1.4) - (u > 1.2 && !o.flare ? 0.012 : 0),
      );
      q[0] -= lag * 0.6 * (u / 2);
      discs.push(q);
    }
  let s = band(discs),
    edge: { a: P2; b: P2 } | null = null;
  if (!sit) {
    const h = hem(p, s, o.to);
    s = h.shape;
    edge = h;
  }
  const w = lower[0],
    at = p.b.Hips;
  ink(p, s, o.col, at, {
    soft: p.k * 0.075,
    inside: () => {
      if (o.print) printed(p, s, o.print, o.printCol ?? '#ffffff', p.P(at));
      const a: P2 = [w[0] - w[2], w[1]],
        b: P2 = [w[0] + w[2], w[1]],
        low = s.box[3];
      if (edge) folds(p, a, b, [edge.a[0] + 4, edge.a[1]], [edge.b[0] - 4, edge.b[1]], o.lines ?? 8, { seed: 3, bend: 0.03 });
      else {
        const kn = SIDES.map(q => legAt(p, q, 1));
        folds(p, a, b, kn[0][0] < kn[1][0] ? kn[0] : kn[1], kn[0][0] < kn[1][0] ? kn[1] : kn[0], 5, { seed: 5 });
        stroke(p, [kn[0], [(kn[0][0] + kn[1][0]) / 2, (kn[0][1] + kn[1][1]) / 2 + 0.06 * p.k], kn[1]], 'rgba(20,10,18,.4)', 1.4);
      }
      if (o.border && edge)
        for (const [up, wide, col] of [
          [0.016, 0.03, o.border],
          [0.048, 0.008, o.border2 ?? o.border],
        ] as [number, number, string][]) {
          p.g.strokeStyle = css(col, 0.95);
          p.g.lineWidth = wide * p.k * p.size;
          p.g.beginPath();
          p.g.moveTo(edge.a[0] - 6, edge.a[1] - up * p.k);
          p.g.quadraticCurveTo(
            (edge.a[0] + edge.b[0]) / 2,
            (edge.a[1] + edge.b[1]) / 2 - (up - 0.022) * p.k,
            edge.b[0] + 6,
            edge.b[1] - up * p.k,
          );
          p.g.stroke();
        }
      void low;
    },
  });
}

// ------------------------------------------------------------------ the upper clothes
interface Top {
  col: string;
  /** Where it ends: 0.15 = hips, 0.8 = over the knee. */ to: number;
  loose: number;
  print?: string;
  printCol?: string;
}

function top(p: Pen, o: Top, inside?: (box: Shape['box']) => void) {
  const f = frameOf(p.look),
    sit = sits(p),
    t = trunk(p, o.loose),
    low: Disc[] = [...t.lower];
  if (o.to > 0.3)
    for (const side of SIDES)
      for (const u of [0.35, 0.7, 1]) if (u <= o.to + 0.25) low.push(legDot(p, side, u, f.leg[0] + o.loose * 1.2 + 0.008));
  let s = join([band(t.upper), band(low)]),
    edge: { a: P2; b: P2 } | null = null;
  if (!sit) {
    const h = hem(p, s, o.to, 0.008);
    s = h.shape;
    edge = h;
  }

  ink(p, s, o.col, middle(p, 'Hips', 'Spine1'), {
    soft: p.k * 0.085,
    dark: 0.66,
    inside: () => {
      if (o.print) printed(p, s, o.print, o.printCol ?? '#ffffff', p.P(p.b.Spine));
      const w = t.lower[0];
      if (edge)
        folds(p, [w[0] - w[2], w[1]], [w[0] + w[2], w[1]], [edge.a[0] + 3, edge.a[1]], [edge.b[0] - 3, edge.b[1]], o.to > 0.5 ? 6 : 3, {
          seed: 11,
          bend: 0.015,
          dark: 0.3,
          from: 0.3,
        });
      const c = t.upper[3];
      for (const q of [-1, 1])
        stroke(
          p,
          [
            [c[0] + q * c[2] * 0.85, c[1] - c[3] * 0.4],
            [c[0] + q * c[2] * 0.5, c[1] + c[3] * 0.3],
            [c[0] + q * c[2] * 0.62, c[1] + c[3] * 1.2],
          ],
          'rgba(30,16,22,.26)',
          1.1,
        );
      inside?.(s.box);
    },
  });
  return s;
}

/** A point on the front of the chest: x to the person's left (-1 to 1), y from the neck (0) to the hips (1). */
function front(p: Pen, x: number, y: number): P2 {
  const { b } = p,
    f = frameOf(p.look),
    s = p.size,
    up = add(b.Neck, [0, 0.07 * s, 0]),
    c =
      y < 0.5
        ? mid(up, middle(p, 'Hips', 'Spine', 0.9), y * 2)
        : mid(middle(p, 'Hips', 'Spine', 0.9), middle(p, 'LeftUpLeg', 'RightUpLeg'), y * 2 - 1),
    wide = lerp(f.chest[0], f.hips[0], y) * clamp(0.55 + y * 2.4),
    deep = lerp(f.chest[1], f.hips[1], y) + f.belly * Math.sin(y * Math.PI);
  return p.P(add(add(c, b.side, x * wide * s), b.fwd, Math.sqrt(Math.max(0, 1 - x * x * 0.9)) * deep * s));
}

/** Does the viewer see the chest? */
const seen = (p: Pen) => p.b.fwd[2] > -0.15;

function buttons(p: Pen, col: string, n: number, from = 0.06, to = 0.95) {
  if (!seen(p)) return;
  stroke(p, [front(p, 0, from), front(p, 0.02, (from + to) / 2), front(p, 0, to)], 'rgba(26,14,20,.6)', 1.1);
  p.g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const q = front(p, 0.05, lerp(from + 0.06, to - 0.05, i / (n - 1)));
    p.g.beginPath();
    p.g.arc(q[0], q[1], 0.0075 * p.k * p.size, 0, TAU);
    p.g.fill();
  }
}

/** A round open neck: skin, and a thin border in another colour. */
function openNeck(p: Pen, deep: number, border: string) {
  const line = [front(p, -0.72, -0.03), front(p, -0.4, deep * 0.72), front(p, 0, deep), front(p, 0.4, deep * 0.72), front(p, 0.72, -0.03)];
  p.g.fillStyle = css(shade(p.flat ?? p.look.skin ?? '#a9714b', 0.86));
  p.g.fill(curve([...line, front(p, 0, -0.12)], true, 0.8).path);
  p.g.strokeStyle = border;
  p.g.lineWidth = 0.013 * p.k * p.size;
  p.g.stroke(curve(line, false).path);
}

function collar(p: Pen, col: Color) {
  if (!seen(p)) return;
  for (const s of [1, -1]) {
    const pts = [front(p, 0.05 * s, -0.05), front(p, 0.42 * s, -0.1), front(p, 0.5 * s, 0.1), front(p, 0.12 * s, 0.16)];
    if (p.b.fwd[2] > 0.25 || s * p.dir < 0) ink(p, poly(pts), col, p.b.Neck, { line: p.line * 0.7, soft: 5 });
  }
}

/** The end of the sari: round the waist, over the chest to the left shoulder, and down the back. */
function pallu(p: Pen, d: Doing, col: string, border: string, back: boolean) {
  const { b } = p,
    s = p.size,
    L = add(shoulder(p, 'Left'), [0, 0.05 * s, 0]);
  if (back) {
    // the part that hangs behind: from the shoulder to the knees
    const lag = d.lag * s,
      q: V3[] = [
        add(add(L, b.side, -0.03 * s), b.fwd, -0.02 * s),
        add(add(mid(L, b.Spine, 0.6), b.fwd, -0.13 * s), b.side, 0.015 * s),
        add(add(add(b.Hips, b.fwd, -0.165 * s - lag * 0.7), b.side, 0.045 * s), [0, -0.06 * s, 0]),
        add(add(add(b.Hips, b.fwd, -0.18 * s - lag * 1.6), b.side, 0.04 * s), [0, -0.42 * s, 0]),
      ];
    const floor = sits(p) ? Math.max(0.05, b.Hips[1] - 0.16 * s) : 0.05 * s;
    for (const v of q) v[1] = Math.max(floor, v[1]);
    const pts = q.map(p.P),
      w = [0.05, 0.075, 0.085, 0.095].map(x => half(p, [1, 0], x * s, 0.022 * s)),
      e = pts[3],
      W = w[3];
    ink(
      p,
      curve([...pts.map(([x, y], i): P2 => [x - w[i], y]), ...pts.map(([x, y], i): P2 => [x + w[i], y]).reverse()], true, 0.9),
      shade(col, 0.88),
      b.Hips,
      {
        inside: () => {
          folds(p, [pts[0][0] - w[0], pts[0][1]], [pts[0][0] + w[0], pts[0][1]], [e[0] - W, e[1]], [e[0] + W, e[1]], 4, { seed: 8 });
          p.g.fillStyle = css(border);
          p.g.fillRect(e[0] - W * 1.4, e[1] - 0.055 * p.k * s, W * 2.8, 0.03 * p.k * s);
        },
      },
    );
    return;
  }
  if (!seen(p)) return;
  const l = p.P(add(L, b.side, 0.03 * s)),
    edge = [front(p, -1, 0.5), front(p, -0.42, 0.34), front(p, 0.14, 0.17), front(p, 0.5, 0.04), l],
    low = [front(p, 1, 0.42), front(p, 1, 0.8), front(p, 0.4, 1.02), front(p, -0.4, 1.04), front(p, -1, 0.92)];
  ink(p, curve([...edge, ...low], true, 0.75), col, b.Spine, {
    line: p.line * 0.85,
    soft: p.k * 0.05,
    inside: () => {
      for (const [x, y, w] of [
        [-0.9, 0.66, 1.2],
        [-0.62, 0.86, 0.9],
        [-0.1, 0.98, 1.3],
        [0.42, 0.96, 0.8],
      ]) {
        const q = front(p, x, y);
        stroke(p, [l, [lerp(l[0], q[0], 0.5) + 0.012 * p.k, lerp(l[1], q[1], 0.42)], q], 'rgba(30,10,16,.32)', w);
      }
      p.g.strokeStyle = css(border);
      p.g.lineWidth = 0.042 * p.k * s;
      p.g.stroke(curve(edge, false).path);
    },
  });
}

/** A shawl or a blanket over both shoulders and the upper arms. */
function shawl(p: Pen, d: Doing, col: string, border: string) {
  const { b } = p,
    s = p.size,
    t = trunk(p, 0.03),
    arms = SIDES.flatMap(q => [dot(p, add(b[`${q}Arm`], [0, 0.004, 0]), 0.075), dot(p, mid(b[`${q}Arm`], b[`${q}ForeArm`], 0.85), 0.075)]),
    lag = d.lag * p.k * p.dir;
  for (const a of arms) a[0] -= lag * 0.2;
  const shape = band([...t.upper, ...arms]);
  ink(p, shape, col, b.Spine1, {
    soft: p.k * 0.09,
    dark: 0.7,
    inside: () => {
      const [x0, , x1, y1] = shape.box,
        n = p.P(add(b.Neck, [0, 0.04 * s, 0]));
      for (const [up, w, q] of [
        [0.035, 0.022, border],
        [0.07, 0.008, border],
      ] as [number, number, string][]) {
        p.g.strokeStyle = css(q, 0.9);
        p.g.lineWidth = w * p.k * s;
        p.g.beginPath();
        p.g.moveTo(x0 - 5, y1 - (up + 0.05) * p.k);
        p.g.quadraticCurveTo((x0 + x1) / 2, y1 - (up - 0.03) * p.k, x1 + 5, y1 - (up + 0.05) * p.k);
        p.g.stroke();
      }
      folds(p, [n[0] - 0.1 * p.k * s, n[1]], [n[0] + 0.1 * p.k * s, n[1]], [x0, y1 - 0.02 * p.k], [x1, y1 - 0.02 * p.k], 8, {
        seed: 21,
        bend: 0.06,
        dark: 0.34,
      });
      if (seen(p)) stroke(p, [front(p, 0.1, -0.05), front(p, -0.3, 0.4), front(p, -0.62, 0.95)], 'rgba(20,10,16,.7)', 1.6);
    },
  });
}

// ------------------------------------------------------------------ the whole person
/** Everything that lies over the trunk but under the arms, for every outfit. Gives the sleeve. */
function dress(p: Pen, d: Doing): Sleeve | null {
  const l = p.look,
    c = (i: number) => cloth(l, i),
    o = l.outfit ?? 'kurta',
    print = l.print,
    pc = c(1);
  const shirtFront = () => {
    collar(p, shade(c(0), 1.08));
    buttons(p, 'rgba(240,230,210,.9)', 5);
  };
  switch (o) {
    case 'vest': {
      top(p, { col: c(0), to: 0.1, loose: 0.004 }, () => {
        if (seen(p)) {
          p.g.fillStyle = css(skinOf(p));
          p.g.fill(
            curve([front(p, -0.42, -0.12), front(p, -0.3, 0.16), front(p, 0, 0.24), front(p, 0.3, 0.16), front(p, 0.42, -0.12)]).path,
          );
        }
      });
      return null;
    }
    case 'shirt': {
      top(p, { col: c(0), to: 0.2, loose: 0.014, print, printCol: '#2c2a30' }, shirtFront);
      return { col: c(0), to: 1.9, loose: 0.014, cuff: shade(c(0), 0.8), print, printCol: '#2c2a30' };
    }
    case 'uniform': {
      top(p, { col: c(0), to: 0.16, loose: 0.012 }, () => {
        shirtFront();
        const a = front(p, -1, 0.72),
          b = front(p, 1, 0.72);
        p.g.strokeStyle = '#3a2418';
        p.g.lineWidth = 0.034 * p.k * p.size;
        p.g.beginPath();
        p.g.moveTo(a[0] - 40, a[1]);
        p.g.lineTo(b[0] + 40, b[1]);
        p.g.stroke();
        if (seen(p)) {
          const q = front(p, 0, 0.72),
            w = 0.022 * p.k * p.size;
          p.g.fillStyle = '#d2a94c';
          p.g.fillRect(q[0] - w, q[1] - w * 0.8, w * 2, w * 1.6);
          pockets(p, c(0));
        }
      });
      return { col: c(0), to: 1.9, loose: 0.012, cuff: shade(c(0), 0.8) };
    }
    case 'sweater': {
      top(p, { col: c(0), to: 0.14, loose: 0.02 }, box => {
        p.g.strokeStyle = css(c(3), 0.9);
        p.g.lineWidth = 0.024 * p.k * p.size;
        const y = p.P(p.b.Spine)[1];
        for (const q of [-0.03, 0.03]) {
          p.g.beginPath();
          p.g.moveTo(box[0], y + q * p.k);
          p.g.quadraticCurveTo((box[0] + box[2]) / 2, y + (q + 0.02) * p.k, box[2], y + q * p.k);
          p.g.stroke();
        }
        for (let x = box[0]; x < box[2]; x += 0.014 * p.k)
          stroke(
            p,
            [
              [x, box[3] - 0.05 * p.k],
              [x, box[3]],
            ],
            'rgba(20,12,18,.3)',
            0.7,
          );
        if (seen(p)) {
          p.g.fillStyle = css(shade(c(2), 1.2));
          p.g.fill(poly([front(p, -0.7, -0.12), front(p, 0, 0.26), front(p, 0.7, -0.12)]).path);
        }
      });
      return { col: c(0), to: 1.92, loose: 0.018, cuff: shade(c(0), 0.72) };
    }
    case 'coat': {
      top(p, { col: c(0), to: 0.5, loose: 0.03 }, () => {
        if (seen(p)) {
          p.g.fillStyle = css('#d8d0bd');
          p.g.fill(poly([front(p, -0.22, -0.08), front(p, 0, 0.42), front(p, 0.22, -0.08)]).path);
          for (const s of [1, -1])
            ink(
              p,
              poly([front(p, 0.2 * s, -0.1), front(p, 0.56 * s, 0.05), front(p, 0.46 * s, 0.28), front(p, 0.03 * s, 0.46)]),
              shade(c(0), 1.12),
              p.b.Neck,
              { line: p.line * 0.7, soft: 6 },
            );
          for (const s of [1, -1]) {
            const a = front(p, 0.62 * s, 0.86),
              b = front(p, 0.25 * s, 0.88);
            stroke(p, [a, b], 'rgba(14,8,14,.65)', 1.6);
          }
        }
        buttons(p, '#b9a06a', 4, 0.46, 1.05);
      });
      return { col: c(0), to: 1.95, loose: 0.024, cuff: shade(c(0), 0.75) };
    }
    case 'saree': {
      top(p, { col: c(2), to: 0, loose: 0.002 }, box => {
        const y = p.P(p.b.Spine)[1] + 0.02 * p.k * p.size;
        p.g.fillStyle = css(skinOf(p));
        p.g.fillRect(box[0], y, box[2] - box[0], 0.2 * p.k);
        stroke(
          p,
          [
            [box[0], y],
            [(box[0] + box[2]) / 2, y + 0.01 * p.k],
            [box[2], y],
          ],
          'rgba(20,10,14,.8)',
          1.2,
        );
      });
      return { col: c(2), to: 0.72, loose: 0.006, cuff: c(1) };
    }
    case 'kameez': {
      top(p, { col: c(0), to: 0.85, loose: 0.02, print, printCol: c(1) }, box => {
        p.g.strokeStyle = css(c(2));
        p.g.lineWidth = 0.022 * p.k * p.size;
        p.g.beginPath();
        p.g.moveTo(box[0], box[3] - 0.022 * p.k);
        p.g.lineTo(box[2], box[3] - 0.022 * p.k);
        p.g.stroke();
        if (seen(p)) openNeck(p, 0.2, css(c(2)));
      });
      return { col: c(0), to: 1.6, loose: 0.012, cuff: c(2), print, printCol: c(1) };
    }
    case 'nightie': {
      top(p, { col: c(0), to: 0.1, loose: 0.02 }, () => {
        if (seen(p)) buttons(p, css(c(1)), 3, 0, 0.35);
      });
      return { col: c(0), to: 1.2, loose: 0.02, cuff: c(1) };
    }
    case 'frock': {
      top(p, { col: c(0), to: 0, loose: 0.008, print, printCol: c(1) }, () => {
        const a = front(p, -1, 0.75),
          b = front(p, 1, 0.75);
        p.g.strokeStyle = css(c(2));
        p.g.lineWidth = 0.036 * p.k * p.size;
        p.g.beginPath();
        p.g.moveTo(a[0] - 30, a[1]);
        p.g.lineTo(b[0] + 30, b[1]);
        p.g.stroke();
      });
      if (!p.flat && seen(p))
        for (const s of [1, -1])
          ink(p, oval(...front(p, 0.26 * s, 0.03), 0.045 * p.k * p.size, 0.026 * p.k * p.size, 0.3 * s), c(1), p.b.Neck, {
            line: p.line * 0.7,
            soft: 4,
          });
      return { col: c(0), to: 0.62, loose: 0.022, cuff: c(1), print, printCol: c(1) };
    }
    case 'school': {
      top(p, { col: c(0), to: 0.08, loose: 0.012 }, () => {
        collar(p, shade(c(0), 1.05));
        if (seen(p))
          ink(
            p,
            poly([front(p, -0.06, 0.06), front(p, 0.06, 0.06), front(p, 0.09, 0.62), front(p, 0, 0.72), front(p, -0.09, 0.62)]),
            c(2),
            p.b.Spine,
            { line: p.line * 0.6, soft: 4 },
          );
      });
      return { col: c(0), to: 0.8, loose: 0.016 };
    }
    case 'bandi': {
      // a long kurta, and over it a waistcoat without sleeves
      top(p, { col: c(0), to: 0.86, loose: 0.024 });
      top(p, { col: c(2), to: 0.12, loose: 0.036 }, () => {
        if (!seen(p)) return;
        const V = [front(p, -0.62, -0.06), front(p, -0.42, 0.08), front(p, 0, 0.38), front(p, 0.42, 0.08), front(p, 0.62, -0.06)];
        p.g.fillStyle = css(c(0));
        p.g.fill(poly(V).path);
        stroke(p, V, css(shade(c(2), 1.5)), 2.4);
        for (const y of [0.08, 0.18, 0.28]) {
          p.g.fillStyle = 'rgba(90,60,40,.9)';
          p.g.fill(oval(...front(p, 0, y), 0.007 * p.k * p.size, 0.007 * p.k * p.size).path);
        }
        buttons(p, '#d9b25a', 4, 0.36, 1.02);
        for (const s of [1, -1]) stroke(p, [front(p, 0.7 * s, 0.78), front(p, 0.34 * s, 0.8)], 'rgba(14,8,14,.6)', 1.5);
      });
      return sleeveFor(p.look);
    }
    default: {
      top(p, { col: c(0), to: 0.86, loose: 0.026, print, printCol: '#7a5a3a' }, () => {
        if (seen(p)) {
          stroke(p, [front(p, -0.12, -0.02), front(p, 0, 0.42), front(p, 0.12, -0.02)], 'rgba(30,16,22,.5)', 1.1);
          buttons(p, 'rgba(90,60,40,.9)', 3, 0.02, 0.4);
        }
      });
      return { col: c(0), to: 1.9, loose: 0.02, cuff: shade(c(0), 0.85) };
    }
  }
}

interface Lap {
  col: string;
  border?: string;
  print?: string;
  printCol?: string;
  loose?: number;
  /** Short clothes: the legs are bare from the knees on. */ short?: boolean;
}

/** Crossed legs on the ground: two thighs go out, two shins cross before them. One cloth lies over all of it. */
function lap(p: Pen, shoe: Shoe, o: Lap) {
  const f = frameOf(p.look),
    { b, k } = p,
    s = p.size,
    w = o.loose ?? 0.016,
    R = (r: number) => r * s * k;
  // the ground is seen a little from above: what is nearer lies lower on the paper
  const P = (q: V3): P2 => {
      const [x, y] = p.P(q);
      return [x, y + (q[2] - b.Hips[2]) * GROUND * k];
    },
    at = (a: V3, c: V3, u: number) => P(mid(a, c, u));
  const thigh = (q: Side) =>
    tube(
      [P(b[`${q}UpLeg`]), at(b[`${q}UpLeg`], b[`${q}Leg`], 0.55), P(b[`${q}Leg`])],
      [R(f.leg[0] * 1.18 + w), R(f.leg[0] * 1.02 + w), R(f.leg[1] * 1.25 + w)],
    );
  const shin = (q: Side, more = 0) =>
    tube(
      [P(b[`${q}Leg`]), at(b[`${q}Leg`], b[`${q}Foot`], 0.5), P(b[`${q}Foot`])],
      [R(f.leg[1] * 1.22 + w + more), R(f.leg[1] * 1.12 + w + more), R(f.leg[2] * 1.05 + w * 0.7 + more)],
    );
  const seat = tube([P(b.LeftUpLeg), P(b.RightUpLeg)], [R(f.hips[1] * 0.8), R(f.hips[1] * 0.8)]),
    skin = skinOf(p),
    low = o.short ? skin : o.col,
    all = join([seat, thigh('Left'), thigh('Right'), ...(o.short ? [] : [shin('Right')])]);
  if (o.short) ink(p, shin('Right', -w), low, b.RightLeg);
  ink(p, all, o.col, b.Hips, {
    soft: k * 0.07,
    dark: 0.7,
    inside: () => {
      if (o.print) printed(p, all, o.print, o.printCol ?? '#ffffff', p.P(b.Hips));
      // folds run from the knees to the middle; under the belly it is dark
      const m = P(add(b.Hips, b.fwd, 0.1 * s)),
        e = p.g.createRadialGradient(m[0], m[1] - 0.02 * k, 0, m[0], m[1] - 0.02 * k, 0.22 * k * s);
      e.addColorStop(0, 'rgba(20,10,18,.5)');
      e.addColorStop(1, 'rgba(20,10,18,0)');
      p.g.fillStyle = e;
      p.g.fillRect(m[0] - 0.3 * k, m[1] - 0.3 * k, 0.6 * k, 0.6 * k);
      for (const q of SIDES) {
        const K = P(b[`${q}Leg`]);
        for (const [u, dy, z] of [
          [0.92, -0.05, 1.1],
          [0.8, -0.012, 1.4],
          [0.96, 0.03, 0.9],
        ])
          stroke(
            p,
            [
              [lerp(m[0], K[0], u), K[1] + dy * k * s],
              [lerp(m[0], K[0], 0.6), lerp(m[1], K[1], 0.5) + (dy + 0.012) * k * s],
              [lerp(m[0], K[0], 0.24), m[1] + dy * 0.5 * k * s],
            ],
            'rgba(30,16,24,.36)',
            z,
          );
      }
    },
  });
  foot(p, 'Right', shoe, 0.86);
  const over = shin('Left', o.short ? -w : 0);
  ink(p, over, low, b.LeftLeg, {
    soft: k * 0.045,
    dark: 0.68,
    inside: () => {
      if (o.short) return;
      if (o.print) printed(p, over, o.print, o.printCol ?? '#ffffff', p.P(b.Hips));
      const A = P(b.LeftLeg),
        M = at(b.LeftLeg, b.LeftFoot, 0.5),
        C = P(b.LeftFoot);
      for (const [dy, z] of [
        [-0.02, 1],
        [0.012, 1.3],
      ])
        stroke(
          p,
          [
            [A[0], A[1] + dy * k * s],
            [M[0], M[1] + (dy + 0.014) * k * s],
            [C[0], C[1] + dy * 0.6 * k * s],
          ],
          'rgba(30,16,24,.34)',
          z,
        );
      if (o.border) {
        p.g.strokeStyle = css(o.border, 0.9);
        p.g.lineWidth = 0.026 * k * s;
        p.g.stroke(
          curve(
            [
              [A[0], A[1] + 0.05 * k * s],
              [M[0], M[1] + 0.056 * k * s],
              [C[0], C[1] + 0.036 * k * s],
            ],
            false,
          ).path,
        );
      }
    },
  });
  foot(p, 'Left', shoe, 1);
}

/** What is worn on the legs. */
function lowerClothes(p: Pen, d: Doing, far: Side, near: Side) {
  const l = p.look,
    c = (i: number) => cloth(l, i),
    o = l.outfit ?? 'kurta',
    shoe: Shoe = l.ghost ? 'bare' : ['shirt', 'uniform', 'coat', 'sweater', 'school'].includes(o) ? 'shoes' : 'chappal',
    each = (f: (s: Side, tone: number) => void) => {
      f(far, 0.76);
      f(near, 1);
    };
  if (p.b.crossed) {
    const cloths: Record<string, Lap> = {
      vest: { col: c(1), border: c(2), loose: 0.024 },
      saree: { col: c(0), border: c(1), print: l.print, printCol: c(1), loose: 0.026 },
      nightie: { col: c(0), border: c(1), loose: 0.03 },
      frock: { col: c(0), print: l.print, printCol: c(1), short: true },
      school: { col: c(1), short: true },
    };
    lap(p, shoe === 'chappal' ? 'bare' : shoe, cloths[o] ?? { col: c(1) });
    return;
  }
  switch (o) {
    case 'vest':
      each((s, t) => {
        foot(p, s, shoe, t);
        bareLeg(p, s, t);
      });
      skirt(p, d, { col: c(1), to: 1.42, flare: 0.01, border: c(2), lines: 9 });
      break;
    case 'saree':
      each((s, t) => foot(p, s, shoe, t));
      skirt(p, d, { col: c(0), to: 1.9, flare: 0.03, border: c(1), print: l.print, printCol: c(1), lines: 11 });
      break;
    case 'nightie':
      each((s, t) => foot(p, s, shoe, t));
      skirt(p, d, { col: c(0), to: 1.82, flare: 0.05, border: c(1), lines: 10 });
      break;
    case 'frock':
      each((s, t) => {
        foot(p, s, shoe, t);
        bareLeg(p, s, t);
      });
      skirt(p, d, { col: c(0), to: 0.98, flare: 0.085, print: l.print, printCol: c(1), border: c(1), lines: 9 });
      break;
    case 'school':
      if (l.sex === 'f') {
        each((s, t) => {
          foot(p, s, shoe, t);
          bareLeg(p, s, t);
        });
        skirt(p, d, { col: c(1), to: 0.92, flare: 0.07, lines: 12 });
      } else
        each((s, t) => {
          foot(p, s, shoe, t);
          bareLeg(p, s, t);
          trouser(p, s, c(1), 0.02, t, 0.86);
        });
      break;
    case 'kameez':
      each((s, t) => {
        foot(p, s, shoe, t);
        trouser(p, s, c(1), 0.022, t, 1.9);
      });
      break;
    case 'kurta':
    case 'bandi':
      each((s, t) => {
        foot(p, s, shoe, t);
        trouser(p, s, c(1), 0.018, t, 1.9);
      });
      break;
    default:
      each((s, t) => {
        foot(p, s, shoe, t);
        trouser(p, s, c(1), 0.008, t, 1.92);
      });
  }
}

/** Draws a person. Everything that is far comes first. */
export function drawPerson(p: Pen, d: Doing): Drawn {
  const { b, look } = p,
    l = look,
    near: Side = b.LeftArm[2] >= b.RightArm[2] ? 'Left' : 'Right',
    far: Side = near === 'Left' ? 'Right' : 'Left',
    tips = {} as Record<Side, P2>;
  if (l.outfit === 'kambal') return blanketMan(p, d, near, far);
  const inFront = (s: Side) => (b[`${s}ForeArm`][2] + b[`${s}Hand`][2]) / 2 - b.Spine1[2] > -0.03 * p.size,
    away = b.fwd[2] < -0.25,
    saree = l.outfit === 'saree',
    wrapped = l.wears?.includes('shawl'),
    sit = sits(p);
  const sleeveOf = sleeveFor(l),
    draw = (s: Side) => {
      tips[s] = arm(p, d, s, wrapped ? null : sleeveOf, s === far ? 0.8 : 1);
    };
  if (!away) behindHead(p);
  if (saree && !away) pallu(p, d, cloth(l, 0), cloth(l, 1), true);
  const early = ([far, near] as Side[]).filter(s => !inFront(s)),
    late = ([far, near] as Side[]).filter(inFront);
  if (!d.bust) early.forEach(draw);
  const over = saree || l.outfit === 'frock'; // here the skirt lies over the upper part
  if (!sit && !over && !d.bust) lowerClothes(p, d, far, near);
  neck(p);
  dress(p, d);
  if (!sit && over && !d.bust) lowerClothes(p, d, far, near);
  if (saree) {
    if (away) pallu(p, d, cloth(l, 0), cloth(l, 1), true);
    else pallu(p, d, cloth(l, 0), cloth(l, 1), false);
  }
  if (l.outfit === 'kameez' && seen(p) && !p.flat) dupatta(p, cloth(l, 1));
  if (l.wears?.includes('bag') && seen(p) && !d.bust) bag(p);
  if (sit && !d.bust) lowerClothes(p, d, far, near);
  if (wrapped) {
    if (!d.bust) {
      late.forEach(draw);
      late.length = 0;
    }
    shawl(p, d, l.ghost ? '#c3c8bd' : (l.colors?.[3] ?? '#8b8474'), cloth(l, 1));
  }
  if (d.tails) for (const T of d.tails) tail(p, T);
  const h = head(p);
  if (l.wears?.includes('muffler')) scarf(p, cloth(l, 4));
  if (away) behindHead(p);
  if (!d.bust) late.forEach(draw);
  return {
    mouth: h.mouth,
    head: h.mid,
    R: h.R,
    sweat: h.sweat,
    hands: { Left: tips.Left ?? p.P(b.LeftHand), Right: tips.Right ?? p.P(b.RightHand) },
  };
}

/** The sleeve of an outfit without drawing the trunk. */
function sleeveFor(l: Look): Sleeve | null {
  const c = (i: number) => cloth(l, i),
    print = l.print;
  switch (l.outfit ?? 'kurta') {
    case 'vest':
      return null;
    case 'shirt':
      return { col: c(0), to: 1.9, loose: 0.014, cuff: shade(c(0), 0.8), print, printCol: '#2c2a30' };
    case 'uniform':
      return { col: c(0), to: 1.9, loose: 0.012, cuff: shade(c(0), 0.8) };
    case 'sweater':
      return { col: c(0), to: 1.92, loose: 0.018, cuff: shade(c(0), 0.72) };
    case 'coat':
      return { col: c(0), to: 1.95, loose: 0.024, cuff: shade(c(0), 0.75) };
    case 'saree':
      return { col: c(2), to: 0.72, loose: 0.006, cuff: c(1) };
    case 'kameez':
      return { col: c(0), to: 1.6, loose: 0.012, cuff: c(2), print, printCol: c(1) };
    case 'nightie':
      return { col: c(0), to: 1.2, loose: 0.02, cuff: c(1) };
    case 'frock':
      return { col: c(0), to: 0.62, loose: 0.022, cuff: c(1), print, printCol: c(1) };
    case 'school':
      return { col: c(0), to: 0.8, loose: 0.016 };
    default:
      return { col: c(0), to: 1.9, loose: 0.02, cuff: shade(c(0), 0.85) };
  }
}

/** A guard's shirt: two pockets, a name plate, flaps on the shoulders and the cord of the whistle. */
function pockets(p: Pen, col: string) {
  if (p.flat) return;
  const w = p.line * 0.6;
  for (const s of [1, -1]) {
    const box = (y0: number, y1: number, x0 = 0.24, x1 = 0.72) => poly([front(p, x0 * s, y0), front(p, x1 * s, y0), front(p, x1 * s, y1), front(p, x0 * s, y1)]);
    ink(p, box(0.24, 0.46), shade(col, 0.96), p.b.Spine1, { line: w, soft: 5 });
    ink(p, box(0.22, 0.29), shade(col, 1.08), p.b.Spine1, { line: w, soft: 4 });
    p.g.fillStyle = '#d2a94c';
    p.g.beginPath();
    p.g.arc(...front(p, 0.48 * s, 0.27), 0.008 * p.k * p.size, 0, TAU);
    p.g.fill();
    // the flap on the shoulder
    ink(p, tube([p.P(add(shoulder(p, s > 0 ? 'Left' : 'Right'), [0, 0.056 * p.size, 0.03])), front(p, 0.5 * s, -0.07)], [0.02 * p.k, 0.017 * p.k]), '#26324a', p.b.Neck, {
      line: w,
      soft: 4,
    });
  }
  ink(p, poly([front(p, -0.7, 0.13), front(p, -0.26, 0.13), front(p, -0.26, 0.195), front(p, -0.7, 0.195)]), '#e9e3d2', p.b.Spine1, { line: w, soft: 3 });
  stroke(p, [front(p, 0.42, 0.0), front(p, 0.2, 0.22), front(p, 0.46, 0.27)], '#c0392f', 2.2);
}

/** A cloth bag on a long strap: from one shoulder over the chest to the other hip. */
function bag(p: Pen) {
  const s = p.size,
    k = p.k,
    a = p.P(add(shoulder(p, 'Right'), [0, 0.05 * s, 0.02])),
    pts = [a, front(p, -0.3, 0.16), front(p, 0.34, 0.52), front(p, 0.98, 0.9)];
  ink(p, tube(pts, [0.014 * k, 0.014 * k, 0.014 * k, 0.014 * k]), '#8a5a34', p.b.Spine, { line: p.line * 0.7, soft: 4 });
  const [x, y] = front(p, 0.98, 1.0),
    w = 0.125 * k * s,
    h = 0.2 * k * s,
    swing = 0.03 * Math.sin(p.t * 2.1) * h;
  ink(
    p,
    curve(
      [
        [x - w * 0.86, y - h * 0.3],
        [x + w * 0.86, y - h * 0.3],
        [x + w + swing, y + h * 0.75],
        [x - w + swing, y + h * 0.75],
      ],
      true,
      0.3,
    ),
    '#a8683a',
    p.b.Hips,
    {
      soft: k * 0.04,
      inside: g => {
        // small mirrors and a border, as on a bag from Kutch
        g.fillStyle = '#c33f36';
        g.fillRect(x - w * 1.2, y + h * 0.44, w * 2.4, h * 0.12);
        g.fillStyle = '#2f6f73';
        g.fillRect(x - w * 1.2, y - h * 0.32, w * 2.4, h * 0.3);
        for (let i = -2; i <= 2; i++) {
          g.fillStyle = '#f4dfa0';
          g.beginPath();
          g.arc(x + i * w * 0.38 + swing * 0.5, y + h * 0.22, w * 0.09, 0, TAU);
          g.fill();
        }
      },
    },
  );
}

/** The long thin cloth of a kameez: it lies in a bow over the chest, the ends hang behind. */
function dupatta(p: Pen, col: string) {
  const k = p.k * p.size,
    up = (q: Side) => p.P(add(shoulder(p, q), [0, 0.045 * p.size, 0])),
    pts = [up('Left'), front(p, 0.7, 0.16), front(p, 0.3, 0.36), front(p, -0.3, 0.36), front(p, -0.7, 0.16), up('Right')],
    wide = [0.03, 0.036, 0.046, 0.046, 0.036, 0.03].map(r => r * k);
  // two halves, melted together: from the side one half lies behind the other
  ink(p, join([tube(pts.slice(0, 4), wide.slice(0, 4)), tube(pts.slice(2), wide.slice(2))]), col, p.b.Spine, {
    line: p.line * 0.85,
    soft: 0.025 * k,
    inside: () => {
      for (const o of [-0.018, 0.004, 0.024])
        p.g.stroke(
          line2(
            p,
            pts.map(([x, y]): P2 => [x, y + o * k]),
          ),
        );
    },
  });
}

function line2(p: Pen, pts: P2[]) {
  p.g.strokeStyle = 'rgba(60,34,30,.34)';
  p.g.lineWidth = p.line * 0.8;
  return curve(pts, false).path;
}

/** One loose end of a scarf in the wind. */
function tail(p: Pen, T: V3[]) {
  const q = T.map(p.P),
    k = p.k * p.size,
    col = cloth(p.look, 4);
  ink(
    p,
    tube(
      q,
      q.map((_, i) => k * lerp(0.036, 0.047, i / (q.length - 1))),
    ),
    shade(col, 0.9),
    T[1],
    { soft: 10 },
  );
  if (p.flat) return;
  const e = q[q.length - 1],
    d = q[q.length - 2];
  for (let i = -3; i <= 3; i++)
    stroke(
      p,
      [
        [e[0] + i * k * 0.011, e[1]],
        [e[0] + i * k * 0.013 + (e[0] - d[0]) * 0.5, e[1] + (e[1] - d[1]) * 0.5 + k * 0.03],
      ],
      css(shade(col, 0.8)),
      0.9,
    );
}

// ------------------------------------------------------------------ the night watchman in his blanket (approved by the user on 30 December 2026: keep this look)
function blanketMan(p: Pen, d: Doing, near: Side, far: Side): Drawn {
  const { b, look: l, g, k, flat, line } = p,
    hs = p.dir,
    sd = b.side,
    f = b.fwd,
    BLANKET = cloth(l, 0),
    STRIPE = cloth(l, 1),
    DHOTI = cloth(l, 3),
    SHOE = cloth(l, 5),
    CREAM = l.ghost ? '#8b918b' : '#ecd9b0',
    skin = skinOf(p),
    lag = d.lag * k;
  const S = p.P,
    tips = {} as Record<Side, P2>,
    pt = (s: Shape, c: Color, at: V3 | P2, q = {}) => ink(p, s, c, at, q);
  const boot = (s: Side, c: Color) => {
    const x = S(b[`${s}Foot`]),
      y = S(b[`${s}ToeBase`]),
      an = Math.atan2(y[1] - x[1], (y[0] - x[0]) * hs) - 0.42,
      u: P2 = [Math.cos(an) * hs, Math.sin(an)],
      dn: P2 = [-Math.sin(an) * hs, Math.cos(an)],
      L = 0.15 * k,
      q = (a: number, e: number): P2 => [x[0] + u[0] * a * L + dn[0] * e * k, x[1] + u[1] * a * L + dn[1] * e * k];
    pt(
      curve([
        q(-0.34, 0),
        q(-0.05, -0.04),
        q(0.42, -0.012),
        q(0.86, 0.012),
        q(1.2, -0.01),
        q(1.24, 0.03),
        q(1.02, 0.058),
        q(0.3, 0.06),
        q(-0.28, 0.06),
        q(-0.44, 0.034),
      ]),
      c,
      x,
    );
  };
  const shin = (s: Side, c: Color) => {
    const a = b[`${s}Leg`],
      e = b[`${s}Foot`];
    pt(
      tube(
        [S(a), S(add(mid(a, e, 0.33), f, -0.012)), S(mid(a, e, 0.7)), S(e)],
        [0.056, 0.06, 0.038, 0.034].map(x => x * k),
      ),
      c,
      a,
    );
  };
  const thigh = (s: Side, c: Color) => {
    const a = S(b[`${s}UpLeg`]),
      q = S(b[`${s}Leg`]),
      e = S(mid(b[`${s}Leg`], b[`${s}Foot`], 0.42)),
      D = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1,
      u = [(e[1] - q[1]) / D, -(e[0] - q[0]) / D],
      w = 0.105 * k;
    pt(
      curve(
        [
          [a[0] - 0.1 * k, a[1]],
          [q[0] - u[0] * w * 0.95, q[1] - u[1] * w * 0.95],
          [e[0] - u[0] * w, e[1] - u[1] * w],
          [e[0], e[1] + k * 0.016],
          [e[0] + u[0] * w, e[1] + u[1] * w],
          [q[0] + u[0] * w * 0.95, q[1] + u[1] * w * 0.95],
          [a[0] + 0.1 * k, a[1]],
        ],
        true,
        0.8,
      ),
      c,
      b[`${s}Leg`],
      {
        inside: () =>
          stroke(
            p,
            [
              [e[0] - u[0] * w * 1.2, e[1] - u[1] * w * 1.2 - k * 0.022],
              [e[0] + u[0] * w * 1.2, e[1] + u[1] * w * 1.2 - k * 0.022],
            ],
            css(l.ghost ? '#6a6f6b' : '#8c2e24', 0.8),
            (0.016 * k) / line,
          ),
      },
    );
  };
  const thingOf = (s: Side) => {
    const held = d.held[s],
      t = held ? THINGS[held.name] : null;
    if (held && t && !(d.lampLater && t.light)) t.draw(p, held, b[`${s}Hand`], s);
  };
  const holds = (s: Side, c: Color) => {
    const h = S(b[`${s}Hand`]);
    tips[s] = h;
    if (d.held[s] || d.hands[s] === 'fist') fist(p, h, c, h);
    else hand(p, s, d.hands[s], c);
  };
  // ---- far side: boot, leg, arm with the blanket that hangs from it
  if (!b.crossed) {
    boot(far, shade(SHOE, 0.75));
    shin(far, shade(skin, 0.72));
    thigh(far, shade(DHOTI, 0.7));
  }
  if (!d.bust) {
    const lsh = add(b[`${far}Arm`], [0, -0.02, 0]),
      a = S(mid(lsh, b.Neck, 0.34)),
      e = S(b[`${far}ForeArm`]),
      h = S(b[`${far}Hand`]),
      up = clamp(((e[1] - h[1]) / (0.25 * k)) * 0.5 + 0.35);
    pt(
      tube(
        [between(e, h, 0.5), between(e, h, 0.8), h],
        [0.04, 0.034, 0.036].map(x => x * k),
      ),
      shade(skin, 0.9),
      h,
    );
    const w = between(e, h, 0.74);
    pt(
      curve(
        [
          [a[0], a[1] - k * 0.012],
          [lerp(a[0], w[0], 0.28), lerp(a[1], w[1], 0.22) - k * 0.03],
          [lerp(a[0], w[0], 0.62), lerp(a[1], w[1], 0.62) - k * 0.052],
          [w[0], w[1] - k * 0.05],
          [w[0] + hs * k * 0.01, w[1] + k * 0.05],
          [lerp(a[0], w[0], 0.72) - lag * 0.4 * hs, lerp(a[1], w[1], 0.72) + k * lerp(0.12, 0.24, up)],
          [lerp(a[0], w[0], 0.4) - lag * 0.4 * hs, lerp(a[1], w[1], 0.45) + k * lerp(0.16, 0.36, up)],
          [a[0], a[1] + k * 0.2],
        ],
        true,
        0.9,
      ),
      shade(BLANKET, 0.78),
      e,
      {
        inside: () =>
          stroke(
            p,
            [
              [w[0] - hs * k * 0.025, w[1] - k * 0.09],
              [w[0] - hs * k * 0.02, w[1] + k * 0.09],
            ],
            css(STRIPE, 0.8),
            (0.024 * k) / line,
          ),
      },
    );
    thingOf(far);
    holds(far, shade(skin, 0.92));
  }
  if (d.tails) for (const T of d.tails) tail(p, T);
  if (b.crossed) lap(p, 'bare', { col: DHOTI, border: STRIPE, loose: 0.024 });
  else {
    boot(near, SHOE);
    shin(near, skin);
    dhoti(p, d, DHOTI, STRIPE);
  }
  // ---- the blanket round back and shoulders
  {
    const N = S(b.Neck),
      H = S(b.Hips),
      wide = (a: number, e: number) => k * Math.hypot(a * sd[0], e * f[0]),
      sp = S(b.Spine1),
      low = H[1] + k * 0.17;
    const A: P2 = [N[0] + hs * wide(0.07, 0.1), N[1] - k * 0.01],
      B: P2 = [sp[0] + hs * wide(0.2, 0.19), sp[1] + k * 0.02],
      C: P2 = [H[0] + hs * wide(0.22, 0.215), H[1] - k * 0.03],
      D: P2 = [H[0] + hs * wide(0.23, 0.225) - lag * 0.3 * hs, low - k * 0.02],
      E: P2 = [H[0] - lag * 0.6 * hs, low + k * 0.045],
      G: P2 = [H[0] - hs * wide(0.24, 0.27) - lag * hs, low - k * 0.01],
      I: P2 = [H[0] - hs * wide(0.22, 0.225) - lag * 0.4 * hs, H[1] - k * 0.08],
      J: P2 = [sp[0] - hs * wide(0.21, 0.235), sp[1] + k * 0.02],
      K: P2 = [N[0] - hs * wide(0.13, 0.16), N[1] + k * 0.005],
      M: P2 = [N[0] - hs * k * 0.02, N[1] - k * 0.055];
    pt(curve([M, A, B, C, D, E, G, I, J, K]), BLANKET, b.Spine1, {
      soft: k * 0.1,
      dark: 0.74,
      inside: () => {
        const wave = (u: number, e: number): P2 => [lerp(D[0], G[0], u), lerp(D[1], G[1], u) + Math.sin(u * Math.PI) * k * 0.055 - e];
        for (const [e, w, q] of [
          [0.045, 0.03, STRIPE],
          [0.088, 0.012, CREAM],
          [0.112, 0.012, STRIPE],
        ] as [number, number, string][]) {
          g.strokeStyle = css(q, 0.92);
          g.lineWidth = w * k;
          g.beginPath();
          for (let i = 0; i <= 12; i++) {
            const c = wave((i / 12) * 1.2 - 0.1, e * k);
            if (i) g.lineTo(...c);
            else g.moveTo(...c);
          }
          g.stroke();
        }
        for (let i = 0; i < 9; i++) {
          const u = i / 8,
            c = wave(u, -k * 0.02),
            q: P2 = [lerp(A[0], K[0], u), N[1] + k * 0.03];
          stroke(
            p,
            [q, [lerp(q[0], c[0], 0.5) - hs * k * (0.035 - 0.05 * u), lerp(q[1], c[1], 0.5)], c],
            `rgba(40,24,26,${0.22 + 0.3 * (i % 2)})`,
            0.9 + 0.9 * (i % 3),
          );
        }
      },
    });
  }
  const h = head(p);
  scarf(p, cloth(l, 4));
  // ---- the near arm with the cloth that hangs from it
  if (!d.bust) {
    const sh = add(b[`${near}Arm`], [0, -0.02, 0]),
      a = S(mid(sh, b.Neck, 0.3)),
      e = S(b[`${near}ForeArm`]),
      q = S(b[`${near}Hand`]),
      wr = between(e, q, 0.8);
    pt(
      tube(
        [between(e, q, 0.55), wr, q],
        [0.04, 0.034, 0.036].map(x => x * k),
      ),
      skin,
      q,
    );
    const c1: P2 = [wr[0] - hs * k * 0.01, wr[1] - k * 0.052],
      c2: P2 = [wr[0] + hs * k * 0.012, wr[1] + k * 0.05],
      low: P2 = [lerp(e[0], q[0], 0.3) - lag * 0.5 * hs, lerp(e[1], q[1], 0.3) + k * 0.17],
      under: P2 = [lerp(a[0], e[0], 0.6) - hs * k * 0.03 - lag * 0.4 * hs, lerp(a[1], e[1], 0.8) + k * 0.13];
    pt(
      curve(
        [
          [a[0] - hs * k * 0.04, a[1] - k * 0.004],
          [a[0] + hs * k * 0.012, a[1] - k * 0.02],
          [lerp(a[0], e[0], 0.55) + hs * k * 0.052, lerp(a[1], e[1], 0.42)],
          [lerp(e[0], q[0], 0.12), lerp(e[1], q[1], 0.12) - k * 0.074],
          c1,
          c2,
          [lerp(e[0], q[0], 0.62), lerp(e[1], q[1], 0.62) + k * 0.1],
          low,
          under,
          [a[0] - hs * k * 0.1, a[1] + k * 0.13],
        ],
        true,
        0.9,
      ),
      shade(BLANKET, 1.08),
      e,
      {
        soft: k * 0.075,
        dark: 0.72,
        inside: () => {
          stroke(
            p,
            [
              [c1[0] - hs * k * 0.028, c1[1] - 9],
              [c2[0] - hs * k * 0.024, c2[1] + 9],
            ],
            css(STRIPE, 0.92),
            (0.026 * k) / line,
          );
          stroke(
            p,
            [
              [c1[0] - hs * k * 0.062, c1[1] - 9],
              [c2[0] - hs * k * 0.058, c2[1] + 12],
            ],
            css(CREAM, 0.9),
            (0.011 * k) / line,
          );
          for (let i = 0; i < 5; i++) {
            const u = i / 4;
            stroke(
              p,
              [
                [lerp(a[0], wr[0], 0.12 + u * 0.7), lerp(a[1], wr[1], 0.12 + u * 0.7) - k * 0.02],
                [lerp(a[0], low[0], u) - hs * k * 0.03, lerp(a[1], low[1], 0.6)],
                [lerp(under[0], low[0], u), lerp(under[1], low[1], u) + 4],
              ],
              `rgba(40,24,26,${0.3 + 0.25 * (i % 2)})`,
              0.9 + (i % 3) * 0.7,
            );
          }
        },
      },
    );
    thingOf(near);
    holds(near, skin);
  }
  return {
    mouth: h.mouth,
    head: h.mid,
    R: h.R,
    sweat: h.sweat,
    hands: { Left: tips.Left ?? S(b.LeftHand), Right: tips.Right ?? S(b.RightHand) },
  };
}

/** The dhoti of the watchman: one cloth round both legs, seen from the side. */
function dhoti(p: Pen, d: Doing, col: string, border: string) {
  const { b, k, g } = p,
    hs = p.dir,
    S = p.P,
    lag = d.lag * k,
    at = (s: Side) => S(mid(b[`${s}Leg`], b[`${s}Foot`], 0.4)),
    a = at('Left'),
    e = at('Right'),
    w0 = S(add(b.Hips, [0, 0.1, 0])),
    W = 0.15 * k,
    front2 = Math.max(a[0] * hs, e[0] * hs) * hs + hs * 0.085 * k,
    back = Math.min(a[0] * hs, e[0] * hs) * hs - hs * 0.085 * k - lag * hs;
  const knees = [S(b.LeftLeg)[0], S(b.RightLeg)[0]],
    kf = Math.max(...knees.map(x => x * hs)) * hs + hs * 0.085 * k,
    kb = Math.min(...knees.map(x => x * hs)) * hs - hs * 0.08 * k,
    ky = S(mid(b.LeftLeg, b.RightLeg))[1],
    hy = Math.max(a[1], e[1]),
    sag = Math.abs(front2 - back) * 0.1,
    first = a[0] * hs > e[0] * hs,
    yF = first ? a[1] : e[1],
    yB = first ? e[1] : a[1];
  const s = curve([
    [w0[0] + hs * W * 0.86, w0[1]],
    [lerp(w0[0] + hs * W, kf, 0.6), lerp(w0[1], ky, 0.55)],
    [kf, ky],
    [front2, yF],
    [lerp(front2, back, 0.35), hy - sag * 0.4],
    [lerp(front2, back, 0.68), hy - sag * 0.9],
    [back, yB + k * 0.012],
    [kb, ky],
    [w0[0] - hs * W * 1.05, lerp(w0[1], ky, 0.4)],
    [w0[0] - hs * W, w0[1]],
  ]);
  ink(p, s, col, b.Hips, {
    soft: k * 0.075,
    inside: () => {
      for (let i = 0; i < 8; i++) {
        const u = (i + 0.5) / 8,
          x0 = lerp(w0[0] + hs * W, w0[0] - hs * W, u),
          x1 = lerp(front2, back, u) + k * 0.01 * noise1(p.t * 3, i);
        stroke(
          p,
          [
            [x0, w0[1] + k * 0.05],
            [lerp(x0, x1, 0.4) + hs * k * 0.03, ky],
            [x1, hy + 6],
          ],
          `rgba(74,52,48,${0.28 + 0.3 * (i % 2)})`,
          0.8 + (i % 3) * 0.5,
        );
      }
      g.strokeStyle = css(shade(border, 0.86), 0.85);
      g.lineWidth = k * 0.018;
      g.beginPath();
      g.moveTo(front2, yF - k * 0.02);
      g.quadraticCurveTo(lerp(front2, back, 0.5), hy - sag - k * 0.02, back, yB - k * 0.01);
      g.stroke();
    },
  });
}
