// How a feeling shows in the whole body: where the arms rest, how the feet stand, the small movements that never stop,
// how big the reaction is when the feeling arrives, how much the hands speak, and the way of walking.
// The face of each mood is in acting.ts. Sizes are in head-heights and radians, so they fit every body.
import type { Body, HandShape, Limb } from './model.ts';
import { reach } from './model.ts';
import { fbm, noise1, rnd, smooth } from '../../src/util.ts';

export interface WalkStyle {
  stride: number;   // step length, 1 = normal
  pace: number;     // steps per second, 1 = normal
  swing: number;    // arm swing
  armBend: number;  // extra bend of the elbows
  lift: number;     // how high the feet go
  slouch: number;   // 0 = up on straight legs, 0.4 = bent knees
  lean: number; head: number;   // extra lean of the body and tilt of the head
}
export type Live = 'still' | 'sob' | 'laugh' | 'tremble' | 'heave' | 'bounce' | 'fidget' | 'sway' | 'sigh';
type Arm = [number, number, HandShape?];
export interface Feeling {
  near?: Arm; far?: Arm;            // where the arms rest: angle from straight down, bend of the elbow, hand
  relax?: number;                   // how far the arms come down again after the first second (nobody keeps the hands in the air)
  keep?: number;                    // how much of these arms stays while walking (0 = arms swing freely)
  stance?: number;                  // feet: -1 close together, 1 wide
  live?: Live; energy?: number;
  take?: number;                    // size of the reaction when this feeling arrives
  back?: number;                    // 1 = the reaction goes back and up (fear), -1 = forward and down (sadness)
  talk?: number;                    // how much the hands speak
  walk?: Partial<WalkStyle>;
}

export const FEELINGS: Record<string, Feeling> = {
  neutral: { talk: 0.6, take: 0.25 },
  calm: { live: 'sway', energy: 0.6, talk: 0.5, take: 0.2, walk: { pace: 0.94 } },
  happy: { near: [-0.12, 0.34], far: [0.2, 0.42], live: 'bounce', talk: 0.9, take: 0.7, back: 0.5, walk: { pace: 1.08, lift: 1.3, swing: 1.3, lean: -0.03, head: -0.04 } },
  tender: { far: [0.2, 0.42], live: 'sway', talk: 0.55, take: 0.3, back: -0.4 },
  shy: { near: [0.3, 0.72], far: [0.36, 0.62], keep: 0.6, stance: -1, live: 'fidget', energy: 0.8, talk: 0.3, take: 0.35, back: -0.4, walk: { stride: 0.82, swing: 0.4, head: 0.06 } },
  proud: { near: [-0.3, 0.42], far: [0.06, 0.4], stance: 0.8, talk: 0.8, take: 0.45, back: 0.7, walk: { stride: 1.08, pace: 0.94, swing: 1.15, lean: -0.05, head: -0.05 } },
  sad: { near: [-0.02, 0.05], far: [0.09, 0.07], keep: 0.25, stance: -0.6, live: 'sigh', talk: 0.3, take: 0.4, back: -1, walk: { stride: 0.8, pace: 0.8, swing: 0.4, lift: 0.6, slouch: 0.22, lean: 0.05, head: 0.1 } },
  crying: { near: [0.04, 0.42], far: [0.12, 0.3], keep: 0.4, stance: -0.8, live: 'sob', talk: 0.3, take: 0.7, back: -1, walk: { stride: 0.78, pace: 0.86, swing: 0.4, lift: 0.6, slouch: 0.24, lean: 0.06, head: 0.1 } },
  worried: { near: [-0.3, 1.86], far: [0.1, 0.32], keep: 0.35, stance: -0.3, live: 'fidget', talk: 0.55, take: 0.45, back: 0.3, walk: { stride: 0.92, pace: 1.06, swing: 0.7, lean: 0.03, head: 0.04 } },
  scared: { near: [0.02, 2.42, 'fist'], far: [-0.05, 2.4, 'fist'], keep: 0.7, stance: -0.7, live: 'tremble', talk: 0.6, take: 1.1, back: 1, walk: { stride: 0.72, pace: 1.22, swing: 0.4, lean: 0.02, slouch: 0.14 } },
  surprised: { relax: 0.8, near: [-0.42, 1.5, 'open'], far: [0.38, 1.75, 'open'], live: 'still', talk: 0.8, take: 1.1, back: 1 },
  shocked: { relax: 0.62, near: [-0.5, 2.0, 'open'], far: [0.42, 2.2, 'open'], stance: 0.3, live: 'tremble', energy: 0.5, talk: 0.7, take: 1.3, back: 1 },
  angry: { near: [-0.3, 0.5, 'fist'], far: [0.02, 0.46, 'fist'], keep: 0.25, stance: 1, live: 'heave', talk: 1.1, take: 0.8, back: -0.5, walk: { stride: 1.06, pace: 1.12, swing: 1.25, armBend: 0.4, lean: 0.07, head: 0.04 } },
  thinking: { near: [-0.28, 1.6], far: [-0.08, 2.45], live: 'sway', energy: 0.5, talk: 0.45, take: 0.25, walk: { stride: 0.88, pace: 0.84, swing: 0.6, head: 0.05 } },
  tired: { near: [0, 0.05], far: [0.1, 0.08], keep: 0.3, stance: -0.2, live: 'sigh', energy: 1.3, talk: 0.25, take: 0.3, back: -0.8, walk: { stride: 0.78, pace: 0.78, swing: 0.45, lift: 0.5, slouch: 0.3, lean: 0.07, head: 0.12 } },
  sly: { near: [-0.12, 1.5], far: [0.04, 1.4], live: 'sway', energy: 0.7, talk: 0.7, take: 0.35, walk: { stride: 0.9, pace: 0.88, slouch: 0.18, lean: 0.05 } },
  laughing: { near: [-0.38, 1.72], far: [0.16, 0.6, 'open'], stance: 0.5, live: 'laugh', talk: 0.6, take: 0.9, back: 0.6 },
  determined: { near: [-0.22, 0.46, 'fist'], far: [0.06, 0.46, 'fist'], stance: 0.7, talk: 0.9, take: 0.5, back: -0.3, walk: { stride: 1.06, pace: 1.06, swing: 1.15, armBend: 0.25, lean: 0.05 } },
};
export const feelingOf = (mood: string): Feeling => FEELINGS[mood] ?? FEELINGS.neutral;

