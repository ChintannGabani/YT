// How the comic people stand, sit and use their hands. Every pose is set by hand: one hand does something, the other one rests.
// (Recordings of real people swing both arms all the time. On a drawn person that looks like rubber, so this look does not use them.)
//
// Own measures of a person, in metres for size 1: out = away from the middle of the body on the side of this arm, up = over the hips, front = before the chest.
// "far" is the arm on the side to which the person looks, "near" the one next to us. So nothing changes when somebody turns round.
import { clamp, lerp, noise1, smooth } from '../../../src/util.ts';
import type { V3 } from '../kit.ts';
import { reach, type Body, type Side } from '../moves.ts';
import type { Look, Mood } from '../pen.ts';
import type { HandKind } from './hands.ts';

export interface Arm {
  /** Where the wrist is. */ to: V3;
  /** To which side the elbow goes. */ pole: V3;
  hand: HandKind;
  /** Where the fingers point, and where the thumb lies. */ aim: V3;
  thumb: V3;
  /** The hand is behind the back. */ behind?: boolean;
  /** Drawn over the face. */ over?: boolean;
}

export interface Pose {
  near: Arm;
  far: Arm;
  /** Degrees to the front, and to the side of the look. */ lean?: number;
  side?: number;
  /** Shoulders up, in metres. */ shrug?: number;
  /** The head: down +, over to the side. */ pitch?: number;
  tilt?: number;
  legs?: 'stand' | 'sit' | 'kneel';
  /** How far down the body is, 0 to 1. Only on the way between sitting and standing. */ low?: number;
  /** 0 = on a seat, 1 = on the knees. */ knees?: number;
  mood?: Mood;
  /** Which hand holds a thing. */ holds?: 'near' | 'far';
  /** Which arm speaks along: it moves a little with the words. */ speaks?: 'near' | 'far' | 'both';
}

const arm = (to: V3, hand: HandKind, aim: V3, thumb: V3, pole: V3 = [0.6, -1, -0.35], more: Partial<Arm> = {}): Arm => ({ to, hand, aim, thumb, pole, ...more });

const REST = arm([0.212, -0.085, 0.035], 'rest', [-0.03, -1, 0.1], [-0.35, 0, 1], [0.35, 0, -1]),
  BACK = arm([0.02, 0.06, -0.13], 'none', [-1, 0, 0], [0, 1, 0], [1, 0, -0.5], { behind: true }),
  /** The open hand before the partner: "look", "you see", "tell me". */
  OPEN = arm([0.345, 0.17, 0.21], 'palm', [0.85, 0.42, 0.3], [-0.5, 1, 0], [0.35, -1, -0.45]),
  BELLY = (u = 0.02): Arm => arm([0.035, u, 0.185], 'flat', [-1, -0.22, 0.05], [0, 1, 0], [1, -0.25, -0.2]);

