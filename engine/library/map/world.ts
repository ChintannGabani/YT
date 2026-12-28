// Turns the plan of a place (rooms, doors, things, lamps) into the model on the table: floors, cut walls, furniture, light and walking ways.
import type { Ctx } from '../../src/draw.ts';
import { linear } from '../../src/draw.ts';
import { StudioError, clamp, css, didYouMean, mixc, sha, shade } from '../../src/util.ts';
import { flat, floorAt, onFloor, onLeft, onRight, sheetBox, type P2, type P3 } from './iso.ts';
import { Brush, INK, Kit, inOrder, meet, trace, type Box, type Glow, type Lamp, type Part, type Piece, type Seat, type Solid } from './kit.ts';
import { LightWorld } from './light.ts';
import { WALLS, type WallPaint } from './walls.ts';
import { drawPlan } from './plan.ts';

export interface FloorDef { surface: string; color: string }
export interface RoomDef { id: string; name?: string; rect: [number, number, number, number]; floor?: FloorDef; wall?: string; color?: string; sides?: string; border?: string }
export interface OpeningDef { id?: string; at: P2; w?: number; kind?: 'door' | 'double' | 'arch' | 'window' | 'gate' | 'shutter'; open?: number; swing?: 1 | -1; hinge?: 1 | -1; color?: string; lit?: string }
export interface ThingDef { do: string; at: P2; face?: string | number; z?: number; id?: string; group?: string; repeat?: { n: number; step: P2; turn?: number }[] | { n: number; step: P2; turn?: number }; [option: string]: unknown }
export interface LightDef { at: P3; r?: number; k?: number; color?: string | P3; group?: string; flicker?: number; glow?: number; size?: number }
export interface SpotDef { at: P2; face?: string | number; z?: number }
export interface AreaDef { rect: [number, number, number, number]; surface: string; color: string; round?: number; edge?: string; edgeWidth?: number }
export interface PlaceDef {
  id: string; name: string; note?: string;
  board: [number, number, number, number]; base?: number;             // the wooden base of the model, and its thickness
  desk?: string; rim?: string; ground?: FloorDef; areas?: AreaDef[];
  rooms: RoomDef[]; walls?: [number, number, number, number][];
  wall?: { h?: number; t?: number; top?: string; outside?: string; paint?: string; front?: number };
  openings?: OpeningDef[]; things?: ThingDef[]; lights?: LightDef[];
  deskLamp?: { at?: P3; k?: number; color?: string | P3 } | false;     // the lamp of the detective: it lights the table and, a little, the model
  spots?: Record<string, P2 | SpotDef>; crowds?: Record<string, { rect: [number, number, number, number]; look?: P2; gap?: number }>;
  ambience?: (string | { name: string; group?: string; at?: P2; gain?: number })[];   // group = needs the power of these lamps, at = where the sound stands
  life?: string[]; surface?: string; indoor?: boolean;                               // life = far single sounds in quiet moments (dog, owl)
}
export interface Door { id: string; x: number; y: number; dir: 'h' | 'v'; w: number; kind: string; open: number; swing: number; hinge: number; color: string }

const FACES: Record<string, number> = { s: 0, e: 90, n: 180, w: 270 };
/** "s", "e", "n", "w" or degrees. 0 / s looks left-down, 90 / e looks right-down, both towards the viewer. */
export const angleOf = (f: string | number | undefined, d = 0): number => (typeof f === 'number' ? f : f === undefined ? d : FACES[f] ?? d);

interface Line { dir: 'h' | 'v'; at: number; a: number; b: number }

export class World {
  readonly def: PlaceDef; readonly key: string; readonly parts: Part[]; readonly lamps: Lamp[]; readonly glows: Glow[]; readonly seats: Seat[]; readonly doors: Door[] = []; readonly rooms = new Map<string, RoomDef>();
  readonly sheet: [number, number, number, number]; readonly base: number; readonly wallH: number; readonly wallT: number;
  private kit = new Kit(); private solids: Solid[]; private lights = new Map<string, LightWorld>(); private walks = new Map<string, Walk>();

