// Heads and faces. All points lie on a ball that really turns, so a face is right from the front, from the side and in between.
// Measures: 1 = the radius of the head. x + = the person's left, y + = up, z + = to the front.
import { TAU, clamp, css, hex, lerp, mixc, noise1, rnd, shade } from '../../src/util.ts';
import { Path2D, add, curve, join, oval,
  poly, part, tube, wrap, type Color, type P2, type Shape, type V3 } from './kit.ts';
import { ink, stroke, toLight, type Mood, type Pen } from './pen.ts';

// ------------------------------------------------------------------ what a mood does to the face
interface FaceOf {
  /** Brows: how far the inner and the outer end go up. */ brow: [number, number];
  /** How wide the eyes are open, and the size of the pupils. */ eye: number;
  pupil: number;
  /** -1 sad to 1 happy. */ smile: number;
  /** The mouth is open without a word. */ gape?: number;
  teeth?: boolean;
  tears?: boolean;
}

const FACES: Record<Mood, FaceOf> = {
  calm: { brow: [0, 0], eye: 0.92, pupil: 1, smile: 0.12 },
  happy: { brow: [0.05, 0.07], eye: 0.86, pupil: 1.05, smile: 0.85 },
  laugh: { brow: [0.08, 0.1], eye: 0.34, pupil: 1, smile: 1, gape: 0.55 },
  sad: { brow: [0.14, -0.09], eye: 0.74, pupil: 1, smile: -0.6 },
  worried: { brow: [0.16, -0.01], eye: 1.05, pupil: 0.92, smile: -0.35 },
  angry: { brow: [-0.16, 0.11], eye: 0.76, pupil: 0.85, smile: -0.6 },
  shock: { brow: [0.2, 0.08], eye: 1.54, pupil: 0.62, smile: -0.2, gape: 0.85 },
  sly: { brow: [-0.05, 0.1], eye: 0.55, pupil: 1, smile: 0.6 },
  cry: { brow: [0.19, -0.1], eye: 0.34, pupil: 1, smile: -1, gape: 0.3, tears: true },
  sleep: { brow: [0, 0], eye: 0, pupil: 1, smile: 0 },
  scared: { brow: [0.19, 0.03], eye: 1.42, pupil: 0.68, smile: -0.5, gape: 0.24 },
  stare: { brow: [0.02, 0.02], eye: 1.25, pupil: 0.78, smile: 0 },
  grin: { brow: [-0.03, 0.09], eye: 1, pupil: 0.8, smile: 1, gape: 0.16, teeth: true },
  dream: { brow: [0.06, 0.02], eye: 0.46, pupil: 1, smile: 0.45 },
};

/** The face between the mood before and the mood now. */
function faceNow(p: Pen): FaceOf {
  const { mood, was, come = 1 } = p.face,
    b = FACES[mood];
  if (!was || come >= 1) return b;
  const a = FACES[was],
    m = (x: number, y: number) => lerp(x, y, come);
  return {
    brow: [m(a.brow[0], b.brow[0]), m(a.brow[1], b.brow[1])],
    eye: m(a.eye, b.eye),
    pupil: m(a.pupil, b.pupil),
    smile: m(a.smile, b.smile),
    gape: m(a.gape ?? 0, b.gape ?? 0),
    teeth: b.teeth,
    tears: b.tears,
  };
}

// ------------------------------------------------------------------ the ball of the head
export interface Ball {
  /** From a point of the head to the paper. */ at: (x: number, y: number, z: number) => P2;
  /** How far in front a point is, -1 to 1. */ deep: (x: number, y: number, z: number) => number;
  /** Radius and middle on the paper. */ R: number;
  mid: P2;
  yaw: number;
  /** 1 = seen from the front or the back, 0 = from the side. */ open: number;
  light: P2;
  jaw: number;
}

export const HEAD = 0.158;

export function ball(p: Pen): Ball {
  const { b, face, look } = p,
    child = look.age === 'child';
  const big = p.head ?? 1,
    R = HEAD * big * (child ? 0.92 : look.sex === 'f' ? 0.95 : 1) * p.k,
    mid = p.P(add(b.Head, [0, (look.wears?.includes('monkeycap') ? 0.045 : 0.082) * p.size * (1 + (big - 1) * 1.6), 0]));
  const yaw = Math.atan2(b.fwd[0], b.fwd[2]) + face.yaw / 57.3,
    pitch = face.pitch / 57.3,
    roll = (face.tilt ?? 0) / 57.3;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch),
    cr = Math.cos(roll),
    sr = Math.sin(roll);
  const turned = (x: number, y: number, z: number): V3 => {
    const Y = y * cp - z * sp,
      Z = y * sp + z * cp,
      X = x * cy + Z * sy;
    return [X * cr - Y * sr, X * sr + Y * cr, Z * cy - x * sy];
  };
  return {
    at: (x, y, z) => {
      const q = turned(x, y, z);
      return [mid[0] + q[0] * R, mid[1] - q[1] * R];
    },
    deep: (x, y, z) => turned(x, y, z)[2],
    R,
    mid,
    yaw,
    open: Math.abs(cy),
    light: toLight(p, mid),
    jaw: look.jaw ?? 1,
  };
}

/** How far in front the skin lies at a point of the face. */
function skinZ(h: Ball, x: number, y: number) {
  const skull = (x / 0.8) ** 2 + ((y - 0.2) / 0.8) ** 2,
    jaw = (x / (0.62 * h.jaw)) ** 2 + ((y + 0.28) / 0.72) ** 2;
  return Math.max(skull < 1 ? -0.1 + 0.92 * Math.sqrt(1 - skull) : -0.1, jaw < 1 ? 0.14 + 0.66 * Math.sqrt(1 - jaw) : 0);
}

/** A round part of the head as a disc on the paper. */
function disc(h: Ball, x: number, y: number, z: number, rx: number, ry: number, rz: number): [number, number, number, number] {
  const q = h.at(x, y, z),
    c = Math.cos(h.yaw),
    s = Math.sin(h.yaw);
  return [q[0], q[1], Math.hypot(rx * c, rz * s) * h.R, ry * h.R];
}

const skullOf = (h: Ball): Shape =>
  curve(
    wrap(
      [
        disc(h, 0, 0.2, -0.1, 0.8, 0.8, 0.92),
        disc(h, 0, -0.28, 0.14, 0.62 * h.jaw, 0.72, 0.66),
        disc(h, 0, -0.74, 0.34, 0.3 * h.jaw, 0.23, 0.28),
      ],
      26,
    ),
    true,
    0.9,
  );

// ------------------------------------------------------------------ hair
/** Everything that grows on the skull: a net of small patches on the ball, melted into one shape.
 *  "to" gives how far down it goes for every direction round the head: degrees from the top, 90 = the height of the ears. */
function shell(h: Ball, thick: number, to: (round: number) => number, front: boolean, from?: (round: number) => number): Shape | null {
  let last: Shape | null = null;
  // now and then the patches do not melt into one shape: then another number of patches does it
  for (const N of [40, 37, 43, 34, 47]) {
    last = patches(h, thick, to, front, from, N);
    if (!last || last.path.toSVGString().split('M').length <= 6) return last;
  }
  return last;
}

function patches(
  h: Ball,
  thick: number,
  to: (round: number) => number,
  front: boolean,
  from: ((round: number) => number) | undefined,
  N: number,
): Shape | null {
  const path = new Path2D(),
    M = 9,
    box: Shape['box'] = [1e9, 1e9, -1e9, -1e9];
  let any = false;
  const at = (round: number, down: number): { q: P2; z: number } => {
    const a = round / 57.3,
      d = down / 57.3,
      k = 1 + thick;
    const x = Math.sin(d) * Math.sin(a) * 0.8 * k,
      y = 0.2 + Math.cos(d) * 0.8 * k,
      z = -0.1 + Math.sin(d) * Math.cos(a) * 0.92 * k;
    return { q: h.at(x, y, z), z: h.deep(x, y, z + 0.1) };
  };
  for (let i = 0; i < N; i++) {
    const r0 = -180 + (i * 360) / N,
      r1 = r0 + 360 / N + 0.8,
      a0 = from?.(r0) ?? 0,
      a1 = from?.(r1) ?? 0,
      b0 = to(r0),
      b1 = to(r1);
    if (b0 - a0 < 3) continue;
    for (let j = 0; j < M; j++) {
      const q = [
        at(r0, lerp(a0, b0, j / M)),
        at(r1, lerp(a1, b1, j / M)),
        at(r1, lerp(a1, b1, (j + 1.06) / M)),
        at(r0, lerp(a0, b0, (j + 1.06) / M)),
      ];
      const z = (q[0].z + q[1].z + q[2].z + q[3].z) / 4;
      if (front ? z < -0.06 : z >= 0.02) continue;
      any = true;
      q.forEach((v, n) => {
        if (n) path.lineTo(...v.q);
        else path.moveTo(...v.q);
        box[0] = Math.min(box[0], v.q[0]);
        box[1] = Math.min(box[1], v.q[1]);
        box[2] = Math.max(box[2], v.q[0]);
        box[3] = Math.max(box[3], v.q[1]);
      });
      path.closePath();
    }
  }
  if (!any) return null;
  path.simplify();
  return { path, box };
}

