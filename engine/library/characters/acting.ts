// Acting vocabulary: moods (face + body), gestures, held poses and the walk cycle.
// Add a new gesture here and every character can perform it. Offsets (dx, dy) are in head-heights, so they fit any body size.
import type { Face, HandShape, Limb } from './model.ts';
import { lerp } from '../../src/util.ts';
import type { WalkStyle } from './feeling.ts';

export interface MoodDef { face: Partial<Face>; body?: { lean?: number; shrug?: number; tilt?: number; breath?: number } }

export const MOODS: Record<string, MoodDef> = {
  neutral: { face: {} },
  calm: { face: { smile: 0.15, lid: 0.16 } },
  happy: { face: { smile: 0.85, squint: 0.45, browY: -3, cheek: 0.75 }, body: { lean: -0.02, tilt: -0.03 } },
  tender: { face: { smile: 0.45, lid: 0.22, squint: 0.22, browTilt: 0.18, cheek: 0.55 }, body: { tilt: 0.06 } },
  shy: { face: { smile: 0.35, lookY: 0.6, lookX: -0.2, cheek: 1, lid: 0.25 }, body: { tilt: 0.1, shrug: 0.2 } },
  proud: { face: { smile: 0.5, lid: 0.22, browY: -3 }, body: { lean: -0.04, tilt: -0.07 } },
  sad: { face: { smile: -0.55, browTilt: 0.75, lid: 0.36, lookY: 0.4, cheek: 0.1 }, body: { lean: 0.07, shrug: -0.3, tilt: 0.12, breath: 1.4 } },
  crying: { face: { smile: -0.75, browTilt: 0.95, lid: 0.62, lookY: 0.5, tear: 1, mouthOpen: 0.12, cheek: 0.6 }, body: { lean: 0.1, shrug: 0.25, tilt: 0.16, breath: 2 } },
  worried: { face: { smile: -0.28, browTilt: 0.62, lid: 0.12, cheek: 0.15 }, body: { shrug: 0.2 } },
  scared: { face: { browY: -9, browTilt: 0.55, eyeOpen: 1.26, pupil: 0.7, mouthOpen: 0.2, smile: -0.3, cheek: 0 }, body: { lean: -0.05, shrug: 0.55, breath: 1.8 } },
  surprised: { face: { browY: -12, eyeOpen: 1.3, pupil: 0.85, mouthOpen: 0.38, mouthRound: 0.85, lid: 0 }, body: { lean: -0.04, shrug: 0.3, tilt: -0.05 } },
  angry: { face: { browTilt: -1.6, browY: 9, lid: 0.27, squint: 0.35, smile: -0.8, pupil: 0.78, cheek: 0.7, mouthW: 0.62 }, body: { lean: 0.07, shrug: 0.32, breath: 1.7, tilt: 0.05 } },
  thinking: { face: { browTilt: 0.22, lookX: 0.55, lookY: -0.55, smile: -0.08, mouthW: 0.35 }, body: { tilt: -0.05 } },
  tired: { face: { lid: 0.52, smile: -0.12, browY: 2, lookY: 0.2 }, body: { lean: 0.06, shrug: -0.25, tilt: 0.08 } },
  sly: { face: { smile: 0.55, lid: 0.42, browTilt: -0.5, browY: 1, lookX: 0.7, squint: 0.3 }, body: { tilt: 0.06, lean: 0.03 } },
  shocked: { face: { browY: -15, browTilt: 0.3, eyeOpen: 1.42, pupil: 0.55, mouthOpen: 0.62, mouthRound: 1, lid: 0, cheek: 0 }, body: { lean: -0.09, shrug: 0.6, breath: 2 } },
  laughing: { face: { smile: 1, squint: 0.9, lid: 0.34, browY: -5, mouthOpen: 0.5, cheek: 0.95 }, body: { lean: -0.05, tilt: -0.1, breath: 2.4, shrug: 0.2 } },
  determined: { face: { browTilt: -0.35, smile: 0.1, lid: 0.15 }, body: { lean: 0.03 } },
};

export interface ArmTarget { at: string; dx?: number; dy?: number; side?: 'near' | 'far' }
export interface GestureArm { angles?: [number, number]; target?: ArmTarget; hand?: HandShape; osc?: { a?: number; b?: number; hz: number }; hide?: boolean }
export interface GestureDef {
  near?: GestureArm; far?: GestureArm; farFront?: boolean;
  head?: { tilt?: number; turn?: number; roll?: number; nod?: { amp: number; hz: number }; shake?: { amp: number; hz: number } };
  body?: { lean?: number; shrug?: number; x?: number; dip?: number };   // x: the hips go with the arm, dip: bent knees (head-heights)
  power?: number;            // how much the body prepares before the move, 1 = a strong move
  face?: Partial<Face>;
  dur: number; attack?: number; release?: number;
  sfx?: string;              // sound made automatically with the gesture
}

