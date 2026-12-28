// Acting over time: turns a shot's actors and actions into a puppet rig for any moment.
// Pure maths (no drawing), so the picture and the sound (footsteps, cloth) use the very same timing.
import type { ActorSpec, TimedAction, TimedLine, TimedShot } from './types.ts';
import { GESTURES, MOODS, REST_ARMS, REST_LEGS, STEP_PHASES, sitLegs, stepLength, stepsPerSecond, walkCycle } from '../library/characters/acting.ts';
import type { GestureArm, GestureDef } from '../library/characters/acting.ts';
import { alive, drag, feelingOf, plant, walkStyle, weight, type WalkStyle } from '../library/characters/feeling.ts';
import { NEUTRAL_FACE, kneelDrop, landmark, reach, solve } from '../library/characters/model.ts';
import type { Face, Limb, Rig } from '../library/characters/model.ts';
import type { Puppet } from '../library/characters/draw.ts';
import { PROPS } from '../library/props/index.ts';
import { backOut, clamp, easeInOut, fbm, hashStr, lerp, rng, smooth } from './util.ts';

export const STAGE_W = 1920;
export interface Ground { y: (z: number) => number; s: (z: number) => number; surface: string }
export interface MouthShape { open: number; wide: number; round: number }
export type MouthSource = (line: TimedLine, tInLine: number) => MouthShape;

type Look = { kind: 'actor'; id: string } | { kind: 'point'; x: number; y: number } | { kind: 'dir'; dir: 'up' | 'down' | 'camera' | 'away' | 'ahead' };
interface Move { t0: number; t1: number; x0: number; x1: number; z0: number; z1: number; run: number; d0: number; d1: number; stride: number; style?: WalkStyle }
export interface Plan {
  id: string; puppet: Puppet; seed: number; spec: ActorSpec;
  x0: number; z0: number; facing0: 1 | -1; turn0: number;
  moves: Move[];
  facings: { t: number; f: 1 | -1 }[];
  bases: { t: number; sit: boolean; seat: number }[];
  kneels: { t: number; v: boolean }[];
  hugs: { t: number; dur: number; other: string; big: boolean }[];   // a hug of two people: both plans get one
  moods: { t: number; mood: string }[];
  looks: { t: number; look: Look | null }[];
  gestures: { t: number; name: string; dur: number; def: GestureDef; to?: string }[];   // to: the hand goes to the hand of this person
  poses: { t: number; name: string | null }[];
  holds: { t: number; side: 'near' | 'far'; prop: string | null }[];
  vis: { t: number; v: boolean }[];
  speech: { start: number; end: number; line: TimedLine }[];
  blinks: number[];
  gaze: { t: number; look: Look | null; own: boolean }[];             // where the eyes go, own = asked for in the script
  beats: { t: number; side: 'near' | 'far' | null; size: number; nod?: boolean }[];   // hands and head that go with the words
}

export interface ActorFrame { id: string; x: number; z: number; y: number; scale: number; facing: 1 | -1; rig: Rig; visible: boolean; puppet: Puppet; headY: number; speaking: boolean; over: boolean }

const last = <T extends { t: number }>(list: T[], t: number): T | undefined => { let r: T | undefined; for (const e of list) { if (e.t <= t) r = e; else break; } return r; };
const OFF_L = -0.14 * STAGE_W, OFF_R = 1.14 * STAGE_W;

