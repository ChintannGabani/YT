// Draws one moment of a clay scene: puts the place, the people, the things in their hands, doors, flames and lamps before the camera of film.ts.
import type { Format, Quality } from '../../src/types.ts';
import { clamp, fbm, hashStr, lerp, smooth } from '../../src/util.ts';
import { Film, blur3, thing, type Air, type Grade, type Lamp, type Shot, type Thing } from './film.ts';
import { HOURS, burn, indoorAir } from './light.ts';
import { Figure, build, surfaceOf, type Body, type Look } from './people.ts';
import { Kit, flameMesh, type LampDef } from './kit.ts';
import { byStuff, doorMeshes, faceOf, type Part } from './place.ts';
import { keyAt, type ClayBox, type Eye, type Now3, type Scenes, type ShotPlan } from './scene.ts';
import { surface, SURFACES, type Surface } from './surface.ts';
import { Store, oneMat } from './store.ts';
import { add, all, at, cross, dir, dot, ident, len, move, mul, place, size, sub, turnX, turnY, spin, unit, type M34, type Mat, type Mesh, type V3 } from './shape.ts';
import { STRIDE } from './acts.ts';

type Talk = Parameters<Scenes['person']>[3];
interface Held { meshes: Mesh[]; flames: { at: V3; s: number }[]; lamps: LampDef[]; grip: V3; tip: number; ground: boolean; torch: boolean }
interface Set { index: number; still: Thing[]; key: string; hide: Map<Part, boolean>[]; loose: Part[]; parts: { part: Part; thing: Thing }[]; doors: string[]; hidden: globalThis.Set<string> }
/** How large the picture is that the camera takes. It is made larger afterwards: the soft lens hides it, and it saves hours. */
export const INSIDE: Record<Quality, number> = { preview: 1, final: 0.75 };

export class Stage {
  readonly film: Film; private box: ClayBox; private surfaces = new Map<string, Surface>(); private figures = new Map<string, Figure>(); private held = new Map<string, Held>(); private store: Store; private set: Set | null = null; readonly W: number; readonly H: number; private fine: boolean; last: { eye: Eye; people: Now3[]; lamps: Lamp[] } | null = null;
  constructor(box: ClayBox, W: number, H: number, store: Store, S = 640, fine = false) { this.box = box; this.W = W; this.H = H; this.store = store; this.film = new Film(W, H, this.surfaces, S); this.fine = fine; }
  /** A person of clay. "dead" = no paint and thumb holes for eyes, "bare" = only some parts have lost their paint. */
  figure(look: Look, dead = false, bare: string[] = []): Figure {
    const l: Look = { ...look, ...(dead ? { ghost: true } : {}), ...(bare.length ? { bare: [...new globalThis.Set([...(look.bare ?? []), ...bare])] as Look['bare'] } : {}) }, key = JSON.stringify(l); let f = this.figures.get(key); if (f) return f;
    const body = this.store.get<Body>('person', [l, 0.0085, 0.0042], () => build(l), b => { b.head.surface = surfaceOf(b.head.grid); return b; }); f = new Figure(body); this.figures.set(key, f); return f;
  }
  private hand(name: string, o: Record<string, unknown> = {}): Held { let h = this.held.get(name); if (h) return h; const p = this.box.pieces[name], k = new Kit(); p.build(k, { ...o, seed: name }); h = { meshes: byStuff(k.list), flames: k.flames, lamps: k.lamps, grip: p.grip ?? [0, 0, 0], tip: p.tip ?? 0, ground: !!p.ground, torch: k.lamps.some(l => l.kind === 'torch') }; this.held.set(name, h); return h; }

