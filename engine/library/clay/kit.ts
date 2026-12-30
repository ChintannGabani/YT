// The workbench: every thing of the clay world is put together here from blocks, turned shapes, tubes and sheets, in metres.
// A thing stands at 0, 0, 0 and looks to the front (z +). x = its left side as seen from itself, y = up.
import { ball, block, col, curve, dent, ident, join, lathe, mul, net, noise3, normals, place, sheet, spin, tube, turnX, turnY, turnZ, move, size, unit, sub, len, type M34, type Mat, type Mesh, type V3 } from './shape.ts';
import { Sculpt } from './sculpt.ts';

/** The stuff things are made of. */
export const STUFF = {
  lime: { id: 'lime', tex: 'lime', rough: 0.9, spec: 0.015 }, oxide: { id: 'oxide', tex: 'oxide', rough: 0.4, spec: 0.07 }, 'paint-wood': { id: 'paint-wood', tex: 'paint-wood', rough: 0.55, spec: 0.05, wrap: 0.05 }, pavers: { id: 'pavers', tex: 'pavers', rough: 0.88, spec: 0.02 }, 'light-tiles': { id: 'light-tiles', tex: 'light-tiles', rough: 0.3, spec: 0.1 }, 'check-tiles': { id: 'check-tiles', tex: 'check-tiles', rough: 0.28, spec: 0.11 }, gloss: { id: 'gloss', rough: 0.3, spec: 0.16, wrap: 0.05 }, matt: { id: 'matt', rough: 0.9, spec: 0.01, wrap: 0.12 },      // clean stuff for bright channels
  clay: { id: 'clay', clay: 0.6, rough: 0.6, spec: 0.04, wrap: 0.2 }, wood: { id: 'wood', tex: 'wood', clay: 0.12, rough: 0.68, spec: 0.03, wrap: 0.08 }, boards: { id: 'boards', tex: 'boards', clay: 0.1, rough: 0.75, spec: 0.025, wrap: 0.08 }, 'boards-blue': { id: 'boards-blue', tex: 'boards-blue', clay: 0.1, rough: 0.7, spec: 0.03, wrap: 0.08 }, 'boards-green': { id: 'boards-green', tex: 'boards-green', clay: 0.1, rough: 0.7, spec: 0.03, wrap: 0.08 },
  iron: { id: 'iron', clay: 0.22, rough: 0.42, spec: 0.16, wrap: 0.03 }, brass: { id: 'brass', clay: 0.16, rough: 0.26, spec: 0.32, wrap: 0.03 }, steel: { id: 'steel', clay: 0.08, rough: 0.2, spec: 0.4, wrap: 0.02 }, cloth: { id: 'cloth', tex: 'cotton', clay: 0.16, rough: 0.92, spec: 0.01, wrap: 0.18, fuzz: 0.12 }, wool: { id: 'wool', tex: 'wool', rough: 0.95, spec: 0.01, wrap: 0.22, fuzz: 0.5 }, checks: { id: 'checks', tex: 'checks', clay: 0.12, rough: 0.92, spec: 0.01, wrap: 0.18, fuzz: 0.12 }, flowers: { id: 'flowers', tex: 'flowers', clay: 0.12, rough: 0.92, spec: 0.01, wrap: 0.18, fuzz: 0.12 }, stripes: { id: 'stripes', tex: 'stripes', clay: 0.12, rough: 0.92, spec: 0.01, wrap: 0.18, fuzz: 0.12 },
  leaf: { id: 'leaf', clay: 0.4, rough: 0.7, spec: 0.03, wrap: 0.3, two: true }, paper: { id: 'paper', clay: 0.1, rough: 0.95, spec: 0, wrap: 0.15, two: true }, black: { id: 'black', rough: 1, spec: 0 }, glass: { id: 'glass', kind: 'glass', rough: 0.06, spec: 0.5, noShadow: true }, mud: { id: 'mud', tex: 'mud', clay: 0.3, rough: 0.95, spec: 0.005 }, 'mud-floor': { id: 'mud-floor', tex: 'mud-floor', clay: 0.2, rough: 0.92, spec: 0.008 }, 'brick-floor': { id: 'brick-floor', tex: 'brick-floor', rough: 0.88, spec: 0.015 }, cobble: { id: 'cobble', tex: 'cobble', rough: 0.85, spec: 0.02 }, 'floor-tiles': { id: 'floor-tiles', tex: 'tiles', rough: 0.7, spec: 0.03 }, 'floor-chess': { id: 'floor-chess', tex: 'chess', rough: 0.4, spec: 0.09 }, grass: { id: 'grass', tex: 'grass', rough: 0.95, spec: 0.005 }, brick: { id: 'brick', tex: 'brick', clay: 0.2, rough: 0.9, spec: 0.01 }, stone: { id: 'stone', clay: 0.8, rough: 0.85, spec: 0.02 }, bark: { id: 'bark', clay: 1, rough: 0.92, spec: 0.01 }, tiles: { id: 'tiles', clay: 0.6, rough: 0.8, spec: 0.02 },
  'plaster-blue': { id: 'plaster-blue', tex: 'plaster-blue', rough: 0.88, spec: 0.02 }, 'plaster-green': { id: 'plaster-green', tex: 'plaster-green', rough: 0.88, spec: 0.02 }, 'plaster-white': { id: 'plaster-white', tex: 'plaster-white', rough: 0.9, spec: 0.015 }, 'plaster-pink': { id: 'plaster-pink', tex: 'plaster-pink', rough: 0.88, spec: 0.02 }, 'plaster-mud': { id: 'plaster-mud', tex: 'plaster-mud', rough: 0.95, spec: 0.005 },
} satisfies Record<string, Mat>;
export type StuffName = keyof typeof STUFF;
const LIT = new Map<string, Mat>();
/** Something that shines by itself: the glass of a bulb, a window with light behind it. */
export const lit = (color: string | V3, k = 1, id = ''): Mat => { const key = `lit|${id}|${color}|${k}`; let m = LIT.get(key); if (!m) { const c = col(color); m = { id: key, rough: 0.6, spec: 0, glow: [c[0] * k, c[1] * k, c[2] * k], noShadow: true }; LIT.set(key, m); } return m; };
export const stuff = (m: string | Mat): Mat => (typeof m !== 'string' ? m : (STUFF as Record<string, Mat>)[m] ?? (() => { throw new Error(`"${m}" is not a material. Materials: ${Object.keys(STUFF).join(', ')}`); })());

