// How the comic people walk and run. Nothing is recorded: every moment of a step is worked out, as an animator draws it.
//
// Walk:  the heel comes down, the foot rolls flat, the body goes over it, the heel comes up, the toes push off, the leg swings through.
// Run:   short time on the ground, a moment in the air, the heel flies up behind, the knee comes high, the body leans, the elbows are bent.
// The rule that matters most: a foot on the ground stays where it is. So the way of a foot under the body is exactly the way of the body over it.
//
// All measures are for a person of size 1, in metres: x = to the front, y = up from the floor.
import { clamp, lerp, smooth } from '../../../src/util.ts';

/** What somebody does with the legs now. Comes from the walk of the map or of a near scene. */
export interface Steps {
  /** 0 to 1 for two steps. 0 = the left heel comes down, 0.5 = the right one. */ phase: number;
  /** Metres for two steps on the ground. */ stride: number;
  run: boolean;
  /** Where the walk goes on the paper, in degrees: 0 = to us, 90 = to the right, 180 = away. */ way: number;
  /** How much the person walks: 0 = stands, 1 = walks. */ much: number;
  /** Looked at from above (map): how much lower on the paper one metre to the front is. */ down?: number;
  manner?: Manner;
  /** A sari or a long skirt: the heels do not fly up. */ skirt?: boolean;
}
export type Manner = 'normal' | 'old' | 'careful' | 'tired';

/** How long a step is, how much the arms swing (1 = usual), degrees to the front. */
const MANNERS: Record<Manner, { step: number; arms: number; lean: number; lift: number }> = {
  normal: { step: 1, arms: 1, lean: 2.5, lift: 1 },
  old: { step: 0.72, arms: 0.55, lean: 7, lift: 0.6 },
  tired: { step: 0.82, arms: 0.6, lean: 6, lift: 0.7 },
  careful: { step: 0.7, arms: 0.35, lean: 5, lift: 1.5 },
};

/** Ankle, heel and ball of the foot. */
const ANKLE = 0.085,
  HEEL = 0.055,
  BALL = 0.115,
  TOES = 0.06,
  LEG = 0.815 * 0.985;
/** Part of the time in which one foot is on the ground. */
export const GROUND = { walk: 0.62, run: 0.36 };
/** From here on nobody walks any more: it becomes a run (metres in a second, for size 1). */
export const FASTEST_WALK = 2.3;

/** Metres for two steps at this speed. Long and quiet, not short and quick. */
export function strideFor(speed: number, size: number, o: { run?: boolean; manner?: Manner; skirt?: boolean } = {}): number {
  const v = speed / size,
    l = o.run ? clamp(0.95 + 0.42 * v, 1.25, 2.7) : clamp(1.2 * Math.sqrt(Math.max(0.1, v) / 1.1), 0.55, 1.68);
  return l * size * MANNERS[o.manner ?? 'normal'].step * (o.skirt ? 0.86 : 1);
}

/** Between two places everybody makes whole steps: the walk begins and ends with both feet next to each other. */
export function wholeSteps(metres: number, stride: number): { stride: number; steps: number } {
  const steps = Math.max(1, Math.round(metres / (stride / 2)));
  return { stride: (metres / steps) * 2, steps };
}
/** Here one foot passes the other one: a walk begins and ends with it. */
export const PASSING = { walk: GROUND.walk / 2, run: GROUND.run / 2 };
export const phaseAt = (metres: number, stride: number, run: boolean) => (((PASSING[run ? 'run' : 'walk'] + metres / stride) % 1) + 1) % 1;
/** The metres at which a foot comes down, for the sound of the steps. */
export function footfalls(metres: number, stride: number, run: boolean): number[] {
  const out: number[] = [],
    first = 0.5 - PASSING[run ? 'run' : 'walk'];
  for (let m = first * stride; m < metres - 0.02; m += stride / 2) out.push(m);
  return out;
}