/** Builds every actor's plan for a shot. `start` carries each actor's end state from the previous shot of the same scene. */
export function planShot(shot: TimedShot, puppets: Record<string, Puppet>, ground: Ground, start: Record<string, Partial<ActorSpec>> = {}): Plan[] {
  const shotStart = shot.start;
  const plans = (shot.spec.actors ?? []).map(raw => {
    const spec: ActorSpec = { ...(start[raw.who] ?? {}), ...raw };
    const puppet = puppets[spec.who];
    const seed = hashStr(spec.who + shot.id);
    const acts = shot.actions.filter(a => a.who === spec.who);
    const legLen = puppet.b.thigh + puppet.b.shin, chair = puppet.b.shin + puppet.b.footH - puppet.b.legW * 0.6;   // a seat height that fits this body
    let x = (spec.x ?? 0.5) * STAGE_W, z = clamp(spec.z ?? 0.2, 0, 1);
    const enter = acts.find(a => a.do === 'enter');
    if (enter) x = (enter.from ?? (x < STAGE_W / 2 ? 'left' : 'right')) === 'left' ? OFF_L : OFF_R;
    const facing0: 1 | -1 = spec.facing === 'left' ? -1 : spec.facing === 'right' ? 1 : enter ? ((enter.from ?? 'left') === 'left' ? 1 : -1) : x > STAGE_W / 2 ? -1 : 1;
    const p: Plan = {
      id: spec.who, puppet, seed, spec, x0: x, z0: z, facing0, turn0: clamp(spec.turn ?? 0.5, 0, 0.95),
      moves: [], facings: [], bases: [{ t: -1, sit: spec.pose === 'sit', seat: spec.seat ?? chair }], moods: [{ t: start[spec.who]?.mood === (spec.mood ?? 'neutral') ? -9 : -1, mood: spec.mood ?? 'neutral' }],
      looks: [], gestures: [], poses: [{ t: -1, name: spec.pose && !['sit', 'stand', 'kneel'].includes(spec.pose) ? spec.pose : null }], kneels: [{ t: -9, v: spec.pose === 'kneel' }], hugs: [],
      holds: [{ t: -1, side: 'far', prop: spec.hold ?? null }, { t: -1, side: 'near', prop: spec.holdNear ?? null }],
      vis: [{ t: -1, v: !spec.hidden }], speech: [], blinks: [], gaze: [], beats: [],
    };
    let busy = 0, dist = 0;
    for (const a of acts) {
      const t = a.t;
      switch (a.do) {
        case 'walk': case 'run': case 'enter': case 'exit': {
          const run = a.do === 'run' ? 1 : 0, t0 = Math.max(t, busy); if (last(p.kneels, t0)?.v) p.kneels.push({ t: t0 - 0.3, v: false });   // nobody walks on their knees
          const tx = a.do === 'exit' ? ((a.to === 'left' || (a.to === undefined && x < STAGE_W / 2)) ? OFF_L : OFF_R) : typeof a.to === 'number' ? a.to * STAGE_W : x;
          const tz = a.z ?? z, s = (ground.s(z) + ground.s(tz)) / 2;
          const style = walkStyle(last(p.moods, t0)?.mood ?? 'neutral', puppet.b, run), stride = stepLength(legLen, run) * (puppet.fit.lower === 'saree' ? 0.74 : 1) * s * style.stride, speed = stepsPerSecond(puppet.b.child, run) * stride * style.pace;
          const d = Math.hypot(tx - x, (tz - z) * 520 * s);
          const dur = a.dur ?? Math.max(0.6, d / speed + 0.35);
          if (tx !== x) p.facings.push({ t: t0, f: tx > x ? 1 : -1 });
          p.moves.push({ t0, t1: t0 + dur, x0: x, x1: tx, z0: z, z1: tz, run, d0: dist, d1: dist + d, stride, style });
          dist += d; x = tx; z = tz; busy = t0 + dur;
          break;
        }
        case 'turn': p.facings.push({ t, f: a.to === 'left' ? -1 : a.to === 'right' ? 1 : (last(p.facings, t)?.f ?? facing0) === 1 ? -1 : 1 }); break;
        case 'sit': p.bases.push({ t, sit: true, seat: typeof a.value === 'number' ? a.value : spec.seat || chair }); break;
        case 'stand': p.bases.push({ t, sit: false, seat: 0 }); p.kneels.push({ t, v: false }); break;
        case 'kneel': p.kneels.push({ t, v: true }); break;
        case 'mood': p.moods.push({ t, mood: String(a.name ?? a.to ?? 'neutral') }); break;
        case 'look': p.looks.push({ t, look: toLook(a.to) }); break;
        case 'pose': p.kneels.push({ t, v: a.name === 'kneel' }); p.poses.push({ t, name: a.name && !['stand', 'kneel'].includes(a.name) ? a.name : null }); break;
        case 'hold': p.holds.push({ t, side: a.hand ?? 'far', prop: a.prop ?? null }); break;
        case 'drop': p.holds.push({ t, side: a.hand ?? 'far', prop: null }); break;
        case 'give': {
          const side = a.hand ?? 'far';
          p.gestures.push({ t, name: 'reach', dur: 0.6, def: GESTURES.reach, to: typeof a.to === 'string' ? a.to : undefined });
          p.holds.push({ t: t + 0.75, side, prop: null });
          break;
        }
        case 'show': p.vis.push({ t, v: true }); break;
        case 'hide': p.vis.push({ t, v: false }); break;
        default:
          if (GESTURES[a.do] && !(a.do === 'hug' && typeof a.to === 'string')) p.gestures.push({ t, name: a.do, dur: a.dur ?? GESTURES[a.do].dur, def: GESTURES[a.do] });
      }
    }
    // things handed over by other actors
    for (const a of shot.actions) if (a.do === 'give' && a.to === spec.who) {
      p.holds.push({ t: a.t + 0.75, side: 'far', prop: givenProp(shot, a, start) }); if (a.who) p.gestures.push({ t: a.t + 0.22, name: 'reach', dur: 0.45, def: GESTURES.reach, to: a.who });   // the other one stretches out a hand to take it
    }
    p.holds.sort((a, b) => a.t - b.t); p.facings.sort((a, b) => a.t - b.t);
    p.speech = shot.lines.filter(l => l.who === spec.who).map(l => ({ start: l.start - shotStart, end: l.end - shotStart, line: l }));
    // blinks: irregular, like real people (and one with each big change)
    const r = rng(seed);
    for (let t = 0.3 + r() * 2; t < shot.dur + 1; t += 1.8 + r() * 3.8) { p.blinks.push(t); if (r() < 0.15) p.blinks.push(t + 0.32); }
    for (const e of [...p.looks, ...p.gestures]) if (r() < 0.6) p.blinks.push(e.t + 0.02);
    p.blinks.sort((a, b) => a - b);
    return p;
  });
  for (const a of shot.actions) if (a.do === 'hug' && typeof a.to === 'string') planHug(plans, a, ground);
  for (const p of plans) { p.gaze = gazes(p, plans); p.beats = talkBeats(p, plans); }
  return plans;
}

/** Everything the eyes do in a shot: what the script asks for, else the person who speaks. As a list of changes, so every change can be acted. */
function gazes(p: Plan, plans: Plan[]): Plan['gaze'] {
  const others = plans.filter(o => o !== p), at = (t: number): { look: Look | null; own: boolean } => {
    const own = last(p.looks, t)?.look; if (own) return { look: own, own: true };
    const who = others.find(o => o.speech.some(s => t >= s.start - 0.2 && t <= s.end + 0.3)) ?? (p.speech.some(s => t >= s.start && t <= s.end) ? others[0] : undefined);
    return { look: who ? { kind: 'actor', id: who.id } : null, own: false };
  };
  const times = [-1, ...p.looks.map(l => l.t), ...others.flatMap(o => o.speech.flatMap(s => [s.start - 0.2, s.end + 0.301])), ...p.speech.flatMap(s => [s.start, s.end + 0.001])].sort((a, b) => a - b), out: Plan['gaze'] = [];
  for (const t of times) { const g = at(t), l = out.at(-1); if (!l || JSON.stringify(l.look) !== JSON.stringify(g.look) || l.own !== g.own) out.push({ t, ...g }); }
  return out;
}