export const GESTURES: Record<string, GestureDef> = {
  wave: { far: { angles: [2.5, 0.35], hand: 'open', osc: { b: 0.42, hz: 2.3 } }, face: { smile: 0.6 }, head: { tilt: -0.04 }, dur: 1.5, sfx: 'cloth' },
  point: { far: { angles: [1.52, 0.06], hand: 'point' }, body: { lean: 0.07, x: 0.13, dip: 0.03 }, power: 1, head: { tilt: -0.03 }, dur: 1.3, attack: 0.32, sfx: 'cloth' },
  reach: { far: { angles: [1.28, 0.22], hand: 'open' }, body: { lean: 0.1, x: 0.12, dip: 0.03 }, dur: 1.1, sfx: 'cloth' },
  ask: { far: { angles: [0.95, 0.75], hand: 'open' }, head: { tilt: -0.05, roll: 0.05 }, face: { browY: -4 }, dur: 1.2 },
  'hand-chest': { near: { target: { at: 'heart', dx: 0.08 }, hand: 'open' }, head: { tilt: 0.07 }, dur: 1.5, sfx: 'cloth' },
  namaste: { near: { target: { at: 'chest', dx: 0.42, dy: -0.12 }, hand: 'pray' }, far: { target: { at: 'chest', dx: 0.44, dy: -0.1 }, hand: 'pray', hide: true }, farFront: true, head: { tilt: 0.12 }, body: { lean: 0.06 }, face: { smile: 0.4, lid: 0.3 }, dur: 1.7, sfx: 'cloth' },
  think: { near: { target: { at: 'chin', dx: 0.12, dy: 0.2 }, hand: 'fist' }, head: { tilt: -0.07, turn: 0.12 }, face: { browTilt: 0.22, lookX: 0.5, lookY: -0.6 }, dur: 2 },
  shrug: { near: { angles: [0.38, 1.45], hand: 'open' }, far: { angles: [0.22, 1.5], hand: 'open' }, body: { shrug: 0.85, dip: 0.04 }, head: { roll: 0.08 }, face: { smile: -0.1, browY: -6 }, dur: 1.0, attack: 0.25 },
  nod: { head: { nod: { amp: 0.11, hz: 2.2 } }, dur: 1.0 },
  'shake-head': { head: { shake: { amp: 0.32, hz: 2.6 } }, dur: 1.1 },
  'cover-face': { near: { target: { at: 'eyes', side: 'near', dy: 0.05 }, hand: 'open' }, far: { target: { at: 'eyes', side: 'far', dy: 0.05 }, hand: 'open' }, farFront: true, head: { tilt: 0.28 }, body: { lean: 0.1, shrug: 0.45 }, face: { tear: 1, smile: -0.7, lid: 1 }, dur: 2.5 },
  'wipe-tear': { near: { target: { at: 'eyes', side: 'near', dy: 0.16, dx: -0.05 }, hand: 'relaxed', osc: { a: 0.07, hz: 1.4 } }, head: { tilt: 0.12 }, dur: 1.4 },
  'scratch-head': { near: { target: { at: 'headTop', dx: -0.15, dy: 0.15 }, hand: 'relaxed', osc: { b: 0.13, hz: 3.2 } }, face: { smile: 0.2, browTilt: 0.32 }, dur: 1.5 },
  sigh: { body: { shrug: 0.55 }, head: { tilt: 0.14 }, face: { lid: 0.42 }, dur: 1.3, attack: 0.5, release: 0.9, sfx: 'sigh' },
  bow: { body: { lean: 0.38, x: -0.14 }, head: { tilt: 0.22 }, near: { angles: [0.25, 0.3] }, dur: 1.3, attack: 0.5 },
  'raise-hand': { far: { angles: [2.95, 0.08], hand: 'open' }, power: 1, body: { x: 0.06, lean: -0.02 }, dur: 1.3, sfx: 'cloth' },
  clap: { near: { target: { at: 'chest', dx: 0.45, dy: 0.1 }, hand: 'open', osc: { a: 0.12, hz: 3.2 } }, far: { target: { at: 'chest', dx: 0.5, dy: 0.1 }, hand: 'open' }, farFront: true, face: { smile: 0.8 }, dur: 1.4, sfx: 'clap' },
  'look-around': { head: { shake: { amp: 0.5, hz: 0.7 } }, face: { lookX: 0.9 }, dur: 2 },
  hug: { near: { angles: [1.25, 0.9], hand: 'open' }, far: { angles: [1.35, 0.7], hand: 'open' }, farFront: true, body: { lean: 0.12 }, head: { tilt: 0.12 }, face: { smile: 0.5, lid: 0.7 }, dur: 2, sfx: 'cloth' },
  // held poses (used with "pose" or an actor's starting pose; they stay until another pose)
  'hands-on-hips': { near: { target: { at: 'hip', side: 'near', dx: -0.08 }, hand: 'fist' }, far: { target: { at: 'hip', side: 'far', dx: 0.08 }, hand: 'fist' }, body: { lean: -0.03 }, dur: 2 },
  'arms-crossed': { near: { target: { at: 'chest', dx: 0.35, dy: 0.1 }, hand: 'fist' }, far: { target: { at: 'chest', dx: -0.05, dy: 0.05 }, hand: 'fist', hide: true }, farFront: true, dur: 2 },
  'hands-folded': { near: { target: { at: 'belly', dx: 0.28, dy: 0.12 }, hand: 'relaxed' }, far: { target: { at: 'belly', dx: 0.32, dy: 0.1 }, hand: 'relaxed', hide: true }, farFront: true, dur: 2 },
  'hands-behind': { near: { angles: [-0.38, 0.55], hide: true }, far: { angles: [-0.3, 0.6], hide: true }, dur: 2 },
};

