// Movements of real people. Every recording is a small file in assets/moves: the place of 22 joints, 30 times a second, in millimetres.
// The person in the file looks to the viewer (z +). Walking recordings go to the viewer and repeat without a jump.
// New recordings are made with library/paint/import-move.ts. Where they come from: assets/moves/SOURCE.md
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, StudioError, clamp, didYouMean, lerp, readJson } from '../../src/util.ts';
import { about, add, cross, mid, sub, unit, type V3 } from './kit.ts';

export const JOINTS = [
  'Hips',
  'LowerBack',
  'Spine',
  'Spine1',
  'Neck',
  'Neck1',
  'Head',
  'HeadEnd',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightArm',
  'RightForeArm',
  'RightHand',
  'LeftUpLeg',
  'LeftLeg',
  'LeftFoot',
  'LeftToeBase',
  'RightUpLeg',
  'RightLeg',
  'RightFoot',
  'RightToeBase',
] as const;

export type Joint = (typeof JOINTS)[number];
export type Side = 'Left' | 'Right';

/** A person at one moment: joints in metres, the hips stand over 0. fwd = where the chest looks, side = to the person's left. */
export type Body = Record<Joint, V3> & { fwd: V3; side: V3; /** Sits on the ground with crossed legs. */ crossed?: boolean };

export interface MoveFile {
  title: string;
  source: string;
  fps: number;
  frames: number;
  /** Walking: metres of one round. */ travel?: number;
  /** Happens one time and stays at its end. */ once?: boolean;
  data: string;
}

export interface Move {
  name: string;
  title: string;
  fps: number;
  frames: number;
  seconds: number;
  travel: number;
  once: boolean;
  at: Int16Array;
}

export const MOVES = path.join(ROOT, 'assets', 'moves');
export const listMoves = () =>
  fs
    .readdirSync(MOVES)
    .filter(f => f.endsWith('.json'))
    .map(f => f.slice(0, -5))
    .sort();
const open = new Map<string, Move>();

export function loadMove(name: string): Move {
  let m = open.get(name);
  if (m) return m;
  const file = path.join(MOVES, `${name}.json`);
  if (!fs.existsSync(file))
    throw new StudioError(`There is no recording "${name}".${didYouMean(name, listMoves())} Recordings: ${listMoves().join(', ')}`);
  const f = readJson<MoveFile>(file),
    b = Buffer.from(f.data, 'base64');
  m = {
    name,
    title: f.title,
    fps: f.fps,
    frames: f.frames,
    seconds: f.frames / f.fps,
    travel: f.travel ?? 0,
    once: !!f.once,
    at: new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)),
  };
  open.set(name, m);
  return m;
}

export interface Build {
  /** Where the person looks, in degrees: 0 = to the viewer, 90 = to the right side of the picture, -90 = left, 180 = away. */ turn?: number;
  /** Height and width against the person in the recording (1.75 m). */ tall?: number;
  wide?: number;
  /** How far the back is bent forward (old people). */ bend?: number;
  /** Left and right changed. */ mirror?: boolean;
}

/** Everything over the middle of the back. */
export const UPPER: Joint[] = [
  'Spine1',
  'Neck',
  'Neck1',
  'Head',
  'HeadEnd',
  'LeftArm',
  'LeftForeArm',
  'LeftHand',
  'RightArm',
  'RightForeArm',
  'RightHand',
];