export type LampKind = 'flame' | 'bulb' | 'tube' | 'sodium' | 'tv' | 'torch' | 'window' | 'fire';
/** A lamp of a place or of a thing. */
export interface LampDef { id?: string; kind: LampKind; at: V3; dir?: V3; power?: number; color?: string; soft?: number; reach?: number; haze?: number; cone?: [number, number]; shafts?: number; on?: boolean | number; group?: string }
export interface Seat { x: number; z: number; h: number; yaw: number; bed?: number }              // bed = length of a place to lie on
/** A named point of a thing, to look at or to go to: "ghar.door". r = how large it is (metres), yaw = where it looks. */
export interface Mark { name: string; at: V3; r: number; yaw: number }
export interface Solid { x0: number; z0: number; x1: number; z1: number; h: number }
/** One thing of the world. In a hand it stands upright: "grip" is the point that the hand holds, "tip" leans it forward (degrees), "ground" = its foot reaches down to the floor (a stick). "ink" = in the toon drawing it gets flat colours and an ink line like the people (animals). */
export interface Thing3 { note: string; size?: number; grip?: V3; tip?: number; ground?: boolean; ink?: boolean; ride?: Ride; build: (k: Kit, o: Record<string, any>) => void }
/** Something to ride on, in metres: top of the saddle, right grip of the handlebar, circle of the pedals, middles of the wheels, how far it stands beside a person who pushes it. The piece draws one wheel for { part: "wheel" } and everything else for { part: "body" }. */
export interface Ride { seat: V3; bars: V3; pedal: { y: number; z: number; r: number }; wheels: { y: number; z: number[]; r: number }; beside: number }

