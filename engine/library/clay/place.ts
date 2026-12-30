// A place of the clay world: rooms with real walls, holes for doors and windows, floors, beams, things, lamps, and the ways people can walk.
// Plan: x to the right, z to the front. "n" is the back, "s" the front, "e" the right side, "w" the left side.
import { StudioError, clamp, didYouMean, lerp, rng, smooth } from '../../src/util.ts';
import { Walk, type Door as MapDoor } from '../map/world.ts';
import type { P2 } from '../map/iso.ts';
import { col, join, move, mul, noise3, normals, place, turnY, turnX, net, type Mat, type Mesh, type V3 } from './shape.ts';
import { Kit, stuff, type LampDef, type Mark, type Seat, type Solid, type Thing3 } from './kit.ts';

export interface Finish { surface?: string; color?: string; low?: { color: string; h?: number } }
export interface RoomDef { id: string; name?: string; rect: [number, number, number, number]; h?: number; floor?: Finish; wall?: Finish; out?: Finish; ceiling?: (Finish & { beams?: number; wood?: string }) | false; sides?: string }
export interface WallDef { from: P2; to: P2; h?: number; wall?: Finish; out?: Finish }
export interface OpeningDef { id: string; at: P2; w?: number; h?: number; sill?: number; kind?: 'door' | 'double' | 'arch' | 'window' | 'gate'; open?: number; hinge?: 1 | -1; swing?: 1 | -1; color?: string; stuff?: string; bars?: boolean; chain?: boolean }
export interface ThingDef { do: string; at: P2; face?: string | number; y?: number; id?: string; scale?: number; group?: string; repeat?: { n: number; step: P2; turn?: number }; [option: string]: unknown }
export interface SpotDef { at: P2; face?: string | number; y?: number }
export interface PlaceDef {
  id?: string; name: string; note?: string; size: [number, number, number, number]; indoor?: boolean; ground?: Finish & { bumps?: number; far?: number; farY?: number }; rooms?: RoomDef[]; walls?: WallDef[]; openings?: OpeningDef[]; things?: ThingDef[]; lamps?: (LampDef & { id: string })[]; spots?: Record<string, SpotDef | P2>;
  sounds?: (string | { name: string; at?: P2; gain?: number })[]; life?: string[]; light?: { inside?: number; from?: string | number }; look?: string;                                        // inside = how much of the light outside comes into the rooms (1 = normal), from = the side where sun and moon stand: n, ne, e .. or degrees
}
export interface Part { ink?: boolean; group?: string; inst?: number; mesh: Mesh; kind: 'wall' | 'ceiling' | 'ground' | 'thing' | 'frame'; wall?: { dir: 'h' | 'v'; c: number; a: number; b: number; h: number }; room?: string; id?: string }
export interface Door extends OpeningDef { dir: 'h' | 'v'; w: number; h: number; sill: number; kind: 'door' | 'double' | 'arch' | 'window' | 'gate'; open: number; hinge: 1 | -1; swing: 1 | -1; t: number }
export const FACE: Record<string, number> = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
export const faceOf = (f: string | number | undefined, d = 0) => (typeof f === 'number' ? f * Math.PI / 180 : f === undefined ? d : FACE[f] ?? d);
const T = 0.2;                                                                              // how thick a wall is

