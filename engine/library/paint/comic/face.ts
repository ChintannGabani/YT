// Heads of the comic people. Every line exists two times: seen from the front, and seen half from the side (42 degrees).
// What lies between is a mix of both, so a head can turn without ever breaking. A head never turns further to the side than that.
// Measures: 1 = height of the head from chin to crown. (0, 0) = between the eyes when we see it from the front. x + = to where the person looks.
import { clamp, css, lerp, mixc, noise1, rnd, shade } from '../../../src/util.ts';
import { curve, inner, oval, tube, type P2, type Shape } from '../kit.ts';
import { toLight, type Mood, type Pen } from '../pen.ts';
import { traitsOf, type Traits } from './faces.ts';
import { comicOf } from './poses.ts';
import { BEHIND, QUARTER, SIDE, quarterHead, sideHead } from './side.ts';
import { cel, outline, pen, within } from './tools.ts';

type XY = readonly [number, number];
/** One point: from the front, and half from the side. */
type Two = readonly [XY, XY];

/** Height of the head in metres for a person of size 1. */
export const HEAD = 0.256;
/** How far a head turns, in degrees. */
export const TURN = 42;

interface FaceOf {
  /** Inner and outer end of the brows, up +. */ brow: [number, number];
  /** Only the far brow goes up: doubt, a plan. */ one?: number;
  eye: number;
  /** -1 sad to 1 happy. */ smile: number;
  /** The cheeks push the lower lids up: a real smile, or narrow angry eyes. */ cheek?: number;
  gape?: number;
  tears?: boolean;
  frown?: boolean;
}

const MOODS: Record<Mood, FaceOf> = {
  calm: { brow: [0, 0], eye: 0.94, smile: 0.08 },
  happy: { brow: [0.022, 0.03], eye: 0.86, smile: 1, cheek: 0.7 },
  laugh: { brow: [0.034, 0.036], eye: 0.1, smile: 1.15, gape: 0.6, cheek: 1 },
  sad: { brow: [0.066, -0.046], eye: 0.66, smile: -0.9 },
  worried: { brow: [0.07, -0.026], eye: 1.04, smile: -0.7 },
  angry: { brow: [-0.05, 0.036], eye: 0.74, smile: -0.85, frown: true, cheek: 0.45 },
  shock: { brow: [0.084, 0.066], eye: 1.42, smile: -0.1, gape: 0.62 },
  sly: { brow: [-0.022, 0.018], one: 0.046, eye: 0.62, smile: 0.7, cheek: 0.3 },
  cry: { brow: [0.08, -0.05], eye: 0.46, smile: -1.05, tears: true, cheek: 0.5 },
  sleep: { brow: [0, 0], eye: 0, smile: 0 },
  scared: { brow: [0.092, 0.006], eye: 1.4, smile: -0.8, gape: 0.2 },
  stare: { brow: [-0.018, 0.0], eye: 1.18, smile: -0.2 },
  grin: { brow: [-0.018, 0.034], eye: 0.8, smile: 1.15, gape: 0.24, cheek: 0.6 },
  dream: { brow: [0.03, 0.01], eye: 0.44, smile: 0.45 },
};

function moodNow(p: Pen): FaceOf {
  const q = feeling(p),
    up = p.face.brows ?? 0;
  // a strong word lifts the brows and opens the eyes a little, whatever the mood is
  return up ? { ...q, brow: [q.brow[0] + 0.034 * up, q.brow[1] + 0.04 * up], eye: q.eye * (1 + 0.1 * up) } : q;
}

function feeling(p: Pen): FaceOf {
  const { mood, was, come = 1 } = p.face,
    b = MOODS[mood];
  if (!was || come >= 1) return b;
  const a = MOODS[was],
    m = (x: number, y: number) => lerp(x, y, come);
  return { ...b, brow: [m(a.brow[0], b.brow[0]), m(a.brow[1], b.brow[1])], eye: m(a.eye, b.eye), smile: m(a.smile, b.smile), gape: m(a.gape ?? 0, b.gape ?? 0), one: m(a.one ?? 0, b.one ?? 0), cheek: m(a.cheek ?? 0, b.cheek ?? 0) };
}

// ------------------------------------------------------------------ where everything lies
export interface Geo {
  /** A point of the head on the paper: from the front, and half from the side. */ q: (a: XY, b: XY) => P2;
  /** The same for eyes, nose and mouth: they go down when the head is lowered. */ f: (a: XY, b: XY) => P2;
  R: number;
  mid: P2;
  /** 0 = from the front, 1 = half from the side. */ w: number;
  dir: 1 | -1;
  back: boolean;
  /** The head while somebody turns round: its true angle, 0 = to us, 180 = away (side.ts). */ round?: number;
  light: P2;
  woman: boolean;
  /** What makes this face different from others. */ own: Traits;
}

export function geo(p: Pen, mid: P2, yaw: number): Geo {
  const { look: l, face } = p,
    own = traitsOf(l),
    woman = l.sex === 'f',
    child = l.age === 'child',
    R = HEAD * p.k * p.size * (child ? 1.12 : woman ? 1.02 : 1),
    dir: 1 | -1 = yaw >= 0 ? 1 : -1,
    w = clamp(Math.abs(Math.sin(yaw / 57.3)) / Math.sin(TURN / 57.3), 0, 1),
    roll = (-(face.tilt ?? 0) * dir) / 57.3,
    down = Math.sin(clamp(face.pitch, -14, 20) / 57.3);
  const put = (x: number, y: number): P2 => {
    const X = x + 0.05 * w,
      Y = y + 0.42,
      c = Math.cos(roll),
      s = Math.sin(roll),
      u = X * c + Y * s - 0.05 * w,
      v = Y * c - X * s - 0.42;
    return [mid[0] + u * dir * R, mid[1] - v * R];
  };
  // a woman and a child have a smaller jaw
  const jaw = (woman ? 0.92 : child ? 0.95 : 1.07) * (l.jaw ? lerp(1, l.jaw, 0.6) : 1) * own.jaw * (l.build === 'big' ? 1.07 : l.build === 'thin' ? 0.96 : 1);
  // young people have big eyes and a short lower face
  const short = child ? 0.88 : l.age === 'young' ? (woman ? 0.92 : 0.96) : woman ? 0.97 : 1,
    lower = short * own.long,
    less = (y: number) => (y < -0.03 ? -0.03 + (y + 0.03) * (y < -0.56 ? 1 : lower) : y);
  const slim = (x: number, y: number) => {
    const k = clamp((-0.1 - y) / 0.25),
      m = 0.045 * w,
      X = m + (x - m) * own.wide;
    if (y < -0.52 || !k) return X;
    return m + (X - m) * lerp(1, jaw, k) * lerp(1, own.chin, clamp((-0.38 - y) / 0.08));
  };
  return {
    q: (a, b) => {
      const y = lerp(a[1], b[1], w);
      return put(slim(lerp(a[0], b[0], w), y), less(y) - down * 0.05 * clamp(0.5 - y));
    },
    f: (a, b) => {
      const y = lerp(a[1], b[1], w);
      return put(slim(lerp(a[0], b[0], w), y), less(y) - down * 0.2);
    },
    R,
    mid,
    w,
    dir,
    back: false,
    light: toLight(p, mid),
    woman,
    own,
  };
}

/** The line of the hair of this person: a parting at the side, or a higher forehead. */
function hairLine(h: Geo): Two[] {
  const o = h.own;
  if (h.woman) {
    // points 4 to 7 are the parting and the hair to both sides of it
    const x = o.part > 0 ? 0.115 * o.part : 0.145 * o.part,
      go: Record<number, [number, number]> = { 4: [0.2, o.part > 0 ? 0.3 : -0.1], 5: [1, -0.1], 6: [0.62, o.part > 0 ? -0.1 : 0.22], 7: [0.18, o.part > 0 ? -0.22 : 0.25] };
    return COMBED.map(([a, b], i): Two => {
      const q = go[i];
      if (q) return [[a[0] + x * q[0], a[1] + 0.13 * Math.abs(o.part) * q[1] + 0.035 * o.high], [b[0] + x * q[0] * 0.8, b[1] + 0.13 * Math.abs(o.part) * q[1] + 0.035 * o.high]];
      return i > 16 && i < 22 ? [[a[0], a[1] + 0.02 * o.high], [b[0], b[1] + 0.02 * o.high]] : [a, b];
    });
  }
  // a high forehead goes back more at the temples than in the middle
  const lift: Record<number, number> = { 4: 0.05, 5: 0.07, 6: 0.035, 7: 0.045, 8: 0.075, 9: 0.05 };
  return SHORT.map(([a, b], i): Two => [[a[0], a[1] + (lift[i] ?? 0) * o.high], [b[0], b[1] + (lift[i] ?? 0) * o.high]]);
}

const line = (h: Geo, t: readonly Two[], feature = false): P2[] => t.map(([a, b]) => (feature ? h.f(a, b) : h.q(a, b)));
const shape = (h: Geo, t: readonly Two[], feature = false, k = 1): Shape => curve(line(h, t, feature), true, k);

// ------------------------------------------------------------------ the lines of a head
const CONTOUR: readonly Two[] = [
  [[0, 0.5], [-0.04, 0.5]],
  [[0.17, 0.475], [0.13, 0.465]],
  [[0.285, 0.36], [0.236, 0.35]],
  [[0.325, 0.2], [0.276, 0.2]],
  [[0.325, 0.07], [0.284, 0.085]],
  [[0.322, -0.01], [0.272, 0.012]],
  [[0.316, -0.1], [0.286, -0.075]],
  [[0.292, -0.21], [0.262, -0.2]],
  [[0.232, -0.335], [0.232, -0.32]],
  [[0.118, -0.458], [0.196, -0.44]],
  [[0, -0.498], [0.112, -0.497]],
  [[-0.118, -0.458], [0.005, -0.462]],
  [[-0.232, -0.335], [-0.12, -0.366]],
  [[-0.292, -0.21], [-0.206, -0.24]],
  [[-0.316, -0.1], [-0.238, -0.1]],
  [[-0.322, -0.01], [-0.3, 0]],
  [[-0.325, 0.07], [-0.36, 0.09]],
  [[-0.325, 0.2], [-0.39, 0.22]],
  [[-0.285, 0.36], [-0.33, 0.38]],
  [[-0.17, 0.475], [-0.2, 0.478]],
];

/** Where the eyes lie. */
const eyeAt = (h: Geo, far: boolean): Two => {
  const [a, b] = far ? EYE.far : EYE.near,
    o = h.own.apart * 0.011 * (far ? 1 : -1);
  return [[a[0] + o, a[1]], [b[0] + o * 0.6, b[1]]];
};
const EYE = {
  near: [[-0.146, 0], [0.004, 0]] as Two,
  far: [[0.146, 0], [0.202, 0.002]] as Two,
};

