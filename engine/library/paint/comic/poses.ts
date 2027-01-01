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
import { FOOT, armAt, armsOf, footAt, hipsAt, leanOf, liftOf, type Steps } from './gait.ts';
import { weightAt } from './life.ts';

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
  /** A telephone or a mobile phone at the ear. The elbow hangs down before the ribs: the upper arm goes down, the lower arm comes up again. With the elbow at the shoulder the arm would be a stump. */
  call: { near: arm([0.172, 0.478, 0.135], 'hold', [-0.13, 1, -0.05], [-0.4, 0, 1], [0.14, -1, 0.5], { over: true }), far: REST, holds: 'near', tilt: 3 },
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
  /** Turns round just now, so we see the body from the side for a moment: its angle, 0 = to us, 180 = away. Else nothing. */ round?: number;
  /** 1 = looks to the right side of the paper. */ dir: 1 | -1;
  /** From own measures (to the person's left, up from the hips, to the front) to metres of the room. */ at: (left: number, up: number, front: number) => V3;
  near: Side;
  far: Side;
  /** How far a walk has come: 0 to 1 for two steps, and how much the person walks. */ step: number;
  walks: number;
  run: boolean;
  /** 1 = the walk goes to the side on the paper, 0 = to us or away. */ sideways: number;
  /** Heel, ball and toes of both feet, for the shoes. */ feet: Record<Side, { heel: V3; ball: V3; toe: V3 }>;
}

export const comicOf = (b: Body): Comic => (b as Body & { comic: Comic }).comic;

export interface Moment {
  look: Look;
  size: number;
  /** Degrees: 0 = to us, + = to the right side of the paper. */ turn: number;
  /** Seconds of the film, a number of the person, how much they speak now (0 to 1). */ T: number;
  seed: number;
  talk: number;
  /** Walks or runs now. */ steps?: Steps;
  /** Height of the seat in metres. */ seat?: number;
  /** 1 = stands like a living person and rests on one leg, 0 = stands like a doll (for people who are painted only once). */ life?: number;
  /** The speaking hand presses a word: out, up, to the front (life.ts). */ accent?: V3;
  /** Breathes deeper: 1 = calm, 2 = afraid or after a run. */ breath?: number;
  /** While somebody turns, the working hand changes: 1 = the right hand is nearer to us, 0 = the left one. */ facing?: number;
  /** One hand goes to a point of the room: a door, a phone, another hand. */ reach?: Reaching;
  /** Only while somebody turns from us to the back or round again: the true angle of the body in degrees, -180 to 180. */ round?: number;
}

/** A hand on its way to a thing. */
export interface Reaching {
  side: Side;
  /** Where the fingers touch, in metres from the place where the person stands. */ to: V3;
  /** 0 = the hand is still where the pose has it, 1 = it is there. */ much: number;
  hand: HandKind;
}

/** Nobody is drawn further to the side than this: so both shoulders and both eyes stay in the picture. */
export const MOST = 26;
/** Who sits turns only a little: the lap is drawn from the front. The head may go further. */
export const MOST_SEATED = 14;
/** Who walks to the side turns more, so that the body goes with the legs. */
export const MOST_WALKING = 46;

const turned = (d: number) => d - 360 * Math.round(d / 360);

/** So far the hips go over to the leg that carries, in metres for size 1. */
const HIP_WAY = 0.03;

/** So far the chest turns to the side (degrees), from standing to walking. Who turns more shows the back. */
export const mostOf = (much: number) => lerp(MOST, MOST_WALKING, much);

/** The pose while the person turns round: left and right hand change their work softly, not from one picture to the next. */
function facingPose(pose: Pose, right: number, facing: number | undefined): Pose {
  const k = facing === undefined ? 1 : right > 0 ? facing : 1 - facing;
  if (k >= 0.999 || pose.near === pose.far) return pose;
  // both hands go down to the side of the body first, and then to their new work: a hand never goes through the body
  const far = Math.hypot(...pose.near.to.map((v, i) => v - pose.far.to[i])) > 0.12,
    down = far ? 0.9 * Math.sin(Math.PI * k) ** 0.8 : 0,
    over = (a: Arm, b: Arm) => mixArm(mixArm(a, b, k), { ...REST, behind: undefined }, down);
  return { ...pose, near: over(pose.far, pose.near), far: over(pose.near, pose.far) };
}