/** People speak with their hands: a small move on some of the words, more when the feeling is strong. The one who listens nods now and then. */
function talkBeats(p: Plan, plans: Plan[]): Plan['beats'] {
  const r = rng(p.seed + 77), out: Plan['beats'] = []; let side: 'near' | 'far' = r() < 0.6 ? 'far' : 'near';
  const busy = (t: number) => p.gestures.some(g => t > g.t - 0.5 && t < g.t + g.dur + 0.7) || p.hugs.some(h => t > h.t - 0.6 && t < h.t + h.dur + 1.2) || p.moves.some(m => t > m.t0 - 0.2 && t < m.t1);
  for (const s of p.speech) {
    let free = s.start + 0.12; const size = feelingOf(last(p.moods, s.start)?.mood ?? 'neutral').talk ?? 0.6;
    for (const w of s.line.words ?? []) {
      const t = s.start + w.start + 0.06; if (t < free || w.end - w.start < 0.14 || busy(t)) continue;
      const pose = last(p.poses, t)?.name, open = (q: 'near' | 'far') => !p.holds.filter(h => h.side === q && h.t <= t).at(-1)?.prop && !pose, use = open(side) ? side : open(side === 'near' ? 'far' : 'near') ? (side === 'near' ? 'far' : 'near') : null;
      out.push({ t, side: use, size: size * (0.75 + 0.5 * r()) }); free = t + 0.62 + r() * 0.6; if (r() < 0.55) side = side === 'near' ? 'far' : 'near';
    }
  }
  const soft = ['neutral', 'calm', 'happy', 'tender', 'proud', 'shy', 'thinking', 'determined'];
  for (const o of plans) if (o !== p) for (const s of o.speech) { const t = s.end - 0.1 + r() * 0.25; if (r() < 0.6 && soft.includes(last(p.moods, t)?.mood ?? '') && !busy(t)) out.push({ t, side: null, size: 0.8, nod: true }); }
  return out.sort((a, b) => a.t - b.t);
}

/** A hug of two people. A much taller person goes down on their knees, the one who hugs walks close enough, and both hold each other. */
function planHug(plans: Plan[], a: TimedAction, ground: Ground) {
  const p = plans.find(x => x.id === a.who), o = plans.find(x => x.id === a.to); if (!p || !o || p === o) return;
  const big = p.puppet.b.height >= o.puppet.b.height ? p : o, small = big === p ? o : p, sits = last(big.bases, a.t)?.sit;
  if (big.puppet.b.height > small.puppet.b.height * 1.22 && !sits && !last(big.kneels, a.t)?.v) big.kneels.push({ t: a.t, v: true });
  const P = placeAt(p, ground, a.t), O = placeAt(o, ground, a.t), sp = ground.s(P.z), so = ground.s(O.z), side = O.x >= P.x ? 1 : -1;
  const gap = (p.puppet.b.headRx * sp + o.puppet.b.headRx * so) * HUG_GAP, d = Math.abs(O.x - P.x) - gap; let t = a.t;
  if (d > 8) {
    const legs = p.puppet.b.thigh + p.puppet.b.shin, stride = stepLength(legs, 0) * (p.puppet.fit.lower === 'saree' ? 0.74 : 1) * sp, dur = Math.max(0.6, d / (stepsPerSecond(p.puppet.b.child, 0) * stride) + 0.35);
    p.moves.push({ t0: a.t, t1: a.t + dur, x0: P.x, x1: P.x + side * d, z0: P.z, z1: P.z, run: 0, d0: P.dist, d1: P.dist + d, stride }); p.moves.sort((x, y) => x.t0 - y.t0);
    const next = p.moves.find(m => m.t0 > a.t); if (next) next.x0 = P.x + side * d;
    t += dur - 0.4;
  } else if (!last(big.kneels, a.t - 0.5)?.v && last(big.kneels, a.t)?.v) t += 0.35;   // first down, then the arms
  for (const [x, f] of [[p, side], [o, -side]] as [Plan, 1 | -1][]) { if ((last(x.facings, a.t)?.f ?? x.facing0) !== f) { x.facings.push({ t: a.t, f }); x.facings.sort((m, n) => m.t - n.t); } }
  const dur = a.dur ?? 2.4; p.hugs.push({ t, dur, other: o.id, big: big === p }); o.hugs.push({ t, dur, other: p.id, big: big === o });
}
const HUG_GAP = 1.08;   // distance between the two, in head widths

/** How far down on the knees someone is at time t (0 to 1). */
export function kneelAt(p: Plan, t: number): number {
  let k = p.kneels[0].v ? 1 : 0; for (const e of p.kneels) k = lerp(k, e.v ? 1 : 0, smooth((t - e.t) / 0.75)); return k;
}
/** 0 to 1 while two people hold each other. */
const hugAt = (h: { t: number; dur: number }, t: number) => smooth((t - h.t) / 0.6) * (1 - smooth((t - h.t - 0.6 - h.dur) / 0.6));

/** What a "give" action hands over: the named prop, else whatever the giver holds at that moment. */
function givenProp(shot: TimedShot, give: TimedAction, start: Record<string, Partial<ActorSpec>>): string | null {
  if (give.prop) return give.prop;
  const giver = shot.spec.actors?.find(x => x.who === give.who), key = give.hand === 'near' ? 'holdNear' : 'hold';
  let prop = giver?.[key] ?? start[give.who ?? '']?.[key] ?? null;
  for (const a of shot.actions) if (a.who === give.who && a.t <= give.t && (a.hand ?? 'far') === (give.hand ?? 'far')) { if (a.do === 'hold') prop = a.prop ?? null; if (a.do === 'drop') prop = null; }
  return prop;
}

function toLook(to: unknown): Look | null {
  if (to === null || to === undefined || to === 'none' || to === false) return null;
  if (typeof to === 'number') return { kind: 'point', x: to * STAGE_W, y: 540 };
  const s = String(to);
  if (['up', 'down', 'camera', 'away', 'ahead'].includes(s)) return { kind: 'dir', dir: s as 'up' };
  return { kind: 'actor', id: s };
}

/** Where an actor stands at time t (needed by others to look at them). */
export function placeAt(p: Plan, ground: Ground, t: number): { x: number; z: number; walk: number; run: number; dist: number; moving: Move | null } {
  let x = p.x0, z = p.z0, walk = 0, run = 0, dist = 0, moving: Move | null = null;
  for (const m of p.moves) {
    if (t >= m.t1) { x = m.x1; z = m.z1; dist = m.d1; continue; }
    if (t > m.t0) {
      const u = (t - m.t0) / (m.t1 - m.t0), ramp = Math.min(0.35, (m.t1 - m.t0) / 3) / (m.t1 - m.t0);
      // ease in and out of the walk: speed rises and falls instead of jumping
      const k = ramp > 0 ? easeProgress(u, ramp) : u;
      x = lerp(m.x0, m.x1, k); z = lerp(m.z0, m.z1, k); dist = lerp(m.d0, m.d1, k);
      walk = smooth(Math.min(u / Math.max(ramp, 0.001), (1 - u) / Math.max(ramp, 0.001), 1) * 1.5); run = m.run; moving = m;
    }
    break;
  }
  void ground;
  return { x, z, walk, run, dist, moving };
}
function easeProgress(u: number, r: number): number {
  // constant speed in the middle, quadratic ramps of length r at both ends
  const v = 1 / (1 - r);
  if (u < r) return (v * u * u) / (2 * r);
  if (u > 1 - r) { const w = 1 - u; return 1 - (v * w * w) / (2 * r); }
  return v * (u - r / 2);
}

