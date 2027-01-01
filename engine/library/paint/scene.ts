// Reads the scenes of a film: who stands where, walks, looks, holds and says what, and where the camera stands.
// A scene goes on from shot to shot: people stay where they walked to, a lamp that is out stays out.
import type { ActionSpec, SceneSpec, TimedLine, TimedShot, Timeline } from '../../src/types.ts';
import { StudioError, clamp, didYouMean, hashStr, lerp, noise1, rnd, smooth } from '../../src/util.ts';
import { ACTS, NOT_YET, bendOf, carry, dips, goalAt, other, poseOf, sizeOf, walkOf } from './acts.ts';
import { CHANGE, FASTEST_WALK, POSES, accentAt, blinkAt, changing, comicBody, footfalls, glanceAt, hearingAt, mixPose, mostOf, passing, phaseAt, poseName, strideFor, wholeSteps, type Manner, type Pose, type Reaching, type Steps } from './comic/index.ts';
import { add, ease, mid, sub, type P2, type V3 } from './kit.ts';
import { UPPER, blend, contacts, copy, hand, loadMove, openBody, reach, stepAt, type Body, type Side } from './moves.ts';
import type { Doing, HandKind, Held } from './people.ts';
import { MOODS, type Face, type Look, type Mood } from './pen.ts';
import { placeOf, type PaintPlace, type Spot } from './place.ts';
import { followAll, type Follow, type Pull } from './swing.ts';
import { BRUSH, DOLL, THINGS } from './things.ts';
import { COMIC_NEAR, COMIC_SIZES, EYE, SIZES, depthOf, type View } from './view.ts';

// ------------------------------------------------------------------ what a film can write
export type Where = string | [number, number];
export interface PaintActor {
  who: string;
  at?: Where;
  face?: string | number;
  act?: string;
  mood?: string;
  /** Thing in the right hand. */ hold?: string;
  /** Thing in the left hand. */ left?: string;
  hidden?: boolean;
  style?: string;
}

export interface PaintCamera {
  look?: string | string[] | [number, number];
  size?: string | number;
  move?: string;
  amount?: number;
  /** Person on the left or the right part of the picture. */ side?: 'left' | 'right';
  /** The face stays seen from the side. */ profile?: boolean;
}

export interface Person {
  name: string;
  note?: string;
  look: Look;
  voice?: string;
}

export interface PaintBox {
  paint: Record<string, PaintPlace>;
  /** Mark of the code of every place. */ marks: Record<string, string>;
  people: Record<string, Person>;
  version: string;
}

type Action = ActionSpec & { t: number; speed?: number };

/** Something that begins at a second and holds until the next one. */
interface Key<T> {
  t: number;
  v: T;
  dur?: number;
}

const now = <T,>(keys: Key<T>[], t: number): Key<T> | null => {
  let k: Key<T> | null = null;
  for (const q of keys)
    if (q.t <= t + 1e-6) k = q;
    else break;
  return k;
};

const before = <T,>(keys: Key<T>[], t: number): Key<T> | null => {
  let a: Key<T> | null = null,
    b: Key<T> | null = null;
  for (const q of keys)
    if (q.t <= t + 1e-6) {
      a = b;
      b = q;
    } else break;
  return a;
};

const put = <T,>(keys: Key<T>[], k: Key<T>) => {
  while (keys.length && keys[keys.length - 1].t >= k.t) keys.pop();
  keys.push(k);
};

interface Walk {
  t0: number;
  t1: number;
  from: P2;
  to: P2;
  move: string;
  speed: number;
  turn: number;
}

/** One person in one shot: everything they do, in the order of time. */
export interface Track {
  id: string;
  look: Look;
  size: number;
  seed: number;
  style?: string;
  x: number;
  z: number;
  walks: Walk[];
  turns: Key<number>[];
  acts: Key<string>[];
  moods: Key<Mood>[];
  looks: Key<Where | null>[];
  right: Key<string | null>[];
  left: Key<string | null>[];
  shown: Key<number>[];
  lamp: Key<number>[];
  lines: TimedLine[];
  /** Comic people: in which hand a thing is, and hands on their way to something. */ grip: Key<Side | null>[];
  reaches: Reach[];
}

/** A hand goes to a thing (t0 to on), stays there (until off) and comes back. */
export interface Reach {
  t0: number;
  on: number;
  off: number;
  /** The point in the room at a moment of the shot. */ at: (t: number) => V3;
  side: Side;
  hand: Reaching['hand'];
  what: 'touch' | 'take' | 'put' | 'give' | 'get';
  /** The thing belongs to the place. */ place?: boolean;
  name: string;
  sound?: [string, number];
}

export interface Card {
  kind: 'time' | 'word' | 'letter';
  text: string;
  sub?: string;
  side?: string;
  t0: number;
  t1: number;
  a: Action;
}

export interface ShotPlan {
  shot: TimedShot;
  scene: number;
  placeId: string;
  place: PaintPlace;
  time: string;
  weather: string;
  tracks: Track[];
  cams: { t: number; spec: PaintCamera }[];
  cards: Card[];
  fx: Action[];
  /** Things of the place that appear, turn or burn: a number for every moment. */ states: Record<string, Key<number>[]>;
  /** Things that somebody let fall. */ fallen: Fallen[];
  /** Worked out when somebody asks for them the first time. */ stools?: { at: V3; high: number }[];
  follow: Map<string, Follow[]>;
  eyes: Map<string, Key<{ v: Where | null; own: boolean }>[]>;
  steady: Map<string, V3>;
}

/** A thing on its way to the ground. "from" = the hand that let it go; "out" = seconds until its flame is dead (0 = it burns on). */
interface Fallen {
  name: string;
  t: number;
  who: string;
  side: Side;
  dir: number;
  out: number;
  from: V3 | null;
  gone: number;
}

export interface FallenNow {
  name: string;
  at: V3;
  /** Metres between the hand and the ground when it was let go. */ grip: number;
  /** How far it lies on its side, in radians. */ angle: number;
  on: number;
  /** Seconds since it hit the ground. */ since: number;
}

/** A person at one moment, ready to be drawn. x, z = where they stand. */
export interface Actor {
  id: string;
  look: Look;
  size: number;
  x: number;
  z: number;
  body: Body;
  face: Face;
  dir: 1 | -1;
  doing: Doing;
  shown: number;
  /** Seconds since the person appeared or went. */ since: number;
  act: string;
  moving: number;
  speaks: boolean;
  /** The lamp in the hand: which hand, how strong, and where its flame is (metres, from the place where the person stands). */ lamp: {
    side: Side;
    power: number;
    color: string;
    at: V3;
  } | null;
}

export type Talk = (who: string, t: number) => { line: TimedLine; open: number; round?: number } | null;

/** Seconds for a hand on its way to a thing, and back. */
const REACHING = 0.62,
  BACK = 0.55;

const RAMP = 0.35,
  TURNING = 0.42,
  /** Comic people turn more quietly: eyes first, then the head, then the chest. */ TURNING_COMIC = 0.62,
  /** From us to the back or round again: the head first, then the body, two small steps. */ TURNING_ROUND = 0.9;
/** Does one see the back at this angle? */
const fromBehind = (v: number) => Math.abs(v) > 110;
const timeOf = (was: number, v: number) => (fromBehind(was) === fromBehind(v) ? TURNING_COMIC : TURNING_ROUND);
/** Metres after so many seconds of a walk: it begins and ends softly. */
function along(w: Walk, t: number): number {
  const L = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]),
    D = w.t1 - w.t0,
    q = clamp(t - w.t0, 0, D),
    r = Math.min(RAMP, D / 2),
    v = L / Math.max(0.01, D - r);
  return q < r ? (v * q * q) / (2 * r) : q <= D - r ? v * (q - r / 2) : L - (v * (D - q) * (D - q)) / (2 * r);
}

/** Degrees of a direction: 0 = to the viewer, 90 = right. Nobody turns fully to the side, so that we still see the face. */
export const degreesTo = (dx: number, dz: number, most = 62) => {
  if (Math.abs(dx) < 0.05 && Math.abs(dz) < 0.05) return 0;
  const a = (Math.atan2(dx, dz) * 180) / Math.PI;
  return Math.abs(a) > 128 ? a : clamp(a, -most, most);
};

/** Metres in the recording for the metres of a walk. Who walks to the side is drawn half turned to us, so the steps look shorter; a child makes more of them. */
function recorded(w: Walk, metres: number, size: number): number {
  const sideways = Math.abs(w.to[0] - w.from[0]) > Math.abs(w.to[1] - w.from[1]);
  return (sideways ? metres / Math.max(0.5, Math.abs(Math.sin(w.turn / 57.3))) : metres) / size;
}

/** The steps of a comic person on a walk: everybody makes whole steps, and a foot on the ground stays where it is. */
function comicSteps(tr: { look: Look; size: number }, w: Walk): { stride: number; run: boolean; manner: Manner; way: number; skirt: boolean } {
  const dx = w.to[0] - w.from[0],
    dz = w.to[1] - w.from[1],
    run = w.move === 'run' || w.speed > FASTEST_WALK * tr.size,
    manner: Manner = w.move === 'walk-old' ? 'tired' : w.move === 'walk-careful' || w.move === 'creep' ? 'careful' : tr.look.age === 'old' ? 'old' : 'normal',
    skirt = ['saree', 'lehenga', 'nightie'].includes(tr.look.outfit ?? '') || !!tr.look.wears?.includes('ghunghat');
  return { run, manner, skirt, stride: wholeSteps(Math.hypot(dx, dz), strideFor(w.speed, tr.size, { run, manner, skirt })).stride, way: (Math.atan2(dx, dz) * 180) / Math.PI };
}

/** The foot of the long stick is put forward again after so many metres. It flies during the first part of the way. */
const STICK = 0.92,
  STICK_FLIES = 0.36;

