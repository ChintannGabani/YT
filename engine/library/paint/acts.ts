// What people do. An act = a recording of a real person, and hands that go to a point: to the mouth, to a door, to the doll.
// So the body lives (weight, breath, balance) and the hands tell the story.
import { StudioError, clamp, didYouMean, lerp, noise1, smooth } from '../../src/util.ts';
import { add, sub, type V3 } from './kit.ts';
import { copy, crossLegs, hand, loadMove, openBody, type Body, type Side } from './moves.ts';
import type { HandKind } from './people.ts';
import type { Look, Mood } from './pen.ts';

/** The moment of an act. */
export interface Now {
  /** Seconds since the act began. */ t: number;
  /** Seconds of the film: for breath and trembling. */ T: number;
  /** Every person has another number, so two people never move the same way. */ seed: number;
  /** 1 = grown up. */ size: number;
  turn: number;
  look: Look;
}

/** Where a hand goes. The point is given from a joint of the body: forward, up, and out to the side of this hand, in metres. */
interface Goal {
  from: 'Neck' | 'Head' | 'Hips';
  forward: number;
  up: number;
  out: number;
  kind?: HandKind;
  /** How much of it: 0 = the recording. */ k?: number;
  /** The elbow goes out to the side, not down: for a hand at the forehead. */ wing?: boolean;
}

interface HeadMove {
  yaw?: number;
  pitch?: number;
  tilt?: number;
}

export interface Act {
  note: string;
  move: string | ((l: Look) => string);
  speed?: number;
  /** "main" is the hand that the viewer sees best and that is free. */ main?: (n: Now) => Goal;
  other?: (n: Now) => Goal;
  head?: (n: Now) => HeadMove;
  /** The eyes: x to the front, y up. */ eyes?: [number, number] | ((n: Now) => [number, number]);
  /** Trembling of the whole body. */ shake?: number;
  mood?: Mood;
  /** It ends by itself after so many seconds. */ ends?: number;
  /** On the ground with crossed legs. */ crossed?: boolean;
  /** Sits on something: a stool is put under the person. */ seat?: boolean;
  /** Work that goes on step by step: when a shot begins with it, it begins there and is not already done. */ fresh?: boolean;
}

const g = (from: Goal['from'], forward: number, up: number, out: number, kind: HandKind = 'rest', k = 1): Goal => ({
  from,
  forward,
  up,
  out,
  kind,
  k,
});

/** Goes there in "d" seconds. */
const go = (n: Now, d = 0.45, from = 0) => smooth((n.t - from) / d);
const wave = (t: number, speed: number, a: number) => a * Math.sin(t * speed * Math.PI * 2);

/** Small unrest of a hand that waits. */
const alive = (n: Now, i: number, a = 0.012) => a * noise1(n.T * 0.9 + n.seed, i);

/** 0 to 1 to 0 at certain seconds: a knock, a press. */
const hits = (t: number, at: number[], d = 0.12) => at.reduce((v, a) => Math.max(v, 1 - Math.min(1, Math.abs(t - a) / d)), 0);
const stands = (l: Look) => (l.age === 'child' ? 'wait' : 'stand');

/** 0 = the brush is at the doll, 1 = it is in the bowl and takes new colour. */
export const dips = (t: number) => smooth(clamp(Math.sin(t * 0.8 - 1.1) * 3 - 1.7));

