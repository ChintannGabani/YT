// The puppet model: body sizes from a character's DNA, joint positions (forward kinematics),
// reaching for a point (inverse kinematics) and named body landmarks.
// Coordinates: character-local, origin on the ground between the feet, y down, the character faces +x.
import type { CharacterDNA } from '../../src/types.ts';
import { clamp, css, mixc, shade } from '../../src/util.ts';

export type HandShape = 'open' | 'fist' | 'point' | 'hold' | 'pray' | 'relaxed';
export interface P { x: number; y: number }
export interface Limb { a: number; b: number; hand?: HandShape; hide?: boolean }   // a: angle from straight down (+ = forward), b: bend at elbow/knee

export interface Face {
  browY: number; browTilt: number; eyeOpen: number; lid: number; pupil: number; squint: number;
  smile: number; mouthOpen: number; mouthW: number; mouthRound: number; cheek: number; tear: number;
  lookX: number; lookY: number;
}
export const NEUTRAL_FACE: Face = { browY: 0, browTilt: 0, eyeOpen: 1, lid: 0.08, pupil: 1, squint: 0, smile: 0.05, mouthOpen: 0, mouthW: 0.5, mouthRound: 0, cheek: 0.3, tear: 0, lookX: 0.25, lookY: 0.05 };

export interface Rig {
  hipX: number; hipY: number;      // offset from the resting hip position
  lean: number;                    // torso lean in radians (+ forward)
  shrug: number;                   // 0..1 shoulders up
  breath: number;                  // -1..1
  turn: number;                    // 0 = facing camera, 1 = side-on
  head: { tilt: number; turn: number; nod: number; roll: number };
  arms: { near: Limb; far: Limb };
  legs: { near: Limb; far: Limb };
  farArmFront: boolean;            // draw the far arm in front of the body (both-hands gestures)
  ground: boolean;                 // keep the lowest foot on the floor
  sit: number;                     // 0..1
  seat: number;                    // seat height
  kneel?: number;                  // 0..1 down on the knees
  only?: 'far';                    // draw nothing but the far arm (a hug: this arm goes behind the other person)
  face: Face;
  props: { near?: string; far?: string };
  sway: number;                    // hair and cloth swing (about -2.2..2.2 while walking)
}

export interface Body {
  fem: boolean; child: boolean; elder: boolean;
  headRx: number; headRy: number; neck: number; neckW: number; torso: number; shW: number; waistW: number; hipW: number; belly: number;
  upper: number; fore: number; armW: number; wristW: number; handR: number;
  thigh: number; shin: number; legW: number; kneeW: number; ankleW: number; footL: number; footH: number; hipRest: number; height: number;
}

const FEM_OUTFITS = ['saree', 'kameez', 'frock', 'lehenga'];