/** A net between two lists of steps, with the corners of holes in it. */
function steps(a: number, b: number, cuts: number[], step: number): number[] { const q = [a, b, ...cuts.filter(c => c > a + 0.002 && c < b - 0.002)].sort((x, y) => x - y), o: number[] = []; for (let i = 0; i < q.length - 1; i++) { if (q[i + 1] - q[i] < 1e-4) { o.push(q[i]); continue; } const n = Math.max(1, Math.round((q[i + 1] - q[i]) / step)); for (let j = 0; j < n; j++) o.push(lerp(q[i], q[i + 1], j / n)); } o.push(b); return o; }
const uneven = (x: number, y: number, z: number, k: number) => k * (noise3(x * 1.7, y * 1.7, z * 1.7 + 3) + 0.4 * noise3(x * 5.1, y * 5.1, z * 5.1));
/** One side of a wall with holes. The points of both sides of a corner move the same way, so nothing gapes. */
export function wallSide(dir: 'h' | 'v', c: number, a: number, b: number, h: number, side: 1 | -1, holes: Door[], f: Finish): Mesh {
  const low = f.low, lh = low?.h ?? 1.05, xs = steps(a, b, holes.flatMap(o => [mid(o) - o.w / 2, mid(o) + o.w / 2]), 0.28), ys = steps(0, h, [...holes.flatMap(o => [o.sill, o.sill + o.h]), ...(low ? [lh - 0.0015, lh + 0.0015] : [])], 0.28), nx = xs.length, ny = ys.length, p = new Float32Array(nx * ny * 3), cc = new Float32Array(nx * ny * 3), idx: number[] = [], main = col(f.color ?? '#ffffff'), dark = low ? col(low.color) : main;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = xs[i], y = ys[j], X = dir === 'h' ? u : c, Z = dir === 'h' ? c : u, d = side * (T / 2) + uneven(X, y, Z, 0.011), k = (j * nx + i) * 3; p[k] = dir === 'h' ? u : c + d; p[k + 1] = y; p[k + 2] = dir === 'h' ? c + d : u; const q = low && y < lh ? dark : main; cc[k] = q[0]; cc[k + 1] = q[1]; cc[k + 2] = q[2]; }
  const out = (dir === 'h') === (side > 0); for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2; if (holes.some(o => Math.abs(x - mid(o)) < o.w / 2 && y > o.sill && y < o.sill + o.h)) continue; const q = j * nx + i, r = q + 1, s = q + nx, t = s + 1; if (out) idx.push(q, r, t, q, t, s); else idx.push(q, t, r, q, s, t); }
  return { ...normals({ p, n: new Float32Array(p.length), c: cc, uv: null, r: null, i: new Uint32Array(idx), mat: stuff(f.surface ?? 'plaster-white') }, false), r: p };
}
const mid = (o: { dir: string; at: P2 }) => (o.dir === 'h' ? o.at[0] : o.at[1]);
/** The inner sides of a hole, the top and the ends of a wall. */
export function wallRims(k: Kit, dir: 'h' | 'v', c: number, a: number, b: number, h: number, holes: Door[], f: Finish, ends: [boolean, boolean]) {
  const m = f.surface ?? 'plaster-white', q = (u: number, y: number, d: number): V3 => { const X = dir === 'h' ? u : c, Z = dir === 'h' ? c : u, e = d * T / 2 + uneven(X, y, Z, 0.011) * 1; return dir === 'h' ? [u, y, c + e] : [c + e, y, u]; };
  const strip = (l: [number, number][], flip: boolean, color = f.color ?? '#ffffff') => { const n = l.length - 1; k.net(1, n, (u, v) => { const [x, y] = l[Math.round(u * n)]; return q(x, y, (v ? 1 : -1) * (flip === (dir === 'h') ? 1 : -1)); }, m, color); }, line = (a0: number, b0: number) => steps(a0, b0, [], 0.28);
  for (const o of holes) { const x0 = mid(o) - o.w / 2, x1 = mid(o) + o.w / 2, y0 = o.sill, y1 = o.sill + o.h, low = f.low, lowC = (y: number) => (low && y < (low.h ?? 1.05) ? low.color : f.color ?? '#ffffff'); void lowC; strip(line(y0, y1).map(y => [x0, y]), true, y1 < (low?.h ?? 0) ? low!.color : f.color); strip(line(y0, y1).map(y => [x1, y]), false, f.color); strip(line(x0, x1).map(x => [x, y1]), true); if (y0 > 0.02) strip(line(x0, x1).map(x => [x, y0]), false); }
  strip(line(a, b).map(x => [x, h]), false); if (ends[0]) strip(line(0, h).map(y => [a, y]), false); if (ends[1]) strip(line(0, h).map(y => [b, y]), true);
}