/** Short hair of a man: with a parting, short at the ears. */
const SHORT: readonly Two[] = [
  [[0.372, 0.16], [0.292, 0.27]],
  [[0.352, 0.02], [0.288, 0.215]],
  [[0.326, -0.06], [0.279, 0.165]],
  [[0.311, 0.04], [0.268, 0.2]],
  [[0.288, 0.17], [0.245, 0.262]],
  [[0.2, 0.262], [0.17, 0.3]],
  [[0.06, 0.292], [0.06, 0.312]],
  [[-0.1, 0.278], [-0.04, 0.29]],
  [[-0.21, 0.24], [-0.108, 0.232]],
  [[-0.28, 0.155], [-0.137, 0.13]],
  [[-0.304, 0.04], [-0.158, 0.03]],
  [[-0.32, -0.075], [-0.168, -0.075]],
  [[-0.336, -0.07], [-0.21, -0.072]],
  [[-0.352, 0.03], [-0.232, 0.045]],
  [[-0.354, 0.03], [-0.286, 0.04]],
  [[-0.354, 0.0], [-0.288, -0.08]],
  [[-0.356, -0.02], [-0.285, -0.21]],
  [[-0.357, -0.02], [-0.322, -0.235]],
  [[-0.36, 0.02], [-0.37, -0.13]],
  [[-0.368, 0.1], [-0.42, 0.06]],
  [[-0.374, 0.22], [-0.432, 0.22]],
  [[-0.345, 0.38], [-0.385, 0.4]],
  [[-0.22, 0.51], [-0.25, 0.525]],
  [[-0.03, 0.566], [-0.05, 0.572]],
  [[0.16, 0.548], [0.13, 0.553]],
  [[0.3, 0.45], [0.25, 0.465]],
  [[0.368, 0.31], [0.3, 0.36]],
];

/** Hair of a woman, combed back to a knot or a tail. The parting is a little beside the middle. */
const COMBED: readonly Two[] = [
  [[0.36, 0.1], [0.296, 0.22]],
  [[0.345, -0.05], [0.289, 0.12]],
  [[0.318, -0.02], [0.277, 0.09]],
  [[0.292, 0.12], [0.262, 0.175]],
  [[0.225, 0.262], [0.216, 0.275]],
  [[0.03, 0.385], [0.115, 0.385]],
  [[-0.12, 0.318], [0.02, 0.312]],
  [[-0.235, 0.215], [-0.078, 0.2]],
  [[-0.292, 0.09], [-0.132, 0.075]],
  [[-0.318, -0.03], [-0.172, -0.02]],
  [[-0.345, -0.06], [-0.245, -0.035]],
  [[-0.35, -0.08], [-0.272, -0.13]],
  [[-0.352, -0.1], [-0.275, -0.25]],
  [[-0.354, -0.08], [-0.318, -0.27]],
  [[-0.358, -0.02], [-0.378, -0.16]],
  [[-0.366, 0.1], [-0.43, 0.06]],
  [[-0.37, 0.24], [-0.438, 0.24]],
  [[-0.335, 0.4], [-0.38, 0.415]],
  [[-0.21, 0.512], [-0.23, 0.528]],
  [[-0.02, 0.558], [-0.02, 0.562]],
  [[0.17, 0.53], [0.15, 0.53]],
  [[0.3, 0.42], [0.255, 0.425]],
  [[0.352, 0.27], [0.293, 0.32]],
];

/** What an old man still has: hair from ear to ear. */
const RING_NEAR: readonly Two[] = [
  [[-0.3, 0.06], [-0.158, 0.04]],
  [[-0.306, 0.15], [-0.17, 0.13]],
  [[-0.325, 0.235], [-0.225, 0.22]],
  [[-0.343, 0.262], [-0.33, 0.262]],
  [[-0.362, 0.2], [-0.408, 0.205]],
  [[-0.372, 0.09], [-0.42, 0.06]],
  [[-0.372, -0.02], [-0.392, -0.1]],
  [[-0.36, -0.075], [-0.335, -0.235]],
  [[-0.355, -0.07], [-0.293, -0.215]],
  [[-0.35, -0.03], [-0.285, -0.1]],
  [[-0.35, 0.04], [-0.285, 0.04]],
  [[-0.345, 0.05], [-0.22, 0.052]],
  [[-0.322, -0.05], [-0.182, -0.05]],
];
const RING_FAR: readonly Two[] = [
  [[0.3, 0.06], [0.272, 0.1]],
  [[0.306, 0.15], [0.276, 0.16]],
  [[0.33, 0.24], [0.274, 0.235]],
  [[0.358, 0.19], [0.298, 0.2]],
  [[0.37, 0.08], [0.304, 0.12]],
  [[0.364, -0.06], [0.284, 0.07]],
  [[0.322, -0.05], [0.274, 0.08]],
];

export const hairCol = (p: Pen) => p.look.hairColor ?? (p.look.age === 'old' ? '#dcd7cb' : '#231a1a');
export const skinCol = (p: Pen): string => p.look.skin ?? '#a8744c';

// ------------------------------------------------------------------ the whole head
export interface HeadOut {
  mouth: P2;
  sweat: P2[];
}

/** What lies behind the neck: a knot, a tail, long hair. */
export function behind(p: Pen, h: Geo) {
  const l = p.look,
    col = hairCol(p),
    hair = styleOf(p),
    R = h.R;
  if (l.wears?.includes('ghunghat') || l.wears?.includes('veil')) return;
  const c = comicOf(p.b),
    // from the front a tail hangs always on the same side; who turns the head lets it go behind the neck to the other side
    one = h.dir,
    // who walks: the hair stays behind and swings with each step
    sway = 0.012 * Math.sin(p.t * 1.3) + 0.01 * noise1(p.t * 0.7, 5) - c.walks * (c.run ? 0.13 : 0.03) * (1 + 0.6 * Math.sin(c.step * Math.PI * 4 - 1.4));
  if (hair === 'bun') {
    const [x, y] = h.q([-0.06, -0.06], [-0.44, -0.075]);
    cel(p, oval(x, y, R * 0.155, R * 0.15), col, { inside: () => pinStripes(p, x, y, R * 0.15) });
  }
  if (hair === 'ponytail') {
    const pts = [h.q([-0.1 * one, 0.3], [-0.4, 0.2]), h.q([-0.33 * one, 0.05], [-0.55, 0.1]), h.q([-0.44 * one + sway, -0.32], [-0.61 + sway, -0.24]), h.q([-0.4 * one + sway * 2, -0.66], [-0.56 + sway * 2, -0.62]), h.q([-0.36 * one + sway * 3, -0.92], [-0.46 + sway * 3, -0.9])];
    cel(p, tube(pts, [0.06 * R, 0.1 * R, 0.115 * R, 0.085 * R, 0.012 * R], 6), col, { inside: () => flow(p, pts, R * 0.05) });
  }
  const fall = fallOf(hair);
  if (fall) {
    const s = shape(h, [[[-0.36, 0.2], [-0.42, 0.25]], [[-0.43, -0.2], [-0.5, -0.15]], [[-0.45, -0.7 * fall], [-0.5 + sway, -0.75 * fall]], [[-0.36, -1.12 * fall], [-0.4 + sway, -1.15 * fall]], [[-0.1, -1.05 * fall], [-0.16, -1.08 * fall]], [[0.1, -1.05 * fall], [0.05, -0.9 * fall]], [[0.36, -1.12 * fall], [0.16, -0.7 * fall]], [[0.45, -0.7 * fall], [0.2, -0.4 * fall]], [[0.43, -0.2], [0.24, 0]], [[0.36, 0.2], [0.22, 0.25]]]);
    cel(p, s, col);
  }
  if (hair === 'braid' || hair === 'braids') {
    const pts = [h.q([-0.2 * one, -0.2], [-0.36, -0.12]), h.q([-0.36 * one, -0.5], [-0.46, -0.45]), h.q([-0.4 * one + sway, -0.85], [-0.48 + sway, -0.85]), h.q([-0.38 * one + sway * 2, -1.25], [-0.44 + sway * 2, -1.25])];
    cel(p, tube(pts, [0.1 * R, 0.085 * R, 0.07 * R, 0.03 * R], 6), col, { inside: () => flow(p, pts, R * 0.04) });
  }
}

export const styleOf = (p: Pen) => (p.look.hair === 'long' ? 'loose' : (p.look.hair ?? (p.look.sex === 'f' ? 'bun' : 'short')));
/** What hangs down behind: bun, tail, plait or open hair. Under a veil nobody sees it. */
export const tailOf = (p: Pen) => (p.look.wears?.some(w => w === 'veil' || w === 'ghunghat') ? '' : styleOf(p));
/** Open hair: how far it falls. A bob ends at the jaw, so everything below the ears gets shorter. 0 = the hair is not open. */
export const fallOf = (hair: string) => (hair === 'loose' ? 1 : hair === 'bob' ? 0.45 : 0);
export const lighter = (col: string) => css(mixc(col, '#b9a08c', 0.3), 0.55);

export function pinStripes(p: Pen, x: number, y: number, r: number) {
  for (const k of [-0.5, 0.05, 0.55]) pen(p, [[x - r * 0.75, y + k * r * 0.7], [x, y + (k - 0.35) * r], [x + r * 0.75, y + k * r * 0.7]], 0.8, lighter(hairCol(p)));
}

export function flow(p: Pen, pts: P2[], off: number) {
  for (const k of [-0.8, 0, 0.8]) pen(p, pts.map(([x, y], i): P2 => [x + k * off * (i === pts.length - 1 ? 0.2 : 1), y]), 0.8, lighter(hairCol(p)));
}

/** Half the width of the neck, in heads. */
export const neckOf = (p: Pen) => (p.look.sex === 'f' ? 0.172 : p.look.age === 'child' ? 0.17 : p.look.build === 'big' ? 0.262 : 0.22);

/** The neck: a round pillar with the shadow of the jaw, the muscle that runs from behind the ear to the pit of the throat, and the pit itself.
 *  pit = that place on the paper. hole = the opening of the clothes: skin is seen only there, so a collar always lies round the neck. */