export function bodyOf(dna: CharacterDNA): Body {
  const child = dna.age === 'child', elder = dna.age === 'elder';
  const fem = (dna.figure ?? (FEM_OUTFITS.includes(dna.outfit.style) || ['braid', 'bun', 'long', 'ponytail', 'pigtails', 'wavy', 'bob'].includes(dna.hair.style) ? 'f' : 'm')) === 'f';
  const w = { slim: 0.86, average: 1, heavy: 1.22 }[dna.build ?? 'average'];
  const k = (dna.height ?? 1) * (elder ? 0.96 : 1) * (fem && !child ? 0.95 : 1);
  const b: Body = child
    ? { fem, child, elder, headRx: 74, headRy: 78, neck: 12, neckW: 15, torso: 118, shW: 44, waistW: 36, hipW: 32, belly: 4, upper: 70, fore: 66, armW: 12.5, wristW: 9, handR: 13, thigh: 80, shin: 76, legW: 16, kneeW: 13, ankleW: 9.5, footL: 33, footH: 9, hipRest: 0, height: 0 }
    : { fem, child, elder, headRx: 78, headRy: 85, neck: 20, neckW: 21, torso: 176, shW: 64, waistW: 50, hipW: 42, belly: 0, upper: 104, fore: 98, armW: 17, wristW: 12, handR: 17, thigh: 120, shin: 114, legW: 23, kneeW: 18, ankleW: 12.5, footL: 46, footH: 12, hipRest: 0, height: 0 };
  if (fem) { b.shW *= child ? 0.97 : 0.86; b.hipW *= 1.14; b.waistW *= 0.88; b.armW *= 0.88; b.legW *= 0.95; b.neckW *= 0.85; }
  for (const key of ['shW', 'waistW', 'hipW', 'armW', 'legW', 'kneeW', 'neckW'] as const) b[key] *= w;
  b.belly += dna.build === 'heavy' ? (child ? 10 : 20) : 0;
  if (elder) { b.belly += 6; b.shW *= 0.95; }
  for (const key of ['headRx', 'headRy', 'neck', 'neckW', 'torso', 'shW', 'waistW', 'hipW', 'belly', 'upper', 'fore', 'armW', 'wristW', 'handR', 'thigh', 'shin', 'legW', 'kneeW', 'ankleW', 'footL', 'footH'] as const) b[key] *= key.startsWith('head') ? Math.sqrt(k) : k;
  const ratio = dna.face === 'round' ? 0.98 : dna.face === 'long' ? 0.84 : dna.face === 'square' ? 0.95 : 0.92;
  b.headRx = b.headRy * ratio;
  b.hipRest = b.thigh + b.shin + b.footH;
  b.height = b.hipRest + b.torso + b.neck + b.headRy * 1.75;
  return b;
}

export interface Colors {
  accent: string; accentDk: string; accentLt: string;
  skin: string; skinDk: string; skinLt: string; blush: string; lip: string; mouth: string;
  hair: string; hairDk: string; hairHi: string; eye: string;
  main: string; mainDk: string; mainLt: string; second: string; secondDk: string; pants: string; pantsDk: string; shoe: string; shoeDk: string;
}
export function colorsOf(dna: CharacterDNA): Colors {
  const main = dna.outfit.main, second = dna.outfit.second ?? css(mixc(main, '#ffffff', 0.55)), pants = dna.outfit.pants ?? css(shade(main, 0.6));
  const shoe = dna.feet === 'shoes' ? '#3b2f2b' : dna.feet === 'bare' ? dna.skin : '#6b4a35';
  const accent = dna.accent ?? dna.outfit.second ?? '#c9483a';
  return {
    accent: css(accent), accentDk: css(shade(accent, 0.72)), accentLt: css(mixc(accent, '#ffffff', 0.22)),
    skin: css(dna.skin), skinDk: css(shade(dna.skin, 0.82)), skinLt: css(mixc(dna.skin, '#fff4e8', 0.22)), blush: css(mixc(dna.skin, '#e2675e', 0.42)),
    lip: css(mixc(shade(dna.skin, 0.72), '#9b3b3e', 0.35)), mouth: '#4a1d22',
    hair: css(dna.hair.color), hairDk: css(shade(dna.hair.color, 0.72)), hairHi: css(mixc(dna.hair.color, '#ffffff', 0.22)), eye: css(dna.eyes ?? '#3a2218'),
    main: css(main), mainDk: css(shade(main, 0.8)), mainLt: css(mixc(main, '#ffffff', 0.2)), second: css(second), secondDk: css(shade(second, 0.8)),
    pants: css(pants), pantsDk: css(shade(pants, 0.78)), shoe: css(shoe), shoeDk: css(shade(shoe, 0.75)),
  };
}

// ------------------------------------------------------------------ kinematics
/** How far the hips sink when someone is on their knees. */
export const kneelDrop = (b: Body) => b.hipRest - b.thigh * 0.98 - b.kneeW * 0.9;
export const dir = (a: number): P => ({ x: Math.sin(a), y: Math.cos(a) });
const add = (p: P, q: P, k = 1): P => ({ x: p.x + q.x * k, y: p.y + q.y * k });

