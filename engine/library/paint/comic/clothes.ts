// Clothes of the comic people. The upper body is one shape from the neck to the hem; sleeves are sewn on without a line at the shoulder.
import { clamp, css, lerp, noise1, shade, smooth } from '../../../src/util.ts';
import type { Ctx } from '../../../src/draw.ts';
import { Path2D, curve, oval, poly, tube, type P2, type Shape, type V3 } from '../kit.ts';
import type { Side } from '../moves.ts';
import type { Pen } from '../pen.ts';
import { HEAD, neckOf, skinCol } from './face.ts';
import { HAND, HENNA, drawHand, type HandAt } from './hands.ts';
import { comicOf, type Arm } from './poses.ts';
import { cel, cone, edge, except, fading, limb, limbOf, outline, pen, shaded, thrown, within, type CelLook, type Limb } from './tools.ts';

// ------------------------------------------------------------------ what people wear
export interface Outfit {
  kind: 'shirt' | 'kurta' | 'bandi' | 'uniform' | 'saree' | 'kameez' | 'sherwani' | 'lehenga';
  main: string;
  second: string;
  third: string;
  shoes: string;
}

const KINDS: Record<string, Outfit['kind']> = { shirt: 'shirt', kurta: 'kurta', bandi: 'bandi', uniform: 'uniform', saree: 'saree', kameez: 'kameez', sherwani: 'sherwani', lehenga: 'lehenga', kambal: 'kurta', vest: 'kurta', coat: 'sherwani', sweater: 'shirt', nightie: 'kameez', frock: 'kameez', school: 'shirt' };
const USUAL: Record<Outfit['kind'], [string, string, string]> = {
  shirt: ['#7f93a0', '#3f424d', '#5a3826'],
  kurta: ['#e6dcc6', '#efe6d4', '#c98a5a'],
  bandi: ['#e9dfc8', '#efe6d4', '#6a4a33'],
  uniform: ['#7d90ad', '#26324a', '#c79a3e'],
  saree: ['#a8413c', '#d9a54a', '#6b2a38'],
  kameez: ['#3f7d77', '#dcc291', '#c9a15a'],
  sherwani: ['#e6d3a8', '#f1ead8', '#a8242c'],
  lehenga: ['#b3202c', '#e2b04a', '#7d1420'],
};

export function outfitOf(p: Pen): Outfit {
  const l = p.look,
    kind = KINDS[l.outfit ?? ''] ?? (l.sex === 'f' ? 'kameez' : 'shirt'),
    u = USUAL[kind],
    c = l.colors ?? [];
  return { kind, main: c[0] ?? u[0], second: c[1] ?? u[1], third: c[2] ?? u[2], shoes: kind === 'uniform' || kind === 'shirt' ? '#1d191b' : l.sex === 'f' ? '#8a5a34' : '#5a3826' };
}

// ------------------------------------------------------------------ the form of the body
/** Height over the hips, half width, half depth, how far the middle lies in front. */
type Ring = [number, number, number, number];
const MAN: Ring[] = [[-0.5, 0.17, 0.13, 0.01], [-0.1, 0.17, 0.122, 0], [0, 0.166, 0.118, 0], [0.12, 0.153, 0.112, 0], [0.25, 0.162, 0.116, 0.004], [0.36, 0.178, 0.12, 0.01], [0.45, 0.182, 0.1, 0]],
  WOMAN: Ring[] = [[-0.5, 0.185, 0.15, 0], [-0.1, 0.176, 0.132, -0.006], [0, 0.168, 0.124, -0.004], [0.13, 0.126, 0.096, 0], [0.23, 0.131, 0.1, 0.006], [0.325, 0.147, 0.122, 0.02], [0.45, 0.152, 0.09, 0]];

export interface Form {
  /** A point on the edge of the body: height over the hips, side of the paper (-1 left, 1 right), and how much wider than the body. */ edge: (up: number, s: number, wider?: number) => P2;
  /** A point on the front of the chest: across from -1 to 1 (1 = far edge as we see it), height. */ on: (across: number, up: number) => P2;
  k: number;
}

export function formOf(p: Pen): Form {
  const c = comicOf(p.b),
    rings = c.frame.woman ? WOMAN : MAN,
    big = p.look.build === 'big' ? 1.13 : p.look.build === 'thin' ? 0.94 : 1,
    k = p.k * c.size,
    cy = Math.cos(c.yaw),
    sy = Math.sin(c.yaw);
  const ring = (up: number) => {
    let i = 1;
    while (i < rings.length - 1 && rings[i][0] < up) i++;
    const a = rings[i - 1],
      b = rings[i],
      q = clamp((up - a[0]) / (b[0] - a[0]));
    return [lerp(a[1], b[1], q) * big, lerp(a[2], b[2], q) * big, lerp(a[3], b[3], q)];
  };
  return {
    k,
    edge: (up, s, wider = 0) => {
      const [a, d, f] = ring(up),
        [x, y] = p.P(c.at(0, up, f));
      return [x + s * (Math.hypot(a * cy, d * sy) + wider) * k, y];
    },
    on: (across, up) => {
      const [a, d, f] = ring(up);
      let w = clamp(across, -1, 1) * 1.35;
      // who turns round shows one side: what has gone out of sight lies on the edge of the body
      if (c.round !== undefined) w = c.back ? Math.max(w, ((90 - c.round) * Math.PI) / 180) : Math.min(w, ((90 - c.round) * Math.PI) / 180);
      const [x, y] = p.P(c.back ? c.at(-Math.sin(w) * a * c.dir, up, f - Math.cos(w) * d) : c.at(Math.sin(w) * a * c.dir, up, f + Math.cos(w) * d)); // from behind, too, + is the same side of the paper
      return [x, y];
    },
  };
}

/** How thick the upper arm with its cloth is at the shoulder, on the paper. */
const rootOf = (p: Pen) => {
  const c = comicOf(p.b);
  return (c.frame.woman ? 0.0445 : p.look.build === 'big' ? 0.06 : 0.054) * p.k * c.size;
};

/** One shoulder on the paper. Body and sleeve meet here: both use the same round corner, so they have one line round them. */
export interface Shoulder {
  side: Side;
  /** 1 = on the right side of the paper. */ x: 1 | -1;
  j: P2;
  r: number;
  /** Where the neck goes into the shoulder, and where this line touches the round of the shoulder. */ neck: P2;
  top: P2;
}

export function shoulderOf(p: Pen, side: Side): Shoulder {
  const c = comicOf(p.b),
    k = p.k * c.size,
    j = p.P(p.b[`${side}Arm`]),
    other = p.P(p.b[side === 'Left' ? 'RightArm' : 'LeftArm']),
    x: 1 | -1 = j[0] >= other[0] ? 1 : -1,
    r = rootOf(p),
    n = p.P(c.at(0, c.frame.neck, 0)),
    neck: P2 = [n[0] + x * (c.frame.woman ? 0.06 : 0.076) * k, n[1] - 0.002 * k],
    v: P2 = [neck[0] - j[0], neck[1] - j[1]],
    l = Math.hypot(...v),
    turn = Math.acos(clamp(r / l, 0, 1)),
    f = Math.atan2(v[1], v[0]) + (x > 0 ? turn : -turn);
  return { side, x, j, r, neck, top: [j[0] + Math.cos(f) * r, j[1] + Math.sin(f) * r] };
}

/** Where on the upper arm a sleeve comes out from under the edge of a waistcoat when the arm goes across the chest. */
const HOLE = 0.42;
/** 1 = the upper arm goes across the chest, 0 = it hangs or goes to the side. */
const crossing = (n: { a: P2; m: P2 }, s: Shoulder) => smooth(clamp((((n.a[0] - n.m[0]) * s.x) / (Math.hypot(n.m[0] - n.a[0], n.m[1] - n.a[1]) || 1) - 0.2) / 0.35));

/** How far the legs go to this side of the paper (s) at the height y. Nothing when no leg is there. */
function legEdge(p: Pen, s: 1 | -1, y: number, thigh: number, shank: number, down = 0.7): number | null {
  const k = p.k * comicOf(p.b).size;
  let out: number | null = null;
  for (const side of ['Left', 'Right'] as Side[]) {
    const [h, m, e] = [p.P(p.b[`${side}UpLeg`]), p.P(p.b[`${side}Leg`]), p.P(p.b[`${side}Foot`])];
    // down = how much of the lower leg counts. A heel that flies up behind does not pull the cloth with it
    for (const [a, b, r0, r1] of [[h, m, thigh, (thigh + shank) / 2], [m, mid(m, e, down), (thigh + shank) / 2, shank]] as [P2, P2, number, number][])
      for (let i = 0; i <= 10; i++) {
        const u = i / 10,
          r = lerp(r0, r1, u) * k,
          v = y - lerp(a[1], b[1], u);
        if (Math.abs(v) >= r) continue;
        const x = lerp(a[0], b[0], u) + s * Math.sqrt(r * r - v * v);
        out = out === null ? x : s > 0 ? Math.max(out, x) : Math.min(out, x);
      }
  }
  return out;
}

/** The edge of a long shirt when somebody walks: the thigh pushes the cloth to this side (s), and it swings back late. */
function aside(p: Pen, q: P2, s: 1 | -1, up: number): P2 {
  const c = comicOf(p.b);
  if (c.walks < 0.01 || up > 0.03) return q;
  const k = p.k * c.size,
    low = clamp(-up / 0.42),
    leg = legEdge(p, s, q[1], 0.096, 0.086, 0) ?? q[0],
    x = s > 0 ? Math.max(q[0], leg) : Math.min(q[0], leg),
    late = -c.dir * c.sideways * low * (c.run ? 0.03 : 0.012) * k + 0.012 * k * low * c.walks * Math.sin(c.step * Math.PI * 4 - 0.9);
  return [lerp(q[0], x, c.walks) + late, q[1]];
}

/** Where the left side of the person is: on the paper (1 = right), and as a sign for `on` of the body. What is sewn or worn on one side
 *  (the end of a sari, a pocket, a bag) has its place on the body. It never goes over to the other side when the person looks the other way. */
const leftOf = (p: Pen) => {
  const c = comicOf(p.b),
    paper = c.back ? -1 : 1;
  return { paper, across: paper * c.dir };
};

/** 1 = we see the body just from the side (only while somebody turns round), 0 = from the front or from behind. */
const sideways = (p: Pen) => {
  const a = comicOf(p.b).round;
  return a === undefined ? 0 : smooth((a - 52) / 18) * smooth((128 - a) / 18);
};

/** Is this arm behind the body? The far one when it hangs, hands on the back, and while somebody turns round the one on the other side. */
export function armHidden(p: Pen, side: Side): boolean {
  const c = comicOf(p.b);
  if (c.round !== undefined) return side !== (p.b[`${c.far}Arm`][2] > p.b[`${c.near}Arm`][2] ? c.far : c.near);
  if (side === c.far) return c.pose.far.to[2] < 0.12 || c.back || !!c.pose.far.behind;
  // from behind, a hand in the lap or before the chest is hidden by the body; a hand that goes out to a door is not
  return !!c.pose.near.behind || (c.back && c.pose.near.to[2] >= 0.1 && Math.abs(p.b[`${side}Hand`][0] - p.b.Spine[0]) < 0.19 * c.size);
}