/** A line round the head from a few numbers: [direction from the front, degrees from the top]. */
const lineOf = (list: [number, number][]) => (round: number) => {
  const a = Math.abs(((round + 540) % 360) - 180);
  for (let i = 1; i < list.length; i++)
    if (a <= list[i][0]) return lerp(list[i - 1][1], list[i][1], (a - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
  return list[list.length - 1][1];
};

const HAIRLINE = {
  man: lineOf([
    [0, 50],
    [38, 56],
    [58, 72],
    [74, 96],
    [92, 112],
    [120, 128],
    [180, 142],
  ]),
  woman: lineOf([
    [0, 46],
    [30, 55],
    [55, 74],
    [78, 98],
    [96, 122],
    [125, 140],
    [180, 150],
  ]),
  boy: lineOf([
    [0, 62],
    [35, 64],
    [58, 78],
    [76, 98],
    [95, 114],
    [125, 130],
    [180, 142],
  ]),
};

/** A bald man has a ring of hair from ear to ear: lower and upper edge. */
const RING = lineOf([
    [0, 78],
    [70, 80],
    [84, 118],
    [120, 130],
    [180, 142],
  ]),
  RING_TOP = lineOf([
    [0, 78],
    [70, 80],
    [84, 66],
    [120, 60],
    [180, 62],
  ]);

export function hairOf(p: Pen) {
  const l = p.look;
  return l.ghost ? '#4a4c4c' : (l.hairColor ?? (l.age === 'old' ? '#d6d0c2' : '#1d1614'));
}

/** The cap of a guard has the colour of the trousers, a little lighter. */
const capOf = (l: Pen['look']) => css(shade(l.colors?.[1] ?? '#26324a', 1.35));

export const skinOf = (p: Pen): string => (p.look.ghost ? '#8f968f' : (p.look.skin ?? '#9a6a46'));

/** Lines of the comb. */
function strands(p: Pen, h: Ball, line: (r: number) => number, col: string, n = 13) {
  for (let i = 0; i < n; i++) {
    const round = -110 + (220 * i) / (n - 1) + 6 * (rnd(i) - 0.5),
      pts: P2[] = [];
    for (let j = 0; j <= 4; j++) {
      const d = lerp(8, line(round) - 3, j / 4) / 57.3,
        a = round / 57.3;
      const x = Math.sin(d) * Math.sin(a) * 0.86,
        y = 0.2 + Math.cos(d) * 0.86,
        z = -0.1 + Math.sin(d) * Math.cos(a) * 0.98;
      if (h.deep(x, y, z) < 0) break;
      pts.push(h.at(x, y, z));
    }
    if (pts.length > 3) stroke(p, pts, col, 0.7 + 0.5 * rnd(i + 5));
  }
}

/** The neck. It is drawn before the clothes, so the collar lies over it. */
export function neck(p: Pen) {
  const h = ball(p),
    { look } = p,
    thick = look.sex === 'f' ? 0.29 : look.age === 'child' ? 0.26 : look.build === 'big' ? 0.46 : 0.37,
    r = thick * h.R;
  const a = p.P(add(p.b.Neck, [0, -0.05 * p.size, 0])),
    e = h.at(0, -0.6, -0.14);
  ink(p, tube([a, [lerp(a[0], e[0], 0.5), lerp(a[1], e[1], 0.5)], e], [r * 1.25, r, r]), shade(skinOf(p), 0.86), h.mid, {
    soft: r * 0.9,
    rim: r * 0.25,
  });
}

/** What hangs behind the head: long hair, a bun, one braid. Drawn before the clothes. (Two braids fall over the shoulders: see head.) */
export function behindHead(p: Pen) {
  const h = ball(p),
    { look: l, b } = p,
    hair = l.hair ?? 'short',
    col = hairOf(p),
    away = Math.cos(h.yaw) > -0.1,
    R = h.R;
  if (l.wears?.includes('monkeycap') || l.wears?.includes('veil') || l.wears?.includes('ghunghat')) return;
  if (hair === 'ponytail' && away) ponytail(p, h, col);
  if (hair === 'loose') {
    const sway = 0.06 * noise1(p.t * 0.8, 3) * R,
      low = p.P(add(b.Spine, b.fwd, -0.1 * p.size)),
      mass = wrap(
        [disc(h, 0, 0.12, -0.16, 0.95, 0.92, 1), disc(h, 0, -0.9, -0.4, 0.95, 0.5, 0.55), [low[0] + sway, low[1], R * 0.62, R * 0.5]],
        22,
      );
    ink(p, curve(mass, true, 0.9), col, h.mid, {
      soft: R * 0.4,
      lit: 0.18,
      inside: () => {
        for (let i = 0; i < 9; i++) {
          const u = (i / 8) * 2 - 1,
            a = h.at(u * 0.8, 0.5, -0.3);
          stroke(
            p,
            [a, [lerp(a[0], low[0], 0.5) + u * R * 0.4, lerp(a[1], low[1], 0.5)], [low[0] + sway + u * R * 0.55, low[1] + R * 0.45]],
            'rgba(190,200,205,.16)',
            0.9,
          );
        }
      },
    });
  }
  if (hair === 'bun' && away) bun(p, h, col);
  if (hair === 'braid' && away) braids(p, h, col);
}

/** Hair that is tied high at the back and swings behind the head. */
function ponytail(p: Pen, h: Ball, col: string) {
  const R = h.R,
    [x, y] = h.at(0, 0.5, -1.0),
    side = -Math.sign(Math.sin(h.yaw)) || 1, // it falls to the side that we see behind the face
    out = R * (0.34 + 0.34 * Math.abs(Math.sin(h.yaw))) * side,
    sway = R * (0.07 * Math.sin(p.t * 1.9) + 0.05 * noise1(p.t * 1.3, 7)),
    pts: P2[] = [
      [x, y],
      [x + out, y - R * 0.05],
      [x + out * 1.7 + sway * 0.4, y + R * 0.55],
      [x + out * 1.75 + sway, y + R * 1.25],
      [x + out * 1.35 + sway * 1.6, y + R * 1.95],
    ];
  ink(p, tube(pts, [0.13 * R, 0.26 * R, 0.3 * R, 0.23 * R, 0.05 * R], 8), col, h.mid, {
    soft: R * 0.2,
    lit: 0.3,
    inside: () => {
      p.g.strokeStyle = 'rgba(210,180,160,.22)';
      p.g.lineWidth = p.line * 0.8;
      for (let i = -2; i <= 2; i++) p.g.stroke(curve(pts.map(([a, b], n): P2 => [a + i * R * 0.09 * Math.min(1, n) * (n === 4 ? 0.2 : 1), b]), false).path);
    },
  });
  ink(p, oval(x + out * 0.42, y - R * 0.03, R * 0.1, R * 0.17, 0.3 * side), '#c0392f', h.mid, { soft: 4 });
}

/** The cap of a guard: a dark band, a wide top, a shiny peak and a brass badge. */
function guardCap(p: Pen, h: Ball, col: string) {
  const R = h.R,
    behind = Math.cos(h.yaw) < -0.05,
    lid: P2[] = [],
    band = curve(wrap([disc(h, 0, 0.56, -0.1, 0.87, 0.13, 0.98), disc(h, 0, 0.8, -0.12, 0.87, 0.1, 0.98)], 22), true, 0.9),
    crown = curve(wrap([disc(h, 0, 0.84, -0.12, 0.88, 0.1, 1.0), disc(h, 0, 1.12, -0.2, 1.06, 0.14, 1.16), disc(h, 0, 1.26, 0.16, 0.6, 0.1, 0.62)], 24), true, 0.9);
  ink(p, crown, col, h.mid, {
    soft: R * 0.28,
    rim: R * 0.07,
    inside: () => {
      for (const s of [-0.5, 0.1, 0.6]) stroke(p, [h.at(s, 0.86, 0.7), h.at(s * 1.2, 1.0, 0.8), h.at(s * 1.3, 1.14, 0.7)], 'rgba(10,8,20,.4)', 1);
    },
  });
  ink(p, band, '#1b2233', h.mid, { soft: R * 0.14, rim: R * 0.04 });
  if (behind) return;
  // the peak: from ear to ear before the forehead, a little downwards
  for (let i = -8; i <= 8; i++) {
    const a = (i / 8) * 1.12;
    lid.push(h.at(Math.sin(a) * 0.86, 0.5, Math.cos(a) * 0.98 - 0.1));
  }
  for (let i = 8; i >= -8; i--) {
    const a = (i / 8) * 1.12,
      reach = Math.cos((i / 8) * 1.45);
    lid.push(h.at(Math.sin(a) * (0.88 + 0.08 * reach), 0.49 - 0.13 * reach, Math.cos(a) * 0.98 - 0.08 + 0.42 * reach));
  }
  ink(p, poly(lid), '#12141d', h.mid, {
    soft: R * 0.08,
    rim: R * 0.05,
    lit: 0.7,
    inside: () => stroke(p, [h.at(-0.5, 0.42, 1.06), h.at(0, 0.4, 1.24), h.at(0.4, 0.42, 1.1)], 'rgba(200,215,240,.45)', 2),
  });
  if (h.deep(0, 0.86, 0.95) < 0.15) return;
  const [x, y] = h.at(0, 0.86, 0.92);
  ink(p, oval(x, y, R * 0.12 * Math.max(0.4, h.open), R * 0.15), '#d9ab48', h.mid, { line: p.line * 0.7, soft: 4, rim: 3 });
}

function bun(p: Pen, h: Ball, col: string) {
  const [x, y] = h.at(0, 0.02, -1.12),
    R = h.R;
  ink(p, oval(x, y, R * 0.4, R * 0.38), col, h.mid, {
    soft: R * 0.2,
    lit: 0.25,
    inside: () => {
      for (let i = 0; i < 3; i++)
        stroke(
          p,
          [
            [x - R * 0.3, y + (i - 1) * R * 0.16],
            [x, y + (i - 1.8) * R * 0.16],
            [x + R * 0.3, y + (i - 1) * R * 0.16],
          ],
          'rgba(200,190,180,.22)',
          0.8,
        );
    },
  });
}

/** One braid on the back, or two that fall over the shoulders to the chest. The one on the far side is not seen. */
function braids(p: Pen, h: Ball, col: string) {
  const two = p.look.hair === 'braids',
    R = h.R,
    n = 6;
  for (const s of two ? [-1, 1] : [0]) {
    if (two && h.deep(s, 0, 0) < -0.3) continue;
    const a = h.at(s * 0.72, -0.35, two ? -0.35 : -0.95),
      low = p.P(add(add(p.b.Spine1, p.b.fwd, (two ? 0.1 : -0.15) * p.size), p.b.side, s * 0.12 * p.size)),
      pts: P2[] = [];
    for (let i = 0; i <= n; i++)
      pts.push([lerp(a[0], low[0], i / n) + (R * 0.05 * Math.sin(p.t * 2 + i) * i) / n, lerp(a[1], low[1] + R * (two ? 0.1 : 0.5), i / n)]);
    ink(
      p,
      tube(
        pts,
        pts.map((_, i) => R * (i === n ? 0.07 : 0.14 - 0.03 * (i / n))),
      ),
      col,
      h.mid,
      {
        soft: R * 0.1,
        lit: 0.2,
        inside: () => {
          for (let i = 0; i < n * 2; i++) {
            const u = i / 2,
              q = pts[Math.floor(u)],
              w = pts[Math.min(n, Math.floor(u) + 1)],
              x = lerp(q[0], w[0], u % 1),
              y = lerp(q[1], w[1], u % 1);
            stroke(
              p,
              [
                [x - R * 0.14, y],
                [x + (i % 2 ? 1 : -1) * R * 0.03, y + R * 0.08],
                [x + R * 0.14, y],
              ],
              'rgba(230,215,200,.25)',
              0.8,
            );
          }
        },
      },
    );
    if (!p.look.wears?.includes('ribbons')) continue;
    const e = pts[n];
    for (const q of [-1, 1])
      ink(
        p,
        curve([
          [e[0], e[1] - R * 0.06],
          [e[0] + q * R * 0.24, e[1] - R * 0.16],
          [e[0] + q * R * 0.22, e[1] + R * 0.1],
        ]),
        '#c0392f',
        h.mid,
        { soft: 4 },
      );
  }
}

// ------------------------------------------------------------------ the whole head
export interface HeadOut {
  /** For the breath in the cold air. */ mouth: P2;
  mid: P2;
  R: number;
  /** Points of the skin that we see, where drops of sweat begin. */ sweat: P2[];
}

function sweatOn(h: Ball, cap: boolean): P2[] {
  const spots: P2[] = cap
    ? [
        [0.5, 0.36],
        [-0.44, 0.42],
        [0.14, 0.6],
        [-0.6, 0.1],
      ]
    : [
        [0.42, 0.56],
        [-0.5, 0.48],
        [0.68, 0.16],
        [-0.62, 0.24],
      ];
  return spots.filter(([x, y]) => h.deep(x, y, skinZ(h, x, y)) > 0.1).map(([x, y]) => h.at(x, y, skinZ(h, x, y)));
}

export function head(p: Pen): HeadOut {
  const h = ball(p),
    { look: l } = p,
    R = h.R,
    out: HeadOut = { mouth: h.at(0, -0.5, 1.3), mid: h.mid, R, sweat: sweatOn(h, !!l.wears?.includes('monkeycap')) };
  if (l.wears?.includes('monkeycap')) {
    woolCap(p, h);
    return out;
  }
  const skin = skinOf(p),
    hair = l.hair ?? 'short',
    col = hairOf(p),
    veil = l.wears?.includes('veil') || l.wears?.includes('ghunghat');
  const line = l.sex === 'f' ? HAIRLINE.woman : hair === 'boy' ? HAIRLINE.boy : HAIRLINE.man;
  const thick = hair === 'messy' ? 0.13 : hair === 'boy' ? 0.1 : 0.075,
    full = (r: number) => line(r) + (hair === 'messy' ? 6 * Math.sin(r * 0.21) : 0);
  const grown = (front: boolean) =>
    hair === 'none' ? null : hair === 'bald' ? shell(h, 0.05, RING, front, RING_TOP) : shell(h, thick, full, front);
  const nose = noseOf(p, h),
    skull = skullOf(h),
    shape = join([skull, nose]);
  if (p.flat) {
    ink(p, shape, skin, h.mid);
    for (const s of [grown(false), grown(true)]) if (s) ink(p, s, col, h.mid);
    if (l.wears?.includes('cap')) guardCap(p, h, col);
    if (veil) veilOver(p, h);
    return out;
  }
  const fromBehind = Math.cos(h.yaw) <= -0.1;
  if (hair === 'braids' && !fromBehind && !veil) braids(p, h, col);
  const back = grown(false);
  if (back) ink(p, back, col, h.mid, { soft: R * 0.2, lit: 0.15 });
  ink(p, shape, skin, h.mid, { soft: R * 0.36, rim: R * 0.07, dark: 0.6, lit: 0.36, inside: () => skinLines(p, h, skin) });
  const near = grown(true);
  if (near)
    ink(p, near, col, h.mid, {
      soft: R * 0.24,
      rim: R * 0.05,
      dark: 0.5,
      lit: 0.22,
      inside: () => {
        if (hair !== 'bald') strands(p, h, line, l.age === 'old' ? 'rgba(90,84,76,.4)' : 'rgba(150,130,118,.3)');
        if (l.sex === 'f' && h.deep(0, 0.8, 0.5) > 0)
          stroke(p, [h.at(0, 0.72, 0.62), h.at(0, 0.98, 0.3), h.at(0, 1.05, 0)], css(shade(skin, 0.7), 0.8), 1.1);
      },
    });
  for (const s of [1, -1]) if (h.deep(s, 0, 0) > -0.3 && h.open < 0.995) ear(p, h, s, skin);
  if (hair === 'bun' && fromBehind && !veil) bun(p, h, col);
  if ((hair === 'braid' || hair === 'braids') && fromBehind && !veil) braids(p, h, col);
  if (hair === 'ponytail' && fromBehind && !veil) ponytail(p, h, col);
  if (Math.cos(h.yaw) >= -0.45) features(p, h);
  if (l.wears?.includes('cap')) guardCap(p, h, capOf(l));
  if (veil) veilOver(p, h);
  return out;
}

function ear(p: Pen, h: Ball, s: number, skin: string) {
  if (h.deep(s, 0, 0) < 0 && h.open < 0.55) return;
  const [x, y] = h.at(0.79 * s, -0.04, -0.06),
    w = (0.09 + 0.1 * (1 - h.open)) * h.R,
    tall = 0.2 * h.R,
    g = p.g;
  ink(p, oval(x, y, w, tall, 0.1 * s), shade(skin, 0.95), h.mid, {
    soft: w * 0.8,
    rim: w * 0.3,
    inside: () =>
      stroke(
        p,
        [
          [x - w * 0.3, y - tall * 0.4],
          [x + w * 0.5, y],
          [x - w * 0.2, y + tall * 0.4],
        ],
        'rgba(60,26,18,.55)',
        0.8,
      ),
  });
  if (!p.look.wears?.includes('earrings')) return;
  g.fillStyle = '#e0b24a';
  g.strokeStyle = '#4a3110';
  g.lineWidth = p.line * 0.5;
  g.beginPath();
  g.arc(x, y + tall + h.R * 0.07, h.R * 0.075, 0, TAU);
  g.fill();
  g.stroke();
}

/** The nose: big for men, small for women and children. It belongs to the outline of the head, so the side view is right. */
function noseOf(p: Pen, h: Ball): Shape {
  const { look: l } = p,
    small = l.sex === 'f' || l.age === 'child',
    n = (l.nose ?? 1) * (small ? (l.age === 'child' ? 0.6 : 0.72) : 1),
    R = h.R;
  const at = (y: number, more: number) => h.at(0, y, skinZ(h, 0, y) + more);
  return tube([at(0.12, -0.05), at(-0.07, 0.06 * n), at(-0.2, 0.17 * n)], [0.06 * R * n, 0.105 * R * n, 0.16 * R * n]);
}

/** Wrinkles, red cheeks, stubble. */
function skinLines(p: Pen, h: Ball, skin: string) {
  const { look: l, g, k } = p,
    R = h.R;
  const fold = (q: P2[], w = 0.9, a = 0.45) => {
    if (q.some(([x, y]) => h.deep(x, y, skinZ(h, x, y)) < 0)) return;
    stroke(
      p,
      q.map(([x, y]) => h.at(x, y, skinZ(h, x, y) + 0.01)),
      `rgba(66,28,20,${a})`,
      w,
    );
  };
  if (l.age === 'old') {
    for (const y of [0.56, 0.68])
      fold(
        [
          [-0.36, y],
          [0, y + 0.05],
          [0.36, y],
        ],
        0.9,
        0.5,
      );
    for (const s of [1, -1]) {
      fold(
        [
          [0.2 * s, -0.26],
          [0.38 * s, -0.4],
          [0.42 * s, -0.62],
        ],
        1.2,
        0.5,
      );
      fold(
        [
          [0.12 * s, -0.15],
          [0.3 * s, -0.26],
          [0.5 * s, -0.15],
        ],
        0.9,
      );
      if (k > 420)
        for (const [a, b] of [
          [0.14, 0.26],
          [0.04, 0.06],
          [-0.06, -0.12],
        ])
          fold(
            [
              [0.54 * s, a],
              [0.62 * s, (a + b) / 2],
              [0.68 * s, b],
            ],
            0.7,
          );
    }
  } else if (l.age === 'adult')
    for (const s of [1, -1])
      fold(
        [
          [0.2 * s, -0.28],
          [0.34 * s, -0.4],
          [0.36 * s, -0.54],
        ],
        0.9,
        0.28,
      );
  if (l.sex === 'f' || l.age === 'child')
    for (const s of [1, -1]) {
      if (h.deep(0.42 * s, -0.24, 0.6) < 0) continue;
      const a = h.at(0.42 * s, -0.24, skinZ(h, 0.42 * s, -0.24)),
        red = mixc(skin, '#e0533f', 0.6),
        e = g.createRadialGradient(a[0], a[1], 0, a[0], a[1], R * 0.3);
      e.addColorStop(0, css(red, l.ghost ? 0 : 0.34));
      e.addColorStop(1, css(red, 0));
      g.fillStyle = e;
      g.fillRect(a[0] - R * 0.3, a[1] - R * 0.3, R * 0.6, R * 0.6);
    }
  if (l.beard === 'stubble')
    for (let i = 0; i < 90; i++) {
      const a = (rnd(i * 1.7) - 0.5) * 1.1,
        y = -0.36 - 0.6 * rnd(i * 2.3),
        q = h.at(a, y, skinZ(h, a, y));
      if (h.deep(a, y, skinZ(h, a, y)) < 0.05) continue;
      g.fillStyle = 'rgba(30,18,16,.4)';
      g.fillRect(q[0], q[1], p.line * 0.6, p.line * 1.1);
    }
  if (l.ghost) cracks(p, h);
}

/** Raw clay breaks: the sign of the dead. */
function cracks(p: Pen, h: Ball) {
  for (const [x, y, turn, n] of [
    [0.42, 0.75, -2.0, 9],
    [-0.55, 0.2, -0.6, 6],
    [0.5, -0.3, -2.4, 6],
  ]) {
    if (h.deep(x, y, 0.6) <= 0) continue;
    let X = x,
      Y = y,
      d = turn;
    const pts: P2[] = [];
    for (let i = 0; i < n; i++) {
      pts.push(h.at(X, Y, skinZ(h, X, Y)));
      d += (rnd(i * 3.1 + x * 9) - 0.5) * 1.4;
      X += Math.cos(d) * 0.13;
      Y += Math.sin(d) * 0.13;
    }
    stroke(p, pts, 'rgba(20,20,22,.8)', 1.1);
  }
}

// ------------------------------------------------------------------ eyes, brows, beard, mouth
function features(p: Pen, h: Ball) {
  const { look: l, g, line } = p,
    m = faceNow(p),
    R = h.R,
    f = l.sex === 'f',
    child = l.age === 'child',
    small = f || child,
    hair = hairOf(p);
  const at = (x: number, y: number, more = 0) => h.at(x, y, skinZ(h, x, y) + more),
    seen = (x: number, y: number) => h.deep(x, y, skinZ(h, x, y));
  const browCol = l.age === 'old' ? '#efe9dc' : l.ghost ? '#5b605c' : mixc(hair, '#1a1210', 0.4),
    EX = 0.31,
    EY = 0.04;
  for (const s of [1, -1]) {
    const v = seen(EX * s, EY) / 0.86;
    if (v < 0.06) continue;
    const c = at(EX * s, EY, 0.03),
      ex = (child ? 0.225 : f ? 0.215 : 0.2) * R * (0.3 + 0.7 * Math.min(1, v)),
      ey = Math.max(0, (child ? 0.2 : f ? 0.17 : 0.16) * R * m.eye * p.face.lids);
    if (l.ghost) {
      deadEye(p, c, ex, R);
      continue;
    }
    oneEye(p, h, m, c, ex, ey, v, s, small);
    // brows
    const up = EY + (child ? 0.31 : 0.29),
      thick = (small ? 0.03 : l.age === 'old' ? 0.07 : 0.052) * R;
    const pts = [
      at(0.12 * s, up + m.brow[0], 0.05),
      at(EX * s, up + 0.075 + (m.brow[0] + m.brow[1]) * 0.55, 0.05),
      at(0.56 * s, up - 0.02 + m.brow[1], 0.04),
    ];
    if (seen(0.56 * s, up) > -0.12)
      part(g, tube(pts, [thick * 0.8, thick, thick * 0.4]), browCol, {
        line: line * (small ? 0.2 : 0.55),
        light: h.light,
        soft: 5,
        dark: 0.2,
        lit: 0,
      });
    if (m.tears) tear(p, [c[0] + ex * 0.2, c[1] + ey + R * 0.05], R, s);
  }
  const beard = l.beard ?? 'none',
    open = clamp(Math.max(p.face.open, m.gape ?? 0)),
    covered = beard !== 'none' && beard !== 'stubble';
  if (!l.ghost) {
    if (beard === 'beard' || beard === 'white-beard') fullBeard(p, h, beard === 'white-beard', hair, open);
    mouth(p, h, at, m, open, covered);
    if (covered) moustache(p, h, at, m, l.age === 'old' ? '#efe9dc' : hair);
  } else deadMouth(p, h, at, open);
  noseLines(p, h, small);
  if (l.wears?.includes('nosepin')) {
    const q = at(0.1, -0.2, 0.12);
    g.fillStyle = '#ffd873';
    g.beginPath();
    g.arc(q[0], q[1], R * 0.035, 0, TAU);
    g.fill();
  }
  if (l.wears?.includes('bindi') && h.deep(0, 0.42, 0.7) > 0.1) {
    const q = at(0, 0.42, 0.02);
    g.fillStyle = '#c4242a';
    g.beginPath();
    g.ellipse(q[0], q[1], R * 0.05 * (0.3 + 0.7 * h.open), R * 0.055, 0, 0, TAU);
    g.fill();
  }
  if (l.wears?.includes('glasses')) glasses(p, h, at, seen, EX, EY);
}

/** One eye: white, dark circle, light in it, lids. */
function oneEye(p: Pen, h: Ball, m: FaceOf, [x, y]: P2, ex: number, ey: number, v: number, s: number, lashes: boolean) {
  const { g, k, line, face, look } = p,
    R = h.R,
    tired = look.age === 'old' || m.eye > 1.2 || !!m.tears;
  if (tired) {
    g.fillStyle = 'rgba(60,24,20,.30)';
    g.beginPath();
    g.ellipse(x, y + R * 0.03, ex * 1.22, ey * 1.26 + 2, 0, 0, TAU);
    g.fill();
  }
  if (ey <= R * 0.04) {
    stroke(
      p,
      [
        [x - ex, y],
        [x, y + (m.smile > 0.3 ? -1 : 1) * R * 0.075],
        [x + ex, y],
      ],
      '#2a1214',
      lashes ? 2.2 : 1.9,
    );
    return;
  }
  const white = curve([
    [x - ex, y + ey * 0.1],
    [x - ex * 0.55, y - ey * 0.84],
    [x + ex * 0.1, y - ey],
    [x + ex * 0.72, y - ey * 0.7],
    [x + ex, y + ey * 0.05],
    [x + ex * 0.6, y + ey * 0.82],
    [x - ex * 0.5, y + ey * 0.86],
  ]);
  g.fillStyle = '#fbf6e8';
  g.fill(white.path);
  g.save();
  g.clip(white.path);
  const px = x + face.eye[0] * ex * 0.55,
    py = y - face.eye[1] * ey * 0.5,
    wide = 0.45 + 0.55 * v;
  if (k > 640) {
    g.fillStyle = '#6a3f26';
    g.beginPath();
    g.ellipse(px, py, R * 0.112 * m.pupil * wide, R * 0.122 * m.pupil, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#1b0f10';
  g.beginPath();
  g.ellipse(px, py, R * (k > 640 ? 0.07 : 0.098) * m.pupil * wide, R * (k > 640 ? 0.077 : 0.106) * m.pupil, 0, 0, TAU);
  g.fill();
  if (k > 260) {
    g.fillStyle = 'rgba(255,240,205,.95)';
    g.beginPath();
    g.arc(px + (p.light[0] > px ? 1 : -1) * R * 0.032, py - R * 0.034, R * 0.024, 0, TAU);
    g.fill();
  }
  if (k > 700 && m.eye > 1.2)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3,
        q = 0.62 + 0.2 * rnd(i + 9);
      stroke(
        p,
        [
          [x + Math.cos(a) * ex, y + Math.sin(a) * ey],
          [x + Math.cos(a + 0.1) * ex * q, y + Math.sin(a + 0.1) * ey * q],
        ],
        'rgba(196,60,50,.5)',
        0.42,
      );
    }
  const lid = g.createLinearGradient(0, y - ey, 0, y + ey * 0.2);
  lid.addColorStop(0, 'rgba(60,24,30,.38)');
  lid.addColorStop(1, 'rgba(60,24,30,0)');
  g.fillStyle = lid;
  g.fillRect(x - ex, y - ey, ex * 2, ey * 1.2);
  g.restore();
  // the lower lid is a thin line, the upper one a strong line
  g.strokeStyle = 'rgba(60,26,24,.8)';
  g.lineWidth = line * 0.55;
  g.stroke(white.path);
  stroke(
    p,
    [
      [x - ex * 1.02, y + ey * 0.08],
      [x - ex * 0.56, y - ey * 0.88],
      [x + ex * 0.1, y - ey * 1.04],
      [x + ex * 0.74, y - ey * 0.74],
      [x + ex * 1.03, y + ey * 0.03],
    ],
    '#2a1214',
    lashes ? 1.9 : 1.4,
  );
  const outer = s * Math.sign(Math.cos(h.yaw) || 1);
  if (lashes)
    stroke(
      p,
      [
        [x + outer * ex * 0.9, y - ey * 0.35],
        [x + outer * ex * 1.28, y - ey * 0.72],
      ],
      '#2a1214',
      1.5,
    );
}

function tear(p: Pen, [x, y]: P2, R: number, s: number) {
  const u = (p.t * 0.7 + (s > 0 ? 0.4 : 0)) % 1,
    Y = y + u * R * 0.5,
    d = curve([
      [x, Y - R * 0.09],
      [x + R * 0.045, Y],
      [x, Y + R * 0.05],
      [x - R * 0.045, Y],
    ]);
  p.g.fillStyle = `rgba(206,232,240,${0.9 * (1 - u * u)})`;
  p.g.fill(d.path);
}

/** The dead have two holes that a thumb has made, with a far light in them. */
function deadEye(p: Pen, [x, y]: P2, ex: number, R: number) {
  const g = p.g,
    r = R * 0.13;
  g.save();
  g.shadowColor = 'rgba(10,12,16,.9)';
  g.shadowBlur = R * 0.14;
  g.fillStyle = '#050407';
  g.beginPath();
  g.ellipse(x, y, ex * 1.02, R * 0.19, 0, 0, TAU);
  g.fill();
  g.restore();
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  const on = p.face.lids;
  if (on <= 0.02) return; // a doll that is only a doll has no light in the eyes
  q.addColorStop(0, `rgba(255,246,215,${0.95 * on})`);
  q.addColorStop(0.3, `rgba(255,214,140,${0.6 * on})`);
  q.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function deadMouth(p: Pen, h: Ball, at: (x: number, y: number, more?: number) => P2, open: number) {
  if (h.deep(0, -0.55, 0.75) < 0.05) return;
  const d = 0.03 + 0.3 * open;
  p.g.fillStyle = '#0b0608';
  p.g.fill(curve([at(-0.2, -0.53), at(0, -0.51), at(0.2, -0.53), at(0.1, -0.55 - d), at(-0.1, -0.55 - d)]).path);
}

/** The nose lies in the outline already. Here come its own lines: the whole ring for a big nose, only the lower edge for a small one. */
function noseLines(p: Pen, h: Ball, small: boolean) {
  const { look: l, line } = p,
    R = h.R,
    n = (l.nose ?? 1) * (small ? (l.age === 'child' ? 0.6 : 0.72) : 1),
    tip = h.at(0, -0.2, skinZ(h, 0, -0.2) + 0.17 * n),
    r = 0.16 * R * n;
  if (!small && !l.ghost) {
    ink(p, noseOf(p, h), mixc(skinOf(p), '#c25a40', 0.24), h.mid, { line: line * 0.8, soft: R * 0.13, rim: R * 0.04, dark: 0.5, lit: 0.4 });
    return;
  }
  const g = p.g,
    side = -Math.sign(h.light[0]) || 1,
    shine = g.createRadialGradient(tip[0] - side * r * 0.3, tip[1] - r * 0.3, 0, tip[0], tip[1], r * 1.2);
  shine.addColorStop(0, l.ghost ? 'rgba(240,244,230,.35)' : 'rgba(255,214,170,.42)');
  shine.addColorStop(1, 'rgba(255,214,170,0)');
  g.fillStyle = shine;
  g.beginPath();
  g.arc(tip[0], tip[1], r * 1.2, 0, TAU);
  g.fill();
  stroke(
    p,
    [
      [tip[0] - r * 0.86, tip[1] + r * 0.42],
      [tip[0], tip[1] + r * 1.12],
      [tip[0] + r * 0.86, tip[1] + r * 0.42],
    ],
    'rgba(66,26,20,.85)',
    1.15,
  );
  stroke(
    p,
    [
      [tip[0] + side * r * 0.95, tip[1] + r * 0.3],
      [tip[0] + side * r * 0.72, tip[1] - r * 0.9],
      [tip[0] + side * r * 0.42, tip[1] - r * 1.9],
    ],
    'rgba(66,26,20,.32)',
    0.9,
  );
}

function moustache(p: Pen, h: Ball, at: (x: number, y: number, more?: number) => P2, m: FaceOf, col: Color) {
  const R = h.R;
  for (const s of h.yaw > 0 ? [1, -1] : [-1, 1])
    if (Math.cos(h.yaw + 0.5 * s) > -0.1)
      ink(
        p,
        tube(
          [at(0.02 * s, -0.4, 0.12), at(0.24 * s, -0.43, 0.11), at(0.46 * s, -0.55 + 0.05 * m.smile, 0.05)],
          [0.09 * R, 0.088 * R, 0.022 * R],
        ),
        col,
        h.mid,
        { line: p.line * 0.7, soft: 6, lit: 0.25 },
      );
}

/** The mouth: a line when it is shut, with teeth and tongue when it speaks. */
function mouth(p: Pen, h: Ball, at: (x: number, y: number, more?: number) => P2, m: FaceOf, open: number, hidden: boolean) {
  const { g, look: l, line, face } = p,
    R = h.R,
    f = l.sex === 'f',
    y = -0.57,
    w = (f ? 0.16 : 0.19) + 0.06 * Math.max(0, m.smile) - 0.07 * face.round * open,
    c = 0.075 * m.smile;
  const lip = l.age === 'child' ? '#a8503f' : f ? '#a83c38' : css(mixc(skinOf(p), '#7a2c22', 0.55));
  if (h.deep(0, y, 0.75) < 0.05) return;
  if (open < 0.07) {
    if (!hidden) stroke(p, [at(-w, y + c, 0.02), at(0, y - c * 1.1, 0.03), at(w, y + c, 0.02)], f ? lip : '#4a1c18', f ? 1.9 : 1.6);
    return;
  }
  const d = 0.05 + 0.27 * open,
    up = y + 0.05 + 0.015 * open;
  const s = curve([
    at(-w, y + c, 0.02),
    at(-w * 0.5, up, 0.03),
    at(0, up - 0.01, 0.03),
    at(w * 0.5, up, 0.03),
    at(w, y + c, 0.02),
    at(w * 0.62, y - d * 0.72, 0.02),
    at(0, y - d, 0.03),
    at(-w * 0.62, y - d * 0.72, 0.02),
  ]);
  g.lineJoin = 'round';
  g.strokeStyle = f || l.age === 'child' ? lip : '#2a1010';
  g.lineWidth = line * (f ? 2.2 : 1.5);
  g.stroke(s.path);
  g.fillStyle = '#3a0f14';
  g.fill(s.path);
  g.save();
  g.clip(s.path);
  if (open > 0.3 || m.teeth) {
    const a = at(-w, y + 0.08, 0.03),
      b = at(w, y + 0.08, 0.03),
      top = Math.min(a[1], b[1]),
      low = at(0, y + (m.teeth ? -0.03 : 0.012), 0.03)[1],
      left = Math.min(a[0], b[0]);
    g.fillStyle = '#efe5d0';
    g.fillRect(left - 2, top - R * 0.04, Math.abs(b[0] - a[0]) + 4, low - top + R * 0.04);
    if (m.teeth)
      for (let i = -2; i <= 2; i++) {
        const q = at(i * w * 0.36, y, 0.03);
        stroke(
          p,
          [
            [q[0], q[1] - R * 0.1],
            [q[0], q[1] + R * 0.05],
          ],
          'rgba(90,60,50,.5)',
          0.5,
        );
      }
  }
  if (open > 0.36) {
    const q = at(0, y - d * 0.95, 0.02);
    g.fillStyle = '#b4504a';
    g.beginPath();
    g.ellipse(q[0], q[1], w * R * 0.62 * (0.4 + 0.6 * h.open), d * R * 0.4, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** A beard from ear to ear that hangs from the chin. */
function fullBeard(p: Pen, h: Ball, long: boolean, col: string, open: number) {
  const R = h.R,
    sway = 0.04 * noise1(p.t * 0.9, 7),
    drop = open * 0.1,
    low = long ? -1.5 : -1.05,
    j = h.jaw;
  const side = (s: number) =>
    tube(
      [
        h.at(0.77 * s, 0.04, 0),
        h.at(0.68 * s * j, -0.36, 0.24),
        h.at(0.42 * s * j, -0.74 - drop * 0.6, 0.5),
        h.at(0.1 * s, -0.9 - drop, 0.62),
      ],
      [0.07 * R, 0.17 * R, 0.26 * R, 0.3 * R],
    );
  const chin = tube(
    [h.at(0, -0.8 - drop, 0.62), h.at(sway * 0.6, lerp(-0.9, low, 0.5) - drop, 0.62), h.at(sway, low - drop, 0.56)],
    [0.36 * R, 0.33 * R, 0.1 * R],
  );
  const shape = join([side(-1), side(1), chin]);
  ink(p, shape, long ? '#e9e2d2' : col, h.mid, {
    line: p.line * 0.9,
    soft: R * 0.26,
    rim: R * 0.05,
    dark: 0.55,
    lit: 0.3,
    inside: () => {
      for (let i = 0; i < 17; i++) {
        const u = (i / 16) * 2 - 1,
          a = h.at(u * 0.66 * j, lerp(-0.72, -0.2, Math.abs(u)), 0.62 - 0.35 * Math.abs(u)),
          b = h.at(u * 0.3 + sway, lerp(low + 0.06, -0.95, Math.abs(u)) - drop, 0.6);
        stroke(
          p,
          [a, [lerp(a[0], b[0], 0.5) + u * R * 0.08, lerp(a[1], b[1], 0.5)], b],
          long ? 'rgba(110,96,84,.4)' : 'rgba(170,150,138,.22)',
          0.8,
        );
      }
    },
  });
}

function glasses(
  p: Pen,
  h: Ball,
  at: (x: number, y: number, more?: number) => P2,
  seen: (x: number, y: number) => number,
  ex: number,
  ey: number,
) {
  const { g, line } = p,
    R = h.R,
    col = '#2a2022';
  for (const s of [1, -1]) {
    const v = seen(ex * s, ey);
    if (v < 0.05) continue;
    const e = at(ex * s, ey - 0.02, 0.12);
    g.lineWidth = line * 1.2;
    g.strokeStyle = col;
    g.fillStyle = 'rgba(225,238,240,.10)';
    g.beginPath();
    g.ellipse(e[0], e[1], 0.26 * R * (0.35 + 0.65 * Math.min(1, v / 0.86)), 0.225 * R, 0, 0, TAU);
    g.fill();
    g.stroke();
    if (h.deep(s, 0, 0.2) > 0.1) stroke(p, [at(0.56 * s, ey + 0.03, 0.1), h.at(0.8 * s, 0.04, -0.02)], col, 1.2);
  }
  if (h.open > 0.3) stroke(p, [at(-0.06, ey + 0.03, 0.14), at(0, ey + 0.07, 0.15), at(0.06, ey + 0.03, 0.14)], col, 1.2);
}

// ------------------------------------------------------------------ cloth on the head
/** The end of the sari over the head: it lies on the hair, frames the face and falls on the shoulders. */
/** The veil of a bride: thin red cloth over the whole head down to the chest. We see that somebody is there, but not who. */
function ghunghat(p: Pen, h: Ball) {
  const { look: l, b } = p,
    s = p.size,
    R = h.R,
    red = l.ghost ? '#8b918b' : (l.colors?.[0] ?? '#b3202c'),
    gold = l.ghost ? '#a5aaa0' : (l.colors?.[1] ?? '#e2b04a'),
    sway = 0.05 * R * noise1(p.t * 0.9, 11),
    chest = p.P(add(add(b.Spine1, b.fwd, 0.17 * s), [0, -0.02 * s, 0])),
    L = p.P(add(add(b.Neck, b.side, 0.2 * s), [0, -0.12 * s, 0])),
    Q = p.P(add(add(b.Neck, b.side, -0.2 * s), [0, -0.12 * s, 0])),
    low = chest[1] + 0.1 * p.k * s,
    cloth = curve(
      wrap([disc(h, 0, 0.24, -0.1, 0.97, 0.96, 1.08), disc(h, 0, -0.5, 0.32, 0.86, 0.7, 0.86), [L[0], L[1], R * 0.32, R * 0.4], [Q[0], Q[1], R * 0.32, R * 0.4], [chest[0] + sway, low - R * 0.3, R * 0.95, R * 0.34]], 26),
      true,
      0.9,
    );
  ink(p, cloth, red, h.mid, {
    soft: R * 0.4,
    rim: R * 0.07,
    dark: 0.6,
    inside: g => {
      const [x0, , x1, y1] = cloth.box,
        face = h.at(0, -0.12, 0.9);
      // the face behind it is only a soft shadow
      if (h.deep(0, 0, 1) > 0) {
        const e = g.createRadialGradient(face[0], face[1], R * 0.1, face[0], face[1], R * 0.85);
        e.addColorStop(0, 'rgba(50,6,14,.55)');
        e.addColorStop(1, 'rgba(50,6,14,0)');
        g.fillStyle = e;
        g.fillRect(face[0] - R, face[1] - R, R * 2, R * 2);
      }
      const top = h.at(0, 1.1, 0.2);
      for (let i = -4; i <= 4; i++) {
        const x = lerp(x0, x1, 0.5 + i * 0.12);
        stroke(p, [[top[0] + i * R * 0.12, top[1] + R * 0.1], [top[0] + i * R * 0.27, lerp(top[1], y1, 0.45)], [x + sway, y1]], i % 2 ? 'rgba(60,4,14,.38)' : 'rgba(255,150,120,.22)', 1.1);
      }
      // small gold flowers in the cloth, and a broad border
      g.fillStyle = gold;
      for (let j = 0; j < 9; j++)
        for (let i = -4; i <= 4; i++) {
          g.beginPath();
          g.arc((x0 + x1) / 2 + (i + (j % 2) * 0.5) * R * 0.3 + sway * (j / 9), top[1] + R * (0.3 + j * 0.34), R * 0.03, 0, TAU);
          g.fill();
        }
      g.strokeStyle = gold;
      g.lineWidth = R * 0.3;
      g.stroke(cloth.path);
      g.strokeStyle = '#7d1420';
      g.lineWidth = R * 0.05;
      g.stroke(cloth.path);
    },
  });
}

function veilOver(p: Pen, h: Ball) {
  if (p.look.wears?.includes('ghunghat')) {
    ghunghat(p, h);
    return;
  }
  const { look: l, b } = p,
    col = l.colors?.[0] ?? '#a8413c',
    R = h.R,
    c = Math.cos(h.yaw),
    lagX = 0.03 * noise1(p.t * 0.9, 11);
  const out: P2[] = [],
    EDGE = 0.16;
  // the outer line: from one shoulder over the head to the other
  const sL = p.P(add(add(b.Neck, b.side, 0.17 * p.size), [0, -0.07 * p.size, 0])),
    sR = p.P(add(add(b.Neck, b.side, -0.17 * p.size), [0, -0.07 * p.size, 0]));
  const big = wrap(
    [disc(h, 0, 0.22, -0.18, 0.95, 0.94, 1.02), disc(h, 0, -0.5, -0.35, 0.72, 0.7, 0.6), [sL[0], sL[1], R * 0.2], [sR[0], sR[1], R * 0.2]],
    24,
  );
  const cloth = curve(big, true, 0.9);
  // the hole for the face
  for (let i = 0; i <= 16; i++) {
    const a = -Math.PI * 0.5 + (Math.PI * i) / 16,
      x = Math.sin(a) * 0.82,
      y = 0.02 + Math.cos(a) * 0.8,
      z = 0.3 - 0.12 * Math.cos(a);
    out.push(h.at(x + lagX, y, z));
  }
  const low = h.at(0, -1.12, 0.55),
    left = h.at(-0.6, -0.72, 0.42),
    right = h.at(0.6, -0.72, 0.42);
  const hole = curve([...out, right, low, left], true, 0.9),
    front = c > -0.2 && !p.flat;
  const shape: Shape = front ? { path: cut(cloth, hole), box: cloth.box } : cloth;
  ink(p, shape, col, h.mid, {
    soft: R * 0.34,
    rim: R * 0.06,
    dark: 0.62,
    inside: () => {
      for (let i = 0; i < 7; i++) {
        const u = (i / 6) * 2 - 1,
          a = h.at(u * 0.6, 1.05 - 0.3 * Math.abs(u), -0.3),
          e: P2 = [lerp(sR[0], sL[0], (u + 1) / 2), Math.max(sL[1], sR[1])];
        stroke(p, [a, [lerp(a[0], e[0], 0.5) + u * R * 0.3, lerp(a[1], e[1], 0.45)], e], 'rgba(30,10,16,.28)', 0.9);
      }
    },
  });
  if (!front) return;
  p.g.save();
  p.g.clip(shape.path);
  p.g.strokeStyle = l.colors?.[1] ?? '#e0b45c';
  p.g.lineWidth = R * EDGE;
  p.g.stroke(hole.path);
  p.g.restore();
}

function cut(a: Shape, b: Shape) {
  const q = new Path2D(a.path);
  q.op(b.path, 0);
  return q;
}

// ------------------------------------------------------------------ the woollen cap of the watchman (approved by the user on 30 December 2026: keep it)
const WOOL = '#7a4427';

function woolCap(p: Pen, h: Ball) {
  const { g, look: l, k, line, face } = p,
    m = faceNow(p),
    { R, open: wide, at, light } = h,
    dead = !!l.ghost,
    cap = dead ? '#767c78' : (l.colors?.[2] ?? WOOL),
    bobble = dead ? '#8b918b' : (l.colors?.[4] ?? '#c2352b'),
    skin = skinOf(p),
    white = dead ? '#b4b8ae' : '#efe9dc';
  ink(p, tube([at(0, 0.1, -0.06), at(0, -0.5, -0.08), at(0, -0.98, -0.05)], [1.17 * R, 0.98 * R, 0.86 * R]), cap, h.mid, {
    soft: R * 0.55,
    inside: c => {
      c.strokeStyle = 'rgba(30,14,10,.34)';
      c.lineWidth = line * 0.8;
      for (let i = -9; i <= 9; i++) {
        const a = i / 9;
        c.beginPath();
        c.moveTo(h.mid[0] + a * R * 0.35, h.mid[1] - R * 1.2);
        c.quadraticCurveTo(h.mid[0] + a * R * 1.75, h.mid[1], h.mid[0] + a * R * 1.05, h.mid[1] + R * 1.4);
        c.stroke();
      }
    },
  });
  const top = at(0, 1.3, -0.1);
  ink(p, oval(top[0], top[1], 0.27 * R, 0.25 * R), bobble, h.mid, { soft: 8 });
  if (Math.cos(h.yaw) < -0.3) return;
  const fc = at(0, -0.1, 0.78),
    fw = (0.68 * wide + 0.17) * R,
    fh = 0.8 * R,
    hole = oval(fc[0], fc[1], fw, fh);
  if (p.flat) {
    ink(p, tube([at(0, -0.02, 0.95), at(0, -0.22, 1.42)], [0.12 * R, 0.19 * R]), skin, h.mid);
    return;
  }
  // the knitted ring round the face
  g.strokeStyle = '#140c12';
  g.lineWidth = 0.3 * R + line * 2;
  g.stroke(hole.path);
  g.strokeStyle = css(shade(cap, 1.12));
  g.lineWidth = 0.3 * R;
  g.stroke(hole.path);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU,
      x = Math.cos(a),
      y = Math.sin(a);
    stroke(
      p,
      [
        [fc[0] + x * fw * 0.93, fc[1] + y * fh * 0.93],
        [fc[0] + x * (fw + 0.14 * R), fc[1] + y * (fh + 0.14 * R)],
      ],
      'rgba(30,14,10,.5)',
      0.9,
    );
  }
  const fold = (a: V3, b: V3, d: V3, w = 1, q = 0.5) => stroke(p, [at(...a), at(...b), at(...d)], `rgba(62,26,20,${q})`, w);
  part(g, hole, skin, {
    line: line * 0.8,
    light,
    soft: R * 0.34,
    rim: R * 0.08,
    dark: 0.6,
    lit: 0.35,
    inside: c => {
      for (const y of [0.52, 0.64]) fold([-0.4, y, 0.8], [0, y + 0.07, 0.95], [0.4, y, 0.8], 0.9, 0.55);
      if (k <= 900) return;
      for (const s of [1, -1]) {
        for (const [a, b] of [
          [0.1, 0.3],
          [0.02, 0.13],
          [-0.06, -0.06],
        ])
          fold([0.58 * s, a, 0.82], [0.68 * s, (a + b) / 2, 0.74], [0.77 * s, b, 0.62], 0.8);
        fold([0.13 * s, -0.12, 1.02], [0.34 * s, -0.26, 0.96], [0.56 * s, -0.14, 0.84], 1.1);
        fold([0.17 * s, -0.2, 1], [0.42 * s, -0.4, 0.9], [0.52 * s, -0.66, 0.78], 1.4, 0.6);
      }
      fold([-0.06, 0.36, 0.98], [-0.03, 0.28, 1], [-0.07, 0.18, 1], 1.2);
      fold([0.07, 0.36, 0.98], [0.04, 0.28, 1], [0.08, 0.18, 1], 1.2);
      fold([-0.42, 0.75, 0.72], [0, 0.82, 0.86], [0.42, 0.75, 0.72], 0.9);
      c.fillStyle = 'rgba(235,228,214,.55)';
      for (let i = 0; i < 70; i++) {
        const q = at(noise1(i * 1.7, 2) * 0.55, -0.45 - 0.4 * Math.abs(noise1(i * 2.3, 5)), 0.86);
        c.fillRect(q[0], q[1], line * 0.55, line * 1.5);
      }
    },
  });
  g.save();
  const clip = new Path2D();
  clip.ellipse(fc[0], fc[1], fw * 1.02, fh * 1.02, 0, 0, TAU);
  g.save();
  g.clip(clip);
  for (const s of [1, -1]) capEye(p, h, m, s, white);
  g.restore();
  const speak = clamp(Math.max(face.open * 0.95, m.gape ?? 0));
  if (speak > 0.1) {
    const q = at(0, -0.6 - 0.04 * speak, 0.94);
    part(g, oval(q[0], q[1], (0.1 + 0.17 * wide - 0.05 * face.round) * R, 0.2 * speak * R), '#3a0f14', {
      line: line * 0.7,
      soft: 4,
      lit: 0,
    });
  }
  const c = at(0, -0.92 - 0.1 * speak, 0.7),
    cw = 0.35 + wide * 0.65;
  part(
    g,
    curve([
      [c[0] - 0.36 * R * cw, c[1] - 0.1 * R],
      [c[0], c[1] - 0.16 * R],
      [c[0] + 0.36 * R * cw, c[1] - 0.1 * R],
      [c[0] + 0.12 * R, c[1] + 0.26 * R],
      [c[0] - 0.1 * R, c[1] + 0.26 * R],
    ]),
    white,
    { line: line * 0.7, light, soft: 9, lit: 0.2 },
  );
  for (const s of h.yaw > 0 ? [1, -1] : [-1, 1])
    if (Math.cos(h.yaw + 0.5 * s) >= -0.1)
      part(
        g,
        tube([at(0.02 * s, -0.41, 1.13), at(0.3 * s, -0.5, 1.02), at(0.58 * s, -0.68, 0.8)], [0.135 * R, 0.12 * R, 0.03 * R]),
        white,
        { line: line * 0.8, light, soft: 7, lit: 0.3 },
      );
  part(g, tube([at(0, 0.1, 0.96), at(0, -0.1, 1.18), at(0, -0.24, 1.36)], [0.075 * R, 0.125 * R, 0.2 * R]), mixc(skin, '#c25a40', 0.28), {
    line: line * 0.9,
    light,
    soft: R * 0.16,
    rim: R * 0.05,
    dark: 0.55,
    lit: 0.45,
  });
  g.restore();
}

function capEye(p: Pen, h: Ball, m: FaceOf, s: number, white: string) {
  const { g, k, line, face } = p,
    { R, at } = h,
    v = Math.cos(h.yaw + Math.atan2(0.33 * s, 0.93));
  if (v < 0.03) return;
  if (p.look.ghost) {
    deadEye(p, at(0.34 * s, 0.08, 0.92), 0.21 * R * (0.35 + 0.65 * v), R);
    return;
  }
  const big = clamp((m.eye - 0.94) / 0.6),
    [x, y] = at(0.34 * s, 0.08, 0.92),
    ex = 0.235 * R * (0.35 + 0.65 * v),
    ey = 0.197 * R * m.eye * face.lids,
    w = oval(x, y, ex, Math.max(1, ey));
  g.fillStyle = 'rgba(48,20,18,.55)';
  g.beginPath();
  g.ellipse(x, y + R * 0.03, ex * 1.32, ey * 1.4 + 2, 0, 0, TAU);
  g.fill();
  if (ey > R * 0.05) {
    g.fillStyle = '#fbf6e8';
    g.fill(w.path);
    g.save();
    g.clip(w.path);
    const px = x + face.eye[0] * ex * 0.55,
      py = y - face.eye[1] * ey * 0.5;
    g.fillStyle = '#1b0f10';
    g.beginPath();
    g.ellipse(px, py, R * 0.115 * m.pupil * (0.45 + 0.55 * v), R * 0.125 * m.pupil, 0, 0, TAU);
    g.fill();
    if (k > 900) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.3,
          q = 0.62 + 0.2 * Math.abs(noise1(i, 9));
        stroke(
          p,
          [
            [x + Math.cos(a) * ex, y + Math.sin(a) * ey],
            [x + Math.cos(a + 0.18) * ex * 0.85, y + Math.sin(a + 0.18) * ey * 0.85],
            [x + Math.cos(a) * ex * q, y + Math.sin(a) * ey * q],
          ],
          'rgba(196,60,50,.55)',
          0.42,
        );
      }
      g.fillStyle = 'rgba(255,214,140,.95)';
      g.beginPath();
      g.arc(px + (p.light[0] > px ? 1 : -1) * R * 0.03, py + R * 0.018, R * 0.024, 0, TAU);
      g.fill();
      const q = g.createLinearGradient(0, y - ey, 0, y + ey * 0.2);
      q.addColorStop(0, 'rgba(60,24,30,.6)');
      q.addColorStop(1, 'rgba(60,24,30,0)');
      g.fillStyle = q;
      g.fillRect(x - ex, y - ey, ex * 2, ey * 1.3);
    }
    g.restore();
    g.strokeStyle = '#2a1214';
    g.lineWidth = line;
    g.beginPath();
    g.ellipse(x, y, ex, Math.max(1, ey), 0, 0, TAU);
    g.stroke();
    g.lineWidth = line * 1.8;
    g.beginPath();
    g.ellipse(x, y, ex * 1.02, Math.max(1, ey * 1.03), 0, Math.PI * 1.08, TAU - 0.25);
    g.stroke();
  } else
    stroke(
      p,
      [
        [x - ex, y],
        [x, y + R * 0.07],
        [x + ex, y],
      ],
      '#2a1214',
      1.9,
    );
  part(
    g,
    tube(
      [
        at(0.12 * s, 0.33 + m.brow[0], 0.98),
        at(0.34 * s, 0.42 + 0.14 * big + (m.brow[0] + m.brow[1]) * 0.2, 0.93),
        at(0.6 * s, 0.3 + m.brow[1], 0.8),
      ],
      [0.055 * R, 0.085 * R, 0.045 * R],
    ),
    white,
    { line: line * 0.6, light: h.light, soft: 5, lit: 0 },
  );
}

/** A scarf round the neck: two bands that really go round. */
export function scarf(p: Pen, col: Color) {
  const h = ball(p),
    { R } = h,
    { line } = p,
    c = Math.cos(h.yaw),
    s = Math.sin(h.yaw),
    flatHead = !p.look.wears?.includes('monkeycap');
  const wide = flatHead ? 0.72 : 1.02,
    y0 = flatHead ? -1.14 : -1.06;
  const band = (dy: number) => {
    const top: P2[] = [],
      low: P2[] = [];
    for (let i = 0; i <= 8; i++) {
      const v = lerp(-1.5, 1.5, i / 8),
        a = v - h.yaw,
        q = h.at(Math.sin(a) * wide, y0 + dy - 0.12 * Math.cos(a), Math.cos(a) * wide),
        w = lerp(0.17, 0.25, Math.cos(v)) * R * (flatHead ? 0.8 : 1);
      top.push([q[0], q[1] - w]);
      low.unshift([q[0] + 0.01 * R, q[1] + w]);
    }
    return curve([...top, ...low]);
  };
  for (const [dy, q] of [
    [-0.24, 0.84],
    [0, 1],
  ]) {
    const m = band(dy);
    ink(p, m, shade(hex(col as string), q), h.mid, {
      soft: R * 0.24,
      rim: R * 0.06,
      inside: g => {
        g.strokeStyle = 'rgba(40,8,10,.36)';
        g.lineWidth = line * 0.9;
        for (let i = 0; i < 17; i++) {
          const x = lerp(m.box[0], m.box[2], i / 16);
          g.beginPath();
          g.moveTo(x - 0.05 * R, m.box[1]);
          g.quadraticCurveTo(x + 0.08 * R, lerp(m.box[1], m.box[3], 0.5), x + 0.02 * R, m.box[3]);
          g.stroke();
        }
      },
    });
  }
  void c;
  void s;
}