const WIND = 0.16;   // seconds of preparing before a gesture
const ENV = (t: number, t0: number, dur: number, attack = 0.28, release = 0.5) => {
  if (t < t0 - WIND || t > t0 + attack + dur + release) return { e: 0, antic: 0 };
  if (t < t0) return { e: 0, antic: smooth((t - (t0 - WIND)) / WIND) };              // a small wind-up before the move
  if (t < t0 + attack) { const u = (t - t0) / attack; return { e: backOut(u * (0.35 + 0.65 * u)), antic: 1 - u }; }   // starts soft, gets fast, goes a little too far and comes back
  if (t < t0 + attack + dur) return { e: 1, antic: 0 };
  return { e: 1 - easeInOut((t - t0 - attack - dur) / release), antic: 0 };
};

/** A long way for the arm needs more time than a short one. */
const attackOf = (d: GestureDef) => d.attack ?? clamp(0.26 + 0.08 * Math.max(0, ...[d.near, d.far].map(q => (q?.angles ? Math.abs(q.angles[0]) + Math.abs(q.angles[1]) * 0.5 : 1.4))), 0.3, 0.54);

function blendFace(a: Partial<Face>, b: Partial<Face>, k: number): Face {
  const fa = { ...NEUTRAL_FACE, ...a }, fb = { ...NEUTRAL_FACE, ...b }, out = { ...fa };
  for (const key of Object.keys(fa) as (keyof Face)[]) out[key] = lerp(fa[key], fb[key], k);
  return out;
}

export interface FrameCtx { t: number; ground: Ground; plans: Plan[]; mouth: MouthSource; wet: boolean; bare?: boolean; plain?: boolean }   // bare: without the arms of a hug (one person's arms need the other one's body first), plain: also without what hangs and swings