/** The upper body from the neck down to "hem". flare = how much wider it is there. vest = without sleeves: it ends at the arm hole. */
function trunk(p: Pen, f: Form, hem: number, flare = 0, wider = 0, vest = false): Shape {
  const [A, B] = [shoulderOf(p, 'Left'), shoulderOf(p, 'Right')],
    [L, R] = A.x < 0 ? [A, B] : [B, A],
    k = f.k,
    down: P2[] = [];
  // who walks: more points, because the thigh pushes the cloth
  const steps = [...(vest ? [] : [0.34, 0.31]), 0.22, 0.12, 0.01, ...(comicOf(p.b).walks > 0.01 ? [-0.06, -0.12, -0.18, -0.24, -0.3, -0.36] : [-0.14, -0.28])].filter(u => u > hem + 0.05).concat(hem + 0.012, hem);
  const w = (u: number) => wider + (u < 0.05 ? flare * clamp((0.05 - u) / (0.05 - hem)) : 0);
  for (const u of steps) down.push(aside(p, f.edge(u, 1, w(u)), 1, u));
  const up = steps.map(u => aside(p, f.edge(u, -1, w(u)), -1, u)).reverse(),
    [a, b] = [down[down.length - 1], up[0]],
    sag = (hem < -0.2 ? 0.014 : 0.006) * k;
  const low = [0.03, 0.3, 0.7, 0.97].map((q): P2 => [lerp(a[0], b[0], q), lerp(a[1], b[1], q) + sag * Math.sin(q * Math.PI) + 0.002 * k]);
  // from the neck over the shoulder: the last points lie inside of the sleeve (or go round the arm hole)
  const over = (s: Shoulder): P2[] => {
    const q = (x: number, y: number): P2 => [s.j[0] + s.x * x * s.r, s.j[1] + y * s.r],
      m = mid(s.neck, s.top, 0.5);
    // from the side: neck, chest or back, and no shoulder that sticks out
    const flat = sideways(p),
      on0 = (v: P2, up: number, less: number): P2 => mid(v, f.edge(up, s.x, less), flat);
    if (!vest) return [s.neck, on0([m[0], m[1] + 0.005 * k], 0.475, -0.035), on0(s.top, 0.44, -0.022), on0(q(0.72, -0.35), 0.4, -0.01), on0(q(0.6, 0.3), 0.365, -0.002)];
    // an arm behind the body, or the body from the side: the waistcoat ends where the shoulder ends, and the sleeve looks out behind it
    if (flat > 0.5) return [s.neck, on0(m, 0.475, -0.033), on0(s.top, 0.44, -0.02), on0(s.top, 0.4, -0.008), on0(s.top, 0.34, 0.002), f.edge(0.28, s.x, 0.004)];
    if (armHidden(p, s.side)) return [s.neck, mid(s.neck, s.top, 0.4), mid(s.neck, s.top, 0.76), q(0.02, -0.72), q(0.1, 0.1), f.edge(0.335, s.x, -0.014), f.edge(0.28, s.x, 0.002)];
    // the arm hole runs down to the place where the inner side of the arm begins; under a raised arm it stays at the armpit
    const n = armOf(p, s.side),
      l = Math.hypot(n.m[0] - n.a[0], n.m[1] - n.a[1]) || 1,
      d: P2 = [(n.m[0] - n.a[0]) / l, (n.m[1] - n.a[1]) / l],
      w = n.r[1] + 0.014 * k,
      cross = crossing(n, s),
      e: P2 = [((lerp(n.a[0], n.m[0], 0.36) - s.x * Math.abs(d[1]) * w * (1 - 2 * cross) - s.j[0]) * s.x) / s.r, (lerp(n.a[1], n.m[1], 0.36) + Math.abs(d[0]) * w - s.j[1]) / s.r],
      u = smooth(clamp((-0.1 - e[0]) / 0.5)) * smooth(clamp((e[1] - 0.6) / 0.6));
    const x = lerp(-0.45, e[0], u),
      y = lerp(1.35, e[1], u);
    // an arm across the chest: the edge of the waistcoat goes along the upper side of the sleeve until the sleeve lies before it
    const on: P2 = [lerp(n.a[0], n.m[0], HOLE) - s.x * Math.abs(d[1]) * (w - 0.004 * k), lerp(n.a[1], n.m[1], HOLE) - Math.abs(d[0]) * (w - 0.004 * k)];
    return [s.neck, mid(s.neck, s.top, 0.36), mid(s.neck, s.top, 0.6), ...(cross > 0.5 ? [] : [mid(mid(s.neck, s.top, 0.76), q(-0.5, -0.62), 0.45)]), mid(q(-0.4 + 0.2 * x, -0.3), mid(s.top, on, 0.4), cross), mid(q(x * 0.86, y * 0.42), on, cross), q(x, y), q(x + 0.12, y + 0.35)];
  };
  const n = p.P(comicOf(p.b).at(0, comicOf(p.b).frame.neck, 0));
  return curve([[n[0], n[1] - 0.004 * k], ...over(R), ...down, ...low, ...up, ...over(L).reverse()], true, 0.85);
}

/** The body with its line. Where a sleeve is sewn on there is no line: the line of the sleeve goes on there. */
function body(p: Pen, s: Shape, col: string | ReturnType<typeof shade>, o: CelLook = {}) {
  // from the side the chest and the back are the edge, not the shoulders
  const both = sideways(p) > 0.5 ? [] : [shoulderOf(p, 'Left'), shoulderOf(p, 'Right')];
  except(p, both.map(q => [q.top[0], q.j[1] - q.r * 2.5, q.j[0] + q.x * q.r * 5, q.j[1] + q.r * 0.95]), () => outline(p, s, o.line ?? 1));
  cel(p, s, col, { ...o, line: 0 });
}

/** The side of the body before an arm that lies behind it: the line begins softly at the armpit. */
export function sideLine(p: Pen, side: Side) {
  if (outfitOf(p).kind === 'bandi' || sideways(p) > 0.5) return; // there the edge of the waistcoat, or the line round the body, is this line
  const s = shoulderOf(p, side),
    f = formOf(p);
  edge(p, [[s.j[0] + s.x * 0.3 * s.r, s.j[1] - 0.25 * s.r], [s.j[0] + s.x * 0.58 * s.r, s.j[1] + 0.35 * s.r], f.edge(0.34, s.x), f.edge(0.31, s.x), f.edge(0.26, s.x)], 0, 0.085 * f.k, 0.5);
}

/** The whole body as one shape: shadows of the arms fall only on it. */
export const bodyShape = (p: Pen): Shape => trunk(p, formOf(p), -0.4, 0.02);

const fold = 'rgba(24,10,26,.5)',
  FOLD = 'rgba(24,10,26,.72)';

/** Folds that every cloth has: from the armpits, at the waist. */
function creases(p: Pen, f: Form, tight = 1) {
  const c = comicOf(p.b),
    d = c.dir;
  pen(p, [f.edge(0.33, -d, -0.012), f.on(-0.62, 0.29), f.on(-0.42, 0.27)], 0.9 * tight, fold);
  pen(p, [f.edge(0.3, -d, -0.01), f.on(-0.66, 0.25), f.on(-0.5, 0.21)], 0.8 * tight, fold);
  pen(p, [f.edge(0.33, d, -0.008), f.on(0.7, 0.29), f.on(0.55, 0.275)], 0.8 * tight, fold);
  pen(p, [f.edge(0.09, -d, -0.006), f.on(-0.6, 0.075), f.on(-0.4, 0.085)], 0.9 * tight, fold);
  pen(p, [f.edge(0.05, -d, -0.006), f.on(-0.55, 0.02), f.on(-0.3, 0.035)], 0.8 * tight, fold);
  pen(p, [f.edge(0.08, d, -0.006), f.on(0.62, 0.055), f.on(0.5, 0.06)], 0.8 * tight, fold);
}

// ------------------------------------------------------------------ arms
export interface Sleeve {
  col: string;
  /** Where it ends: 1 = elbow, 2 = wrist. */ to: number;
  /** How much wider than the arm. */ loose: number;
  /** Colour of the cuff. */ cuff?: string;
}

interface ArmNow {
  side: Side;
  arm: Arm;
  a: P2;
  m: P2;
  e: P2;
  r: [number, number, number, number, number];
  hand: HandAt;
}

export function armOf(p: Pen, side: Side): ArmNow {
  const c = comicOf(p.b),
    arm = side === c.near ? c.pose.near : c.pose.far,
    a = p.P(p.b[`${side}Arm`]),
    m = p.P(p.b[`${side}ForeArm`]),
    e = p.P(p.b[`${side}Hand`]),
    k = p.k * c.size,
    w = c.frame.woman ? 0.82 : p.look.build === 'big' ? 1.1 : 1,
    o = side === 'Left' ? 1 : -1,
    O = p.P(c.at(0, 0.0001, 0)),
    on = (v: V3): P2 => {
      const q = p.P(c.at(o * v[0], v[1] + 0.0001, v[2]));
      return [(q[0] - O[0]) / k, (q[1] - O[1]) / k];
    };
  const aim = on(arm.aim),
    l = Math.hypot(...aim) || 1,
    full = Math.hypot(...arm.aim) || 1,
    way: P2 = [aim[0] / l, aim[1] / l],
    th = on(arm.thumb),
    thumb: 1 | -1 = -way[1] * th[0] + way[0] * th[1] >= 0 ? 1 : -1;
  return { side, arm, a, m, e, r: [0.047 * w * k, 0.0455 * w * k, 0.0375 * w * k, 0.036 * w * k, 0.0235 * w * k], hand: { at: e, way, thumb, long: HAND * k * (c.frame.woman ? 0.93 : 1), short: clamp(l / full, 0.72, 1) } };
}

const mid = (a: P2, b: P2, k: number): P2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/** The sleeve. At the shoulder it is as round as the shoulder itself. */
function sleeveOf(p: Pen, n: ArmNow, s: Sleeve, k: number): Limb {
  const w = s.loose * k,
    [, r1, r2, r3, r4] = n.r,
    r0 = rootOf(p);
  if (s.to <= 1) return limbOf(n.a, mid(n.a, n.m, s.to * 0.5), mid(n.a, n.m, s.to), [r0, lerp(r0, r1 + w, 0.7), lerp(r1, r2, s.to * 0.5) + w, lerp(r1, r2, s.to * 0.8) + w, lerp(r1, r2, s.to) + w * 1.1], true);
  const q = s.to - 1;
  return limbOf(n.a, n.m, mid(n.m, n.e, q), [r0, r1 + w * 0.8, r2 + w, lerp(r2, r4, q * 0.5) + (r3 - (r2 + r4) / 2) * q + w, lerp(r2, r4, q) + w * 0.9]);
}

export interface ArmLook {
  sleeve: Sleeve;
  bangles?: string[];
  thing?: (at: HandAt) => void;
  /** Both hands are drawn as one (drawJoined): the arm ends with its cuff. */ noHand?: boolean;
  /** upper: only the sleeve down to the elbow (the rest is behind the body). lower: only from the elbow on, over everything else. */ part?: 'upper' | 'lower';
  /** The body, for the shadow of the arm. */ on?: Shape;
}

/** The line of the shoulder. It lies under the body and under the sleeve, so only its outer half is seen: one line round both. */
export function armUnder(p: Pen, side: Side, o: ArmLook) {
  outline(p, sleeveOf(p, armOf(p, side), o.sleeve, p.k * comicOf(p.b).size).shape);
}

const underSari = (p: Pen, side: Side) => side === 'Left' && outfitOf(p).kind === 'saree';

/** From where on an arm lies before scarf, sari and waistcoat. An arm that goes across the chest is before them nearly from the shoulder on. */
export function overFrom(p: Pen, side: Side, usual: number): number {
  const k = crossing(armOf(p, side), shoulderOf(p, side));
  // the sari lies on the left shoulder: an arm that comes up in front of it is seen whole, with its line
  if (underSari(p, side)) return lerp(usual, -0.14, clamp(k * 1.7));
  return lerp(usual, usual < 0.5 ? HOLE : 0.1, k);
}

/** Runs something only at the upper arm below the arm hole of a waistcoat. From the side the whole arm lies before the body. */
export function belowHole(p: Pen, side: Side, from: number, run: () => void, o?: ArmLook) {
  // the end of a sari lies over the left shoulder, also over the sleeve
  if (o && sideways(p) > 0.5 && !underSari(p, side)) {
    if (outfitOf(p).kind === 'bandi') armUnder(p, side, o);
    return run();
  }
  const n = armOf(p, side),
    k = p.k * comicOf(p.b).size,
    l = Math.hypot(n.m[0] - n.a[0], n.m[1] - n.a[1]) || 1,
    d: P2 = [((n.m[0] - n.a[0]) / l) * 0.085 * k, ((n.m[1] - n.a[1]) / l) * 0.085 * k],
    a = mid(n.a, n.m, from);
  p.g.save();
  const way = poly([[a[0] - d[1], a[1] + d[0]], [a[0] + d[1], a[1] - d[0]], [n.m[0] + d[1] + d[0], n.m[1] - d[0] + d[1]], [n.m[0] - d[1] + d[0], n.m[1] + d[0] + d[1]]]).path;
  // and all round the elbow: there the lower arm begins, also when it is folded back
  way.moveTo(n.m[0] + 0.1 * k, n.m[1]);
  way.arc(n.m[0], n.m[1], 0.1 * k, 0, Math.PI * 2);
  p.g.clip(way);
  if (o && from < 0.6 && underSari(p, side)) armUnder(p, side, o);
  run();
  p.g.restore();
}