/** One moment of a recording. The seconds go round and round; a movement that happens once stays at its end. */
export function bodyAt(m: Move, seconds: number, o: Build = {}): Body {
  const f = m.once ? clamp(seconds * m.fps, 0, m.frames - 1) : (((seconds * m.fps) % m.frames) + m.frames) % m.frames,
    i = Math.floor(f),
    k = f - i;
  const n = JOINTS.length * 3,
    j = m.once ? Math.min(i + 1, m.frames - 1) : (i + 1) % m.frames,
    seam = j < i ? m.travel * 1000 : 0;
  const get = (q: number, c: number) => lerp(m.at[i * n + q * 3 + c], m.at[j * n + q * 3 + c] + (c === 2 ? seam : 0), k) / 1000;
  const tall = o.tall ?? 0.92,
    wide = o.wide ?? 0.95,
    a = ((o.turn ?? 0) * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    hx = get(0, 0),
    hz = get(0, 2),
    out = {} as Body;
  JOINTS.forEach((name, q) => {
    const x = (get(q, 0) - hx) * wide * (o.mirror ? -1 : 1),
      y = get(q, 1) * tall,
      z = (get(q, 2) - hz) * wide;
    const to = (o.mirror ? name.replace(/^Left|^Right/, w => (w === 'Left' ? 'Right' : 'Left')) : name) as Joint;
    out[to] = [x * c + z * s, y, -x * s + z * c];
  });
  settle(out);
  if (o.bend) {
    const lean = (names: Joint[], from: Joint, angle: number) => {
      const p = out[from];
      for (const x of names) out[x] = add(p, about(sub(out[x], p), out.side, angle));
    };
    lean(['Spine', ...UPPER], 'LowerBack', o.bend * 0.45);
    lean(UPPER.slice(1), 'Spine1', o.bend * 0.55);
    lean(['Neck1', 'Head', 'HeadEnd'], 'Neck', -o.bend * 0.55);
  }
  const low = Math.min(out.LeftToeBase[1], out.RightToeBase[1], out.LeftFoot[1] - 0.05, out.RightFoot[1] - 0.05);
  for (const x of JOINTS) out[x][1] -= low - 0.012;
  return out;
}

const looksTo = new Map<string, number>();

/** Where the chest looks on the average in a recording, in degrees: 0 = straight on, 90 = to the right side of the picture. */
export function facing(m: Move): number {
  const had = looksTo.get(m.name);
  if (had !== undefined) return had;
  let sum = 0;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const b = bodyAt(m, (i / n) * m.seconds);
    sum += (Math.atan2(b.fwd[0], b.fwd[2]) * 180) / Math.PI;
  }
  looksTo.set(m.name, sum / n);
  return sum / n;
}

/** The same as bodyAt, but the viewer sees the open side: a recording in which somebody turns away from us is taken as in a mirror. */
export function openBody(m: Move, seconds: number, o: Build = {}): Body {
  const a = facing(m),
    turn = o.turn ?? 0,
    mirror = Math.abs(a) > 12 && a * turn > 0;
  // Who stands and speaks to the side the whole time is turned back. Who walks sideways keeps it, because the feet must go along the way.
  const back = Math.abs(a) > 40 && !m.travel && !m.once ? (mirror ? -a : a) : 0;
  return bodyAt(m, seconds, { ...o, mirror, turn: turn - back });
}

/** Works out where the chest looks, from the shoulders. */
function settle(b: Body) {
  const l = sub(b.LeftArm, b.RightArm);
  b.side = unit([l[0], 0, l[2]]);
  b.fwd = unit(cross(b.side, [0, 1, 0]));
}

/** The second of a walking recording at which the person has gone so many metres. So a foot never slides, however fast the walk is. */
export function stepAt(m: Move, metres: number): number {
  const round = m.travel || 1,
    n = JOINTS.length * 3,
    d = (((metres % round) + round) % round) * 1000,
    z = (i: number) => m.at[i * n + 2] - m.at[2];
  let a = 0,
    b = m.frames;
  while (b - a > 1) {
    const c = (a + b) >> 1;
    if (z(c) <= d) a = c;
    else b = c;
  }
  const from = z(a),
    to = b < m.frames ? z(b) : m.travel * 1000;
  return (Math.floor(metres / round) * m.frames + a + (to > from ? clamp((d - from) / (to - from)) : 0)) / m.fps;
}

const touches = new Map<string, { side: Side; at: number }[]>();

/** Where the feet come down in a walking recording, in metres of one round. The sound of the steps needs it. */
export function contacts(m: Move): { side: Side; at: number }[] {
  const had = touches.get(m.name);
  if (had) return had;
  const n = JOINTS.length * 3,
    slow = (0.45 * m.travel * 1000) / m.frames,
    out: { side: Side; at: number }[] = [];
  for (const side of ['Left', 'Right'] as Side[]) {
    const c = JOINTS.indexOf(`${side}Foot`) * 3 + 2,
      z = (i: number) => m.at[((i + m.frames) % m.frames) * n + c] + Math.floor(i / m.frames) * m.travel * 1000,
      flies = (i: number) => z(i + 1) - z(i) > slow;
    const mine: number[] = [];
    for (let i = 0; i < m.frames; i++) if (flies(i - 1) && !flies(i)) mine.push((m.at[i * n + 2] - m.at[2]) / 1000);
    // a foot that shakes a little on the ground is still one step (the recording goes round, so its end is next to its beginning)
    const apart = (a: number, b: number) => {
      const d = Math.abs(a - b);
      return Math.min(d, m.travel - d);
    };
    for (const at of mine) if (!out.some(q => q.side === side && apart(q.at, at) < 0.46 * m.travel)) out.push({ side, at });
  }
  out.sort((a, b) => a.at - b.at);
  touches.set(m.name, out);
  return out;
}