export const POSE_NAMES = ['stand', 'sit', 'kneel', ...Object.keys(GESTURES).filter(g => ['hands-on-hips', 'arms-crossed', 'hands-folded', 'hands-behind'].includes(g))];

export const REST_ARMS: { near: Limb; far: Limb } = { near: { a: -0.07, b: 0.14, hand: 'relaxed' }, far: { a: 0.1, b: 0.2, hand: 'relaxed' } };
export const REST_LEGS: { near: Limb; far: Limb } = { near: { a: -0.045, b: 0.0 }, far: { a: 0.06, b: -0.01 } };

/** Seated legs: on a chair/bench (seat > 0) or cross-legged on the floor (seat 0). */
export function sitLegs(seat: number): { near: Limb; far: Limb } {
  return seat > 20 ? { near: { a: 1.36, b: -1.4 }, far: { a: 1.42, b: -1.36 } } : { near: { a: 1.15, b: -2.3 }, far: { a: 1.0, b: -2.25 } };
}

/**
 * One walk/run cycle. phase 0..1 covers two steps (near foot lands at 0.25, far at 0.75).
 * The feet are placed first and the legs follow, so a foot that carries weight stays exactly where it landed: no sliding.
 * thigh, shin and step are in the character's own units; hipDrop is how far the hips sink below standing height.
 */
export function walkCycle(phase: number, run: number, thigh: number, shin: number, step: number, style?: WalkStyle): { legs: { near: Limb; far: Limb }; arms: { near: Limb; far: Limb }; lean: number; hipDrop: number } {
  const w = Math.PI * 2 * phase, L = thigh + shin, duty = 0.6 - 0.24 * run, reachX = step * duty, lift = L * (0.13 + 0.2 * run) * (style?.lift ?? 1), ss = (k: number) => k * k * (3 - 2 * k);
  const foot = (start: number) => { const p = (((phase - start) % 1) + 1) % 1; if (p < duty) return { x: reachX * (1 - 2 * p / duty), y: 0, down: true }; const u = (p - duty) / (1 - duty); return { x: -reachX + 2 * reachX * ss(u), y: lift * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.3), down: false }; };
  const near = foot(0.25), far = foot(0.75), max = L * 0.992, held = [near, far].filter(q => q.down).map(q => q.x * q.x), high = Math.sqrt(max * max - (held.length ? Math.max(...held) : reachX * reachX)), low = Math.sqrt(max * max - reachX * reachX), stand = near.down || far.down;
  const hip = lerp(low, high, 0.88 - 0.4 * run) - L * 0.09 * (style?.slouch ?? 0) - L * 0.05 * run + (stand ? 0 : L * 0.035 * run);
  const leg = (q: { x: number; y: number }): Limb => { const fy = hip - q.y, d = Math.min(Math.hypot(q.x, fy), max), th = Math.atan2(q.x, fy), a = th + Math.acos(Math.min(1, Math.max(-1, (thigh * thigh + d * d - shin * shin) / (2 * thigh * d)))), kx = Math.sin(a) * thigh, ky = Math.cos(a) * thigh; return { a, b: Math.atan2(q.x - kx, fy - ky) - a }; };
  const swing = (0.42 + 0.35 * run) * (style?.swing ?? 1), eb = style?.armBend ?? 0;
  return {
    legs: { near: leg(near), far: leg(far) },
    arms: { near: { a: -swing * Math.sin(w) - 0.03, b: 0.22 + eb + 0.9 * run + 0.42 * swing * Math.max(0, -Math.sin(w - 0.45)), hand: run > 0.5 ? 'fist' : 'relaxed' }, far: { a: swing * Math.sin(w) + 0.06, b: 0.25 + eb + 0.9 * run + 0.42 * swing * Math.max(0, Math.sin(w - 0.45)), hand: run > 0.5 ? 'fist' : 'relaxed' } },
    lean: 0.04 + 0.14 * run + (style?.lean ?? 0) + 0.014 * Math.cos(2 * w), hipDrop: L - hip,
  };
}

export const STEP_PHASES = [0.25, 0.75];
export const stepLength = (legLen: number, run: number) => legLen * (0.6 + 0.35 * run);
export const stepsPerSecond = (child: boolean, run: number) => (child ? 2.3 : 1.85) * (1 + 0.6 * run);