export function neck(p: Pen, h: Geo, base: P2, open: boolean, pit: P2 = base, hole?: Shape) {
  const R = h.R,
    n = neckOf(p) * R,
    away = h.round !== undefined && h.round > SIDE ? clamp((180 - h.round) / 60) : 0, // from the side the neck stands under the back half of the head
    plain = h.back || (h.round ?? 0) > SIDE,
    [jx, jy] = away ? [h.mid[0] - h.dir * 0.11 * away * R, h.mid[1] + 0.24 * R] : h.back ? h.q([0, -0.2], [0, -0.2]) : h.q([0, -0.3], [-0.098, -0.3]),
    lean = base[0] - jx,
    skin = open && !plain && !h.back, // the skin of an open neckline goes on from the neck
    wide = open ? 1.25 : 1.3, // it goes straight down; in an open dress the skin of the neckline lies over its end
    low = hole ? 0.62 : 0.3,
    D = h.dir;
  // the side next to us goes up behind the ear: no gap between ear, hair and neck
  const ear = (x: number): P2[] => (plain || x !== -D ? [] : [h.q([-0.29, 0.02], [-0.35, 0.02]), h.q([-0.27, -0.2], [-0.335, -0.2])]);
  const s = curve([
    ...ear(-1),
    [jx - n, jy - R * 0.16],
    [jx - n * 0.97 + lean * 0.3, lerp(jy, base[1], 0.42)],
    [base[0] - n * 1.16, lerp(jy, base[1], 0.86)],
    ...(skin ? [[lerp(base[0], pit[0], 0.6) - n * 0.92, base[1] + R * 0.1], [pit[0], base[1] + R * low], [lerp(base[0], pit[0], 0.6) + n * 0.92, base[1] + R * 0.1]] as P2[] : [[base[0] - n * wide, base[1] + R * 0.12], [base[0], base[1] + R * low], [base[0] + n * wide, base[1] + R * 0.12]] as P2[]),
    [base[0] + n * 1.16, lerp(jy, base[1], 0.86)],
    [jx + n * 0.97 + lean * 0.3, lerp(jy, base[1], 0.42)],
    [jx + n, jy - R * 0.16],
    ...ear(1).reverse(),
  ]);
  p.g.save();
  if (hole) p.g.clip(hole.path);
  if (skin && !p.flat) {
    // the skin goes on in the neckline: no line and no shadow at the end of the neck
    p.g.save();
    p.g.beginPath();
    p.g.rect(jx - R * 2, jy - R * 2, R * 4, base[1] + R * 0.02 - jy + R * 2);
    p.g.clip();
    outline(p, s);
    p.g.restore();
    p.g.fillStyle = css(shade(skinCol(p), 0.95));
    p.g.fill(s.path);
  } else cel(p, s, shade(skinCol(p), 0.94), { dark: 0.3 });
  if (!p.flat && plain && !h.back) {
    // the head throws its shadow on the neck
    const jaw = curve([[jx - n * 2, jy - R * 0.3], [jx + n * 2, jy - R * 0.3], [jx + n * 2, jy + R * 0.16], [jx, jy + R * 0.14], [jx - n * 2, jy + R * 0.05]]);
    within(p, s, () => {
      p.g.fillStyle = 'rgba(58,26,40,.36)';
      p.g.fill(jaw.path);
    });
  }
  if (p.flat || plain) return p.g.restore();
  const man = !h.woman && p.look.age !== 'child',
    ink = (a: number) => `rgba(52,20,24,${a})`,
    // the muscle begins behind the ear and ends at the pit; the one of the other side is short, we look along it
    from: P2 = [jx - D * n * 0.86, jy + R * 0.0],
    to: P2 = [pit[0] - D * R * 0.03, pit[1] - R * 0.03],
    m: P2 = [lerp(from[0], to[0], 0.46) - D * R * 0.012, lerp(from[1], to[1], 0.55)];
  within(p, s, () => {
    const g = p.g;
    // behind the muscle the neck turns away from us
    g.fillStyle = ink(man ? 0.16 : 0.1);
    g.fill(curve([from, m, to, [to[0] - D * n * 0.9, to[1] + R * 0.1], [base[0] - D * n * 1.6, base[1] + R * 0.1], [jx - D * n * 1.3, jy]], true, 0.6).path);
    // the shadow of the jaw: one clear edge, and a soft one below it
    const jaw = (x: number, y: number) => curve(line(h, CONTOUR).map(([X, Y]): P2 => [X - h.light[0] * R * x, Y + R * y]));
    g.fillStyle = 'rgba(58,26,40,.16)';
    g.fill(jaw(0.05, 0.17).path);
    g.fillStyle = 'rgba(58,26,40,.4)';
    g.fill(jaw(0.03, 0.095).path);
    pen(p, [m, [lerp(m[0], to[0], 0.6), lerp(m[1], to[1], 0.62)], to], man ? 1 : 0.7, ink(man ? 0.62 : 0.4));
    pen(p, [[pit[0] + D * R * 0.035, pit[1] - R * 0.035], [pit[0] + D * R * 0.06, pit[1] - R * 0.1], [pit[0] + D * R * 0.095, pit[1] - R * 0.17]], man ? 0.8 : 0.6, ink(man ? 0.5 : 0.32));
    if (open) for (const e of [1, -1]) pen(p, [[pit[0] + e * D * R * 0.05, pit[1] + R * 0.02], [pit[0] + e * D * R * 0.17, pit[1] - R * 0.005], [pit[0] + e * D * R * 0.3, pit[1] - R * 0.05]], 0.75, ink(0.4)); // collar bones
    if (man) {
      // the throat
      const t: P2 = [lerp(jx, pit[0], 0.62) + D * R * 0.055, lerp(jy, pit[1], 0.66)];
      pen(p, [[t[0], t[1] - R * 0.045], [t[0] + D * R * 0.02, t[1]], [t[0] - D * R * 0.004, t[1] + R * 0.035]], 0.8, ink(0.5));
    }
  });
  p.g.restore();
}

export function head(p: Pen, h: Geo): HeadOut {
  const l = p.look,
    R = h.R,
    skin = skinCol(p),
    hair = styleOf(p),
    col = hairCol(p),
    m = moodNow(p),
    out: HeadOut = { mouth: h.f([0, -0.3], [0.14, -0.3]), sweat: l.wears?.includes('cap') || l.wears?.includes('safa') ? [h.f([-0.27, 0.04], [-0.128, 0.045]), h.f([0.285, 0.045], [0.262, 0.06]), h.f([-0.2, -0.27], [-0.08, -0.28])] : [h.f([-0.2, 0.2], [-0.05, 0.22]), h.f([0.2, 0.22], [0.2, 0.2]), h.f([-0.27, -0.02], [-0.12, -0.06])] }; // under a cap the forehead is not seen
  if (h.round !== undefined && h.round > SIDE && h.round < BEHIND) return h.round < QUARTER ? sideHead(p, h, h.round) : quarterHead(p, h, h.round);
  if (h.back) {
    backOfHead(p, h, hair, col);
    return out;
  }
  const face = shape(h, CONTOUR);
  ear(p, h, 1, skin); // the far ear lies behind the face
  cel(p, face, skin, {
    dark: 0.36,
    soft: R * 0.075,
    inside: g => {
      if (p.flat) return;
      planes(p, h, skin);
      // shadow of the hair on the forehead
      const top = hair === 'bald' ? null : line(h, hairLine(h));
      if (top) {
        g.fillStyle = 'rgba(70,28,30,.26)';
        g.fill(curve(top.map(([x, y]): P2 => [x - h.light[0] * R * 0.012, y + R * 0.028])).path);
      }
    },
  });
  if (p.flat) {
    ear(p, h, -1, skin);
    if (hair !== 'none') cel(p, shape(h, !h.woman && hair === 'bald' ? RING_NEAR : hairLine(h)), col);
    if (l.wears?.includes('cap')) cap(p, h);
    if (l.wears?.includes('safa')) safa(p, h);
    if (l.wears?.includes('ghunghat')) ghunghat(p, h);
    return out;
  }
  if (l.wears?.includes('ghunghat')) {
    ghunghat(p, h);
    return out;
  }
  features(p, h, m, skin);
  if (hair === 'bald') {
    cel(p, shape(h, RING_FAR), col, { dark: 0.2 });
    cel(p, shape(h, RING_NEAR), col, { dark: 0.3, inside: () => sideHair(p, h, col) });
  } else if (hair !== 'none') mainHair(p, h, hair, col);
  ear(p, h, -1, skin);
  if (l.wears?.includes('glasses')) glasses(p, h);
  if (l.wears?.includes('cap')) cap(p, h);
  if (l.wears?.includes('safa')) safa(p, h);
  if (l.wears?.includes('veil')) veil(p, h);
  return out;
}

function mainHair(p: Pen, h: Geo, hair: string, col: string) {
  const R = h.R,
    light = lighter(col);
  if (!h.woman) {
    const pts = line(h, hairLine(h));
    if (hair === 'messy' || hair === 'boy') for (let i = 22; i < 27; i++) pts[i] = [pts[i][0], pts[i][1] - R * 0.035 * (i % 2 ? 1 : -0.3)];
    cel(p, curve(pts, true, 0.9), col, {
      dark: 0.3,
      inside: () => {
        for (let i = 0; i < 6; i++) {
          const u = i / 5;
          pen(p, [h.q([-0.12 + 0.07 * i, 0.3], [-0.05 + 0.055 * i, 0.31]), h.q([-0.2 + 0.09 * i, 0.44], [-0.14 + 0.07 * i, 0.45]), h.q([-0.2 + 0.08 * i, 0.54 - 0.03 * u], [-0.22 + 0.07 * i, 0.53])], 0.9, light);
        }
        for (const y of [0.1, 0.2, 0.3]) pen(p, [h.q([-0.32, y - 0.06], [-0.2, y - 0.03]), h.q([-0.35, y], [-0.3, y + 0.02]), h.q([-0.37, y + 0.02], [-0.4, y])], 0.8, light);
      },
    });
    return;
  }
  const edge = hairLine(h),
    px = edge[5][0][0] - 0.03, // how far the parting is from its usual place
    py = edge[5][0][1] - 0.385;
  cel(p, shape(h, edge, false, 0.95), col, {
    dark: 0.3,
    inside: () => {
      // the parting, and the way of the comb to both sides
      pen(p, [h.q([0.03 + px, 0.385 + py], [0.115 + px * 0.8, 0.385 + py]), h.q([0.02 + px * 0.9, 0.47], [0.07 + px * 0.7, 0.48]), h.q([px * 0.7, 0.56], [px * 0.5, 0.56])], 1.2, css(mixc(skinCol(p), col, 0.35)));
      for (let i = 0; i < 5; i++) {
        const u = i / 4;
        pen(p, [h.q([px - 0.02 * i, 0.4 + py + 0.02 * i], [0.08 + px * 0.8 - 0.02 * i, 0.4 + py + 0.025 * i]), h.q([-0.2, 0.32 + 0.05 * u], [-0.13 - 0.05 * u, 0.28 + 0.12 * u]), h.q([-0.335, 0.05 + 0.12 * u], [-0.33, -0.05 + 0.2 * u])], 0.85, light);
      }
      if (h.own.lines > 0.2) for (const k of [0, 1]) for (const s of [-1, 1]) if (s < 0 || h.w < 0.6) pen(p, [h.q([0.14 * s, 0.315 + 0.03 * k], [s < 0 ? -0.0 : 0.22, 0.31 + 0.03 * k]), h.q([0.26 * s, 0.2 + 0.05 * k], [s < 0 ? -0.13 : 0.265, 0.2 + 0.05 * k]), h.q([0.335 * s, 0.02 + 0.08 * k], [s < 0 ? -0.3 + 0.02 * k : 0.285, 0.02 + 0.08 * k])], 1.5, `rgba(206,198,188,${0.55 * h.own.lines})`);
      for (const u of [0, 1]) pen(p, [h.q([0.06 + px, 0.41 + py + 0.04 * u], [0.14 + px * 0.8, 0.4 + py + 0.03 * u]), h.q([0.22, 0.32 + 0.06 * u], [0.23, 0.31 + 0.05 * u]), h.q([0.33, 0.08 + 0.1 * u], [0.28, 0.17 + 0.05 * u])], 0.8, light);
    },
  });
  if (hair === 'ponytail') {
    // two loose strands before the ear make a young face soft
    const a = [h.q([-0.2, 0.26], [-0.06, 0.235]), h.q([-0.3, 0.08], [-0.15, 0.06]), h.q([-0.325, -0.12], [-0.168, -0.1]), h.q([-0.3, -0.27], [-0.135, -0.245])];
    cel(p, tube(a, [0.02 * R, 0.024 * R, 0.016 * R, 0.003 * R], 4), col, { dark: 0, line: 0.5 });
    const b = [h.q([0.18, 0.29], [0.2, 0.28]), h.q([0.29, 0.1], [0.268, 0.14]), h.q([0.32, -0.12], [0.288, 0.0]), h.q([0.3, -0.26], [0.278, -0.12])];
    cel(p, tube(b, [0.02 * R, 0.022 * R, 0.014 * R, 0.003 * R], 4), col, { dark: 0, line: 0.5 });
  }
  const d = fallOf(hair);
  if (d)
    cel(p, shape(h, [[[-0.24, 0.2], [-0.1, 0.18]], [[-0.31, -0.02], [-0.17, 0]], [[-0.31, -0.4 * d], [-0.2, -0.4 * d]], [[-0.3, -0.85 * d], [-0.2, -0.85 * d]], [[-0.4, -0.95 * d], [-0.36, -0.98 * d]], [[-0.46, -0.5 * d], [-0.46, -0.5 * d]], [[-0.42, 0], [-0.44, 0]], [[-0.35, 0.25], [-0.36, 0.25]]]), col, { inside: () => flow(p, [h.q([-0.32, 0.2], [-0.25, 0.2]), h.q([-0.37, -0.3 * d], [-0.31, -0.3 * d]), h.q([-0.36, -0.9 * d], [-0.28, -0.9 * d])], R * 0.05) });
}