type Keys = [number, number][];
/** Softly from key to key. */
function at(keys: Keys, u: number): number {
  for (let i = 1; i < keys.length; i++) if (u <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
}

export interface FootNow {
  x: number;
  y: number;
  /** Radians: + = the toes are up, - = the heel is up. */ pitch: number;
  /** Radians of the toes alone: they stay flat while the heel comes up. */ toes: number;
  /** The foot carries the body. */ ground: boolean;
}

// the angle of the foot, in degrees, from one heel strike to the next
const WALK_PITCH: Keys = [[0, 20], [0.1, 0], [0.36, 0], [0.62, -52], [0.7, -50], [0.86, 4], [1, 20]],
  RUN_PITCH: Keys = [[0, 7], [0.06, 0], [0.19, 0], [0.36, -58], [0.52, -88], [0.78, -22], [0.94, 9], [1, 7]];

/** The foot when it is on the ground. */
function planted(u: number, stride: number, run: boolean): FootNow {
  const D = run ? GROUND.run : GROUND.walk,
    first = (stride * D - 0.084) / 2 - (run ? 0.05 : 0),
    flat = first - stride * u,
    a = (at(run ? RUN_PITCH : WALK_PITCH, u) * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a);
  return a >= 0
    ? { x: flat - HEEL + HEEL * c - ANKLE * s, y: HEEL * s + ANKLE * c, pitch: a, toes: a, ground: true }
    : { x: flat + BALL - BALL * c - ANKLE * s, y: -BALL * s + ANKLE * c, pitch: a, toes: 0, ground: true };
}

/** One foot at a moment. u = 0 to 1 from heel strike to heel strike. */
export function footAt(u: number, stride: number, run: boolean, lift = 1): FootNow {
  u = ((u % 1) + 1) % 1;
  const D = run ? GROUND.run : GROUND.walk;
  if (u <= D) return planted(u, stride, run);
  const a = planted(D, stride, run),
    b = planted(0, stride, run),
    q = (u - D) / (1 - D),
    // the foot leaves softly and comes back softly to the speed of the ground
    v = -stride * (1 - D),
    h = (x0: number, x1: number, v0: number, v1: number) => (2 * q ** 3 - 3 * q * q + 1) * x0 + (q ** 3 - 2 * q * q + q) * v0 + (-2 * q ** 3 + 3 * q * q) * x1 + (q ** 3 - q * q) * v1;
  const pitch = (at(run ? RUN_PITCH : WALK_PITCH, u) * Math.PI) / 180,
    x = h(a.x, b.x, v * (run ? 0.3 : 0.25), v * 0.45),
    up = run ? 0.31 * lift * clamp(stride / 2.2, 0.5, 1.1) * Math.sin(Math.PI * Math.pow(q, 0.8)) ** 1.15 : 0.045 * lift * Math.sin(Math.PI * Math.pow(q, 0.75));
  // no part of the foot goes through the floor
  const low = (px: number) => Math.sin(pitch) * px - Math.cos(pitch) * ANKLE,
    least = 0.012 * Math.sin(Math.PI * q) - Math.min(low(-HEEL), low(BALL), low(BALL + TOES));
  return { x, y: Math.max(least, lerp(a.y, b.y, smooth(q)) + up), pitch, toes: lerp(0, pitch, smooth(q * 4)), ground: false };
}

/** How high the hips are: deepest when both feet are on the ground (walk) or in the middle of a step (run). */
export function hipsAt(phase: number, stride: number, run: boolean): number {
  const D = run ? GROUND.run : GROUND.walk,
    wave = (u: number) => (run ? -0.038 * Math.cos(4 * Math.PI * (u - D / 2)) : 0.026 * clamp(stride / 1.3, 0.3, 1.25) * Math.cos(4 * Math.PI * (u - D / 2)));
  // the legs have one length: the leg on the ground decides how high the body can be
  let high = run ? 0.845 : 0.9 - 0.026 * clamp(stride / 1.3, 0.3, 1.25);
  for (let i = 0; i <= 12; i++) {
    const u = (i / 12) * D,
      f = planted(u, stride, run),
      most = f.y + Math.sqrt(Math.max(0.05, LEG * LEG - f.x * f.x)) + 0.02;
    high = Math.min(high, most - wave(u));
  }
  return high + wave(phase);
}

export interface ArmNow {
  /** Radians of the upper arm: + = to the front. */ upper: number;
  /** Radians that the elbow is bent. */ bend: number;
}
/** An arm swings with the other leg. u = the phase of the leg on the same side. */
export function armAt(u: number, run: boolean, much = 1): ArmNow {
  const s = -Math.cos(2 * Math.PI * (u - 0.02)); // the heel of this side comes down: this arm is behind
  return run
    ? { upper: ((-9 + 40 * s * much) * Math.PI) / 180, bend: ((88 + 14 * s) * Math.PI) / 180 }
    : { upper: ((-2 + 17 * s * much) * Math.PI) / 180, bend: ((14 + 7 * s * much) * Math.PI) / 180 };
}

/** Degrees to the front. */
export const leanOf = (run: boolean, m: Manner = 'normal') => (run ? 11 : MANNERS[m].lean);
export const armsOf = (m: Manner = 'normal') => MANNERS[m].arms;
export const liftOf = (m: Manner = 'normal') => MANNERS[m].lift;
export const FOOT = { ANKLE, HEEL, BALL, TOES };