export function drawArm(p: Pen, side: Side, o: ArmLook, joined = true) {
  const c = comicOf(p.b),
    n = armOf(p, side),
    k = p.k * c.size,
    skin = skinCol(p),
    s = o.sleeve,
    way = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]),
    long = Math.hypot(n.m[0] - n.a[0], n.m[1] - n.a[1]),
    low = way(n.m, n.e),
    bent = Math.abs(Math.sin(low - way(n.a, n.m))),
    [, , r2, r3, r4] = n.r;

  /** Henna from the hand up to the elbow: borders, a climbing plant, points. */
  const henna = () => {
    if (!p.look.wears?.includes('mehndi') || p.flat) return;
    const g = p.g,
      t: P2 = [-Math.sin(low), Math.cos(low)],
      rad = (u: number) => (u < 0.4 ? lerp(r2, r3, u / 0.4) : lerp(r3, r4, (u - 0.4) / 0.6)),
      q = (u: number, v: number): P2 => {
        const c = mid(n.m, n.e, u),
          r = rad(u) * v;
        return [c[0] + t[0] * r, c[1] + t[1] * r];
      };
    within(p, cone(n.m, n.e, [r2, r3, r4]).shape, () => {
      const line = (u: number, w: number) => pen(p, [q(u, -1.2), q(u + 0.02, 0), q(u, 1.2)], w, HENNA),
        row = (u: number, size: number, off = 0) => {
          g.fillStyle = HENNA;
          for (let i = -3; i <= 3; i++) g.fill(oval(...q(u, (i + off) * 0.36), size * k, size * k).path);
        };
      for (const [u, w] of [[0.16, 2.6], [0.2, 1.2], [0.5, 1.2], [0.54, 2.4], [0.72, 1.2], [0.76, 2.4], [0.97, 2]] as const) line(u, w);
      row(0.25, 0.0042);
      row(0.29, 0.0042, 0.5);
      row(0.63, 0.0062);
      row(0.67, 0.0038, 0.5);
      row(0.59, 0.0038, 0.5);
      // a climbing plant between two borders
      pen(p, Array.from({ length: 9 }, (_, i): P2 => q(0.32 + i * 0.02, 0.55 * Math.sin(i * 1.5))), 1.1, HENNA);
      g.fillStyle = HENNA;
      for (let i = 0; i < 4; i++) for (const v of [-0.62, 0.62]) g.fill(oval(...q(0.33 + i * 0.045, v), 0.0085 * k, 0.0045 * k, low + v).path);
      for (let i = -1; i <= 1; i++) g.fill(poly([q(0.8, i * 0.62), q(0.865, i * 0.62 - 0.26), q(0.93, i * 0.62), q(0.865, i * 0.62 + 0.26)]).path);
    });
  };
  /** No line where the hand grows out of the arm, and the bangles there. */
  const wrist = () => {
    cel(p, tube([mid(n.m, n.e, 0.8), n.e, [n.e[0] + Math.cos(low) * 0.012 * k, n.e[1] + Math.sin(low) * 0.012 * k]], [r4 * 1.05, r4, r4 * 0.98], 3), skin, { line: 0, dark: 0 });
    henna();
    for (const [i, col] of (o.bangles ?? []).entries()) {
      const at = mid(n.m, n.e, 0.93 - i * 0.055),
        d: P2 = [-Math.sin(low) * r4 * 1.22, Math.cos(low) * r4 * 1.22],
        ring: P2[] = [[at[0] - d[0], at[1] - d[1]], [at[0] + Math.cos(low) * 0.006 * k, at[1] + Math.sin(low) * 0.006 * k], [at[0] + d[0], at[1] + d[1]]];
      pen(p, ring, 4.4, '#2a1013');
      pen(p, ring, 3, col);
    }
  };
  /** The end of the sleeve. */
  const cuff = () => {
    const u = s.to > 1 ? low : way(n.a, n.m),
      end = s.to > 1 ? mid(n.m, n.e, s.to - 1) : mid(n.a, n.m, s.to),
      r = (s.to > 1 ? lerp(r2, r4, s.to - 1) : lerp(n.r[1], r2, s.to)) + s.loose * k * 1.05,
      d: P2 = [Math.cos(u), Math.sin(u)],
      t: P2 = [-d[1] * r, d[0] * r],
      band = 0.03 * k,
      past = r * 0.95,
      q = ([[-0.99, past - band], [-1.01, past - band * 0.5], [-1, past], [0, past + r * 0.2], [1, past], [1.01, past - band * 0.5], [0.99, past - band], [0, past - band + r * 0.18]] as P2[]).map(([x, y]): P2 => [end[0] + t[0] * x + d[0] * y, end[1] + t[1] * x + d[1] * y]);
    cel(p, curve(q, true, 0.6), s.cuff ?? css(shade(s.col, 0.95)), { dark: 0.24, line: 0.9 });
  };
  /** Folds in the bend of the arm. */
  const bend = () => {
    const inner = mid(n.a, n.e, 0.5),
      l = Math.hypot(inner[0] - n.m[0], inner[1] - n.m[1]) || 1,
      w: P2 = [(inner[0] - n.m[0]) / l, (inner[1] - n.m[1]) / l],
      at = (x: number, y: number): P2 => [n.m[0] + (w[0] * x - w[1] * y) * k, n.m[1] + (w[1] * x + w[0] * y) * k];
    if (bent > 0.35) for (const y of [-0.028, 0.004, 0.03]) pen(p, [at(0.05, y * 0.35), at(0.01, y * 0.8), at(-0.03, y * 1.5)], 1, FOLD);
    else for (const q of [0.92, 1.02]) pen(p, [at(0.03, (q - 1) * 0.3), at(0.0, (q - 1) * 0.5), at(-0.02, (q - 1) * 0.6)], 0.8, fold);
  };

  const shawled = !!p.look.wears?.includes('shawl');
  if (o.part === 'lower') {
    // from the elbow on: it lies before the own upper arm, before scarf, sari and waistcoat
    const w = s.loose * k,
      q = s.to - 1,
      own = (u: number) => r2 * (1 - u) * (1 - 2 * u) + 4 * r3 * u * (1 - u) + r4 * u * (2 * u - 1),
      size = Math.hypot(n.e[0] - n.m[0], n.e[1] - n.m[1]),
      piece = (z: Limb, col: string | ReturnType<typeof skinCol>, dark: number) => {
        const [x, y, X, Y] = z.shape.box;
        if (o.on && !p.flat) within(p, o.on, () => fading(p, z.shape, n.m, 0.06 * k, 0.12 * k, g => thrown(p, g, z.shape, 0.42, 0.022 * k, 0.012 * k), 0.05 * k));
        for (const e of z.sides) edge(p, e, 0.19 * size, (bent > 0.5 ? 0.28 : 0.42) * size);
        const fill = (g: Ctx) => {
          g.fillStyle = p.flat ?? css(col as string);
          g.fill(z.shape.path);
          if (!p.flat && X > x && Y > y) shaded(p, g, z.shape, dark, 0.02 * k, n.m);
        };
        // at the elbow it grows out of the whole arm below it: no step in colour or shadow
        if (p.flat) fill(p.g);
        else if (shawled) fill(p.g); // it comes out of the edge of the shawl
        else fading(p, z.shape, n.m, start * size, Math.min(start * size + 0.035 * k, (s.to > 1 ? q - 0.08 : 1) * size), fill);
      };
    if (size < 0.02 * k) return;
    // the elbow itself belongs to the whole arm: this part begins a little after it, with the same sides, colour and shadow
    const start = shawled ? 0.06 : bent > 0.5 ? 0.1 : 0.2,
      cut = mid(n.m, n.e, start);
    p.g.save();
    p.g.clip(poly(([[0, -0.3], [1, -0.3], [1, 0.3], [0, 0.3]] as P2[]).map(([x, y]): P2 => [cut[0] + (Math.cos(low) * x - Math.sin(low) * y) * k, cut[1] + (Math.sin(low) * x + Math.cos(low) * y) * k])).path);
    if (s.to <= 1) piece(cone(n.m, n.e, [r2, r3, r4]), skin, 0.32);
    else if (s.to < 1.97) cel(p, tube([mid(n.m, n.e, q), mid(n.m, n.e, (q + 1) / 2), n.e], [own(q), own((q + 1) / 2), r4], 5), skin, { dark: 0.32, soft: 0.016 * k });
    o.thing?.(n.hand);
    if (!o.noHand) drawHand(p, n.arm.hand, n.hand, skin);
    if (s.to < 1.97) wrist();
    if (s.to <= 1) {
      p.g.restore();
      return;
    }
    const r = lerp(r2, r4, q) + w,
      end = mid(n.m, n.e, q),
      z = cone(n.m, [end[0] + Math.cos(low) * r * 0.8, end[1] + Math.sin(low) * r * 0.8], [r2 + w, lerp(r2, r4, q * 0.5) + (r3 - (r2 + r4) / 2) * q + w, lerp(r2, r4, q) + w * 0.9]);
    piece(z, s.col, 0.36);
    cuff();
    p.g.restore();
    return;
  }

  const { shape: sleeve, sides } = sleeveOf(p, n, o.part === 'upper' ? { ...s, to: Math.min(s.to, 1) } : s, k);
  // the arm throws a soft shadow on the body
  if (joined && o.on && !p.flat) within(p, o.on, () => fading(p, sleeve, n.a, 0.1 * k, 0.2 * k, g => thrown(p, g, sleeve, 0.42, 0.022 * k, 0.012 * k), 0.05 * k));
  if (o.part !== 'upper') {
    if (s.to < 1.97) {
      // only the part that looks out of the sleeve
      const u = clamp(s.to - 0.22);
      cel(p, limb(mid(n.a, n.m, u), n.m, n.e, [lerp(n.r[1], r2, u), lerp(n.r[1], r2, (1 + u) / 2), r2, r3, r4]), skin, { dark: 0.32, soft: 0.016 * k });
    }
    o.thing?.(n.hand);
    if (!o.noHand) drawHand(p, n.arm.hand, n.hand, skin);
    if (s.to < 1.97) wrist();
  }
  if (!joined || p.flat) outline(p, sleeve);
  else {
    // the side under the arm begins with a fold at the armpit, the upper side further down: nothing marks the shoulder itself
    const sh = shoulderOf(p, side),
      pit = (q: P2[]) => q[2][1] - sh.x * q[2][0],
      under = pit(sides[0]) > pit(sides[1]) ? 0 : 1;
    sides.forEach((q, i) => edge(p, q, (i === under ? 0.13 : 0.3) * long, (i === under ? 0.4 : 0.55) * long));
  }
  p.g.fillStyle = p.flat ?? css(s.col);
  p.g.fill(sleeve.path);
  if (p.flat) return;
  fading(p, sleeve, n.a, joined ? 0.05 * k : 0, joined ? 0.17 * k : 0.001 * k, g => shaded(p, g, sleeve, 0.36, 0.02 * k, n.m));
  if (s.to >= 0.9)
    within(p, sleeve, () => {
      // folds in the bend of the arm and along the upper arm
      bend();
      const v = way(n.a, n.m);
      for (const [q, x] of [[0.5, -0.55], [0.7, 0.4]]) {
        const z = mid(n.a, n.m, q),
          r = n.r[1] + s.loose * k,
          t: P2 = [-Math.sin(v) * r, Math.cos(v) * r];
        pen(p, [[z[0] + t[0] * x * 1.8, z[1] + t[1] * x * 1.8], [z[0] + t[0] * x * 0.9 + Math.cos(v) * 0.02 * k, z[1] + t[1] * x * 0.9 + Math.sin(v) * 0.02 * k], [z[0] + t[0] * x * 0.2 + Math.cos(v) * 0.05 * k, z[1] + t[1] * x * 0.2 + Math.sin(v) * 0.05 * k]], 0.8, fold);
      }
    });
  if (o.part !== 'upper') cuff();
}