function sideHair(p: Pen, h: Geo, col: string) {
  for (const k of [0, 1, 2]) pen(p, [h.q([-0.315, 0.17 - 0.05 * k], [-0.19, 0.17 - 0.05 * k]), h.q([-0.35, 0.2 - 0.06 * k], [-0.31, 0.21 - 0.07 * k]), h.q([-0.375, 0.13 - 0.06 * k], [-0.41, 0.1 - 0.08 * k])], 0.8, css(shade(col, 0.6), 0.7));
}

/** s: 1 = the far ear, -1 = the near one. */
function ear(p: Pen, h: Geo, s: 1 | -1, skin: string) {
  const R = h.R,
    c = s < 0 ? h.q([-0.334, -0.035], [-0.222, -0.045]) : h.q([0.334, -0.035], [0.2, -0.04]),
    w = lerp(0.036, s < 0 ? 0.058 : 0.03, h.w) * R,
    t = 0.092 * R,
    b = h.dir * s; // to which side of the paper the back of the ear lies
  const pts: P2[] = [
    [c[0] - b * w * 0.25, c[1] + t],
    [c[0] + b * w * 0.35, c[1] + t * 0.68],
    [c[0] + b * w * 0.88, c[1] - t * 0.02],
    [c[0] + b * w, c[1] - t * 0.6],
    [c[0] + b * w * 0.42, c[1] - t * 1.02],
    [c[0] - b * w * 0.45, c[1] - t * 0.86],
    [c[0] - b * w * 0.85, c[1] - t * 0.3],
    [c[0] - b * w * 0.72, c[1] + t * 0.55],
  ];
  cel(p, curve(pts), shade(skin, 0.97), { dark: 0.3, line: 0.9 });
  if (p.flat) return;
  pen(p, [[c[0] - b * w * 0.35, c[1] - t * 0.6], [c[0] + b * w * 0.5, c[1] - t * 0.6], [c[0] + b * w * 0.5, c[1] - t * 0.05], [c[0] - b * w * 0.1, c[1] + t * 0.42]], 0.85, 'rgba(70,26,22,.8)');
  if (!p.look.wears?.includes('earrings') || (s > 0 && h.w > 0.4)) return;
  const e: P2 = [c[0], c[1] + t * 1.08];
  cel(p, oval(e[0], e[1], R * 0.017, R * 0.017), '#e6b64c', { line: 0.7, dark: 0 });
  cel(p, curve([[e[0] - R * 0.012, e[1] + R * 0.02], [e[0] + R * 0.012, e[1] + R * 0.02], [e[0] + R * 0.034, e[1] + R * 0.07], [e[0], e[1] + R * 0.082], [e[0] - R * 0.034, e[1] + R * 0.07]]), '#e6b64c', { line: 0.7, dark: 0.3 });
}

/** Soft planes of the face: eye sockets, side of the nose, cheek, lower lip. They make a flat face round. */
function planes(p: Pen, h: Geo, skin: string) {
  const g = p.g,
    R = h.R,
    dark = css(mixc(shade(skin, 0.6), '#6a2a34', 0.35), 0.3),
    lit = h.light[0] * h.dir > 0 ? 1 : -1; // 1: the lamp shines from where the person looks
  g.fillStyle = dark;
  for (const e of [eyeAt(h, false), eyeAt(h, true)]) {
    const [x, y] = h.f([e[0][0], e[0][1] + 0.028], [e[1][0], e[1][1] + 0.03]);
    g.fill(oval(x, y, R * 0.088, R * 0.05).path);
  }
  // the side of the nose away from the lamp, and the shadow under it
  g.fill(shape(h, lit > 0 ? [[[-0.03, 0.03], [0.095, 0.03]], [[-0.04, -0.09], [0.105, -0.09]], [[-0.066, -0.17], [0.08, -0.165]], [[-0.02, -0.2], [0.12, -0.2]], [[-0.012, -0.1], [0.13, -0.1]]] : [[[0.03, 0.03], [0.124, 0.03]], [[0.04, -0.09], [0.16, -0.09]], [[0.066, -0.17], [0.198, -0.15]], [[0.02, -0.2], [0.165, -0.2]], [[0.012, -0.1], [0.145, -0.1]]], true).path);
  g.fill(shape(h, [[[-0.06, -0.196], [0.088, -0.2]], [[0, -0.202], [0.148, -0.203]], [[0.06, -0.196], [0.193, -0.19]], [[0.03, -0.232], [0.168, -0.232]], [[-0.03, -0.232], [0.108, -0.232]]], true).path);
  if (h.woman || p.look.age === 'child') {
    const [x, y] = h.f([-0.17, -0.15], [-0.03, -0.15]),
      [x2, y2] = h.f([0.17, -0.15], [0.225, -0.15]);
    for (const [a, b] of [[x, y], [x2, y2]]) {
      const e = g.createRadialGradient(a, b, 0, a, b, R * 0.12);
      e.addColorStop(0, 'rgba(214,74,66,.26)');
      e.addColorStop(1, 'rgba(214,74,66,0)');
      g.fillStyle = e;
      g.fillRect(a - R * 0.12, b - R * 0.12, R * 0.24, R * 0.24);
    }
  }
}

// ------------------------------------------------------------------ eyes, brows, nose, mouth
function features(p: Pen, h: Geo, m: FaceOf, skin: string) {
  const l = p.look,
    old = l.age === 'old',
    R = h.R,
    soft = 'rgba(74,28,26,.72)',
    // a small face has to show more, else every mood looks the same on the map
    more = 1 + 0.45 * smallness(h);
  for (const far of [false, true]) eye(p, h, m, far);
  // ---- brows
  const brow = old ? '#e4dfd3' : css(mixc(hairCol(p), '#120c0c', 0.35)),
    o = h.own,
    thick = (h.woman ? 0.0125 : old ? 0.024 : 0.02) * R * o.brow,
    [a, b] = [m.brow[0] * more - 0.005 * o.arch, m.brow[1] * more + 0.007 * o.tilt - 0.006 * o.arch],
    // the brow is one soft line from its inner to its outer end, without a corner
    [m1, m2] = [lerp(a, b, 0.34) + 0.006 * o.arch, lerp(a, b, 0.7) + 0.018 * o.arch];
  const near = line(h, [[[-0.058, 0.086 + a], [0.082, 0.09 + a]], [[-0.115, 0.108 + m1], [0.03, 0.112 + m1]], [[-0.175, 0.11 + m2], [-0.03, 0.115 + m2]], [[-0.24, 0.078 + b], [-0.092, 0.082 + b]]], true),
    up = (m.one ?? 0) * more,
    far = line(h, [[[0.058, 0.086 + a + up * 0.5], [0.17, 0.09 + a + up * 0.5]], [[0.115, 0.108 + m1 + up], [0.206, 0.11 + m1 + up]], [[0.175, 0.11 + m2 + up * 1.1], [0.24, 0.108 + m2 + up * 1.1]], [[0.24, 0.078 + b + up * 0.8], [0.268, 0.084 + b + up * 0.8]]], true);
  for (const q of [near, far]) cel(p, tube(q, [thick * 0.85, thick, thick * 0.85, thick * 0.25], 5), brow, { line: old ? 0.6 : 0.25, dark: old ? 0.25 : 0 });
  if (m.frown) for (const x of [-0.016, 0.018]) pen(p, line(h, [[[x, 0.13], [x + 0.126, 0.135]], [[x * 0.6, 0.1], [x * 0.7 + 0.126, 0.105]], [[x * 1.1, 0.07], [x + 0.126, 0.075]]], true), 0.9, soft);
  nose(p, h);
  mouth(p, h, m, skin);
  if (old) wrinkles(p, h);
  else if (o.lines > 0.2) grown(p, h, o.lines);
  else if (l.age === 'adult' || l.age === undefined) for (const s of [-1, 1]) if (s < 0 || h.w < 0.6) pen(p, line(h, [[[0.075 * s, -0.19], [0.082, -0.19]], [[0.12 * s, -0.24], [0.028, -0.245]], [[0.13 * s, -0.3], [0.012, -0.3]]], true), 0.6, 'rgba(74,28,26,.4)');
  if (m.gape || m.smile < -0.5) pen(p, line(h, [[[-0.06, 0.2], [0.06, 0.205]], [[0, 0.208], [0.13, 0.212]], [[0.06, 0.2], [0.19, 0.203]]], true), 0.6, 'rgba(74,28,26,.45)');
  if (l.beard === 'beard' || l.beard === 'white-beard') beard(p, h);
  if (l.beard && l.beard !== 'none' && l.beard !== 'stubble') moustache(p, h, m);
  if (l.beard === 'stubble') stubble(p, h);
  if (o.mole) {
    const [x, y] = h.f([0.13, -0.235], [0.222, -0.235]);
    p.g.fillStyle = 'rgba(48,18,16,.85)';
    p.g.fill(oval(x, y, R * 0.0085, R * 0.0085).path);
  }
  if (l.wears?.includes('bindi')) {
    const [x, y] = h.f([0, 0.125], [0.128, 0.128]);
    p.g.fillStyle = '#c21f2c';
    p.g.fill(oval(x, y, R * 0.0155, R * 0.0165).path);
  }
  if (l.wears?.includes('nosepin')) {
    const [x, y] = h.f([-0.056, -0.165], [0.098, -0.168]);
    cel(p, oval(x, y, R * 0.009, R * 0.009), '#ffd873', { line: 0.4, dark: 0 });
  }
}