// ------------------------------------------------------------------ doors, windows, gates
const DOOR = 0.045;
/** One wing: the hinge stands at 0, the wing goes to +x, its front looks to +z. */
function wing(k: Kit, w: number, h: number, o: Door, side: 1 | -1) {
  const m = o.stuff ?? 'boards', c = o.color ?? '#ffffff';
  if (o.kind === 'gate') { const iron = o.color ?? '#3a3634', n = Math.round(w / 0.115); k.block(w, 0.04, 0.03, 'iron', iron, { x: w / 2, y: 0.08 }).block(w, 0.04, 0.03, 'iron', iron, { x: w / 2, y: h * 0.52 }).block(w, 0.04, 0.03, 'iron', iron, { x: w / 2, y: h - 0.16 }); for (let i = 0; i <= n; i++) { const x = 0.02 + (w - 0.04) * i / n; k.tube([[x, 0.04, 0], [x, h - 0.1, 0]], i === 0 || i === n ? 0.02 : 0.009, 'iron', iron, 7); k.lathe([[0.014, 0], [0.018, 0.02], [0.003, 0.08]], 'iron', iron, { x, y: h - 0.11, seg: 8 }); } return; }
  const n = Math.max(2, Math.round(w / 0.19)); for (let i = 0; i < n; i++) { const pw = w / n, j = noise3(i * 3.1 + side, w * 7, 2); k.block(pw - 0.006, h - 0.012 - Math.abs(j) * 0.012, DOOR, m, c, { x: pw * (i + 0.5), y: 0.006, z: j * 0.002, round: 0.008, seed: i + side * 9, fine: 0.25 }); }
  if (o.kind === 'window') { k.block(w * 0.92, 0.06, 0.02, m, c, { x: w / 2, y: h * 0.2, z: 0.03 }).block(w * 0.92, 0.06, 0.02, m, c, { x: w / 2, y: h * 0.74, z: 0.03 }); return; }
  for (const [y, z] of [[0.16, 0.035], [0.5, 0.035], [0.84, 0.035]] as const) { k.block(w * 0.95, 0.09, 0.028, m, c, { x: w / 2, y: h * y - 0.045, z }); for (let i = 0; i < n; i++) k.ball(w / n * (i + 0.5), h * y, z + 0.016, 0.013, 'iron', '#4a423c', 1, 9); }
  // ring to pull, on both sides
  for (const z of [0.04, -0.035]) { const x = w - 0.09, y = h * 0.5 - 0.09; k.ball(x, y + 0.045, z, 0.016, 'iron', '#5a4c3c', 1, 9); k.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.2832; return [x + Math.sin(a) * 0.036, y + Math.cos(a) * 0.036, z * 1.25] as V3; }), 0.0055, 'iron', '#5a4c3c', 6, true); }
}
const wings = new Map<string, Mesh[]>();
/** The moving part of a door for one opening angle (0 closed .. 1 wide open). */
export function doorMeshes(o: Door, open: number): Mesh[] {
  if (o.kind === 'arch') return []; const two = o.kind === 'double' || (o.kind === 'window' && o.w > 0.55) || (o.kind === 'gate' && o.w > 1.3), w = two ? o.w / 2 : o.w, key = JSON.stringify([o.kind, w, o.h, o.color, o.stuff]), get = (s: 1 | -1) => { const q = `${key}|${s}`; let m = wings.get(q); if (!m) { const k = new Kit(); wing(k, w - 0.012, o.h - 0.012, o, s); m = byStuff(k.list); wings.set(q, m); } return m; };
  const base = mul(move(o.at[0], o.sill + 0.006, o.at[1]), turnY(o.dir === 'h' ? 0 : -Math.PI / 2)), out: Mesh[] = [], a = clamp(open) * (o.kind === 'window' ? 1.9 : 1.62) * o.swing;
  const put = (s: 1 | -1) => { const M = mul(base, mul(move(-s * o.w / 2, 0, o.kind === 'window' ? T * 0.3 * o.swing : 0), mul(turnY(s > 0 ? -a : Math.PI + a), move(0.006, 0, 0)))); for (const m of get(s)) out.push(place(m, M)); };
  if (two) { put(1); put(-1); } else put(o.hinge); return out;
}
/** Joins meshes of the same stuff, so that fewer pieces have to be drawn. */
export function byStuff(list: Mesh[]): Mesh[] { const q = new Map<Mat, Mesh[]>(); for (const m of list) { const l = q.get(m.mat); if (l) l.push(m); else q.set(m.mat, [m]); } return [...q.values()].map(l => (l.length > 1 ? join(l) : l[0])); }
/** The wooden frame, the threshold, iron bars and the chain with its lock. They do not move. */
export function frame(k: Kit, o: Door) {
  k.at(o.at[0], o.sill, o.at[1], q => {
    const m = o.stuff ?? 'boards', c = o.color ?? '#ffffff', b = o.kind === 'window' ? 0.06 : 0.085, d = T + 0.05; if (o.kind === 'arch') return;
    if (o.kind === 'gate') { for (const s of [-1, 1]) q.block(0.3, o.h + 0.25, 0.3, 'brick', '#e8dcd0', { x: s * (o.w / 2 + 0.15), round: 0.02 }).block(0.36, 0.08, 0.36, 'stone', '#8a8478', { x: s * (o.w / 2 + 0.15), y: o.h + 0.25 }); return; }
    for (const s of [-1, 1]) q.block(b, o.h + b, d, m, c, { x: s * (o.w / 2 + b / 2 - 0.02), y: 0, fine: 0.3 }); q.block(o.w + b * 2.6, b * 1.1, d + 0.02, m, c, { y: o.h - 0.02 }); if (o.kind !== 'window') q.block(o.w + b, 0.045, d + 0.03, 'wood', '#b8a28c', { y: -0.006 }); else q.block(o.w + b * 2.4, 0.05, d + 0.09, 'stone', '#9a9284', { y: -0.034 });
    if (o.kind === 'window' && o.bars !== false) { const n = Math.max(3, Math.round(o.w / 0.12)); for (let i = 1; i < n; i++) q.tube([[-o.w / 2 + o.w * i / n, 0, -T * 0.12 * o.swing], [-o.w / 2 + o.w * i / n, o.h, -T * 0.12 * o.swing]], 0.0085, 'iron', '#4a3f38', 7); q.block(o.w, 0.03, 0.014, 'iron', '#4a3f38', { y: o.h * 0.5, z: -T * 0.12 * o.swing }); }
  }, o.dir === 'h' ? 0 : -90);
}
/** An old chain over a closed door, with a lock. Hangs in front (+1) or behind (-1). */
export function chain(k: Kit, o: { y?: number; w?: number; lock?: boolean }) {
  const y = o.y ?? 1.35, w = o.w ?? 0.2, iron = '#6a5a4a', n = 9, link = (x: number, yy: number, z: number, a: number, flat: boolean) => k.at(x, yy, z, q => q.tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12 * 6.2832; return [Math.cos(t) * 0.0215, Math.sin(t) * 0.012, 0] as V3; }), 0.0044, 'iron', iron, 6, true), 0, flat ? 78 : 8, a);
  k.block(0.05, 0.09, 0.012, 'iron', iron, { x: -w / 2 - 0.02, y: y - 0.045 }).block(0.05, 0.09, 0.012, 'iron', iron, { x: w / 2 + 0.02, y: y - 0.045 }); for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, x = t * w / 2; link(x, y - 0.05 * (1 - t * t), 0.02, Math.atan(t * 0.1 / (w / 2)) * 57 * 1, i % 2 === 1); }
  if (o.lock !== false) k.at(0.0, y - 0.128, 0.026, q => { q.block(0.066, 0.062, 0.026, 'brass', '#a8813c', { round: 0.011 }).tube(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [Math.cos(a) * 0.0205, 0.058 + Math.sin(a) * 0.027, 0] as V3; }), 0.0052, 'steel', '#8a8478', 7); q.lathe([[0, 0], [0.0062, 0], [0.0062, 0.003], [0, 0.003]], 'black', '#0a0806', { soft: 0, seg: 10 }); q.ball(0, 0.032, 0.0125, 0.0062, 'black', '#0a0806', 1, 9).block(0.0045, 0.014, 0.002, 'black', '#0a0806', { y: 0.017, z: 0.013 }); });
}