/** The way of walking: the feeling, plus age. Children lift their feet, old people take short careful steps. */
export function walkStyle(mood: string, b: Body, run = 0): WalkStyle {
  const w = { stride: 1, pace: 1, swing: 1, armBend: 0, lift: 1, slouch: 0, lean: 0, head: 0, ...(feelingOf(mood).walk ?? {}) };
  if (b.child) { w.lift *= 1.25; w.swing *= 1.12; }
  if (b.elder) { w.stride *= 0.82; w.pace *= 0.92; w.swing *= 0.6; w.lift *= 0.7; w.slouch += 0.14; w.lean += 0.06; }
  if (run) { w.stride = 1 + (w.stride - 1) * 0.4; w.pace = 1 + (w.pace - 1) * 0.4; w.slouch *= 0.4; w.swing = 1 + (w.swing - 1) * 0.4; w.lift = 1; }
  return w;
}

export interface Alive { x: number; dip: number; lean: number; shrug: number; tilt: number; roll: number; a: number; b: number; look: number }
const REST: Alive = { x: 0, dip: 0, lean: 0, shrug: 0, tilt: 0, roll: 0, a: 0, b: 0, look: 0 };
const TAU = Math.PI * 2, frac = (x: number) => x - Math.floor(x);

/** The small movement that belongs to a feeling. It never stops, and it is different for every person (seed). */
export function alive(mood: string, t: number, seed: number): Alive {
  const F = feelingOf(mood), e = F.energy ?? 1, p = rnd(seed + 5) * 7, w = t + p;
  switch (F.live ?? 'still') {
    case 'sob': { const f = frac(w / 1.7), s = f < 0.52 ? Math.abs(Math.sin(f / 0.52 * Math.PI * 3)) * Math.exp(-f * 2.2) : 0; return { ...REST, shrug: 0.42 * s * e, dip: 0.035 * s, tilt: 0.04 * s, lean: 0.018 * s, b: 0.06 * s }; }
    case 'laugh': { const f = frac(w / 2.3), on = smooth(f / 0.08) * (1 - smooth((f - 0.62) / 0.12)), c = Math.abs(Math.sin(w * TAU * 2.1)) * on; return { ...REST, shrug: 0.34 * c * e, dip: 0.06 * c, lean: -0.035 * c + 0.03 * on, tilt: -0.045 * c, b: 0.1 * c }; }
    case 'tremble': return { ...REST, x: 0.012 * noise1(w * 13, 3) * e, shrug: 0.09 * noise1(w * 11, 5) * e, a: 0.035 * noise1(w * 12, 7) * e, b: 0.07 * noise1(w * 13, 9) * e, tilt: 0.012 * noise1(w * 10, 2) * e, look: 0.45 * Math.sign(noise1(w * 1.4, 11)) * e };
    case 'heave': { const s = Math.sin(w * TAU * 0.62); return { ...REST, shrug: 0.17 * s * e, lean: 0.014 * s * e, a: -0.035 * s, b: 0.05 * s, dip: 0.012 * (1 + s) }; }
    case 'bounce': { const s = Math.abs(Math.sin(w * Math.PI * 1.15)); return { ...REST, dip: 0.055 * (1 - s) * e, tilt: 0.02 * Math.sin(w * Math.PI * 1.15), a: 0.03 * Math.sin(w * Math.PI * 1.15), shrug: 0.05 * (1 - s) }; }
    case 'fidget': { const on = smooth((noise1(w * 0.45, 4) + 0.35) / 0.5), s = Math.sin(w * TAU * 1.5), shake = mood === 'worried' ? 0.022 : 0; return { ...REST, a: 0.05 * s * on * e + shake * noise1(w * 12, 7), b: 0.13 * s * on * e + shake * 2 * noise1(w * 13, 9), x: 0.05 * noise1(w * 0.55, 6) * e, tilt: 0.02 * noise1(w * 0.8, 8), look: 0.35 * smooth((noise1(w * 0.7, 13) - 0.25) / 0.1) * e }; }
    case 'sway': return { ...REST, x: 0.05 * Math.sin(w * TAU * 0.21) * e, lean: 0.014 * Math.sin(w * TAU * 0.21 - 0.5) * e, roll: 0.022 * Math.sin(w * TAU * 0.21 - 1) * e };
    case 'sigh': { const f = frac(w / 4.6), s = f < 0.3 ? smooth(f / 0.3) : 1 - smooth((f - 0.3) / 0.34); return { ...REST, shrug: 0.26 * s * e, tilt: -0.035 * s * e, dip: 0.03 * (1 - s) * e, lean: -0.015 * s }; }
    default: return REST;
  }
}