/** 0 = a face as in a near scene, 1 = a very small face on the map. */
const smallness = (h: Geo) => clamp((95 - h.R) / 60);
/** Lines in a small face get thinner with it. Otherwise the lashes close the eyes like sunglasses. */
const finer = (p: Pen, h: Geo) => clamp(h.R / (p.line * 85), 0.28, 1);

function eye(p: Pen, h: Geo, m: FaceOf, far: boolean) {
  const g = p.g,
    R = h.R,
    fine = finer(p, h),
    big = 1 + 0.2 * smallness(h),
    cheek = m.cheek ?? 0,
    old = p.look.age === 'old',
    o = h.own,
    // narrow or tired eyes would be shut in a small face on the map, so there everybody has open ones
    tiny = clamp(smallness(h) * 2),
    wide = lerp(o.eye, Math.max(1, o.eye), tiny),
    lid = lerp(o.lid * (1 - 0.06 * o.lines), Math.max(1, o.lid), tiny),
    c = h.f(...eyeAt(h, far)),
    young = p.look.age === 'young' ? (h.woman ? 1.12 : 1.04) : p.look.age === 'child' ? 1.2 : 1,
    a = (h.woman ? 0.073 : 0.067) * lerp(1, far ? 0.72 : 1, h.w) * lerp(1, young, 0.7) * R * big * wide,
    open = m.eye * p.face.lids * (old ? 0.9 : 1) * lid,
    up = (h.woman ? 0.041 : 0.034) * young * wide * R * open * big * (1 + 0.25 * smallness(h)),
    low = 0.018 * R * Math.min(1, open) * (1 - 0.85 * cheek),
    out = (far ? 1 : -1) * h.dir; // to which side of the paper the outer corner lies
  const P = (u: number, v: number): P2 => [c[0] + out * u * a, c[1] - v - o.tilt * u * 0.0125 * R];
  const top: P2[] = [P(-1.02, -0.006 * R), P(-0.62, up * 0.72), P(-0.1, up), P(0.5, up * 0.86), P(1.02, 0.006 * R)],
    bottom: P2[] = [P(0.62, -low * 0.8), P(0.05, -low * 1.1), P(-0.6, -low * 0.75)];
  if (open < 0.16) {
    // closed: a soft line down for sleep, an arch for who laughs
    const arch = lerp(-0.018, 0.022, cheek) * R;
    pen(p, [P(-1, -cheek * 0.008 * R), P(-0.35, arch), P(0.4, arch), P(1.05, 0.002 * R - cheek * 0.006 * R)], (h.woman ? 2.4 : 1.9) * fine);
  } else {
    const white = curve([...top, ...bottom]);
    g.fillStyle = '#f6efe4';
    g.fill(white.path);
    g.save();
    g.clip(white.path);
    const r = (h.woman ? 0.0365 : 0.0325) * young * lerp(1, wide, 0.8) * R * (m.eye > 1.15 ? 0.92 : 1),
      x = c[0] + clamp(p.face.eye[0], -0.8, 0.8) * a * 0.5,
      y = c[1] - (up - low) * 0.42 - clamp(p.face.eye[1], -0.7, 0.7) * R * 0.02;
    g.fillStyle = '#3b2015';
    g.fill(oval(x, y, r * lerp(1, far ? 0.86 : 1, h.w), r).path);
    g.fillStyle = '#6b3d22';
    g.fill(oval(x, y + r * 0.22, r * 0.72 * lerp(1, far ? 0.86 : 1, h.w), r * 0.66).path);
    g.fillStyle = '#120a0a';
    g.fill(oval(x, y, r * 0.48, r * 0.5).path);
    g.fillStyle = 'rgba(255,250,238,.95)';
    g.fill(oval(x + h.light[0] * r * 0.38, y - r * 0.38, r * 0.2, r * 0.2).path);
    // the upper lid throws a shadow on the eye
    g.strokeStyle = 'rgba(60,24,34,.34)';
    g.lineWidth = R * 0.022;
    g.stroke(curve(top, false).path);
    g.restore();
    pen(p, top, (h.woman ? 3 : 2.3) * fine);
    pen(p, [P(0.95, -low * 0.1), ...bottom], 0.8 * fine, 'rgba(74,28,26,.75)');
    if (h.woman) {
      pen(p, [P(0.75, up * 0.6), P(1.05, up * 0.62 + R * 0.006), P(1.24, up * 0.75 + R * 0.014)], 2 * fine);
      pen(p, [P(0.5, -low * 0.9), P(0.85, -low * 0.4), P(1.05, 0)], 1.2 * fine);
    }
  }
  // the fold over the lid, and tired skin under the eye
  pen(p, [P(-0.8, up + R * 0.014), P(-0.05, up + R * 0.026), P(0.95, up * 0.8 + R * 0.013)], 0.75 * fine, 'rgba(74,28,26,.62)');
  if (cheek > 0.3 && fine > 0.5) pen(p, [P(-0.7, -low - R * 0.016), P(0.1, -low - R * 0.03), P(0.9, -low - R * 0.012)], 0.7, `rgba(74,28,26,${0.55 * cheek})`);
  if (!old && o.lines > 0.2 && fine > 0.5) pen(p, [P(-0.7, -low - R * 0.026), P(0, -low - R * 0.038), P(0.75, -low - R * 0.026)], 0.7, `rgba(74,28,26,${0.5 * o.lines})`);
  if (old) pen(p, [P(-0.75, -low - R * 0.022), P(0, -low - R * 0.036), P(0.8, -low - R * 0.02)], 0.8, 'rgba(74,28,26,.6)');
  if (m.tears) {
    const u = (p.t * 0.45 + (far ? 0.5 : 0)) % 1,
      [x, y] = P(0.35, -low);
    g.fillStyle = 'rgba(214,236,246,.85)';
    g.fill(tube([[x, y], [x, y + R * (0.03 + 0.12 * u)], [x + h.dir * R * 0.004, y + R * (0.05 + 0.17 * u)]], [R * 0.004, R * 0.007, R * 0.011], 5).path);
  }
}

function nose(p: Pen, h: Geo) {
  const l = p.look,
    n = (l.nose ?? 1) * h.own.nose * (h.woman ? (l.age === 'young' ? 0.74 : 0.84) : l.age === 'child' ? 0.72 : 1),
    w = h.w,
    R = h.R,
    c = `rgba(52,20,20,${(h.woman ? 0.26 : 0.42) + (h.woman ? 0.62 : 0.5) * w})`,
    tip: Two = [[0.036, -0.17], [0.15 + 0.05 * n, -0.152]];
  // the ridge and the tip: from the brow down the far side
  pen(p, line(h, [[[0.03, 0.0], [0.124, 0.034]], [[0.028, -0.06], [0.136, -0.04]], [[0.03, -0.12], [0.154 + 0.024 * n, -0.106]], tip, [[0.018, -0.2], [0.176, -0.197]], [[-0.004, -0.204], [0.146, -0.207]]], true), 1.15, c);
  // wings and holes
  const wing = 0.056 * n;
  pen(p, line(h, [[[-wing * 0.8, -0.142], [0.146 - wing * 0.9, -0.143]], [[-wing * 1.12, -0.172], [0.146 - wing * 1.22, -0.172]], [[-wing * 0.85, -0.198], [0.146 - wing * 0.95, -0.198]], [[-wing * 0.45, -0.194], [0.146 - wing * 0.5, -0.194]]], true), 1.1, 'rgba(52,20,20,.9)');
  if (w < 0.7) pen(p, line(h, [[[wing * 0.8, -0.142], [0.2, -0.15]], [[wing * 1.12, -0.172], [0.21, -0.17]], [[wing * 0.85, -0.198], [0.2, -0.195]]], true), 1.1 * (1 - w), 'rgba(52,20,20,.9)');
  p.g.fillStyle = 'rgba(48,14,18,.78)';
  for (const s of [-1, 1]) {
    const [x, y] = h.f([0.026 * s * n, -0.1925], [0.14 + 0.024 * s * n, -0.1935]);
    p.g.fill(oval(x, y, R * 0.0135 * n * (s > 0 ? 1 - 0.55 * w : 1), R * 0.0065 * n, 0.25 * s * h.dir).path);
  }
}