export function actorFrame(p: Plan, fc: FrameCtx): ActorFrame {
  const { t, ground } = fc, b = p.puppet.b, u = b.headRy / 85;
  const pos = placeAt(p, ground, t);
  const scale = ground.s(pos.z), y = ground.y(pos.z);
  // ---- facing, with a quick turn through the front
  let facing = p.facing0, turnMul = 1;
  const fch = last(p.facings, t);
  if (fch) {
    const prev = last(p.facings.filter(f => f.t < fch.t), t)?.f ?? p.facing0, k = (t - fch.t) / 0.32;
    facing = fch.f;
    if (k < 1 && prev !== fch.f) { if (k < 0.5) { facing = prev; turnMul = 1 - 2 * k; } else turnMul = 2 * k - 1; }
  }
  // ---- mood (blended over 0.45 s)
  const mNow = last(p.moods, t)!, mPrev = last(p.moods.filter(m => m.t < mNow.t), t) ?? mNow;
  const since = t - mNow.t, mk = smooth(since / 0.45), mf = smooth(since / 0.26), moodA = MOODS[mPrev.mood] ?? MOODS.neutral, moodB = MOODS[mNow.mood] ?? MOODS.neutral;
  let face = blendFace(moodA.face, moodB.face, mf);
  const mb = (key: 'lean' | 'shrug' | 'tilt' | 'breath', d = 0) => lerp(moodA.body?.[key] ?? d, moodB.body?.[key] ?? d, backOut(since / 0.5, 1.1));
  // a new feeling is acted: first a small sink with narrow eyes, then the reaction, then it settles
  const feelA = feelingOf(mPrev.mood), feelB = feelingOf(mNow.mood), next = p.moods.find(m => m.t > t), nextF = next && next.mood !== mNow.mood ? feelingOf(next.mood) : null;
  const pre = nextF && next!.t - t < 0.14 ? smooth(1 - (next!.t - t) / 0.14) * (nextF.take ?? 0.3) : 0, kick = mNow !== mPrev && mNow.mood !== mPrev.mood && since < 1.2 ? (feelB.take ?? 0.3) * Math.exp(-5 * since) * Math.sin(13 * since) : 0, way = feelB.back ?? 0;
  if (pre > 0) { face.squint = Math.max(face.squint, 0.5 * pre); face.lid = Math.max(face.lid, 0.45 * Math.min(1, pre)); }
  if (way > 0) { face.eyeOpen += 0.12 * kick * way; face.browY -= 5 * kick * way; }
  // ---- base: stand / sit
  const bNow = last(p.bases, t)!, bPrev = last(p.bases.filter(x => x.t < bNow.t), t) ?? bNow;
  const sk = smooth((t - bNow.t) / 0.72), sitAmt = lerp(bPrev.sit ? 1 : 0, bNow.sit ? 1 : 0, sk), seat = bNow.sit ? bNow.seat : bPrev.seat;
  // ---- idle life: breathing, weight shift, small head drift
  const sd = p.seed % 1000, breathRate = (b.child ? 0.34 : 0.26) * (1 + 0.25 * mb('breath', 1)), talking = p.speech.find(s => t >= s.start && t <= s.end);
  const breath = Math.sin(t * Math.PI * 2 * breathRate + sd) * (talking ? 0.4 : 1) * mb('breath', 1);
  const lifeA = alive(mPrev.mood, t, sd), lifeB = alive(mNow.mood, t, sd), life = (key: keyof typeof lifeA) => lerp(lifeA[key], lifeB[key], mk), H = b.headRy, stand = weight(t, sd, b.child);
  let hipX = (life('x') + 0.09 * stand - 0.45 * mb('lean')) * H, dip = (0.012 + life('dip') + 0.07 * pre + 0.05 * Math.abs(kick)) * H;   // hips go against the lean, so the body stays in balance
  const rig: Rig = {
    hipX: 0, hipY: 0, lean: mb('lean') + life('lean') - 0.009 * stand + fbm(t * 0.22, sd + 3) * 0.012 + 0.035 * pre * (nextF?.back ?? 0) - 0.085 * kick * way, shrug: mb('shrug') + life('shrug') + 0.45 * kick * Math.max(0, way) - 0.2 * kick * Math.max(0, -way), breath,
    turn: p.turn0 * turnMul, head: { tilt: mb('tilt') + life('tilt') + fbm(t * 0.4, sd + 7) * 0.025 + 0.05 * pre - 0.05 * kick * way, turn: p.turn0 * turnMul, nod: 0, roll: life('roll') + 0.018 * stand + fbm(t * 0.3, sd + 11) * 0.02 },
    arms: { near: { ...REST_ARMS.near }, far: { ...REST_ARMS.far } }, legs: { near: { ...REST_LEGS.near }, far: { ...REST_LEGS.far } },
    farArmFront: false, ground: true, sit: sitAmt, seat, face, props: {}, sway: 0, kneel: kneelAt(p, t),
  };
  // arms hang a little differently on each person
  const armOf = (f: typeof feelA, side: 'near' | 'far', age: number) => { const r = REST_ARMS[side], q = f[side], k = (f.relax ?? 0) * smooth((age - 1) / 1.1); return { a: lerp(q?.[0] ?? r.a, r.a, k), b: lerp(q?.[1] ?? r.b, r.b, k) }; };
  for (const side of ['near', 'far'] as const) {   // the arms take the shape of the feeling, a little later than the body, and not both at once
    const k = backOut((since - (side === 'near' ? 0.1 : 0.05)) / 0.5, 1.2), A = armOf(feelA, side, t - mPrev.t), B = armOf(feelB, side, since); if (since < 0.05) { rig.arms[side] = { ...rig.arms[side], ...A }; continue; }
    rig.arms[side] = { a: lerp(A.a, B.a, k), b: lerp(A.b, B.b, k), hand: (k > 0.4 ? feelB : feelA)[side]?.[2] ?? 'relaxed' };
  }
  const st = lerp(feelA.stance ?? 0, feelB.stance ?? 0, mk); rig.legs.near.a -= st > 0 ? 0.075 * st : 0.035 * st; rig.legs.far.a += st > 0 ? 0.085 * st : 0.04 * st;
  for (const side of ['near', 'far'] as const) rig.arms[side].a -= rig.lean * 0.6;   // arms hang straight down, also from a body that leans
  rig.arms.near.a += Math.sin(sd) * 0.03 + life('a') - breath * 0.012; rig.arms.far.a += Math.cos(sd) * 0.03 + life('a') * 0.7 - breath * 0.01; rig.arms.near.b += life('b'); rig.arms.far.b += life('b') * 0.6;
  if (fch && t - fch.t < 0.4) dip += Math.sin(clamp((t - fch.t) / 0.4) * Math.PI) * 0.07 * H;   // a turn starts from the knees
  // ---- walking
  if (pos.walk > 0.001) {
    const stride = pos.moving!.stride;
    const cyc = walkCycle(((pos.dist / (2 * stride)) % 1 + 1) % 1, pos.run, b.thigh, b.shin, stride / scale, pos.moving!.style), style = pos.moving!.style, keep = pos.run ? 0 : (feelB.keep ?? 0) * mk;
    const w = pos.walk;
    for (const side of ['near', 'far'] as const) {
      rig.legs[side] = { a: lerp(rig.legs[side].a, cyc.legs[side].a, w), b: lerp(rig.legs[side].b, cyc.legs[side].b, w) };
      const free = w * (1 - keep); cyc.arms[side].a -= (cyc.lean + 0.5 * rig.lean) * 0.6; rig.arms[side] = { ...rig.arms[side], a: lerp(rig.arms[side].a, cyc.arms[side].a, free), b: lerp(rig.arms[side].b, cyc.arms[side].b, free), hand: keep ? rig.arms[side].hand : cyc.arms[side].hand };
    }
    rig.lean += cyc.lean * w; hipX *= 1 - w; dip *= 1 - w; rig.head.tilt += ((style?.head ?? 0) - 0.025 * Math.cos(pos.dist / stride * Math.PI * 2 - 0.7)) * w; rig.hipY += cyc.hipDrop * w; if (pos.run && w > 0.5) rig.ground = false;   // a runner leaves the floor for a moment
    rig.sway = 2.2 * Math.sin(pos.dist / stride * Math.PI) * w;   // hair and clothes swing with the steps
  }
  // starting and stopping: the body tips with the change of speed
  const at = (s: number) => placeAt(p, ground, s).x, push = p.moves.length ? clamp((at(t + 0.14) - 2 * at(t) + at(t - 0.14)) / 0.0196 * facing / scale / 9000, -0.09, 0.11) : 0; rig.lean += push; hipX -= push * 0.5 * H;
  // ---- sitting
  if (sitAmt > 0.001) {
    const sl = sitLegs(seat);
    for (const side of ['near', 'far'] as const) rig.legs[side] = { a: lerp(rig.legs[side].a, sl[side].a, sitAmt), b: lerp(rig.legs[side].b, sl[side].b, sitAmt) };
    rig.ground = sitAmt < 0.5;
  }
  if (bNow.sit !== bPrev.sit) { const u = clamp((t - bNow.t) / 0.72), bow = Math.sin(u * Math.PI); rig.lean += bow * (b.elder ? 0.42 : 0.3); rig.head.tilt -= bow * 0.12; rig.arms.near.a += bow * 0.3; rig.arms.far.a += bow * 0.35; const d = t - bNow.t - 0.7; if (d > 0 && d < 1) { const s = Math.exp(-5 * d) * Math.sin(12 * d); rig.lean += 0.05 * s; rig.shrug -= 0.25 * s; } }   // nobody sits down or stands up with a straight back
  // ---- a hug: both lean in and rock softly together
  const hug = last(p.hugs, t), hk = hug ? hugAt(hug, t) : 0;
  if (hug && hk > 0) { rig.lean = lerp(rig.lean, 0.09, hk) + Math.sin((t - hug.t) * Math.PI * 2 * 0.36) * 0.016 * facing * hk; rig.shrug += 0.2 * hk; }
  // ---- held props set the carrying arm
  for (const side of ['near', 'far'] as const) {
    const h = [...p.holds].filter(x => x.side === side && x.t <= t).pop();
    if (h?.prop) rig.props[side] = h.prop;
  }
  // ---- gestures and held poses
  const layers: { def: GestureDef; e: number; late: number; antic: number; t0: number; to?: string }[] = [];
  const pose = last(p.poses, t);
  if (pose?.name && GESTURES[pose.name]) { const pp = last(p.poses.filter(x => x.t < pose.t), t); const k = pp?.name === pose.name ? 1 : smooth((t - pose.t) / 0.5); layers.push({ def: GESTURES[pose.name], e: k, late: k, antic: 0, t0: pose.t }); }
  for (const g of p.gestures) { const at = attackOf(g.def), back = g.def.release ?? Math.max(0.5, at * 1.35), { e, antic } = ENV(t, g.t, g.dur, at, back), late = ENV(t - 0.07, g.t, g.dur, at, back).e; if (e > 0.001 || antic > 0.001 || late > 0.001) layers.push({ def: g.def, e, late, antic, t0: g.t, to: g.to }); }
  // the body goes with the arm: hips and knees first, so the feet stay where they are
  for (const L of layers) { const k = Math.max(0, L.e), one = !!L.def.far !== !!L.def.near, pw = L.def.power ?? 0.5; hipX += ((L.def.body?.x ?? (one ? 0.05 : 0)) * k - L.antic * 0.07 * pw) * H; dip += ((L.def.body?.dip ?? 0) * k + L.antic * 0.07 * pw) * H; }
  const down = (1 - clamp(sitAmt * 2)) * (1 - (rig.kneel ?? 0)) * (1 - (pos.walk > 0.001 ? smooth(pos.walk) : 0)) * (rig.ground ? 1 : 0); if (down > 0.001) { rig.legs = plant(b, rig.legs, hipX * down, dip * down); rig.hipX = hipX * down; }
  // first pass skeleton for reach targets
  const sk0 = solve(b, rig);
  const armFor = (side: 'near' | 'far', ga: GestureArm, e: number, t0: number, late = e, to?: string): Limb => {   // late: when an arm opens, the forearm follows the upper arm; when it folds, the elbow bends first
    let target: { a: number; b: number }; const other = to && fc.plans.find(q => q.id === to);
    if (other) {   // two hands meet in the middle, at a height that is good for both
      const o = placeAt(other, ground, t), high = (q: Plan, s: number) => (q.puppet.b.height - q.puppet.b.headRy * 3) * s, my = (high(p, scale) + high(other, ground.s(o.z))) / 2; target = reach(sk0.shoulder[side], { x: (o.x - pos.x) * 0.4 * facing / scale, y: -my / scale }, b.upper, b.fore, rig.lean, 1);
    } else if (ga.target) {
      const lm = landmark(b, sk0, ga.target.at, ga.target.side ?? side), H = b.headRy;
      target = reach(sk0.shoulder[side], { x: lm.x + (ga.target.dx ?? 0) * H * 2, y: lm.y + (ga.target.dy ?? 0) * H * 2 }, b.upper, b.fore, rig.lean, 1);
    } else target = { a: ga.angles![0], b: ga.angles![1] };
    if (ga.osc) { const w = Math.sin((t - t0) * Math.PI * 2 * ga.osc.hz) * smooth((t - t0 - 0.1) / 0.35); target = { a: target.a + (ga.osc.a ?? 0) * w, b: target.b + (ga.osc.b ?? 0) * w }; }
    const cur = rig.arms[side];
    const fold = target.b > cur.b + 0.5; return { a: lerp(cur.a, target.a, fold ? Math.min(e, late) : e), b: lerp(cur.b, target.b, fold ? Math.max(e, late) : late), hand: e > 0.4 ? ga.hand ?? cur.hand : cur.hand, hide: e > 0.6 ? ga.hide : false };
  };
  const took = { near: 1, far: 1 };
  for (const side of ['near', 'far'] as const) {
    // the arm goes to its new place when something is taken or put away in the middle of a shot
    const list = p.holds.filter(x => x.side === side && x.t <= t), h = list.at(-1), was = list.at(-2)?.prop, k = h && h.t > 0 ? smooth((t - h.t) / 0.45) : 1, free = rig.arms[side], as = (prop?: string | null): Limb => { const c = prop ? PROPS[prop]?.carry : undefined; return c ? armFor(side, { angles: c.angles, target: c.target, hand: c.hand }, 1, 0) : free; };
    took[side] = k; if (h?.prop || (k < 1 && was)) { const B = as(h?.prop), A = k < 1 ? as(was) : B; rig.arms[side] = { ...B, a: lerp(A.a, B.a, k) + life('a') * 1.1, b: lerp(A.b, B.b, k) + life('b') * 1.2 - breath * 0.02 + 0.03 * stand }; }   // what a frightened person holds trembles too
  }
  if (sitAmt > 0.01) { rig.lean += (0.035 * stand + life('x') * 0.3) * sitAmt; rig.head.tilt += 0.02 * stand * sitAmt; }   // a sitting person moves from the hips
  if (sitAmt > 0.01 && !rig.props.near) rig.arms.near = armFor('near', { target: { at: 'knee', side: 'near', dx: -0.05, dy: -0.05 }, hand: 'relaxed' }, smooth(sitAmt), 0);
  if (sitAmt > 0.01 && !rig.props.far) rig.arms.far = armFor('far', { target: { at: 'knee', side: 'far', dx: -0.1, dy: -0.08 }, hand: 'relaxed' }, smooth(sitAmt), 0);
  for (const L of layers) {
    const { def, e, antic } = L, k = Math.max(0, e), kl = Math.max(0, L.late), pw = def.power ?? 0.5;
    for (const side of ['near', 'far'] as const) {
      const ga = def[side];
      if (ga && !(rig.props[side] && !ga.hide && side === 'far' && def !== GESTURES.reach)) { rig.arms[side] = armFor(side, ga, k, L.t0, kl, L.to); rig.arms[side].a -= antic * 0.2 * pw; rig.arms[side].b += antic * 0.16 * pw; }
      else if (ga && rig.props[side]) rig.arms[side] = armFor(side, ga, k * lerp(1, 0.3, took[side]), L.t0);
      else if (!ga && (def.near || def.far) && !rig.props[side] && sitAmt < 0.5 && !pose?.name) { rig.arms[side].a -= 0.11 * k; rig.arms[side].b += 0.14 * kl; }   // the other arm balances
    }
    if (def.farFront && k > 0.3) rig.farArmFront = true;
    rig.lean += (def.body?.lean ?? (!!def.near !== !!def.far ? 0.02 : 0)) * k - antic * 0.07 * pw; rig.shrug += (def.body?.shrug ?? 0) * k;
    if (def.head) {
      const h = def.head, w = t - L.t0;
      rig.head.tilt += (h.tilt ?? 0) * k + (h.nod ? Math.sin(w * Math.PI * 2 * h.nod.hz) * h.nod.amp * k : 0);
      rig.head.turn += (h.turn ?? 0) * k + (h.shake ? Math.sin(w * Math.PI * 2 * h.shake.hz) * h.shake.amp * k : 0);
      rig.head.roll += (h.roll ?? 0) * k;
    }
    if (def.face) face = blendFace(face, { ...face, ...def.face }, k);
  }
  // ---- looking (explicit look, else at whoever is talking, else ahead)
  const headX = pos.x, headY = y - (b.height - b.headRy * 0.9 - sitAmt * (b.hipRest - seat - b.legW * 0.6) - rig.kneel! * kneelDrop(b)) * scale;
  /** Where eyes and head go for one look. body = turn the whole body, because the other one is behind. */
  const aim = (look: Look | null, own: boolean) => {
    const r = { x: face.lookX, y: face.lookY, turn: rig.head.turn, tilt: 0, body: false }; if (!look) return r;
    r.x = 0; r.y = 0;
    if (look.kind === 'dir') {
      if (look.dir === 'up') { r.y = -0.75; r.tilt = -0.16; }
      if (look.dir === 'down') { r.y = 0.8; r.tilt = 0.18; }
      if (look.dir === 'camera') { r.x = -0.25; r.turn = 0.12; }
      if (look.dir === 'away') { r.x = -0.85; r.turn = Math.max(0, r.turn - 0.3); }
      return r;
    }
    let tx = 0, ty = 0;
    if (look.kind === 'point') { tx = look.x; ty = look.y; }
    else { const o = fc.plans.find(q => q.id === look.id); if (o) { const op = placeAt(o, ground, t), os = ground.s(op.z); tx = op.x; ty = ground.y(op.z) - (o.puppet.b.height - o.puppet.b.headRy * 0.9 - kneelAt(o, t) * kneelDrop(o.puppet.b)) * os; } }
    const dx = (tx - headX) * facing, dy = ty - headY, behind = dx < -40; r.y = clamp(dy / 420, -0.8, 0.8); r.tilt = clamp(dy / 900, -0.18, 0.18);
    if (behind && own && sitAmt < 0.5 && pos.walk < 0.1) { r.body = true; r.x = 0.6; } else if (behind) { r.x = -0.85; r.turn = 0.08; }   // turn round, or only glance back
    else { r.x = clamp(Math.abs(dx) / 260, 0, 1) * 0.9; r.turn = lerp(r.turn, clamp(0.35 + Math.abs(dx) / 2000, 0.3, 0.8), 0.5); }
    return r;
  };
  const gz = last(p.gaze, t), gp = gz ? p.gaze[p.gaze.indexOf(gz) - 1] : undefined;
  if (gz) {
    const d = t - gz.t, B = aim(gz.look, gz.own), A = gp && d < 0.6 ? aim(gp.look, gp.own) : B, eyes = smooth(d / 0.13), head = backOut((d - 0.08) / 0.4, 0.9);   // the eyes go first, the head follows
    if (B.body || A.body) { const k = B.body ? (A.body ? 1 : clamp(d / 0.32)) : 1 - clamp(d / 0.32), m = Math.abs(2 * k - 1); if (k >= 0.5) facing = facing === 1 ? -1 : 1; rig.turn *= m; if (B.body) B.turn *= m; }
    face = { ...face, lookX: lerp(A.x, B.x, eyes), lookY: lerp(A.y, B.y, eyes) }; rig.head.turn = lerp(A.turn, B.turn, d < 0.08 && gp ? 0 : head); rig.head.tilt += lerp(A.tilt, B.tilt, d < 0.08 && gp ? 0 : head);
    if (gp && d < 0.5 && B.x * A.x < 0.2 && Math.abs(B.x - A.x) > 0.3) { const q = Math.sin(clamp(d / 0.5) * Math.PI); rig.head.tilt += 0.035 * q; face.lid = Math.max(face.lid, 0.35 * q); }   // a turning head dips a little
  }
  face.lookX = clamp(face.lookX + life('look') * 0.8, -1, 1);
  // small eye darts while holding a look
  face.lookX += fbm(t * 1.7, sd + 23) * 0.08; face.lookY += fbm(t * 1.3, sd + 29) * 0.06;
  // ---- talking with the hands, nodding while listening
  for (const q of p.beats) {
    const d = t - q.t; if (d < -0.16 || d > 0.62) continue; const hit = d < 0 ? smooth((d + 0.16) / 0.16) : d < 0.12 ? 1 : 1 - smooth((d - 0.12) / 0.5), e = hit * q.size;
    if (q.nod) { rig.head.tilt += 0.09 * Math.sin(clamp(d / 0.6) * Math.PI * 2) * q.size * (d > 0 ? 1 : 0); continue; }
    rig.head.tilt += 0.05 * e; face.browY -= 3.5 * e; rig.lean += 0.014 * e;
    if (q.side && layers.length === 0) { const cur = rig.arms[q.side], up = Math.min(1, e * 0.95); rig.arms[q.side] = { ...cur, a: lerp(cur.a, Math.max(cur.a, 0.3 + 0.24 * q.size), up), b: lerp(cur.b, Math.max(cur.b, 1.05 + 0.25 * q.size), smooth((d + 0.12) / 0.16) * up), hand: e > 0.25 && cur.hand !== 'fist' ? 'open' : cur.hand }; }
  }
  // ---- in a hug: eyes closed, a small smile, faces a little toward the viewer, and arms around the other one
  if (hug && hk > 0) {
    face = blendFace(face, { ...face, lid: 1, smile: 0.48, browTilt: 0.4, browY: -3, squint: 0.25, cheek: 0.75, mouthOpen: 0, mouthRound: 0 }, hk);
    rig.head.turn = lerp(rig.head.turn, hug.big ? 0.12 : 0, hk); rig.head.tilt = lerp(rig.head.tilt, hug.big ? 0.1 : 0.04, hk);
    const o = fc.bare ? undefined : fc.plans.find(q => q.id === hug.other);
    if (o) {
      const f = actorFrame(o, { ...fc, bare: true }), ob = f.puppet.b, os = solve(ob, f.rig), sk = solve(b, rig), pat = hug.big ? Math.sin((t - hug.t) * Math.PI * 2 * 1.1) * 3 * smooth((t - hug.t - 1) / 0.4) : 0;
      const on = (up: number, back: number) => { const x = os.hip.x + os.up.x * ob.torso * up - os.side.x * ob.shW * back, yy = os.hip.y + os.up.y * ob.torso * up - os.side.y * ob.shW * back; return { x: ((f.x + x * f.facing * f.scale - pos.x) / scale) * facing, y: (f.y + yy * f.scale - y) / scale + pat }; };
      for (const [side, q] of [['near', hug.big ? on(0.62, 0.62) : on(0.5, 0.5)], ['far', hug.big ? on(0.8, 0.3) : on(0.62, 0.2)]] as const) { const r = reach(sk.shoulder[side], q, b.upper, b.fore, rig.lean, 1), cur = rig.arms[side]; rig.arms[side] = { a: lerp(cur.a, r.a, hk), b: lerp(cur.b, r.b, hk), hand: hk > 0.3 ? 'relaxed' : cur.hand }; }
    }
  }
  // ---- speaking: mouth from the voice itself, head and brows follow the stress
  if (talking && !fc.plain) {
    const m = fc.mouth(talking.line, t - talking.start), amp = MOODS[mNow.mood]?.face.smile !== undefined && (MOODS[mNow.mood].face.smile ?? 0) < -0.4 ? 0.7 : 1;
    face.mouthOpen = Math.max(face.mouthOpen, m.open * amp); face.mouthW = lerp(face.mouthW, m.wide, 0.7); face.mouthRound = Math.max(face.mouthRound, m.round);
    face.browY -= m.open * 3; rig.head.nod += m.open * 2.2 * u; rig.head.tilt += (m.open - 0.35) * 0.025;
    if (talking.line.spec.whisper) {
      face.mouthOpen *= 0.43;
      face.mouthW *= 0.55;
      face.mouthRound = Math.max(0.4, face.mouthRound);
    }
    if (face.smile > 0.5) face.smile = 0.5;
  }
  // ---- blinks
  for (const bt of p.blinks) { const d = t - bt; if (d >= 0 && d < 0.17) { const k = d < 0.06 ? d / 0.06 : d < 0.09 ? 1 : 1 - (d - 0.09) / 0.08; face.lid = Math.max(face.lid, k); } }
  rig.face = face;
  rig.head.turn = clamp(rig.head.turn, 0, 1);
  // ---- hair, clothes and loose arms hang from a moving body: they stay behind, swing past and come to rest later
  if (!fc.plain && !fc.bare) {
    const where = (ago: number) => { const f = actorFrame(p, { ...fc, t: Math.max(0, t - ago), plain: true, bare: true }); return f.x + solve(b, f.rig).head.x * f.scale * f.facing; };
    const d = clamp(drag(where) * facing / scale / b.headRy, -0.6, 0.6); rig.sway = clamp(rig.sway * 0.7 + d * 6, -3.2, 3.2);
    if (!layers.length && hk === 0 && sitAmt < 0.3) for (const side of ['near', 'far'] as const) if (!rig.props[side]) rig.arms[side].a += clamp(d * 0.4, -0.16, 0.16);
  }
  const vis = last(p.vis, t)?.v ?? true;
  return { id: p.id, x: pos.x, z: pos.z, y, scale, facing, rig, visible: vis, puppet: p.puppet, headY, speaking: !!talking, over: !!hug?.big && hk > 0.02 };
}