  constructor(def: PlaceDef, pieces: Record<string, Piece>, walls: Record<string, WallPaint> = {}, version = '') {
    this.def = def; this.key = sha(JSON.stringify(def) + version); this.base = -(def.base ?? 0.7); this.wallH = def.wall?.h ?? 1.25; this.wallT = def.wall?.t ?? 0.2; const k = this.kit; for (const r of def.rooms) this.rooms.set(r.id, r);
    this.buildWalls({ ...WALLS, ...walls });
    for (const t of def.things ?? []) {
      const p = pieces[t.do]; if (!p) throw new StudioError(`Place "${def.id}": the thing "${t.do}" does not exist.${didYouMean(t.do, Object.keys(pieces))} See: studio show things --channel <channel>`);
      const reps = Array.isArray(t.repeat) ? t.repeat : t.repeat ? [t.repeat] : []; let spots: { x: number; y: number; a: number }[] = [{ x: t.at[0], y: t.at[1], a: angleOf(t.face) }];
      for (const r of reps) spots = spots.flatMap(s => Array.from({ length: r.n }, (_, i) => ({ x: s.x + r.step[0] * i, y: s.y + r.step[1] * i, a: s.a + (r.turn ?? 0) * i })));
      for (const s of spots) { k.put(t.do, s.x, s.y, t.z ?? 0, s.a, t.group ?? 'main'); p.build(k, { ...t, place: def } as never); }
    }
    for (const l of def.lights ?? []) k.put('light', l.at[0], l.at[1], 0, 0, l.group ?? 'main').lamp(0, 0, l.at[2], { ...l, group: l.group ?? 'main' });
    const [x0, y0, x1, y1] = def.board; if (def.deskLamp !== false) { const q = def.deskLamp ?? {}; k.put('desk-lamp', ...((q.at ?? [x0 - 9, y1 + 9, 15]) as P3), 0, 'desk').lamp(0, 0, 0, { r: 62, k: 46 * (q.k ?? 1), color: q.color ?? 'warm', glow: 0, size: 1.6, group: 'desk' }); }
    this.parts = inOrder(k.parts); this.lamps = k.lamps; this.glows = k.glows; this.seats = k.seats; this.solids = [...this.parts.flatMap(p => p.solids), { kind: 0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, cos: 1, sin: 0, z0: this.base, z1: 0 }];
    this.sheet = sheetBox([x0, y0, this.base, x1, y1, 2.6]);
  }

  /** The light for one set of door positions: an open door lets light through. */
  light(open: Record<string, number>, moving: string[] = []): LightWorld {
    const key = this.doors.map(d => `${(open[d.id] ?? d.open) > 0.5 ? 1 : 0}${moving.includes(d.id) ? 'm' : ''}`).join(''); let l = this.lights.get(key);
    if (!l) { l = new LightWorld([...this.solids, ...this.doors.flatMap(d => doorParts(d, (open[d.id] ?? d.open) > 0.5 ? 1 : 0, this.wallH).flatMap(p => (moving.includes(d.id) ? p.solids.map(q => ({ ...q, thin: true })) : p.solids)))], this.lamps, this.base); this.lights.set(key, l); }
    return l;
  }
  /** Walking ways for one set of open doors. */
  walk(open: Record<string, number>): Walk { const key = this.doors.map(d => (open[d.id] ?? d.open) > 0.1 ? 1 : 0).join(''); let w = this.walks.get(key); if (!w) { w = new Walk(this.def.board, this.solids, this.doors.filter(d => (open[d.id] ?? d.open) <= 0.1 && d.kind !== 'arch')); this.walks.set(key, w); } return w; }

  spot(name: string | P2): SpotDef {
    if (Array.isArray(name)) return { at: name }; const s = this.def.spots?.[name]; if (s) return Array.isArray(s) ? { at: s } : s;
    const r = this.rooms.get(name); if (r) return { at: [(r.rect[0] + r.rect[2]) / 2, (r.rect[1] + r.rect[3]) / 2] }; const d = this.doors.find(q => q.id === name); if (d) return { at: [d.x, d.y] };
    const all = [...Object.keys(this.def.spots ?? {}), ...this.rooms.keys(), ...this.doors.map(q => q.id)]; throw new StudioError(`Place "${this.def.id}" has no spot "${name}".${didYouMean(name, all)} Spots: ${all.join(', ')}`);
  }
  roomAt(x: number, y: number): RoomDef | null { for (const r of this.def.rooms) if (x > r.rect[0] && x < r.rect[2] && y > r.rect[1] && y < r.rect[3]) return r; return null; }

  // ------------------------------------------------------------------ the drawing without light
  /** Paints everything that never moves. The context must be in sheet metres. */
  paint(c: Ctx, D: Brush, area: readonly number[]) {
    this.paintTable(c, D, area, false); this.paintGround(c, D, area); const seen = (b: readonly number[]) => meet(b, area, 0.4); for (const p of this.parts) if (!this.low(p) && seen(p.s)) p.draw(c, D);
  }
  private low(p: Part) { const [, , bx1, by1] = this.def.board; return p.b[5] <= 0.02 && p.b[0] < bx1 && p.b[1] < by1; }