// ------------------------------------------------------------------ below the waist
/** A shoe lies on heel, ball and toes of the foot: it rolls with the step. Seen from the front it is short and wide. */
function shoe(p: Pen, side: Side, col: string) {
  const c = comicOf(p.b),
    k = p.k * c.size,
    a = p.P(p.b[`${side}Foot`]),
    { heel, ball, toe } = c.feet[side],
    [H, B, T] = [p.P(heel), p.P(ball), p.P(toe)],
    wide = Math.abs(T[0] - H[0]) / k;
  if (c.walks > 0.3 ? c.sideways > 0.45 : wide > 0.1) {
    const unit = (q: P2, r: P2): P2 => {
        const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1;
        return [(r[0] - q[0]) / l, (r[1] - q[1]) / l];
      },
      e = unit(H, B),
      // a foot that points half to us is shorter on the paper
      z = clamp(Math.hypot(B[0] - H[0], B[1] - H[1]) / (0.17 * k), 0.55, 1),
      // "up" is the side of the ankle
      up = e[1] * (a[0] - H[0]) - e[0] * (a[1] - H[1]) > 0 ? 1 : -1,
      n: P2 = [e[1] * up, -e[0] * up],
      f = unit(B, T),
      m: P2 = [f[1] * up, -f[0] * up],
      q = (o: P2, u: number, v: number, d: P2 = e, w: P2 = n): P2 => [o[0] + (d[0] * u + w[0] * v) * k, o[1] + (d[1] * u + w[1] * v) * k];
    const s = curve([q(a, -0.05 * z, -0.008), q(a, 0.047 * z, -0.01), q(B, -0.012 * z, 0.05), q(T, -0.01 * z, 0.034, f, m), q(T, 0.016 * z, 0.014, f, m), q(T, 0.004 * z, 0, f, m), B, H, q(H, -0.014 * z, 0.012), q(H, -0.008 * z, 0.045)], true, 0.75);
    cel(p, s, col, { dark: 0.3, inside: () => pen(p, [q(H, -0.014, 0.014), q(B, 0, 0.013), q(T, 0.012, 0.011, f, m)], 0.9, FOLD) });
    return;
  }
  const d = Math.sign(T[0] - H[0]) || c.dir,
    low = Math.max(H[1], T[1]),
    x = lerp(a[0], (H[0] + T[0]) / 2, 0.7),
    w = Math.max(0.043, wide / 2) * k;
  cel(p, curve([[a[0] - 0.045 * k, a[1] + 0.008 * k], [a[0] + 0.045 * k, a[1] + 0.008 * k], [x + w * 1.05, lerp(a[1], low, 0.62)], [x + w * (d > 0 ? 1.15 : 1), low - 0.012 * k], [x + w * 0.7, low], [x - w * 0.7, low], [x - w * (d < 0 ? 1.15 : 1), low - 0.012 * k], [x - w * 1.05, lerp(a[1], low, 0.62)]], true, 0.8), col, { dark: 0.3 });
}

/** Feet with sandals and the lower part of the legs, under a skirt or a sari. */
function bareFeet(p: Pen, shoes: string) {
  const c = comicOf(p.b),
    k = p.k * c.size,
    skin = skinCol(p);
  for (const s of [c.far, c.near]) {
    shoe(p, s, shoes);
    const m = p.P(p.b[`${s}Leg`]),
      e = p.P(p.b[`${s}Foot`]);
    cel(p, limb(mid(m, e, 0.55), mid(m, e, 0.75), [e[0], e[1] + 0.014 * k], [0.04, 0.038, 0.037, 0.035, 0.034].map(v => v * k) as [number, number, number, number, number], true), s === c.far ? css(shade(skin, 0.86)) : skin, { dark: 0.3 });
  }
}

function legs(p: Pen, col: string, shoes: string, r: [number, number, number, number, number]) {
  const c = comicOf(p.b),
    k = p.k * c.size,
    // the leg that is further away is darker and comes first. Softly: trousers do not change their colour when somebody looks the other way
    ahead = (p.b[`${c.near}UpLeg`][2] - p.b[`${c.far}UpLeg`][2]) / (0.075 * c.size),
    light = (s: Side) => 0.93 + 0.07 * clamp(s === c.near ? ahead : -ahead, -1, 1);
  for (const s of ahead < -0.02 ? [c.near, c.far] : [c.far, c.near]) {
    shoe(p, s, shoes);
    const h = p.P(p.b[`${s}UpLeg`]),
      m = p.P(p.b[`${s}Leg`]),
      e = p.P(p.b[`${s}Foot`]);
    const cut = limb([h[0], h[1] - 0.02 * k], m, [e[0], e[1] + 0.036 * k], r.map(v => v * k) as [number, number, number, number, number], true);
    cel(p, cut, css(shade(col, light(s))), {
      dark: 0.36,
      soft: 0.028 * k,
      inside: () => {
        pen(p, [mid(h, m, 0.35), mid(h, m, 0.7), mid(m, e, 0.1)], 0.8, fold);
        for (const q of [0.9, 1]) pen(p, [[mid(h, m, q)[0] - r[2] * k * 0.8, mid(h, m, q)[1]], [m[0], mid(h, m, q)[1] + 0.015 * k], [m[0] + r[2] * k * 0.3, mid(h, m, q)[1] + 0.008 * k]], 0.7, fold);
        for (const q of [0.88, 0.95]) pen(p, [[mid(m, e, q)[0] - r[4] * k * 0.8, mid(m, e, q)[1]], [mid(m, e, q)[0], mid(m, e, q)[1] + 0.012 * k], [mid(m, e, q)[0] + r[4] * k * 0.7, mid(m, e, q)[1] - 0.004 * k]], 0.8, fold);
      },
    });
  }
}

/** A sari or a long skirt from the waist to the floor. Sitting: over the lap, then down before the knees. */
function skirt(p: Pen, f: Form, col: string, border: string, wide: number, print?: string) {
  const c = comicOf(p.b),
    k = f.k,
    mode = c.pose.legs ?? 'stand',
    floor = p.P([0, 0.02 * c.size, 0])[1],
    [hx] = p.P(p.b.Hips),
    sway = (0.012 * noise1(p.t * 0.9, 4) - 0.02 * c.dir * c.sideways * (1 + Math.sin(c.step * Math.PI * 4 - 0.6)) * (c.run ? 2 : 1)) * k,
    d = c.dir;
  const W = 0.12,
    A = p.P(p.b.LeftFoot),
    B = p.P(p.b.RightFoot),
    [back0, front0] = [Math.min(A[0], B[0]), Math.max(A[0], B[0])],
    // the knee pushes the cloth
    push = (q: P2, s: 1 | -1): P2 => {
      const x = c.walks > 0.01 ? (legEdge(p, s, q[1], 0.1, 0.07) ?? q[0]) : q[0];
      return [lerp(q[0], s > 0 ? Math.max(q[0], x) : Math.min(q[0], x), c.walks), q[1]];
    },
    // the side of a skirt: from the hip to the hem, outside of hip and knee
    flank = (s: 1 | -1, end: P2): P2[] => {
      const a = f.edge(-0.12, s, 0.012);
      if (c.walks < 0.01) return [f.edge(-0.02, s, 0.012), a, [lerp(f.edge(-0.12, s, 0.01)[0], end[0], 0.5), lerp(f.edge(-0.12, s)[1], floor, 0.52)]];
      return [f.edge(-0.02, s, 0.012), push(a, s), ...[0.25, 0.5, 0.75].map(u => push([lerp(a[0], end[0], u), lerp(a[1], end[1], u)], s))];
    },
    // who walks: the hem goes with both feet and is held a little higher, so that the feet can be seen
    half = wide * k * lerp(1, 0.86, c.walks),
    from = lerp(hx - wide * k, Math.min(hx - half, back0 - 0.1 * k), c.walks) + sway,
    to = lerp(hx + wide * k, Math.max(hx + half, front0 + 0.1 * k), c.walks) + sway,
    rise = c.walks * (c.run ? 0.1 : 0.05) * k,
    hemX = (u: number) => (u < 0 ? lerp(hx + sway, from, -u) : lerp(hx + sway, to, u)),
    // a foot in the air lifts the cloth over it
    hemY = (x: number) => floor - rise - c.walks * [A, B].reduce((n, q) => n + clamp((floor - q[1]) / k - 0.085, 0, 0.22) * 0.55 * Math.exp(-(((x - q[0]) / (0.13 * k)) ** 2)), 0) * k;
  let s: Shape, low: P2[];
  if (mode === 'stand') {
    low = [];
    for (let i = 0; i <= 10; i++) {
      const u = (i / 10) * 2 - 1;
      low.push([hemX(u), hemY(hemX(u)) + 0.012 * k * Math.cos(u * 1.4) + (i % 2 ? 0.006 : -0.003) * k]);
    }
    s = curve([f.edge(W, -1, 0.004), f.edge(W, 1, 0.004), ...flank(1, low[10]), ...low.slice().reverse(), ...flank(-1, low[0]).reverse()], true, 0.8);
  } else {
    // knees come to us: the lap is a soft round shape, and the cloth falls down from it
    const l = p.P(p.b.LeftLeg),
      r = p.P(p.b.RightLeg),
      a = l[0] < r[0] ? l : r,
      b = l[0] < r[0] ? r : l,
      y = a[1],
      foot = mode === 'sit' ? 0.1 : 0.14;
    low = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      low.push([lerp(a[0] - (0.07 + foot) * k, b[0] + (0.07 + foot) * k, u), floor + 0.014 * k * Math.sin(u * Math.PI) + (i % 2 ? 0.006 : -0.004) * k]);
    }
    s = curve([f.edge(W, -1, 0.004), f.edge(W, 1, 0.004), f.edge(0.03, 1, 0.04), [b[0] + 0.1 * k, y - 0.028 * k], [b[0] + 0.115 * k, y + 0.05 * k], [b[0] + (0.1 + foot * 0.35) * k, lerp(y, floor, 0.55)], ...low.slice().reverse(), [a[0] - (0.1 + foot * 0.35) * k, lerp(y, floor, 0.55)], [a[0] - 0.115 * k, y + 0.05 * k], [a[0] - 0.1 * k, y - 0.028 * k], f.edge(0.03, -1, 0.04)], true, 0.8);
  }
  cel(p, s, col, {
    dark: 0.4,
    soft: 0.04 * k,
    inside: g => {
      if (print) pattern(p, s, print, border, 0.075 * k);
      const top = f.on(0.2, W)[1];
      if (mode === 'stand') {
        // the pleats of the middle, and some long folds
        for (let i = 0; i < 5; i++) pen(p, [[f.on(0.12, 0.08)[0] + (i - 2) * 0.012 * k * d, top + 0.03 * k], [hx + d * (0.03 + (i - 2) * 0.02) * k, lerp(top, floor, 0.5)], [lerp(hx + d * (0.03 + (i - 2) * 0.042) * k + sway, hemX(d * (0.2 + (i - 2) * 0.2)), c.walks), floor - rise]], 1, i % 2 ? fold : FOLD);
        for (const u of [-0.8, -0.55, 0.62, 0.85]) pen(p, [[hx + u * 0.13 * k, lerp(top, floor, 0.14)], [hx + u * 0.17 * k, lerp(top, floor, 0.55)], [hemX(u), floor - rise]], 0.9, fold);
      } else {
        const l = p.P(p.b.LeftLeg),
          r = p.P(p.b.RightLeg);
        for (const [q, o] of [[l, 0.4], [r, 0.4], [l, -0.5], [r, -0.5]] as [P2, number][]) pen(p, [[q[0] + o * 0.05 * k, q[1] + 0.05 * k], [q[0] + o * 0.09 * k, lerp(q[1], floor, 0.5)], [q[0] + o * 0.12 * k, floor]], 1, FOLD);
        pen(p, [[l[0] - 0.09 * k, l[1] + 0.05 * k], [l[0], l[1] + 0.085 * k], [l[0] + 0.08 * k, l[1] + 0.05 * k]], 1, fold);
        pen(p, [[r[0] - 0.08 * k, r[1] + 0.05 * k], [r[0], r[1] + 0.085 * k], [r[0] + 0.09 * k, r[1] + 0.05 * k]], 1, fold);
        pen(p, [[(l[0] + r[0]) / 2, l[1] + 0.01 * k], [(l[0] + r[0]) / 2 + 0.01 * k, lerp(l[1], floor, 0.4)], [(l[0] + r[0]) / 2, floor]], 1.1, FOLD);
      }
      g.strokeStyle = border;
      g.lineJoin = 'round';
      for (const [w, col2] of [[0.075, border], [0.05, css(shade(border, 0.72))], [0.038, border]] as [number, string][]) {
        g.lineWidth = w * k;
        g.strokeStyle = col2;
        g.stroke(curve(low, false).path);
      }
    },
  });
}