/** Footstep times for the sound: one per foot strike, using exactly the walk the picture shows. */
export function stepEvents(plans: Plan[]): { t: number; x: number; z: number; run: number; heavy: number }[] {
  const out: { t: number; x: number; z: number; run: number; heavy: number }[] = [];
  for (const p of plans) for (const m of p.moves) {
    let prevPh = -1;
    for (let t = m.t0; t <= m.t1; t += 0.01) {
      const u = (t - m.t0) / (m.t1 - m.t0), ramp = Math.min(0.35, (m.t1 - m.t0) / 3) / (m.t1 - m.t0);
      const d = lerp(m.d0, m.d1, easeProgress(clamp(u), ramp)), ph = (d / (2 * m.stride)) % 1;
      if (prevPh >= 0) for (const s of STEP_PHASES) if ((prevPh < s && ph >= s) || (prevPh > ph && (s > prevPh || s <= ph))) out.push({ t, x: lerp(m.x0, m.x1, u), z: lerp(m.z0, m.z1, u), run: m.run, heavy: p.puppet.b.child ? 0.7 : p.puppet.dna.build === 'heavy' ? 1.2 : 1 });
      prevPh = ph;
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Where each actor ends a shot, so the next shot in the same scene can continue from there. */
export function endStates(plans: Plan[], ground: Ground, dur: number): Record<string, Partial<ActorSpec>> {
  const out: Record<string, Partial<ActorSpec>> = {};
  for (const p of plans) {
    const pos = placeAt(p, ground, dur + 10), f = last(p.facings, dur + 10)?.f ?? p.facing0, base = last(p.bases, dur + 10)!;
    const far = [...p.holds].filter(h => h.side === 'far').pop()?.prop, near = [...p.holds].filter(h => h.side === 'near').pop()?.prop;
    out[p.id] = { x: pos.x / STAGE_W, z: pos.z, facing: f === 1 ? 'right' : 'left', pose: base.sit ? 'sit' : last(p.kneels, dur + 10)?.v ? 'kneel' : last(p.poses, dur + 10)?.name ?? 'stand', seat: base.seat, mood: last(p.moods, dur + 10)?.mood, hold: far ?? undefined, holdNear: near ?? undefined };
  }
  return out;
}