export const ACTS: Record<string, Act> = {
  stand: { note: 'stands, shifts the weight, breathes', move: stands },
  wait: { note: 'waits and gets impatient', move: 'wait' },
  talk: { note: 'speaks with the hands', move: 'talk' },
  tell: { note: 'tells a story: both hands draw it in the air', move: 'explain' },
  argue: { note: 'is angry with somebody, arms fly', move: 'argue' },
  look: { note: 'looks round for something', move: 'look' },
  afraid: { note: 'draws back, hands before the body', move: 'scared', mood: 'scared' },
  cry: { note: 'weeps, the shoulders shake', move: 'cry', mood: 'cry', head: () => ({ pitch: 16 }) },
  pick: { note: 'bends down and picks something up', move: 'pick-up' },
  comfort: { note: 'lays an arm round somebody', move: 'comfort' },
  sit: { note: 'sits on a stool', move: 'sit', seat: true },
  'sit-talk': { note: 'sits and speaks', move: 'sit-talk', seat: true },
  'sit-think': { note: 'sits, chin in the hand', move: 'sit-chin', seat: true },
  grief: { note: 'sits, the head sinks', move: 'sit-grief', seat: true, head: () => ({ pitch: 18 }), mood: 'sad' },
  floor: {
    note: 'sits on the ground with crossed legs, the hands lie in the lap',
    move: 'sit',
    crossed: true,
    main: n => g('Hips', 0.31, 0.13 + alive(n, 1, 0.006), 0.05),
    other: n => g('Hips', 0.29, 0.12 + alive(n, 2, 0.006), 0.09),
  },
  'floor-talk': { note: 'sits on the ground and speaks', move: 'sit-talk', crossed: true },
  lean: { note: 'sits on the ground and leans back, knees up', move: 'floor' },

  lift: {
    note: 'holds the lamp up and looks',
    move: stands,
    main: n => g('Neck', 0.46, lerp(-0.2, 0.28, go(n, 0.7)) + alive(n, 1, 0.014), 0.12),
    head: () => ({ pitch: -5 }),
  },
  point: { note: 'points in front', move: stands, main: n => g('Neck', 0.62, lerp(-0.2, 0.0, go(n, 0.35)) + alive(n, 1), 0.02, 'point') },
  stop: { note: 'open hand in front: wait', move: stands, main: n => g('Neck', 0.48, lerp(-0.2, 0.06, go(n, 0.28)), 0.05, 'open') },
  wave: { note: 'waves', move: stands, main: n => g('Neck', 0.2, 0.36, 0.2 + wave(n.t, 1.7, 0.09), 'open', go(n, 0.4)) },
  come: {
    note: 'calls somebody nearer with the hand',
    move: stands,
    main: n => g('Neck', 0.42 + wave(n.t, 1.3, 0.07), -0.02 + wave(n.t + 0.2, 1.3, 0.05), 0.04, 'open', go(n, 0.4)),
  },
  call: {
    note: 'shouts with one hand at the mouth',
    move: stands,
    other: n => g('Head', 0.16, -0.15, 0.09, 'open', go(n, 0.3)),
    head: () => ({ pitch: -8 }),
  },
  listen: {
    note: 'hand behind the ear, stands very still',
    move: stands,
    speed: 0.5,
    main: n => g('Head', -0.02, 0.04, 0.19, 'open', go(n, 0.5)),
    head: n => ({ tilt: 7 * go(n, 0.6), yaw: 8 * go(n, 0.6) }),
  },
  peer: {
    note: 'hand over the eyes, looks far',
    move: stands,
    main: n => ({ ...g('Head', 0.11, 0.15, 0.13, 'flat', go(n, 0.4)), wing: true }),
  },
  knock: {
    note: 'knocks three times',
    move: stands,
    main: n => g('Neck', 0.4 + 0.09 * hits(n.t, [0.45, 0.8, 1.15]), 0.02, 0.05, 'fist', go(n, 0.3)),
    ends: 1.9,
  },
  bang: {
    note: 'beats on a door with both fists',
    move: 'scared',
    main: n => g('Neck', 0.38 + 0.12 * Math.max(0, Math.sin(n.t * 11)), 0.08, 0.1, 'fist'),
    other: n => g('Neck', 0.38 + 0.12 * Math.max(0, -Math.sin(n.t * 11)), 0.08, 0.1, 'fist'),
    mood: 'scared',
  },
  push: {
    note: 'pushes a door with both hands',
    move: stands,
    main: n => g('Neck', lerp(0.34, 0.54, go(n, 1.2, 0.3)), -0.04, 0.13, 'open', go(n, 0.35)),
    other: n => g('Neck', lerp(0.34, 0.54, go(n, 1.2, 0.3)), -0.02, 0.13, 'open', go(n, 0.35)),
  },
  pull: {
    note: 'pulls a door, a chain, a drawer',
    move: stands,
    main: n => g('Neck', lerp(0.52, 0.24, go(n, 0.9, 0.4)), -0.14, 0.04, 'fist', go(n, 0.35)),
  },
  reach: {
    note: 'one hand goes slowly to something',
    move: stands,
    main: n => g('Neck', lerp(0.2, 0.6, go(n, 1.8)), lerp(-0.25, -0.02, go(n, 1.6)) + alive(n, 1, 0.016), 0.03, 'open'),
  },
  shiver: {
    note: 'arms round the body, trembles',
    move: 'stand-old',
    shake: 0.006,
    main: n => g('Neck', 0.17, -0.17, -0.13, 'rest', go(n, 0.5)),
    other: n => g('Neck', 0.19, -0.22, -0.13, 'rest', go(n, 0.5)),
    head: () => ({ pitch: 9 }),
  },
  freeze: { note: 'stops in the middle of everything, stiff', move: 'scared', speed: 0.06, mood: 'shock' },
  gasp: {
    note: 'both hands to the mouth',
    move: stands,
    main: n => g('Head', 0.16, -0.1, 0.035, 'flat', go(n, 0.22)),
    other: n => g('Head', 0.15, -0.12, 0.03, 'flat', go(n, 0.26)),
    mood: 'shock',
  },
  hide: {
    note: 'hides the face in the hands',
    move: 'cry',
    main: n => g('Head', 0.17, 0.02, 0.05, 'flat', go(n, 0.4)),
    other: n => g('Head', 0.17, 0.02, 0.05, 'flat', go(n, 0.45)),
    head: () => ({ pitch: 20 }),
    mood: 'cry',
  },
  think: {
    note: 'hand at the chin',
    move: stands,
    main: n => g('Head', 0.14, -0.14 + alive(n, 2, 0.008), 0.01, 'fist', go(n, 0.5)),
    other: n => g('Neck', 0.17, -0.27, -0.1, 'rest', go(n, 0.5)),
    head: () => ({ pitch: 5, tilt: 4 }),
  },
  pray: {
    note: 'folded hands',
    move: stands,
    main: n => g('Neck', 0.24, -0.08, 0.012, 'flat', go(n, 0.5)),
    other: n => g('Neck', 0.24, -0.08, 0.012, 'flat', go(n, 0.5)),
    head: () => ({ pitch: 12 }),
  },
  scratch: {
    note: 'scratches the head',
    move: stands,
    main: n => g('Head', -0.03, 0.19 + wave(n.t, 3.2, 0.012), 0.11, 'rest', go(n, 0.4)),
    head: () => ({ tilt: -5 }),
  },
  fold: {
    note: 'arms crossed',
    move: stands,
    main: n => g('Neck', 0.18, -0.2, -0.13, 'rest', go(n, 0.5)),
    other: n => g('Neck', 0.21, -0.17, -0.11, 'rest', go(n, 0.55)),
  },
  hips: {
    note: 'hands on the hips',
    move: stands,
    main: n => g('Hips', 0.03, 0.02, 0.19, 'fist', go(n, 0.5)),
    other: n => g('Hips', 0.03, 0.02, 0.19, 'fist', go(n, 0.5)),
  },
  carry: {
    note: 'both hands hold something in front',
    move: stands,
    main: () => g('Neck', 0.3, -0.27, 0.1, 'flat'),
    other: () => g('Neck', 0.3, -0.27, 0.1, 'flat'),
  },
  phone: { note: 'speaks on the telephone', move: 'talk', main: () => ({ ...g('Head', 0.03, -0.03, 0.16, 'fist'), wing: true }) },
  read: {
    note: 'reads a paper',
    move: stands,
    main: n => g('Neck', 0.3, -0.13 + alive(n, 1), 0.07, 'pinch', go(n, 0.5)),
    other: n => g('Neck', 0.3, -0.13 + alive(n, 1), 0.07, 'pinch', go(n, 0.5)),
    head: () => ({ pitch: 17 }),
    eyes: [0.25, -0.6],
  },
  eat: {
    note: 'sits on the ground and eats with the hand',
    move: 'sit',
    crossed: true,
    main: n => {
      const u = 0.5 - 0.5 * Math.cos(n.t * 2.4);
      return g('Head', lerp(0.24, 0.15, u), lerp(-0.42, -0.1, u), 0.02, 'pinch');
    },
    head: () => ({ pitch: 12 }),
  },
  drink: {
    note: 'drinks from a cup',
    move: stands,
    main: n => {
      const u = smooth(clamp(Math.sin(n.t * 1.5 - 0.4) * 2));
      return g('Head', lerp(0.26, 0.16, u), lerp(-0.3, -0.06, u), 0.02, 'fist');
    },
  },
  warm: {
    note: 'both hands round a hot cup, near the face',
    move: stands,
    main: () => g('Neck', 0.24, -0.06, 0.03, 'fist'),
    other: () => g('Neck', 0.24, -0.07, 0.035, 'fist'),
    head: () => ({ pitch: 9 }),
  },
  stir: {
    note: 'stirs in a pot',
    move: stands,
    main: n => g('Neck', 0.36 + wave(n.t, 0.9, 0.05), -0.3, 0.02 + wave(n.t + 0.28, 0.9, 0.06), 'fist'),
    head: () => ({ pitch: 18 }),
    eyes: [0.3, -0.6],
  },
  write: {
    note: 'sits and writes',
    move: 'sit',
    seat: true,
    main: n => g('Neck', 0.3 + 0.02 * Math.sin(n.t * 9), -0.33, 0.02 + 0.03 * ((n.t * 0.4) % 1), 'pinch'),
    head: () => ({ pitch: 22 }),
    eyes: [0.3, -0.7],
  },
  salute: { note: 'salutes', move: stands, speed: 0.4, main: n => ({ ...g('Head', 0.05, 0.13, 0.17, 'flat', go(n, 0.25)), wing: true }) },
  shrug: {
    note: 'open hands to both sides: who knows?',
    move: stands,
    main: n => g('Neck', 0.2, lerp(-0.3, -0.1, go(n, 0.3)), 0.3, 'open'),
    other: n => g('Neck', 0.2, lerp(-0.3, -0.1, go(n, 0.3)), 0.3, 'open'),
    head: () => ({ tilt: 9 }),
  },
  belly: {
    note: 'laughs with both hands on the belly',
    move: stands,
    main: n => g('Hips', 0.17, 0.08 + wave(n.t, 3.4, 0.012), 0.06),
    other: n => g('Hips', 0.17, 0.06 + wave(n.t, 3.4, 0.012), 0.06),
    head: n => ({ pitch: -10 + wave(n.t, 3.4, 4) }),
    mood: 'laugh',
  },
  cheer: {
    note: 'both arms up',
    move: stands,
    main: n => g('Neck', 0.08, 0.46 + wave(n.t, 2.2, 0.04), 0.2, 'open', go(n, 0.3)),
    other: n => g('Neck', 0.08, 0.46 + wave(n.t + 0.1, 2.2, 0.04), 0.2, 'open', go(n, 0.3)),
    mood: 'happy',
  },
  wonder: {
    note: 'holds the thing of the hand before the chest and looks at it',
    move: stands,
    main: n => g('Neck', 0.32, -0.08 + alive(n, 1), 0.03, 'fist', go(n, 0.6)),
    head: () => ({ pitch: 13 }),
    eyes: [0.25, -0.5],
  },
  palm: {
    note: 'holds out the open, empty hand and looks at it',
    move: stands,
    main: n => g('Neck', 0.36, -0.14 + alive(n, 1), 0.03, 'open', go(n, 0.6)),
    head: () => ({ pitch: 16 }),
    eyes: [0.25, -0.6],
  },

  shape: {
    note: 'the potter: sits on the ground, both hands form clay on the wheel',
    move: 'sit',
    crossed: true,
    main: n => g('Hips', 0.53, 0.15 + wave(n.t, 0.28, 0.035), 0.085 + wave(n.t, 0.14, 0.012), 'rest'),
    other: n => g('Hips', 0.53, 0.15 + wave(n.t + 0.3, 0.28, 0.035), 0.085, 'rest'),
    head: () => ({ pitch: 20 }),
    eyes: [0.3, -0.7],
  },
  press: {
    note: 'the potter: both thumbs go into the clay, two times. Two presses are two eyes',
    move: 'sit',
    crossed: true,
    main: n => g('Hips', 0.5 + 0.035 * hits(n.t, [0.42, 1.07], 0.22), 0.2, 0.03, 'fist'),
    other: n => g('Hips', 0.5 + 0.035 * hits(n.t, [0.42, 1.07], 0.22), 0.2, 0.03, 'fist'),
    head: () => ({ pitch: 18 }),
    eyes: [0.3, -0.7],
    fresh: true,
  },
  paint: {
    note: 'the potter: holds a doll in one hand and paints it with the brush in the other',
    move: 'sit',
    crossed: true,
    other: n => g('Neck', 0.35, -0.26 + alive(n, 4, 0.006), 0.15 + alive(n, 5, 0.005), 'fist'),
    main: () => g('Neck', 0.3, -0.1, 0.05, 'pinch'),
    head: n => ({ pitch: lerp(21, 17, dips(n.t)), yaw: lerp(10, -30, dips(n.t)) }),
    eyes: n => [lerp(0.35, -0.5, dips(n.t)), -0.9],
    fresh: true,
  },

  still: { note: 'for the dead: stands, does not breathe', move: 'stand', speed: 0.12 },
  hang: {
    note: 'for the dead: arms hang, the head sinks',
    move: 'stand',
    speed: 0.22,
    head: n => ({ pitch: 34 + 3 * noise1(n.T * 0.5, 3), tilt: 5 }),
  },
  tilt: {
    note: 'for the dead: the head lies on the shoulder',
    move: 'stand',
    speed: 0.18,
    head: n => ({ tilt: 34 * smooth(n.t / 1.6), pitch: 6 }),
  },
  stretch: {
    note: 'for the dead: both arms reach for you',
    move: 'stand',
    speed: 0.25,
    main: n => g('Neck', 0.56, lerp(-0.5, 0.0, go(n, 1.8)) + alive(n, 1, 0.03), 0.1, 'open'),
    other: n => g('Neck', 0.54, lerp(-0.5, -0.05, go(n, 2.2)) + alive(n, 2, 0.03), 0.1, 'open'),
    head: () => ({ tilt: 12 }),
  },
};

