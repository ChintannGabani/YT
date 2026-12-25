// Acting over time: turns a shot's actors and actions into a puppet rig for any moment.
// Pure maths (no drawing), so the picture and the sound (footsteps, cloth) use the very same timing.
import type { ActorSpec, TimedAction, TimedLine, TimedShot } from './types.ts';
import { GESTURES, MOODS, REST_ARMS, REST_LEGS, STEP_PHASES, sitLegs, stepLength, stepsPerSecond, walkCycle } from '../library/characters/acting.ts';
import type { GestureArm, GestureDef } from '../library/characters/acting.ts';
import { NEUTRAL_FACE, landmark, reach, solve } from '../library/characters/model.ts';
import type { Face, Limb, Rig } from '../library/characters/model.ts';
import type { Puppet } from '../library/characters/draw.ts';
import { PROPS } from '../library/props/index.ts';
import { backOut, clamp, easeInOut, fbm, hashStr, lerp, rng, smooth } from './util.ts';

export const STAGE_W = 1920;
export interface Ground { y: (z: number) => number; s: (z: number) => number; surface: string }
export interface MouthShape { open: number; wide: number; round: number }
export type MouthSource = (line: TimedLine, tInLine: number) => MouthShape;

type Look = { kind: 'actor'; id: string } | { kind: 'point'; x: number; y: number } | { kind: 'dir'; dir: 'up' | 'down' | 'camera' | 'away' | 'ahead' };
interface Move { t0: number; t1: number; x0: number; x1: number; z0: number; z1: number; run: number; d0: number; d1: number; stride: number }
export interface Plan {
  id: string; puppet: Puppet; seed: number; spec: ActorSpec;
  x0: number; z0: number; facing0: 1 | -1; turn0: number;
  moves: Move[];
  facings: { t: number; f: 1 | -1 }[];
  bases: { t: number; sit: boolean; seat: number }[];
  moods: { t: number; mood: string }[];
  looks: { t: number; look: Look | null }[];
  gestures: { t: number; name: string; dur: number; def: GestureDef }[];
  poses: { t: number; name: string | null }[];
  holds: { t: number; side: 'near' | 'far'; prop: string | null }[];
  vis: { t: number; v: boolean }[];
  speech: { start: number; end: number; line: TimedLine }[];
  blinks: number[];
}

export interface ActorFrame { id: string; x: number; z: number; y: number; scale: number; facing: 1 | -1; rig: Rig; visible: boolean; puppet: Puppet; headY: number; speaking: boolean }

const last = <T extends { t: number }>(list: T[], t: number): T | undefined => { let r: T | undefined; for (const e of list) { if (e.t <= t) r = e; else break; } return r; };
const OFF_L = -0.14 * STAGE_W, OFF_R = 1.14 * STAGE_W;