function mouth(p: Pen, h: Geo, m: FaceOf, skin: string) {
  const g = p.g,
    R = h.R,
    l = p.look,
    open = clamp(Math.max(p.face.open, m.gape ?? 0)),
    s = m.smile,
    round = p.face.round * open,
    w = (h.woman ? (l.age === 'young' ? 0.073 : 0.08) : 0.09) * (1 + 0.2 * Math.max(0, s) - 0.28 * round) * (1 + 0.15 * smallness(h)) * h.own.mouth,
    fine = finer(p, h),
    c = 0.03 * s * (1 + 0.5 * smallness(h)),
    d = open < 0.07 ? 0 : 0.012 + 0.062 * open,
    y = -0.302;
  const cx = 0.128,
    L = (v: number, dy = 0): Two => [[v * w, y + dy], [cx + (v < 0 ? v * w * 0.98 : v * w * 0.82), y + dy + 0.002]];
  const red = h.woman ? lipOf(p) : css(mixc(skin, '#7d2f2b', 0.42)),
    lip = (h.woman ? 0.026 : 0.02) * (1 - 0.3 * round) * h.own.lips;
  // the lips: a soft colour for men, a strong one for women
  const lips = shape(h, [L(-1, c), L(-0.5, lip * 0.75 + c * 0.4), L(-0.14, lip), L(0, lip * 0.78), L(0.14, lip), L(0.5, lip * 0.75 + c * 0.4), L(1, c), L(0.55, -lip * 1.0 - d), L(0, -lip * 1.45 - d), L(-0.55, -lip * 1.0 - d)], true);
  g.globalAlpha = h.woman ? 1 : 0.6;
  g.fillStyle = red;
  g.fill(lips.path);
  g.globalAlpha = 1;
  if (!d) pen(p, line(h, [L(-1.06, c), L(-0.5, c * 0.25 - 0.002), L(0, -0.004 - c * 0.3), L(0.5, c * 0.25 - 0.002), L(1.06, c)], true), 1.5 * Math.max(0.55, fine), '#3a1216');
  else {
    const hole = shape(h, [L(-0.96, c), L(-0.45, c * 0.3 + 0.004), L(0, 0.002), L(0.45, c * 0.3 + 0.004), L(0.96, c), L(0.6, -d * 0.8), L(0, -d * 1.08), L(-0.6, -d * 0.8)], true);
    g.fillStyle = '#37100f';
    g.fill(hole.path);
    within(p, hole, () => {
      g.fillStyle = '#f0e8db';
      g.fill(shape(h, [L(-0.8, 0.02), L(0, 0.012), L(0.8, 0.02), L(0.66, -0.009 - d * 0.1), L(0, -0.013 - d * 0.12), L(-0.66, -0.009 - d * 0.1)], true).path);
      if (open > 0.3) {
        const [x, q] = h.f(L(0, -d * 1.1)[0], L(0, -d * 1.1)[1]);
        g.fillStyle = '#b1524d';
        g.fill(oval(x, q, w * R * 0.62, R * d * 0.42).path);
      }
    });
    pen(p, line(h, [L(-1, c), L(-0.45, c * 0.3 + 0.004), L(0, 0.002), L(0.45, c * 0.3 + 0.004), L(1, c)], true), 1.3, '#3a1216');
    pen(p, line(h, [L(-0.98, c), L(-0.6, -d * 0.8), L(0, -d * 1.08), L(0.6, -d * 0.8), L(0.98, c)], true), 0.8, '#3a1216');
  }
  // the shadow under the lower lip and the corners
  pen(p, line(h, [L(-0.42, -0.056 - d), L(0, -0.062 - d), L(0.42, -0.056 - d)], true), 0.9, 'rgba(74,28,26,.6)');
  if (Math.abs(s) > 0.4) for (const v of [-1, 1]) if (v < 0 || h.w < 0.7) pen(p, line(h, [L(v * 1.12, c + 0.016), L(v * 1.2, c), L(v * 1.13, c - 0.018)], true), 0.8, 'rgba(74,28,26,.6)');
}

function moustache(p: Pen, h: Geo, m: FaceOf) {
  const old = p.look.age === 'old' || p.look.beard === 'white-beard',
    col = old ? '#ece7db' : css(mixc(hairCol(p), '#120c0c', 0.3)),
    up = 0.012 * m.smile - 0.008 * clamp(p.face.open),
    t = old ? 1.25 : 1;
  const s = shape(h, [
    [[0, -0.218], [0.158, -0.219]],
    [[-0.05, -0.222], [0.108, -0.223]],
    [[-0.098, -0.25 + up], [0.06, -0.252 + up]],
    [[-0.142, -0.29 + up * 2], [0.012, -0.296 + up * 2]],
    [[-0.09, -0.29 + up - 0.008 * t], [0.062, -0.292 + up - 0.008 * t]],
    [[-0.04, -0.28 - 0.008 * t], [0.115, -0.281 - 0.008 * t]],
    [[0, -0.268 - 0.008 * t], [0.158, -0.269 - 0.008 * t]],
    [[0.04, -0.28 - 0.008 * t], [0.192, -0.281 - 0.008 * t]],
    [[0.09, -0.29 + up - 0.008 * t], [0.216, -0.29 + up - 0.008 * t]],
    [[0.142, -0.29 + up * 2], [0.24, -0.29 + up * 2]],
    [[0.098, -0.25 + up], [0.224, -0.25 + up]],
    [[0.05, -0.222], [0.198, -0.223]],
  ], true);
  cel(p, s, col, {
    line: 0.8,
    dark: 0.2,
    inside: () => {
      for (const v of [-1, 1]) for (const k of [0.3, 0.6]) pen(p, line(h, [[[0.02 * v, -0.235], [0.155 + 0.02 * v, -0.236]], [[(0.03 + 0.05 * k) * v, -0.255], [0.155 + (0.02 + 0.04 * k) * v, -0.256]], [[(0.05 + 0.08 * k) * v, -0.285], [0.155 + (0.04 + 0.06 * k) * v, -0.284]]], true), 0.6, old ? 'rgba(120,108,98,.7)' : 'rgba(150,126,112,.35)');
    },
  });
}

function beard(p: Pen, h: Geo) {
  const white = p.look.beard === 'white-beard' || p.look.age === 'old',
    d = 0.05 * clamp(p.face.open);
  cel(p, shape(h, [
    [[-0.318, 0], [-0.172, 0]],
    [[-0.27, -0.12], [-0.125, -0.14]],
    [[-0.17, -0.235], [-0.03, -0.24]],
    [[-0.1, -0.27], [0.03, -0.275]],
    [[-0.055, -0.36 - d], [0.095, -0.36 - d]],
    [[0.055, -0.36 - d], [0.165, -0.36 - d]],
    [[0.1, -0.27], [0.215, -0.27]],
    [[0.17, -0.235], [0.246, -0.24]],
    [[0.27, -0.12], [0.268, -0.18]],
    [[0.318, 0], [0.272, -0.16]],
    [[0.312, -0.16], [0.264, -0.25]],
    [[0.24, -0.36], [0.232, -0.38]],
    [[0.12, -0.5 - d], [0.19, -0.5 - d]],
    [[0, -0.55 - d], [0.1, -0.552 - d]],
    [[-0.12, -0.5 - d], [-0.01, -0.5 - d]],
    [[-0.24, -0.36], [-0.14, -0.37]],
    [[-0.312, -0.16], [-0.225, -0.2]],
  ], true), white ? '#ece7db' : hairCol(p), { line: 0.8, dark: 0.3 });
}

function stubble(p: Pen, h: Geo) {
  p.g.fillStyle = 'rgba(40,24,24,.4)';
  for (let i = 0; i < 90; i++) {
    const a = (rnd(i * 1.7) - 0.5) * 0.46,
      y = -0.3 - 0.17 * rnd(i * 2.3),
      [x, q] = h.f([a, y], [0.06 + a * 0.75, y]);
    p.g.fillRect(x, q, p.line * 0.45, p.line * 0.8);
  }
}

/** About fifty years: the line from nose to mouth, the corners of the eyes, one line on the forehead. Not yet an old face. */
function grown(p: Pen, h: Geo, much: number) {
  const c = (a: number) => `rgba(74,28,26,${a * much})`;
  for (const s of [-1, 1])
    if (s < 0 || h.w < 0.75) pen(p, line(h, [[[0.074 * s, -0.188], [s < 0 ? 0.084 : 0.22, -0.188]], [[0.122 * s, -0.245], [s < 0 ? 0.026 : 0.238, -0.25]], [[0.134 * s, -0.33], [s < 0 ? 0.008 : 0.234, -0.33]]], true), s < 0 ? 0.95 : 0.9 * (1 - 0.6 * h.w), c(0.62));
  for (const [a, b] of [[0.016, 0.03], [-0.008, -0.022]]) pen(p, line(h, [[[-0.234, a], [-0.078, a]], [[-0.262, b], [-0.106, b]]], true), 0.6, c(0.55));
  pen(p, line(h, [[[-0.11, 0.215], [0.02, 0.22]], [[0, 0.226], [0.12, 0.229]], [[0.11, 0.215], [0.2, 0.218]]], true), 0.6, c(0.34));
}

/** The red of the lips goes with the face: strong for the young, quieter for a mother. */
export const lipOf = (p: Pen) => css(mixc(['#a33d3f', '#b0484a', '#9a3f4c'][Math.round(traitsOf(p.look).lips * 10) % 3], shade(skinCol(p), 0.72), 0.4 * traitsOf(p.look).lines));

function wrinkles(p: Pen, h: Geo) {
  const c = 'rgba(74,28,26,.62)';
  for (const y of [0.19, 0.25]) pen(p, line(h, [[[-0.16, y], [-0.02, y + 0.005]], [[0, y + 0.02], [0.11, y + 0.022]], [[0.16, y], [0.215, y + 0.005]]], true), 0.75, c);
  // from the nose to the mouth, at the eyes, in the cheek
  pen(p, line(h, [[[-0.075, -0.185], [0.083, -0.185]], [[-0.128, -0.25], [0.02, -0.255]], [[-0.14, -0.34], [0.004, -0.345]]], true), 1, c);
  if (h.w < 0.8) pen(p, line(h, [[[0.075, -0.185], [0.218, -0.19]], [[0.128, -0.25], [0.24, -0.25]], [[0.14, -0.34], [0.235, -0.33]]], true), 1 - h.w, c);
  for (const [a, b] of [[0.024, 0.05], [0, 0.002], [-0.022, -0.045]]) pen(p, line(h, [[[-0.226, a], [-0.066, a]], [[-0.252, (a + b) / 2], [-0.095, (a + b) / 2]], [[-0.272, b], [-0.118, b]]], true), 0.65, c);
  pen(p, line(h, [[[-0.25, -0.12], [-0.13, -0.13]], [[-0.24, -0.2], [-0.115, -0.21]], [[-0.2, -0.29], [-0.08, -0.3]]], true), 0.7, 'rgba(74,28,26,.42)');
}

function glasses(p: Pen, h: Geo) {
  const g = p.g,
    R = h.R,
    n = h.f(...eyeAt(h, false)),
    f = h.f(...eyeAt(h, true)),
    rx = 0.108 * R,
    ry = 0.088 * R,
    fx = rx * lerp(1, 0.7, h.w),
    col = '#2b2224';
  for (const [c, x] of [[n, rx], [f, fx]] as [P2, number][]) {
    g.fillStyle = 'rgba(226,240,246,.14)';
    const s = oval(c[0], c[1] + R * 0.006, x, ry);
    g.fill(s.path);
    g.strokeStyle = col;
    g.lineWidth = Math.max(1.3, R * 0.0135);
    g.stroke(s.path);
    g.strokeStyle = 'rgba(255,255,255,.4)';
    g.lineWidth = Math.max(0.8, R * 0.007);
    g.beginPath();
    g.ellipse(c[0], c[1] + R * 0.006, x * 0.78, ry * 0.78, 0, Math.PI * 1.1, Math.PI * 1.42);
    g.stroke();
  }
  const d = h.dir,
    w = R * 0.0125;
  g.fillStyle = col;
  g.fill(tube([[n[0] + d * rx * 0.98, n[1] - R * 0.005], [(n[0] + d * rx + f[0] - d * fx) / 2, n[1] - R * 0.022], [f[0] - d * fx * 0.98, f[1] - R * 0.005]], [w, w, w], 3).path);
  const e = h.q([-0.326, 0.012], [-0.2, 0.03]);
  g.fill(tube([[n[0] - d * rx * 0.98, n[1] - R * 0.01], [lerp(n[0] - d * rx, e[0], 0.5), n[1] - R * 0.014], e], [w, w * 0.9, w * 0.8], 3).path);
  if (h.w < 0.5) {
    const k = h.q([0.326, 0.012], [0.27, 0.02]);
    g.fill(tube([[f[0] + d * fx * 0.98, f[1] - R * 0.01], k], [w, w * 0.8], 3).path);
  }
}