/** Acts of the other drawings that have no recording here yet, and what to take instead. */
export const NOT_YET: Record<string, string> = {
  ear: 'listen',
  search: 'look',
  peek: 'look',
  squat: 'floor',
  kneel: 'floor',
  corner: 'floor',
  crawl: 'drag as a way of walking',
  sleep: 'grief',
  lie: 'grief',
  wake: 'gasp',
  bed: 'sit',
  roll: 'stir',
  rock: 'carry',
  brush: 'stir',
};

/** Ways of walking: which recording, and how fast in metres a second. */
export const WALKS: Record<string, { move: string; speed: number; note: string }> = {
  normal: { move: 'walk', speed: 1.15, note: 'walks' },
  old: { move: 'walk', speed: 0.93, note: 'old people: the back is bent, the steps are steady' },
  tired: { move: 'walk-old', speed: 0.55, note: 'very old, ill or tired: short steps' },
  careful: { move: 'walk-careful', speed: 0.75, note: 'looks where to step' },
  creep: { move: 'creep', speed: 0.55, note: 'on tiptoe, nobody should hear it' },
  limp: { move: 'limp', speed: 0.6, note: 'one leg hurts' },
  drag: { move: 'drag', speed: 0.5, note: 'the dead: drags the feet' },
  run: { move: 'run', speed: 2.9, note: 'runs' },
};