export const POSES: Record<string, Pose> = {
  stand: { near: REST, far: REST },
  /** Both hands lie on each other before the belly. */
  wait: { near: BELLY(0.03), far: BELLY(0.0) },
  /** Hands behind the back: an old man, a policeman who listens. */
  behind: { near: BACK, far: BACK, lean: -1 },
  talk: { near: REST, far: OPEN, speaks: 'far' },
  explain: { near: BACK, far: { ...OPEN, to: [0.335, 0.2, 0.22] }, speaks: 'far' },
  /** "Me? Never." One hand on the own chest. */
  swear: { near: arm([0.055, 0.305, 0.165], 'flat', [-0.8, 0.42, 0.1], [0, 1, 0.1], [1, -0.55, 0]), far: REST, speaks: 'near' },
  stop: { near: REST, far: arm([0.3, 0.33, 0.25], 'stop', [0.12, 1, 0.12], [-1, 0.1, 0], [0.7, -1, -0.2]), speaks: 'far' },
  shrug: { near: arm([0.37, 0.19, 0.06], 'palm', [1, 0.35, 0], [0, 1, 0], [0.3, -1, -0.3]), far: arm([0.36, 0.19, 0.12], 'palm', [0.9, 0.35, 0.2], [0, 1, 0], [0.3, -1, -0.3]), shrug: 0.026, tilt: 5 },
  point: { near: REST, far: arm([0.43, 0.37, 0.27], 'point', [0.92, 0.04, 0.35], [0, 1, 0], [0.4, -1, -0.3]) },
  /** Folded hands before the chest. */
  pray: { near: arm([0.034, 0.235, 0.2], 'join', [-0.06, 1, 0.16], [0, 0.2, -1], [0.8, -1, -0.1]), far: arm([0.034, 0.235, 0.2], 'join', [-0.06, 1, 0.16], [0, 0.2, -1], [0.8, -1, -0.1]), pitch: 4 },
  gasp: { near: arm([0.04, 0.32, 0.17], 'flat', [-0.72, 0.6, 0.1], [0, 1, 0.1], [1, -0.55, 0]), far: REST, lean: -2, shrug: 0.012 },
  think: { near: arm([0.045, 0.49, 0.185], 'fist', [-0.25, 1, 0.1], [-1, 0.4, 0], [0.7, -1, 0.2], { over: true }), far: BACK, pitch: 3 },
  hips: { near: arm([0.165, 0.035, 0.045], 'fist', [-0.6, -0.55, 0.4], [0, 1, 0.2], [1, 0.1, -0.35]), far: REST },
  salute: { near: arm([0.25, 0.625, 0.1], 'flat', [-0.66, 0.68, 0.1], [0, -0.6, 1], [1, -0.35, 0.1], { over: true }), far: REST },
  /** Holds something before the chest and looks at it. */
  read: { near: REST, far: arm([0.1, 0.24, 0.18], 'hold', [-0.3, 0.95, 0.2], [-1, 0.3, 0], [1, -0.7, 0]), holds: 'far', pitch: 9 },
  /** Holds something to the side, so that everybody sees it. */
  show: { near: REST, far: arm([0.32, 0.26, 0.2], 'hold', [0.35, 0.9, 0.2], [-1, 0.3, 0], [0.5, -1, -0.3]), holds: 'far' },
  /** Wipes a tear. */
  cry: { near: arm([0.075, 0.525, 0.15], 'rest', [-0.35, 1, 0.1], [-1, 0.2, 0], [0.7, -1, 0.2], { over: true }), far: { ...BELLY(0.04) }, pitch: 9, mood: 'cry' },
  afraid: { near: arm([0.05, 0.3, 0.17], 'fist', [-0.6, 0.8, 0.1], [-0.3, 1, 0], [1, -0.6, 0]), far: arm([0.02, 0.1, 0.185], 'flat', [-1, 0.12, 0.05], [0, 1, 0], [1, -0.4, -0.2]), lean: -3, shrug: 0.016, mood: 'scared' },
  sit: { near: { ...BELLY(0.035), to: [0.05, 0.035, 0.24] }, far: { ...BELLY(0.005), to: [0.05, 0.01, 0.23] }, legs: 'sit' },
  kneel: { near: { ...BELLY(0.035), to: [0.05, 0.035, 0.24] }, far: arm([0.16, 0.0, 0.36], 'hold', [0.35, -0.5, 0.6], [-1, 0.3, 0]), holds: 'far', legs: 'kneel', lean: 9, pitch: 10 },
};

/** The names of the old acts stay usable. Every one becomes a calm pose. */
const SAME: Record<string, string> = {
  tell: 'talk', argue: 'swear', comfort: 'talk', look: 'stand', listen: 'behind', fold: 'behind', pick: 'kneel', still: 'stand', nod: 'stand', 'sit-talk': 'sit', floor: 'kneel', 'floor-talk': 'kneel', shiver: 'afraid', wave: 'stop', come: 'talk', cheer: 'stand', write: 'read', eat: 'read', drink: 'read', walk: 'stand', lift: 'show',
};
/** Is there a pose for this act? The others only stand. */
export const hasPose = (act: string) => !!POSES[act] || !!SAME[act];
export const poseName = (act: string) => (POSES[act] ? act : (SAME[act] ?? 'stand'));

const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mixArm = (a: Arm, b: Arm, k: number): Arm => ({ ...(k < 0.5 ? a : b), to: mix(a.to, b.to, k), pole: mix(a.pole, b.pole, k), aim: mix(a.aim, b.aim, k), thumb: k < 0.5 ? a.thumb : b.thumb });

const lowOf = (p: Pose) => p.low ?? ((p.legs ?? 'stand') === 'stand' ? 0 : 1);
/** Who stands takes the way down of the other pose. */
const kneesOf = (p: Pose, other: Pose): number => p.knees ?? (p.legs === 'kneel' ? 1 : p.legs === 'sit' ? 0 : other.legs === 'kneel' ? 1 : 0);