/** The body of a person at one moment, and what its hands and its head do. */
interface Bodily {
  b: Body;
  hands: Record<Side, HandKind>;
  head: { yaw?: number; pitch?: number; tilt?: number };
  eyes?: [number, number];
  mood?: Mood;
  act: string;
  moving: number;
  foot: V3 | null;
  x: number;
  z: number;
  raise: number;
}

export class Scenes {
  readonly plans: ShotPlan[] = [];
  private box: PaintBox;
  private tl: Timeline;
  /** This film has the comic people. */ private comic: boolean;
  constructor(box: PaintBox, scenes: SceneSpec[], tl: Timeline, people: Record<string, Person>) {
    this.box = box;
    this.comic = Object.values(people).some(q => q.look.comic);
    this.tl = tl;
    scenes.forEach((sc, i) => {
      let last: Track[] = [],
        states: ShotPlan['states'] = {},
        down: Fallen[] = [];
      const placeId = sc.place.type,
        place = placeOf(box.paint, placeId),
        shots = tl.shots.filter(s => s.scene === i);
      for (const l of place.lamps ?? []) states[l.id] = [{ t: -1, v: l.on ?? 1 }];
      const mine = (sc.actors ?? []) as unknown as PaintActor[];
      for (const shot of shots) {
        const first = shot === shots[0],
          wanted = [...(first ? mine : []), ...((shot.spec.actors ?? []) as unknown as PaintActor[])];
        const p: ShotPlan = {
          shot,
          scene: i,
          placeId,
          place,
          time: sc.place.time ?? 'night',
          weather: sc.place.weather ?? 'clear',
          tracks: last,
          cams: [{ t: 0, spec: (shot.spec.camera ?? {}) as PaintCamera }],
          cards: [],
          fx: [],
          states,
          fallen: down,
          follow: new Map(),
          steady: new Map(),
          eyes: new Map(),
        };
        for (const a of wanted) this.enter(p, a, people);
        for (const tr of p.tracks) tr.lines = shot.lines.filter(l => l.who === tr.id);
        for (const a of shot.actions as unknown as Action[]) this.act(p, a);
        for (const tr of p.tracks) this.phoning(tr);
        this.plans.push(p);
        last = p.tracks.map(tr => this.ending(p, tr));
        states = Object.fromEntries(Object.entries(p.states).map(([k, v]) => [k, [{ t: -1, v: this.state(p, k, shot.dur) }]]));
        down = p.fallen
          .filter(f => f.gone > shot.dur)
          .map(f => ({ ...f, from: this.handThatLet(p, f), t: f.t - shot.dur, gone: f.gone - shot.dur }));
      }
    });
  }

  // ---------------------------------------------------------------- reading
  private enter(p: ShotPlan, a: PaintActor, people: Record<string, Person>) {
    const who = people[a.who];
    if (!who) throw new StudioError(`Shot "${p.shot.id}": "${a.who}" is not in the cast.${didYouMean(a.who, Object.keys(people))}`);
    let tr = p.tracks.find(q => q.id === a.who);
    const first = !tr;
    if (!tr) {
      const look = who.look;
      tr = {
        id: a.who,
        look,
        size: sizeOf(look),
        seed: hashStr(a.who) % 17,
        x: p.place.camera.x,
        z: 0,
        walks: [],
        turns: [{ t: -1, v: 0 }],
        acts: [{ t: -9, v: look.ghost ? 'still' : 'stand' }],
        moods: [{ t: -1, v: look.ghost ? 'stare' : 'calm' }],
        looks: [{ t: -1, v: null }],
        right: [{ t: -1, v: null }],
        left: [{ t: -1, v: null }],
        shown: [{ t: -1, v: 1 }],
        lamp: [{ t: -1, v: 1 }],
        lines: [],
        grip: [{ t: -1, v: null }],
        reaches: [],
      };
      p.tracks.push(tr);
    }
    if (a.at !== undefined) {
      const [x, z, face] = this.spot(p, a.at, `Shot "${p.shot.id}"`);
      tr.x = x;
      tr.z = z;
      tr.walks = [];
      if (face !== undefined && a.face === undefined) tr.turns = [{ t: -1, v: this.facing(p, tr, face, -1) }];
    }
    if (a.face !== undefined) tr.turns = [{ t: -1, v: this.facing(p, tr, a.face, -1) }];
    if (a.act) {
      const v = this.actName(p, a.act);
      tr.acts = [{ t: ACTS[v]?.fresh ? 0 : -9, v }];
    }
    if (a.mood) tr.moods = [{ t: -1, v: this.moodName(p, a.mood) }];
    if (a.hold !== undefined) tr.right = [{ t: -1, v: this.thing(p, a.hold) }];
    if (a.left !== undefined) tr.left = [{ t: -1, v: this.thing(p, a.left) }];
    if (a.style) tr.style = a.style;
    if (a.hidden !== undefined || !first) tr.shown = [{ t: -1, v: a.hidden ? 0 : 1 }];
  }

  /** x, z and the usual direction of a spot. */
  spot(p: ShotPlan, at: Where, where = ''): [number, number, (string | number)?] {
    if (Array.isArray(at)) return [at[0], at[1] ?? 0];
    const s = p.place.spots[at] as Spot | undefined;
    if (s) return [s.x, s.z ?? 0, s.face];
    const q = p.tracks.find(r => r.id === at);
    if (q) {
      const [x, z] = this.stands(q, p.shot.dur);
      return [x, z];
    }
    throw new StudioError(
      `${where}: there is no spot "${at}" in "${p.placeId}".${didYouMean(at, Object.keys(p.place.spots))} Spots: ${Object.keys(p.place.spots).join(', ')}. Or give metres: [x, z].`,
    );
  }

  /** Direction in degrees for "left", "viewer", a spot, a person or a number. */
  private facing(p: ShotPlan, tr: Track, f: string | number, t: number): number {
    if (typeof f === 'number') return f;
    const fixed: Record<string, number> = {
      viewer: 8,
      front: 8,
      right: 62,
      left: -62,
      away: 172,
      back: 172,
      'front-right': 34,
      'front-left': -34,
      s: 8,
      n: 172,
      e: 62,
      w: -62,
    };
    if (fixed[f] !== undefined) return fixed[f];
    const [x, z] = this.stands(tr, t),
      [X, Z] = this.spot(p, f, `Shot "${p.shot.id}"`);
    return degreesTo(X - x, Z - z);
  }

  private actName(p: ShotPlan, v: unknown) {
    const n = String(v);
    if (ACTS[n] || (this.comic && POSES[n])) return n;
    throw new StudioError(
      `Shot "${p.shot.id}": there is no act "${n}" in the painted look.${NOT_YET[n] ? ` Take "${NOT_YET[n]}".` : didYouMean(n, Object.keys(ACTS))} Acts: ${Object.keys(ACTS).join(', ')}`,
    );
  }

  private moodName(p: ShotPlan, v: unknown): Mood {
    const n = String(v) as Mood;
    if ((MOODS as readonly string[]).includes(n)) return n;
    throw new StudioError(`Shot "${p.shot.id}": there is no mood "${n}".${didYouMean(n, [...MOODS])} Moods: ${MOODS.join(', ')}`);
  }

  private thing(p: ShotPlan, v: unknown): string | null {
    if (v === null || v === 'none' || v === false) return null;
    const n = String(v),
      [name, who] = n.split(':');
    if (THINGS[name] && (!who || this.box.people[who])) return n;
    throw new StudioError(
      `Shot "${p.shot.id}": nobody can hold "${n}".${didYouMean(name, Object.keys(THINGS))} Things: ${Object.keys(THINGS).join(', ')} (a doll shows a person: "putla:meera")`,
    );
  }

  private act(p: ShotPlan, a: Action) {
    const t = Math.max(0, a.t),
      tr = p.tracks.find(q => q.id === a.who),
      who = (): Track => {
        if (tr) return tr;
        throw new StudioError(
          `Shot "${p.shot.id}": "${a.do}" needs "who", a person who is in this scene.${a.who ? ` "${a.who}" is not.` : ''}`,
        );
      };
    const state = (name: string, v: number, dur: number) => put((p.states[name] ??= [{ t: -1, v: 0 }]), { t, v, dur });
    switch (a.do) {
      case 'walk':
      case 'run':
        this.walk(p, who(), a, t);
        break;
      case 'turn':
        if (tr) put(tr.turns, { t, v: this.sameSide(tr, t, this.facing(p, tr, (a.to ?? a.value ?? 'viewer') as string | number, t)) });
        else state(`${a.name}:turn`, Number(a.value ?? 1), a.dur ?? 0.5);
        break;
      case 'look':
        put(who().looks, { t, v: a.to === undefined || a.to === 'ahead' ? (this.comic ? 'ahead' : null) : (a.to as unknown as Where) });
        break;
      case 'act':
        put(who().acts, { t, v: this.actName(p, a.value ?? a.name) });
        break;
      case 'sit':
      case 'stand':
        put(who().acts, { t, v: a.do });
        break;
      case 'mood':
        put(who().moods, { t, v: this.moodName(p, a.value ?? a.name) });
        break;
      case 'hold': {
        const q = who(),
          n = this.thing(p, a.value ?? a.prop ?? a.name ?? null);
        for (const f of p.fallen) if (f.name === n && f.t < t) f.gone = t;
        put((a.hand as string) === 'left' ? q.left : q.right, { t, v: n });
        break;
      }
      case 'touch':
      case 'take':
      case 'put':
      case 'give':
        this.reach(p, who(), a, t);
        break;
      case 'drop': {
        const q = who(),
          one = a.hand as string | undefined;
        for (const [side, keys] of [
          ['Right', q.right],
          ['Left', q.left],
        ] as [Side, Key<string | null>[]][]) {
          const name = now(keys, t)?.v;
          if (!name || (one && one !== side.toLowerCase()) || (a.name && a.name !== name)) continue;
          p.fallen.push({
            name,
            t,
            who: q.id,
            side,
            dir: Math.sign(this.turnAt(q, t)) || 1,
            out: a.value === 'burns' ? 0 : (a.dur ?? 2),
            from: null,
            gone: 1e9,
          });
          put(keys, { t, v: null });
        }
        if (now(q.acts, t)!.v === 'lift') put(q.acts, { t, v: 'gasp' }); // there is no lamp any more that could be held up
        break;
      }
      case 'show':
      case 'hide': {
        const v = a.do === 'show' ? 1 : 0;
        if (tr) put(tr.shown, { t, v, dur: a.dur ?? 0 });
        else state(String(a.name), v, a.dur ?? 0.5);
        break;
      }
      case 'move':
      case 'door':
        state(String(a.name), Number(a.value ?? 1), a.dur ?? 0.5);
        break;
      case 'lights': {
        const v =
            a.value === 'on' || a.value === undefined
              ? 1
              : a.value === 'off'
                ? 0
                : a.value === 'low'
                  ? 0.45
                  : a.value === 'flicker'
                    ? 0.7
                    : Number(a.value),
          q = tr ?? p.tracks.find(z => z.id === a.to || now(z.left, t)?.v === a.to || now(z.right, t)?.v === a.to);
        if (q) put(q.lamp, { t, v, dur: a.dur ?? 0.15 });
        else state(String(a.to ?? a.name), v, a.dur ?? 0.15);
        break;
      }
      case 'time':
      case 'word':
      case 'letter':
        p.cards.push({ kind: a.do, text: a.text ?? '', sub: a.sub, side: (a as { side?: string }).side, t0: t, t1: t + (a.dur ?? 2.6), a });
        break;
      case 'camera':
        p.cams.push({ t, spec: { ...p.cams[p.cams.length - 1].spec, ...(a as unknown as PaintCamera) } });
        break;
      default:
        p.fx.push(a);
    }
  }