  // ------------------------------------------------------------------ what stands still in this shot
  private enter(sc: Scenes, p: ShotPlan): Set {
    if (this.set?.index === p.shot.index) return this.set; const busy = new globalThis.Set([...p.moved.map(m => m.id), ...p.swings.map(s => s.id), ...p.hidden.filter(h => h.t > 0).map(h => h.id)]), gone = new globalThis.Set(p.hidden.filter(h => h.t <= 0 && !h.show).map(h => h.id)), still: Thing[] = [], loose: Part[] = [], parts: Set['parts'] = [];
    for (const q of p.place.parts) { if (q.id && gone.has(q.id) && !busy.has(q.id)) continue; if (q.id && busy.has(q.id)) { loose.push(q); continue; } const t = thing(q.mesh); still.push(t); parts.push({ part: q, thing: t }); }
    const doors: string[] = []; for (const d of p.place.doors) { const k = p.doors[d.id]; if (k.keys.length) { doors.push(d.id); continue; } for (const m of doorMeshes(d, k.start)) { const t = thing(m); still.push(t); parts.push({ part: { mesh: m, kind: 'thing', id: d.id, wall: undefined }, thing: t }); } }
    const s: Set = { index: p.shot.index, still, key: `${p.shot.id}|${p.shot.index}`, hide: [], loose, parts, doors, hidden: gone }; this.set = s; s.hide = p.cams.map((c, i) => { const m = new Map<Part, boolean>(), end = p.cams[i + 1]?.t ?? p.shot.dur; for (const u of [0.02, 0.25, 0.5, 0.75, 0.98]) for (const q of this.inTheWay(sc.eye(p, lerp(c.t + c.dur, Math.max(c.t + c.dur, end), u)), p, s)) m.set(q, true); return m; }); return s;
  }
  /** The room of the subject. Something on a wall belongs to the side where the camera is. */
  private roomOf(p: ShotPlan, e: Eye) { const q = add(e.subject, e.dir, -Math.min(0.35, e.dist * 0.4)); return p.place.roomAt(q[0], q[2]); }
  /** Walls and things between the camera and what it looks at. They are not seen, but their shadow stays. */
  private inTheWay(e: Eye, p: ShotPlan, s: Set): Part[] {
    const out = new globalThis.Set<Part>(), { at: o } = e.lens, h = Math.tan(e.lens.fov * Math.PI / 360) * e.dist, w = h * this.W / this.H, ray = (x: number, y: number): V3 => add(add(add(o, e.dir, e.dist), e.right, x * w), e.up, y * h), wide = [-0.9, -0.45, 0, 0.45, 0.9], camRoom = p.place.roomAt(o[0], o[2]), subRoom = this.roomOf(p, e);
    const through = (g: NonNullable<Part['wall']>, q: V3): 'no' | 'wall' | 'hole' => { const a = g.dir === 'h' ? 2 : 0, u = g.dir === 'h' ? 0 : 2, d = q[a] - o[a]; if (Math.abs(d) < 1e-6) return 'no'; const t = (g.c - o[a]) / d; if (t <= 0.001 || t * len(sub(q, o)) >= e.dist - 0.35) return 'no'; const x = lerp(o[u], q[u], t), y = lerp(o[1], q[1], t); if (x < g.a || x > g.b || y < 0 || y > g.h) return 'no'; return p.place.doors.some(k => k.dir === g.dir && Math.abs((g.dir === 'h' ? k.at[1] : k.at[0]) - g.c) < 0.12 && Math.abs((g.dir === 'h' ? k.at[0] : k.at[1]) - x) < k.w / 2 && y > k.sill && y < k.sill + k.h && (k.kind !== 'door' && k.kind !== 'double' || (p.doors[k.id].start > 0.3 || p.doors[k.id].keys.length > 0))) ? 'hole' : 'wall'; };
    const before = (g: NonNullable<Part['wall']>, q: V3) => { const a = g.dir === 'h' ? 2 : 0, L = len(sub(q, o)), t = (g.c - o[a]) / (q[a] - o[a]) - 0.25 / L; return p.place.roomAt(lerp(o[0], q[0], t), lerp(o[2], q[2], t)); };     // the room just before the wall: a far wall of the same room stays
    const walls = new Map<string, 'keep' | 'hide'>(); for (const { part: q } of s.parts) if (q.kind === 'wall' && q.wall) { const id = `${q.wall.dir}|${q.wall.c}|${q.wall.a}`; let v = walls.get(id); if (!v) { v = 'keep'; const mid = through(q.wall, e.subject); if (mid === 'wall') v = 'hide'; else if (mid === 'no' && subRoom && camRoom !== subRoom) for (const x of wide) for (const y of wide) { const to = ray(x, y); if (through(q.wall, to) === 'wall' && before(q.wall, to) !== subRoom) v = 'hide'; } walls.set(id, v); } if (v === 'hide') out.add(q); }
    const gone = [...out].map(q => q.wall!); for (const d of p.place.doors) if (gone.some(g => g.dir === d.dir && Math.abs((g.dir === 'h' ? d.at[1] : d.at[0]) - g.c) < 0.12 && (g.dir === 'h' ? d.at[0] : d.at[1]) > g.a && (g.dir === 'h' ? d.at[0] : d.at[1]) < g.b)) for (const q of s.parts) if (q.part.id === d.id) out.add(q.part);
    // things: lines from the camera to the middle of the picture must be free
    const rays = [[0, 0], [-0.22, 0], [0.22, 0], [0, 0.3], [0, -0.3]].map(([x, y]) => ray(x, y)), test = (list: { part: Part; thing: Thing }[], k: number) => list.some(({ thing: t }) => rays.some(q => hits(o, q, t, k))), groups = new Map<number | string, { part: Part; thing: Thing }[]>();
    for (const q of s.parts) { if (q.part.kind === 'ceiling') { if (o[1] > (p.place.def.rooms?.find(r => r.id === q.part.room)?.h ?? 2.7) - 0.08 || (camRoom?.id !== q.part.room && test([q], 0.97))) out.add(q.part); } else if (q.part.kind === 'thing' && q.part.inst !== undefined) { const g = groups.get(q.part.inst); if (g) g.push(q); else groups.set(q.part.inst, [q]); } }
    for (const g of groups.values()) if (test(g, 0.6)) g.forEach(q => out.add(q.part)); return [...out];
  }