// ------------------------------------------------------------------ the whole place
export class Place {
  private static n = 0; readonly uid = ++Place.n;
  readonly def: PlaceDef; readonly id: string; parts: Part[] = []; doors: Door[] = []; flames: { at: V3; s: number; group: string; steam?: boolean }[] = []; lamps: (LampDef & { id: string })[] = []; seats: Seat[] = []; solids: Solid[] = []; marks: Record<string, Mark> = {}; private count = 0; private walks = new Map<string, Walk>(); private pieces: Record<string, Thing3>;
  constructor(id: string, def: PlaceDef, pieces: Record<string, Thing3>) {
    this.id = id; this.def = def; this.pieces = pieces; const lines = new Map<string, { dir: 'h' | 'v'; c: number; list: { a: number; b: number; h: number }[] }>(), add = (dir: 'h' | 'v', c: number, a: number, b: number, h: number) => { const key = `${dir}${c.toFixed(2)}`, l = lines.get(key) ?? { dir, c, list: [] }; l.list.push({ a: Math.min(a, b), b: Math.max(a, b), h }); lines.set(key, l); };
    for (const r of def.rooms ?? []) { const [x0, z0, x1, z1] = r.rect, s = r.sides ?? 'nesw', h = r.h ?? 2.7; if (s.includes('n')) add('h', z0, x0, x1, h); if (s.includes('s')) add('h', z1, x0, x1, h); if (s.includes('w')) add('v', x0, z0, z1, h); if (s.includes('e')) add('v', x1, z0, z1, h); }
    for (const w of def.walls ?? []) { const flat = Math.abs(w.from[1] - w.to[1]) < 0.01; if (flat) add('h', w.from[1], w.from[0], w.to[0], w.h ?? 2.2); else add('v', w.from[0], w.from[1], w.to[1], w.h ?? 2.2); }
    for (const o of def.openings ?? []) { const dir = (['h', 'v'] as const).find(d => [...lines.values()].some(l => l.dir === d && Math.abs((d === 'h' ? o.at[1] : o.at[0]) - l.c) < 0.12 && l.list.some(q => mid({ dir: d, at: o.at }) > q.a && mid({ dir: d, at: o.at }) < q.b))); if (!dir) throw new StudioError(`Place "${id}": the opening "${o.id}" is not in a wall.`); const kind = o.kind ?? 'door', win = kind === 'window'; this.doors.push({ ...o, dir, kind, w: o.w ?? (kind === 'double' ? 1.3 : kind === 'gate' ? 1.8 : win ? 0.8 : 0.9), h: o.h ?? (win ? 1 : kind === 'gate' ? 1.7 : 2), sill: o.sill ?? (win ? 0.95 : 0), open: o.open ?? (kind === 'arch' ? 1 : 0), hinge: o.hinge ?? 1, swing: o.swing ?? 1, t: T }); }
    // ---- walls: split where rooms change, so that every side gets the paint of its room
    for (const l of lines.values()) {
      const cuts = [...new Set(l.list.flatMap(q => [q.a, q.b]).map(v => +v.toFixed(3)))].sort((x, y) => x - y); for (let i = 0; i < cuts.length - 1; i++) {
        const a = cuts[i], b = cuts[i + 1], over = l.list.filter(q => q.a < b - 0.01 && q.b > a + 0.01); if (!over.length) continue; const h = Math.max(...over.map(q => q.h)), m = (a + b) / 2, holes = this.doors.filter(o => o.dir === l.dir && Math.abs((l.dir === 'h' ? o.at[1] : o.at[0]) - l.c) < 0.12 && mid(o) > a && mid(o) < b), info = { dir: l.dir, c: l.c, a, b, h };
        const near = (s: 1 | -1) => (l.dir === 'h' ? this.roomAt(m, l.c + s * 0.3) : this.roomAt(l.c + s * 0.3, m)), loose = (def.walls ?? []).find(w => (l.dir === 'h' ? Math.abs(w.from[1] - l.c) < 0.02 && Math.abs(w.to[1] - l.c) < 0.02 : Math.abs(w.from[0] - l.c) < 0.02 && Math.abs(w.to[0] - l.c) < 0.02)), other = (s: 1 | -1) => near(-s as 1 | -1)?.out ?? loose?.out ?? loose?.wall ?? { surface: 'plaster-white' }, finish = (s: 1 | -1): Finish => near(s)?.wall ?? (near(-s as 1 | -1) ? other(s) : s > 0 ? loose?.wall ?? other(s) : other(s));
        for (const s of [1, -1] as const) this.parts.push({ mesh: wallSide(l.dir, l.c, a, b, h, s, holes, finish(s)), kind: 'wall', wall: info }); const k = new Kit(); wallRims(k, l.dir, l.c, a, b, h, holes, finish(1), [i === 0, i === cuts.length - 2]); for (const g of byStuff(k.list)) this.parts.push({ mesh: g, kind: 'wall', wall: info });
        let from = a; for (const o of [...holes].filter(q => q.sill < 0.3).sort((p, q) => mid(p) - mid(q))) { this.stop(l.dir, l.c, from, mid(o) - o.w / 2, h); from = mid(o) + o.w / 2; } this.stop(l.dir, l.c, from, b, h);
        for (const o of holes) { const f = new Kit(); frame(f, o); if (o.chain) f.at(o.at[0], 0, o.at[1], q => q.at(0, 0, o.swing * -0.055, w => chain(w, { w: 0.2 }), o.swing > 0 ? 180 : 0), o.dir === 'h' ? 0 : -90); for (const g of byStuff(f.list)) this.parts.push({ mesh: g, kind: 'wall', wall: info, id: o.id }); }
      }
    }
    // ---- ground, floors, beams
    const [X0, Z0, X1, Z1] = def.size; if (def.ground) this.parts.push({ mesh: this.under(this.floor(X0, Z0, X1, Z1, def.ground, def.ground.bumps ?? 0.03, 0.3, -0.012)), kind: 'ground' });
    // the land goes on behind the place, so that there is never an edge of the world
    { const f = def.ground?.far ?? (def.indoor ? 0 : 20); if (def.ground && f > 0) this.parts.push({ mesh: this.floor(X0 - f, Z0 - f, X1 + f, Z1 + Math.min(f, 6), def.ground, 0.08, 2.2, def.ground.farY ?? -0.16), kind: 'ground' }); }
    for (const r of def.rooms ?? []) { const [x0, z0, x1, z1] = r.rect, h = r.h ?? 2.7; if (r.floor !== undefined || !def.ground) this.parts.push({ mesh: this.floor(x0, z0, x1, z1, r.floor ?? { surface: 'mud' }, 0.006, 0.35, 0), kind: 'ground', room: r.id }); if (r.ceiling === false) continue; const f = r.ceiling ?? {}, k = new Kit(), wide = x1 - x0 > z1 - z0, L = wide ? z1 - z0 : x1 - x0, W = wide ? x1 - x0 : z1 - z0, n = Math.max(2, Math.round(W / (f.beams ?? 0.62))); k.at((x0 + x1) / 2, h, (z0 + z1) / 2, q => { q.block(W + 0.1, 0.05, L + 0.1, f.surface ?? 'boards', f.color ?? '#b7a48f', { fine: 0.6, dent: 0.004 }); for (let i = 0; i < n; i++) q.block(0.09, 0.11, L + 0.04, f.wood ? 'paint-wood' : 'wood', f.wood ?? '#a58d76', { x: -W / 2 + W * (i + 0.5) / n, y: -0.11, z: 0, fine: 0.5, seed: i }); }, wide ? 0 : 90); for (const g of byStuff(k.list)) this.parts.push({ mesh: g, kind: 'ceiling', room: r.id }); }
    // ---- things and lamps
    for (const t of def.things ?? []) this.put(t); for (const l of def.lamps ?? []) this.lamps.push(l);
  }
  private stop(dir: 'h' | 'v', c: number, a: number, b: number, h: number) { if (b - a > 0.02) this.solids.push(dir === 'h' ? { x0: a, x1: b, z0: c - T / 2, z1: c + T / 2, h } : { x0: c - T / 2, x1: c + T / 2, z0: a, z1: b, h }); }
  /** The ground outside lies lower where a room is, so that it never comes through the floor. */
  private under(m: Mesh): Mesh { const p = m.p; for (let i = 0; i < p.length; i += 3) if (p[i + 1] > -0.11 && this.roomAt(p[i], p[i + 2])) p[i + 1] = -0.11; return m; }
  private floor(x0: number, z0: number, x1: number, z1: number, f: Finish, bump: number, step: number, y: number): Mesh { const nx = Math.min(160, Math.round((x1 - x0) / step)), nz = Math.min(160, Math.round((z1 - z0) / step)), m = net(nz, nx, (u, v) => { const x = lerp(x0, x1, u), z = lerp(z1, z0, v); return [x, y + bump * (noise3(x * 0.9, 4, z * 0.9) + 0.4 * noise3(x * 2.7, 1, z * 2.7)), z]; }, stuff(f.surface ?? 'mud'), f.color ?? '#ffffff'); m.r = m.p; return m; }
  /** Puts one thing of the box into the place. */
  put(t: ThingDef) {
    const p = this.pieces[t.do]; if (!p) throw new StudioError(`Place "${this.id}": the thing "${t.do}" does not exist.${didYouMean(t.do, Object.keys(this.pieces))} Things: ${Object.keys(this.pieces).join(', ')}`); const n = t.repeat?.n ?? 1, turn = faceOf(t.face) * 180 / Math.PI;
    for (let i = 0; i < n; i++) { const k = new Kit(), x = t.at[0] + (t.repeat?.step[0] ?? 0) * i, z = t.at[1] + (t.repeat?.step[1] ?? 0) * i, name = t.id ?? t.do; k.at(x, t.y ?? 0, z, q => p.build(q, { ...t, seed: `${this.id}|${t.do}|${x}|${z}` }), turn + (t.repeat?.turn ?? 0) * i, 0, 0, t.scale ?? 1); this.count++; for (const m of byStuff(k.list)) this.parts.push({ mesh: m, kind: 'thing', id: name, group: t.group ?? name, inst: this.count, ...(p.ink ? { ink: true } : {}) }); this.flames.push(...k.flames.map(f => ({ ...f, group: t.group ?? name }))); this.seats.push(...k.seats); for (const m of k.marks) this.marks[`${name}.${m.name}`] ??= m; if (!t.y || t.y < 0.3) this.solids.push(...k.solids); k.lamps.forEach((l, j) => this.lamps.push({ ...l, id: `${name}${n > 1 ? i + 1 : ''}${j ? `-${j + 1}` : ''}`, group: t.group ?? l.group ?? name })); }
  }
  roomAt(x: number, z: number): RoomDef | null { for (const r of this.def.rooms ?? []) if (x > r.rect[0] && x < r.rect[2] && z > r.rect[1] && z < r.rect[3]) return r; return null; }
  spot(name: string | P2): SpotDef {
    if (Array.isArray(name)) return { at: name }; const m = this.marks[name]; if (m) return { at: [m.at[0] + Math.sin(m.yaw) * 1.25, m.at[2] + Math.cos(m.yaw) * 1.25], face: ((m.yaw + Math.PI) * 180 / Math.PI) % 360 }; const s = this.def.spots?.[name]; if (s) return Array.isArray(s) ? { at: s } : s; const r = this.def.rooms?.find(q => q.id === name); if (r) return { at: [(r.rect[0] + r.rect[2]) / 2, (r.rect[1] + r.rect[3]) / 2] }; const d = this.doors.find(q => q.id === name); if (d) return { at: d.at }; const t = (this.def.things ?? []).find(q => q.id === name) ?? (this.def.things ?? []).find(q => q.do === name); if (t) return { at: t.at, y: t.y };
    const all = [...Object.keys(this.def.spots ?? {}), ...(this.def.rooms ?? []).map(q => q.id), ...this.doors.map(q => q.id), ...new Set((this.def.things ?? []).map(q => q.id ?? q.do)), ...Object.keys(this.marks)]; throw new StudioError(`Place "${this.id}" has no spot "${name}".${didYouMean(name, all)} Spots: ${all.join(', ')}`);
  }
  /** Ways for one set of open doors (more than 0.1 = open). */
  walk(open: Record<string, number>): Walk { const shut = this.doors.filter(d => d.kind !== 'arch' && d.kind !== 'window' && (open[d.id] ?? d.open) <= 0.1), key = shut.map(d => d.id).join(); let w = this.walks.get(key); if (!w) { const [x0, z0, x1, z1] = this.def.size; w = new Walk([x0, z0, x1, z1], this.solids.map(s => ({ kind: 1, x: (s.x0 + s.x1) / 2, y: (s.z0 + s.z1) / 2, hx: (s.x1 - s.x0) / 2, hy: (s.z1 - s.z0) / 2, z0: 0, z1: s.h, cos: 1, sin: 0 })) as unknown as ConstructorParameters<typeof Walk>[1], shut.map(d => ({ id: d.id, x: d.at[0], y: d.at[1], dir: d.dir, w: d.w })) as unknown as MapDoor[]); this.walks.set(key, w); } return w; }
}
export { rng, smooth, turnX };