export function comicBody(pose0: Pose, m: Moment): Body {
  const { size, T, seed } = m,
    f = frameOf(m.look),
    round = m.round,
    away = round !== undefined ? Math.abs(round) > 90 : Math.abs(m.turn) > 110,
    // the hand that is nearer to us: seen from the front it is the other one than from behind
    right = (round !== undefined ? round : away ? Math.sin(m.turn / 57.3) : m.turn) >= -0.5 !== away,
    pose = facingPose(pose0, right ? 1 : -1, m.facing),
    go = m.steps,
    much = go?.much ?? 0,
    run = !!go?.run,
    ph = go?.phase ?? 0,
    stride = (go?.stride ?? 1.3) / size,
    back = away,
    // 0 = we see the front, 1 = the back
    behind = round !== undefined ? smooth((Math.abs(round) - 30) / 150) : back ? 1 : 0,
    legs = pose.legs ?? 'stand',
    seated = smooth(lowOf(pose)), // 0 = stands, 1 = sits or kneels; between them everything goes over softly
    most = lerp(mostOf(much), MOST_SEATED, seated),
    turn = round ?? (back ? 180 : clamp(m.turn, -most, most)),
    // the shoulders turn a little against the hips
    yaw = (round === undefined && back ? Math.PI : (turn + (run ? 7 : 4) * much * (1 - behind) * Math.cos(ph * Math.PI * 2)) / 57.3),
    dir: 1 | -1 = (round !== undefined ? round : back ? Math.sin(m.turn / 57.3) : turn) >= -0.5 ? 1 : -1,
    near: Side = (dir > 0) !== back ? 'Right' : 'Left',
    far: Side = near === 'Right' ? 'Left' : 'Right',
    // the legs go where the walk goes, also when the chest stays half turned to us
    wayOf = yaw + (turned((go?.way ?? 0) - yaw * 57.3) / 57.3) * much,
    breath = Math.sin(T * 1.55 + seed) * 0.0034 * (m.breath ?? 1),
    // who stands rests on one leg: the hips go over to it and are higher there, the shoulders lean back against it, the other knee gets loose
    weight = weightAt(T, seed) * (m.life ?? 0) * (1 - much) * lerp(1, 0.6, behind),
    load = weight * (1 - lowOf(pose)),
    sway = noise1(T * 0.22, seed + 20) * 0.9,
    lean = ((pose.lean ?? 0) + leanOf(run, go?.manner) * much + noise1(T * 0.3, seed + 21) * 0.5) / 57.3,
    bow = m.reach ? Math.sign(m.reach.to[0]) * 3.5 * m.reach.much : 0, // the body goes along with a hand that reaches out
    side = (((pose.side ?? 0) * dir + sway) * lerp(1, 0.5, seated) + bow) / 57.3,
    up = lerp(f.hips, much > 0 ? hipsAt(ph, stride, run) : f.hips, much) * size,
    down = lerp((m.seat ?? 0.5) + 0.05 * size, 0.33 * size, kneesOf(pose, pose)),
    high = lerp(up, down, lowOf(pose)) - 0.007 * Math.abs(load) * size;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cl = Math.cos(lean),
    sl = Math.sin(lean);
  const at = (l: number, u: number, fr: number): V3 => {
    const U = u > 0 ? u * cl - fr * sl : u,
      F = u > 0 ? fr * cl + u * sl : fr,
      // over to the leg that carries: most at the hips, little at the head, nothing at the feet
      go = l + HIP_WAY * load * (u > 0 ? 1 - 0.6 * clamp(u / 0.68) : 1 - clamp(-u / 0.85)) + 0.012 * (weight - load) * clamp(u / 0.5),
      x = (go * cy + F * sy) * size,
      z = (F * cy - go * sy) * size,
      tip = l * load * (u > 0 ? lerp(0.085, -0.06, clamp(u / 0.43)) : 0.085 * (1 - clamp(-u / 0.35)));
    return [x + (u > 0 ? Math.sin(side) * U * size : 0), high + (U + tip) * size, z];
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
  const hands: Record<Side, Arm> = { [near]: pose.near, [far]: pose.far } as Record<Side, Arm>;
  for (const s of ['Left', 'Right'] as Side[]) {
    const own = s === near ? pose.near : pose.far,
      o = s === 'Left' ? 1 : -1,
      slim = 0.176 - f.shoulder,
      lift = (pose.shrug ?? 0) + breath,
      beat = pose.speaks && (pose.speaks === 'both' || (pose.speaks === 'near') === (s === near)) ? m.talk : 0,
      press = m.accent ?? [0, 0, 0],
      calm = own.hand === 'rest' ? 0.4 : 1;
    // the hand moves softly with the words, never fast and never far
    const to: V3 = [
      own.to[0] - (own.hand === 'join' ? 0 : slim * 0.7) + beat * (press[0] + 0.01 * noise1(T * 1.1, seed + 3)) + 0.003 * calm * noise1(T * 0.5, seed + 7),
      own.to[1] + breath + beat * (press[1] + 0.014 * noise1(T * 1.35, seed + 5)) + 0.004 * calm * noise1(T * 0.45, seed + 9),
      own.to[2] + beat * (press[2] + 0.014 * noise1(T * 1.0, seed + 6)),
    ];
    const S = at(o * f.shoulder, f.shoulderUp + lift, 0),
      P = at(o * own.pole[0], own.pole[1], own.pole[2]),
      O = at(0, 0, 0);
    let W = at(o * to[0], to[1], to[2]),
      pole: V3 = [P[0] - O[0], P[1] - O[1], P[2] - O[2]];
    const free = much * (own.to[1] < 0 ? 1 : 0);
    if (free > 0) {
      // the arm swings in the direction of the walk, against the leg of the same side
      const q = armAt(ph + (s === 'Left' ? 0 : 0.5), run, armsOf(go?.manner)),
        a = q.upper + lean * 0.5,
        b = a + q.bend,
        wide = (run ? 0.05 : 0.035) + 0.02 * slim,
        armWay = lerp(yaw, wayOf, lerp(0.75, 0.2, behind)), // from behind, an arm that goes to the front would lie on the back
        go1 = (v: V3, l: number, r: number, w: number): V3 => [v[0] + (Math.sin(armWay) * Math.sin(r) * l + o * cy * w) * size, v[1] - Math.cos(r) * l * size, v[2] + (Math.cos(armWay) * Math.sin(r) * l - o * sy * w) * size],
        E = go1(S, f.upper, a, wide),
        H = go1(E, f.lower, b, run ? -0.05 : 0);
      W = [lerp(W[0], H[0], free), lerp(W[1], H[1], free), lerp(W[2], H[2], free)];
      const bent: V3 = [E[0] - (S[0] + H[0]) / 2, E[1] - (S[1] + H[1]) / 2, E[2] - (S[2] + H[2]) / 2];
      pole = [lerp(pole[0], bent[0] * 6, free), lerp(pole[1], bent[1] * 6, free), lerp(pole[2], bent[2] * 6, free)];
      // the fingers of a loose hand hang down more than the arm
      const d = armWay - yaw,
        w = run ? b : b * 0.55,
        aim: V3 = [o * Math.sin(d) * Math.sin(w), -Math.cos(w), Math.cos(d) * Math.sin(w)];
      hands[s] = { ...own, hand: free < 0.5 || own.hand === 'hold' ? own.hand : run ? 'fist' : 'rest', to: [own.to[0], own.to[1], lerp(own.to[2], 0, free)], aim: [lerp(own.aim[0], aim[0], free), lerp(own.aim[1], aim[1], free), lerp(own.aim[2], aim[2], free)] };
    }
    if (m.reach && m.reach.side === s && m.reach.much > 0) {
      // the wrist stops a hand before the thing, and the fingers point to it
      const { to: goal, much: near1, hand } = m.reach,
        d: V3 = [goal[0] - S[0], goal[1] - S[1], goal[2] - S[2]],
        l = Math.hypot(...d) || 1,
        way: V3 = [d[0] / l, d[1] / l, d[2] / l],
        rise = Math.sin(Math.PI * near1) * 0.03 * size, // the way of a hand is a bow, never a straight line
        push = hand === 'stop', // the palm lies on the thing, the fingers point up
        long = (hand === 'point' ? 0.175 : 0.125) * size,
        own1 = hands[s],
        // from the room back to the own measures of the person, for the drawing of the hand
        aim: V3 = push ? [0.35, 1, 0.1] : [o * (way[0] * cy - way[2] * sy), way[1], way[0] * sy + way[2] * cy],
        end: V3 = push ? [goal[0] - way[0] * 0.045 * size, goal[1] - 0.085 * size, goal[2]] : [goal[0] - way[0] * long, goal[1] - way[1] * long, goal[2] - way[2] * long];
      W = [lerp(W[0], end[0], near1), lerp(W[1], end[1], near1) + rise, lerp(W[2], end[2], near1)];
      pole = [lerp(pole[0], o * cy * 0.25, near1), lerp(pole[1], -1, near1), lerp(pole[2], 0, near1)];
      hands[s] = { ...own1, hand: near1 < 0.35 ? own1.hand : hand, behind: near1 < 0.3 ? own1.behind : undefined, over: undefined, to: [own1.to[0], own1.to[1], lerp(own1.to[2], 0.16, near1)], aim: [0, 1, 2].map(i => lerp(own1.aim[i], aim[i], near1)) as V3, thumb: near1 < 0.35 ? own1.thumb : [0, 1, 0.2] };
    }
    const r = reach(S, W, f.upper * size, f.lower * size, pole);
    b[`${s}Arm`] = S;
    b[`${s}ForeArm`] = r.joint;
    b[`${s}Hand`] = r.end;
  }
  // ---- legs
  const floor = -high / size,
    feet = {} as Comic['feet'],
    wx = Math.sin(wayOf),
    wz = Math.cos(wayOf),
    drop = (go?.down ?? 0) * much;
  for (const s of ['Left', 'Right'] as Side[]) {
    const o = s === 'Left' ? 1 : -1,
      wide = o * lerp(0.088, 0.07, much),
      H = at(wide, -0.02 * (1 - seated), 0),
      // the feet stay where they are while the hips go from one side to the other
      F0: V3 = [wide * cy * size, 0, -wide * sy * size],
      loose = clamp(-o * load); // this leg carries nothing
    b[`${s}UpLeg`] = H;
    // a point of the foot: metres to the front of the hips and up from the floor, in the direction of the walk
    const foot = (x: number, y: number, out: number): V3 => [F0[0] + (wx * x + o * wz * out) * size, y * size, (wz * x - o * wx * out) * size],
      // the map is seen from above: what is in front of the person lies lower on the paper. The shoe itself is hardly tilted, else it stands on its tip
      lower = (v: V3, z: number): V3 => [v[0], v[1] - drop * z - 0.3 * drop * (v[2] - z), v[2]];
    if (seated < 1) {
      // a leg without weight: the heel comes up a little, the ball of the foot stays on the floor
      const lift = -0.07 * loose * (go?.skirt ? 0.5 : 1),
        ball = (s === near ? -0.01 : 0.02) + FOOT.BALL,
        // who turns round sets one foot after the other
        half = clamp((Math.abs(round ?? 0) - 30) / 130) * 2 - (s === 'Right' ? 0 : 1),
        step = round === undefined || half <= 0 || half >= 1 ? 0 : Math.sin(Math.PI * half) * (go?.skirt ? 0.5 : 1),
        stand = { x: ball - FOOT.BALL * Math.cos(lift) - FOOT.ANKLE * Math.sin(lift), y: FOOT.ANKLE * Math.cos(lift) - FOOT.BALL * Math.sin(lift), pitch: lift, toes: 0, ground: true },
        q = much > 0 ? footAt(ph + (s === 'Left' ? 0 : 0.5), stride, run, liftOf(go?.manner) * (go?.skirt ? 0.45 : 1)) : stand,
        x = lerp(stand.x, q.x, much),
        y = lerp(stand.y + 0.035 * step, q.y, much),
        pitch = lerp(stand.pitch - 0.16 * step, q.pitch, much),
        toes = q.toes * much,
        out = lerp(0.012, run ? -0.03 : -0.018, much),
        turn = lerp(0.3, 0.06, much); // who stands has the toes a little outwards
      const A = foot(x, y, out),
        // from the side a loose knee looks like somebody who sinks down: then the leg is nearly straight
        straight = round === undefined ? 0 : 0.8 * (1 - much) * Math.abs(Math.sin(yaw)),
        K1 = reach(H, A, 0.41 * size, 0.405 * size, [wx + (0.12 + 0.5 * loose) * o * cy, 0, wz]),
        K0 = { joint: mix(K1.joint, [(H[0] + A[0]) / 2, (H[1] + A[1]) / 2, (H[2] + A[2]) / 2], straight), end: K1.end },
        K = { joint: lower(K0.joint, K0.joint[2]), end: lower(K0.end, K0.end[2]) },
        on = (u: number, v: number, a: number): V3 => lower(foot(x + (u * Math.cos(a) - v * Math.sin(a)) * Math.cos(turn), y + u * Math.sin(a) + v * Math.cos(a), out + u * Math.sin(turn)), A[2]);
      b[`${s}Leg`] = K.joint;
      b[`${s}Foot`] = K.end;
      const bx = x + (FOOT.BALL * Math.cos(pitch) + FOOT.ANKLE * Math.sin(pitch)) * Math.cos(turn),
        by = y + FOOT.BALL * Math.sin(pitch) - FOOT.ANKLE * Math.cos(pitch);
      feet[s] = { heel: on(-FOOT.HEEL, -FOOT.ANKLE, pitch), ball: on(FOOT.BALL, -FOOT.ANKLE, pitch), toe: lower(foot(bx + FOOT.TOES * Math.cos(toes) * Math.cos(turn), by + FOOT.TOES * Math.sin(toes), out + (FOOT.BALL + FOOT.TOES) * Math.sin(turn)), A[2]) };
      b[`${s}ToeBase`] = feet[s].ball;
    }
    if (seated > 0) {
      const kneel = kneesOf(pose, pose),
        sits = 1 - kneel,
        // trousers show both legs: the knees are a little lower than the lap
        knee = at(o * (f.woman ? 0.12 : 0.15), f.woman ? 0 : lerp(-0.02, -0.115, sits), lerp(0.3, 0.4, sits)),
        F = at(o * 0.1, floor + 0.07, lerp(0.05, 0.4, sits)),
        t: V3 = [F[0] + (sy * 0.13 + o * 0.05 * cy) * size, F[1] - 0.05 * size, F[2] + 0.13 * cy * size],
        sole = F[1] - 0.082 * size,
        to = { heel: [F[0] - sy * 0.055 * size, sole, F[2] - cy * 0.055 * size] as V3, ball: [t[0], sole, t[2]] as V3, toe: [t[0] + sy * 0.05 * size, sole, t[2] + 0.05 * cy * size] as V3 },
        go1 = (from: V3 | undefined, q: V3): V3 => (from && seated < 1 ? mix(from, q, seated) : q);
      b[`${s}Leg`] = go1(b[`${s}Leg`], knee);
      b[`${s}Foot`] = go1(b[`${s}Foot`], F);
      b[`${s}ToeBase`] = go1(b[`${s}ToeBase`], t);
      feet[s] = seated < 1 ? { heel: mix(feet[s].heel, to.heel, seated), ball: mix(feet[s].ball, to.ball, seated), toe: mix(feet[s].toe, to.toe, seated) } : to;
    }
  }
  b.comic = { pose: much > 0 || m.reach ? { ...pose, near: hands[near], far: hands[far] } : pose, frame: f, size, yaw, back, round: round === undefined ? undefined : Math.abs(round), dir, at, near, far, step: ph, walks: much, run, sideways: much * Math.abs(Math.sin(wayOf)), feet };
  return b;
}

/** So many seconds it takes until a new pose has come and the hand is quiet again. Sitting down and standing up take a little longer. */
export const CHANGE = 0.85;
export const changing = (since: number) => smooth(since / CHANGE);

const REACH = 0.48; // a hand needs so long
/** 0 to 1 for a hand: it leaves softly, goes a little too far and comes back. Real hands are never exact at once. */
const settle = (t: number, over: number) => smooth(t / REACH) + over * Math.sin(Math.PI * clamp((t - REACH * 0.72) / 0.42)) ** 2;
const howFar = (a: Arm, b: Arm) => Math.hypot(a.to[0] - b.to[0], a.to[1] - b.to[1], a.to[2] - b.to[2]);

/** One pose goes over into the next, in the order of real people: first the body starts, then the hand that works, last the other one.
 *  (Eyes and head go even earlier, see `person` in ../scene.ts.) */
export function passing(a: Pose, b: Pose, since: number): Pose {
  if (since <= 0) return a;
  if (since >= CHANGE) return b;
  const seat = (a.legs ?? 'stand') !== (b.legs ?? 'stand'),
    body = mixPose(a, b, smooth(since / (seat ? CHANGE : 0.5))),
    one = (p: Arm, q: Arm, late: number): Arm => {
      const t = Math.max(0, since - late) * (seat ? 0.68 : 1), // who sits down moves the arms with the body
        k = settle(t, seat ? 0 : 0.055),
        far = howFar(p, q),
        // a long way up goes round in front of the body, else the elbow would jump
        arc = Math.sin(Math.PI * smooth(t / REACH)) * (Math.min(1, far / 0.4) + 2 * smooth((far - 0.42) / 0.3)) * (p.behind || q.behind ? 0 : 1),
        m = mixArm(p, q, clamp(k));
      // over the goal and back, and in a bow to the front
      return { ...m, to: [lerp(p.to[0], q.to[0], k) + 0.025 * arc, lerp(p.to[1], q.to[1], k), lerp(p.to[2], q.to[2], k) + 0.045 * arc] };
    },
    first = howFar(a.near, b.near) >= howFar(a.far, b.far);
  return {
    ...body,
    near: one(a.near, b.near, first ? 0.04 : 0.1),
    far: one(a.far, b.far, first ? 0.1 : 0.04),
    // who sits down or stands up bends to the front first
    lean: (body.lean ?? 0) + (seat ? 15 * Math.sin(Math.PI * smooth(since / CHANGE)) : 0),
  };
}