export interface Skeleton {
  hip: P; up: P; side: P; chest: P; shoulderC: P; neckTop: P; head: P; headRot: number; turnShift: number;
  shoulder: { near: P; far: P }; elbow: { near: P; far: P }; hand: { near: P; far: P }; handAng: { near: number; far: number };
  hipJ: { near: P; far: P }; knee: { near: P; far: P }; ankle: { near: P; far: P };
  thighScale: number;
}

export function solve(b: Body, r: Rig): Skeleton {
  const lean = r.lean, up: P = { x: Math.sin(lean), y: -Math.cos(lean) }, side: P = { x: Math.cos(lean), y: Math.sin(lean) };
  const seatHip = -(r.seat + b.legW * 0.6);
  let hip: P = { x: r.hipX, y: (-b.hipRest + r.hipY) * (1 - r.sit) + seatHip * r.sit };
  const turnShift = b.shW * 0.13 * r.turn, squeeze = 1 - 0.22 * r.turn;
  const thighScale = 1 - 0.28 * r.sit;  // thighs pointing at the camera look shorter
  const legs = (h: P, l = r.legs) => {
    const hipJ = { near: add(add(h, side, -b.hipW * 0.55 * squeeze), side, turnShift * 0.4), far: add(add(h, side, b.hipW * 0.55 * squeeze), side, turnShift * 0.4) };
    const knee = { near: add(hipJ.near, dir(l.near.a), b.thigh * thighScale), far: add(hipJ.far, dir(l.far.a), b.thigh * thighScale) };
    const ankle = { near: add(knee.near, dir(l.near.a + l.near.b), b.shin), far: add(knee.far, dir(l.far.a + l.far.b), b.shin) };
    return { hipJ, knee, ankle };
  };
  if (r.sit > 0.01 && r.seat > 20) {   // seated: feet flat on the floor when they can reach it, dangling when the seat is high
    for (const s of ['near', 'far'] as const) {
      const c = clamp((-b.footH - b.shin - hip.y) / (b.thigh * thighScale), -0.62, 0.34), a = Math.acos(c) + (s === 'far' ? 0.04 : 0);
      r.legs[s] = { ...r.legs[s], a: r.legs[s].a * (1 - r.sit) + a * r.sit, b: r.legs[s].b * (1 - r.sit) - (a + (s === 'far' ? 0.03 : -0.02)) * r.sit };
    }
  }
  let L = legs(hip);
  if (r.ground && r.sit < 0.5) {  // plant the lowest foot on the floor
    const low = Math.max(L.ankle.near.y, L.ankle.far.y), dy = -b.footH - low;
    hip = { x: hip.x, y: hip.y + dy * (1 - r.sit * 2) };
    L = legs(hip);
  }
  const down = r.kneel ?? 0;
  if (down > 0.001 && r.sit < 0.5) {   // on the knees: the hips sink, the feet slide back and turn over, the knees land on the floor
    const from = L.ankle, to = { x: hip.x, y: hip.y + kneelDrop(b) * down }, J = legs(to).hipJ, up1 = Math.sin(down * Math.PI) * b.footL * 0.6;
    const leg = (s: 'near' | 'far', back: number): Limb => { const q = reach(J[s], { x: from[s].x + (J[s].x - b.shin * back - from[s].x) * down, y: from[s].y + (-b.ankleW * 1.1 - from[s].y) * down - up1 }, b.thigh, b.shin, 0, -1); return { ...r.legs[s], a: q.a, b: q.b }; };
    hip = to; L = legs(hip, { near: leg('near', 0.97), far: leg('far', 0.86) });
  }
  const lift = r.shrug * b.torso * 0.07 + r.breath * b.torso * 0.012;
  const shoulderC = add(add(hip, up, b.torso + lift), side, turnShift);
  const chest = add(add(hip, up, b.torso * 0.7), side, turnShift * 1.2);
  const drop = b.armW * 0.62;   // the arm hangs from just under the shoulder line, so sleeve and shirt read as one piece
  const shoulder = { near: add(add(shoulderC, side, -b.shW * squeeze * 0.93), up, -drop), far: add(add(shoulderC, side, b.shW * squeeze * 0.86), up, -drop) };
  const neckTop = add(add(hip, up, b.torso + b.neck), side, turnShift * 1.3);
  const headRot = lean * 0.55 + r.head.tilt;
  const head = add(add(neckTop, { x: Math.sin(headRot), y: -Math.cos(headRot) }, b.headRy * 0.72), { x: 0, y: r.head.nod });
  const arm = (s: P, l: Limb) => {
    const ua = l.a + lean * 0.6, e = add(s, dir(ua), b.upper), fa = ua + l.b, h = add(e, dir(fa), b.fore);
    return { e, h, fa };
  };
  const an = arm(shoulder.near, r.arms.near), af = arm(shoulder.far, r.arms.far);
  return {
    hip, up, side, chest, shoulderC, neckTop, head, headRot, turnShift, shoulder,
    elbow: { near: an.e, far: af.e }, hand: { near: an.h, far: af.h }, handAng: { near: an.fa, far: af.fa },
    hipJ: L.hipJ, knee: L.knee, ankle: L.ankle, thighScale,
  };
}