/** People do not stand like posts: the weight goes from one leg to the other every few seconds. -1 to 1. */
export function weight(t: number, seed: number, child: boolean): number {
  const P = child ? 2.6 : 3.7, u = t / P + rnd(seed + 1) * 5, i = Math.floor(u), at = (k: number) => (rnd(k * 3.7 + seed) > 0.5 ? 1 : -1) * (0.45 + 0.55 * rnd(k * 1.9 + seed + 2));
  return at(i - 1) + (at(i) - at(i - 1)) * smooth(((u - i) * P) / 0.8) + fbm(t * 0.35, seed) * 0.2;
}

/** Moves the hips and bends the knees while both feet stay exactly where they are. */
export function plant(b: Body, legs: { near: Limb; far: Limb }, dx: number, dip: number): { near: Limb; far: Limb } {
  const one = (l: Limb): Limb => { const x = Math.sin(l.a) * b.thigh + Math.sin(l.a + l.b) * b.shin, y = Math.cos(l.a) * b.thigh + Math.cos(l.a + l.b) * b.shin, q = reach({ x: 0, y: 0 }, { x: x - dx, y: y - dip }, b.thigh, b.shin, 0, -1); return { ...l, a: q.a, b: q.b }; };
  return { near: one(legs.near), far: one(legs.far) };
}

/** Something soft that hangs from a moving point: how far it is behind (or in front). `x(s)` is where the point was s seconds ago. */
export function drag(x: (ago: number) => number, hz = 1.25, damp = 0.2): number {
  const W = TAU * hz, wd = W * Math.sqrt(1 - damp * damp), dt = 0.06; let s = 0, a = x(0);
  for (let i = 0; i < 14; i++) { const b = x((i + 1) * dt), u = (i + 0.5) * dt; s -= (a - b) * Math.exp(-damp * W * u) * (Math.cos(wd * u) - (damp * W / wd) * Math.sin(wd * u)); a = b; }
  return s;
}