/** Between two moments of two recordings. */
export function blend(a: Body, b: Body, k: number): Body {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const out = {} as Body;
  for (const x of JOINTS) out[x] = mid(a[x], b[x], k);
  out.fwd = unit(mid(a.fwd, b.fwd, k));
  out.side = unit(mid(a.side, b.side, k));
  out.crossed = k > 0.5 ? b.crossed : a.crossed;
  return out;
}

/** A copy that can be changed. */
export const copy = (b: Body): Body => {
  const o = {} as Body;
  for (const x of JOINTS) o[x] = [...b[x]];
  o.fwd = [...b.fwd];
  o.side = [...b.side];
  o.crossed = b.crossed;
  return o;
};

/** Lets somebody who sits on a chair sit on the ground with crossed legs: at work, at a meal, for a story. The upper half keeps its movement. */
export function crossLegs(b: Body, size: number, turn: number): Body {
  const a = (turn * Math.PI) / 180,
    left: V3 = [Math.cos(a), 0, -Math.sin(a)],
    front: V3 = [Math.sin(a), 0, Math.cos(a)],
    down = b.Hips[1] - 0.12 * size,
    [x, , z] = b.Hips;
  const at = (out: number, forward: number, up: number): V3 => add(add([x, up * size, z], left, out * size), front, forward * size);
  for (const j of ['Hips', 'LowerBack', 'Spine', ...UPPER] as Joint[]) b[j] = [b[j][0], b[j][1] - down, b[j][2]];
  // the left shin lies over the right one, every foot comes out under the other knee
  b.LeftUpLeg = at(0.09, 0.03, 0.12);
  b.LeftLeg = at(0.35, 0.24, 0.13);
  b.LeftFoot = at(-0.1, 0.37, 0.085);
  b.LeftToeBase = at(-0.21, 0.36, 0.05);
  b.RightUpLeg = at(-0.09, 0.03, 0.12);
  b.RightLeg = at(-0.35, 0.24, 0.13);
  b.RightFoot = at(0.12, 0.27, 0.06);
  b.RightToeBase = at(0.24, 0.29, 0.04);
  // no hand goes through the lap
  for (const s of ['Left', 'Right'] as Side[]) {
    const h = b[`${s}Hand`];
    if (h[1] < 0.24 * size) hand(b, s, at(s === 'Left' ? 0.2 : -0.2, 0.3, 0.22));
  }
  b.crossed = true;
  return b;
}

/** The elbow (or knee) between two points when both bones have a fixed length. pole = the side to which the joint goes. */
export function reach(from: V3, to: V3, upper: number, lower: number, pole: V3): { joint: V3; end: V3 } {
  let d = sub(to, from),
    l = Math.hypot(...d);
  const most = (upper + lower) * 0.985;
  if (l > most) {
    to = add(from, unit(d), most);
    d = sub(to, from);
    l = most;
  }
  l = Math.max(l, Math.abs(upper - lower) + 0.02);
  const n = unit(d),
    x = (upper * upper - lower * lower + l * l) / (2 * l),
    y = Math.sqrt(Math.max(0, upper * upper - x * x));
  const q = unit(
    sub(pole, [
      n[0] * (pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2]),
      n[1] * (pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2]),
      n[2] * (pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2]),
    ]),
  );
  return { joint: add(add(from, n, x), q, y), end: to };
}

/** Puts one hand to a point; the elbow follows. k = how much of it (0 = the recording, 1 = the point). */
export function hand(b: Body, side: Side, to: V3, k = 1, pole?: V3) {
  if (k <= 0) return;
  const S = b[`${side}Arm`],
    s = side === 'Left' ? 1 : -1;
  const up = Math.max(0.2, Math.hypot(...sub(b[`${side}ForeArm`], S))),
    low = Math.max(0.2, Math.hypot(...sub(b[`${side}Hand`], b[`${side}ForeArm`])));
  const goal = mid(b[`${side}Hand`], to, k),
    r = reach(S, goal, up, low, pole ?? add(add([0, -1, 0], b.fwd, -0.4), b.side, 0.45 * s));
  b[`${side}ForeArm`] = r.joint;
  b[`${side}Hand`] = r.end;
}