/** Builds every actor's plan for a shot. `start` carries each actor's end state from the previous shot of the same scene. */
export function planShot(shot: TimedShot, puppets: Record<string, Puppet>, ground: Ground, start: Record<string, Partial<ActorSpec>> = {}): Plan[] {
  const shotStart = shot.start;
  return (shot.spec.actors ?? []).map(raw => {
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
      moves: [], facings: [], bases: [{ t: -1, sit: spec.pose === 'sit', seat: spec.seat ?? chair }], moods: [{ t: -1, mood: spec.mood ?? 'neutral' }],
      looks: [], gestures: [], poses: [{ t: -1, name: spec.pose && spec.pose !== 'sit' && spec.pose !== 'stand' ? spec.pose : null }],
      holds: [{ t: -1, side: 'far', prop: spec.hold ?? null }, { t: -1, side: 'near', prop: spec.holdNear ?? null }],
      vis: [{ t: -1, v: !spec.hidden }], speech: [], blinks: [],
    };
    let busy = 0, dist = 0;
    for (const a of acts) {
      const t = a.t;
      switch (a.do) {
        case 'walk': case 'run': case 'enter': case 'exit': {
          const run = a.do === 'run' ? 1 : 0, t0 = Math.max(t, busy);
          const tx = a.do === 'exit' ? ((a.to === 'left' || (a.to === undefined && x < STAGE_W / 2)) ? OFF_L : OFF_R) : typeof a.to === 'number' ? a.to * STAGE_W : x;
          const tz = a.z ?? z, s = (ground.s(z) + ground.s(tz)) / 2;
          const stride = stepLength(legLen, run) * (puppet.fit.lower === 'saree' ? 0.74 : 1) * s, speed = stepsPerSecond(puppet.b.child, run) * stride;
          const d = Math.hypot(tx - x, (tz - z) * 520 * s);
          const dur = a.dur ?? Math.max(0.6, d / speed + 0.35);
          if (tx !== x) p.facings.push({ t: t0, f: tx > x ? 1 : -1 });
          p.moves.push({ t0, t1: t0 + dur, x0: x, x1: tx, z0: z, z1: tz, run, d0: dist, d1: dist + d, stride });
          dist += d; x = tx; z = tz; busy = t0 + dur;
          break;
        }
        case 'turn': p.facings.push({ t, f: a.to === 'left' ? -1 : a.to === 'right' ? 1 : (last(p.facings, t)?.f ?? facing0) === 1 ? -1 : 1 }); break;
        case 'sit': p.bases.push({ t, sit: true, seat: typeof a.value === 'number' ? a.value : spec.seat || chair }); break;
        case 'stand': p.bases.push({ t, sit: false, seat: 0 }); break;
        case 'mood': p.moods.push({ t, mood: String(a.name ?? a.to ?? 'neutral') }); break;
        case 'look': p.looks.push({ t, look: toLook(a.to) }); break;
        case 'pose': p.poses.push({ t, name: a.name && a.name !== 'stand' ? a.name : null }); break;
        case 'hold': p.holds.push({ t, side: a.hand ?? 'far', prop: a.prop ?? null }); break;
        case 'drop': p.holds.push({ t, side: a.hand ?? 'far', prop: null }); break;
        case 'give': {
          const side = a.hand ?? 'far';
          p.gestures.push({ t, name: 'reach', dur: 0.7, def: GESTURES.reach });
          p.holds.push({ t: t + 0.75, side, prop: null });
          break;
        }
        case 'show': p.vis.push({ t, v: true }); break;
        case 'hide': p.vis.push({ t, v: false }); break;
        default:
          if (GESTURES[a.do]) p.gestures.push({ t, name: a.do, dur: a.dur ?? GESTURES[a.do].dur, def: GESTURES[a.do] });
      }
    }
    // things handed over by other actors
    for (const a of shot.actions) if (a.do === 'give' && a.to === spec.who) {
      p.holds.push({ t: a.t + 0.75, side: 'far', prop: givenProp(shot, a, start) });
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
}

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

const ENV = (t: number, t0: number, dur: number, attack = 0.28, release = 0.42) => {
  if (t < t0 - 0.12 || t > t0 + attack + dur + release) return { e: 0, antic: 0 };
  if (t < t0) return { e: 0, antic: smooth((t - (t0 - 0.12)) / 0.12) };              // a small wind-up before the move
  if (t < t0 + attack) return { e: backOut((t - t0) / attack), antic: 1 - (t - t0) / attack };
  if (t < t0 + attack + dur) return { e: 1, antic: 0 };
  return { e: 1 - easeInOut((t - t0 - attack - dur) / release), antic: 0 };
};

function blendFace(a: Partial<Face>, b: Partial<Face>, k: number): Face {
  const fa = { ...NEUTRAL_FACE, ...a }, fb = { ...NEUTRAL_FACE, ...b }, out = { ...fa };
  for (const key of Object.keys(fa) as (keyof Face)[]) out[key] = lerp(fa[key], fb[key], k);
  return out;
}

export interface FrameCtx { t: number; ground: Ground; plans: Plan[]; mouth: MouthSource; wet: boolean }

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
  const mk = smooth((t - mNow.t) / 0.45), moodA = MOODS[mPrev.mood] ?? MOODS.neutral, moodB = MOODS[mNow.mood] ?? MOODS.neutral;
  let face = blendFace(moodA.face, moodB.face, mk);
  const mb = (key: 'lean' | 'shrug' | 'tilt' | 'breath', d = 0) => lerp(moodA.body?.[key] ?? d, moodB.body?.[key] ?? d, mk);
  // ---- base: stand / sit
  const bNow = last(p.bases, t)!, bPrev = last(p.bases.filter(x => x.t < bNow.t), t) ?? bNow;
  const sk = smooth((t - bNow.t) / 0.65), sitAmt = lerp(bPrev.sit ? 1 : 0, bNow.sit ? 1 : 0, sk), seat = bNow.sit ? bNow.seat : bPrev.seat;
  // ---- idle life: breathing, weight shift, small head drift
  const sd = p.seed % 1000, breathRate = (b.child ? 0.34 : 0.26) * (1 + 0.25 * mb('breath', 1)), talking = p.speech.find(s => t >= s.start && t <= s.end);
  const breath = Math.sin(t * Math.PI * 2 * breathRate + sd) * (talking ? 0.4 : 1) * mb('breath', 1);
  const rig: Rig = {
    hipX: fbm(t * 0.3, sd) * 4 * u, hipY: 0, lean: mb('lean') + fbm(t * 0.22, sd + 3) * 0.012, shrug: mb('shrug'), breath,
    turn: p.turn0 * turnMul, head: { tilt: mb('tilt') + fbm(t * 0.4, sd + 7) * 0.025, turn: p.turn0 * turnMul, nod: 0, roll: fbm(t * 0.3, sd + 11) * 0.02 },
    arms: { near: { ...REST_ARMS.near }, far: { ...REST_ARMS.far } }, legs: { near: { ...REST_LEGS.near }, far: { ...REST_LEGS.far } },
    farArmFront: false, ground: true, sit: sitAmt, seat, face, props: {}, sway: 0,
  };
  // arms hang a little differently on each person
  rig.arms.near.a += Math.sin(sd) * 0.03; rig.arms.far.a += Math.cos(sd) * 0.03;
  // ---- walking
  if (pos.walk > 0.001) {
    const stride = pos.moving!.stride;
    const cyc = walkCycle(((pos.dist / (2 * stride)) % 1 + 1) % 1, pos.run, b.thigh, b.shin, stride / scale);
    const w = pos.walk;
    for (const side of ['near', 'far'] as const) {
      rig.legs[side] = { a: lerp(rig.legs[side].a, cyc.legs[side].a, w), b: lerp(rig.legs[side].b, cyc.legs[side].b, w) };
      rig.arms[side] = { ...rig.arms[side], a: lerp(rig.arms[side].a, cyc.arms[side].a, w), b: lerp(rig.arms[side].b, cyc.arms[side].b, w), hand: cyc.arms[side].hand };
    }
    rig.lean += cyc.lean * w; rig.hipX *= 1 - w; rig.hipY += cyc.hipDrop * w; if (pos.run && w > 0.5) rig.ground = false;   // a runner leaves the floor for a moment
    rig.sway = 2.2 * Math.sin(pos.dist / stride * Math.PI) * w;   // hair and clothes swing with the steps
  }
  // ---- sitting
  if (sitAmt > 0.001) {
    const sl = sitLegs(seat);
    for (const side of ['near', 'far'] as const) rig.legs[side] = { a: lerp(rig.legs[side].a, sl[side].a, sitAmt), b: lerp(rig.legs[side].b, sl[side].b, sitAmt) };
    rig.ground = sitAmt < 0.5;
  }
  // ---- held props set the carrying arm
  for (const side of ['near', 'far'] as const) {
    const h = [...p.holds].filter(x => x.side === side && x.t <= t).pop();
    if (h?.prop) rig.props[side] = h.prop;
  }
  // ---- gestures and held poses
  const layers: { def: GestureDef; e: number; antic: number; t0: number }[] = [];
  const pose = last(p.poses, t);
  if (pose?.name && GESTURES[pose.name]) { const pp = last(p.poses.filter(x => x.t < pose.t), t); const k = pp?.name === pose.name ? 1 : smooth((t - pose.t) / 0.5); layers.push({ def: GESTURES[pose.name], e: k, antic: 0, t0: pose.t }); }
  for (const g of p.gestures) { const { e, antic } = ENV(t, g.t, g.dur, g.def.attack, g.def.release); if (e > 0.001 || antic > 0.001) layers.push({ def: g.def, e, antic, t0: g.t }); }
  // first pass skeleton for reach targets
  const sk0 = solve(b, rig);
  const armFor = (side: 'near' | 'far', ga: GestureArm, e: number, t0: number): Limb => {
    let target: { a: number; b: number };
    if (ga.target) {
      const lm = landmark(b, sk0, ga.target.at, ga.target.side ?? side), H = b.headRy;
      target = reach(sk0.shoulder[side], { x: lm.x + (ga.target.dx ?? 0) * H * 2, y: lm.y + (ga.target.dy ?? 0) * H * 2 }, b.upper, b.fore, rig.lean, 1);
    } else target = { a: ga.angles![0], b: ga.angles![1] };
    if (ga.osc) { const w = Math.sin((t - t0) * Math.PI * 2 * ga.osc.hz); target = { a: target.a + (ga.osc.a ?? 0) * w, b: target.b + (ga.osc.b ?? 0) * w }; }
    const cur = rig.arms[side];
    return { a: lerp(cur.a, target.a, e), b: lerp(cur.b, target.b, e), hand: e > 0.4 ? ga.hand ?? cur.hand : cur.hand, hide: e > 0.6 ? ga.hide : false };
  };
  for (const side of ['near', 'far'] as const) {
    const prop = rig.props[side];
    if (prop && PROPS[prop]) { const c = PROPS[prop].carry; rig.arms[side] = armFor(side, { angles: c.angles, target: c.target, hand: c.hand }, 1, 0); }
  }
  if (sitAmt > 0.5 && !rig.props.near) rig.arms.near = armFor('near', { target: { at: 'knee', side: 'near', dx: -0.05, dy: -0.05 }, hand: 'relaxed' }, sitAmt, 0);
  if (sitAmt > 0.5 && !rig.props.far) rig.arms.far = armFor('far', { target: { at: 'knee', side: 'far', dx: -0.1, dy: -0.08 }, hand: 'relaxed' }, sitAmt, 0);
  for (const L of layers) {
    const { def, e, antic } = L, k = Math.max(0, e);
    for (const side of ['near', 'far'] as const) {
      const ga = def[side];
      if (ga && !(rig.props[side] && !ga.hide && side === 'far' && def !== GESTURES.reach)) rig.arms[side] = armFor(side, ga, k, L.t0);
      else if (ga && rig.props[side]) rig.arms[side] = armFor(side, ga, k * 0.3, L.t0);
    }
    if (def.farFront && k > 0.3) rig.farArmFront = true;
    rig.lean += (def.body?.lean ?? 0) * k - antic * 0.03; rig.shrug += (def.body?.shrug ?? 0) * k;
    if (def.head) {
      const h = def.head, w = t - L.t0;
      rig.head.tilt += (h.tilt ?? 0) * k + (h.nod ? Math.sin(w * Math.PI * 2 * h.nod.hz) * h.nod.amp * k : 0);
      rig.head.turn += (h.turn ?? 0) * k + (h.shake ? Math.sin(w * Math.PI * 2 * h.shake.hz) * h.shake.amp * k : 0);
      rig.head.roll += (h.roll ?? 0) * k;
    }
    if (def.face) face = blendFace(face, { ...face, ...def.face }, k);
  }
  // ---- looking (explicit look, else at whoever is talking, else ahead)
  const headX = pos.x, headY = y - (b.height - b.headRy * 0.9 - sitAmt * (b.hipRest - seat - b.legW * 0.6)) * scale;
  let look = last(p.looks, t)?.look ?? null;
  const explicit = !!look;
  if (!look) {
    const speaker = fc.plans.find(o => o !== p && o.speech.some(s => t >= s.start - 0.2 && t <= s.end + 0.3));
    if (speaker) look = { kind: 'actor', id: speaker.id };
    else if (talking) { const other = fc.plans.find(o => o !== p); if (other) look = { kind: 'actor', id: other.id }; }
  }
  if (look) {
    let lx = 0, ly = 0, headTurn = rig.head.turn;
    if (look.kind === 'dir') {
      if (look.dir === 'up') { ly = -0.75; rig.head.tilt -= 0.16; }
      if (look.dir === 'down') { ly = 0.8; rig.head.tilt += 0.18; }
      if (look.dir === 'camera') { lx = -0.25; headTurn = 0.12; }
      if (look.dir === 'away') { lx = -0.85; headTurn = Math.max(0, headTurn - 0.3); }
    } else {
      let tx = 0, ty = 0;
      if (look.kind === 'point') { tx = look.x; ty = look.y; }
      else { const o = fc.plans.find(q => q.id === (look as { id: string }).id); if (o) { const op = placeAt(o, ground, t), os = ground.s(op.z); tx = op.x; ty = ground.y(op.z) - (o.puppet.b.height - o.puppet.b.headRy * 0.9) * os; } }
      const dx = (tx - headX) * facing, dy = ty - headY;
      const ddx = Math.abs(dx), behind = dx < -40;
      ly = clamp(dy / 420, -0.8, 0.8); rig.head.tilt += clamp(dy / 900, -0.18, 0.18);
      if (behind && explicit && sitAmt < 0.5 && pos.walk < 0.1) {   // turn the whole body to face it
        const k = clamp((t - last(p.looks, t)!.t) / 0.32);
        if (k >= 0.5) facing = facing === 1 ? -1 : 1;
        rig.turn *= Math.abs(2 * k - 1); headTurn *= Math.abs(2 * k - 1); lx = 0.6 * k;
      } else if (behind) { lx = -0.85; headTurn = 0.08; }            // only glance back
      else { lx = clamp(ddx / 260, 0, 1) * 0.9; headTurn = lerp(headTurn, clamp(0.35 + ddx / 2000, 0.3, 0.8), 0.5); }
    }
    const lt = last(p.looks, t), lk = lt ? smooth((t - lt.t) / 0.25) : 1;
    face = { ...face, lookX: lerp(face.lookX, lx, lk), lookY: lerp(face.lookY, ly, lk) };
    rig.head.turn = lerp(rig.head.turn, headTurn, lk);
  }
  // small eye darts while holding a look
  face.lookX += fbm(t * 1.7, sd + 23) * 0.08; face.lookY += fbm(t * 1.3, sd + 29) * 0.06;
  // ---- speaking: mouth from the voice itself, head and brows follow the stress
  if (talking) {
    const m = fc.mouth(talking.line, t - talking.start), amp = MOODS[mNow.mood]?.face.smile !== undefined && (MOODS[mNow.mood].face.smile ?? 0) < -0.4 ? 0.7 : 1;
    face.mouthOpen = Math.max(face.mouthOpen, m.open * amp); face.mouthW = lerp(face.mouthW, m.wide, 0.7); face.mouthRound = Math.max(face.mouthRound, m.round);
    face.browY -= m.open * 3; rig.head.nod += m.open * 2.2 * u; rig.head.tilt += (m.open - 0.35) * 0.025;
    if (face.smile > 0.5) face.smile = 0.5;
  }
  // ---- blinks
  for (const bt of p.blinks) { const d = t - bt; if (d >= 0 && d < 0.17) { const k = d < 0.06 ? d / 0.06 : d < 0.09 ? 1 : 1 - (d - 0.09) / 0.08; face.lid = Math.max(face.lid, k); } }
  rig.face = face;
  rig.head.turn = clamp(rig.head.turn, 0, 1);
  const vis = last(p.vis, t)?.v ?? true;
  return { id: p.id, x: pos.x, z: pos.z, y, scale, facing, rig, visible: vis, puppet: p.puppet, headY, speaking: !!talking };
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
    out[p.id] = { x: pos.x / STAGE_W, z: pos.z, facing: f === 1 ? 'right' : 'left', pose: base.sit ? 'sit' : last(p.poses, dur + 10)?.name ?? 'stand', seat: base.seat, mood: last(p.moods, dur + 10)?.mood, hold: far ?? undefined, holdNear: near ?? undefined };
  }
  return out;
}