export function mixPose(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const n = (x?: number, y?: number) => lerp(x ?? 0, y ?? 0, k);
  return { ...(k < 0.5 ? a : b), near: mixArm(a.near, b.near, k), far: mixArm(a.far, b.far, k), lean: n(a.lean, b.lean), side: n(a.side, b.side), shrug: n(a.shrug, b.shrug), low: n(lowOf(a), lowOf(b)), knees: n(kneesOf(a, b), kneesOf(b, a)), pitch: n(a.pitch, b.pitch), tilt: n(a.tilt, b.tilt) };
}

/** Lengths of a body, in metres for size 1. */
export interface Frame {
  hips: number;
  neck: number;
  eyes: number;
  shoulder: number;
  shoulderUp: number;
  upper: number;
  lower: number;
  woman: boolean;
}

export function frameOf(l: Look): Frame {
  const woman = l.sex === 'f',
    big = l.build === 'big' ? 1.07 : l.build === 'thin' ? 0.95 : 1;
  return { hips: 0.9, neck: 0.53, eyes: 0.688, shoulder: (woman ? 0.15 : 0.176) * big, shoulderUp: 0.43, upper: 0.285, lower: 0.25, woman };
}

/** Everything that the drawing needs besides the joints. */
export interface Comic {
  pose: Pose;
  frame: Frame;
  size: number;
  /** Where the chest looks, in radians. */ yaw: number;
  back: boolean;
  /** 1 = looks to the right side of the paper. */ dir: 1 | -1;
  /** From own measures (to the person's left, up from the hips, to the front) to metres of the room. */ at: (left: number, up: number, front: number) => V3;
  near: Side;
  far: Side;
  /** How far a walk has come: 0 to 1 for two steps, and how much the person walks. */ step: number;
  walks: number;
}

export const comicOf = (b: Body): Comic => (b as Body & { comic: Comic }).comic;

export interface Moment {
  look: Look;
  size: number;
  /** Degrees: 0 = to us, + = to the right side of the paper. */ turn: number;
  /** Seconds of the film, a number of the person, how much they speak now (0 to 1). */ T: number;
  seed: number;
  talk: number;
  metres: number;
  walks: number;
  /** Height of the seat in metres. */ seat?: number;
}

/** Nobody is drawn further to the side than this: so both shoulders and both eyes stay in the picture. */
export const MOST = 26;
/** Who sits turns only a little: the lap is drawn from the front. The head may go further. */
export const MOST_SEATED = 14;