/** The cap sits a little higher than it was measured, so that we see the brows. */
const up = (h: Geo): Geo => ({ ...h, q: (a, b) => { const [x, y] = h.q(a, b); return [x, y - h.R * 0.045]; } });

/** Turban of a groom and his guests: cloth wound round the head in slanting folds, with a gold edge and a brooch. */
function safa(p: Pen, h: Geo) {
  const red = p.look.colors?.[2] ?? '#a8242f',
    u = up(h),
    R = h.R;
  cel(p, shape(u, [
    [[-0.385, 0.16], [-0.44, 0.1]],
    [[-0.47, 0.34], [-0.52, 0.33]],
    [[-0.41, 0.53], [-0.45, 0.54]],
    [[-0.2, 0.655], [-0.23, 0.66]],
    [[0.05, 0.69], [0.07, 0.69]],
    [[0.27, 0.62], [0.28, 0.61]],
    [[0.44, 0.45], [0.42, 0.44]],
    [[0.45, 0.28], [0.4, 0.3]],
    [[0.375, 0.17], [0.32, 0.2]],
    [[0.18, 0.225], [0.24, 0.245]],
    [[0, 0.25], [0.09, 0.262]],
    [[-0.2, 0.225], [-0.16, 0.215]],
  ]), red, {
    dark: 0.38,
    inside: () => {
      const dark = css(shade(red, 0.5));
      // the folds go up from both temples and cross over the forehead
      for (let i = 0; i < 5; i++) {
        const q = i * 0.085;
        pen(p, [u.q([-0.4 + 0.02 * i, 0.2 + q], [-0.46 + 0.02 * i, 0.16 + q]), u.q([-0.17, 0.33 + q * 0.9], [-0.16, 0.31 + q * 0.9]), u.q([0.1 - 0.02 * i, 0.42 + q * 0.6], [0.16 - 0.02 * i, 0.43 + q * 0.6])], 1, dark);
      }
      for (let i = 0; i < 4; i++) {
        const q = i * 0.085;
        pen(p, [u.q([0.41, 0.22 + q], [0.36, 0.24 + q]), u.q([0.26, 0.3 + q], [0.28, 0.31 + q]), u.q([0.06, 0.29 + q * 1.1], [0.14, 0.3 + q * 1.1])], 0.9, dark);
      }
      // a gold edge along the lowest fold
      pen(p, [u.q([-0.385, 0.185], [-0.44, 0.13]), u.q([-0.2, 0.25], [-0.16, 0.24]), u.q([0, 0.275], [0.09, 0.287]), u.q([0.18, 0.25], [0.24, 0.27]), u.q([0.375, 0.195], [0.32, 0.225])], 2.6, '#e2b04a');
    },
  });
  const [x, y] = u.q([0.02, 0.37], [0.13, 0.38]);
  cel(p, oval(x, y, R * 0.05, R * 0.062), '#e2b04a', { line: 0.8, dark: 0.3 });
  cel(p, oval(x, y, R * 0.024, R * 0.03), '#2f7a5a', { line: 0.5, dark: 0.2 });
}

/** Peaked cap of a guard: it sits on the hair, down to the middle of the forehead. */
function cap(p: Pen, h: Geo) {
  const cloth = css(shade(p.look.colors?.[1] ?? '#26324a', 1.28)),
    R = h.R;
  const crown = shape(up(h), [
    [[-0.375, 0.25], [-0.425, 0.24]],
    [[-0.45, 0.4], [-0.5, 0.42]],
    [[-0.405, 0.51], [-0.455, 0.53]],
    [[-0.22, 0.585], [-0.26, 0.595]],
    [[0, 0.625], [0.03, 0.625]],
    [[0.22, 0.585], [0.25, 0.575]],
    [[0.405, 0.51], [0.385, 0.495]],
    [[0.44, 0.4], [0.4, 0.42]],
    [[0.375, 0.25], [0.312, 0.29]],
    [[0, 0.24], [0, 0.25]],
  ]);
  cel(p, crown, cloth, {
    dark: 0.36,
    inside: () => {
      pen(p, [up(h).q([-0.4, 0.42], [-0.46, 0.43]), up(h).q([-0.15, 0.47], [-0.2, 0.48]), up(h).q([0.15, 0.47], [0.14, 0.475]), up(h).q([0.4, 0.42], [0.37, 0.43])], 1, 'rgba(10,8,20,.6)');
      pen(p, [up(h).q([-0.3, 0.3], [-0.34, 0.31]), up(h).q([-0.31, 0.36], [-0.36, 0.38]), up(h).q([-0.36, 0.42], [-0.4, 0.44])], 0.8, 'rgba(10,8,20,.4)');
    },
  });
  const band = shape(up(h), [
    [[-0.372, 0.29], [-0.426, 0.26]],
    [[-0.2, 0.318], [-0.24, 0.312]],
    [[0, 0.328], [0.03, 0.334]],
    [[0.2, 0.318], [0.2, 0.33]],
    [[0.372, 0.29], [0.308, 0.305]],
    [[0.366, 0.18], [0.302, 0.2]],
    [[0.2, 0.205], [0.2, 0.212]],
    [[0, 0.215], [0.03, 0.21]],
    [[-0.2, 0.205], [-0.24, 0.185]],
    [[-0.366, 0.18], [-0.42, 0.13]],
  ]);
  cel(p, band, '#161b2a', { dark: 0.2 });
  // the peak
  const peak = shape(up(h), [
    [[-0.315, 0.205], [-0.12, 0.196]],
    [[-0.16, 0.222], [0.06, 0.225]],
    [[0, 0.227], [0.19, 0.225]],
    [[0.16, 0.222], [0.29, 0.214]],
    [[0.315, 0.205], [0.312, 0.21]],
    [[0.27, 0.14], [0.4, 0.15]],
    [[0.14, 0.108], [0.345, 0.115]],
    [[0, 0.1], [0.2, 0.112]],
    [[-0.14, 0.108], [0.03, 0.125]],
    [[-0.27, 0.14], [-0.09, 0.155]],
  ]);
  if (!p.flat) {
    p.g.fillStyle = 'rgba(40,16,26,.4)';
    p.g.fill(curve(peakShadow(h)).path);
  }
  cel(p, peak, '#0f1119', { dark: 0, inside: () => pen(p, [up(h).q([-0.18, 0.135], [0.02, 0.145]), up(h).q([0, 0.122], [0.18, 0.132]), up(h).q([0.18, 0.135], [0.33, 0.138])], 2, 'rgba(190,205,235,.5)') });
  if (p.flat) return;
  pen(p, [up(h).q([-0.3, 0.215], [-0.13, 0.215]), up(h).q([0, 0.24], [0.13, 0.243]), up(h).q([0.3, 0.215], [0.3, 0.226])], 2.6, '#c79a3e');
  const [x, y] = up(h).q([0, 0.4], [0.165, 0.405]);
  cel(p, curve([[x, y - R * 0.062], [x + R * 0.045 * lerp(1, 0.8, h.w), y - R * 0.02], [x + R * 0.034, y + R * 0.045], [x, y + R * 0.062], [x - R * 0.034, y + R * 0.045], [x - R * 0.045, y - R * 0.02]]), '#d9ab48', { line: 0.8 });
}

const peakShadow = (h: Geo): P2[] => line(up(h), [[[-0.3, 0.19], [-0.13, 0.18]], [[0.3, 0.19], [0.29, 0.19]], [[0.27, 0.09], [0.27, 0.1]], [[0, 0.055], [0.13, 0.06]], [[-0.27, 0.09], [-0.11, 0.1]]]);

/** Seen from behind: only hair, ears and what is worn. */
function backOfHead(p: Pen, h: Geo, hair: string, col: string) {
  const l = p.look,
    R = h.R,
    skin = skinCol(p),
    q = (x: number, y: number) => h.q([x, y], [x, y]);
  for (const s of [-1, 1]) cel(p, oval(...q(0.335 * s, -0.04), R * 0.035, R * 0.088), shade(skin, 0.9), { line: 0.9 });
  const skull = curve([q(0, 0.56), q(0.21, 0.512), q(0.335, 0.38), q(0.365, 0.2), q(0.345, 0.0), q(0.3, -0.16), q(0.2, -0.29), q(0, -0.33), q(-0.2, -0.29), q(-0.3, -0.16), q(-0.345, 0), q(-0.365, 0.2), q(-0.335, 0.38), q(-0.21, 0.512)]);
  cel(p, skull, hair === 'bald' ? skin : col, {
    dark: 0.4,
    inside: () => {
      if (hair === 'bald') {
        p.g.fillStyle = col;
        p.g.fill(curve([q(-0.4, 0.2), q(-0.2, 0.12), q(0, 0.09), q(0.2, 0.12), q(0.4, 0.2), q(0.4, -0.4), q(-0.4, -0.4)]).path);
        return;
      }
      for (let i = -3; i <= 3; i++) pen(p, h.woman ? [q(0.02 + 0.03 * i, 0.5), q(0.1 * i, 0.25), q(0.05 * i, hair === 'ponytail' ? 0.12 : -0.05)] : [q(0.03 * i, 0.5), q(0.09 * i, 0.2), q(0.075 * i, -0.24)], 0.9, lighter(col));
    },
  });
  if (l.wears?.includes('safa')) {
    const red = l.colors?.[2] ?? '#a8242f';
    cel(p, curve([q(-0.4, 0.1), q(-0.48, 0.34), q(-0.41, 0.54), q(0, 0.68), q(0.41, 0.54), q(0.48, 0.34), q(0.4, 0.1), q(0, 0.05)]), red, {
      dark: 0.38,
      inside: () => {
        for (let i = 0; i < 6; i++) pen(p, [q(-0.46, 0.16 + 0.075 * i), q(0, 0.1 + 0.085 * i), q(0.46, 0.2 + 0.07 * i)], 0.95, css(shade(red, 0.5)));
      },
    });
    // the end of the cloth hangs down behind
    cel(p, curve([q(-0.02, 0.1), q(0.16, 0.12), q(0.21, -0.35), q(0.23, -0.86), q(0.03, -0.9), q(0.0, -0.35)], true, 0.7), red, { dark: 0.3, inside: () => { for (const x of [0.06, 0.13]) pen(p, [q(x, 0.08), q(x + 0.03, -0.4), q(x + 0.05, -0.84)], 0.8, css(shade(red, 0.55))); pen(p, [q(0.02, -0.8), q(0.12, -0.79), q(0.23, -0.77)], 2.4, '#e2b04a'); } });
  }
  if (l.wears?.includes('cap')) {
    const cloth = css(shade(l.colors?.[1] ?? '#26324a', 1.28));
    cel(p, curve([q(-0.38, 0.24), q(-0.46, 0.42), q(-0.38, 0.55), q(0, 0.62), q(0.38, 0.55), q(0.46, 0.42), q(0.38, 0.24), q(0, 0.2)]), cloth);
    cel(p, curve([q(-0.375, 0.28), q(0, 0.24), q(0.375, 0.28), q(0.37, 0.16), q(0, 0.11), q(-0.37, 0.16)]), '#161b2a');
  }
  const tail = tailOf(p);
  if (tail === 'bun') cel(p, oval(...q(0, -0.1), R * 0.17, R * 0.155), col, { inside: () => pinStripes(p, ...q(0, -0.1), R * 0.16) });
  if (tail === 'ponytail') {
    const sway = 0.02 * Math.sin(p.t * 1.3),
      pts = [q(0, 0.16), q(0.02, 0.0), q(0.03 + sway, -0.35), q(0.02 + sway * 2, -0.72), q(0.0 + sway * 3, -1.02)];
    cel(p, tube(pts, [0.075 * R, 0.115 * R, 0.13 * R, 0.1 * R, 0.015 * R], 6), col, { inside: () => flow(p, pts, R * 0.06) });
    cel(p, oval(...q(0, 0.13), R * 0.075, R * 0.04), '#b5432f', { line: 0.8 });
  }
  if (tail === 'braid' || tail === 'braids') {
    const pts = [q(0, -0.1), q(0, -0.5), q(0.01, -0.95), q(0.01, -1.35)];
    cel(p, tube(pts, [0.11 * R, 0.095 * R, 0.08 * R, 0.03 * R], 6), col, { inside: () => flow(p, pts, R * 0.05) });
  }
  const d = fallOf(tail);
  if (d)
    cel(p, curve([q(0, 0.56), q(0.33, 0.4), q(0.4, 0.05), q(0.42, -0.6 * d), q(0.3, -1.05 * d), q(0, -1.12 * d), q(-0.3, -1.05 * d), q(-0.42, -0.6 * d), q(-0.4, 0.05), q(-0.33, 0.4)]), col, {
      inside: () => {
        for (let i = -3; i <= 3; i++) pen(p, [q(0.02 * i, 0.5), q(0.1 * i, 0.2), q(0.115 * i, -0.45 * d), q(0.1 * i, -1.02 * d)], 0.9, lighter(col));
      },
    });
  if (l.wears?.includes('veil') || l.wears?.includes('ghunghat')) veilBehind(p, q);
}