/** Small flowers, dots or stripes, only inside of the cloth. */
function pattern(p: Pen, s: Shape, kind: string, col: string, step: number) {
  const g = p.g,
    [x0, y0, x1, y1] = s.box;
  if (kind === 'stripes' || kind === 'checks') {
    g.strokeStyle = css(col, 0.4);
    g.lineWidth = Math.max(0.8, step * 0.07);
    g.beginPath();
    for (let x = x0; x < x1; x += step * 0.7) {
      g.moveTo(x, y0);
      g.lineTo(x, y1);
    }
    if (kind === 'checks')
      for (let y = y0; y < y1; y += step * 0.7) {
        g.moveTo(x0, y);
        g.lineTo(x1, y);
      }
    g.stroke();
    return;
  }
  const ax = Math.round((x0 + x1) / 2),
    n = Math.ceil((x1 - x0) / step / 2) + 1;
  g.fillStyle = css(col, 0.7);
  for (let j = 0, y = y0 + step * 0.4; y < y1; y += step * 0.8, j++)
    for (let i = -n; i <= n; i++) {
      const x = ax + (i + (j % 2) * 0.5) * step,
        r = step * 0.075;
      if (kind === 'dots') g.fill(oval(x, y, r, r).path);
      else {
        for (let q = 0; q < 4; q++) g.fill(oval(x + Math.cos((q * Math.PI) / 2 + 0.7) * r * 1.15, y + Math.sin((q * Math.PI) / 2 + 0.7) * r * 1.15, r * 0.8, r * 0.8).path);
      }
    }
}

// ------------------------------------------------------------------ the whole clothes
export interface Dress {
  sleeve: Sleeve;
  /** Everything under the arms of this side: legs and skirt. */ lower: () => void;
  upper: () => void;
  /** After the neck: collar, scarf, end of the sari. */ front: () => void;
  /** From where on an arm lies before all this: 0.34 = the waistcoat covers only the shoulder, 0.8 = usual. */ cover?: number;
  /** No collar: we see where the neck goes into the shoulders. */ open?: boolean;
  /** Before the neck is drawn: the inner side of the collar behind it, and the waistcoat. */ behind?: () => void;
  /** The opening of a dress with a collar: the neck is seen only in it. */ hole?: Shape;
  bangles?: string[];
}