export function comicBody(pose: Pose, m: Moment): Body {
  const { size, T, seed } = m,
    f = frameOf(m.look),
    back = Math.abs(m.turn) > 110,
    most = (pose.legs ?? 'stand') === 'stand' ? MOST : MOST_SEATED,
    turn = back ? 180 : clamp(m.turn, -most, most),
    yaw = back ? Math.PI : turn / 57.3,
    dir: 1 | -1 = (back ? Math.sin(m.turn / 57.3) : turn) >= -0.5 ? 1 : -1,
    near: Side = (dir > 0) !== back ? 'Right' : 'Left',
    far: Side = near === 'Right' ? 'Left' : 'Right',
    legs = pose.legs ?? 'stand',
    step = (m.metres / (1.18 * size)) % 1,
    ph = step * Math.PI * 2,
    breath = Math.sin(T * 1.55 + seed) * 0.0028,
    sway = noise1(T * 0.22, seed + 20) * 0.9,
    lean = ((pose.lean ?? 0) + (m.walks ? 2.5 * m.walks : 0) + noise1(T * 0.3, seed + 21) * 0.5) / 57.3,
    side = (((pose.side ?? 0) * dir + sway) * (legs === 'stand' ? 1 : 0.5)) / 57.3,
    up = f.hips * size - 0.012 * size * m.walks * Math.abs(Math.cos(ph)),
    down = lerp((m.seat ?? 0.5) + 0.05 * size, 0.33 * size, kneesOf(pose, pose)),
    high = lerp(up, down, lowOf(pose));
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cl = Math.cos(lean),
    sl = Math.sin(lean);
  const at = (l: number, u: number, fr: number): V3 => {
    const U = u > 0 ? u * cl - fr * sl : u,
      F = u > 0 ? fr * cl + u * sl : fr,
      x = (l * cy + F * sy) * size,
      z = (F * cy - l * sy) * size;
    return [x + (u > 0 ? Math.sin(side) * U * size : 0), high + U * size, z];
  };
  const b = { fwd: [sy, 0, cy] as V3, side: [cy, 0, -sy] as V3 } as Body & { comic: Comic };
  b.Hips = at(0, 0, 0);
  b.LowerBack = at(0, 0.12, 0);
  b.Spine = at(0, 0.22, 0);
  b.Spine1 = at(0, 0.36, 0);
  b.Neck = at(0, f.neck + breath, 0);
  b.Neck1 = at(0, f.neck + 0.06 + breath, 0.01);
  const eyes = at(0, f.eyes + breath, 0.025);
  b.Head = [eyes[0], eyes[1] - 0.045 * size, eyes[2]];
  b.HeadEnd = [eyes[0], eyes[1] + 0.13 * size, eyes[2]];
  // ---- arms
  for (const s of ['Left', 'Right'] as Side[]) {
    const own = s === near ? pose.near : pose.far,
      o = s === 'Left' ? 1 : -1,
      slim = 0.176 - f.shoulder,
      lift = (pose.shrug ?? 0) + breath,
      beat = pose.speaks && (pose.speaks === 'both' || (pose.speaks === 'near') === (s === near)) ? m.talk : 0,
      swing = m.walks * (own.to[1] < 0 ? 0.13 : 0.02) * Math.sin(ph) * (s === 'Left' ? -1 : 1),
      calm = own.hand === 'rest' ? 0.4 : 1;
    // the hand moves softly with the words, never fast and never far
    const to: V3 = [
      own.to[0] - (own.hand === 'join' ? 0 : slim * 0.7) + beat * 0.012 * noise1(T * 1.1, seed + 3) + 0.003 * calm * noise1(T * 0.5, seed + 7),
      own.to[1] + breath + beat * 0.03 * noise1(T * 1.35, seed + 5) + 0.004 * calm * noise1(T * 0.45, seed + 9) + Math.abs(swing) * 0.12,
      own.to[2] + swing + beat * 0.02 * noise1(T * 1.0, seed + 6),
    ];
    const S = at(o * f.shoulder, f.shoulderUp + lift, 0),
      W = at(o * to[0], to[1], to[2]),
      P = at(o * own.pole[0], own.pole[1], own.pole[2]),
      O = at(0, 0, 0),
      r = reach(S, W, f.upper * size, f.lower * size, [P[0] - O[0], P[1] - O[1], P[2] - O[2]]);
    b[`${s}Arm`] = S;
    b[`${s}ForeArm`] = r.joint;
    b[`${s}Hand`] = r.end;
  }
  // ---- legs
  const floor = -high / size;
  for (const s of ['Left', 'Right'] as Side[]) {
    const o = s === 'Left' ? 1 : -1,
      H = at(o * 0.088, legs === 'stand' ? -0.02 : 0, 0),
      sw = Math.sin(ph) * o,
      up = Math.max(0, Math.cos(ph) * o);
    b[`${s}UpLeg`] = H;
    if (legs === 'stand') {
      const A = at(o * lerp(0.1, 0.075, m.walks), floor + 0.085 + 0.09 * up * m.walks, 0.24 * sw * m.walks + (s === near ? -0.01 : 0.02)),
        K = reach(H, A, 0.41 * size, 0.405 * size, [sy + 0.12 * o * cy, 0, cy]);
      b[`${s}Leg`] = K.joint;
      b[`${s}Foot`] = K.end;
    } else {
      const reachOut = legs === 'sit' ? 0.4 : 0.3;
      b[`${s}Leg`] = at(o * (f.woman ? 0.12 : 0.15), f.woman ? 0.0 : legs === 'sit' ? -0.115 : -0.02, reachOut); // trousers show both legs: the knees are a little lower than the lap
      b[`${s}Foot`] = at(o * 0.1, floor + 0.07, legs === 'sit' ? 0.4 : 0.05);
    }
    const F = b[`${s}Foot`];
    b[`${s}ToeBase`] = [F[0] + (sy * 0.13 + o * 0.05 * cy) * size, F[1] - 0.05 * size, F[2] + 0.13 * cy * size];
  }
  b.comic = { pose, frame: f, size, yaw, back, dir, at, near, far, step, walks: m.walks };
  return b;
}

/** Soft step from one pose to the next. */
export const CHANGE = 0.5;
export const changing = (since: number) => smooth(since / CHANGE);