  /** The table of the detective with everything on it, and the empty wooden base of the model. alone = with the tall things on the table too. */
  paintTable(c: Ctx, D: Brush, area: readonly number[], alone = true) {
    const { def, base } = this, [bx0, by0, bx1, by1] = def.board, seen = (b: readonly number[]) => meet(b, area, 0.4);
    const far = [floorAt(area[0], area[1], base), floorAt(area[2], area[1], base), floorAt(area[2], area[3], base), floorAt(area[0], area[3], base)], x0 = Math.min(...far.map(p => p[0])) - 1, x1 = Math.max(...far.map(p => p[0])) + 1, y0 = Math.min(...far.map(p => p[1])) - 1, y1 = Math.max(...far.map(p => p[1])) + 1;
    c.save(); onFloor(c, 0, 0, base); D.surface(c, 'desk', def.desk ?? '#6e4427', x1 - x0, y1 - y0, x0, y0); c.restore();
    for (const d of this.kit.decals) if (d.z < -0.1 && seen(d.s)) d.draw(c, D);
    for (const p of this.parts) if (this.low(p) && seen(p.s)) p.draw(c, D);
    // the wooden base with the model on it
    const rim = def.rim ?? '#4a2c1a', h = -base; c.save(); onLeft(c, bx0, by1, 0); D.surface(c, 'wood', rim, bx1 - bx0, h); c.fillStyle = linear(c, 0, 0, 0, h, [[0, 'rgba(255,230,190,0.2)'], [0.12, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.4)']]); c.fillRect(0, 0, bx1 - bx0, h); c.restore();
    c.save(); onRight(c, bx1, by1, 0); D.surface(c, 'wood', css(shade(rim, 0.8)), by1 - by0, h); c.fillStyle = linear(c, 0, 0, 0, h, [[0, 'rgba(255,230,190,0.14)'], [0.12, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']]); c.fillRect(0, 0, by1 - by0, h); c.restore();
    c.save(); onFloor(c, bx0, by0); c.fillStyle = css(shade(rim, 1.2)); c.fillRect(0, 0, bx1 - bx0, by1 - by0); c.restore();
    if (alone) for (const p of this.parts) if (!this.low(p) && p.b[2] < -0.1 && seen(p.s)) p.draw(c, D);
  }

  /** Ground, paths, room floors and everything that lies flat on them. */
  paintGround(c: Ctx, D: Brush, area: readonly number[]) {
    const { def } = this, [bx0, by0, bx1, by1] = def.board, seen = (b: readonly number[]) => meet(b, area, 0.4);
    const g = def.ground ?? { surface: 'grass', color: '#5f7f43' }, m = 0.28; c.save(); onFloor(c, 0, 0); D.surface(c, g.surface, g.color, bx1 - bx0 - 2 * m, by1 - by0 - 2 * m, bx0 + m, by0 + m); c.strokeStyle = 'rgba(20,12,8,0.5)'; c.lineWidth = D.lw(0.05); c.strokeRect(bx0 + m, by0 + m, bx1 - bx0 - 2 * m, by1 - by0 - 2 * m);
    for (const a of def.areas ?? []) { const [ax0, ay0, ax1, ay1] = a.rect; c.save(); c.beginPath(); if (a.round) c.roundRect(ax0, ay0, ax1 - ax0, ay1 - ay0, a.round); else c.rect(ax0, ay0, ax1 - ax0, ay1 - ay0); c.clip(); D.surface(c, a.surface, a.color, ax1 - ax0, ay1 - ay0, ax0, ay0); c.restore(); if (a.edge) { c.strokeStyle = a.edge; c.lineWidth = a.edgeWidth ?? 0.14; c.beginPath(); if (a.round) c.roundRect(ax0, ay0, ax1 - ax0, ay1 - ay0, a.round); else c.rect(ax0, ay0, ax1 - ax0, ay1 - ay0); c.stroke(); c.strokeStyle = 'rgba(20,12,8,0.45)'; c.lineWidth = D.lw(0.025); c.stroke(); } }
    for (const r of def.rooms) {
      const [rx0, ry0, rx1, ry1] = r.rect, w = rx1 - rx0, d = ry1 - ry0, f = r.floor ?? { surface: 'marble', color: '#e6dccb' }; c.save(); c.beginPath(); c.rect(rx0, ry0, w, d); c.clip(); D.surface(c, f.surface, f.color, w, d, rx0, ry0);
      if (r.border) { const q = this.wallT / 2 + 0.22; c.strokeStyle = r.border; c.lineWidth = 0.1; c.strokeRect(rx0 + q, ry0 + q, w - 2 * q, d - 2 * q); c.lineWidth = 0.03; c.strokeRect(rx0 + q + 0.14, ry0 + q + 0.14, w - 2 * q - 0.28, d - 2 * q - 0.28); }
      c.restore();
    }
    c.restore();
    for (const d of this.kit.decals) if (d.z >= -0.1 && seen(d.s)) d.draw(c, D);
  }
  /** The plan on paper, as large as the model: it is there before the walls stand. */
  paintPlan(c: Ctx, D: Brush) { c.save(); onFloor(c, 0, 0); drawPlan(c, D, this.def, { parts: this.parts, wallT: this.wallT }); c.restore(); }
  /** The light when nothing stands on the table yet. */
  flatLight(): LightWorld { const [x0, y0, x1, y1] = this.def.board; return (this.empty ??= new LightWorld([...this.parts.filter(p => p.b[2] < -0.1).flatMap(p => p.solids), { kind: 0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, cos: 1, sin: 0, z0: this.base, z1: 0 }], this.lamps.filter(l => l.group === 'desk'), this.base)); }
  private empty?: LightWorld;

  // ------------------------------------------------------------------ walls
  private buildWalls(paints: Record<string, WallPaint>) {
    const { def, wallT: t, wallH: H } = this, lines: Line[] = [], add = (dir: 'h' | 'v', at: number, a: number, b: number) => lines.push({ dir, at: +at.toFixed(3), a: Math.min(a, b), b: Math.max(a, b) });
    for (const r of def.rooms) { const [x0, y0, x1, y1] = r.rect, s = r.sides ?? 'nesw'; if (s.includes('n')) add('h', y0, x0, x1); if (s.includes('s')) add('h', y1, x0, x1); if (s.includes('w')) add('v', x0, y0, y1); if (s.includes('e')) add('v', x1, y0, y1); }
    for (const [x0, y0, x1, y1] of def.walls ?? []) if (Math.abs(y0 - y1) < 0.01) add('h', y0, x0, x1); else add('v', x0, y0, y1);
    const merged: Line[] = []; for (const l of lines.sort((p, q) => p.dir.localeCompare(q.dir) || p.at - q.at || p.a - q.a)) { const m = merged[merged.length - 1]; if (m && m.dir === l.dir && Math.abs(m.at - l.at) < 0.02 && l.a <= m.b + 0.01) m.b = Math.max(m.b, l.b); else merged.push({ ...l }); }
    // doors and windows cut the walls
    const holes = new Map<Line, { a: number; b: number; o: OpeningDef }[]>();
    (def.openings ?? []).forEach((o, i) => { const [x, y] = o.at, w = o.w ?? (o.kind === 'double' || o.kind === 'gate' ? 1.9 : 1.1), l = merged.filter(q => (q.dir === 'h' ? Math.abs(q.at - y) < 0.35 && x > q.a - 0.01 && x < q.b + 0.01 : Math.abs(q.at - x) < 0.35 && y > q.a - 0.01 && y < q.b + 0.01)).sort((p, q) => Math.abs(p.at - (p.dir === 'h' ? y : x)) - Math.abs(q.at - (q.dir === 'h' ? y : x)))[0]; if (!l) throw new StudioError(`Place "${def.id}": the opening at [${o.at}] is not on a wall.`); const p = l.dir === 'h' ? x : y; holes.set(l, [...(holes.get(l) ?? []), { a: p - w / 2, b: p + w / 2, o }]); this.opening(l, p, w, { ...o, id: o.id ?? `door${i + 1}` }); });
    const cuts = (l: Line, from: [number, number][], minus: [number, number][]) => { let q = from; for (const [a, b] of minus) q = q.flatMap(([c, d]) => (b <= c + 0.001 || a >= d - 0.001 ? [[c, d] as [number, number]] : [[c, a], [b, d]].filter(([e, f]) => f - e > 0.02) as [number, number][])); return q; };
    const hs = merged.filter(l => l.dir === 'h'), vs = merged.filter(l => l.dir === 'v');
    for (const l of merged) {
      const hol = holes.get(l) ?? [], sills = hol.filter(q => q.o.kind === 'window'), full: [number, number][] = l.dir === 'h' ? [[l.a - t / 2, l.b + t / 2]] : [[l.a, l.b]];
      const joint: [number, number][] = l.dir === 'v' ? hs.filter(q => l.at > q.a - t && l.at < q.b + t && q.at >= l.a - 0.01 && q.at <= l.b + 0.01).map(q => [q.at - t / 2, q.at + t / 2]) : [];
      const pieces = cuts(l, full, [...joint, ...hol.map(q => [q.a, q.b] as [number, number])]), meets = l.dir === 'h' ? vs.filter(q => q.at > l.a - t && q.at < l.b + t) : [];
      for (const [a, b] of pieces) this.wallPiece(l, a, b, H, paints, meets, joint); for (const s of sills) this.wallPiece(l, s.a, s.b, H * 0.52, paints, [], [[s.a, s.a], [s.b, s.b]], true);
    }
  }

  private wallPiece(l: Line, a: number, b: number, H: number, paints: Record<string, WallPaint>, meets: Line[], joints: [number, number][], sill = false) {
    const { def, wallT: t } = this, h = l.dir === 'h', w = def.wall ?? {}, top = w.top ?? '#efe6d2', mid = (a + b) / 2, frontRoom = h ? this.roomAt(mid, l.at + t) : this.roomAt(l.at + t, mid), hh = !frontRoom && w.front ? Math.min(H, w.front) : H;
    const x0 = h ? a : l.at - t / 2, x1 = h ? b : l.at + t / 2, y0 = h ? l.at - t / 2 : a, y1 = h ? l.at + t / 2 : b, box: Box = [x0, y0, 0, x1, y1, hh];
    /** The room that looks at this face, piece by piece along the wall. */
    const looks = (along: number, side: number) => { const cut = new Set([a, b]); for (const r of def.rooms) for (const v of h ? [r.rect[0], r.rect[2]] : [r.rect[1], r.rect[3]]) if (v > a + 0.05 && v < b - 0.05) cut.add(v); const s = [...cut].sort((p, q) => p - q); return s.slice(1).map((e, i) => { const m = (s[i] + e) / 2, r = h ? this.roomAt(m, along + side) : this.roomAt(along + side, m); return { a: s[i], b: e, r }; }); };
    const long = looks(l.at, t), end = h ? this.roomAt(x1 + 0.05, l.at) : this.roomAt(l.at, y1 + 0.05), touch = (p: number) => joints.some(j => Math.abs(j[0] - p) < 0.02 || Math.abs(j[1] - p) < 0.02), edge = css(mixc(top, INK, 0.8));
    const paintRoom = (c: Ctx, D: Brush, r: RoomDef | null, width: number, shift: number) => { const name = r ? r.wall ?? 'plain' : w.paint ?? 'plain', p = paints[name]; if (!p) throw new StudioError(`Place "${def.id}": wall "${name}" does not exist. Walls: ${Object.keys(paints).join(', ')}`); c.save(); c.beginPath(); c.rect(0, 0, width, hh); c.clip(); p(c, width, this.wallH, D, r?.color ?? w.outside ?? '#c9b08a', shift); c.restore(); };
    const shadeFace = (c: Ctx, width: number, dark: number) => { if (dark) { c.fillStyle = `rgba(24,12,34,${dark})`; c.fillRect(0, 0, width, hh); } c.fillStyle = linear(c, 0, 0, 0, hh, [[0, 'rgba(255,240,215,0.06)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(16,6,24,0.24)']]); c.fillRect(0, 0, width, hh); };
    this.kit.parts.push({ b: box, s: sheetBox(box), name: 'wall', solids: [{ kind: 0, x: (x0 + x1) / 2, y: (y0 + y1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, cos: 1, sin: 0, z0: 0, z1: hh }], draw: (c, D) => {
      // left-down face
      c.save(); onLeft(c, x0, y1, hh); if (h) for (const q of long) { c.save(); c.translate(q.a - a, 0); paintRoom(c, D, q.r, q.b - q.a, q.a); c.restore(); } else paintRoom(c, D, end, x1 - x0, 0); shadeFace(c, x1 - x0, 0.03); c.restore();
      // right-down face
      c.save(); onRight(c, x1, y1, hh); if (!h) for (const q of long) { c.save(); c.translate(b - q.b, 0); paintRoom(c, D, q.r, q.b - q.a, -q.b); c.restore(); } else paintRoom(c, D, end, y1 - y0, 0); shadeFace(c, y1 - y0, 0.17); c.restore();
      c.save(); onFloor(c, x0, y0, hh); c.fillStyle = top; c.fillRect(0, 0, x1 - x0, y1 - y0); c.restore();
      c.strokeStyle = edge; c.lineCap = 'butt'; c.lineWidth = D.lw(0.026, 1); const L = (p: P3, q: P3) => { trace(c, [flat(...p), flat(...q)], false); c.stroke(); }, skip = (side: number): [number, number][] => { let s: [number, number][] = [[a, b]]; for (const v of meets) if (side > 0 ? v.b > l.at + 0.05 : v.a < l.at - 0.05) s = s.flatMap(([p, q]) => (v.at - t / 2 >= q || v.at + t / 2 <= p ? [[p, q]] : [[p, v.at - t / 2], [v.at + t / 2, q]].filter(([e, f]) => f > e)) as [number, number][]); return s; };
      if (h) { for (const [p, q] of skip(1)) L([p, y1, hh], [q, y1, hh]); for (const [p, q] of skip(-1)) L([p, y0, hh], [q, y0, hh]); L([x0, y0, hh], [x0, y1, hh]); L([x1, y0, hh], [x1, y1, hh]); L([x1, y1, 0], [x1, y1, hh]); L([x0, y1, 0], [x0, y1, hh]); L([x1, y0, 0], [x1, y0, hh]); }
      else { L([x0, y0, hh], [x0, y1, hh]); L([x1, y0, hh], [x1, y1, hh]); if (!touch(y0)) L([x0, y0, hh], [x1, y0, hh]); if (!touch(y1)) { L([x0, y1, hh], [x1, y1, hh]); L([x1, y1, 0], [x1, y1, hh]); L([x0, y1, 0], [x0, y1, hh]); } }
      c.strokeStyle = 'rgba(16,8,18,0.6)'; c.lineWidth = D.lw(0.03, 1); if (h) L([x0, y1, 0], [x1, y1, 0]); else L([x1, y0, 0], [x1, y1, 0]);
      c.save(); onFloor(c, x0, y0, hh); c.strokeStyle = 'rgba(255,252,240,0.6)'; c.lineWidth = D.lw(0.014, 0.7); const e = 0.045; if (h) { c.beginPath(); c.moveTo(e, y1 - y0 - e); c.lineTo(x1 - x0 - e, y1 - y0 - e); c.stroke(); } else { c.beginPath(); c.moveTo(x1 - x0 - e, sill ? 0 : e); c.lineTo(x1 - x0 - e, y1 - y0 - e); c.stroke(); } c.restore();
    } });
  }

  /** Frame, step and glass of an opening. The moving leaf is drawn later, in every picture. */
  private opening(l: Line, p: number, w: number, o: OpeningDef) {
    const k = this.kit, h = l.dir === 'h', x = h ? p : l.at, y = h ? l.at : p, t = this.wallT, H = this.wallH, wood = o.color ?? '#7b4a28', dark = css(shade(wood, 0.72)); k.put('opening', x, y, 0, h ? 0 : 90);
    if (o.kind === 'window') { const z = H * 0.52, hh = H - z; k.put('window', x, y, z, h ? 0 : 90); k.box(0, 0, hh - 0.05, w, t * 0.5, 0.05, { all: wood, solid: false }); for (const s of [-1, 0, 1]) k.box(s * (w / 2 - 0.03), 0, 0, 0.06, t * 0.5, hh - 0.05, { all: wood, solid: false }); k.box(0, 0, 0, w, t * 1.3, 0.05, { all: '#efe6d2', solid: false }); k.free([-w / 2, -0.02, 0.05, w / 2, 0.02, hh - 0.05], (c, _D, P) => { trace(c, [P(-w / 2, 0, 0.05), P(w / 2, 0, 0.05), P(w / 2, 0, hh - 0.05), P(-w / 2, 0, hh - 0.05)]); c.fillStyle = o.lit ? css(o.lit, 0.55) : 'rgba(160,205,235,0.3)'; c.fill(); }); return; }
    k.rug(0, 0, w, t, (c, ww, hh, D) => { D.surface(c, 'wood', dark, ww, hh); });
    if (o.kind !== 'arch' && o.kind !== 'gate') for (const s of [-1, 1]) k.box(s * (w / 2 + 0.035), 0, 0, 0.09, t + 0.07, H + 0.03, { all: wood, edge: 0.7 });
    if (o.kind === 'gate') for (const s of [-1, 1]) { k.box(s * (w / 2 + 0.2), 0, 0, 0.42, 0.42, H + 0.35, { all: (c, a, b, D) => { D.surface(c, 'plaster', '#d9b98a', a, b); }, top: '#efe0c2' }); k.lathe(s * (w / 2 + 0.2), 0, H + 0.35, [[0, 0.2], [0.05, 0.24], [0.16, 0.2], [0.3, 0.03]], { side: '#c98a3a' }); }
    this.doors.push({ id: o.id!, x, y, dir: l.dir, w, kind: o.kind ?? 'door', open: o.open ?? (o.kind === 'arch' ? 1 : 0), swing: o.swing ?? 1, hinge: o.hinge ?? 1, color: wood });
  }
}

/** The moving leaf of a door. k = 0 closed, 1 open. */
export function doorParts(d: Door, k: number, H: number): Part[] {
  if (d.kind === 'arch') return []; const kit = new Kit(), turn = 98 * k, wood = d.color, base = d.dir === 'h' ? 0 : 90;
  const leaf = (side: number, w: number, iron: boolean) => {
    const [hx, hy] = d.dir === 'h' ? [d.x - side * d.w / 2, d.y] : [d.x, d.y + side * d.w / 2], a = base + (side > 0 ? 0 : 180) - turn * side * d.swing; kit.put('leaf', hx, hy, 0, a);
    if (iron) { kit.free([0, -0.04, 0.05, w, 0.04, H + 0.2], (c, D, P) => { c.lineCap = 'round'; c.strokeStyle = '#1b1a20'; const L = (a1: P2, b1: P2, m: number) => { c.lineWidth = D.lw(m, 1); trace(c, [a1, b1], false); c.stroke(); }; for (const z of [0.12, 0.62, H + 0.02]) L(P(0, 0, z), P(w, 0, z), 0.055); const n = Math.round(w / 0.14); for (let i = 0; i <= n; i++) L(P(w * i / n, 0, 0.12), P(w * i / n, 0, H + 0.02 + 0.16 * Math.sin(Math.PI * i / n)), 0.026); c.strokeStyle = 'rgba(255,220,160,0.35)'; for (const z of [0.14, 0.64, H + 0.04]) L(P(0, 0, z), P(w, 0, z), 0.014); c.fillStyle = '#d9a441'; for (let i = 0; i <= n; i += 2) { const [x, y] = P(w * i / n, 0, H + 0.06 + 0.16 * Math.sin(Math.PI * i / n)); c.beginPath(); c.arc(x, y, 0.035, 0, 7); c.fill(); } }); return; }
    const panel = (c: Ctx, ww: number, hh: number, D: Brush) => { D.surface(c, 'wood', wood, ww, hh); for (const [y0, y1] of [[0.12, 0.5], [0.58, 0.92]]) { c.fillStyle = 'rgba(30,12,6,0.32)'; c.fillRect(ww * 0.16, hh * y0, ww * 0.68, hh * (y1 - y0)); c.fillStyle = css(shade(wood, 1.12)); c.fillRect(ww * 0.2, hh * y0 + 0.035, ww * 0.6, hh * (y1 - y0) - 0.06); c.fillStyle = 'rgba(255,230,190,0.25)'; c.fillRect(ww * 0.2, hh * y0 + 0.035, ww * 0.6, 0.02); } c.fillStyle = '#e2b04a'; c.beginPath(); c.arc(ww * 0.9, hh * 0.54, 0.035, 0, 7); c.fill(); };
    kit.box(w / 2, 0, 0.02, w, 0.06, H - 0.02, { all: css(shade(wood, 0.9)), front: panel, back: (c, a1, b1, D) => { c.translate(a1, 0); c.scale(-1, 1); panel(c, a1, b1, D); } });
  };
  if (d.kind === 'double' || d.kind === 'gate') { leaf(1, d.w / 2 - 0.01, d.kind === 'gate'); leaf(-1, d.w / 2 - 0.01, d.kind === 'gate'); } else if (d.kind === 'shutter') { kit.put('leaf', d.x, d.y, 0, base); const h = Math.max(0.12, H * (1 - k)); kit.box(0, 0, H - h, d.w, 0.05, h, { all: '#8d99a6', front: (c, w, hh) => { c.fillStyle = '#8d99a6'; c.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 0.09) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(0, y, w, 0.02); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, y + 0.02, w, 0.018); } } }); }
  else leaf(d.hinge, d.w - 0.02, false);
  return kit.parts;
}

// ------------------------------------------------------------------ walking
const CELL = 0.25;
/** Finds the way from one spot to another: round the furniture and through open doors. The same ways are used to test if a story is possible. */
export class Walk {
  private x0: number; private y0: number; private w: number; private h: number; private full: Uint8Array;
  constructor(board: [number, number, number, number], solids: Solid[], shut: Door[]) {
    this.x0 = board[0]; this.y0 = board[1]; this.w = Math.ceil((board[2] - board[0]) / CELL); this.h = Math.ceil((board[3] - board[1]) / CELL); this.full = new Uint8Array(this.w * this.h); const pad = 0.2;
    for (const s of solids) { if (s.z1 < 0.2 || s.z0 > 1.1) continue; const ex = (s.kind === 0 ? Math.abs(s.cos) * s.hx + Math.abs(s.sin) * s.hy : s.hx) + pad, ey = (s.kind === 0 ? Math.abs(s.sin) * s.hx + Math.abs(s.cos) * s.hy : s.hy) + pad; this.fill(s.x - ex, s.y - ey, s.x + ex, s.y + ey); }
    for (const d of shut) { const a = d.w / 2 + 0.1; if (d.dir === 'h') this.fill(d.x - a, d.y - 0.2, d.x + a, d.y + 0.2); else this.fill(d.x - 0.2, d.y - a, d.x + 0.2, d.y + a); }
  }
  private fill(x0: number, y0: number, x1: number, y1: number) { for (let j = Math.max(0, Math.floor((y0 - this.y0) / CELL)); j <= Math.min(this.h - 1, Math.floor((y1 - this.y0) / CELL)); j++) for (let i = Math.max(0, Math.floor((x0 - this.x0) / CELL)); i <= Math.min(this.w - 1, Math.floor((x1 - this.x0) / CELL)); i++) { const cx = this.x0 + (i + 0.5) * CELL, cy = this.y0 + (j + 0.5) * CELL; if (cx > x0 && cx < x1 && cy > y0 && cy < y1) this.full[j * this.w + i] = 1; } }
  private free(p: P2): number { const i0 = clamp(Math.floor((p[0] - this.x0) / CELL), 0, this.w - 1), j0 = clamp(Math.floor((p[1] - this.y0) / CELL), 0, this.h - 1); for (let r = 0; r < 14; r++) { let best = -1, low = 1e9; for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || i < 0 || j < 0 || i >= this.w || j >= this.h || this.full[j * this.w + i]) continue; const d = Math.hypot(i - i0, j - j0); if (d < low) { low = d; best = j * this.w + i; } } if (best >= 0) return best; } return -1; }
  private clear(a: P2, b: P2) { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / (CELL * 0.4)); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; if (this.full[Math.floor((y - this.y0) / CELL) * this.w + Math.floor((x - this.x0) / CELL)]) return false; } return true; }
  /** Is there room for a person? */
  isFree(x: number, y: number) { const i = Math.floor((x - this.x0) / CELL), j = Math.floor((y - this.y0) / CELL); return i >= 0 && j >= 0 && i < this.w && j < this.h && !this.full[j * this.w + i]; }
  /** The way, or null when a closed door or a wall makes it impossible. */
  path(a: P2, b: P2): P2[] | null {
    const s = this.free(a), g = this.free(b), { w, h, full } = this; if (s < 0 || g < 0) return null; const cost = new Float32Array(w * h).fill(1e9), from = new Int32Array(w * h).fill(-1), gx = g % w, gy = Math.floor(g / w), heap: [number, number][] = [[0, s]]; cost[s] = 0;
    const push = (v: [number, number]) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const q of [2 * i + 1, 2 * i + 2]) if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    const guess = (q: number) => Math.hypot(q % w - gx, Math.floor(q / w) - gy);
    while (heap.length) { const [f, q] = pop(); if (q === g) break; if (f > cost[q] + guess(q) + 1e-3) continue; const x = q % w, y = Math.floor(q / w); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const n = ny * w + nx; if (full[n] || (dx && dy && (full[y * w + nx] || full[ny * w + x]))) continue; const c = cost[q] + (dx && dy ? Math.SQRT2 : 1); if (c < cost[n] - 1e-6) { cost[n] = c; from[n] = q; push([c + guess(n), n]); } } }
    if (cost[g] > 1e8) return null; const cells: P2[] = []; for (let q = g; q >= 0; q = from[q]) cells.push([this.x0 + (q % w + 0.5) * CELL, this.y0 + (Math.floor(q / w) + 0.5) * CELL]); cells.reverse();
    const out: P2[] = [a]; let i = 0; if (Math.hypot(cells[0][0] - a[0], cells[0][1] - a[1]) > CELL * 1.5) out.push(cells[0]); while (i < cells.length - 1) { let j = cells.length - 1; while (j > i + 1 && !this.clear(cells[i], cells[j])) j--; i = j; out.push(cells[i]); } out[out.length - 1] = Math.hypot(cells[cells.length - 1][0] - b[0], cells[cells.length - 1][1] - b[1]) > CELL * 1.5 ? out[out.length - 1] : b; if (out[out.length - 1] !== b) out.push(b); return out;
  }
}
export const pathLength = (p: P2[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