export function dressOf(p: Pen): Dress {
  const o = outfitOf(p),
    f = formOf(p),
    c = comicOf(p.b),
    k = f.k,
    back = c.back,
    d = c.dir,
    left = leftOf(p).across,
    print = p.look.print,
    neckAt = p.P(p.b.Neck);
  // ---- round the neck. Own measures: x + = to the side where the person looks, y = height over the hips (0.53 = where the neck begins)
  const W = neckOf(p) * HEAD * 1.18 + 0.008,
    flat = sideways(p),
    front = Math.min(0.97 * W, ((f.on(0, 0.46)[0] - neckAt[0]) * d) / k),
    at = (x: number, y: number): P2 => [neckAt[0] + d * x * k, neckAt[1] + (0.53 - y) * k],
    /** A line from a to b that bows down by "sag". */
    bow = (a: P2, b: P2, sag: number, n = 8): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => at(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n) - sag * 4 * (i / n) * (1 - i / n))),
    /** The opening of the cloth: the skin of the neck is seen only here. deep = where it ends at the front. */
    opening = (deep: number, half: number) => poly([...bow([-W, 0.548], [front - half, deep + half * 2.2], 0.014), at(front, deep), ...bow([front + half, deep + half * 2.2], [W, 0.546], 0.014), at(W * 1.5, 0.8), at(-W * 1.5, 0.8)]),
    /** From behind the collar stands round the neck: no skin below it. */
    onlyAbove = () => poly([at(-W * 2, 0.53), at(W * 2, 0.53), at(W * 2, 0.9), at(-W * 2, 0.9)]),
    /** The inner side of the collar behind the neck. */
    nape = (col: string, high = 0.566) => () => {
      if (!back) cel(p, curve([at(-W * 1.02, 0.54), at(-W * 0.92, high - 0.006), at(-W * 0.4, high + 0.002), at(W * 0.4, high + 0.002), at(W * 0.9, high - 0.006), at(W, 0.54), at(W * 0.7, 0.514), at(-W * 0.7, 0.514)], true, 0.8), css(shade(col, 0.6)), { dark: 0.2 });
    },
    /** Cloth that lies on cloth throws a small shadow. */
    under = (s: P2[]) => within(p, bodyShape(p), () => {
      p.g.fillStyle = 'rgba(34,14,34,.26)';
      p.g.fill(poly(s.map(([x, y]): P2 => [x - d * 0.003 * k, y + 0.0095 * k])).path);
    });
  /** The collar of a shirt: a band stands round the neck, and the leaf falls over it to both sides. The top button is open. */
  const collar = (col: string) => {
    if (back) {
      cel(p, curve([[neckAt[0] - 0.075 * k, neckAt[1] - 0.034 * k], [neckAt[0], neckAt[1] - 0.026 * k], [neckAt[0] + 0.075 * k, neckAt[1] - 0.034 * k], [neckAt[0] + 0.088 * k, neckAt[1] + 0.022 * k], [neckAt[0], neckAt[1] + 0.034 * k], [neckAt[0] - 0.088 * k, neckAt[1] + 0.022 * k]], true, 0.8), col);
      return;
    }
    // the edges of the cloth below the open button
    pen(p, bow([front - 0.02, 0.455], [front + 0.001, 0.408], 0.002, 3), 0.9);
    pen(p, bow([front + 0.018, 0.455], [front + 0.001, 0.408], 0.002, 3), 0.9);
    const turned = clamp(front / 0.045),
      leaves: [P2, P2, P2, P2, P2, number][] = [
        // side of the neck, front end, tip, over the shoulder, back to the neck
        [[W * 0.97, 0.553], [front + 0.013, 0.447], [front + lerp(0.062, 0.044, turned), 0.388], [W + 0.021, 0.488], [W + 0.013, 0.527], 0.012],
        [[-W * 0.99, 0.555], [front - 0.013, 0.447], [front - lerp(0.062, 0.07, turned), 0.384], [-W - 0.026, 0.482], [-W - 0.016, 0.527], 0.016],
      ];
    for (const [side, end, tip, over, behind, sag] of leaves) {
      if (side[0] > 0 && flat > 0.3) continue; // the leaf on the other side of the neck is not seen
      const inner = bow(side, end, sag),
        s = [...inner, ...bow(end, tip, -0.003, 4), ...bow(tip, over, -0.006), at(...behind)];
      // the band that stands at the neck, a little darker because it lies in the shadow of the leaf
      const toMiddle = side[0] > 0 ? -1 : 1;
      cel(p, poly([...inner, ...bow([side[0] + toMiddle * 0.006, side[1] - 0.002], [end[0] + toMiddle * 0.001, end[1]], sag - 0.004).reverse()]), css(shade(col, 0.72)), { line: 0.7, dark: 0 });
      under(s);
      cel(p, poly(s), col, {
        dark: 0.22,
        inside: () => {
          const seam = 0.0065;
          pen(p, [...bow([end[0], end[1] - seam * 1.4], [tip[0] - Math.sign(tip[0] - end[0]) * seam * 0.6, tip[1] + seam * 1.5], -0.003, 4), ...bow([tip[0] - Math.sign(tip[0] - end[0]) * seam * 0.6, tip[1] + seam * 1.5], [over[0] - Math.sign(over[0]) * seam, over[1] + seam * 0.6], -0.006)], 0.55, 'rgba(24,10,26,.38)');
        },
      });
    }
  };
  /** Skin in the open neck of a dress. Only on the cloth: so there is no line across the neck. */
  const neckline = (s: Shape) => within(p, trunk(p, f, 0.1), () => cel(p, s, shade(skinCol(p), 0.95), { line: 0.9, dark: 0 }));
  /** The standing collar of a kurta: one even band round the neck that meets at the front. trim = a line of gold on it. */
  const band = (col: string, trim?: string) => {
    if (back) return void cel(p, curve([at(-W, 0.565), at(0, 0.56), at(W, 0.565), at(W * 1.1, 0.522), at(0, 0.512), at(-W * 1.1, 0.522)], true, 0.8), col, { dark: 0.2 });
    const gap = 0.0055;
    for (const s of [1, -1]) {
      const top = bow([s * W * 0.98, 0.556], [front + s * gap, 0.486], 0.013),
        low = bow([front + s * gap * 0.6, 0.449], [s * (W + 0.009), 0.519], 0.014);
      under([...top, ...low]);
      cel(p, poly([...top, at(front + s * gap * 0.5, 0.48), ...low]), col, { dark: 0.24, inside: () => trim && pen(p, bow([front + s * gap, 0.457], [s * (W + 0.006), 0.526], 0.014), 1.5, trim) });
    }
  };
  /** The strip with the buttons at the front of a kurta. */
  const placket = (to: number, col: string, dots: number, dot: string) => {
    if (back) return;
    const w = 0.0155,
      q = (x: number, y: number): P2 => {
        const m = f.on(0, y);
        return [m[0] + d * x * k, m[1]];
      };
    cel(p, poly([q(-w, 0.45), q(w, 0.45), q(w, to + 0.012), q(0, to), q(-w, to + 0.012)]), col, { line: 0.7, dark: 0.12 });
    for (let i = 0; i < dots; i++) cel(p, oval(...q(0, lerp(0.425, to + 0.03, i / Math.max(1, dots - 1))), 0.0058 * k, 0.0058 * k), dot, { line: 0.55, dark: 0 });
  };
  const buttons = (from: number, to: number, n: number, col: string) => {
    if (back || p.flat) return;
    for (let i = 0; i < n; i++) cel(p, oval(...f.on(0.02, lerp(from, to, i / (n - 1))), 0.0062 * k, 0.0062 * k), col, { line: 0.6, dark: 0 });
  };
  const seam = (from: number, to: number, x = 0) => {
    if (!back) pen(p, [f.on(x, from), f.on(x, (from + to) / 2), f.on(x, to)], 1, FOLD);
  };

  switch (o.kind) {
    case 'uniform':
      return {
        sleeve: { col: o.main, to: 1.93, loose: 0.01, cuff: css(shade(o.main, 0.92)) },
        lower: () => legs(p, o.second, o.shoes, [0.088, 0.078, 0.062, 0.056, 0.058]),
        upper: () => {
          body(p, trunk(p, f, -0.05), o.main, {
            dark: 0.38,
            inside: () => {
              creases(p, f);
              seam(0.44, 0.0);
              if (back) pen(p, [f.edge(0.42, -1, -0.03), f.on(0, 0.4), f.edge(0.42, 1, -0.03)], 0.9, fold);
            },
          });
          // belt
          const b = curve([f.edge(0.035, -1, 0.004), f.edge(0.035, 1, 0.004), f.edge(-0.012, 1, 0.006), f.edge(-0.012, -1, 0.006)], true, 0.3);
          cel(p, b, '#3a2417');
          if (back) return;
          const [x, y] = f.on(0.02, 0.012);
          cel(p, poly([[x - 0.026 * k, y - 0.022 * k], [x + 0.026 * k, y - 0.022 * k], [x + 0.026 * k, y + 0.022 * k], [x - 0.026 * k, y + 0.022 * k]]), '#c9a24a', { line: 0.8 });
          buttons(0.4, 0.09, 5, '#e6e2d6');
          for (const s of [-0.5, 0.52]) {
            const w = 0.17,
              q = (u: number, v: number) => f.on(s + u * w, 0.3 + v);
            cel(p, poly([q(-1, 0.018), q(1, 0.018), q(1, -0.075), q(0, -0.084), q(-1, -0.075)]), css(shade(o.main, 1.03)), { dark: 0.12, line: 0.75 });
            cel(p, poly([q(-1.06, 0.026), q(1.06, 0.026), q(1.06, -0.004), q(0, -0.018), q(-1.06, -0.004)]), css(shade(o.main, 1.05)), { dark: 0.12, line: 0.75 });
            cel(p, oval(...q(0, -0.006), 0.005 * k, 0.005 * k), '#d8b25a', { line: 0.5, dark: 0 });
          }
          // the name on the chest
          const t = f.on(-0.5 * left, 0.352);
          cel(p, poly([[t[0] - 0.034 * k, t[1] - 0.01 * k], [t[0] + 0.034 * k, t[1] - 0.01 * k], [t[0] + 0.034 * k, t[1] + 0.01 * k], [t[0] - 0.034 * k, t[1] + 0.01 * k]]), '#15161c', { line: 0.6, dark: 0 });
          pen(p, [[t[0] - 0.022 * k, t[1]], [t[0], t[1] + 0.001 * k], [t[0] + 0.022 * k, t[1]]], 1.4, '#e9dfc8');
        },
        behind: nape(o.main),
        hole: back ? onlyAbove() : opening(0.408, 0.02),
        front: () => {
          collar(css(shade(o.main, 1.06)));
          // shoulder straps
          for (const s of flat > 0.3 ? [] : (['Left', 'Right'] as Side[])) {
            // they lie on the line from the neck to the shoulder
            const q = shoulderOf(p, s),
              i = mid(q.neck, q.top, 0.42),
              e: P2 = [q.j[0] + q.x * q.r * 0.62, q.j[1] - q.r * 0.72],
              w: P2 = [-q.x * 0.012 * k, 0.027 * k];
            cel(p, curve([[i[0], i[1] + 0.002 * k], mid(i, e, 0.6), e, [e[0] + w[0] * 0.4, e[1] + w[1] * 0.75], [i[0] + w[0] * 0.5, i[1] + w[1]]], true, 0.45), o.second, { line: 0.85, dark: 0.2 });
            cel(p, oval(i[0] + q.x * 0.012 * k + w[0] * 0.3, i[1] + w[1] * 0.62, 0.0045 * k, 0.0045 * k), '#d8b25a', { line: 0.4, dark: 0 });
          }
        },
      };
    case 'shirt':
      return {
        sleeve: { col: o.main, to: 1.9, loose: 0.01, cuff: css(shade(o.main, 0.94)) },
        lower: () => legs(p, o.second, o.shoes, [0.088, 0.078, 0.062, 0.056, 0.058]),
        upper: () => {
          const s = trunk(p, f, -0.13, 0.012);
          body(p, s, o.main, {
            dark: 0.38,
            inside: () => {
              if (print) pattern(p, s, print, css(shade(o.main, 0.62)), 0.05 * k);
              creases(p, f);
              seam(0.44, -0.13);
            },
          });
          buttons(0.38, -0.06, 5, css(shade(o.main, 1.35)));
          if (!back) {
            const q = (u: number, v: number) => f.on((0.5 + u * 0.17) * left, 0.3 + v);
            pen(p, [q(-1, 0.02), q(0, 0.022), q(1, 0.02)], 1, FOLD);
            pen(p, [q(-1, 0.02), q(-1, -0.06), q(0, -0.08), q(1, -0.06), q(1, 0.02)], 0.9, FOLD);
          }
        },
        behind: nape(o.main),
        hole: back ? onlyAbove() : opening(0.408, 0.02),
        front: () => collar(css(shade(o.main, 1.06))),
      };
    case 'kurta':
    case 'sherwani':
      return {
        sleeve: { col: o.main, to: 1.9, loose: 0.015 },
        lower: () => legs(p, o.second, o.shoes, [0.09, 0.08, 0.066, 0.06, 0.052]),
        upper: () => {
          const s = trunk(p, f, -0.42, 0.03);
          body(p, s, o.main, { dark: 0.38, inside: () => { if (print) pattern(p, s, print, o.third, 0.06 * k); creases(p, f); if (o.kind === 'sherwani') seam(0.45, -0.4); longFolds(p, f, -0.42); } });
          if (o.kind === 'sherwani') buttons(0.41, 0.02, 6, '#d8a94a');
          else placket(0.2, css(shade(o.main, 1.03)), 4, css(shade(o.main, 0.62)));
        },
        behind: nape(o.main),
        hole: back ? onlyAbove() : opening(0.452, 0.006),
        front: () => band(css(shade(o.main, 1.04)), o.kind === 'sherwani' ? '#d8a94a' : undefined),
      };
    case 'bandi':
      return {
        sleeve: { col: o.main, to: 1.9, loose: 0.015, cuff: css(shade(o.main, 0.96)) },
        lower: () => legs(p, o.second, o.shoes, [0.09, 0.08, 0.066, 0.06, 0.052]),
        upper: () => {
          const kurta = trunk(p, f, -0.4, 0.028);
          // its line is seen only below the waistcoat
          const [x, y] = f.on(0, 0.02);
          const ends = (['Left', 'Right'] as Side[]).map(s => shoulderOf(p, s));
          except(p, [...ends.map((q): [number, number, number, number] => [q.top[0], q.j[1] - q.r * 2.5, q.j[0] + q.x * q.r * 5, q.j[1]]), [x - 2 * k, Math.min(ends[0].j[1], ends[1].j[1]) - 0.2 * ends[0].r, x + 2 * k, y]], () => outline(p, kurta));
          cel(p, kurta, o.main, { line: 0, dark: 0.38, inside: () => longFolds(p, f, -0.4) });
        },
        cover: 0.34,
        hole: back ? onlyAbove() : opening(0.452, 0.006),
        behind: () => {
          // the waistcoat over it: a long V at the front, with a row of buttons
          const vest = trunk(p, f, -0.07, 0.012, 0.004, true);
          cel(p, vest, o.third, {
            dark: 0.4,
            inside: () => {
              creases(p, f, 1.15);
              if (back) {
                pen(p, [f.on(0, 0.42), f.on(0, 0.2), f.on(0, -0.06)], 1, FOLD);
                return;
              }
              seam(0.24, -0.07);
              for (const s of [-0.58, 0.6]) {
                pen(p, [f.on(s - 0.2, 0.075), f.on(s, 0.068), f.on(s + 0.17, 0.075)], 1.6, '#1a1013');
                pen(p, [f.on(s - 0.2, 0.062), f.on(s, 0.055), f.on(s + 0.17, 0.062)], 0.8, FOLD);
              }
              pen(p, [f.on(0.38 * left, 0.32), f.on(0.5 * left, 0.316), f.on(0.62 * left, 0.32)], 1.4, '#1a1013');
            },
          });
          if (back) return;
          // the kurta in the opening of the waistcoat, with its own strip of buttons and the shadow of the edge on it
          const m = f.on(0, 0.235),
            end: P2 = [((m[0] - neckAt[0]) * d) / k, 0.53 - (m[1] - neckAt[1]) / k],
            near = bow([lerp(-W - 0.012, W * 0.3, flat), lerp(0.516, 0.51, flat)], end, 0.02),
            far = bow([W + 0.008, 0.514], end, 0.02),
            cut = poly([...near, ...far.reverse(), at(0, 0.53)]);
          cel(p, cut, o.main, {
            line: 1.25,
            dark: 0.46,
            inside: () => {
              placket(0.12, css(shade(o.main, 1.03)), 5, css(shade(o.main, 0.62)));
              pen(p, [at(-W * 0.8, 0.47), at(lerp(-W, front, 0.45), 0.43), at(lerp(-W, front, 0.62), 0.38)], 0.7, fold);
              pen(p, [at(W * 0.86, 0.47), at(lerp(W, front, 0.4), 0.44), at(lerp(W, front, 0.55), 0.4)], 0.7, fold);
            },
          });
          // the seam along the edge of the waistcoat
          within(p, vest, () => {
            for (const [s, e] of [[-1, near], [1, far]] as [number, P2[]][]) pen(p, e.map(([x, y]): P2 => [x + d * s * 0.0085 * k, y + 0.002 * k]), 0.6, FOLD);
          });
          buttons(0.21, -0.03, 5, '#d8c39a');
          nape(o.main)();
        },
        front: () => band(css(shade(o.main, 1.04))),
      };
    case 'kameez':
      return {
        open: true,
        sleeve: { col: o.main, to: 1.42, loose: 0.011, cuff: o.third },
        bangles: p.look.wears?.includes('bangles') ? ['#e2b04a', '#c2352b'] : undefined,
        lower: () => ((c.pose.legs ?? 'stand') === 'stand' ? legs(p, o.second, o.shoes, [0.08, 0.066, 0.05, 0.042, 0.034]) : skirt(p, f, o.main, o.third, 0.2, print)),
        upper: () => {
          const s = (c.pose.legs ?? 'stand') === 'stand' ? trunk(p, f, -0.44, 0.045) : trunk(p, f, 0.02, 0.01);
          body(p, s, o.main, {
            dark: 0.38,
            inside: g => {
              if (print) pattern(p, s, print, css(shade(o.main, 0.62)), 0.062 * k);
              creases(p, f);
              if (c.pose.legs && c.pose.legs !== 'stand') return;
              longFolds(p, f, -0.44);
              const [hemL, hemR] = [aside(p, f.edge(-0.44, -1, 0.05), -1, -0.44), aside(p, f.edge(-0.44, 1, 0.05), 1, -0.44)],
                low = [-1, -0.5, 0, 0.5, 1].map(u => [lerp(hemL[0], hemR[0], (u + 1) / 2), hemL[1]] as P2);
              g.strokeStyle = o.third;
              g.lineWidth = 0.05 * k;
              g.stroke(curve(low, false).path);
              g.strokeStyle = o.second;
              g.lineWidth = 0.012 * k;
              g.stroke(curve(low.map(([x, y]): P2 => [x, y - 0.034 * k]), false).path);
            },
          });
          if (!back) scarfBehind(p, k, o.second);
        },
        behind: () => {
          if (!back) {
            // a round neck with a border
            const m = f.on(0, 0.405),
              s = curve([[neckAt[0] - 0.066 * k, neckAt[1] - 0.022 * k], [m[0] - 0.052 * k, lerp(neckAt[1], m[1], 0.62)], [m[0], m[1]], [m[0] + 0.045 * k, lerp(neckAt[1], m[1], 0.62)], [neckAt[0] + 0.064 * k, neckAt[1] - 0.022 * k]]);
            within(p, trunk(p, f, 0.1), () => cel(p, s, o.third, { line: 4.2, ink: o.third, dark: 0 }));
            neckline(s);
          }
        },
        front: () => {
          dupatta(p, f, o.second, o.third);
        },
      };
    case 'lehenga':
    case 'saree': {
      const veiled = p.look.wears?.includes('ghunghat');
      return {
        open: true,
        sleeve: { col: o.third, to: 0.62, loose: 0.008, cuff: o.second },
        bangles: p.look.wears?.includes('bangles') ? (veiled ? ['#c2352b', '#e2b04a', '#c2352b', '#e2b04a'] : ['#e2b04a', '#c2352b']) : undefined,
        lower: () => {
          // who walks shows the feet under the hem
          if (c.walks > 0.05) bareFeet(p, o.shoes);
          skirt(p, f, o.main, o.second, o.kind === 'lehenga' || veiled ? 0.31 : 0.215, print);
        },
        upper: () => {
          // skin at the waist, the blouse, and the cloth round the hips
          body(p, trunk(p, f, 0.06), shade(skinCol(p), 0.96), { dark: 0.36 });
          const blouse = trunk(p, f, 0.2, 0, 0.003);
          body(p, blouse, o.third, { dark: 0.34, inside: () => creases(p, f, 0.8) });
        },
        behind: () => {
          if (!back) {
            const m = f.on(0, 0.385),
              s = curve([[neckAt[0] - 0.07 * k, neckAt[1] - 0.02 * k], [m[0] - 0.062 * k, lerp(neckAt[1], m[1], 0.7)], [m[0], m[1]], [m[0] + 0.054 * k, lerp(neckAt[1], m[1], 0.7)], [neckAt[0] + 0.068 * k, neckAt[1] - 0.02 * k]]);
            neckline(s);
          }
        },
        front: () => {
          if (!back) {
            const m = f.on(0, 0.385);
            // a thin gold chain; from the side only the half on this side of the neck
            if (flat < 0.3) pen(p, [[neckAt[0] - 0.05 * k, neckAt[1] + 0.0 * k], [m[0], lerp(neckAt[1], m[1], 0.66)], [neckAt[0] + 0.05 * k, neckAt[1] + 0.0 * k]], 1.8, '#d9a53c');
            else within(p, trunk(p, f, 0.1), () => pen(p, [[neckAt[0] - d * 0.05 * k, neckAt[1]], [neckAt[0], neckAt[1] + 0.035 * k], [lerp(neckAt[0], m[0], 0.9), lerp(neckAt[1], m[1], 0.72)]], 1.8, '#d9a53c'));
          }
          pallu(p, f, o.main, o.second, print);
        },
      };
    }
  }
}