  // ------------------------------------------------------------------ one picture
  frame(sc: Scenes, p: ShotPlan, t: number, talk: Talk, o: { grade?: Partial<Grade>; margin?: number; fill?: number; bright?: number } = {}): Uint8ClampedArray {
    const s = this.enter(sc, p), eye = sc.eye(p, t), hour = HOURS[p.hour], things: Thing[] = [], lamps: Lamp[] = [], camAt = p.cams.reduce((b, c, i) => (t >= c.t ? i : b), 0), hide = s.hide[camAt], level = (id: string) => (p.lamps[id] ? keyAt(p.lamps[id], t) : 1), groupLevel = (g: string) => { let v = 0, n = 0; for (const l of p.place.lamps) if ((l.group ?? l.id) === g || l.id === g) { v = Math.max(v, level(l.id)); n++; } return n ? v : 1; };
    const shine = (m: Mesh, k: number): Mesh => (m.mat.glow && k < 0.98 ? { ...m, mat: dimmed(m.mat, k) } : m), groups = new Map<string, number>(), gl = (g?: string) => { if (!g) return 1; let v = groups.get(g); if (v === undefined) groups.set(g, v = groupLevel(g)); return v; };
    for (const q of s.parts) { q.thing.hide = hide.get(q.part) ?? false; const k = q.part.mesh.mat.glow ? gl(q.part.group) : 1; things.push(k < 0.98 ? { ...q.thing, mesh: shine(q.thing.mesh, k) } : q.thing); } const still = things.length;
    // ---- what moves
    const M = (id: string): M34 | null => { let m: M34 | null = null; const v = p.moved.find(q => q.id === id), T = (p.place.def.things ?? []).find(q => (q.id ?? q.do) === id); if (v && T) { let { at: a, y, turn } = v.from; for (const k of v.keys) { if (t < k.t) break; const e = k.dur > 0 ? smooth((t - k.t) / k.dur) : 1; a = [lerp(a[0], k.at[0], e), lerp(a[1], k.at[1], e)]; y = lerp(y, k.y, e); turn = lerp(turn, k.turn, e); } m = all(move(a[0], y, a[1]), turnY(turn * Math.PI / 180), move(-T.at[0], -(T.y ?? 0), -T.at[1])); } for (const w of p.swings) if (w.id === id && T && t >= w.t) { const u = t - w.t, a = 0.16 * w.k * Math.sin(u * 3.4) * Math.min(1, u * 3) * (t < w.end ? 1 : Math.exp(-(t - w.end) * 1.4)), b = sc.boxOf(p.place, id), top = b ? b.mid[1] + b.size * 0.75 : 2, r = all(move(T.at[0], top, T.at[1]), turnY(faceOf(T.face)), spin([0, 0, 1], a), turnY(-faceOf(T.face)), move(-T.at[0], -top, -T.at[1])); m = m ? mul(r, m) : r; } return m; }, moves = new Map<string, M34 | null>(), of = (id?: string) => { if (!id) return null; if (!moves.has(id)) moves.set(id, M(id)); return moves.get(id)!; };
    const seen = (id: string) => { let v = !s.hidden.has(id); for (const h of p.hidden) if (h.id === id && t >= h.t) v = h.show; return v; };
    for (const q of s.loose) if (seen(q.id!)) { const m = of(q.id), g = shine(q.mesh, gl(q.group)); things.push(thing(m ? place(g, m) : g)); }
    for (const id of s.doors) for (const m of doorMeshes(p.place.doors.find(d => d.id === id)!, keyAt(p.doors[id], t))) things.push({ ...thing(m), hide: [...hide.keys()].some(q => q.id === id) });
    for (const f of p.place.flames) { const k = gl(f.group), m = of(f.group); if (k > 0.04 && (!busyHidden(p, f.group) || seen(f.group))) things.push(thing(flameMesh(m ? at(m, ...f.at) : f.at, f.s * Math.sqrt(Math.min(1.2, k)), t))); }
    const people: Now3[] = []; let who = 0; for (const q of p.people) {
      if (!sc.visible(q, t)) continue; const n = sc.person(p, q, t, talk), f = this.figure(q.look, n.dead, n.bare); people.push(n); const inEye = q.id === povOf(p, camAt), lens = eye.lens.at; for (const m of f.meshes(n.root, n.pose)) things.push({ ...thing(m), hide: inEye }); void lens;
      for (const [name, side] of [[n.hold, 'R'], [n.left, 'L']] as const) if (name) { const h = this.hand(name), H = side === 'R' ? n.j.handR : n.j.handL, m = this.grip(h, H, n, side); for (const g of h.meshes) things.push({ ...thing(place(shine(g, lampOf(p, name, t)), m)), hide: inEye && h.torch }); const on = lampOf(p, name, t); if (on > 0.04) for (const fl of h.flames) things.push(thing(flameMesh(at(m, ...fl.at), fl.s * Math.sqrt(on), t))); h.lamps.forEach((l, i) => { if (on > 0.01) { const a = at(m, ...l.at); lamps.push({ ...burn({ ...l, id: `${n.id}-${name}-${i}`, at: a, dir: l.dir ? unit(dir(m, ...l.dir)) : undefined }, on, t, 40 + who * 7), moving: true }); } }); } who++;
    }
    // ---- lamps: those that matter most here throw shadows, small far ones only shine
    for (const l of p.place.lamps) { const k = level(l.id); if (k < 0.01) continue; const m = of(l.group ?? l.id), q = m ? { ...l, at: at(m, ...l.at), dir: l.dir ? dir(m, ...l.dir) : undefined } : l; lamps.push({ ...burn(q, k, t, hashStr(l.id) % 60), moving: !!m }); }
    const room = this.roomOf(p, eye), weight = (l: Lamp) => { const d = len(sub(l.at, eye.subject)), front = dot(sub(l.at, eye.lens.at), eye.dir) > -1.5; return l.power / (d * d + 0.8) * (front ? 1 : 0.6) * (d > (l.reach ?? 9) + eye.dist ? 0 : 1); }, ranked = lamps.map(l => ({ l, w: weight(l) })).filter(q => q.w > 0.0015).sort((a, b) => b.w - a.w), use = ranked.slice(0, 3).map(q => q.l); for (const { l } of ranked.slice(3, 9)) { const r = p.place.roomAt(l.at[0], l.at[2]); if (r?.id === room?.id || (!r && !room)) use.push({ ...l, shadow: false, shafts: 0 }); }
    const flash = sky(p, t); let grade: Grade = { ...hour.grade, ...o.grade }; grade.exposure *= o.bright ?? 1; if (hour.moon && hour.moon.power + flash > 0.02) use.push({ id: 'moon', kind: 'moon', at: [0, 0, 0], dir: hour.moon.dir, color: flash > 0.05 ? [0.75, 0.88, 1.1] : hour.moon.color, power: hour.moon.power + flash * 2.4, soft: hour.moon.soft, look: eye.subject.map((v, i) => Math.round((v + eye.dir[i] * Math.min(4, eye.dist * 0.3)) / 1.5) * 1.5) as V3, area: Math.round(clamp(eye.dist * 2.2 + 7, 12, 27) / 3) * 3, shafts: room ? 0.5 : 0 });
    // near a face there is always a small soft light beside the camera: it takes its colour from the strongest lamp and puts a spark into the eyes
    if (people.length && eye.dist < 4.2 && (o.fill ?? 1) > 0) { const c: V3 = [0.16, 0.3, 0.5]; let sum = 0.02; for (const q of ranked) for (let i = 0; i < 3; i++) { c[i] += q.l.color[i] * q.w * 1.2; sum += i ? 0 : q.w; } const top = Math.max(...c), near = eye.dist < 1.7 ? 1 : 0.55, s = p.shot.index % 2 ? 1 : -1, through = /^(window|door):/.test(String(p.cams[camAt].spec.from ?? '')), far = through ? Math.min(1.3, eye.dist * 0.5) : eye.dist, foot = through ? add(eye.subject, eye.dir, -far) : eye.lens.at, from = add(add(add(foot, eye.right, s * far * 0.42), eye.up, far * 0.24), eye.dir, far * 0.12); use.push({ id: 'fill', kind: 'lamp', at: from, color: c.map(v => v / top) as V3, power: clamp(0.045 + sum * 0.075, 0.03, 0.13) * far * far * near * (o.fill ?? 1), soft: 0.12, reach: far * (through ? 1.6 : 1.9), haze: 0, shadow: through }); }   // the camera looks in from outside: the helper stands in the room, or it would light the wall outside
    let air: Air = room ? indoorAir(hour, room.rect, hour.inside * (p.place.def.light?.inside ?? 1)) : hour.air; if (flash > 0.02) air = { ...air, sky: air.sky.map((v, i) => v + flash * [0.1, 0.13, 0.17][i]) as V3, fog: air.fog.map((v, i) => v + flash * [0.05, 0.065, 0.085][i]) as V3 }; for (const a of p.fx) if (a.do === 'dim' && t >= a.t && t < a.t + (a.dur ?? 2)) { const k = lerp(1, Number(a.value ?? 0.4), smooth((t - a.t) / 0.4) * smooth((a.t + (a.dur ?? 2) - t) / 0.4)); use.forEach(l => { l.power *= k; }); grade = { ...grade, exposure: grade.exposure * lerp(1, k, 0.4) }; }
    for (const q of things) { const n = q.mesh.mat.tex; if (n && !this.surfaces.has(n) && SURFACES[n]) this.surfaces.set(n, this.store.get('surface', n, () => surface(n))); }
    const margin = o.margin ?? 1, shot: Shot = { sky: flash > 0.02 ? { ...hour.sky, top: hour.sky.top.map(v => v + flash * 0.12) as V3, low: hour.sky.low.map(v => v + flash * 0.2) as V3 } : hour.sky, things, still, lamps: use, air, lens: { ...eye.lens, fov: 2 * Math.atan(Math.tan(eye.lens.fov * Math.PI / 360) * margin) * 180 / Math.PI }, grade, key: s.key }; this.last = { eye, people, lamps: use }; return this.film.frame(shot);
  }
  /** How a thing sits in a hand: upright, turned with the person; a stick stands on the ground; a torch shows where the eyes look. */
  private grip(h: Held, H: M34, n: Now3, side: 'L' | 'R'): M34 {
    const palm: V3 = [H[3], H[7], H[11]], k = n.j.scale, turn = turnY(n.yaw), s = side === 'R' ? -1 : 1;
    if (h.ground) { const u = n.stick, up = Math.max(0.2, palm[1] - n.y - 0.012 - u.lift), a = Math.atan2(clamp(u.z, -0.55, 0.55), up), out = 0.1, grip = Math.min(h.grip[1] * 1.22, up / Math.cos(a) / Math.cos(out) / k); return all(move(...palm), turn, turnX(-a), spin([0, 0, 1], s * -out), size(k), move(-h.grip[0], -grip, -h.grip[2])); }
    if (h.torch) { const look = n.pose.look ?? [0, 0], hd = dir(n.j.head, 0, 0, 1), y = Math.atan2(hd[0], hd[2]) + look[0] * 0.5, x = -Math.asin(clamp(unit(hd)[1], -1, 1)) - look[1] * 0.4; return all(move(...palm), turnY(y), turnX(x + 0.1), size(k), move(-h.grip[0], -h.grip[1], -h.grip[2])); }
    const swing = n.walking ? 0.09 * Math.sin(n.stick.phase * 6.2832) : 0.012 * Math.sin(n.stick.phase); return all(move(...palm), turn, turnX(h.tip * Math.PI / 180 + swing), spin([0, 0, 1], swing * 0.5), size(k), move(-h.grip[0], -h.grip[1], -h.grip[2]));
  }
}
const povOf = (p: ShotPlan, i: number) => { const f = p.cams[i]?.spec.from; return typeof f === 'string' && f.startsWith('pov:') ? f.slice(4) : null; }, busyHidden = (p: ShotPlan, id: string) => p.hidden.some(h => h.id === id);
/** Lamps in hands are switched with the name of the thing: { "do": "lights", "to": "lalten" }. */
export const lampOf = (p: ShotPlan, name: string, t: number) => (p.held[name] ? keyAt(p.held[name], t) : 1);
const dim = new Map<string, Mat>(), dimmed = (m: Mat, k: number): Mat => { const q = Math.round(clamp(k) * 12) / 12, key = `${JSON.stringify(m)}|${q}`; let o = dim.get(key); if (!o) { o = oneMat({ ...m, id: `${m.id}~${q}`, glow: m.glow!.map(v => v * q * q) as V3 }); dim.set(key, o); } return o; };
/** Light of a thunderstorm at a moment: two or three quick flashes. */
const sky = (p: ShotPlan, t: number) => { let v = 0; for (const a of p.fx) if ((a.do === 'lightning' || a.do === 'flash') && t >= a.t) { const u = t - a.t, k = Number(a.value ?? 1); v += k * (Math.exp(-u * 16) + (u > 0.14 ? 0.8 * Math.exp(-(u - 0.14) * 9) : 0) + (u > 0.42 ? 0.35 * Math.exp(-(u - 0.42) * 6) : 0)); } return v; };
/** Does the line from a to b meet the thing before the share k of its length? */
function hits(a: V3, b: V3, t: Thing, k: number): boolean {
  const d = sub(b, a), L = len(d), u = unit(d), c: V3 = [t.box[0], t.box[1], t.box[2]], m = sub(c, a), s = clamp(dot(m, u), 0, L * k); if (len(sub(add(a, u, s), c)) > t.box[3]) return false; const { p, i } = t.mesh;
  for (let q = 0; q < i.length; q += 3) { const A = i[q] * 3, B = i[q + 1] * 3, C = i[q + 2] * 3, e1x = p[B] - p[A], e1y = p[B + 1] - p[A + 1], e1z = p[B + 2] - p[A + 2], e2x = p[C] - p[A], e2y = p[C + 1] - p[A + 1], e2z = p[C + 2] - p[A + 2], hx = u[1] * e2z - u[2] * e2y, hy = u[2] * e2x - u[0] * e2z, hz = u[0] * e2y - u[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (det > -1e-10 && det < 1e-10) continue; const f = 1 / det, sx = a[0] - p[A], sy = a[1] - p[A + 1], sz = a[2] - p[A + 2], v = f * (sx * hx + sy * hy + sz * hz); if (v < 0 || v > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = f * (u[0] * qx + u[1] * qy + u[2] * qz); if (w < 0 || v + w > 1) continue; const r = f * (e2x * qx + e2y * qy + e2z * qz); if (r > 0.02 && r < L * k) return true; }
  return false;
}
/** The light meter: a tiny picture of the shot tells how much the film has to be opened, so that a face is never lost in the dark. One value for the whole shot. */
export class Meter {
  private stage: Stage; private seen = new Map<string, { fill: number; bright: number }>();
  constructor(box: ClayBox, W: number, H: number, store: Store) { const k = 176 / Math.max(W, H); this.stage = new Stage(box, Math.round(W * k / 4) * 4, Math.round(H * k / 4) * 4, store, 200); }
  /** want: 1 = normal, less = darker. */
  of(sc: Scenes, p: ShotPlan, cam: number): { fill: number; bright: number } {
    const id = `${p.shot.index}|${cam}`, had = this.seen.get(id); if (had) return had; const spec = p.cams[cam].spec, want = typeof spec.light === 'number' ? spec.light : 1; if (spec.light === 'silhouette') { const v = { fill: 0, bright: 1 }; this.seen.set(id, v); return v; }
    const t = Math.min(p.shot.dur - 0.05, p.cams[cam].t + p.cams[cam].dur + 0.3), e = sc.eye(p, t), s = this.stage, look = (fill: number) => { s.frame(sc, p, t, null, { fill }); const f = s.H / 2 / Math.tan(e.lens.fov * Math.PI / 360), v = sub(e.head ?? e.subject, e.lens.at), d = Math.max(0.1, dot(v, unit(sub(e.lens.look, e.lens.at)))), r = clamp((e.head ? 0.125 : 0.3) / e.high, e.head ? 0.045 : 0.12, 0.42) * s.H, u = unit(cross(unit(sub(e.lens.look, e.lens.at)), [0, 1, 0])), w = cross(u, unit(sub(e.lens.look, e.lens.at))); return s.film.meter(s.W / 2 + dot(v, u) / d * f, s.H / 2 - dot(v, w) / d * f, r); };
    const near = e.high < 2.6, goal = (e.high < 1.6 ? 0.075 : near ? 0.056 : e.high < 3.4 ? 0.046 : 0.03) * want, val = (m: { mid: number; top: number; half: number }) => (e.head ? m.half * 0.55 + m.mid * 0.2 + m.top * 0.1 : m.mid * 0.55 + m.top * 0.3), a = val(look(1)); let fill = 1, bright = 1; if (a > 1e-6) { let miss = goal / a; if (near && miss > 1.15 && e.dist < 4.2) { const b = val(look(4)), gain = (b - a) / 3; if (gain > 1e-6) fill = clamp(1 + (goal * 0.8 - a) / gain, 1, e.head ? 7 : 2.2); miss = goal / (a + gain * (fill - 1)); } bright = clamp(Math.pow(miss, 0.55), 0.5, 1.7); }
    const v = { fill, bright }; this.seen.set(id, v); return v;
  }
}
export { cross, fbm, blur3, ident, STRIDE, type Format };