export const walkOf = (l: Look, style?: string) => {
  const name = style && style !== 'normal' ? style : l.ghost ? 'drag' : l.age === 'old' ? 'old' : 'normal',
    w = WALKS[name];
  if (!w)
    throw new StudioError(
      `There is no way of walking "${style}".${didYouMean(String(style), Object.keys(WALKS))} Ways: ${Object.keys(WALKS).join(', ')}`,
    );
  return w;
};

export interface Pose {
  b: Body;
  hands: Record<Side, HandKind>;
  head: HeadMove;
  eyes?: [number, number];
  mood?: Mood;
}

/** 1 = a grown man. */
export const sizeOf = (l: Look): number =>
  l.age === 'child' ? 0.66 : l.sex === 'f' ? 0.95 : l.age === 'old' ? 0.95 : l.build === 'big' ? 1.03 : 1;
/** In these recordings somebody already plays an old person, so the back is not bent a second time. */
const BENT = ['stand-old', 'walk-old'];

/** How far the back of an old person is bent in a recording. */
export const bendOf = (l: Look, move: string): number =>
  l.age !== 'old' || BENT.includes(move) ? 0 : move === 'floor' || move.startsWith('sit') ? 0.16 : move.startsWith('walk') ? 0.38 : 0.2;

/** The body in an act at a moment. "busy" = a hand that carries something and must stay free of the act. */
export function poseOf(name: string, n: Now, busy: Partial<Record<Side, boolean>> = {}): Pose {
  const act = ACTS[name] ?? ACTS.stand,
    m = loadMove(typeof act.move === 'string' ? act.move : act.move(n.look)),
    size = sizeOf(n.look);
  const from = act.move === 'scared' && act.speed ? 1.1 : m.once ? 0 : (n.seed * 1.7) % m.seconds;
  const b = copy(
    openBody(m, from + n.t * (act.speed ?? 1) * (n.look.age === 'old' && !m.once ? 0.85 : 1), {
      turn: n.turn,
      tall: 0.93 * size,
      wide: 0.95 * size,
      bend: bendOf(n.look, m.name),
    }),
  );
  if (act.crossed) crossLegs(b, size, n.turn);
  const near: Side = b.LeftArm[2] >= b.RightArm[2] ? 'Left' : 'Right',
    main: Side = busy[near] && !busy[other(near)] && !act.other ? other(near) : near,
    hands: Record<Side, HandKind> = { Left: 'rest', Right: 'rest' };
  if (act.main) hands[main] = place(b, main, act.main(n), size);
  if (act.other) hands[other(main)] = place(b, other(main), act.other(n), size);
  if (act.shake)
    for (const j of ['Head', 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm'] as const)
      b[j] = add(b[j], [act.shake * noise1(n.T * 22, 1), act.shake * noise1(n.T * 25, 2), 0]);
  return { b, hands, head: act.head?.(n) ?? {}, eyes: typeof act.eyes === 'function' ? act.eyes(n) : act.eyes, mood: act.mood };
}

export const other = (s: Side): Side => (s === 'Left' ? 'Right' : 'Left');

/** Puts one hand to its goal. */
function place(b: Body, side: Side, q: Goal, size: number): HandKind {
  const s = side === 'Left' ? 1 : -1,
    wing = q.wing ? add(add([0, 0.25, 0], b.side, 1.0 * s), b.fwd, 0.15) : undefined;
  hand(b, side, goalAt(b, side, q, size), q.k ?? 1, wing);
  return (q.k ?? 1) > 0.45 ? (q.kind ?? 'rest') : 'rest';
}

export function goalAt(
  b: Body,
  side: Side,
  q: { from: 'Neck' | 'Head' | 'Hips'; forward: number; up: number; out: number },
  size: number,
): V3 {
  return add(add(add(b[q.from], b.fwd, q.forward * size), [0, q.up * size, 0]), b.side, q.out * size * (side === 'Left' ? 1 : -1));
}

/** How a carried thing is held when the act does not need the hand. raise: 0 = low, 1 = over the head. */
export function carry(b: Body, side: Side, thing: string, size: number, T: number, raise = 0, stick?: V3 | null): HandKind {
  const s = side === 'Left' ? 1 : -1;
  if (thing === 'lathi' && stick) {
    // the hand lies on the stick, whose foot stands on the ground
    const top = add(stick, unitTo(stick, add(add(b.Neck, b.fwd, 0.3 * size), b.side, 0.2 * size * s)), 1.0 * size);
    hand(b, side, top, 1, add(add([0, -1, 0], b.fwd, -0.5), b.side, 0.4 * s));
    return 'fist';
  }
  if (thing === 'lalten') {
    const at = add(add(add(b.Neck, b.fwd, lerp(0.44, 0.62, raise) * size), b.side, lerp(0.1, 0.2, raise) * size * s), [
      0,
      (lerp(-0.34, 0.16, raise) + 0.012 * noise1(T * 7, 3)) * size,
      0,
    ]);
    hand(b, side, at, 1, add(add([0, -1, 0], b.fwd, -0.35), b.side, 0.45 * s));
    return 'fist';
  }
  if (thing === 'torch') {
    hand(b, side, goalAt(b, side, { from: 'Neck', forward: 0.36, up: lerp(-0.2, 0.05, raise), out: 0.06 }, size), 1);
    return 'fist';
  }
  if (thing === 'jholi') return 'fist';
  hand(b, side, goalAt(b, side, { from: 'Neck', forward: 0.3, up: lerp(-0.22, 0.12, raise), out: 0.05 }, size), 1);
  return thing === 'kuchi' || thing === 'chitthi' ? 'pinch' : thing === 'diya' ? 'flat' : 'fist';
}

const unitTo = (a: V3, b: V3): V3 => {
  const d = sub(b, a),
    l = Math.hypot(...d) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
};
