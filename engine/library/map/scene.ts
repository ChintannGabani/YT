// Reads the scenes of a film script in the "map" drawing: who stands where, who walks which way, which door opens, which lamp goes out, what the camera looks at.
// A scene goes on from shot to shot: people stay where they walked to, doors stay open, marks stay on the map.
import type { ActionSpec, Format, MapActor, MapCrowd, SceneSpec, TimedLine, TimedShot, Timeline } from '../../src/types.ts';
import { StudioError, clamp, didYouMean, easeInOut, fbm, hashStr, lerp, rng, smooth } from '../../src/util.ts';
import { C, S, V, flat, type P2 } from './iso.ts';
import type { Piece, Seat } from './kit.ts';
import type { WallPaint } from './walls.ts';
import { soundsOn } from './comic.ts';
import { CHANGE, blinkAt } from '../paint/comic/index.ts';
import { World, angleOf, pathLength, type PlaceDef } from './world.ts';
import { ACTS, guest, tall, type Look, type Mood, type Pose } from './dolls.ts';
import type { Actor, Cam, Guest, LightKey, View } from './stage.ts';

/** Everything that belongs to one channel: things, walls, people, places. */
/** The line that a person speaks now, or the line of somebody else that they hear. T = second of the film. */
export interface Talking { line: TimedLine; open: number; say?: number; hears?: boolean; T: number }
export interface Person { name: string; note?: string; look: Look; voice?: string; role?: string }
export interface MapBox { pieces: Record<string, Piece>; walls: Record<string, WallPaint>; places: Record<string, PlaceDef>; people: Record<string, Person>; version: string }