/** A veil seen from behind: it covers the hair and falls over shoulders and back. The one of a bride is longer and wider, with a broad border. */
function veilBehind(p: Pen, q: (x: number, y: number) => P2) {
  const l = p.look,
    R = p.k * p.size * HEAD,
    bride = !!l.wears?.includes('ghunghat'),
    red = l.colors?.[0] ?? (bride ? '#b3202c' : '#a8413c'),
    gold = l.colors?.[1] ?? '#e2b04a',
    w = bride ? 0.66 : 0.5,
    low = bride ? -1.5 : -0.98,
    sway = 0.012 * noise1(p.t * 0.8, 11),
    hem = [q(w, low + 0.16), q(w * 0.55, low + 0.03 + sway), q(0, low + sway), q(-w * 0.55, low + 0.03 + sway), q(-w, low + 0.16)],
    s = curve([q(0, 0.625), q(0.23, 0.575), q(0.385, 0.42), q(0.43, 0.15), q(0.42, -0.22), q(lerp(0.44, w, 0.55), -0.6), ...hem, q(-lerp(0.44, w, 0.55), -0.6), q(-0.42, -0.22), q(-0.43, 0.15), q(-0.385, 0.42), q(-0.23, 0.575)]);
  cel(p, s, red, {
    dark: 0.38,
    inside: g => {
      for (let i = -4; i <= 4; i++) {
        const u = i / 4;
        pen(p, [q(0.05 * i, 0.54), q(0.33 * u, 0.1), q(0.36 * u, -0.45), q(w * 0.88 * u + sway, low + 0.1)], 1, i % 2 ? 'rgba(60,4,18,.5)' : 'rgba(255,170,140,.24)');
      }
      if (bride) {
        g.fillStyle = css(gold, 0.85);
        for (let j = 0; j < 9; j++) for (let i = -4; i <= 4; i++) g.fill(oval(...q((i + (j % 2) * 0.5) * 0.125, 0.42 - j * 0.19), R * 0.011, R * 0.011).path);
      }
      const broad = R * (bride ? 0.17 : 0.1);
      pen(p, hem, broad / p.line, css(shade(gold, 0.92)));
      if (bride) pen(p, hem.map(([x, y]): P2 => [x, y - R * 0.05]), (R * 0.025) / p.line, '#7d1420');
    },
  });
}

/** The end of the sari on the hair. */
function veil(p: Pen, h: Geo) {
  const col = p.look.colors?.[0] ?? '#a8413c',
    R = h.R;
  const outer = shape(h, [
    [[0.3, 0.42], [0.25, 0.43]], [[0.18, 0.56], [0.13, 0.56]], [[0, 0.61], [-0.05, 0.61]], [[-0.24, 0.56], [-0.28, 0.555]], [[-0.4, 0.38], [-0.45, 0.4]], [[-0.44, 0.1], [-0.5, 0.1]], [[-0.46, -0.3], [-0.5, -0.3]], [[-0.62, -0.78], [-0.62, -0.78]],
    [[-0.34, -0.84], [-0.3, -0.86]], [[-0.36, -0.4], [-0.3, -0.42]], [[-0.345, 0], [-0.26, 0]], [[-0.3, 0.26], [-0.16, 0.26]], [[-0.14, 0.42], [0.0, 0.42]], [[0.1, 0.45], [0.15, 0.44]],
  ]);
  cel(p, outer, col, { dark: 0.36, inside: () => { for (const k of [0, 1, 2]) pen(p, [h.q([-0.05 - 0.1 * k, 0.56], [-0.1 - 0.1 * k, 0.56]), h.q([-0.35 - 0.03 * k, 0.2], [-0.33 - 0.05 * k, 0.2]), h.q([-0.4 - 0.05 * k, -0.7], [-0.4 - 0.05 * k, -0.7])], 0.8, 'rgba(30,8,16,.45)'); } });
  within(p, outer, () => pen(p, [h.q([0.28, 0.43], [0.24, 0.44]), h.q([-0.14, 0.43], [0, 0.43]), h.q([-0.315, 0.26], [-0.175, 0.26]), h.q([-0.36, 0], [-0.275, 0]), h.q([-0.375, -0.4], [-0.315, -0.42]), h.q([-0.36, -0.84], [-0.32, -0.86])], (R * 0.05) / p.line, p.look.colors?.[1] ?? '#e0b45c'));
}

/** The veil of a bride: thin red cloth over head and shoulders down to the chest. We see that somebody is there, but not who. */
function ghunghat(p: Pen, h: Geo) {
  const l = p.look,
    R = h.R,
    red = l.colors?.[0] ?? '#b3202c',
    gold = l.colors?.[1] ?? '#e2b04a',
    sway = 0.012 * noise1(p.t * 0.8, 11);
  const edge: readonly Two[] = [
    [[0.6, -0.92], [0.56, -0.92]],
    [[0.42, -1.12 + sway], [0.4, -1.12 + sway]],
    [[0.2, -1.24 + sway], [0.22, -1.24 + sway]],
    [[0, -1.28 + sway], [0.03, -1.28 + sway]],
    [[-0.2, -1.24 + sway], [-0.17, -1.24 + sway]],
    [[-0.42, -1.12 + sway], [-0.42, -1.12 + sway]],
    [[-0.6, -0.92], [-0.64, -0.92]],
  ];
  const s = shape(h, [
    [[0, 0.62], [-0.02, 0.62]], [[0.2, 0.58], [0.17, 0.58]], [[0.36, 0.42], [0.32, 0.42]], [[0.42, 0.15], [0.375, 0.15]], [[0.43, -0.2], [0.4, -0.2]], [[0.48, -0.56], [0.46, -0.56]],
    ...edge,
    [[-0.48, -0.56], [-0.54, -0.56]], [[-0.43, -0.2], [-0.5, -0.2]], [[-0.42, 0.15], [-0.485, 0.15]], [[-0.36, 0.42], [-0.42, 0.42]], [[-0.2, 0.58], [-0.24, 0.58]],
  ]);
  if (p.flat) {
    cel(p, s, red);
    return;
  }
  outline(p, s);
  const g = p.g;
  g.fillStyle = red;
  g.fill(s.path);
  within(p, s, () => {
    // the face stays hidden: only a soft shade tells where it is
    const [x, y] = h.q([0, -0.06], [0.03, -0.06]),
      e = g.createRadialGradient(x, y, 0, x, y, R * 0.5);
    e.addColorStop(0, 'rgba(48,2,16,.42)');
    e.addColorStop(0.55, 'rgba(48,2,16,.26)');
    e.addColorStop(1, 'rgba(48,2,16,0)');
    g.fillStyle = e;
    g.fillRect(x - R * 0.5, y - R * 0.5, R, R);
    // folds fall from the crown over the face to the hem
    for (let i = -4; i <= 4; i++) {
      const u = i / 4;
      pen(p, [h.q([0.05 * i, 0.55], [0.045 * i, 0.55]), h.q([0.34 * u, 0.1], [0.34 * u - 0.03, 0.1]), h.q([0.4 * u, -0.5], [0.4 * u - 0.03, -0.5]), h.q([0.5 * u + sway, -1.2], [0.5 * u + sway, -1.2])], 1, i % 2 ? 'rgba(60,4,18,.5)' : 'rgba(255,170,140,.26)');
    }
    g.fillStyle = css(gold, 0.85);
    for (let j = 0; j < 8; j++)
      for (let i = -4; i <= 4; i++) {
        const [x, y] = h.q([(i + (j % 2) * 0.5) * 0.125, 0.42 - j * 0.19], [(i + (j % 2) * 0.5) * 0.12 - 0.03, 0.42 - j * 0.19]);
        g.fill(oval(x, y, R * 0.011, R * 0.011).path);
      }
    // broad border with small gold drops
    const low = line(h, edge);
    pen(p, low, (R * 0.17) / p.line, css(shade(gold, 0.92)));
    pen(p, low.map(([x, y]): P2 => [x, y - R * 0.075]), (R * 0.03) / p.line, '#7d1420');
    pen(p, low.map(([x, y]): P2 => [x, y - R * 0.015]), (R * 0.02) / p.line, '#7d1420');
  });
  within(p, s, () => inner(g, s, 'rgba(58,20,44,.45)', R * 0.12, h.light[0] * R * 0.12, h.light[1] * R * 0.09));
}
