// What everybody needs who draws a person: the paper, the joints, the light. And how a person of the channel looks.
import type { Ctx } from '../../src/draw.ts';
import { lerp } from '../../src/util.ts';
import { dot, part, type Color, type P2, type PartLook, type Shape, type V3 } from './kit.ts';
import type { Body } from './moves.ts';

/** How a person of the channel looks. The words are the same as in the other drawings with a box. */
export interface Look {
  name?: string;
  sex?: 'm' | 'f';
  age?: 'child' | 'young' | 'adult' | 'old';
  build?: 'thin' | 'normal' | 'big';
  skin?: string;
  hair?: string;
  hairColor?: string;
  beard?: string;
  outfit?: string;
  colors?: string[];
  wears?: string[];
  print?: string;
  /** Which face: a name of comic/faces.ts. Without it every name of the cast gets its own. */ face?: string;
  /** Size of the nose and width of the jaw, 1 = normal. */ nose?: number;
  jaw?: number;
  /** The dead: raw grey clay with cracks, no paint. */ ghost?: boolean;
  /** Drawn by comic/index.ts: real proportions, calm poses set by hand ("people": "comic" in box/channel.json). */ comic?: boolean;
}

export const MOODS = [
  'calm',
  'happy',
  'laugh',
  'sad',
  'worried',
  'angry',
  'shock',
  'sly',
  'cry',
  'sleep',
  'scared',
  'stare',
  'grin',
  'dream',
] as const;

export type Mood = (typeof MOODS)[number];

/** What the face does at a moment. */
export interface Face {
  mood: Mood;
  /** The mood before, and how far the new one has come (0 to 1). */ was?: Mood;
  come?: number;
  /** The head against the chest in degrees: to the side, down (+) or up (-), and leaning over. */ yaw: number;
  pitch: number;
  tilt?: number;
  /** Where the eyes look: -1 to 1 to the right, -1 to 1 up. */ eye: P2;
  /** 1 = eyes open, 0 = shut. */ lids: number;
  /** Brows up while speaking or listening, 0 to 1. */ brows?: number;
  /** The mouth while speaking. */ open: number;
  round: number;
}

export interface Pen {
  g: Ctx;
  /** From metres to the paper. */ P: (p: V3) => P2;
  /** Points on the paper for one metre. */ k: number;
  line: number;
  /** Only a shadow: everything in this colour. */ flat?: string;
  /** The lamp on the paper. */ light: P2;
  b: Body;
  look: Look;
  face: Face;
  t: number;
  /** 1 = looks to the right side of the paper, -1 = to the left. */ dir: 1 | -1;
  /** Size of the person: 1 = a grown man, a child has about 0.65. */ size: number;
  /** How much larger the head is than on a real person: only for dolls. */ head?: number;
}

/** Direction from a point to the lamp. */
export function toLight(p: Pen, at: P2 | V3): P2 {
  const [x, y] = at.length === 2 ? at : p.P(at as V3),
    d: P2 = [p.light[0] - x, p.light[1] - y],
    l = Math.hypot(d[0], d[1]) || 1;
  return [d[0] / l, d[1] / l];
}

/** Draws one part of a person with the light of this moment. */
export function ink(p: Pen, s: Shape, col: Color, at: P2 | V3, o: PartLook = {}) {
  part(p.g, s, col, {
    flat: p.flat,
    line: p.line,
    light: toLight(p, at),
    soft: p.k * 0.055,
    rim: p.k * 0.016,
    dark: 0.66,
    lit: 0.42,
    ...o,
  });
}

/** Half the width on the paper of a round body part. n = direction on the paper, a = half width of the body, d = half depth. */
export function half(p: Pen, n: P2, a: number, d: number, up: V3 = [0, 1, 0]): number {
  const f = p.b.fwd,
    along = dot(f, up),
    depth: V3 = [f[0] - up[0] * along, f[1] - up[1] * along, f[2] - up[2] * along],
    l = Math.hypot(...depth) || 1,
    m: V3 = [n[0], -n[1], 0];
  return p.k * Math.hypot(a * dot(p.b.side, m), (d * dot(depth, m)) / l);
}

/** A line of the brush pen, for folds, wrinkles and seams. */
export function stroke(p: Pen, pts: P2[], col: string, w = 1) {
  const g = p.g;
  g.strokeStyle = col;
  g.lineWidth = p.line * w;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(...pts[0]);
  if (pts.length === 3) g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
  else for (const q of pts.slice(1)) g.lineTo(...q);
  g.stroke();
}

export const between = (a: P2, b: P2, k: number): P2 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