function longFolds(p: Pen, f: Form, hem: number) {
  for (const [u, w] of [[-0.6, 1], [-0.2, 0.8], [0.3, 0.9], [0.66, 0.8]]) pen(p, [f.on(u * 0.8, 0.0), f.on(u * 0.95, hem * 0.5), f.on(u * 1.05, hem * 0.96)], w, fold);
}

/** The end of the sari: from the waist on the near side up over the chest to the far shoulder, and down behind it. */
function pallu(p: Pen, f: Form, col: string, border: string, print?: string) {
  const c = comicOf(p.b),
    d = c.dir,
    left = leftOf(p).across,
    k = f.k;
  if (c.back) {
    // from behind: it comes over the shoulder and falls down the back in one long piece
    const [x, y] = p.P(p.b.LeftArm),
      low = p.P(c.at(0, -0.24, 0))[1],
      sway = 0.012 * k * noise1(p.t * 0.8, 9),
      // while somebody turns round we see less and less of it, and it lies along the edge of the back
      t = c.round === undefined || d < 0 ? 0 : smooth((172 - c.round) / 40),
      A = f.on(lerp(-0.18, -0.34, t) * left, 0.2)[0],
      X = lerp(x, f.edge(0.2, -1, 0.012)[0], t),
      up = lerp(x + 0.075 * k, (X + A) / 2 + 0.02 * k, t),
      s = curve([[lerp(x, X, 0.4), y - 0.03 * k], [up, y - 0.045 * k], [lerp(X, A, 0.75), y + 0.05 * k], [A, f.on(0, 0.2)[1]], [A + 0.02 * k + sway, low], [X + sway, low + 0.02 * k], [X + 0.005 * k, f.on(0, 0.2)[1]]], true, 0.6);
    cel(p, s, col, { dark: 0.36, inside: g => {
      if (print) pattern(p, s, print, border, 0.075 * k);
      for (const u of [0.25, 0.5, 0.75]) pen(p, [[lerp(lerp(x, X, 0.4), up, u), y - 0.03 * k], [lerp(X, A, u), f.on(0, 0.2)[1]], [lerp(X, A + 0.02 * k, u) + sway, low]], 1, FOLD);
      g.fillStyle = border;
      g.fillRect(s.box[0] - 9, low - 0.05 * k, s.box[2] - s.box[0] + 18, 0.034 * k);
    } });
    return;
  }
  // the cloth goes from the right hip up to the left shoulder
  const q = shoulderOf(p, 'Left'),
    a = q.j,
    top: P2 = [q.top[0] + 0.004 * k, q.top[1] - 0.005 * k],
    S = [
      f.edge(0.1, -1, 0.008),
      f.on(-0.55 * left, 0.23),
      f.on(-0.05 * left, 0.36),
      [lerp(q.neck[0], q.top[0], 0.42), lerp(q.neck[1], q.top[1], 0.42) - 0.004 * k] as P2,
      top,
      [a[0] + 0.6 * q.r, a[1] - 0.3 * q.r] as P2,
      [a[0] + 0.42 * q.r, a[1] + 0.95 * q.r] as P2,
      f.on(0.84 * left, 0.27),
      f.on(0.7 * left, 0.17),
      f.edge(0.05, 1, 0.008),
      f.on(0.3 * left, 0.04),
      f.edge(0.02, -1, 0.01),
    ],
    flat = sideways(p);
  // from the side the far shoulder is not seen: the cloth goes up along the chest
  if (flat > 0 && d > 0) for (const [i, up] of [[3, 0.455], [4, 0.44], [5, 0.4], [6, 0.34]]) S[i] = mid(S[i], f.edge(up, 1, -0.004), flat);
  const s = curve(S, true, 0.85);
  p.g.save();
  if (flat > 0) p.g.clip(trunk(p, f, -0.1, 0, 0.02).path);
  cel(p, s, col, {
    dark: 0.36,
    inside: g => {
      if (print) pattern(p, s, print, border, 0.075 * k);
      for (const u of [0.18, 0.4, 0.62, 0.82]) pen(p, [mid(f.edge(0.1, -1), f.edge(0.02, -1), u), mid(f.on(-0.3 * left, 0.31), f.on(0.4 * left, 0.13), u), mid(top, [a[0] + 0.02 * k, a[1] + 0.02 * k], u)], 1, u > 0.5 ? FOLD : fold);
      g.lineWidth = 0.042 * k;
      g.strokeStyle = border;
      g.stroke(curve(S.slice(0, 5), false, 0.85).path);
      g.lineWidth = 0.008 * k;
      g.strokeStyle = css(shade(border, 0.62));
      g.stroke(curve(S.slice(0, 5).map(([x, y], i): P2 => [x + 0.012 * k * (i < 3 ? 1 : 0.4), y + 0.013 * k]), false, 0.85).path);
    },
  });
  p.g.restore();
}

/** The end of the sari that hangs down behind the shoulder and the far arm. */
export function palluBehind(p: Pen) {
  const o = outfitOf(p);
  if (o.kind !== 'saree' || p.look.wears?.includes('ghunghat') || comicOf(p.b).back) return;
  const c = comicOf(p.b),
    f = formOf(p),
    k = f.k,
    a = p.P(p.b.LeftArm),
    low = p.P(c.at(0, -0.3, 0))[1],
    sway = 0.02 * k * noise1(p.t * 0.8, 9) - c.dir * (c.run ? 0.17 : 0.07) * k * c.walks * (1 + 0.35 * Math.sin(c.step * Math.PI * 4 - 1));
  const s = curve([[a[0] - 0.05 * k, a[1] - 0.02 * k], [a[0] + 0.035 * k, a[1]], [a[0] + 0.075 * k, lerp(a[1], low, 0.35)], [a[0] + 0.1 * k + sway, lerp(a[1], low, 0.75)], [a[0] + 0.11 * k + sway, low], [a[0] - 0.06 * k + sway, low + 0.02 * k], [a[0] - 0.09 * k, lerp(a[1], low, 0.5)]]);
  cel(p, s, css(shade(o.main, 0.84)), { dark: 0.4, inside: g => { for (const u of [-0.03, 0.02, 0.06]) pen(p, [[a[0] + u * 0.5 * k, a[1]], [a[0] + u * k, lerp(a[1], low, 0.5)], [a[0] + u * 1.3 * k + sway, low]], 0.9, FOLD); g.fillStyle = o.second; g.fillRect(s.box[0] - 9, low - 0.045 * k, s.box[2] - s.box[0] + 18, 0.03 * k); } });
}

/** Loose ends stay behind who walks, and jump with each step. In metres to the side of the paper. */
const trail = (c: ReturnType<typeof comicOf>, walk: number, run: number) => -c.dir * c.sideways * (c.run ? run : walk) * (1 + 0.5 * Math.sin(c.step * Math.PI * 4 - 1.2));

/** The part of the scarf that lies round the back of the neck. */
function scarfBehind(p: Pen, k: number, col: string) {
  const [x, y] = p.P(p.b.Neck),
    q = (u: number, v: number): P2 => [x + u * k, y + v * k];
  cel(p, curve([q(-0.078, -0.03), q(-0.052, -0.062), q(0, -0.074), q(0.052, -0.062), q(0.078, -0.03), q(0.045, 0.01), q(0, 0.02), q(-0.045, 0.01)]), css(shade(col, 0.72)), { dark: 0.3 });
}

/** A light scarf round the neck: both ends hang down before the chest. */
function dupatta(p: Pen, f: Form, col: string, border: string) {
  const c = comicOf(p.b),
    d = c.dir,
    k = f.k,
    n = p.P(p.b.Neck),
    sway = 0.008 * k * noise1(p.t * 0.7, 13) + trail(c, 0.022, 0.06) * k;
  if (c.back) {
    cel(p, curve([[n[0] - 0.12 * k, n[1] + 0.02 * k], [n[0] - 0.05 * k, n[1] - 0.03 * k], [n[0] + 0.05 * k, n[1] - 0.03 * k], [n[0] + 0.12 * k, n[1] + 0.02 * k], [n[0] + 0.07 * k, n[1] + 0.12 * k], [n[0], n[1] + 0.16 * k], [n[0] - 0.07 * k, n[1] + 0.12 * k]]), col);
    return;
  }
  // from the front both ends are equally far from the middle; who turns shows one of them more
  const turned = smooth(Math.abs(Math.sin(c.yaw)) / 0.42);
  for (const s of [d, -d]) {
    const far = s === d,
      x = far ? lerp(0.42, 0.2, turned) : lerp(-0.42, -0.6, turned),
      low = s > 0 ? 0.02 : -0.06,
      a: P2 = [n[0] + s * 0.05 * k, n[1] - 0.045 * k],
      m = f.on(x * 0.92, 0.36),
      e = f.on(x, low),
      w = (far ? lerp(0.037, 0.034, turned) : lerp(0.037, 0.04, turned)) * k;
    const strip = curve(
      [
        [n[0] + s * 0.043 * k, n[1] - 0.052 * k],
        [n[0] + s * 0.076 * k, n[1] - 0.034 * k],
        [n[0] + s * 0.104 * k, n[1] + 0.014 * k],
        [lerp(n[0] + s * 0.104 * k, m[0] + s * w * 1.15, 0.7), lerp(n[1], m[1], 0.62)],
        [m[0] + s * w * 1.1, m[1]],
        [lerp(m[0], e[0], 0.5) + s * w * 1.12, lerp(m[1], e[1], 0.5)],
        [e[0] + s * w * 1.2 + sway, e[1]],
        [e[0] - s * w * 1.05 + sway, e[1] + 0.012 * k],
        [lerp(m[0], e[0], 0.5) - s * w * 0.95, lerp(m[1], e[1], 0.5)],
        [m[0] - s * w * 0.9, m[1] + 0.01 * k],
        [n[0] + s * 0.05 * k, n[1] + 0.028 * k],
      ],
      true,
      0.8,
    );
    cel(p, strip, col, {
      dark: 0.34,
      inside: g => {
        for (const u of [-0.45, 0.05, 0.5]) pen(p, [[a[0] + s * (0.016 + 0.018 * u) * k, a[1] + 0.012 * k], [n[0] + s * (0.074 + 0.03 * u) * k, n[1] + 0.02 * k], [m[0] + s * u * w, m[1]], [e[0] + s * u * w * 1.1 + sway, e[1]]], 0.9, FOLD);
        g.fillStyle = border;
        g.fillRect(strip.box[0] - 4, e[1] - 0.03 * k, strip.box[2] - strip.box[0] + 8, 0.014 * k);
        g.fillRect(strip.box[0] - 4, e[1] - 0.01 * k, strip.box[2] - strip.box[0] + 8, 0.006 * k);
      },
    });
    for (let i = 0; i < 6; i++) {
      const t = lerp(-1, 1.1, i / 5) * w;
      pen(p, [[e[0] + s * t + sway, e[1] + 0.004 * k], [e[0] + s * t + sway, e[1] + 0.016 * k], [e[0] + s * t + sway * 1.4, e[1] + 0.028 * k]], 1.1, border);
    }
  }
}

/** What is worn over any dress. under: before collar and scarf are drawn, over: after them. */
export function wornUnder(p: Pen) {
  if (p.look.wears?.includes('bag')) bag(p, formOf(p));
}
export function wornOver(p: Pen) {
  if (p.look.wears?.includes('garland')) garland(p, formOf(p));
  if (p.look.wears?.includes('shawl')) shawl(p, formOf(p));
}

/** A heavy shawl: one cloth over shoulders and upper arms, its two ends hang before the body to the hips. From behind it covers the whole back.
 *  The cloth goes with the upper arms, the lower arms come out of it (index.ts draws them after it). */