  private walk(p: ShotPlan, tr: Track, a: Action, t: number) {
    const from = this.stands(tr, t),
      [X, Z] = this.spot(p, a.to as unknown as Where, `Shot "${p.shot.id}"`),
      way = walkOf(tr.look, a.do === 'run' ? 'run' : ((a.style as string) ?? tr.style)),
      L = Math.hypot(X - from[0], Z - from[1]);
    // who walks away does not go on looking at something of an earlier shot
    if (a.do === 'run' || now(tr.looks, t)!.t < 0) put(tr.looks, { t, v: null });
    if (L < 0.03) return;
    const speed = a.dur ? L / Math.max(0.2, a.dur - RAMP) : (a.speed ?? way.speed * tr.size),
      turn = degreesTo(X - from[0], Z - from[1], 66);
    const old = tr.walks[tr.walks.length - 1];
    if (old && old.t1 > t) tr.walks[tr.walks.length - 1] = { ...old, t1: t, to: [from[0], from[1]] };
    tr.walks.push({ t0: t, t1: t + L / speed + RAMP, from: [from[0], from[1]], to: [X, Z], move: way.move, speed, turn });
    // who turns the back to us turns first and then goes
    const v = this.sameSide(tr, t, turn);
    put(tr.turns, { t: Math.max(0, t - (this.comic && fromBehind(v) !== fromBehind(now(tr.turns, t)!.v) ? 0.4 : 0.12)), v });
  }

  /** Who phones turns a little aside, so that the hand with the phone is at the ear that we see. A "turn" or a walk of the script is stronger. */
  private phoning(tr: Track) {
    if (!tr.look.comic) return;
    for (const [i, k] of [...tr.acts].entries()) {
      if (k.t < 0 || poseName(k.v) !== 'call') continue;
      const off = tr.acts[i + 1]?.t ?? Infinity,
        hand = now(tr.grip, k.t + 0.3)!.v,
        was = now(tr.turns, k.t)!.v,
        side = hand === 'Right' ? 1 : -1;
      if (!hand || fromBehind(was) || was >= -0.5 === side > 0) continue;
      if (tr.turns.some(q => q.t > k.t - 0.5 && q.t < Math.min(off, k.t + 0.6))) continue;
      const back = off < Infinity && !tr.turns.some(q => q.t > k.t && q.t <= off + 0.3);
      tr.turns.push({ t: Math.max(0, k.t - 0.1), v: side * 30 }, ...(back ? [{ t: off, v: was }] : []));
      tr.turns.sort((a, b) => a.t - b.t);
    }
  }

  /** How a person stands at the end of a shot: so the next shot begins. */
  private ending(p: ShotPlan, tr: Track): Track {
    const t = p.shot.dur,
      [x, z] = this.stands(tr, t),
      keep = <T,>(keys: Key<T>[]): Key<T>[] => [{ t: -1, v: now(keys, t)!.v }],
      act = now(tr.acts, t)!,
      w = tr.walks.find(q => q.t0 < t && q.t1 > t + 0.1),
      over = ACTS[act.v]?.ends !== undefined && t - act.t > (ACTS[act.v].ends ?? 0);
    return {
      ...tr,
      x,
      z,
      walks: w ? [{ ...w, t0: w.t0 - t, t1: w.t1 - t }] : [],
      turns: keep(tr.turns),
      acts: [{ t: act.t - t, v: over ? 'stand' : act.v }],
      moods: keep(tr.moods),
      looks: keep(tr.looks),
      right: keep(tr.right),
      left: keep(tr.left),
      shown: keep(tr.shown),
      lamp: keep(tr.lamp),
      lines: [],
      grip: keep(tr.grip),
      reaches: [],
    };
  }