export type Where = string | [number, number];
/** Colours of marks can be a name or #rrggbb. */
export const MARK_COLORS: Record<string, string> = { red: '#d8342f', yellow: '#f4c430', amber: '#ffb45e', blue: '#5aa9e6', green: '#5fbf73', white: '#f7efe0', orange: '#f0802e', pink: '#ef6f9f', black: '#1c130d' };
const markColor = (c: string, shot: string) => { const v = MARK_COLORS[c] ?? c; if (!/^#[0-9a-f]{6}$/i.test(v)) throw new StudioError(`Shot "${shot}": "${c}" is not a colour. Use ${Object.keys(MARK_COLORS).join(', ')}, or a hex colour like "#d8342f".`); return v; };
/** An action of the script. The words mean the same in every action; see references/map-and-shots.md in the channel skill. */
export interface Act extends Omit<ActionSpec, 'to' | 'from' | 'style'> {
  t: number; to?: Where | string[]; from?: Where; via?: Where[]; speed?: number; face?: Where | number; size?: string | number; color?: string; icon?: string; side?: 'left' | 'right' | 'center'; items?: unknown[]; keep?: boolean; act?: string; mood?: string; kind?: string; style?: string; in?: string; roll?: number; ease?: string; id?: string; places?: string[];
}
export interface Mark { kind: string; t0: number; t1: number; key: string; at?: P2; z?: number; path?: P2[]; len?: number; grow?: number; who?: string; a: Act }
export interface Hud { kind: string; t0: number; t1: number; a: Act; look?: Look; name?: string; piece?: string }
export interface SoundEvent { t: number; name: string; x: number; y: number; gain: number; who?: string; flat?: boolean }   // flat = comes from everywhere

interface State { x: number; y: number; z: number; yaw: number; seat: number | null; act: string; mood: Mood; hold: string | null; vis: number; ghost: boolean }
interface Move { t0: number; t1: number; path: P2[]; len: number; v: number; back: boolean; keepAct: boolean; run?: boolean }
export interface Plan { id: string; name: string; look: Look; start: State; moves: Move[]; yaws: { t: number; dur: number; v: number }[]; acts: { t: number; end: number; v: string }[]; moods: { t: number; v: Mood }[]; holds: { t: number; v: string | null }[]; seats: { t: number; dur: number; v: number | null }[]; vis: { t: number; dur: number; v: number }[]; heads: { t: number; end: number; v: number }[] }
export interface ShotPlan { shot: TimedShot; scene: SceneSpec; world: World; people: Plan[]; doors: Map<string, { t: number; dur: number; v: number }[]>; doors0: Record<string, number>; lights: LightKey[]; marks: Mark[]; huds: Hud[]; crowd: Guest[]; crowdPhases: { t: number; act?: string; mood?: string; hide?: boolean; in?: string }[]; rise: { t: number; dur: number } | null; cams: CamKey[]; sounds: SoundEvent[]; time: string; fx: Act[] }
interface CamKey { t: number; dur: number; target: (t: number) => { x: number; y: number }; w: number; move: string; amount: number; roll: number; from: number }

const TWO = Math.PI * 2, turnTo = (a: number, b: number) => { let d = (b - a) % TWO; if (d > Math.PI) d -= TWO; if (d < -Math.PI) d += TWO; return d; };
/** Direction on the model to the turn of a person: 0 = to the viewer. */
export const yawOf = (dx: number, dy: number) => Math.atan2(dx - dy, dx + dy);
export const yawFrom = (face: string | number | undefined, d = 0) => { const a = angleOf(face, d) * Math.PI / 180; return yawOf(Math.sin(a), Math.cos(a)); };
const EARLY = 0.22;                                                                        // a turn starts a little before the walk

export const SIZES = ['desk', 'all', 'area', 'room', 'group', 'person', 'face'];
export const CAMERA_MOVES = ['push-in', 'pull-out', 'left', 'right', 'up', 'down', 'drift', 'static'];

export class Scenes {
  readonly plans: ShotPlan[] = []; private worlds = new Map<string, World>(); private box: MapBox; private format: Format; private cast: Record<string, Person>;

  /** "problem" collects mistakes of single actions for the script check; without it the first mistake stops everything. */
  constructor(box: MapBox, scenes: SceneSpec[], tl: Timeline, cast: Record<string, Person>, problem?: (shot: string, text: string) => void) {
    this.box = box; this.format = tl.format; this.cast = cast; let now: { scene: number; people: Map<string, State>; doors: Record<string, number>; power: Record<string, number>; marks: Mark[]; crowd: Guest[]; phase: ShotPlan['crowdPhases'] } | null = null;
    for (const shot of tl.shots) {
      const scene = scenes[shot.scene], world = this.world(scene.place.type);
      if (!now || now.scene !== shot.scene) { now = { scene: shot.scene, people: new Map(), doors: Object.fromEntries(world.doors.map(d => [d.id, d.open])), power: {}, marks: [], crowd: this.crowd(world, scene), phase: [] }; for (const [k, v] of Object.entries(scene.lights ?? {})) this.setPower(world, now.power, k, onOff(v)); for (const [k, v] of Object.entries(scene.doors ?? {})) now.doors[k] = v === 'open' ? 1 : v === 'closed' ? 0 : Number(v); for (const a of scene.actors ?? []) now.people.set(a.who, this.state(world, a, now.people)); }
      let use = shot, p: ShotPlan | null = null;
      while (!p) try { p = this.plan(use, scene, world, now); } catch (e) {
        if (!problem || !(e instanceof StudioError)) throw e; problem(shot.id, e.message); const kept = use.actions.filter((_, i) => { try { this.plan({ ...use, actions: use.actions.slice(0, i + 1) }, scene, world, now!); return true; } catch { return false; } });   // leave out the action with the mistake and go on
        use = kept.length < use.actions.length ? { ...use, actions: use.actions.filter((_, i) => i !== kept.length) } : { ...use, actions: [], spec: { ...use.spec, camera: {}, actors: [] } };
      }
      this.plans.push(p);
      // what stays for the next shot of the scene
      now.people = new Map(p.people.map(q => [q.id, this.endOf(q, shot.dur, world)])); for (const [id, keys] of p.doors) if (keys.length) now.doors[id] = keys[keys.length - 1].v; now.power = { ...p.lights[p.lights.length - 1].power }; now.marks = p.marks.filter(m => m.t1 > shot.dur + 0.01).map(m => ({ ...m, t0: m.t0 - shot.dur, t1: m.t1 - shot.dur })); now.phase = p.crowdPhases.map(q => ({ ...q, t: q.t - shot.dur }));
    }
  }

  world(id: string): World {
    let w = this.worlds.get(id); if (w) return w; const def = this.box.places[id]; if (!def) throw new StudioError(`Place "${id}" does not exist in this channel.${didYouMean(id, Object.keys(this.box.places))} Places: ${Object.keys(this.box.places).join(', ')}`);
    w = new World(def, this.box.pieces, this.box.walls, this.box.version); this.worlds.set(id, w); return w;
  }
  look(id: string): Look { const p = this.cast[id]; if (!p) throw new StudioError(`"${id}" is not in the cast.${didYouMean(id, Object.keys(this.cast))} Cast: ${Object.keys(this.cast).join(', ')}`); return p.look; }
  /** "all" also turns the lamp of the detective down, so that the dark is really dark. */
  private setPower(world: World, power: Record<string, number>, group: string, v: number) { const groups = [...new Set([...world.lamps, ...world.glows].map(l => l.group))]; if (group === 'all') { for (const g of groups) if (g !== 'desk' && g !== 'fire') power[g] = v; if (groups.includes('desk')) power.desk = lerp(0.3, 1, v); return; } if (!groups.includes(group)) throw new StudioError(`Place "${world.def.id}" has no lamps of the group "${group}". Groups: ${groups.join(', ')}, all`); power[group] = v; }

  // ------------------------------------------------------------------ people at the start
  private state(world: World, a: MapActor, people: Map<string, State>): State {
    this.look(a.who); const s = world.spot((a.at ?? 'center') as string), [x, y] = s.at, sit = a.sit ? this.seatNear(world, x, y) : null, st: State = { x: sit?.x ?? x, y: sit?.y ?? y, z: a.z ?? sit?.z ?? s.z ?? 0, yaw: 0, seat: sit ? sit.h : a.sit ? 0 : null, act: a.act ?? 'stand', mood: (a.mood ?? 'calm') as Mood, hold: a.hold ?? null, vis: a.hidden ? 0 : 1, ghost: !!a.ghost };
    st.yaw = a.face !== undefined ? this.facing(world, a.face, [st.x, st.y], people) : sit ? yawOf(Math.sin(sit.angle), Math.cos(sit.angle)) : yawFrom(s.face); return st;
  }
  seatNear(world: World, x: number, y: number, far = 1.2): Seat | null { let best: Seat | null = null, d = far; for (const q of world.seats) { const e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; best = q; } } return best; }
  /** A point of the model from a name: a person, a spot, a room, a door, or [x, y]. */
  private point(world: World, to: Where, people: Map<string, State>): P2 { if (typeof to === 'string') { const p = people.get(to); if (p) return [p.x, p.y]; } return world.spot(to).at; }
  private facing(world: World, f: Where | number, from: P2, people: Map<string, State>): number { if (typeof f === 'number') return yawFrom(f); if (f === 'viewer') return 0; if (typeof f === 'string' && 'nesw'.includes(f) && f.length === 1) return yawFrom(f); const q = this.point(world, f, people); return yawOf(q[0] - from[0], q[1] - from[1]); }

  // ------------------------------------------------------------------ crowds
  private crowd(world: World, scene: SceneSpec): Guest[] {
    const out: Guest[] = [], used: P2[] = (scene.actors ?? []).map(a => world.spot((a.at ?? 'center') as string).at), taken = new Set<Seat>(), walk = world.walk(Object.fromEntries(world.doors.map(d => [d.id, 1]))); (scene.actors ?? []).forEach((a, i) => { if (a.sit) { const s = this.seatNear(world, ...used[i]); if (s) taken.add(s); } });
    (scene.crowd ?? []).forEach((q: MapCrowd, n) => {
      const zone = typeof q.in === 'string' ? world.def.crowds?.[q.in] : undefined; if (typeof q.in === 'string' && !zone) throw new StudioError(`Place "${world.def.id}" has no crowd area "${q.in}".${didYouMean(q.in, Object.keys(world.def.crowds ?? {}))} Areas: ${Object.keys(world.def.crowds ?? {}).join(', ')}`);
      const [x0, y0, x1, y1] = zone?.rect ?? (q.in as [number, number, number, number]), gap = q.gap ?? zone?.gap ?? 0.8, r = rng(`${scene.id}|${n}|${q.seed ?? 1}`), look = q.look ? this.point(world, q.look as Where, new Map()) : zone?.look, seats = q.act === 'dance' || q.sit === false ? [] : world.seats.filter(s => s.x > x0 - 0.2 && s.x < x1 + 0.2 && s.y > y0 - 0.2 && s.y < y1 + 0.2 && !taken.has(s)).map(s => ({ s, k: r() })).sort((a, b) => a.k - b.k).map(a => a.s), kind = q.kind ?? 'wedding';
      for (let i = 0, tries = 0; i < q.n && tries < q.n * 40; tries++) {
        const id = `${scene.id}-${n}-${i}`, seat = seats[i], person = guest(`${id}${q.seed ?? ''}`, kind as 'wedding' | 'street'); let x: number, y: number, z = 0, yaw: number;
        if (seat) { x = seat.x; y = seat.y; z = seat.z; yaw = yawOf(Math.sin(seat.angle), Math.cos(seat.angle)); taken.add(seat); used.push([x, y]); }
        else { x = lerp(x0, x1, r()); y = lerp(y0, y1, r()); if (!walk.isFree(x, y) || used.some(u => Math.hypot(u[0] - x, u[1] - y) < gap)) continue; const near = used.map(u => ({ u, d: Math.hypot(u[0] - x, u[1] - y) })).sort((a, b) => a.d - b.d)[0]; used.push([x, y]); yaw = look ? yawOf(look[0] - x, look[1] - y) + (r() - 0.5) * 0.5 : near && near.d < 1.5 && r() < 0.6 ? yawOf(near.u[0] - x, near.u[1] - y) : (r() - 0.5) * 2.6; }
        const u = r(), act = q.act ?? (seat ? (u < 0.24 ? 'talk' : u < 0.4 ? 'clap' : u < 0.52 ? 'text' : 'stand') : u < 0.36 ? 'talk' : u < 0.46 ? 'phone' : u < 0.54 ? 'fold' : u < 0.62 ? 'hips' : u < 0.74 ? 'hold' : 'stand'), mood = (q.mood ?? (['happy', 'calm', 'happy', 'laugh', 'calm'] as const)[Math.floor(r() * 5)]) as Mood;
        out.push({ look: person, x, y, z, key: id, pose: { yaw, act: act === 'hold' ? 'carry' : act, hold: act === 'phone' || act === 'text' ? 'phone' : act === 'hold' ? (r() < 0.5 ? 'plate' : 'cup') : undefined, mood, seat: seat && act !== 'dance' ? seat.h * V : undefined }, in: typeof q.in === 'string' ? q.in : undefined } as Guest); i++;
      }
    });
    return out;
  }

  // ------------------------------------------------------------------ one shot
  private plan(shot: TimedShot, scene: SceneSpec, world: World, now: { people: Map<string, State>; doors: Record<string, number>; power: Record<string, number>; marks: Mark[]; crowd: Guest[]; phase: ShotPlan['crowdPhases'] }): ShotPlan {
    const people = new Map<string, Plan>(), acts = (shot.actions as unknown as Act[]).map(a => (a.color && a.do !== 'grade' ? { ...a, color: markColor(a.color, shot.id) } : a)).sort((a, b) => a.t - b.t), dur = shot.dur, marks: Mark[] = now.marks.map(m => ({ ...m })), huds: Hud[] = [], sounds: SoundEvent[] = [], fx: Act[] = [], doors: ShotPlan['doors'] = new Map(world.doors.map(d => [d.id, []])), doors0 = { ...now.doors }, power = { ...now.power }, time = String(scene.place.time ?? 'night'), lightEvents: { t: number; dur: number; f: (p: Record<string, number>, o: Record<string, number>) => void }[] = [], phases = [...now.phase]; let rise: ShotPlan['rise'] = null;
    const start = new Map(now.people); for (const a of (shot.spec.actors ?? []) as unknown as MapActor[]) { const old = start.get(a.who); start.set(a.who, a.at === undefined && old ? { ...old, ...(a.act ? { act: a.act } : {}), ...(a.mood ? { mood: a.mood as Mood } : {}), ...(a.hold !== undefined ? { hold: a.hold } : {}), ...(a.hidden !== undefined ? { vis: a.hidden ? 0 : 1 } : {}), ...(a.face !== undefined ? { yaw: this.facing(world, a.face, [old.x, old.y], start) } : {}) } : this.state(world, a, start)); }
    for (const [id, s] of start) people.set(id, { id, name: this.cast[id]?.name ?? id, look: this.look(id), start: s, moves: [], yaws: [], acts: [], moods: [], holds: [], seats: [], vis: [], heads: [] });
    const lockedDoors = new Set(scene.locked ?? []), allOpen = (t: number) => Object.fromEntries(world.doors.map(d => [d.id, lockedDoors.has(d.id) && this.door(doors, doors0, d.id, t) < 0.5 ? 0 : 1])), whereAt = (t: number) => new Map([...people].map(([id, p]) => { const q = this.at(p, t); return [id, { ...p.start, x: q.x, y: q.y, z: q.z, yaw: q.yaw }] as [string, State]; }));
    const someone = (a: Act) => { const p = people.get(a.who ?? ''); if (!p) throw new StudioError(`Shot "${shot.id}": "${a.do}" needs a person who is in the scene, not "${a.who ?? ''}".${didYouMean(a.who ?? '', [...people.keys()])} In the scene: ${[...people.keys()].join(', ') || 'nobody'}`); return p; };
    const closeUp = (() => { const z = (shot.spec.camera as { size?: string | number } | undefined)?.size; return z === 'person' || z === 'face' || z === 'group' || (typeof z === 'number' && z <= 7); })();   // big words then stay above the faces
    const until = (a: Act) => (a.dur !== undefined && !a.keep ? a.t + a.dur : 1e6), key = (a: Act) => a.id ?? `${a.do}|${typeof a.to === 'string' ? a.to : JSON.stringify(a.to ?? '')}|${a.who ?? ''}`;
    for (const a of acts) {
      const t = a.t;
      switch (a.do) {
        case 'walk': case 'run': {
          const p = someone(a), from = this.at(p, t), v = a.speed ?? (a.do === 'run' ? 3 : 1.45), here = whereAt(t), to = this.goal(world, a.to as Where, [from.x, from.y], here), way = world.walk(allOpen(t)), pts: P2[] = []; let last: P2 = [from.x, from.y]; const goals: { p: P2; z: number; face?: string | number }[] = [...(a.via ?? []).map(q => ({ p: this.point(world, q, here), z: 0 })), to];
          for (const g of goals) { const w = way.path(last, g.p); if (!w) throw new StudioError(`Shot "${shot.id}": ${p.name} cannot walk to ${JSON.stringify(a.to)}. A wall or a locked door is in the way.`); pts.push(...(pts.length ? w.slice(1) : w)); last = g.p; }
          const len = Math.max(0.01, pathLength(pts)), T = a.dur ?? (p.look.near && a.speed === undefined && a.do === 'walk' ? this.quiet(len, v, Math.min(dur, ...acts.filter(q => q.t > t && q.who === a.who).map(q => q.t)) - t) : len / v + 0.35), m: Move = { t0: t, t1: t + T, path: pts, len, v: len / T, back: false, keepAct: !!a.keep, run: a.do === 'run' }; p.moves.push(m); if (p.start.seat !== null || p.seats.length) p.seats.push({ t: t - 0.05, dur: 0.25, v: null });
          const f = a.face !== undefined ? this.facing(world, a.face as Where | number, to.p, here) : to.face !== undefined ? yawFrom(to.face) : null; if (f !== null) p.yaws.push({ t: t + T - 0.12, dur: 0.4, v: f }); if (to.z !== from.z) (m as Move & { z?: [number, number] }).z = [from.z, to.z];
          // doors on the way open and close by themselves
          for (const d of world.doors) if (d.kind !== 'arch' && !lockedDoors.has(d.id)) { const hit = this.crossing(m, d); if (hit === null || this.door(doors, doors0, d.id, hit - 0.6) > 0.5) continue; const k = doors.get(d.id)!; k.push({ t: hit - 0.62, dur: 0.4, v: 1 }); sounds.push({ t: hit - 0.6, name: 'door-open', x: d.x, y: d.y, gain: 0 }); lightEvents.push({ t: hit - 0.5, dur: 0.35, f: (_p, o) => { o[d.id] = 1; } }); if (a.value !== 'open') { k.push({ t: hit + 0.62, dur: 0.42, v: 0 }); sounds.push({ t: hit + 0.95, name: 'door-close', x: d.x, y: d.y, gain: 0 }); lightEvents.push({ t: hit + 0.7, dur: 0.35, f: (_p, o) => { o[d.id] = 0; } }); } }
          break;
        }
        case 'jump': { const p = someone(a), g = this.goal(world, a.to as Where, [0, 0], whereAt(t)); p.moves.push({ t0: t, t1: t, path: [g.p, g.p], len: 0.01, v: 0, back: false, keepAct: false }); if (g.z) (p.moves[p.moves.length - 1] as Move & { z?: [number, number] }).z = [g.z, g.z]; p.yaws.push({ t, dur: 0, v: g.face !== undefined ? yawFrom(g.face) : 0 }); break; }
        case 'turn': { const p = someone(a), q = this.at(p, t); p.yaws.push({ t, dur: a.dur ?? 0.4, v: this.facing(world, (a.to ?? a.face ?? 'viewer') as Where | number, [q.x, q.y], whereAt(t)) }); break; }
        case 'look': { const p = someone(a), q = this.at(p, t), v = this.facing(world, (a.to ?? 'viewer') as Where, [q.x, q.y], whereAt(t)); p.heads.push({ t, end: a.dur ? t + a.dur : 1e6, v: clamp(turnTo(q.yaw, v), -1.1, 1.1) }); break; }
        case 'act': { const p = someone(a), v = String(a.value ?? 'stand'); if (!ACTS[v]) throw new StudioError(`Shot "${shot.id}": the act "${v}" does not exist.${didYouMean(v, Object.keys(ACTS))} Acts: ${Object.keys(ACTS).join(', ')}`); p.acts.push({ t, end: until(a), v }); if (a.name) p.holds.push({ t, v: a.name === 'none' ? null : a.name }); if (a.mood) p.moods.push({ t, v: a.mood as Mood }); break; }
        case 'mood': if (a.who && people.has(a.who)) people.get(a.who)!.moods.push({ t, v: String(a.value ?? a.mood ?? a.name) as Mood }); break;   // the mood of a voice from outside is only for the voice
        case 'hold': { const v = a.value ?? a.prop ?? a.name; someone(a).holds.push({ t, v: v === 'none' || !v ? null : String(v) }); break; }
        case 'sit': { const p = someone(a), q = this.at(p, t), s = a.value === 'floor' ? null : this.seatNear(world, q.x, q.y, 1.4); if (s) { p.moves.push({ t0: t, t1: t + 0.3, path: [[q.x, q.y], [s.x, s.y]], len: Math.max(0.01, Math.hypot(s.x - q.x, s.y - q.y)), v: 0, back: true, keepAct: true }); p.yaws.push({ t: t - 0.05, dur: 0.35, v: yawOf(Math.sin(s.angle), Math.cos(s.angle)) }); } p.seats.push({ t: t + 0.1, dur: 0.35, v: s ? s.h : 0 }); break; }
        case 'stand': someone(a).seats.push({ t, dur: 0.35, v: null }); break;
        case 'show': case 'hide': { const v = a.do === 'show' ? 1 : 0; if (a.who) someone(a).vis.push({ t, dur: a.dur ?? 0.25, v }); else phases.push({ t, hide: !v, in: a.in }); break; }
        case 'door': { const id = String(a.to), d = world.doors.find(q => q.id === id); if (!d) throw new StudioError(`Shot "${shot.id}": place "${world.def.id}" has no door "${id}".${didYouMean(id, world.doors.map(q => q.id))} Doors: ${world.doors.map(q => q.id).join(', ')}`); const v = onOff(a.value ?? 'open'), w = a.dur ?? 0.6; doors.get(id)!.push({ t, dur: w, v }); sounds.push({ t: v > 0.5 ? t : t + w * 0.8, name: d.kind === 'gate' ? 'gate' : v > 0.5 ? 'door-open' : 'door-close', x: d.x, y: d.y, gain: 0 }); lightEvents.push({ t: t + w * 0.3, dur: w * 0.7, f: (_p, o) => { o[id] = v > 0.5 ? 1 : 0; } }); break; }
        case 'lights': { const list = (Array.isArray(a.to) ? a.to : [a.to ?? 'all']) as string[], w = a.dur ?? 0.12, set = (v: number) => (p: Record<string, number>) => { for (const g of list) this.setPower(world, p, g, v); }; if (a.value === 'flicker') { let q = t; const end = onOff((a.act ?? 'on') as string), r = rng(shot.id + t); for (let i = 0, n = 3 + Math.floor((a.dur ?? 1) / 0.35); i < n; i++) { lightEvents.push({ t: q, dur: 0.03, f: set(0) }); q += 0.05 + r() * 0.09; lightEvents.push({ t: q, dur: 0.04, f: set(1) }); q += 0.05 + r() * 0.24; } lightEvents.push({ t: q, dur: 0.05, f: set(end) }); sounds.push({ t, name: 'buzz', x: 0, y: 0, gain: -5, flat: true }); if (end) sounds.push({ t: q - 0.05, name: 'power-up', x: 0, y: 0, gain: 0, flat: true }); } else { lightEvents.push({ t, dur: w, f: set(onOff(a.value ?? 'on')) }); if (a.gain !== -99) { const big = list.includes('all'), on = onOff(a.value ?? 'on') > 0.5; sounds.push({ t, name: !big ? 'switch' : on ? 'power-up' : 'power-down', x: 0, y: 0, gain: big ? 1 : -3, flat: true }); if (big && !on && now.crowd.length > 8) sounds.push({ t: t + 0.35, name: 'crowd-gasp', x: 0, y: 0, gain: 0, flat: true }); } } break; }
        case 'crowd': phases.push({ t, act: a.value ? String(a.value) : undefined, mood: a.mood, in: a.in }); break;
        case 'rise': rise = { t, dur: a.dur ?? 2.8 }; break;
        case 'trail': case 'thread': case 'arrow': {
          let path: P2[]; const here = whereAt(t); if (a.who && !a.to) { const p = someone(a), m = p.moves.filter(q => q.t1 > t - 0.05 && q.len > 0.05)[0] ?? p.moves[p.moves.length - 1]; if (!m) throw new StudioError(`Shot "${shot.id}": the trail of ${p.name} needs a walk that starts before it or at the same time.`); marks.push({ kind: 'trail', t0: m.t0, t1: until(a), key: a.id ?? `trail|${p.id}|${m.t0}`, path: m.path, len: m.len, who: p.id, grow: m.t1 - m.t0, a }); break; }
          const from = this.point(world, a.from ?? a.who ?? 'gate', here), to = this.goal(world, a.to as Where, from, here).p; path = a.do === 'trail' ? [] : [from, to]; if (a.do === 'trail') { let last = from; for (const g of [...(a.via ?? []).map(q => this.point(world, q, here)), to]) { const w = world.walk(allOpen(t)).path(last, g); if (!w) throw new StudioError(`Shot "${shot.id}": there is no way from ${JSON.stringify(a.from)} to ${JSON.stringify(a.to)}.`); path.push(...(path.length ? w.slice(1) : w)); last = g; } }
          const len = pathLength(path); marks.push({ kind: a.do, t0: t, t1: until(a), key: key(a) + JSON.stringify(a.from ?? ''), path, len, grow: a.dur && a.keep ? a.dur : clamp(len / 7, 0.5, 2.2), a }); break;
        }
        case 'pin': case 'marker': case 'circle': case 'cross': case 'flag': case 'spot': case 'steps': case 'ripple': case 'question': { const here = whereAt(t), who = typeof a.to === 'string' && people.has(a.to) ? a.to : undefined, r = typeof a.to === 'string' ? world.rooms.get(a.to) : undefined, at = this.point(world, (a.to ?? a.who) as Where, here), s = typeof a.to === 'string' && !who && !r ? world.spot(a.to) : null; marks.push({ kind: a.do, t0: t, t1: until(a), key: key(a), at, z: s?.z ?? 0, who, a: r && a.text === undefined && a.do === 'flag' ? { ...a, text: r.name ?? r.id } : a }); break; }
        case 'tag': case 'bubble': { const p = someone(a); marks.push({ kind: a.do, t0: t, t1: a.dur ? t + a.dur : a.do === 'bubble' ? t + 2.4 : 1e6, key: key(a), who: p.id, a: a.do === 'tag' && a.text === undefined ? { ...a, text: p.name } : a }); break; }
        case 'clear': for (const m of marks) if (m.t0 < t && m.t1 > t && (!a.value || a.value === 'all' || a.value === m.kind || a.value === m.a.id) && (!a.who || m.who === a.who || m.a.who === a.who)) m.t1 = t + 0.3; break;
        case 'clue': case 'suspect': case 'clock': case 'word': case 'timeline': case 'list': case 'lineup': case 'photo': case 'file': huds.push({ kind: a.do, t0: t, t1: t + (a.dur ?? HUD_TIME[a.do] ?? 3), a: a.do === 'word' && a.y === undefined && closeUp ? { ...a, y: this.format === 'short' ? 0.2 : 0.14 } : a, look: a.who ? this.look(a.who) : undefined, name: a.who ? this.cast[a.who]?.name : undefined }); break;
        case 'camera': break;
        case 'rewind': case 'freeze': case 'shake': case 'flash': case 'dim': case 'grade': case 'lightning': fx.push(a); break;
        default: if (ACTS[a.do] && a.who && people.has(a.who)) { const l = shot.lines.find(q => q.who === a.who && t >= q.start - shot.start - 0.1 && t < q.end - shot.start); people.get(a.who)!.acts.push({ t, end: a.dur !== undefined ? t + a.dur : l ? l.end - shot.start : t + 2.5, v: a.do }); }   // "gesture" of a line; sfx, music and card belong to the sound and the word layer
      }
    }
    for (const k of doors.values()) k.sort((p, q) => p.t - q.t);
    // ---- lamps and doors make a list of light states
    const lights: LightKey[] = [{ t: 0, dur: 0, power: { ...power }, open: openNow(doors0), time }], p1 = { ...power }, o1 = openNow(doors0); lightEvents.sort((p, q) => p.t - q.t).forEach((e, i) => { e.f(p1, o1); if (e.t > dur || e.t + e.dur < 0) return; const next = lightEvents[i + 1]?.t ?? 1e9; lights.push({ t: Math.max(0, e.t), dur: Math.min(e.dur, Math.max(0.02, next - e.t)), power: { ...p1 }, open: { ...o1 }, time }); });
    const plan: ShotPlan = { shot, scene, world, people: [...people.values()], doors, doors0, lights, marks, huds, crowd: (shot.spec as { crowd?: unknown }).crowd === false ? [] : now.crowd, crowdPhases: phases, rise, cams: [], sounds, time, fx }; plan.cams = this.cameras(plan, acts);
    for (const p of plan.people) for (const m of p.moves) if (m.len > 0.3 && !m.back) { const cyc = 4 * strideOf(m.v) * tall(p.look), feet = p.look.near ? soundsOn(p.look, m) : Array.from({ length: Math.floor(m.len / (cyc / 2)) + 1 }, (_, i) => (i + 0.5) * cyc / 2); for (const d of feet) { const t = this.timeAt(m, d), q = this.at(p, t); if (t > m.t1 || p.start.ghost) continue; const room = world.roomAt(q.x, q.y); sounds.push({ t, name: stepOn(room ? room.floor?.surface ?? 'marble' : this.groundAt(world, q.x, q.y)), x: q.x, y: q.y, gain: m.run || m.v > 2.4 ? 1 : -2, who: p.id }); } }
    return plan;
  }
  private groundAt(world: World, x: number, y: number) { let s = world.def.ground?.surface ?? 'grass'; for (const a of world.def.areas ?? []) if (x > a.rect[0] && x < a.rect[2] && y > a.rect[1] && y < a.rect[3]) s = a.surface; return s; }

  /** Where a walk ends. Next to a person: a small step before them. */
  private goal(world: World, to: Where, from: P2, here: Map<string, State>): { p: P2; z: number; face?: string | number } {
    if (typeof to === 'string' && here.has(to)) { const q = here.get(to)!, dx = q.x - from[0], dy = q.y - from[1], d = Math.hypot(dx, dy) || 1, k = Math.max(0, d - 0.85) / d; return { p: [from[0] + dx * k, from[1] + dy * k], z: 0 }; }
    if (to === undefined || to === null) throw new StudioError('An action needs "to": the name of a spot, a room, a door, a person, or [x, y].'); const s = world.spot(to as string | P2); return { p: s.at, z: s.z ?? 0, face: s.face };
  }
  private crossing(m: Move, d: { x: number; y: number; dir: string; w: number }): number | null { const n = Math.ceil(m.len / 0.08); for (let i = 0; i <= n; i++) { const [x, y] = along(m.path, m.len * i / n); if (d.dir === 'h' ? Math.abs(y - d.y) < 0.12 && Math.abs(x - d.x) < d.w / 2 + 0.1 : Math.abs(x - d.x) < 0.12 && Math.abs(y - d.y) < d.w / 2 + 0.1) return this.timeAt(m, m.len * i / n); } return null; }
  door(doors: ShotPlan['doors'], doors0: Record<string, number>, id: string, t: number): number { let v = doors0[id] ?? 0; for (const k of doors.get(id) ?? []) { if (t < k.t) break; v = lerp(v, k.v, k.dur > 0 ? smooth((t - k.t) / k.dur) : 1); } return v; }

  // ------------------------------------------------------------------ a person at a moment
  /** Seconds for a walk without a speed: as quiet as a real walk when there is time for it, else as fast as it has to be (v). */
  private quiet(len: number, v: number, time: number) { const fast = len / v + 0.35; return clamp(len / CALM_WALK + 0.35, fast, Math.max(fast, time - 0.15)); }
  private distAt(m: Move, t: number) { const T = m.t1 - m.t0; if (T <= 0 || t >= m.t1) return m.len; if (t <= m.t0) return 0; const r = Math.min(0.35, T * 0.25), v = m.len / (T - r), u = t - m.t0; return u < r ? v * u * u / (2 * r) : u > T - r ? m.len - v * (T - u) ** 2 / (2 * r) : v * (u - r / 2); }
  private timeAt(m: Move, d: number) { let a = m.t0, b = m.t1; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (this.distAt(m, c) < d) a = c; else b = c; } return b; }
  at(p: Plan, t: number): { x: number; y: number; z: number; yaw: number; walk: Move | null; dist: number } {
    let { x, y, z, yaw } = p.start, walk: Move | null = null, dist = 0; const marks: { t: number; f: () => void }[] = [];
    for (const m of p.moves) if (t > m.t0 - EARLY || m.t1 === m.t0) marks.push({ t: m.t0 - EARLY, f: () => {
      if (t < m.t0 && m.t1 !== m.t0) { if (!m.back) yaw += turnTo(yaw, heading(m, 0)) * smooth((t - m.t0 + EARLY) / EARLY); return; } if (m.t1 === m.t0 && t < m.t0) return;
      const d = this.distAt(m, t); [x, y] = along(m.path, d); const h = (m as Move & { z?: [number, number] }).z; if (h) z = lerp(h[0], h[1], smooth((d / m.len - 0.75) / 0.25)); if (!m.back && m.t1 > m.t0) yaw = heading(m, d); if (t < m.t1) { walk = m; dist = d; }
    } });
    for (const q of p.yaws) if (t >= q.t) marks.push({ t: q.t, f: () => { yaw += turnTo(yaw, q.v) * (q.dur > 0 ? smooth((t - q.t) / q.dur) : 1); } });
    marks.sort((a, b) => a.t - b.t).forEach(q => q.f()); return { x, y, z, yaw, walk, dist };
  }
  actor(p: Plan, t: number, talking: Talking | null): Actor | null {
    const talk = talking?.hears ? null : talking;
    let vis = p.start.vis; for (const q of p.vis) if (t >= q.t) vis = lerp(vis, q.v, q.dur > 0 ? smooth((t - q.t) / q.dur) : 1); if (vis <= 0.01) return null;
    const q = this.at(p, t), seed = hashStr(p.id) % 50; let act = p.start.act, mood = p.start.mood, hold = p.start.hold, seat = p.start.seat, seatK = 1, seat0: number | null = p.start.seat; for (const a of p.acts) if (t >= a.t && t < a.end) act = a.v; for (const m of p.moods) if (t >= m.t) mood = m.v; for (const h of p.holds) if (t >= h.t) hold = h.v;
    for (const s of p.seats) if (t >= s.t) { seat0 = seatK >= 1 ? seat : seat0; seat = s.v; seatK = s.dur > 0 ? smooth((t - s.t) / s.dur) : 1; }
    const H = tall(p.look), hip = 0.3 * H, h1 = seat === null ? hip : seat * V, h0 = seat0 === null ? hip : seat0 * V, down = seat !== null || seatK < 1, sitting = down ? lerp(h0, h1, seatK) : undefined;
    let head = 0; for (const h of p.heads) if (t >= h.t && t < h.end + 0.3) head = h.v * smooth((t - h.t) / 0.3) * (1 - smooth((t - h.end) / 0.3)); const base = act; if (talk && act === 'stand' && !q.walk) act = 'talk';
    const v = q.walk?.v ?? 0, stride = strideOf(v), step = q.walk && !q.walk.back ? q.dist / (4 * stride * H) : null; if (step !== null && !HANDS_BUSY.has(act)) act = 'stand';
    const bt = (t * 0.31 + seed * 0.37) % 1, blink = mood === 'sleep' ? 1 : bt > 0.955 ? Math.sin((bt - 0.955) / 0.045 * Math.PI) : 0;
    const pose: Pose = { yaw: q.yaw, act, mood, mouth: talk?.open ?? 0, blink, hold: hold ?? (act === 'phone' || act === 'text' ? 'phone' : act === 'search' ? 'lens' : undefined), t, seed, head, ...(step !== null ? { step, stride } : {}), ...(sitting !== undefined ? { seat: sitting } : {}) };
    if (p.look.near) {   // a comic person goes softly from one pose to the next
      const actAt = (u: number) => { let v = p.start.act; for (const a of p.acts) if (u >= a.t && u < a.end) v = a.v; return v; }, w = q.walk,
        late = [...new Set(p.acts.flatMap(a => [a.t, a.end]).filter(u => u >= 0 && u <= t && t - u < CHANGE * 3))].sort((a, b) => a - b), changes = late.map(u => ({ act: actAt(u), since: t - u })); // also a change that comes before the last one is ready
      Object.assign(pose, { base, say: talk?.say ?? (talk ? 1 : 0), sits: seat !== null ? (seat0 === null ? seatK : 1) : seat0 !== null ? 1 - seatK : 0, walks: w && step !== null ? smooth(clamp(Math.min(t - w.t0, w.t1 - t) / 0.3)) : 0, ...(w && step !== null ? { way: { len: w.len, v: w.v, run: w.run, gone: q.dist } } : {}), ...(late.length ? { was: actAt(late[0] - 0.001), changes } : {}),
        alive: true, ...(mood === 'sleep' ? {} : { blink: 1 - blinkAt(t, seed) }), ...(talking ? { T: talking.T, [talking.hears ? 'hears' : 'line']: talking.line } : {}) });
    }
    return { id: p.id, look: p.look, x: q.x, y: q.y, z: q.z, pose, alpha: vis * (p.start.ghost ? 0.82 + 0.06 * Math.sin(t * 5) : 1), main: true, ghost: p.start.ghost };
  }
  private endOf(p: Plan, t: number, _w: World): State { const q = this.at(p, t + 5), a = p.start; let act = a.act, mood = a.mood, hold = a.hold, seat = a.seat, vis = a.vis; for (const k of p.acts) if (k.end > t) act = k.v; for (const k of p.moods) mood = k.v; for (const k of p.holds) hold = k.v; for (const k of p.seats) seat = k.v; for (const k of p.vis) vis = k.v; return { x: q.x, y: q.y, z: q.z, yaw: q.yaw, act, mood, hold, seat, vis, ghost: a.ghost }; }

  // ------------------------------------------------------------------ camera
  sizeOf(world: World, size: string | number | undefined): number {
    if (typeof size === 'number') return size; const [x0, y0, x1, y1] = world.sheet, bw = x1 - x0, bh = y1 - y0, short = this.format === 'short', all = short ? Math.max(bw * 0.8, bh * 0.7 * 9 / 16) : Math.max(bw * 1.04, bh * 0.97 * 16 / 9), T: Record<string, number> = short ? { desk: all * 1.3, all, area: 10.5, room: 6.4, group: 4, person: 2.5, face: 1.55 } : { desk: all * 1.3, all, area: 17, room: 10.4, group: 6.6, person: 4, face: 2.5 };
    if (size !== undefined && !T[size]) throw new StudioError(`Camera size "${size}" does not exist.${didYouMean(size, SIZES)} Sizes: ${SIZES.join(', ')}, or a number of metres`); return Math.min(T[size ?? 'all'], T.desk);
  }
  private cameras(p: ShotPlan, acts: Act[]): CamKey[] {
    const spec = (p.shot.spec.camera ?? {}) as unknown as Partial<Act> & { at?: Where | Where[]; move?: string; amount?: number }, out: CamKey[] = [], n = p.shot.index, auto = ['push-in', 'left', 'pull-out', 'right'][n % 4];
    const make = (at: Where | Where[] | undefined, size: string | number | undefined, t: number, dur: number, move: string, amount: number, roll: number): CamKey => {
      const w = this.sizeOf(p.world, size ?? (at === undefined || at === 'all' ? 'all' : Array.isArray(at) && typeof at[0] === 'string' && at.length > 1 ? 'group' : typeof at === 'string' && p.world.rooms.has(at) ? 'room' : 'group')), list = at === undefined || at === 'all' || at === 'desk' ? null : Array.isArray(at) && typeof at[0] === 'number' ? [at as [number, number]] : Array.isArray(at) ? at as Where[] : [at as Where], short = this.format === 'short';
      const [bx0, by0, bx1, by1] = p.world.def.board, mid = flat((bx0 + bx1) / 2, (by0 + by1) / 2), up = w < 5.2 ? 0.98 : w < 8 ? 0.72 : 0.45, one = (q: Where, tt: number) => { const who = typeof q === 'string' ? p.people.find(z => z.id === q) : undefined; if (who) { let x = 0, y = 0, z = 0; for (let i = 0; i < 5; i++) { const e = this.at(who, Math.max(0, tt - 0.5 + i * 0.25)); x += e.x / 5; y += e.y / 5; z += e.z / 5; } return flat(x, y, z); } const s = p.world.spot(q as string | P2); return flat(s.at[0], s.at[1], s.z ?? 0); };
      const target = (tt: number) => { if (!list) return { x: mid[0], y: mid[1] - 0.25 }; const pts = list.map(q => one(q, tt)), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 - up * (short ? 0.7 : 1) }; };
      if (list) for (const q of list) one(q, 0); return { t, dur, target, w, move, amount, roll, from: 0 };
    };
    out.push(make(spec.at as Where, spec.size, 0, 0, spec.move ?? auto, spec.amount ?? 1, spec.roll ?? 0)); for (const a of acts) if (a.do === 'camera') out.push({ ...make((a.to ?? 'all') as Where, a.size, a.t, a.dur ?? 1.2, String(a.value ?? 'drift'), a.gain ?? 1, a.roll ?? 0), from: a.t }); return out;
  }
  camera(p: ShotPlan, t: number, shift = 0): Cam {
    const D = p.shot.dur, one = (k: CamKey, i: number) => { const end = p.cams[i + 1] ? p.cams[i + 1].t + p.cams[i + 1].dur : D, u = clamp((t - k.from) / Math.max(0.5, end - k.from), 0, 1.2), q = k.target(t), a = k.amount; let { x, y } = q, w = k.w; switch (k.move) { case 'push-in': w *= lerp(1.05, 1.05 - 0.13 * a, u); break; case 'pull-out': w *= lerp(0.94, 0.94 + 0.12 * a, u); break; case 'left': x += w * lerp(0.035, -0.035, u) * a; w *= lerp(1.02, 0.98, u); break; case 'right': x += w * lerp(-0.035, 0.035, u) * a; w *= lerp(1.02, 0.98, u); break; case 'up': y += w * lerp(0.03, -0.03, u) * a; break; case 'down': y += w * lerp(-0.03, 0.03, u) * a; break; case 'drift': w *= lerp(1.012, 0.988, u); x += w * 0.012 * (u - 0.5) * (hashStr(p.shot.id) % 2 ? 1 : -1); break; } return { x, y, w, roll: k.roll }; };
    let c = one(p.cams[0], 0); p.cams.slice(1).forEach((k, i) => { if (t < k.t) return; const b = one(k, i + 1), e = k.dur > 0 ? easeInOut((t - k.t) / k.dur) : 1; if (e >= 1) { c = b; return; } const w = c.w * Math.pow(b.w / c.w, e), g = Math.abs(b.w - c.w) > c.w * 0.03 ? (c.w - w) / (c.w - b.w) : e, m = lerp(g, e, 0.35); c = { x: lerp(c.x, b.x, m), y: lerp(c.y, b.y, m), w, roll: lerp(c.roll ?? 0, b.roll ?? 0, e) }; });
    const sd = hashStr(p.shot.id) % 90, h = c.w * 0.0022; const tallPic = this.format === 'short'; c.x += fbm(t * 0.4, sd) * h + (tallPic ? 0 : shift * c.w); c.y += fbm(t * 0.37, sd + 7) * h - (tallPic ? shift * c.w : 0); for (const a of p.fx) if (a.do === 'shake' && t >= a.t) { const d = Math.exp(-(t - a.t) / (a.dur ?? 0.35)) * 0.012 * c.w * (Number(a.value) || 1); c.x += fbm((t - a.t) * 15, 41) * d; c.y += fbm((t - a.t) * 16, 43) * d; } return c;
  }

  // ------------------------------------------------------------------ what the stage needs
  view(i: number, talking: (id: string, t: number) => Talking | null, shift: (t: number) => number, extra: Partial<View> = {}): View {
    const p = this.plans[i], moving = [...p.doors].filter(([, k]) => k.some(q => q.t < p.shot.dur && q.t + q.dur > 0)).map(([id]) => id), froze = p.fx.find(a => a.do === 'freeze'), T = (t: number) => (froze && t > froze.t ? Math.min(t, froze.t) + Math.max(0, t - froze.t - (froze.dur ?? 2)) : t);
    // a crowd that changes in the shot is two crowds: before and after
    const inShot = p.crowdPhases.filter(q => q.t > 0 && q.t < p.shot.dur), before = p.crowdPhases.filter(q => q.t <= 0), apply = (g: Guest, list: typeof p.crowdPhases): Guest | null => { let q: Guest | null = g; for (const f of list) { if (f.in && f.in !== (g as Guest & { in?: string }).in) continue; if (f.hide !== undefined) q = f.hide ? null : q ?? g; if (q && (f.act || f.mood)) q = { ...q, pose: { ...q.pose, ...(f.act ? { act: f.act, hold: undefined, ...(f.act === 'dance' ? { seat: undefined } : {}) } : {}), ...(f.mood ? { mood: f.mood as Mood } : {}) } }; } return q; };
    const crowd: Guest[] = [], span = new Map<string, [number, number]>(), cuts = [0, ...inShot.map(q => q.t), 1e9]; for (let n = 0; n < cuts.length - 1; n++) for (const g of p.crowd) { const q = apply(g, [...before, ...inShot.slice(0, n)]); if (!q) continue; const key = `${g.key}#${n}`; crowd.push({ ...q, key }); const late = (hashStr(g.key) % 100) / 250; span.set(key, [n ? cuts[n] + late : -1, n < cuts.length - 2 ? cuts[n + 1] + late : 1e9]); }
    return { world: p.world, dur: p.shot.dur, seed: p.shot.id, cam: t => this.camera(p, t, shift(t)), actors: t => p.people.map(q => this.actor(q, T(t), talking(q.id, t))).filter((a): a is Actor => !!a), crowd, crowdAt: (t, g) => { const s = span.get(g.key)!; return t >= s[0] && t < s[1] ? 1 : 0; }, lights: p.lights, doors: t => Object.fromEntries(p.world.doors.map(d => [d.id, this.door(p.doors, p.doors0, d.id, T(t))])), movingDoors: moving, rise: p.rise ? t => (t < p.rise!.t ? 0 : (t - p.rise!.t) / p.rise!.dur) : null, plan: (c, D) => p.world.paintPlan(c, D), ...extra };
  }
  /** Left (-1) to right (1): where a sound comes from. */
  panOf(p: ShotPlan, x: number, y: number, t: number) { const c = this.camera(p, t); return clamp(((x - y) * C - c.x) / (c.w / 2), -1, 1); }
  /** How near a sound is: 1 in the middle of a close picture, small far away. */
  nearOf(p: ShotPlan, x: number, y: number, t: number) { const c = this.camera(p, t), d = Math.hypot((x - y) * C - c.x, (x + y) * S - c.y); return clamp(1 - d / Math.max(6, c.w * 0.9), 0.12, 1) * clamp(Math.pow(11 / Math.max(5, c.w), 0.55), 0.35, 1.2); }
}
export const HUD_TIME: Record<string, number> = { clue: 3.4, suspect: 3.4, clock: 3, word: 2, timeline: 4, list: 4, lineup: 4, photo: 3.2, file: 3 };
const HANDS_BUSY = new Set(['phone', 'text', 'carry', 'tray', 'drum', 'dance', 'cry', 'search']);
const CALM_WALK = 1.18;                            // metres of the model in a second: about two steps
const strideOf = (v: number) => clamp(0.115 + 0.036 * v, 0.1, 0.24);
const onOff = (v: unknown): number => (v === 'on' || v === 'open' || v === true ? 1 : v === 'off' || v === 'closed' || v === 'close' || v === false ? 0 : v === 'low' ? 0.35 : clamp(Number(v)));
const openNow = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v > 0.5 ? 1 : 0]));
const stepOn = (s: string) => (['grass', 'mud'].includes(s) ? 'step-grass' : ['wood', 'desk'].includes(s) ? 'step-wood' : ['carpet', 'cloth'].includes(s) ? 'step-mud' : 'step-stone');
export function along(path: P2[], d: number): P2 { for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (d <= l || i === path.length - 1) { const k = l < 1e-6 ? 1 : clamp(d / l); return [lerp(path[i - 1][0], path[i][0], k), lerp(path[i - 1][1], path[i][1], k)]; } d -= l; } return path[0]; }
/** The direction of a walk, softened at corners. */
function heading(m: Move, d: number) { const a = along(m.path, Math.max(0, d - 0.22)), b = along(m.path, Math.min(m.len, d + 0.3)); return Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4 ? 0 : yawOf(b[0] - a[0], b[1] - a[1]); }