function shawl(p: Pen, f: Form) {
  const c = comicOf(p.b),
    k = f.k,
    col = p.look.colors?.[4] ?? '#7a5a48',
    trim = css(shade(col, 1.5)),
    n = p.P(p.b.Neck),
    sway = 0.006 * k * noise1(p.t * 0.6, 23) + trail(c, 0.02, 0.05) * k,
    behind = c.back || (c.round !== undefined && Math.abs(c.round) > 62),
    /** The line of the cloth over one arm: from the shoulder along its outer side, round the elbow, back to the body. */
    wing = (side: Side) => {
      const a = p.P(p.b[`${side}Arm`]),
        m = p.P(p.b[`${side}ForeArm`]),
        s = a[0] > n[0] + 0.02 * k || (Math.abs(a[0] - n[0]) <= 0.02 * k && side === c.far) ? 1 : -1,
        l = Math.hypot(m[0] - a[0], m[1] - a[1]) || 1,
        d: P2 = [(m[0] - a[0]) / l, (m[1] - a[1]) / l],
        o: P2 = d[1] * s > 0 === s > 0 ? [s * Math.abs(d[1]), -s * d[0] * Math.sign(d[1] || 1)] : [s * Math.abs(d[1]), -Math.abs(d[0])],
        r = (c.frame.woman ? 0.064 : p.look.build === 'big' ? 0.086 : 0.078) * k,
        q = (u: number, v: number): P2 => [lerp(a[0], m[0], u) + o[0] * r * v, lerp(a[1], m[1], u) + o[1] * r * v];
      return { s, a, edge: [q(0.96, 1.04), q(1.02, 0), q(0.93, -0.95)] as P2[], top: [[n[0] + s * 0.03 * k, n[1] - 0.05 * k], [n[0] + s * 0.08 * k, n[1] - 0.04 * k], [a[0] + s * 0.016 * k, a[1] - r * 0.84], q(0.1, 1.04), q(0.5, 1.08)] as P2[] };
    },
    wings = (['Left', 'Right'] as Side[]).map(wing).sort((x, y) => x.a[0] - y.a[0]);
  const ends = (from: P2, to: P2, folds: [P2, P2][], borders: P2[][]): CelLook => ({
    dark: 0.42,
    inside: g => {
      for (const [a, b] of folds) pen(p, [a, [lerp(a[0], b[0], 0.5) + 0.008 * k, lerp(a[1], b[1], 0.5)], b], 0.9, FOLD);
      g.fillStyle = trim;
      for (const [y, h] of [[0.06, 0.012], [0.038, 0.005]]) g.fillRect(Math.min(from[0], to[0]) - 0.1 * k, from[1] - y * k, Math.abs(to[0] - from[0]) + 0.2 * k, h * k);
      for (const b of borders) pen(p, b, (0.022 * k) / p.line, trim);
    },
  });
  const fringe = (a: P2, b: P2) => {
    for (let i = 0; i <= 14; i++) {
      const x = lerp(a[0], b[0], i / 14);
      pen(p, [[x, a[1] - 0.002 * k], [x + sway * 0.3, a[1] + 0.014 * k], [x + sway * 0.6, a[1] + 0.028 * k]], 1.1, trim);
    }
  };
  // from the side: one cloth down back and chest, the arm is a fold in it
  if (c.round !== undefined && Math.abs(c.round) > 62 && Math.abs(c.round) < 122) {
    const s = c.dir,
      line = (x: number, out: number): P2[] => [0.43, 0.32, 0.18, 0.02, -0.14].map((up, i) => f.edge(up, x, i ? out : out - 0.03)),
      low = f.edge(-0.3, 1, 0)[1],
      a: P2 = [f.edge(-0.3, -s, 0.035)[0] + sway, low],
      b: P2 = [f.edge(-0.3, s, 0.02)[0] + sway, low],
      w = wing(c.near),
      folds = [0.2, 0.45, 0.72].map((u): [P2, P2] => [[lerp(f.edge(0.3, -s)[0], f.edge(0.3, s)[0], u), f.edge(0.3, 1)[1]], [lerp(a[0], b[0], u), low]]);
    cel(p, curve([[n[0] - s * 0.05 * k, n[1] - 0.05 * k], [n[0] + s * 0.03 * k, n[1] - 0.035 * k], ...line(s, 0.022), b, a, ...line(-s, 0.035).reverse()], true, 0.6), col, ends(a, b, folds, []));
    fringe(a, b);
    pen(p, [w.top[2], w.top[4], w.edge[0]], 1.3, FOLD);
    pen(p, [w.edge[0], w.edge[1], w.edge[2]], (0.02 * k) / p.line, trim);
    return;
  }
  if (behind) {
    const [l, r] = wings,
      low = f.edge(-0.3, 1, 0.02)[1],
      a: P2 = [f.edge(-0.3, -1, 0.035)[0] + sway, low],
      b: P2 = [f.edge(-0.3, 1, 0.035)[0] + sway, low],
      folds = [0.15, 0.32, 0.5, 0.68, 0.85].map((u): [P2, P2] => [[lerp(l.a[0], r.a[0], u), lerp(l.a[1], r.a[1], u) + 0.02 * k], [lerp(a[0], b[0], u), low]]);
    cel(p, curve([...l.top.slice().reverse(), ...r.top, ...r.edge, f.edge(0.0, 1, 0.03), b, a, f.edge(0.0, -1, 0.03), ...l.edge.slice().reverse()], true, 0.5), col, ends(a, b, folds, [r.edge, l.edge]));
    fringe(a, b);
    return;
  }
  const low = f.on(0, -0.32)[1];
  // the far side first
  for (const w of wings.sort((x, y) => (x.s === c.dir ? 0 : 1) - (y.s === c.dir ? 0 : 1))) {
    const u = w.s * c.dir,
      end = low + (u > 0 ? 0.03 : 0) * k,
      foot: P2 = [f.on(u * 0.2, -0.3)[0] + sway, end],
      out: P2 = [f.on(u * 0.92, -0.2)[0] + sway, end],
      folds = [0.15, 0.4, 0.65, 0.9].map((v): [P2, P2] => [[lerp(n[0] + w.s * 0.05 * k, w.a[0], v), lerp(n[1], w.a[1], v) + 0.01 * k], [lerp(foot[0], out[0], v), end]]);
    folds.push([[w.a[0], w.a[1] - 0.01 * k], [lerp(w.edge[0][0], w.edge[2][0], 0.4), lerp(w.edge[0][1], w.edge[2][1], 0.4)]]);
    cel(p, curve([...w.top, ...w.edge, f.on(u * 0.95, 0.02), out, foot, f.on(u * 0.24, 0.05), f.on(u * 0.3, 0.25), [n[0] + w.s * 0.06 * k, n[1] + 0.03 * k]], true, 0.5), col, ends(foot, out, folds, [w.edge]));
    fringe(foot, out);
  }
}

/** Flowers on a string: both halves hang from the neck and meet before the belly. From behind only the part round the neck is seen. */
function garland(p: Pen, f: Form) {
  const c = comicOf(p.b),
    k = f.k,
    n = p.P(p.b.Neck),
    sway = 0.008 * k * noise1(p.t * 0.7, 17) + trail(c, 0.02, 0.05) * k,
    r = 0.0225 * k,
    away = c.round === undefined ? 0 : Math.abs(c.round); // from the side only the half before the near shoulder is seen whole
  const flowers = (pts: P2[], seed: number) => {
    const dense: P2[] = [];
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 12; j++) dense.push([lerp(pts[i][0], pts[i + 1][0], j / 12), lerp(pts[i][1], pts[i + 1][1], j / 12)]);
    dense.push(pts[pts.length - 1]);
    let left = 0,
      i = seed;
    for (let j = 0; j < dense.length; j++) {
      if (j) left -= Math.hypot(dense[j][0] - dense[j - 1][0], dense[j][1] - dense[j - 1][1]);
      if (left > 0) continue;
      left = r * 1.15;
      cel(p, oval(...dense[j], r, r * 0.92), ['#e08a1e', '#e9a62a', '#e08a1e', '#f0e6d2'][i++ % 4], { line: 0.55, dark: 0.3, inside: g => { g.fillStyle = 'rgba(120,50,10,.35)'; g.fill(oval(...dense[j], r * 0.3, r * 0.28).path); } });
    }
  };
  if (c.back || away > 114) {
    flowers([[n[0] - 0.125 * k, n[1] + 0.005 * k], [n[0] - 0.08 * k, n[1] + 0.05 * k], [n[0], n[1] + 0.075 * k], [n[0] + 0.08 * k, n[1] + 0.05 * k], [n[0] + 0.125 * k, n[1] + 0.005 * k]], 0);
    return;
  }
  const low = f.on(0.02, -0.13);
  low[0] += sway;
  for (const s of [c.dir, -c.dir]) {
    const u = s * c.dir; // f.on counts to the side to which the person looks
    flowers([[n[0] + s * 0.085 * k, n[1] - 0.02 * k], [n[0] + s * 0.108 * k, n[1] + 0.03 * k], f.on(u * 0.46, 0.3), f.on(u * 0.47, 0.17), f.on(u * 0.36, 0.03), f.on(u * 0.17, -0.08), low], s > 0 ? 0 : 2);
  }
}

/** A cloth bag on a long strap: from the far shoulder to the near hip. */
function bag(p: Pen, f: Form) {
  const c = comicOf(p.b),
    { paper: d, across: left } = leftOf(p),
    k = f.k,
    a = p.P(p.b.LeftArm),
    top: P2 = [a[0] - d * 0.05 * k, a[1] - 0.035 * k],
    hangs = bagAt(p, f),
    // behind the body the strap goes round its edge
    e = hangs.far ? f.edge(0.02, hangs.at[0] > p.P(c.at(0, 0, 0))[0] ? 1 : -1, 0.03) : hangs.at,
    strap = [top, f.on(0.2 * left, 0.32), f.on(-0.35 * left, 0.13), e];
  p.g.save();
  if (hangs.far) p.g.clip(trunk(p, f, -0.4, 0.02).path);
  cel(p, tube(strap, [0.011 * k, 0.012 * k, 0.012 * k, 0.011 * k], 3), '#8a4a2c', { dark: 0.2, line: 0.9 });
  p.g.restore();
  if (!hangs.far) bagItself(p);
}

/** It hangs at the right hip. Who turns to the left carries it round behind the body for a moment. */
function bagAt(p: Pen, f: Form): { at: P2; far: boolean } {
  const c = comicOf(p.b),
    e = f.edge(-0.06, -leftOf(p).paper, 0.01);
  if (c.round === undefined) return { at: e, far: false };
  return { at: [p.P(c.at(-0.185, -0.06, 0))[0], e[1]], far: c.dir < 0 && Math.abs(Math.cos(c.yaw)) < 0.7 };
}

/** The bag when it is behind the body. */
export function bagBehind(p: Pen) {
  if (p.look.wears?.includes('bag') && bagAt(p, formOf(p)).far) bagItself(p);
}

function bagItself(p: Pen) {
  const c = comicOf(p.b),
    f = formOf(p),
    k = f.k,
    d = leftOf(p).paper,
    [x, y] = bagAt(p, f).at,
    sway = 0.02 * Math.sin(c.step * Math.PI * 2) * c.walks * k,
    q = (u: number, v: number): P2 => [x - d * (0.01 - u) * k + sway * v * 4, y + v * k];
  cel(p, curve([q(-0.085, 0.0), q(0, -0.012), q(0.085, 0), q(0.095, 0.09), q(0.08, 0.175), q(0, 0.185), q(-0.08, 0.175), q(-0.095, 0.09)], true, 0.7), '#b5432f', {
    dark: 0.36,
    inside: g => {
      g.fillStyle = '#e2b04a';
      g.fillRect(x - 0.2 * k, y + 0.075 * k, 0.4 * k, 0.012 * k);
      g.fillRect(x - 0.2 * k, y + 0.12 * k, 0.4 * k, 0.012 * k);
      for (let i = -4; i <= 4; i++) g.fill(oval(...q(i * 0.022, 0.104), 0.0055 * k, 0.0055 * k).path);
    },
  });
  cel(p, curve([q(-0.088, -0.004), q(0, -0.018), q(0.088, -0.004), q(0.092, 0.05), q(0, 0.072), q(-0.092, 0.05)], true, 0.7), '#2f6f73', { dark: 0.26 });
}