  // ---------------------------------------------------------------- one moment
  /** Where a person stands: x, z, how much they walk (0 to 1), metres of this walk. */
  stands(tr: Track, t: number): [number, number, number, number, Walk | null] {
    let w: Walk | null = null;
    for (const q of tr.walks) if (q.t0 <= t) w = q;
    if (!w) return [tr.x, tr.z, 0, 0, null];
    const L = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]) || 1,
      d = along(w, t),
      k = clamp(d / L);
    return [lerp(w.from[0], w.to[0], k), lerp(w.from[1], w.to[1], k), ease(t, w.t0, w.t0 + 0.28) * (1 - ease(t, w.t1 - 0.34, w.t1)), d, w];
  }

  /** Who turns fully away turns over the side to which they look already. */
  private sameSide(tr: Track, t: number, v: number): number {
    return this.comic && Math.abs(v) > 164 ? Math.abs(v) * (now(tr.turns, t)!.v >= -0.5 ? 1 : -1) : v;
  }

  private turnAt(tr: Track, t: number): number {
    let a = tr.turns[0].v;
    if (tr.look.comic) {
      // always over the front or the side, never over the back: so the side to which the person looks never jumps
      tr.turns.forEach((k, i) => {
        if (k.t <= t && k.t >= 0) a += (k.v - a) * ease(t, k.t, k.t + timeOf(tr.turns[Math.max(0, i - 1)].v, k.v));
      });
      return a;
    }
    for (const k of tr.turns)
      if (k.t <= t && k.t >= 0) {
        let d = k.v - a;
        if (d > 180) d -= 360;
        if (d < -180) d += 360;
        a += d * ease(t, k.t, k.t + TURNING);
      }
    return a;
  }

  /** Is this a picture of only this face? Then the person turns so far to us that we see both eyes. "profile": true in the camera leaves it as it is. */
  private isNear(p: ShotPlan, tr: Track, t: number, turn: number) {
    const { spec } = this.camera(p, t);
    return spec.look === tr.id && !spec.profile && Math.abs(turn) < 130 && this.kind(p, t) === 'face';
  }

  private turned(p: ShotPlan, tr: Track, t: number): number {
    const turn = this.turnAt(tr, t);
    return this.isNear(p, tr, t, turn) ? clamp(turn, -26, 26) : turn;
  }

  private faceTo(p: ShotPlan, tr: Track, t: number, turn: number, yaw: number) {
    return this.isNear(p, tr, t, turn) ? clamp(turn + yaw, -34, 34) - turn : yaw;
  }

  /** Where the hand was that let a thing go, in metres of the room. */
  private handThatLet(p: ShotPlan, f: Fallen): V3 {
    if (f.from) return f.from;
    const tr = p.tracks.find(q => q.id === f.who)!,
      q = this.bodyOf(p, tr, Math.max(0, f.t - 0.03), 0),
      h = q.b[`${f.side}Hand`];
    return (f.from = [q.x + h[0], h[1], q.z]);
  }

  /** The stools of everybody who sits in this shot. They stand there from its first moment on. */
  stools(p: ShotPlan): { at: V3; high: number }[] {
    if (p.place.seats) return [];
    if (p.stools) return p.stools;
    const all: { at: V3; high: number }[] = [];
    for (const tr of p.tracks) {
      const key = tr.acts.find(k => ACTS[k.v]?.seat && k.t < p.shot.dur);
      if (!key) continue;
      const q = this.bodyOf(p, tr, Math.min(p.shot.dur, Math.max(0, key.t) + 0.6), 0),
        low = Math.min(q.b.LeftUpLeg[1], q.b.RightUpLeg[1]);
      all.push({ at: [q.x, 0, q.z - 0.02], high: Math.max(0.2, low - 0.075 * tr.size) });
    }
    return (p.stools = all);
  }

  /** Things on the ground: they fall, jump once and come to rest on their side. */
  fallen(p: ShotPlan, t: number): FallenNow[] {
    return p.fallen
      .filter(f => f.t <= t && t < f.gone)
      .map(f => {
        const from = this.handThatLet(p, f),
          u = t - f.t,
          low = 0.07,
          long = THINGS[f.name.split(':')[0]].long ?? 0.3,
          drop = Math.max(0.05, from[1] - long),
          fall = Math.sqrt((2 * drop) / 9.8),
          after = u - fall,
          side = f.name === 'lathi' ? -f.dir : f.dir,
          lies = side * 1.42,
          T = p.shot.start + t;
        const y =
            u < fall
              ? from[1] - 4.9 * u * u
              : lerp(long, low, smooth(after / 0.3)) + (after < 0.24 ? 0.09 * Math.sin((Math.PI * after) / 0.24) : 0),
          angle =
            u < fall
              ? (-side * 0.25 * u) / fall
              : lerp(-side * 0.25, lies, smooth(after / 0.34)) + 0.16 * Math.exp(-after * 3) * Math.sin(after * 14) * (after > 0.3 ? 1 : 0);
        // the flame suffers, comes back once, and dies
        const on = !f.out || u < fall ? 1 : clamp(1 - after / f.out) * (0.78 + 0.32 * noise1(T * 11, 3)) * (after > f.out ? 0 : 1);
        return {
          name: f.name,
          grip: from[1],
          at: [from[0] + side * ((0.1 * Math.min(u, fall)) / fall + 0.16 * smooth(after / 0.5)), y, from[2]],
          angle,
          on: clamp(on),
          since: after,
        };
      });
  }

  /** A value of the place, for example how much a lamp burns, or whether the shadows stand there. */
  state(p: ShotPlan, name: string, t: number): number {
    const keys = p.states[name];
    if (!keys) return 0;
    let v = keys[0].v;
    for (const k of keys.slice(1)) if (k.t <= t) v = lerp(v, k.v, k.dur ? ease(t, k.t, k.t + k.dur) : 1);
    return v;
  }

  private value(keys: Key<number>[], t: number) {
    let v = keys[0].v;
    for (const k of keys.slice(1)) if (k.t <= t) v = lerp(v, k.v, k.dur ? clamp((t - k.t) / k.dur) : 1);
    return v;
  }

  /** A comic person: from one calm pose softly to the next one. */
  private comicOf(p: ShotPlan, tr: Track, t: number, talk: number): Bodily {
    const [x, z, moving, metres, w] = this.stands(tr, t),
      way = w && moving > 0.001 ? comicSteps(tr, w) : null,
      steps: Steps | undefined = way ? { phase: phaseAt(metres, way.stride, way.run), stride: way.stride, run: way.run, way: way.way, much: moving, manner: way.manner, skirt: way.skirt } : undefined,
      key = now(tr.acts, t)!,
      keys = tr.acts.filter(k => k.t <= t + 1e-6),
      T = p.shot.start + t,
      line = tr.lines.find(l => T >= l.start - 0.5 && T <= l.end + 0.5),
      turn = this.turnAt(tr, t),
      shown = this.shownAt(tr, t),
      near = this.nearAt(tr, t),
      grip = now(tr.grip, t)!.v,
      mine = grip ? (grip === near ? 'near' : 'far') : null;
    /** A thing stays in the hand that took it, whatever this hand does next and wherever the person turns. */
    const sameHand = (q0: Pose): Pose => {
      let q = q0;
      if (!mine || !q.holds) return q;
      const ear = q[q.holds];
      if (ear.over) {
        // at the ear on the far side the hand is nearer to the head and half hidden by it
        const right = this.facingAt(tr, t) ?? (near === 'Right' ? 1 : 0),
          k = grip === 'Right' ? right : 1 - right;
        q = { ...q, [q.holds]: { ...ear, to: [ear.to[0] * lerp(0.12, 1, k), ear.to[1], ear.to[2]] as V3 } };
      }
      if (q.holds === mine) return q;
      const one = q[q.holds!],
        arm = one.over ? { ...one, over: undefined } : one,
        rest = q.holds === 'near' ? q.far : q.near;
      return { ...q, holds: mine, near: mine === 'near' ? arm : rest, far: mine === 'near' ? rest : arm };
    };
    // who stands and speaks opens one hand
    const pose = (act: string): Pose => {
      const n = poseName(act),
        own = sameHand(POSES[n]);
      if (talk < 0.01 || !['stand', 'wait', 'behind'].includes(n)) return own;
      return mixPose(own, POSES[n === 'behind' ? 'explain' : 'talk'], talk);
    };
    // every pose grows out of what the body did before, also when that was not finished yet
    const at = (i: number): Pose => {
      const k = keys[i],
        ends = ACTS[k.v]?.ends,
        own = pose(k.v),
        since = t - k.t,
        q = i > 0 && since < CHANGE ? passing(at(i - 1), own, since) : own;
      return ends !== undefined && since > ends ? passing(q, pose('stand'), since - ends) : q;
    };
    let q = at(keys.length - 1);
    if (moving > 0.001) q = mixPose(q, { ...POSES.stand, holds: q.holds }, moving);
    const held = now(tr.right, t)!.v || now(tr.left, t)!.v;
    if (held && !q.holds) {
      const s = mine ?? 'near';
      q = { ...q, holds: s, [s]: { ...q[s], hand: 'hold' } };
    }
    const r = tr.reaches.find(k => t > k.t0 && t < k.off + BACK);
    if (r) q = { ...q, holds: r.side === near ? 'near' : 'far' };
    const mood = now(tr.moods, t)!.v,
      ran = Math.max(0, ...tr.walks.filter(k => k.move === 'run' && t > k.t0).map(k => 1 - Math.max(0, t - k.t1) / 4));
    const b = comicBody(q, {
      look: tr.look,
      size: tr.size,
      turn: fromBehind(turn) ? (shown.angle < 0 ? -130 : 130) : turn, // from behind only the side counts to which they turned
      round: shown.round ? shown.angle : undefined,
      T,
      seed: tr.seed,
      talk,
      steps,
      seat: p.place.seat,
      life: tr.look.ghost ? 0 : 1,
      accent: accentAt(line, T, tr.seed).hand,
      breath: 1 + (['scared', 'shock', 'cry'].includes(mood) ? 0.9 : 0) + 1.3 * ran,
      facing: mine && q.holds ? undefined : this.facingAt(tr, t),
      reach: r ? { side: r.side, to: this.local(p, t, r.at(t), x, z), much: smooth((t - r.t0) / (r.on - r.t0)) * (1 - smooth((t - r.off) / BACK)), hand: r.hand } : undefined,
    });
    return { b, hands: { Left: 'rest', Right: 'rest' }, head: { pitch: q.pitch, tilt: q.tilt }, mood: q.mood, act: moving > 0.5 ? 'walk' : key.v, moving, foot: null, x, z, raise: 0 };
  }

  /** The angle at which a comic person is drawn: a little to the side, or from behind. "round" = they turn round just now and pass the side for a moment. */
  private shownAt(tr: Track, t: number): { angle: number; round: boolean } {
    const most = mostOf(this.stands(tr, t)[2]),
      on = (v: number) => (fromBehind(v) ? (v < 0 ? -180 : 180) : clamp(v, -most, most));
    let angle = on(tr.turns[0].v),
      until = -1;
    tr.turns.forEach((k, i) => {
      if (k.t < 0 || k.t > t) return;
      const was = tr.turns[Math.max(0, i - 1)].v,
        dur = timeOf(was, k.v);
      if (dur === TURNING_ROUND || k.t < until) until = Math.max(until, k.t + dur);
      angle += (on(k.v) - angle) * ease(t, k.t, k.t + dur);
    });
    return { angle, round: t < until };
  }

  /** Which hand is nearer to us. */
  private nearAt(tr: Track, t: number): Side {
    const { angle, round } = this.shownAt(tr, t),
      // the same rule as in the drawing (comic/poses.ts), else a thing would jump to the other hand for a few pictures
      turn = round || fromBehind(angle) ? angle : this.turnAt(tr, t);
    return turn >= -0.5 !== Math.abs(turn) > (round ? 90 : 110) ? 'Right' : 'Left';
  }

  /** 1 = the right hand is nearer to us, 0 = the left one, between them while the person turns. */
  private facingAt(tr: Track, t: number): number | undefined {
    if (!tr.turns.some((k, i) => k.t >= 0 && t > k.t - 0.3 && t < k.t + timeOf(tr.turns[Math.max(0, i - 1)].v, k.v) + 0.3)) return undefined;
    let sum = 0;
    for (let i = -6; i <= 6; i++) sum += this.nearAt(tr, t + i * 0.045) === 'Right' ? 1 : 0;
    return smooth(sum / 13);
  }

  private busy = false;
  /** A point of the room as the person sees it: metres from their feet. A comic person is drawn flat, so a thing that lies deeper in the room is moved to where we see it. */
  private local(p: ShotPlan, t: number, [X, Y, Z]: V3, x: number, z: number): V3 {
    const D = depthOf(Z) / depthOf(z);
    let eye = x;
    if (!this.busy) {
      // the camera itself asks for the bodies of the people, so this question is asked only once
      this.busy = true;
      const [W, H] = this.tl.format === 'short' ? [1080, 1920] : [1920, 1080];
      eye = this.view(p, t, W, H, 0).x;
      this.busy = false;
    }
    return [(X - eye) * D + eye - x, EYE - (EYE - Y) * D, 0.12];
  }

  /** So many metres are missing between the fingers and the thing when they should be there. */
  misses(p: ShotPlan, tr: Track, r: Reach): number {
    const a = this.person(p, tr, r.on, null),
      [X, Y] = this.local(p, r.on, r.at(r.on), a.x, a.z),
      e = a.body[`${r.side}Hand`];
    return Math.max(0, Math.hypot(e[0] - X, e[1] - Y) - 0.125 * tr.size);
  }

  /** "touch", "take", "put", "give": the eyes go there, the hand follows, and only then something happens. */
  private reach(p: ShotPlan, tr: Track, a: Action, t: number) {
    const w = `Shot "${p.shot.id}"`,
      to = String(a.to ?? ''),
      on = t + REACHING,
      off = on + (a.dur ?? 0.25),
      [x, z] = this.stands(tr, on),
      what = a.do as Reach['what'],
      other = p.tracks.find(q => q.id === to && q !== tr),
      spot = p.place.touch?.[to],
      turn = this.turnAt(tr, on),
      back = Math.abs(turn) > 110,
      sideOf = (dx: number, flip = back): Side => (dx >= 0 !== flip ? 'Left' : 'Right'),
      holding = now(tr.right, t)?.v ?? now(tr.left, t)?.v ?? null,
      has = (q: Track, v: string | null) => {
        put(q.right, { t: on, v });
        if (!v) put(q.left, { t: on, v });
      };
    if (what === 'give') {
      if (!other) throw new StudioError(`${w}: "give" needs "to", a person who is here.${to ? ` "${to}" is not.` : ''}`);
      if (!holding) throw new StudioError(`${w}: "${tr.id}" has nothing in the hand that could be given. Write "hold" for this person first.`);
      const [X, Z] = this.stands(other, on),
        side = sideOf(X - x),
        theirs = sideOf(x - X, Math.abs(this.turnAt(other, on)) > 110),
        at = (): V3 => [(x + X) / 2, 1.08 * Math.min(tr.size, other.size), (z + Z) / 2];
      if (now(tr.grip, t)!.v === null) tr.grip = [{ t: -1, v: side }];
      tr.reaches.push({ t0: t, on, off: on + 0.12, at, side, hand: 'hold', what, name: holding, sound: ['cloth', -12] });
      other.reaches.push({ t0: t + 0.16, on, off: on + 0.2, at, side: theirs, hand: 'hold', what: 'get', name: holding });
      has(tr, null);
      has(other, holding);
      put(other.grip, { t: on, v: theirs });
      put(tr.looks, { t: Math.max(0, t - 0.15), v: to });
      put(other.looks, { t: t + 0.1, v: at() as unknown as Where });
      put(other.looks, { t: on + 0.5, v: null });
      return;
    }
    const pocket = to === 'pocket';
    if (!spot && !pocket)
      throw new StudioError(
        `${w}: there is nothing to touch with the name "${to}".${didYouMean(to, Object.keys(p.place.touch ?? {}))} Here: ${[...Object.keys(p.place.touch ?? {}), ...(what === 'touch' ? [] : ['pocket'])].join(', ') || 'nothing'}.`,
      );
    const near: Side = (turn >= -0.5) === !back ? 'Right' : 'Left',
      side = pocket ? near : sideOf(spot!.at[0] - x),
      at = (u: number): V3 => {
        if (!pocket) return spot!.at;
        const [X, Z] = this.stands(tr, u);
        return [X + (near === 'Left' ? 1 : -1) * 0.17 * tr.size, 0.86 * tr.size, Z];
      },
      thing = what === 'touch' ? null : pocket ? this.thing(p, a.value ?? a.prop ?? holding) : (spot!.gives ?? null);
    if (what !== 'touch' && !thing) throw new StudioError(`${w}: one cannot ${what} anything at "${to}".${pocket ? ' Say what: "value".' : ''}`);
    if (what === 'put' && !holding) throw new StudioError(`${w}: "${tr.id}" has nothing in the hand that could be put down.`);
    if (what === 'take') {
      has(tr, thing);
      put(tr.grip, { t: on, v: side });
    }
    if (what === 'put') {
      if (now(tr.grip, t)!.v === null) tr.grip = [{ t: -1, v: side }];
      has(tr, null);
    }
    tr.reaches.push({ t0: t, on, off, at, side: what === 'put' ? (now(tr.grip, t)!.v ?? side) : side, hand: what === 'touch' ? (spot!.hand ?? 'flat') : 'hold', what, name: to, place: !pocket, sound: pocket ? ['cloth', -11] : spot!.sound });
    if (spot) {
      const then = what === 'touch' ? spot.then : { name: to, value: what === 'take' ? 1 : 0, dur: 0 };
      if (then) {
        const keys = (p.states[then.name] ??= [{ t: -1, v: 0 }]),
          v = what === 'touch' && then.other !== undefined && Math.abs(this.state(p, then.name, on) - then.value) < 0.01 ? then.other : then.value;
        put(keys, { t: on, v, dur: then.dur ?? 0.4 });
      }
      // the eyes are there before the hand
      put(tr.looks, { t: Math.max(0, t - 0.2), v: [spot.at[0], spot.at[2], spot.at[1]] as unknown as Where });
      put(tr.looks, { t: off + 0.25, v: null });
    }
  }

  /** The body with its hands. "talk" = how much the person speaks with the hands now. */
  private bodyOf(
    p: ShotPlan,
    tr: Track,
    t: number,
    talk: number,
  ): Bodily {
    if (tr.look.comic) return this.comicOf(p, tr, t, talk);
    const T = p.shot.start + t,
      [x, z, moving, metres, w] = this.stands(tr, t),
      turn = this.turned(p, tr, t),
      key = now(tr.acts, t)!,
      old = before(tr.acts, t),
      done = ACTS[key.v].ends !== undefined && t - key.t > ACTS[key.v].ends! + 0.3;
    const right = now(tr.right, t)!.v,
      left = now(tr.left, t)!.v,
      busy = { Right: !!right, Left: !!left },
      make = (name: string, since: number, at: number) =>
        poseOf(name, { t: at, T, seed: tr.seed + since, size: tr.size, turn, look: tr.look }, busy);
    let act = done ? 'stand' : key.v,
      q = make(act, 0, t - key.t);
    if (old && !done && t - key.t < 0.32 && key.t >= 0) {
      const o = make(old.v, 0, t - old.t),
        k = ease(t, key.t, key.t + 0.32);
      q = { ...q, b: blend(o.b, q.b, k) };
    }
    if (done) {
      const o = make(key.v, 0, t - key.t),
        k = ease(t - key.t, ACTS[key.v].ends!, ACTS[key.v].ends! + 0.3);
      q = { ...q, b: blend(o.b, q.b, k) };
    }
    if (talk > 0.01) {
      const name = act === 'sit' ? 'sit-talk' : act === 'floor' ? 'floor-talk' : 'talk',
        o = make(name, 2, t);
      q = { ...o, b: blend(q.b, o.b, talk), hands: talk > 0.5 ? o.hands : q.hands, head: q.head };
      act = name;
    }
    let b = copy(q.b);
    if (w && moving > 0.001) {
      const m = loadMove(w.move),
        size = tr.size,
        bend = bendOf(tr.look, w.move);
      const step = openBody(m, stepAt(m, recorded(w, metres, size)), { turn, tall: 0.93 * size, wide: 0.95 * size, bend });
      b = blend(b, step, moving);
      if (moving > 0.5) {
        q = { ...q, hands: { Left: 'rest', Right: 'rest' }, head: {} };
        act = 'walk';
      }
    }
    // ---- things in the hands
    const hands = { ...q.hands },
      dir = Math.sin(turn / 57.3) >= -0.02 ? 1 : -1,
      foot = right === 'lathi' || left === 'lathi' ? this.stick(tr, t, dir) : null,
      raise = act === 'lift' ? smooth((t - key.t) / 0.8) : old?.v === 'lift' ? 1 - smooth((t - key.t) / 0.6) : 0;
    for (const s of ['Right', 'Left'] as Side[]) {
      const n = (s === 'Right' ? right : left)?.split(':')[0];
      if (!n) continue;
      if (OWN[act]?.includes(n)) {
        hands[s] = THINGS[n].hand;
        continue;
      }
      hands[s] = carry(b, s, n, tr.size, T, raise, foot ? sub(foot, [x, 0, z]) : null);
    }
    if (act === 'paint') {
      // the bowl stands still, however the body moves: at its place in the room, or beside the person
      const a = turn / 57.3,
        side: Side = right === 'kuchi' ? 'Right' : 'Left',
        s = side === 'Left' ? 1 : -1,
        own = p.place.bowl,
        bowl: V3 = own ? sub(own, [x, 0, z]) : [(0.13 * Math.sin(a) + s * 0.33 * Math.cos(a)) * tr.size, -0.03, 0.2];
      this.brush(b, side, tr.size, t - key.t, bowl);
    }
    return { b, hands, head: q.head, eyes: q.eyes, mood: q.mood, act, moving, foot, x, z, raise };
  }

  /** The tip of the brush goes to the wet edge of the colour on the doll. Now and then it goes down to a bowl on the ground for new colour. */
  private brush(b: Body, side: Side, size: number, t: number, bowl: V3) {
    const away = dips(t),
      s = side === 'Left' ? 1 : -1,
      arm = `${side}Arm` as const,
      elbow = `${side}ForeArm` as const,
      wrist = `${side}Hand` as const;
    // the whole upper body leans over to the bowl
    const lean = -Math.sign(bowl[0]) * 0.17 * away,
      c = Math.cos(lean),
      q = Math.sin(lean),
      [hx, hy] = b.Hips;
    for (const j of UPPER) {
      const x = b[j][0] - hx,
        y = b[j][1] - hy;
      b[j] = [hx + x * c - y * q, hy + x * q + y * c, b[j][2]];
    }
    const upper = Math.hypot(...sub(b[elbow], b[arm])),
      lower = Math.hypot(...sub(b[wrist], b[elbow])),
      S = b[arm];
    // ---- in the bowl: seen from us, the lower arm and the brush are one straight line from the elbow down to the colour
    // (the arm comes a little to us, so it looks shorter than it is: "short")
    const colour = add(bowl, [0.007 * Math.sin(t * 5), 0.01 * Math.sin(t * 7), 0]),
      far = Math.hypot(colour[0] - S[0], colour[1] - S[1]),
      stick = BRUSH.tip[0] * size,
      short = clamp((far * 1.06 - stick) / (upper + lower), 0.6, 1),
      long = lower * short + stick;
    const down = reach([S[0], S[1], 0], [colour[0], colour[1], 0], upper * short, long, [Math.sign(bowl[0]), 0.4, 0]),
      w = mid(down.joint, down.end, (lower * short) / long);
    const bowlElbow: V3 = [down.joint[0], down.joint[1], S[2] + 0.12],
      bowlWrist: V3 = [w[0], w[1], S[2] + 0.25];
    // ---- at the doll: the hand goes there where the tip of the brush meets the wet edge
    const wet = lerp(DOLL * 0.86, DOLL * 0.08, paintedAt(t)) - 0.02,
      pole = goalAt(b, side, { from: 'Neck', forward: -0.1, up: -0.9, out: 0.5 }, 1),
      tip = add(
        add(b[`${other(side)}Hand`], [0, wet + 0.01 * Math.sin(t * 1.7), 0.05]),
        b.side,
        s * (0.05 + 0.018 * Math.sin(t * 5.2)) * size,
      );
    let at = add(tip, [s * 0.15 * size, -0.1 * size, 0]);
    for (let i = 0; i < 5; i++) {
      hand(b, side, at, 1, pole);
      const d = sub(b[wrist], b[elbow]),
        l = Math.hypot(d[0], d[1]) || 1;
      at = [tip[0] - (d[0] / l) * BRUSH.tip[0] * size, tip[1] - (d[1] / l) * BRUSH.tip[0] * size, tip[2]];
    }
    b[elbow] = mid(b[elbow], bowlElbow, away);
    b[wrist] = mid(b[wrist], bowlWrist, away);
  }

  /** Where the long stick stands on the ground. It is put forward again after every 92 centimetres. */
  private stick(tr: Track, t: number, dir: number): V3 {
    const L = STICK;
    let w: Walk | null = null;
    for (const q of tr.walks) if (q.t0 <= t) w = q;
    if (!w) return [tr.x + 0.3 * dir, 0, tr.z - 0.1];
    const d = along(w, t),
      way = Math.sign(w.to[0] - w.from[0]) || dir,
      u = (d + 0.3) / L,
      i = Math.floor(u),
      k = smooth((u - i) / STICK_FLIES),
      all = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]),
      end = ease(t, w.t1 - 0.2, w.t1 + 0.35);
    return [
      w.from[0] + way * lerp((i - 1 + k) * L + 0.62, all + 0.3, end),
      0.05 * Math.sin(Math.PI * clamp((u - i) / STICK_FLIES)) * (1 - end),
      tr.z - 0.1,
    ];
  }

  // ---------------------------------------------------------------- what one can hear
  /** Every moment of a shot in which a foot or the long stick comes down, and at which metre. */
  steps(p: ShotPlan, tr: Track): { t: number; x: number; what: 'foot' | 'stick'; run: boolean }[] {
    const out: { t: number; x: number; what: 'foot' | 'stick'; run: boolean }[] = [],
      beat = 1 / 60;
    for (const w of tr.walks) {
      const m = loadMove(w.move),
        round = m.travel || 1,
        marks = contacts(m),
        run = w.move === 'run',
        rounds = (t: number, at: number) => Math.floor((recorded(w, along(w, t), tr.size) - at) / round),
        knocks = (t: number) => Math.floor((along(w, t) + 0.3) / STICK - STICK_FLIES);
      if (tr.look.comic) {
        const c = comicSteps(tr, w),
          falls = footfalls(Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]), c.stride, c.run);
        for (let t = Math.max(0, w.t0) + beat; t < Math.min(w.t1, p.shot.dur); t += beat)
          for (const d of falls) if (along(w, t) >= d && along(w, t - beat) < d) out.push({ t, x: this.stands(tr, t)[0], what: 'foot', run: c.run });
        if (w.t1 < p.shot.dur) out.push({ t: w.t1 - 0.08, x: w.to[0], what: 'foot', run: false });
        continue;
      }
      for (let t = Math.max(0, w.t0) + beat; t < Math.min(w.t1, p.shot.dur); t += beat) {
        const x = this.stands(tr, t)[0],
          put = (what: 'foot' | 'stick') => out.push({ t, x, what, run });
        for (const q of marks) if (rounds(t, q.at) > rounds(t - beat, q.at)) put('foot');
        if ([now(tr.right, t)?.v, now(tr.left, t)?.v].includes('lathi') && knocks(t) > knocks(t - beat)) put('stick');
      }
      if (w.t1 < p.shot.dur) out.push({ t: w.t1 - 0.08, x: w.to[0], what: 'foot', run: false }); // the second foot comes next to the first one
    }
    return out.sort((a, b) => a.t - b.t);
  }

  /** What a person does at a second, and for how long already. */
  doing(tr: Track, t: number) {
    const k = now(tr.acts, t)!;
    return { act: k.v, since: t - k.t };
  }

  /** When the things that fall in this shot hit the ground. */
  landings(p: ShotPlan): { name: string; t: number; x: number }[] {
    return p.fallen
      .filter(f => f.t >= 0)
      .map(f => {
        const from = this.handThatLet(p, f),
          name = f.name.split(':')[0];
        return { name, x: from[0], t: f.t + Math.sqrt((2 * Math.max(0.05, from[1] - (THINGS[name].long ?? 0.3))) / 9.8) };
      });
  }

  /** A person at a moment of the shot. */
  person(p: ShotPlan, tr: Track, t: number, talk: Talk | null): Actor {
    const T = p.shot.start + t,
      said = talk?.(tr.id, t) ?? null,
      line = tr.lines.find(l => t >= l.start - p.shot.start - 0.12 && t <= l.end - p.shot.start + 0.3),
      key = now(tr.acts, t)!,
      comic = !!tr.look.comic,
      quiet = comic || ['stand', 'wait', 'sit', 'floor'].includes(key.v);
    const speak =
        line && quiet
          ? ease(t, line.start - p.shot.start - 0.12, line.start - p.shot.start + 0.3) *
            (1 - ease(t, line.end - p.shot.start - 0.1, line.end - p.shot.start + 0.3))
          : 0,
      q = this.bodyOf(p, tr, t, speak),
      turn = Math.atan2(q.b.fwd[0], q.b.fwd[2]) * 57.3;
    const mood = now(tr.moods, t)!,
      was = before(tr.moods, t),
      fromAct = mood.v === 'calm' ? q.mood : undefined,
      feel = fromAct ?? mood.v,
      fear = ['scared', 'shock'].includes(feel) ? ease(t, mood.t, mood.t + 0.3) : 0,
      dir: 1 | -1 = turn >= -1 ? 1 : -1;
    // ---- head and eyes: the eyes go first, the head follows
    const look = this.gaze(p, tr, t, q, turn, dir),
      nod = said ? this.nod(said.line, T) : 0;
    // who walks looks where the way goes, also when the body is turned to us
    if (!comic && look.free && q.moving > 0) look.yaw = lerp(look.yaw, clamp(this.turned(p, tr, t) - turn, -58, 58), q.moving);
    // a comic head follows its chest: it turns less than that of a doll, and it does not shake
    const other = comic && !line ? this.heard(p, tr, T) : null,
      hears = hearingAt(other, T, tr.seed),
      nods = ['scared', 'shock', 'angry', 'cry', 'sleep', 'stare'].includes(feel) ? 0 : hears.nod,
      says = comic ? accentAt(line, T, tr.seed) : null,
      // who turns round moves the head first
      shown = comic ? this.shownAt(tr, t) : null,
      soon = comic ? this.shownAt(tr, t + 0.2) : null,
      ahead = !shown || !soon ? 0 : shown.round || soon.round ? clamp(soon.angle - shown.angle, -36, 36) : Math.abs(turn) < 110 ? 0.55 * clamp(this.turnAt(tr, t + 0.2) - this.turnAt(tr, t), -32, 32) : 0,
      // and looks nowhere else until they stand again
      looks = shown?.round ? 1 - smooth((Math.abs(shown.angle) - 26) / 50) : 1;
    // most people blink when they turn the head, but not when they have just done it
    const since = look.turned ?? 1e9,
      turnBlink = comic && since < 0.24 && [-0.6, -0.4, -0.2, 0, 0.2, 0.4].every(d => blinkAt(T - since + d, tr.seed) > 0.9) ? 1 - 0.95 * Math.sin(Math.PI * (since / 0.24)) ** 2 : 1;
    const own = comic
      ? {
          yaw: clamp(look.yaw * 0.9 * looks + ahead + noise1(T * 0.35, tr.seed), -44, 44),
          pitch: clamp(look.pitch * 0.45, -9, 11) + (q.head.pitch ?? 0) + nod * 0.13 + says!.nod + nods + 0.7 * noise1(T * 0.4, tr.seed + 3),
          tilt: (q.head.tilt ?? 0) + says!.tilt + noise1(T * 0.3, tr.seed + 5) + (said ? noise1(T * 0.7, tr.seed + 6) : 0),
        }
      : {
          yaw: this.faceTo(p, tr, t, turn, clamp(look.yaw + (q.head.yaw ?? 0) + 3 * noise1(T * 0.6, tr.seed), -64, 64)),
          pitch: look.pitch + (q.head.pitch ?? 0) * (look.free ? 1 : 0.35) + nod + 1.6 * noise1(T * 0.5, tr.seed + 3),
          tilt: (q.head.tilt ?? 0) + 2 * noise1(T * 0.4, tr.seed + 5) + (said ? 1.6 * noise1(T * 1.3, tr.seed + 6) : 0),
        };
    const face: Face = {
      mood: feel,
      was: mood.t >= 0 && was && !fromAct ? was.v : undefined,
      come: clamp((t - mood.t) / 0.25),
      ...own,
      eye: look.free && q.eyes ? [q.eyes[0] * dir, q.eyes[1]] : comic && !tr.look.ghost ? (glanceAt(T, tr.seed).map((e, i) => e + look.eye[i]) as P2) : look.eye,
      lids: !comic || tr.look.ghost ? this.lids(T, tr.seed, fear) : fear > 0.5 ? 1 : Math.min(blinkAt(T, tr.seed), turnBlink),
      brows: comic ? Math.max(says!.brows, hears.brows) : undefined,
      open: said?.open ?? 0,
      round: said?.round ?? 0,
    };
    const right = now(tr.right, t)!.v,
      left = now(tr.left, t)!.v,
      f = this.followOf(p, tr, t),
      power = this.value(tr.lamp, t),
      painted = key.v === 'paint' ? paintedAt(t - key.t) : 1,
      held: Record<Side, Held | null> = { Left: null, Right: null };
    for (const [s, n] of [
      ['Right', right],
      ['Left', left],
    ] as [Side, string | null][])
      if (n) {
        const [name, doll] = n.split(':');
        held[s] = {
          name,
          swing: f?.swing ?? 0,
          on: power,
          foot: q.foot ? sub(q.foot, [q.x, 0, q.z]) : undefined,
          ...(doll ? { who: { name: doll, ...this.box.people[doll].look }, paint: painted } : {}),
        };
      }
    let lamp: Actor['lamp'] = null;
    for (const s of ['Left', 'Right'] as Side[]) {
      const h = held[s],
        light = h && THINGS[h.name].light;
      if (light && !lamp) {
        const at = q.b[`${s}Hand`],
          a = h.swing ?? 0;
        lamp = {
          side: s,
          power: power * light.power,
          color: light.color,
          at: [at[0] - Math.sin(a) * light.down, at[1] - Math.cos(a) * light.down, at[2]],
        };
      }
    }
    return {
      id: tr.id,
      look: tr.look,
      size: tr.size,
      x: q.x,
      z: q.z,
      body: q.b,
      face,
      dir,
      doing: { hands: q.hands, held, lag: f?.lag ?? 0, tails: f?.tails.length ? f.tails : undefined, lampLater: true },
      shown: this.value(tr.shown, t),
      since: t - (now(tr.shown, t)?.t ?? -9),
      act: q.act,
      moving: q.moving,
      speaks: !!said,
      lamp,
    };
  }

  /** Where somebody looks when the script says nothing: at the person who speaks, a moment after they begin; who speaks looks at the one they talk with. */
  private attention(p: ShotPlan, tr: Track): Key<{ v: Where | null; own: boolean }>[] {
    const had = p.eyes.get(tr.id);
    if (had) return had;
    const t0 = p.shot.start,
      mine = new Set(this.tl.shots.filter(q => q.scene === p.scene).map(q => q.id)),
      there = (q: Track, t: number) => this.value(q.shown, t) > 0.5,
      heard: Key<Where | null>[] = [{ t: -1, v: null }];
    let partner: string | null = null;
    for (const l of this.tl.lines) {
      const t = l.start - t0;
      if (!mine.has(l.shot) || t > p.shot.dur) continue;
      const at = Math.max(0, t),
        others = p.tracks.filter(q => q !== tr && there(q, at));
      if (l.who === tr.id) {
        const [x] = this.stands(tr, at),
          way = (q: Track) => Math.abs(this.stands(q, at)[0] - x),
          next = others.filter(q => !q.look.ghost && way(q) < 3.6).sort((a, b) => way(a) - way(b))[0];
        put(heard, { t: Math.max(-1, t - 0.15), v: others.some(q => q.id === partner) ? partner : (next?.id ?? null) });
      } else if (others.some(q => q.id === l.who)) {
        partner = l.who;
        put(heard, { t: Math.max(-1, t + 0.18 + 0.25 * rnd(tr.seed)), v: l.who });
      } else continue;
      put(heard, { t: Math.max(-1, l.end - t0 + 3.2), v: null });
    }
    // what the script says is always stronger
    const out: Key<{ v: Where | null; own: boolean }>[] = [];
    for (const t of [...new Set([...heard, ...tr.looks].map(k => k.t))].sort((a, b) => a - b)) {
      const said = now(tr.looks, t)?.v ?? null,
        v = said ?? now(heard, t)?.v ?? null,
        last = out[out.length - 1];
      if (!last || JSON.stringify(last.v.v) !== JSON.stringify(v)) out.push({ t, v: { v, own: said !== null } });
    }
    p.eyes.set(tr.id, out);
    return out;
  }

  private lids(T: number, seed: number, fear: number) {
    const every = 2.6 + (seed % 5) * 0.37,
      u = (T + seed * 0.7) % every;
    return u < 0.14 && fear < 0.5 ? 0.08 : 1;
  }

  /** The line that somebody else here speaks now (or has just ended): this person listens to it. */
  private heard(p: ShotPlan, tr: Track, T: number): TimedLine | null {
    return p.shot.lines.find(l => l.who !== tr.id && p.tracks.some(q => q.id === l.who) && T >= l.start && T < l.end + 1.6) ?? null;
  }

  /** Small movements of the head with the words. */
  private nod(l: TimedLine, T: number) {
    let v = 0;
    for (const w of l.words) {
      const u = T - l.start - w.start;
      if (u > -0.05 && u < 0.4) v += 4.2 * Math.exp(-Math.pow((u - 0.1) / 0.1, 2));
    }
    return Math.min(6, v);
  }

  private gaze(
    p: ShotPlan,
    tr: Track,
    t: number,
    q: { b: Body; x: number; z: number },
    turn: number,
    dir: number,
  ): { yaw: number; pitch: number; eye: P2; free: boolean; /** Seconds since the head began to turn. */ turned?: number } {
    const of = (v: Where | null): { yaw: number; pitch: number; eye: P2; free: boolean } => {
      if (v === null || v === undefined || v === 'ahead') return { yaw: 0, pitch: 0, eye: [0.22 * dir, 0], free: true };
      if (v === 'viewer') return { yaw: clamp(-turn * 0.92, -60, 60), pitch: 0, eye: [clamp(-turn / 200, -0.3, 0.3), 0.02], free: false };
      if (v === 'up' || v === 'down')
        return { yaw: 0, pitch: v === 'up' ? -20 : 22, eye: [0.2 * dir, v === 'up' ? 0.7 : -0.7], free: false };
      if (v === 'left' || v === 'right')
        return { yaw: clamp((v === 'left' ? -66 : 66) - turn, -58, 58), pitch: 0, eye: [v === 'left' ? -0.6 : 0.6, 0], free: false };
      const person = p.tracks.find(z => z.id === v),
        [X, Z] = person ? this.stands(person, t) : this.spot(p, v),
        high = person ? 1.35 * person.size : ((Array.isArray(v) ? (v as number[])[2] : undefined) ?? 1.2),
        dx = X - q.x,
        a = degreesTo(dx, Z - q.z, 72),
        up = Math.atan2(high - q.b.Head[1], Math.max(0.4, Math.abs(dx))) * 57.3;
      return {
        yaw: clamp(a - turn, -58, 58),
        pitch: clamp(-up, -24, 26),
        eye: [clamp(dx * 2, -0.55, 0.55), clamp(up / 40, -0.6, 0.6)],
        free: false,
      };
    };
    if (tr.look.comic) {
      const keys = this.attention(p, tr),
        mood = now(tr.moods, t)!.v,
        act = now(tr.acts, t)!.v,
        // who only listens turns the head a part of the way, the eyes do the rest. Sad people hardly lift the head
        part = (['sad', 'cry', 'sleep', 'dream'].includes(mood) || ['read', 'pray', 'cry', 'call', 'kneel'].includes(act) ? 0.3 : 0.62) * (1 - 0.8 * this.stands(tr, t)[2]),
        one = (k: Key<{ v: Where | null; own: boolean }>) => {
          const q = of(k.v.v);
          return k.v.own || q.free ? q : { ...q, yaw: q.yaw * part, pitch: q.pitch * part };
        },
        key = now(keys, t)!,
        old = before(keys, t),
        b = one(key);
      if (!old || key.t < 0) return { ...b, turned: 1e9 };
      const a = one(old),
        e = smooth((t - key.t) / 0.1),
        h = smooth((t - key.t - 0.08) / 0.56);
      return {
        yaw: lerp(a.yaw, b.yaw, h),
        pitch: lerp(a.pitch, b.pitch, h),
        eye: [lerp(a.eye[0], b.eye[0], e), lerp(a.eye[1], b.eye[1], e)],
        free: b.free,
        turned: Math.abs(a.yaw - b.yaw) > 14 ? t - key.t : 1e9,
      };
    }
    const key = now(tr.looks, t)!,
      old = before(tr.looks, t),
      b = of(key.v);
    if (!old || key.t < 0) return b;
    const a = of(old.v),
      e = ease(t, key.t, key.t + 0.12),
      h = ease(t, key.t + 0.06, key.t + 0.5);
    return {
      yaw: lerp(a.yaw, b.yaw, h),
      pitch: lerp(a.pitch, b.pitch, h),
      eye: [lerp(a.eye[0], b.eye[0], e), lerp(a.eye[1], b.eye[1], e)],
      free: b.free,
    };
  }

  /** Swinging lamp and loose cloth, worked out once for the whole shot. */
  private followOf(p: ShotPlan, tr: Track, t: number): Follow | null {
    if (tr.look.comic) return null;
    const scarf = !!tr.look.wears?.includes('muffler'),
      hangs = [...tr.left, ...tr.right].some(k => k.v && THINGS[k.v.split(':')[0]].swings);
    if (!scarf && !hangs && !tr.walks.length) return null;
    let all = p.follow.get(tr.id);
    if (!all) {
      const side: Side = tr.left.some(k => k.v && THINGS[k.v.split(':')[0]].swings) ? 'Left' : 'Right';
      const of = (s: number): Pull => {
        const q = this.bodyOf(p, tr, s, 0),
          m = now(tr.moods, s)!;
        return {
          x: q.x,
          hand: q.b[`${side}Hand`][0],
          neck: [q.b.Neck[0], q.b.Neck[1]],
          low: q.b.crossed ? 0.2 * tr.size : q.b.Hips[1] < 0.42 * tr.size ? q.b.Hips[1] : 0.04,
          dir: Math.sign(q.b.fwd[0]) || 1,
          fear: ['scared', 'shock'].includes(m.v) ? ease(s, m.t, m.t + 0.3) : 0,
        };
      };
      all = followAll(of, p.shot.dur, this.tl.fps, p.shot.start, scarf, tr.size);
      p.follow.set(tr.id, all);
    }
    return all[clamp(Math.round(t * this.tl.fps), 0, all.length - 1)];
  }

  // ---------------------------------------------------------------- the camera
  camera(p: ShotPlan, t: number): { spec: PaintCamera; t0: number; t1: number } {
    let i = 0;
    while (i < p.cams.length - 1 && p.cams[i + 1].t <= t + 1e-6) i++;
    return { spec: p.cams[i].spec, t0: p.cams[i].t, t1: p.cams[i + 1]?.t ?? p.shot.dur };
  }

  /** Metres of the world in the height of the picture. */
  metres(c: PaintCamera, place: PaintPlace) {
    return typeof c.size === 'number'
      ? c.size
      : this.comic && COMIC_SIZES[c.size ?? '']
        ? COMIC_SIZES[c.size!]
        : (SIZES[c.size ?? '']?.metres ??
          (Array.isArray(c.look) && typeof c.look[0] === 'string' ? SIZES.full.metres : (place.camera.size ?? SIZES.wide.metres)));
  }

  /** Two or more persons that the camera looks at. */
  private group(p: ShotPlan, c: PaintCamera): Track[] {
    if (!Array.isArray(c.look) || typeof c.look[0] !== 'string') return [];
    return (c.look as string[]).map(n => p.tracks.find(q => q.id === n)).filter((q): q is Track => !!q);
  }

  /** What kind of picture this is: the place, one face, or a near drawing of the place. */
  kind(p: ShotPlan, t: number): 'stage' | 'face' | 'detail' {
    const { spec, t0, t1 } = this.camera(p, t);
    if (typeof spec.look === 'string' && p.place.details?.[spec.look]) return 'detail';
    // a hand goes to a door or a telephone: then the place must be sharp and stand where it really is
    if (this.comic && p.tracks.some(q => [spec.look].flat().includes(q.id) && q.reaches.some(k => k.place && k.off > t0 && k.t0 < t1))) return 'stage';
    if (this.comic && spec.size === 'half' && this.group(p, spec).length > 1) return 'face';
    return this.metres(spec, p.place) <= (this.comic ? COMIC_NEAR : 1) && typeof spec.look === 'string' && p.tracks.some(q => q.id === spec.look) ? 'face' : 'stage';
  }

  /** The middle of a joint during this camera, so that the picture is calm while the person breathes. */
  private steady(p: ShotPlan, tr: Track, joint: 'Head' | 'RightHand' | 'LeftHand' | 'LeftFoot', t0: number, t1: number): V3 {
    const id = `${tr.id}|${joint}|${t0}`,
      had = p.steady.get(id);
    if (had) return had;
    let s: V3 = [0, 0, 0];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const q = this.bodyOf(p, tr, lerp(t0, t1, (i + 0.5) / n), 0),
        v = q.b[joint];
      s = add(s, [v[0] + q.x, v[1], q.z], 1 / n);
    }
    p.steady.set(id, s);
    return s;
  }

  view(p: ShotPlan, t: number, W: number, H: number, hand = 1): View {
    const { spec, t0, t1 } = this.camera(p, t),
      M = this.metres(spec, p.place),
      u = Math.min(W, H) / 1080,
      T = p.shot.start + t,
      go = clamp((t - t0) / Math.max(0.1, t1 - t0)),
      move = spec.move ?? 'creep',
      a = spec.amount ?? 1,
      soft = smooth(go) * 0.6 + go * 0.4;
    const near =
      move === 'push-in'
        ? 1 + 0.16 * a * soft
        : move === 'creep'
          ? 1 + (this.comic ? 0.085 : 0.055) * a * soft
          : move === 'pull-out'
            ? 1 + 0.16 * a * (1 - soft)
            : move === 'follow'
              ? 1 + 0.05 * go
              : 1;
    let k = (H / M) * near;
    const who = typeof spec.look === 'string' ? p.tracks.find(q => q.id === spec.look) : undefined,
      group = this.group(p, spec);
    let x = p.place.camera.x,
      horizon: number,
      d = 1;
    // where the ground lies in the picture: deep for the whole place, just inside for a whole person
    const ground = (part: number) => H * part - EYE * k;
    if (who) {
      const small = M <= 1,
        joint = spec.size === 'hand' ? (now(who.right, t)?.v ? 'RightHand' : 'LeftHand') : spec.size === 'feet' ? 'LeftFoot' : 'Head',
        at = this.steady(p, who, joint, t0, t1),
        dir = Math.sin(this.turnAt(who, (t0 + t1) / 2) / 57.3),
        lead = spec.side ? (spec.side === 'left' ? 0.26 : -0.26) : clamp(dir, -1, 1) * (small ? 0.055 : 0.09);
      d = depthOf(at[2]);
      x = at[0] + (lead * W) / (k * d);
      if (!small && who.walks.some(w => w.t1 > t0))
        x =
          move === 'follow'
            ? this.goes(who, t) + (clamp(dir, -1, 1) * 0.14 * W) / k
            : lerp(this.stands(who, t0)[0], this.stands(who, t1)[0], 0.5);
      horizon =
        spec.size === 'feet'
          ? ground(0.86)
          : small
            ? H * (spec.size === 'eyes' ? 0.5 : 0.48) + (at[1] + 0.045 - EYE) * k * d
            : M <= 2
              ? H * 0.37 + (at[1] - EYE) * k * d
              : M < 3
                ? ground(0.92)
                : H * 0.515;
    } else if (group.length) {
      const xs = group.map(q => this.stands(q, (t0 + t1) / 2)[0]),
        wide = Math.max(...xs) - Math.min(...xs);
      x = (Math.max(...xs) + Math.min(...xs)) / 2;
      if (this.comic && spec.size === 'half') {
        // two people from the head to the belt
        k = Math.min(k, (W / (wide + 1.1)) * near);
        const eyes = group.map(q => this.steady(p, q, 'Head', t0, t1)[1]);
        horizon = H * 0.38 + (eyes.reduce((s, y) => s + y, 0) / eyes.length - EYE) * k;
      } else {
        k = Math.min(k, (W / (wide + 1.5)) * near);
        horizon = H / k < 3 ? H * 0.92 - EYE * k : H * 0.515;
      }
    } else {
      if (Array.isArray(spec.look)) x = (spec.look as [number, number])[0];
      else if (spec.look && !p.place.details?.[spec.look as string]) x = this.spot(p, spec.look, `Shot "${p.shot.id}": camera`)[0];
      horizon = M < 3 ? ground(0.92) : H * 0.515;
      if (Array.isArray(spec.look) && spec.look[1]) horizon = H * 0.5 + ((spec.look as [number, number])[1] - EYE) * k;
    }
    if (move === 'left' || move === 'right') x += (move === 'left' ? -1 : 1) * 0.45 * a * (soft - 0.5);
    if (move === 'up' || move === 'down') horizon += (move === 'up' ? 1 : -1) * 0.12 * H * a * (soft - 0.5);
    if (move === 'drift') x += 0.1 * a * Math.sin(go * Math.PI * 2);
    // calm people need a camera that lives: it slides slowly, each time to the other side, and near and far move against each other
    if (this.comic && (move === 'push-in' || move === 'creep') && M < 3)
      x += ((this.plans.indexOf(p) + p.cams.findIndex(q => q.spec === spec)) % 2 ? -1 : 1) * 0.12 * M * clamp((t1 - t0) / 3, 0.4, 1.3) * (soft - 0.5);
    const [x0, x1] = p.place.reach,
      w = W / 2 / k;
    if (M > 1) x = x1 - x0 > 2 * w ? clamp(x, x0 + w, x1 - w) : (x0 + x1) / 2;
    // the hand that holds the camera
    const shake = p.fx.filter(q => q.do === 'shake' && t >= q.t && t < q.t + (q.dur ?? 0.5)).length,
      h = hand * (move === 'handheld' ? 3.2 : 1);
    x += (((0.01 * h * noise1(T * 0.9, 1) + shake * 0.03 * noise1(T * 15, 3)) * 300 * u) / k) * (M <= 1 ? 1.6 : 1);
    horizon += (2.6 * h * noise1(T * 0.8, 2) + shake * 9 * noise1(T * 14, 4)) * u;
    return { W, H, u, x, k, horizon, eye: EYE };
  }

  /** Where a walking person is, without the small steps: for a camera that goes along. */
  private goes(tr: Track, t: number) {
    let s = 0;
    for (let i = -4; i <= 4; i++) s += this.stands(tr, t + i * 0.12)[0];
    return s / 9;
  }
}

/** How much of the doll is painted after so many seconds of the act "paint". */
const paintedAt = (t: number) => clamp(0.26 + 0.095 * t);

/** Acts that need a thing in the hand: then the act says where the hand is. */
const OWN: Record<string, string[]> = {
  paint: ['putla', 'kuchi'],
  read: ['chitthi'],
  drink: ['kulhad'],
  warm: ['kulhad'],
  phone: ['phone'],
  wonder: ['putla', 'diya', 'chitthi', 'kulhad'],
  stir: ['kuchi'],
};