/** Two-bone reach: angles that put the hand on (or as near as possible to) a target point. */
export function reach(shoulder: P, target: P, upper: number, fore: number, lean: number, elbowOut = 1): { a: number; b: number } {
  const dx = target.x - shoulder.x, dy = target.y - shoulder.y;
  const d = clamp(Math.hypot(dx, dy), Math.abs(upper - fore) + 1, upper + fore - 0.5);
  const th = Math.atan2(dx, dy), A = Math.acos(clamp((upper * upper + d * d - fore * fore) / (2 * upper * d), -1, 1));
  const ua = th - elbowOut * A, e = { x: shoulder.x + Math.sin(ua) * upper, y: shoulder.y + Math.cos(ua) * upper };
  const fa = Math.atan2(target.x - e.x, target.y - e.y);
  return { a: ua - lean * 0.6, b: fa - ua };
}

/** Named points on the body, used as gesture targets. */
export function landmark(b: Body, s: Skeleton, name: string, side: 'near' | 'far' = 'near'): P {
  const hr = s.headRot, rot = (x: number, y: number): P => ({ x: s.head.x + x * Math.cos(hr) - y * Math.sin(hr), y: s.head.y + x * Math.sin(hr) + y * Math.cos(hr) });
  const fx = b.headRx * 0.2 * 0.5;
  switch (name) {
    case 'chest': return add(s.chest, s.side, -b.shW * 0.1);
    case 'heart': return add(add(s.chest, s.side, -b.shW * 0.25), s.up, -b.torso * 0.05);
    case 'belly': return add(add(s.hip, s.up, b.torso * 0.32), s.side, s.turnShift);
    case 'chin': return rot(fx, b.headRy * 0.86);
    case 'mouth': return rot(fx * 1.4, b.headRy * 0.5);
    case 'cheek': return rot(side === 'near' ? -b.headRx * 0.55 : b.headRx * 0.6, b.headRy * 0.2);
    case 'eyes': return rot(fx + (side === 'near' ? -1 : 1) * b.headRx * 0.36, -b.headRy * 0.05);
    case 'forehead': return rot(fx, -b.headRy * 0.55);
    case 'headTop': return rot(-b.headRx * 0.2, -b.headRy * 1.02);
    case 'ear': return rot(-b.headRx * 0.95, 0);
    case 'hip': return add(add(s.hip, s.side, (side === 'near' ? -1 : 1) * b.hipW * 1.15), s.up, b.torso * 0.12);
    case 'shoulder': return s.shoulder[side];
    case 'knee': return s.knee[side];
    default: return s.chest;
  }
}