/** A flame, or the steam of something hot. */
export interface Puff { at: V3; s: number; steam?: boolean }
export class Kit {
  list: Mesh[] = []; flames: Puff[] = []; lamps: LampDef[] = []; seats: Seat[] = []; solids: Solid[] = []; marks: Mark[] = []; private m: M34 = ident(); private t: number;
  constructor(t = 0) { this.t = t; }
  get time() { return this.t; }
  /** Works for a while with another middle and turn (degrees around y, then x, then z). */
  at(x: number, y: number, z: number, f: (k: Kit) => void, turn = 0, tip = 0, roll = 0, scale = 1): this { const old = this.m; this.m = mul(old, mul(move(x, y, z), mul(turnY(turn * Math.PI / 180), mul(turnX(tip * Math.PI / 180), mul(turnZ(roll * Math.PI / 180), size(scale)))))); f(this); this.m = old; return this; }
  /** Adds a finished mesh. Its grain and its cloth pattern stay as they were made. */
  put(m: Mesh, t?: M34): this { this.list.push(place(m, t ? mul(this.m, t) : this.m)); return this; }
  block(w: number, h: number, d: number, m: string | Mat, c: string | V3, o: { round?: number; dent?: number; seed?: number; fine?: number; x?: number; y?: number; z?: number; turn?: number; tip?: number; roll?: number } = {}): this { return this.put(block(w, h, d, stuff(m), c, { round: 0.012, dent: Math.min(0.004, Math.min(w, h, d) * 0.08), seed: this.list.length, ...o }), mul(move(o.x ?? 0, o.y ?? 0, o.z ?? 0), mul(turnY((o.turn ?? 0) * Math.PI / 180), mul(turnX((o.tip ?? 0) * Math.PI / 180), turnZ((o.roll ?? 0) * Math.PI / 180))))); }
  /** A turned shape: [radius, height] from bottom to top. */
  lathe(p: [number, number][], m: string | Mat, c: string | V3, o: { soft?: number; seg?: number; wobble?: number; x?: number; y?: number; z?: number } = {}): this { return this.put(lathe(o.soft === 0 ? p : curve(p, o.soft ?? 4), stuff(m), c, o.seg ?? 28, o.wobble ?? 0.02), move(o.x ?? 0, o.y ?? 0, o.z ?? 0)); }
  tube(path: V3[], r: number | ((t: number) => number), m: string | Mat, c: string | V3, seg = 8, closed = false): this { return this.put(tube(path, r, stuff(m), c, seg, closed)); }
  ball(x: number, y: number, z: number, r: number, m: string | Mat, c: string | V3, sy = 1, seg = 18): this { return this.put(ball(r, stuff(m), c, seg, sy), move(x, y, z)); }
  sheet(a: V3, b: V3, c: V3, d: V3, m: string | Mat, color: string | V3, cells = 6): this { return this.put(sheet(a, b, c, d, stuff(m), color, cells)); }
  /** Shapes that melt together: cushions, animals, roots. */
  sculpt(f: (s: Sculpt) => void, m: string | Mat, cell = 0.012): this { const s = new Sculpt(); f(s); const q = s.mesh(cell, stuff(m)); return this.put({ p: q.p, n: q.n, c: q.c, uv: null, r: null, i: q.i, mat: q.mat }); }
  /** A net of points for free shapes: leaves, tiles, cloth. */
  net(rows: number, cols: number, f: (u: number, v: number) => V3, m: string | Mat, c: string | V3): this { const q = net(rows, cols, f, stuff(m), c); q.r = new Float32Array(q.p); return this.put(q); }
  lamp(l: LampDef): this { const [x, y, z] = l.at, m = this.m; this.lamps.push({ ...l, at: [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]], ...(l.dir ? { dir: [m[0] * l.dir[0] + m[1] * l.dir[1] + m[2] * l.dir[2], m[4] * l.dir[0] + m[5] * l.dir[1] + m[6] * l.dir[2], m[8] * l.dir[0] + m[9] * l.dir[1] + m[10] * l.dir[2]] as V3 } : {}) }); return this; }
  /** A burning flame. It is drawn new for every picture and goes out with its lamp. */
  flame(x: number, y: number, z: number, s = 1): this { const m = this.m; this.flames.push({ at: [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]], s }); return this; }
  /** Steam over something hot: soft white ribbons that rise. s = 1 is a cup of tea. */
  steam(x: number, y: number, z: number, s = 1): this { this.flame(x, y, z, s); this.flames[this.flames.length - 1].steam = true; return this; }
  /** Here somebody can sit or lie. */
  seat(x: number, h: number, z: number, face = 0, bed?: number): this { const m = this.m, a = face * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a); this.seats.push({ x: m[0] * x + m[2] * z + m[3], z: m[8] * x + m[10] * z + m[11], h: h + m[7], yaw: Math.atan2(m[0] * dx + m[2] * dz, m[8] * dx + m[10] * dz), bed }); return this; }
  /** Gives a point of this thing a name. The camera and people find it with "<thing>.<name>". */
  mark(name: string, x: number, y: number, z: number, r = 0.5, face = 0): this { const m = this.m, a = face * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a); this.marks.push({ name, r, at: [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]], yaw: Math.atan2(m[0] * dx + m[2] * dz, m[8] * dx + m[10] * dz) }); return this; }
  /** Nobody walks through here. */
  solid(w: number, d: number, h = 1, x = 0, z = 0): this { const m = this.m, xs: number[] = [], zs: number[] = []; for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = x + a * w / 2, Z = z + b * d / 2; xs.push(m[0] * X + m[2] * Z + m[3]); zs.push(m[8] * X + m[10] * Z + m[11]); } this.solids.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), h: h + m[7] }); return this; }
}
const STEAM: Mat = { id: 'steam', rough: 1, spec: 0, glow: [0.62, 0.66, 0.72], noShadow: true };
/** Three ribbons that rise, bend and disappear, one after the other. */
export function steamMesh(p: V3, s: number, t: number): Mesh {
  return join([0, 1, 2].map(i => { const life = (t * 0.4 + i / 3) % 1, up = life * 0.075 * s, k = Math.sin(life * Math.PI), x = (i === 1 ? 0.004 : i ? 0.017 : -0.014) * s; return tube(Array.from({ length: 13 }, (_, j) => { const u = j / 12, y = up + u * (0.04 + 0.03 * k) * s, a = y / s * 88 + i * 2.1 - t * 1.6; return [p[0] + x + 0.0075 * s * Math.sin(a) * (0.35 + u), p[1] + y, p[2] + 0.005 * s * Math.cos(a * 0.8 + i)] as V3; }), u => s * (0.0044 * k * Math.sin(Math.PI * (0.05 + 0.92 * u)) + 0.0001), STEAM, '#ffffff', 6); }));
}
/** The mesh of a flame or of steam at a moment. */
export const puff = (f: Puff, p: V3, s: number, t: number): Mesh => (f.steam ? steamMesh : flameMesh)(p, s, t);
const FIRE: Mat = { id: 'flame', kind: 'flame', rough: 1, spec: 0, glow: [11, 11, 11], noShadow: true };
/** A flame of clay and light, 6 cm high: blue at the foot, white inside, orange outside. It leans and grows with the time. */
export function flameMesh(p: V3, s: number, t: number): Mesh {
  const q = seedAt(p), sway = 0.05 * Math.sin(t * 5.1 + q) + 0.035 * Math.sin(t * 11.3 + q * 2), h = 1 + 0.13 * Math.sin(t * 7.7 + q) + 0.07 * Math.sin(t * 17 + q), m = lathe(curve(([[0.0005, 0], [0.0075, 0.008], [0.0105, 0.018], [0.008, 0.034], [0.0035, 0.049], [0.0004, 0.06]] as [number, number][]).map(([r, y]) => [r * s, y * s * h]), 3), FIRE, '#ffffff', 12), c = m.c;
  for (let i = 0; i < m.p.length; i += 3) { const y = m.p[i + 1] / (0.06 * s * h), e = Math.hypot(m.p[i], m.p[i + 2]) / (0.011 * s); if (y < 0.16) { c[i] = 0.1; c[i + 1] = 0.13; c[i + 2] = 0.4; } else { c[i] = 1; c[i + 1] = Math.max(0.12, 0.42 + 0.3 * (1 - e) - y * 0.14); c[i + 2] = 0.075 + 0.25 * Math.max(0, 1 - e - y * 0.6); } m.p[i] += sway * y * y * 0.06 * s; m.p[i + 1] += p[1]; m.p[i] += p[0]; m.p[i + 2] += p[2]; } return m;
}
const seedAt = (p: V3) => (Math.abs(p[0] * 7.13 + p[1] * 3.7 + p[2] * 11.9) % 1) * 6.28;
export { noise3, normals, dent, join, spin, unit, sub, len, col };
