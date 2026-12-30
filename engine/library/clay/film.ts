// The camera and the light of the clay world: triangles become a picture with true shadows, haze, a soft lens and film colours.
// Everything is counted on the processor, so it looks the same on every computer. No graphics card is needed.
//   1. see      every pixel learns which triangle it shows (z-buffer)
//   2. shadows  every lamp gets its own depth picture of the world
//   3. light    colour, bumps, lamps, soft shadows, a little light from everywhere, dark corners
//   4. air      haze that glows around lamps, light shafts
//   5. lens     soft far and near things, glow, edges, colours of film
import { clamp, lerp, smooth } from '../../src/util.ts';
import { cross, lin, noise3, unit, type Mat, type Mesh, type V3 } from './shape.ts';
import type { Surface } from './surface.ts';

export interface Lamp {
  id?: string; kind: 'lamp' | 'spot' | 'moon'; at: V3; dir?: V3; color: V3; power: number;
  soft?: number;            // size of the flame or the glass: a big one makes soft shadows
  reach?: number;           // metres until its light is gone
  cone?: [number, number];  // spot: degrees of the bright middle and of the end
  haze?: number;            // how much the air around it glows
  shafts?: number;          // visible rays in the air
  shadow?: boolean; moving?: boolean;   // moving: carried in a hand, so its shadows are new in every picture
  area?: number;            // moon: metres that its shadow picture covers
  look?: V3;                // moon: middle of that picture
}
export interface Air { sky: V3; ground: V3; fog: V3; dense: number; low?: number; back: V3; room?: [number, number, number, number] }   // room: x0, z0, x1, z1: rays of moonlight are only seen in there
export interface Lens { at: V3; look: V3; fov: number; roll?: number; focus?: number; blur?: number }
export interface Grade { exposure: number; cold: V3; warm: V3; contrast: number; color: number; glow: number; vignette: number; lift?: V3 }
/** The sky behind everything. Directions point from the eye to the thing in the sky. */
export interface Sky { top: V3; low: V3; glow?: V3; stars?: number; moon?: { dir: V3; size: number; color: V3 }; clouds?: number }
export interface Thing { mesh: Mesh; box: Float32Array; hide?: boolean }   // box: middle x, y, z and radius. hide = only its shadow is there

/** The dark line round a shape: the same shape a little larger, seen from inside. w = metres. It stands a little behind the shape (seen from "eye"), so that shallow folds give no broken lines. */
const turned = new WeakMap<Uint32Array, Uint32Array>(), INK: Mat = { id: 'ink', kind: 'ink', glow: [0.013, 0.0075, 0.0065], noShadow: true, rough: 1, spec: 0, wrap: 0 };
export function line(q: Thing, w: number, eye?: V3, back = 0.011): Thing {
  const m = q.mesh; let i = turned.get(m.i); if (!i) { i = new Uint32Array(m.i.length); for (let k = 0; k < i.length; k += 3) { i[k] = m.i[k]; i[k + 1] = m.i[k + 2]; i[k + 2] = m.i[k + 1]; } turned.set(m.i, i); }
  const p = new Float32Array(m.p.length); for (let k = 0; k < p.length; k++) p[k] = m.p[k] + m.n[k] * w; if (eye) for (let k = 0; k < p.length; k += 3) { const x = p[k] - eye[0], y = p[k + 1] - eye[1], z = p[k + 2] - eye[2], f = back / Math.sqrt(x * x + y * y + z * z || 1); p[k] += x * f; p[k + 1] += y * f; p[k + 2] += z * f; } return { mesh: { p, n: m.n, c: m.c, uv: null, r: null, i, mat: INK }, box: Float32Array.of(q.box[0], q.box[1], q.box[2], q.box[3] + w), hide: q.hide };
}
const NEAR = 0.06, LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i));
export const thing = (mesh: Mesh): Thing => { const p = mesh.p; let a = 1e9, b = 1e9, c = 1e9, d = -1e9, e = -1e9, f = -1e9; for (let i = 0; i < p.length; i += 3) { if (p[i] < a) a = p[i]; if (p[i] > d) d = p[i]; if (p[i + 1] < b) b = p[i + 1]; if (p[i + 1] > e) e = p[i + 1]; if (p[i + 2] < c) c = p[i + 2]; if (p[i + 2] > f) f = p[i + 2]; } return { mesh, box: Float32Array.of((a + d) / 2, (b + e) / 2, (c + f) / 2, Math.hypot(d - a, e - b, f - c) / 2) }; };

// ------------------------------------------------------------------ 1. which triangle is in front
interface Eye { px: number; py: number; pz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; fx: number; fy: number; fz: number; F: number; cx: number; cy: number; W: number; H: number; ortho: boolean }
function eye(at: V3, look: V3, W: number, H: number, F: number, roll = 0, ortho = false): Eye {
  const f = unit([look[0] - at[0], look[1] - at[1], look[2] - at[2]]); let r = unit(cross(f, Math.abs(f[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0])), u = cross(r, f); if (roll) { const c = Math.cos(roll), s = Math.sin(roll), q: V3 = [r[0] * c + u[0] * s, r[1] * c + u[1] * s, r[2] * c + u[2] * s]; u = [u[0] * c - r[0] * s, u[1] * c - r[1] * s, u[2] * c - r[2] * s]; r = q; }
  return { px: at[0], py: at[1], pz: at[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], fx: f[0], fy: f[1], fz: f[2], F, cx: W / 2, cy: H / 2, W, H, ortho };
}
let SX = new Float64Array(1 << 16), SY = new Float64Array(1 << 16), SZ = new Float64Array(1 << 16);
/** The window of the picture that is drawn at all. */
let X0 = 0, Y0 = 0, X1 = 0, Y1 = 0; const windowOf = (x0: number, y0: number, x1: number, y1: number) => { X0 = x0; Y0 = y0; X1 = x1; Y1 = y1; };
/** Is this thing inside the window of an eye? */
function within(e: Eye, b: Float32Array): boolean {
  const x = b[0] - e.px, y = b[1] - e.py, z = b[2] - e.pz, r = b[3], d = x * e.fx + y * e.fy + z * e.fz; if (d + r < NEAR) return false; const u = x * e.rx + y * e.ry + z * e.rz, v = x * e.ux + y * e.uy + z * e.uz, l = (X0 - e.cx) / e.F, q = (X1 - e.cx) / e.F, lo = (e.cy - Y1) / e.F, hi = (e.cy - Y0) / e.F;
  return u - l * d > -r * Math.sqrt(1 + l * l) && u - q * d < r * Math.sqrt(1 + q * q) && v - lo * d > -r * Math.sqrt(1 + lo * lo) && v - hi * d < r * Math.sqrt(1 + hi * hi);
}
/** Is this thing inside what the eye sees? */
function inside(e: Eye, b: Float32Array): boolean {
  const x = b[0] - e.px, y = b[1] - e.py, z = b[2] - e.pz, r = b[3], d = x * e.fx + y * e.fy + z * e.fz, u = x * e.rx + y * e.ry + z * e.rz, v = x * e.ux + y * e.uy + z * e.uz;
  if (e.ortho) return Math.abs(u) - r < e.W / 2 / e.F && Math.abs(v) - r < e.H / 2 / e.F; if (d + r < NEAR) return false;
  const a = e.W / 2 / e.F, c = e.H / 2 / e.F; return Math.abs(u) - r * Math.sqrt(1 + a * a) < Math.max(0, d) * a + (d < 0 ? r : 0) && Math.abs(v) - r * Math.sqrt(1 + c * c) < Math.max(0, d) * c + (d < 0 ? r : 0);
}
/** Draws one mesh into a depth picture. "ids" may be missing (shadow pictures). Nearer = larger number. */
function raster(m: Mesh, e: Eye, zb: Float32Array, ids: Int32Array | null, base: number, sides: number) {
  const p = m.p, n = p.length / 3, idx = m.i, W = e.W; if (SX.length < n) { SX = new Float64Array(n * 1.3); SY = new Float64Array(n * 1.3); SZ = new Float64Array(n * 1.3); } const sx = SX, sy = SY, sz = SZ, { px, py, pz, rx, ry, rz, ux, uy, uz, fx, fy, fz, F, cx, cy, ortho } = e;
  for (let i = 0, k = 0; i < n; i++, k += 3) { const x = p[k] - px, y = p[k + 1] - py, z = p[k + 2] - pz, d = x * fx + y * fy + z * fz; if (ortho) { sx[i] = cx + (x * rx + y * ry + z * rz) * F; sy[i] = cy - (x * ux + y * uy + z * uz) * F; sz[i] = 1000 - d; } else if (d > NEAR) { const q = 1 / d; sx[i] = cx + (x * rx + y * ry + z * rz) * F * q; sy[i] = cy - (x * ux + y * uy + z * uz) * F * q; sz[i] = q; } else sz[i] = -1; }
  for (let t = 0, id = base; t < idx.length; t += 3, id++) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2], za = sz[a], zb1 = sz[b], zc = sz[c];
    if (za < 0 || zb1 < 0 || zc < 0) { if (za < 0 && zb1 < 0 && zc < 0) continue; clipped(p, a * 3, b * 3, c * 3, e, zb, ids, id, sides); continue; }
    fill(sx[a], sy[a], za, sx[b], sy[b], zb1, sx[c], sy[c], zc, W, zb, ids, id, sides);
  }
}
const CUT = new Float64Array(12);
function clipped(p: Float32Array, a: number, b: number, c: number, e: Eye, zb: Float32Array, ids: Int32Array | null, id: number, sides: number) {
  let k = 0; const v = [a, b, c]; for (let i = 0; i < 3; i++) { const q = v[i], w = v[(i + 1) % 3], x = p[q] - e.px, y = p[q + 1] - e.py, z = p[q + 2] - e.pz, d = x * e.fx + y * e.fy + z * e.fz, x2 = p[w] - e.px, y2 = p[w + 1] - e.py, z2 = p[w + 2] - e.pz, d2 = x2 * e.fx + y2 * e.fy + z2 * e.fz, near = NEAR * 1.001; if (d > near) { put(x, y, z, d); } if ((d > near) !== (d2 > near)) { const s = (near - d) / (d2 - d); put(x + (x2 - x) * s, y + (y2 - y) * s, z + (z2 - z) * s, near); } }
  function put(x: number, y: number, z: number, d: number) { CUT[k++] = e.cx + (x * e.rx + y * e.ry + z * e.rz) * e.F / d; CUT[k++] = e.cy - (x * e.ux + y * e.uy + z * e.uz) * e.F / d; CUT[k++] = 1 / d; }
  if (k >= 9) fill(CUT[0], CUT[1], CUT[2], CUT[3], CUT[4], CUT[5], CUT[6], CUT[7], CUT[8], e.W, zb, ids, id, sides); if (k >= 12) fill(CUT[0], CUT[1], CUT[2], CUT[6], CUT[7], CUT[8], CUT[9], CUT[10], CUT[11], e.W, zb, ids, id, sides);
}
/** sides: 0 = both, 1 = only the front, -1 = only the back. */
function fill(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, W: number, zb: Float32Array, ids: Int32Array | null, id: number, sides: number) {
  if ((ax < X0 && bx < X0 && cx < X0) || (ax > X1 && bx > X1 && cx > X1)) return;
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (area === 0 || (sides === 1 && area > 0) || (sides === -1 && area < 0)) return;
  const dx = ((bz - az) * (cy - ay) - (cz - az) * (by - ay)) / area, dy = ((cz - az) * (bx - ax) - (bz - az) * (cx - ax)) / area, ox = ax, oy = ay, oz = az; let s: number;
  if (ay > by) { s = ax; ax = bx; bx = s; s = ay; ay = by; by = s; } if (ay > cy) { s = ax; ax = cx; cx = s; s = ay; ay = cy; cy = s; } if (by > cy) { s = bx; bx = cx; cx = s; s = by; by = cy; cy = s; }
  let y = Math.ceil(ay - 0.5); if (y < Y0) y = Y0; let end = Math.ceil(cy - 0.5) - 1; if (end >= Y1) end = Y1 - 1; if (y > end) return; const k1 = (cx - ax) / (cy - ay), k2 = by > ay ? (bx - ax) / (by - ay) : 0, k3 = cy > by ? (cx - bx) / (cy - by) : 0;
  for (; y <= end; y++) {
    const yc = y + 0.5; let l = ax + k1 * (yc - ay), r = yc < by ? ax + k2 * (yc - ay) : bx + k3 * (yc - by); if (l > r) { s = l; l = r; r = s; } let x = Math.ceil(l - 0.5); if (x < X0) x = X0; let q = Math.ceil(r - 0.5) - 1; if (q >= X1) q = X1 - 1; if (x > q) continue;
    let z = oz + (x + 0.5 - ox) * dx + (yc - oy) * dy, k = y * W + x; const e = y * W + q; if (ids) for (; k <= e; k++, z += dx) { if (z > zb[k]) { zb[k] = z; ids[k] = id; } } else for (; k <= e; k++, z += dx) if (z > zb[k]) zb[k] = z;
  }
}

// ------------------------------------------------------------------ 2. shadow pictures
const FACES: [V3, V3][] = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, -1], [0, 1, 0]]];
const faceEye = (at: V3, k: number, S: number): Eye => { const f = FACES[k][0], u = FACES[k][1], r = cross(f, u); return { px: at[0], py: at[1], pz: at[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], fx: f[0], fy: f[1], fz: f[2], F: S / 2, cx: S / 2, cy: S / 2, W: S, H: S, ortho: false }; };
interface Shade { eyes: Eye[]; maps: Float32Array[]; kept: Map<string, Float32Array[]>; S: number }

// ------------------------------------------------------------------ small tables
const GRAIN = 128, bump = new Int8Array(GRAIN ** 3 * 3); let grained = false;
/** Clay in 3D: soft lumps, small pits and the lines of finger tips. 128 steps = 0.36 m. */
function grain() {
  if (grained) return; grained = true; const N = GRAIN, h = new Float32Array(N ** 3), tips = Array.from({ length: 26 }, (_, i) => { const q = (k: number) => { const x = Math.sin((i + 1) * 91.7 + k * 47.3) * 43758.5; return x - Math.floor(x); }; return [q(1) * N, q(2) * N, q(3) * N, 13 + q(4) * 11, q(5) * 6.28, q(6) * 6.28] as const; });
  const wrap = (x: number) => ((x % N) + N) % N, near = (a: number, b: number) => { let d = Math.abs(a - b); if (d > N / 2) d = N - d; return d; }, tile = (x: number, y: number, z: number, f: number) => { const g = (a: number) => a * f / N, w = (a: number) => (a % f + f) % f; return noise3(w(g(x)), w(g(y)), w(g(z))); };
  for (let z = 0, k = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) h[k] = tile(x, y, z, 8) * 0.85 + tile(x + 31, y, z + 7, 16) * 0.42 + tile(x, y + 11, z, 32) * 0.16;
  for (const [cx, cy, cz, R, a, b] of tips) { const nx = Math.cos(a) * Math.sin(b), ny = Math.cos(b), nz = Math.sin(a) * Math.sin(b), r = Math.ceil(R); for (let z = -r; z <= r; z++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y, z); if (d > R) continue; const al = x * nx + y * ny + z * nz, side = Math.sqrt(Math.max(0, d * d - al * al)), k = wrap(Math.round(cz + z)) * N * N + wrap(Math.round(cy + y)) * N + wrap(Math.round(cx + x)); h[k] += Math.sin(side * 1.75 + al * 0.35) * 0.2 * smooth((R - d) / (R * 0.4)) - 0.35 * smooth((R - d) / R); } } void near;
  for (let z = 0, k = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const g = (a: number, b: number, c: number) => h[wrap(c) * N * N + wrap(b) * N + wrap(a)]; bump[k * 3] = clamp((g(x + 1, y, z) - g(x - 1, y, z)) * 150, -127, 127); bump[k * 3 + 1] = clamp((g(x, y + 1, z) - g(x, y - 1, z)) * 150, -127, 127); bump[k * 3 + 2] = clamp((g(x, y, z + 1) - g(x, y, z - 1)) * 150, -127, 127); }
}
const TAPS = 8, TX = new Float32Array(16 * TAPS), TY = new Float32Array(16 * TAPS); { const order = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let q = 0; q < 16; q++) for (let i = 0; i < TAPS; i++) { const r = Math.sqrt((i + 0.5) / TAPS), a = i * 2.39996 + order[q] / 16 * Math.PI * 2; TX[q * TAPS + i] = Math.cos(a) * r; TY[q * TAPS + i] = Math.sin(a) * r; } }

/** "smooth" = no finger marks on anything (the toon drawing). */
export interface Shot { smooth?: boolean; sky?: Sky; things: Thing[]; still: number; lamps: Lamp[]; air: Air; lens: Lens; grade: Grade; key: string; flat?: (x: number, y: number, z: number) => number }
export class Film {
  readonly W: number; readonly H: number; private z: Float32Array; private id: Int32Array; private N: Float32Array; private C: Float32Array; private Q: Uint8Array; private E: Float32Array; private L: Float32Array; private sh: Float32Array; private sh2: Float32Array; private ao: Float32Array; private shades = new Map<string, Shade>(); private surfaces: Map<string, Surface>; times: Record<string, number> = {};
  readonly out: Uint8ClampedArray; S: number;
  constructor(W: number, H: number, surfaces: Map<string, Surface>, S = 768) { grain(); this.W = W; this.H = H; this.S = S; const n = W * H; this.z = new Float32Array(n); this.id = new Int32Array(n); this.N = new Float32Array(n * 3); this.C = new Float32Array(n * 3); this.Q = new Uint8Array(n); this.E = new Float32Array(n * 3); this.L = new Float32Array(n * 3); this.sh = new Float32Array(n); this.sh2 = new Float32Array(n); this.ao = new Float32Array(n); this.surfaces = surfaces; this.out = new Uint8ClampedArray(n * 4); }
  private clock(name: string, t: number) { const n = performance.now(); this.times[name] = (this.times[name] ?? 0) + n - t; return n; }

  /** One picture. "still" = how many of the first things never move (their shadows are kept). */
  frame(s: Shot): Uint8ClampedArray {
    const { W, H, z, id } = this, n = W * H, F = H / 2 / Math.tan(s.lens.fov * Math.PI / 360), e = eye(s.lens.at, s.lens.look, W, H, F, s.lens.roll ?? 0); let t = performance.now(); z.fill(0); id.fill(-1);
    // ---- what is seen
    const base: number[] = []; let total = 0; for (const q of s.things) { base.push(total); total += q.mesh.i.length / 3; } const owner = new Uint16Array(total); windowOf(0, 0, W, H);
    s.things.forEach((q, i) => { owner.fill(i, base[i], base[i] + q.mesh.i.length / 3); if (!q.hide && !q.mesh.mat.noSee && q.mesh.mat.kind !== 'glass' && inside(e, q.box)) raster(q.mesh, e, z, id, base[i], q.mesh.mat.two ? 0 : 1); }); t = this.clock('see', t);
    this.resolve(s, e, base, owner); t = this.clock('resolve', t);
    this.corners(e); t = this.clock('corners', t);
    // ---- light
    const L = this.L; this.soft(s, e); t = this.clock('soft', t);
    for (let i = 0; i < s.lamps.length; i++) { const q = s.lamps[i]; if (q.power <= 0.0005) continue; let m: Shade | null = null; if (q.shadow !== false) { m = this.shadowOf(s, q, q.id ?? String(i), e); t = this.clock('shadow', t); this.dark(q, m, e); t = this.clock('dark', t); } this.light(q, e, m ? this.sh : null); t = this.clock('light', t); }
    this.airOf(s, e); t = this.clock('air', t);
    for (let k = 0; k < n * 3; k++) L[k] += this.E[k];
    if (s.lens.blur) { this.lensOf(s, e); t = this.clock('lens', t); }
    this.develop(s); this.clock('develop', t); return this.out;
  }

  /** Every pixel looks up its triangle: colour, direction of the surface, bumps. */
  private resolve(s: Shot, e: Eye, base: number[], owner: Uint16Array) {
    const { W, H, z, id, N, C, Q, E } = this; let last = -1, m: Mesh = s.things[0].mesh, mat = 0, a = 0, b = 0, c = 0, e1x = 0, e1y = 0, e1z = 0, e2x = 0, e2y = 0, e2z = 0, d00 = 0, d01 = 0, d11 = 0, inv = 0, ax = 0, ay = 0, az = 0, tex: Surface | undefined, clay = 0, Tx = 0, Ty = 0, Tz = 0, Bx = 0, By = 0, Bz = 0, texel = 0, two = false, kind = 0, own = -1, gx = 0, gy = 0, gz = 0, uv: Float32Array | null = null, rr: Float32Array = m.p, ua = 0, va = 0, ub = 0, vb = 0, uc = 0, vc = 0; const G = GRAIN, back = s.air.back;
    for (let y = 0, k = 0; y < H; y++) { const v = (e.cy - y - 0.5) / e.F, dx0 = e.fx + e.ux * v, dy0 = e.fy + e.uy * v, dz0 = e.fz + e.uz * v;
      for (let x = 0; x < W; x++, k++) {
        const q = id[k], k3 = k * 3; if (q < 0) { Q[k] = 255; if (!s.sky) { E[k3] = back[0]; E[k3 + 1] = back[1]; E[k3 + 2] = back[2]; continue; } const u = (x + 0.5 - e.cx) / e.F; skyAt(s.sky, dx0 + e.rx * u, dy0 + e.ry * u, dz0 + e.rz * u, E, k3); continue; }
        if (q !== last) {
          last = q; const o = owner[q]; if (o !== own) { own = o; m = s.things[o].mesh; const w = m.mat; tex = w.tex ? this.surfaces.get(w.tex) : undefined; clay = s.smooth ? 0 : (w.clay ?? 0) / 127; two = !!w.two; kind = w.kind === 'eye' ? 1 : w.kind === 'flame' ? 2 : w.kind === 'ink' ? 3 : 0; gx = w.glow?.[0] ?? 0; gy = w.glow?.[1] ?? 0; gz = w.glow?.[2] ?? 0; uv = m.uv; rr = m.r ?? m.p; mat = own2(this.mats, w); }
          const t = (q - base[o]) * 3, p = m.p; a = m.i[t] * 3; b = m.i[t + 1] * 3; c = m.i[t + 2] * 3; ax = p[a]; ay = p[a + 1]; az = p[a + 2]; e1x = p[b] - ax; e1y = p[b + 1] - ay; e1z = p[b + 2] - az; e2x = p[c] - ax; e2y = p[c + 1] - ay; e2z = p[c + 2] - az; d00 = e1x * e1x + e1y * e1y + e1z * e1z; d01 = e1x * e2x + e1y * e2y + e1z * e2z; d11 = e2x * e2x + e2y * e2y + e2z * e2z; inv = 1 / (d00 * d11 - d01 * d01 || 1e-12);
          if (tex) {
            if (uv) { const ia = a / 3 * 2, ib = b / 3 * 2, ic = c / 3 * 2; ua = uv[ia]; va = uv[ia + 1]; ub = uv[ib]; vb = uv[ib + 1]; uc = uv[ic]; vc = uv[ic + 1]; }
            else if (m.mat.round && rr[a] < 0.17 && rr[a] > -0.17 && flat3(rr, a, b, c) < 0.62) { ua = Math.atan2(rr[a], rr[a + 2]); ub = Math.atan2(rr[b], rr[b + 2]); uc = Math.atan2(rr[c], rr[c + 2]); if (ub - ua > 3) ub -= 6.28319; else if (ua - ub > 3) ub += 6.28319; if (uc - ua > 3) uc -= 6.28319; else if (ua - uc > 3) uc += 6.28319; ua *= 0.13; ub *= 0.13; uc *= 0.13; va = rr[a + 1]; vb = rr[b + 1]; vc = rr[c + 1]; }
            else { const x1 = rr[b] - rr[a], y1 = rr[b + 1] - rr[a + 1], z1 = rr[b + 2] - rr[a + 2], x2 = rr[c] - rr[a], y2 = rr[c + 1] - rr[a + 1], z2 = rr[c + 2] - rr[a + 2], qx = Math.abs(y1 * z2 - z1 * y2), qy = Math.abs(z1 * x2 - x1 * z2), qz = Math.abs(x1 * y2 - y1 * x2), i = qx > qy && qx > qz ? 2 : 0, j = qy >= qx && qy > qz ? 2 : 1; ua = rr[a + i]; va = rr[a + j]; ub = rr[b + i]; vb = rr[b + j]; uc = rr[c + i]; vc = rr[c + j]; }
            const u1 = ub - ua, v1 = vb - va, u2 = uc - ua, v2 = vc - va, r = 1 / (u1 * v2 - u2 * v1 || 1e-9); Tx = (e1x * v2 - e2x * v1) * r; Ty = (e1y * v2 - e2y * v1) * r; Tz = (e1z * v2 - e2z * v1) * r; Bx = (e2x * u1 - e1x * u2) * r; By = (e2y * u1 - e1y * u2) * r; Bz = (e2z * u1 - e1z * u2) * r; const lt = 1 / (Math.hypot(Tx, Ty, Tz) || 1), lb = 1 / (Math.hypot(Bx, By, Bz) || 1); texel = tex.dots * Math.max(lt, lb); Tx *= lt; Ty *= lt; Tz *= lt; Bx *= lb; By *= lb; Bz *= lb; }
        }
        if (kind === 3) { N[k3] = -e.fx; N[k3 + 1] = -e.fy; N[k3 + 2] = -e.fz; C[k3] = C[k3 + 1] = C[k3 + 2] = 0; Q[k] = mat; E[k3] = gx; E[k3 + 1] = gy; E[k3 + 2] = gz; continue; }
        const zz = 1 / z[k], u = (x + 0.5 - e.cx) / e.F, X = e.px + zz * (dx0 + e.rx * u) - ax, Y = e.py + zz * (dy0 + e.ry * u) - ay, Z = e.pz + zz * (dz0 + e.rz * u) - az, d20 = X * e1x + Y * e1y + Z * e1z, d21 = X * e2x + Y * e2y + Z * e2z, wb = (d11 * d20 - d01 * d21) * inv, wc = (d00 * d21 - d01 * d20) * inv, wa = 1 - wb - wc;
        const mn = m.n, mc = m.c; let nx = mn[a] * wa + mn[b] * wb + mn[c] * wc, ny = mn[a + 1] * wa + mn[b + 1] * wb + mn[c + 1] * wc, nz = mn[a + 2] * wa + mn[b + 2] * wb + mn[c + 2] * wc, R = mc[a] * wa + mc[b] * wb + mc[c] * wc, Gr = mc[a + 1] * wa + mc[b + 1] * wb + mc[c + 1] * wc, Bl = mc[a + 2] * wa + mc[b + 2] * wb + mc[c + 2] * wc;
        if (two && nx * (dx0 + e.rx * u) + ny * (dy0 + e.ry * u) + nz * (dz0 + e.rz * u) > 0) { nx = -nx; ny = -ny; nz = -nz; }
        if (kind === 1) {   // an eye: white, coloured ring, dark middle. "r" is the direction seen from the middle of the eye ball
          let ex = rr[a] * wa + rr[b] * wb + rr[c] * wc, ey = rr[a + 1] * wa + rr[b + 1] * wb + rr[c + 1] * wc, ez = rr[a + 2] * wa + rr[b + 2] * wb + rr[c + 2] * wc; const l = 1 / Math.hypot(ex, ey, ez); ex *= l; ey *= l; ez *= l; const g = m.mat as Mat & { iris?: V3; ring?: number; pupil?: number }, an = ez > 0 ? Math.hypot(ex, ey) : 2, ir = g.ring ?? 0.5, pu = (g.pupil ?? 0.42) * ir, ic = g.iris ?? [0.1, 0.05, 0.03];
          if (an < ir) { const f = an / ir, th = Math.atan2(ey, ex), ray = 0.8 + 0.35 * noise3(Math.cos(th) * 6 + 3, Math.sin(th) * 6, f * 2.2), dark = smooth((f - 0.78) / 0.2), pp = 1 - smooth((an - pu) / (0.035)); R = ic[0] * ray * (1.25 - 0.95 * dark); Gr = ic[1] * ray * (1.25 - 0.95 * dark); Bl = ic[2] * ray * (1.25 - 0.95 * dark); R = lerp(R, 0.004, pp); Gr = lerp(Gr, 0.004, pp); Bl = lerp(Bl, 0.005, pp); } else { const v = smooth((an - ir) / 0.05), w = smooth((an - 0.55) / 0.5) * 0.5; R = lerp(ic[0] * 0.3, R, v); Gr = lerp(ic[1] * 0.3, Gr * (1 - w * 0.42), v); Bl = lerp(ic[2] * 0.3, Bl * (1 - w * 0.5), v); }
        }
        if (tex) {
          const U = ua * wa + ub * wb + uc * wc, V = va * wa + vb * wb + vc * wc, v0 = texel * zz / e.F * 1.35, lv = v0 < 2 ? 0 : Math.min(tex.levels.length - 1, 31 - Math.clz32(v0)), t = tex.levels[lv], S = t.S, M = S - 1; let fu = U * tex.per * S - 0.5, fv = V * tex.per * S - 0.5; const iu = Math.floor(fu), iv = Math.floor(fv); fu -= iu; fv -= iv; const x0 = iu & M, x1 = (iu + 1) & M, y0 = (iv & M) * S, y1 = ((iv + 1) & M) * S, o0 = (y0 + x0) * 5, o1 = (y0 + x1) * 5, o2 = (y1 + x0) * 5, o3 = (y1 + x1) * 5, w0 = (1 - fu) * (1 - fv), w1 = fu * (1 - fv), w2 = (1 - fu) * fv, w3 = fu * fv, d = t.d;
          R *= LIN[d[o0]] * w0 + LIN[d[o1]] * w1 + LIN[d[o2]] * w2 + LIN[d[o3]] * w3; Gr *= LIN[d[o0 + 1]] * w0 + LIN[d[o1 + 1]] * w1 + LIN[d[o2 + 1]] * w2 + LIN[d[o3 + 1]] * w3; Bl *= LIN[d[o0 + 2]] * w0 + LIN[d[o1 + 2]] * w1 + LIN[d[o2 + 2]] * w2 + LIN[d[o3 + 2]] * w3; const hu = (d[o0 + 3] * w0 + d[o1 + 3] * w1 + d[o2 + 3] * w2 + d[o3 + 3] * w3 - 128) * 0.0125, hv = (d[o0 + 4] * w0 + d[o1 + 4] * w1 + d[o2 + 4] * w2 + d[o3 + 4] * w3 - 128) * 0.0125; nx -= Tx * hu + Bx * hv; ny -= Ty * hu + By * hv; nz -= Tz * hu + Bz * hv;
        }
        if (clay > 0) { // finger marks: the grain sits in the rest place of the thing
          const gg = G / 0.36, px = (rr[a] * wa + rr[b] * wb + rr[c] * wc) * gg + 9000, py = (rr[a + 1] * wa + rr[b + 1] * wb + rr[c + 1] * wc) * gg + 9000, pz = (rr[a + 2] * wa + rr[b + 2] * wb + rr[c + 2] * wc) * gg + 9000, ix = px | 0, iy = py | 0, iz = pz | 0, fx = px - ix, fy = py - iy, fz = pz - iz, X0 = ix & 127, X1 = (ix + 1) & 127, Y0 = (iy & 127) << 7, Y1 = ((iy + 1) & 127) << 7, Z0 = (iz & 127) << 14, Z1 = ((iz + 1) & 127) << 14, far = clay * (zz < 5 ? 1 : 5 / zz);
          const i0 = (Z0 + Y0 + X0) * 3, i1 = (Z0 + Y0 + X1) * 3, i2 = (Z0 + Y1 + X0) * 3, i3 = (Z0 + Y1 + X1) * 3, i4 = (Z1 + Y0 + X0) * 3, i5 = (Z1 + Y0 + X1) * 3, i6 = (Z1 + Y1 + X0) * 3, i7 = (Z1 + Y1 + X1) * 3, a0 = (1 - fx) * (1 - fy), a1 = fx * (1 - fy), a2 = (1 - fx) * fy, a3 = fx * fy, g1 = 1 - fz;
          nx -= ((bump[i0] * a0 + bump[i1] * a1 + bump[i2] * a2 + bump[i3] * a3) * g1 + (bump[i4] * a0 + bump[i5] * a1 + bump[i6] * a2 + bump[i7] * a3) * fz) * far; ny -= ((bump[i0 + 1] * a0 + bump[i1 + 1] * a1 + bump[i2 + 1] * a2 + bump[i3 + 1] * a3) * g1 + (bump[i4 + 1] * a0 + bump[i5 + 1] * a1 + bump[i6 + 1] * a2 + bump[i7 + 1] * a3) * fz) * far; nz -= ((bump[i0 + 2] * a0 + bump[i1 + 2] * a1 + bump[i2 + 2] * a2 + bump[i3 + 2] * a3) * g1 + (bump[i4 + 2] * a0 + bump[i5 + 2] * a1 + bump[i6 + 2] * a2 + bump[i7 + 2] * a3) * fz) * far;
        }
        const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz || 1); N[k3] = nx * l; N[k3 + 1] = ny * l; N[k3 + 2] = nz * l; C[k3] = R > 0 ? R : 0; C[k3 + 1] = Gr > 0 ? Gr : 0; C[k3 + 2] = Bl > 0 ? Bl : 0; Q[k] = mat; E[k3] = gx * R; E[k3 + 1] = gy * Gr; E[k3 + 2] = gz * Bl;
      } }
  }
  /** How bright a round part of the last picture is, before the film is developed: the average, and the bright tenth of it. */
  meter(x: number, y: number, r: number): { mid: number; top: number; half: number } { const { W, H, L, Q } = this, v: number[] = []; let s = 0; for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(H - 1, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(W - 1, x + r); i++) { if ((i - x) ** 2 + (j - y) ** 2 > r * r) continue; const k = j * W + i; if (Q[k] === 255) continue; const b = L[k * 3] * 0.3 + L[k * 3 + 1] * 0.55 + L[k * 3 + 2] * 0.15; s += b; v.push(b); } if (!v.length) return { mid: 0, top: 0, half: 0 }; v.sort((a, b) => b - a); const n = Math.max(1, v.length >> 3); let t = 0; for (let i = 0; i < n; i++) t += v[i]; return { mid: s / v.length, top: t / n, half: v[v.length >> 1] }; }
  private mats: Mats = { list: [], at: new Map(), w: new Float32Array(255), sp: new Float32Array(255), ex: new Uint8Array(255), fz: new Float32Array(255), tn: new Uint8Array(255) };

  /** Dark corners: how much of the sky above a point is closed by things next to it. */
  private corners(e: Eye) {
    const { W, H, z, N, ao, Q, sh2 } = this, w = W >> 1, h = H >> 1, R = 0.3, small = sh2, n = 10;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) {
      const X = x * 2, Y = y * 2, i = Y * W + X; if (Q[i] === 255) { small[k] = 1; continue; } const q = 1 / z[i], u = (X + 0.5 - e.cx) / e.F, v = (e.cy - Y - 0.5) / e.F, wx = N[i * 3], wy = N[i * 3 + 1], wz = N[i * 3 + 2], nx = wx * e.rx + wy * e.ry + wz * e.rz, ny = wx * e.ux + wy * e.uy + wz * e.uz, nz = wx * e.fx + wy * e.fy + wz * e.fz, px = u * q, py = v * q, rad = Math.min(90, R * e.F / q); let s = 0; const o = ((x & 3) + (y & 3) * 4) * TAPS;
      for (let j = 0; j < n; j++) { const f = j < 8 ? 1 : 0.35, jj = o + (j & 7), sx = X + TX[jj] * rad * f, sy = Y + TY[jj] * rad * f; if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue; const kk = (sy | 0) * W + (sx | 0), zq = z[kk]; if (zq <= 0) continue; const Q2 = 1 / zq, dx = ((sx | 0) + 0.5 - e.cx) / e.F * Q2 - px, dy = (e.cy - (sy | 0) - 0.5) / e.F * Q2 - py, dz = Q2 - q, d = dx * dx + dy * dy + dz * dz, c = (dx * nx + dy * ny + dz * nz) - 0.012; if (c > 0) s += c / (d + 0.004) * R * 0.32 * (d < R * R * 2.2 ? 1 : 0.0); }
      small[k] = 1 / (1 + s * 0.9);
    }
    // smooth over the 4 x 4 pattern, and back to the full size without crossing edges
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) { if (Q[k] === 255) { ao[k] = 1; continue; } const zq = z[k], cx = x >> 1, cy = y >> 1; let s = 0, c = 0; for (let j = -2; j < 2; j++) { const yy = cy + j; if (yy < 0 || yy >= h) continue; for (let i = -2; i < 2; i++) { const xx = cx + i; if (xx < 0 || xx >= w) continue; const dz = z[yy * 2 * W + xx * 2] / zq; if (dz > 0.97 && dz < 1.03) { s += small[yy * w + xx]; c++; } } } ao[k] = c ? s / c : small[Math.min(h - 1, cy) * w + Math.min(w - 1, cx)]; }
  }

  /** Light from everywhere: sky, ground, and the glow that a lamp throws back from the walls. */
  private soft(s: Shot, e: Eye) {
    const { W, H, z, N, C, Q, L, ao } = this, { tn } = this.mats, { sky, ground } = s.air, near = s.lamps.filter(q => q.kind !== 'moon' && q.power > 0.0005), n = near.length, D = new Float64Array(n * 7); near.forEach((q, i) => { D.set([q.at[0], q.at[1], q.at[2], q.color[0] * q.power, q.color[1] * q.power, q.color[2] * q.power, (q.reach ?? 9) ** 2], i * 7); });
    for (let y = 0, k = 0; y < H; y++) { const v = (e.cy - y - 0.5) / e.F, dx0 = e.fx + e.ux * v, dy0 = e.fy + e.uy * v, dz0 = e.fz + e.uz * v; for (let x = 0; x < W; x++, k++) {
      const k3 = k * 3; if (Q[k] === 255) { L[k3] = L[k3 + 1] = L[k3 + 2] = 0; continue; } const flat = tn[Q[k]] === 1, a = flat ? 0.7 + 0.3 * ao[k] : ao[k], ny = flat ? N[k3 + 1] * 0.35 : N[k3 + 1], t = ny * 0.5 + 0.5; let r = lerp(ground[0], sky[0], t), g = lerp(ground[1], sky[1], t), b = lerp(ground[2], sky[2], t); if (n) { const q = 1 / z[k], u = (x + 0.5 - e.cx) / e.F, X = e.px + q * (dx0 + e.rx * u), Y = e.py + q * (dy0 + e.ry * u), Z = e.pz + q * (dz0 + e.rz * u); for (let i = 0; i < D.length; i += 7) { const lx = D[i] - X, ly = D[i + 1] - Y, lz = D[i + 2] - Z, d2 = lx * lx + ly * ly + lz * lz; if (d2 > D[i + 6]) continue; const d = Math.sqrt(d2), c = (lx * N[k3] + ly * ny + lz * N[k3 + 2]) / (d + 0.01) * 0.5 + 0.5, f = 1 - d2 / D[i + 6], w = (0.35 + 0.65 * c) * f * f * 0.075 / (0.6 + d2); r += D[i + 3] * w; g += D[i + 4] * w; b += D[i + 5] * w; } }
      const m = a * (0.45 + 0.55 * a); L[k3] = r * C[k3] * m; L[k3 + 1] = g * C[k3 + 1] * m; L[k3 + 2] = b * C[k3 + 2] * m;
    } }
  }

  // ---- shadows
  private shadowOf(s: Shot, q: Lamp, name: string, e: Eye): Shade {
    const S = q.kind === 'moon' ? this.S * 2 : this.S, eyes: Eye[] = q.kind === 'lamp' ? FACES.map((_, k) => faceEye(q.at, k, S)) : q.kind === 'spot' ? [eye(q.at, [q.at[0] + q.dir![0], q.at[1] + q.dir![1], q.at[2] + q.dir![2]], S, S, S / 2 / Math.tan((q.cone![1] + 1.5) * Math.PI / 180))] : (() => { const c = q.look ?? [0, 0, 0], d = unit(q.dir!); return [eye([c[0] - d[0] * 40, c[1] - d[1] * 40, c[2] - d[2] * 40], c, S, S, S / (q.area ?? 14), 0, true)]; })();
    let m = this.shades.get(name); if (!m || m.S !== S || m.maps.length !== eyes.length) { m = { eyes, maps: eyes.map(() => new Float32Array(S * S)), kept: new Map(), S }; this.shades.set(name, m); } m.eyes = eyes; const cast = (q.reach ?? 9) * 0.8;
    const draw = (t: Thing, k: number, map: Float32Array, part: boolean) => { const w = t.mesh.mat; if (w.noShadow || w.kind === 'flame' || w.kind === 'glass' || !(part ? within(eyes[k], t.box) : inside(eyes[k], t.box))) return; if (q.kind !== 'moon' && Math.hypot(t.box[0] - q.at[0], t.box[1] - q.at[1], t.box[2] - q.at[2]) - t.box[3] > cast) return; raster(t.mesh, eyes[k], map, null, 0, 0); };
    if (q.moving) { // a lamp in a hand is somewhere else in every picture: draw only the parts of its shadows that the camera sees
      const box = this.seenBy(q, e, S); eyes.forEach((_, k) => { const b = box[k], map = m!.maps[k]; map.fill(0); if (!b) return; windowOf(b[0], b[1], b[2], b[3]); for (const t of s.things) draw(t, k, map, true); }); return m;
    }
    const key = `${s.key}|${q.at.map(v => v.toFixed(3))}|${q.dir?.map(v => v.toFixed(3))}|${q.cone}|${q.look}|${q.area}`; windowOf(0, 0, S, S); let still = m.kept.get(key);
    if (!still) { if (m.kept.size >= (q.kind === 'lamp' ? 5 : 2)) m.kept.delete(m.kept.keys().next().value!); still = eyes.map(() => new Float32Array(S * S)); m.kept.set(key, still); eyes.forEach((_, k) => { for (let i = 0; i < s.still; i++) draw(s.things[i], k, still![k], false); }); }
    eyes.forEach((_, k) => { m!.maps[k].set(still![k]); for (let i = s.still; i < s.things.length; i++) draw(s.things[i], k, m!.maps[k], false); }); return m;
  }
  /** Which part of each side of a lamp's shadow box the camera needs: x0, y0, x1, y1. */
  private seenBy(q: Lamp, e: Eye, S: number): (number[] | null)[] {
    const { W, H, z, Q } = this, r2 = (q.reach ?? 9) ** 2, box: (number[] | null)[] = q.kind === 'lamp' ? [null, null, null, null, null, null] : [null], half = S / 2, step = 5, add = (k: number, x: number, y: number) => { const b = box[k]; if (!b) box[k] = [x, y, x, y]; else { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } }; if (q.kind !== 'lamp') return [[0, 0, S, S]];
    for (let y = 0; y < H; y += step) { const v = (e.cy - y - 0.5) / e.F; for (let x = 0; x < W; x += step) { const k = y * W + x; if (Q[k] === 255) continue; const d = 1 / z[k], u = (x + 0.5 - e.cx) / e.F, vx = e.px + d * (e.fx + e.ux * v + e.rx * u) - q.at[0], vy = e.py + d * (e.fy + e.uy * v + e.ry * u) - q.at[1], vz = e.pz + d * (e.fz + e.uz * v + e.rz * u) - q.at[2]; if (vx * vx + vy * vy + vz * vz > r2) continue; const ax = Math.abs(vx), ay = Math.abs(vy), az = Math.abs(vz); let f: number, a: number, b: number, c: number; if (ax >= ay && ax >= az) { f = vx > 0 ? 0 : 1; a = vx > 0 ? vz : -vz; b = vy; c = ax; } else if (ay >= az) { f = vy > 0 ? 2 : 3; a = vy > 0 ? vx : vx; b = vy > 0 ? vz : -vz; c = ay; } else { f = vz > 0 ? 4 : 5; a = vz > 0 ? -vx : vx; b = vy; c = az; } add(f, half + a / c * half, half - b / c * half); } }
    const m = 14 + S * 0.05; for (let k = 0; k < 6; k++) { const b = box[k]; if (b) box[k] = [Math.max(0, Math.floor(b[0] - m)), Math.max(0, Math.floor(b[1] - m)), Math.min(S, Math.ceil(b[2] + m)), Math.min(S, Math.ceil(b[3] + m))]; } return box;
  }
  /** How much of a lamp every point can see (0 to 1): sharp next to the thing that throws the shadow, soft far away. */
  private dark(q: Lamp, m: Shade, e: Eye) {
    const { W, H, z, N, Q, sh, sh2 } = this, S = m.S, reach2 = q.kind === 'moon' ? 1e9 : (q.reach ?? 9) ** 2, soft = q.soft ?? 0.05, lx0 = q.at[0], ly0 = q.at[1], lz0 = q.at[2], moon = q.kind === 'moon', cube = q.kind === 'lamp', E0 = m.eyes[0], M0 = m.maps[0], half = S / 2, D = moon ? unit(q.dir!) : [0, 0, 0], maps = m.maps;
    const one = (x: number, y: number, k: number): number => { const v = (e.cy - y - 0.5) / e.F, dx0 = e.fx + e.ux * v, dy0 = e.fy + e.uy * v, dz0 = e.fz + e.uz * v;
      const k3 = k * 3, w = 1 / z[k], u = (x + 0.5 - e.cx) / e.F, nx = N[k3], ny = N[k3 + 1], nz = N[k3 + 2]; let X = e.px + w * (dx0 + e.rx * u), Y = e.py + w * (dy0 + e.ry * u), Z = e.pz + w * (dz0 + e.rz * u), lx: number, ly: number, lz: number, d: number; if (moon) { lx = -D[0]; ly = -D[1]; lz = -D[2]; d = 1; } else { lx = lx0 - X; ly = ly0 - Y; lz = lz0 - Z; const d2 = lx * lx + ly * ly + lz * lz; if (d2 > reach2) return 0; d = Math.sqrt(d2); lx /= d; ly /= d; lz /= d; }
      const nl = nx * lx + ny * ly + nz * lz; if (nl < -0.35) return 0; const grow = moon ? 0.02 : Math.max(0.006, d * 2.2 / S) * (1.4 - Math.max(0, nl)); X += nx * grow; Y += ny * grow; Z += nz * grow; const o = ((x & 3) + (y & 3) * 4) * TAPS; let lit = 0;
      if (cube) {
        // two directions across the ray
        const vx = X - lx0, vy = Y - ly0, vz = Z - lz0; let ax: number, ay: number, az: number; if (ly < 0.9 && ly > -0.9) { ax = lz; ay = 0; az = -lx; } else { ax = 0; ay = -lz; az = ly; } const il = 1 / Math.sqrt(ax * ax + ay * ay + az * az); ax *= il; ay *= il; az *= il; const bx = ly * az - lz * ay, by = lz * ax - lx * az, bz = lx * ay - ly * ax;
        const zz = Math.max(vx < 0 ? -vx : vx, vy < 0 ? -vy : vy, vz < 0 ? -vz : vz), wide = Math.max(soft * 0.9, d * 1.8 / S); let bl = 0, bn = 0; for (let i = o; i < o + TAPS; i += 2) { const p = TX[i] * wide, r = TY[i] * wide, t = peek(maps, S, half, vx + ax * p + bx * r, vy + ay * p + by * r, vz + az * p + bz * r); if (t > 1.012) { bl += zz / t; bn++; } }
        if (bn === 0) lit = 1; else { const mid = bl / bn, pen = Math.max(d * 1.6 / S, Math.min(0.5, soft * (zz - mid) / Math.max(0.05, mid))); if (bn === 4 && pen < wide * 1.1) lit = 0; else { let c = 0; const lim = 1.012 + pen * 0.06; for (let i = o; i < o + TAPS; i++) { const p = TX[i] * pen, r = TY[i] * pen; if (peek(maps, S, half, vx + ax * p + bx * r, vy + ay * p + by * r, vz + az * p + bz * r) <= lim) c++; } lit = c / TAPS; } }
      } else {
        const px = X - E0.px, py = Y - E0.py, pz = Z - E0.pz, dd = px * E0.fx + py * E0.fy + pz * E0.fz; if (!moon && dd < 0.02) return 0; const F = moon ? E0.F : E0.F / dd, su = half + (px * E0.rx + py * E0.ry + pz * E0.rz) * F, sv = half - (px * E0.ux + py * E0.uy + pz * E0.uz) * F, mine = moon ? 1000 - dd : 1 / dd; if (su < 1 || sv < 1 || su >= S - 1 || sv >= S - 1) return moon ? 1 : 0;
        let bl = 0, bn = 0; const wide = Math.max(1.2, (moon ? soft * 2.2 : soft * 0.9) * F); for (let i = 0; i < TAPS; i += 2) { const i1 = (su + TX[o + i] * wide) | 0, j1 = (sv + TY[o + i] * wide) | 0; if (i1 < 0 || j1 < 0 || i1 >= S || j1 >= S) continue; const t = M0[j1 * S + i1]; if (moon ? t > mine + 0.03 : t > mine * 1.012) { bl += moon ? t - mine : dd - 1 / t; bn++; } }
        if (!bn) { const t = M0[(sv | 0) * S + (su | 0)]; lit = (moon ? t > mine + 0.03 : t > mine * 1.012) ? 0 : 1; } else { const gap = bl / bn, pen = Math.max(1.3, Math.min(40, (moon ? gap * soft : soft * gap / Math.max(0.1, dd - gap)) * F)); let c = 0; for (let i = 0; i < TAPS; i++) { const i1 = (su + TX[o + i] * pen) | 0, j1 = (sv + TY[o + i] * pen) | 0; if (i1 < 0 || j1 < 0 || i1 >= S || j1 >= S) { c++; continue; } const t = M0[j1 * S + i1]; if (moon ? t <= mine + 0.03 + pen / F * 0.5 : t <= mine * (1.012 + pen / F * 0.06)) c++; } lit = c / TAPS; }
      }
      return lit;
    };
    // every second pixel in both directions first; between two that agree and lie on the same surface nothing has to be asked
    for (let y = 0; y < H; y += 2) for (let x = 0, k = y * W; x < W; x += 2, k += 2) sh[k] = Q[k] === 255 ? 0 : one(x, y, k);
    const zb = this.z, same = (a: number, b: number, k: number) => { if (Q[a] === 255 || Q[b] === 255 || Math.abs(sh[a] - sh[b]) > 0.001) return false; const r = zb[a] / zb[k], t = zb[b] / zb[k]; return r > 0.97 && r < 1.031 && t > 0.97 && t < 1.031 && N[a * 3] * N[k * 3] + N[a * 3 + 1] * N[k * 3 + 1] + N[a * 3 + 2] * N[k * 3 + 2] > 0.7; };
    for (let y = 0; y < H; y += 2) for (let x = 1, k = y * W + 1; x < W; x += 2, k += 2) sh[k] = Q[k] === 255 ? 0 : x + 1 < W && same(k - 1, k + 1, k) ? sh[k - 1] : one(x, y, k);
    for (let y = 1; y < H; y += 2) for (let x = 0, k = y * W; x < W; x++, k++) sh[k] = Q[k] === 255 ? 0 : y + 1 < H && same(k - W, k + W, k) ? sh[k - W] : one(x, y, k);
    // the 4 x 4 pattern becomes a smooth edge
    const zq = this.z; for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) { if (Q[k] === 255) { sh2[k] = 0; continue; } const a = zq[k]; let t = 0, c = 0; for (let i = -2; i < 2; i++) { const xx = x + i; if (xx < 0 || xx >= W) continue; const r = zq[k + i] / a; if (r > 0.985 && r < 1.015) { t += sh[k + i]; c++; } } sh2[k] = c ? t / c : sh[k]; }
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k++) { if (Q[k] === 255) { sh[k] = 0; continue; } const a = zq[k]; let t = 0, c = 0; for (let j = -2; j < 2; j++) { const yy = y + j; if (yy < 0 || yy >= H) continue; const i = k + j * W, r = zq[i] / a; if (r > 0.985 && r < 1.015) { t += sh2[i]; c++; } } sh[k] = c ? t / c : sh2[k]; }
  }

  /** The light of one lamp on everything. */
  private light(q: Lamp, e: Eye, sh: Float32Array | null) {
    const { W, H, z, N, C, Q, L, ao, mats } = this, moon = q.kind === 'moon', spot = q.kind === 'spot', D = q.dir ? unit(q.dir) : [0, -1, 0], reach = q.reach ?? 9, r2 = reach * reach, soft2 = Math.max(0.02, (q.soft ?? 0.05) ** 2 * 2), R = q.color[0] * q.power, G = q.color[1] * q.power, B = q.color[2] * q.power, in0 = spot ? Math.cos(q.cone![0] * Math.PI / 180) : 0, out0 = spot ? Math.cos(q.cone![1] * Math.PI / 180) : 0, { w: wrap, sp, ex, fz, tn } = mats;
    for (let y = 0, k = 0; y < H; y++) { const v = (e.cy - y - 0.5) / e.F, dx0 = e.fx + e.ux * v, dy0 = e.fy + e.uy * v, dz0 = e.fz + e.uz * v; for (let x = 0; x < W; x++, k++) {
      const m = Q[k]; if (m === 255) continue; const s = sh ? sh[k] : 1, wr = wrap[m]; if (s <= 0 && wr < 0.05) continue; const k3 = k * 3, w = 1 / z[k], u = (x + 0.5 - e.cx) / e.F, vx = -(dx0 + e.rx * u), vy = -(dy0 + e.ry * u), vz = -(dz0 + e.rz * u); let lx: number, ly: number, lz: number, at = 1; if (moon) { lx = -D[0]; ly = -D[1]; lz = -D[2]; } else { lx = q.at[0] - e.px + w * vx; ly = q.at[1] - e.py + w * vy; lz = q.at[2] - e.pz + w * vz; const d2 = lx * lx + ly * ly + lz * lz; if (d2 > r2) continue; const d = Math.sqrt(d2); lx /= d; ly /= d; lz /= d; const f = 1 - (d2 / r2) * (d2 / r2); at = f * f / (d2 + soft2); if (spot) { const c = -(lx * D[0] + ly * D[1] + lz * D[2]); if (c < out0) continue; const g = c > in0 ? 1 : (c - out0) / (in0 - out0); at *= g * g * (3 - 2 * g) * (0.75 + 0.25 * g); } }
      const nx = N[k3], ny = N[k3 + 1], nz = N[k3 + 2], nl = nx * lx + ny * ly + nz * lz;
      if (tn[m]) { // two flat tones with a clean edge between light and shadow, as in a drawn film. Metal gets a clean bright spot
        const v = smooth((nl + 0.03) / 0.17) * smooth((s - 0.22) / 0.5); if (v <= 0) continue; const f = v * at * (0.5 + 0.24 * Math.max(0, nl)); let gl = 0; if (sp[m] > 0.4) { const il = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz), hx = lx + vx * il, hy = ly + vy * il, hz = lz + vz * il, c = (nx * hx + ny * hy + nz * hz) / Math.sqrt(hx * hx + hy * hy + hz * hz); gl = smooth((c - 0.955) / 0.025) * 0.7 * v * at; }
        L[k3] += R * (C[k3] * f + gl); L[k3 + 1] += G * (C[k3 + 1] * f + gl); L[k3 + 2] += B * (C[k3 + 2] * f + gl); continue;
      }
      let d = nl > 0 ? nl * s : 0, red = 0; if (wr > 0) { const t = (nl + wr) / (1 + wr); if (t > 0) { const st = s * 0.85 + 0.15 * (nl > 0 ? s : 0), f = t * t * st; red = Math.max(0, f - d) * 0.9; d = Math.max(d, f * 0.8 + d * 0.2); } } if (d <= 0 && red <= 0) continue; d *= at * (0.55 + 0.45 * ao[k]); red *= at;
      // shine
      let shine = 0; if (nl > 0 && sp[m] > 0 && s > 0) { const il = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz); let hx = lx + vx * il, hy = ly + vy * il, hz = lz + vz * il; const h = 1 / Math.sqrt(hx * hx + hy * hy + hz * hz); let c = (nx * hx + ny * hy + nz * hz) * h; if (c > 0) { const n = ex[m]; for (let i = 0; i < n; i++) c *= c; const f = 1 - Math.max(0, (vx * hx + vy * hy + vz * hz) * il * h); shine = c * sp[m] * (1 + 4 * f * f * f) * s * at * Math.min(1, nl * 4); } }
      if (fz[m] > 0 && s > 0) { const il = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz), c = 1 - Math.abs((vx * nx + vy * ny + vz * nz) * il); d += fz[m] * c * c * c * at * s * Math.max(0, nl * 0.5 + 0.5); }
      const cr = C[k3], cg = C[k3 + 1], cb = C[k3 + 2]; L[k3] += R * (cr * (d + red) + shine); L[k3 + 1] += G * (cg * (d + red * 0.35) + shine); L[k3 + 2] += B * (cb * (d + red * 0.2) + shine);
    } }
  }

  /** Haze: far things fade, the air glows around a lamp, and rays stand in the dust. */
  private airOf(s: Shot, e: Eye) {
    const { W, H, z, Q, L, E } = this, a = s.air, w = W >> 2, h = H >> 2, glow = new Float32Array((w + 1) * (h + 1) * 3), lamps = s.lamps.filter(q => q.power > 0.0005 && ((q.haze ?? 0) > 0 || (q.shafts ?? 0) > 0));
    for (const q of lamps) {
      const beam = q.kind === 'spot' && !!q.cone && q.cone[1] < 30, rays = q.shafts ? q.shafts : beam ? (q.haze ?? 0) * 7 * (1 + 9 * s.air.dense) : 0, ball = beam ? 0.07 : 1, D = q.dir ? unit(q.dir) : [0, -1, 0], m = rays ? this.shades.get(q.id ?? String(s.lamps.indexOf(q))) : undefined, E0 = m?.eyes[0], reach2 = (q.reach ?? 9) ** 2, in0 = q.cone ? Math.cos(q.cone[0] * Math.PI / 180) : 0, out0 = q.cone ? Math.cos(q.cone[1] * Math.PI / 180) : 0;
      for (let y = 0, k = 0; y <= h; y++) for (let x = 0; x <= w; x++, k += 3) {
        const X = Math.min(W - 1, x * 4), Y = Math.min(H - 1, y * 4), i = Y * W + X, u = (X + 0.5 - e.cx) / e.F, v = (e.cy - Y - 0.5) / e.F; let dx = e.fx + e.ux * v + e.rx * u, dy = e.fy + e.uy * v + e.ry * u, dz = e.fz + e.uz * v + e.rz * u; const l = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= l; dy /= l; dz /= l; const far = Math.min(24, Q[i] === 255 ? 24 : l / z[i]); let sum = 0;
        if (q.kind !== 'moon' && (!rays || beam)) { // the glow of a lamp along the line of sight, counted exactly. A torch glows only a little to the side
          const lx = q.at[0] - e.px, ly = q.at[1] - e.py, lz = q.at[2] - e.pz, b = lx * dx + ly * dy + lz * dz, c = Math.sqrt(Math.max(0.0016, lx * lx + ly * ly + lz * lz - b * b)); sum = (Math.atan((far - b) / c) + Math.atan(b / c)) / c * (q.haze ?? 0) * 0.08 * ball; }
        if (rays) { const steps = 22, j0 = ((x * 7 + y * 13) % 16) / 16, glowed = sum; sum = 0; let t0 = 0, t1 = far; if (q.kind === 'moon') t1 = Math.min(far, 14); const dt = (t1 - t0) / steps; for (let j = 0; j < steps; j++) { const t = t0 + (j + j0) * dt, px = e.px + dx * t, py = e.py + dy * t, pz = e.pz + dz * t; if (a.room && q.kind === 'moon' && (px < a.room[0] || px > a.room[2] || pz < a.room[1] || pz > a.room[3])) continue; let g = 1; if (q.kind !== 'moon') { const lx = q.at[0] - px, ly = q.at[1] - py, lz = q.at[2] - pz, d2 = lx * lx + ly * ly + lz * lz; if (d2 > reach2) continue; g = (1 - d2 / reach2) / (d2 + 0.12); if (q.cone) { const c = -(lx * D[0] + ly * D[1] + lz * D[2]) / Math.sqrt(d2); if (c < out0) continue; const f = c > in0 ? 1 : (c - out0) / (in0 - out0); g *= f * f; } }
            if (E0 && m) { if (q.kind === 'lamp') { const vx = px - q.at[0], vy = py - q.at[1], vz = pz - q.at[2]; if (peek(m.maps, m.S, m.S / 2, vx, vy, vz) > 1.02) continue; } else { const ax = px - E0.px, ay = py - E0.py, az = pz - E0.pz, dd = ax * E0.fx + ay * E0.fy + az * E0.fz; if (dd < 0.02) continue; const F = E0.ortho ? E0.F : E0.F / dd, su = (E0.cx + (ax * E0.rx + ay * E0.ry + az * E0.rz) * F) | 0, sv = (E0.cy - (ax * E0.ux + ay * E0.uy + az * E0.uz) * F) | 0; if (su < 0 || sv < 0 || su >= m.S || sv >= m.S) { if (!E0.ortho) continue; } else if (m.maps[0][sv * m.S + su] > (E0.ortho ? 1000 - dd + 0.02 : 1 / dd * 1.01)) continue; } }
            sum += g * dt; } sum = sum * rays * 0.1 + glowed; }
        glow[k] += sum * q.color[0] * q.power; glow[k + 1] += sum * q.color[1] * q.power; glow[k + 2] += sum * q.color[2] * q.power;
      }
    }
    if (lamps.length) blur3(glow, w + 1, h + 1, 2);
    const [fr, fg, fb] = a.fog, den = a.dense, low = a.low ?? 0;
    for (let y = 0, k = 0; y < H; y++) { const v = (e.cy - y - 0.5) / e.F, gy = y / 4, y0 = gy | 0, wy = gy - y0, dy0 = e.fy + e.uy * v; for (let x = 0; x < W; x++, k++) {
      const k3 = k * 3, u = (x + 0.5 - e.cx) / e.F, sky = Q[k] === 255, d = sky ? 60 : 1 / z[k], hgt = e.py + d * (dy0 + e.ry * u); let f = den * d; if (low > 0) { const mid = (hgt + e.py) * 0.5; f += low * d * Math.exp(-Math.max(0, mid) * 1.1); } f = 1 - Math.exp(-f); const g = 1 - f; if (sky) { E[k3] = E[k3] * (1 - f * 0.85) + fr * f * 0.85; E[k3 + 1] = E[k3 + 1] * (1 - f * 0.85) + fg * f * 0.85; E[k3 + 2] = E[k3 + 2] * (1 - f * 0.85) + fb * f * 0.85; L[k3] = L[k3 + 1] = L[k3 + 2] = 0; } else { L[k3] = L[k3] * g + fr * f; L[k3 + 1] = L[k3 + 1] * g + fg * f; L[k3 + 2] = L[k3 + 2] * g + fb * f; }
      if (lamps.length) { const gx = x / 4, x0 = gx | 0, wx = gx - x0, i = (y0 * (w + 1) + x0) * 3, j = i + (w + 1) * 3, a0 = (1 - wx) * (1 - wy), a1 = wx * (1 - wy), a2 = (1 - wx) * wy, a3 = wx * wy; L[k3] += glow[i] * a0 + glow[i + 3] * a1 + glow[j] * a2 + glow[j + 3] * a3; L[k3 + 1] += glow[i + 1] * a0 + glow[i + 4] * a1 + glow[j + 1] * a2 + glow[j + 4] * a3; L[k3 + 2] += glow[i + 2] * a0 + glow[i + 5] * a1 + glow[j + 2] * a2 + glow[j + 5] * a3; }
    } }
  }

  /** The soft lens: things before and behind the sharp distance melt away, as in a photo of a small model. */
  private lensOf(s: Shot, e: Eye) {
    const { W, H, z, Q, L, C, N } = this, focus = s.lens.focus ?? 3, A = s.lens.blur! * H * 0.012, coc = this.sh; void e; let most = 0;
    for (let k = 0; k < W * H; k++) { const d = Q[k] === 255 ? 40 : 1 / z[k]; let c = A * (d - focus) / d; if (c < -A * 1.2) c = -A * 1.2; coc[k] = c; const q = c < 0 ? -c : c; if (q > most) most = q; } if (most < 0.7) return;
    // half size, 24 looks in a round: the bright ones make discs
    const w = W >> 1, h = H >> 1, half = N, hc = this.sh2; for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) { const i = y * 2 * W + x * 2, a = i * 3, b = a + 3, c = a + W * 3, d = c + 3; half[k * 3] = (L[a] + L[b] + L[c] + L[d]) / 4; half[k * 3 + 1] = (L[a + 1] + L[b + 1] + L[c + 1] + L[d + 1]) / 4; half[k * 3 + 2] = (L[a + 2] + L[b + 2] + L[c + 2] + L[d + 2]) / 4; hc[k] = coc[i] / 2; }
    const n = 28, ox = new Float32Array(n), oy = new Float32Array(n), rr = new Float32Array(n); for (let i = 0; i < n; i++) { const r = Math.sqrt((i + 0.6) / n), a = i * 2.39996; ox[i] = Math.cos(a) * r; oy[i] = Math.sin(a) * r; rr[i] = r; }
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) { const me = hc[k], am = Math.abs(me), R = Math.min(22, Math.max(am, most / 2 * 0.9)); let r = half[k * 3], g = half[k * 3 + 1], b = half[k * 3 + 2], t = 1; if (R > 0.4) for (let i = 0; i < n; i++) { const X = x + ox[i] * R, Y = y + oy[i] * R; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = (Y | 0) * w + (X | 0), o = hc[j], ao = o < 0 ? -o : o, need = rr[i] * R, lim = o > me ? Math.min(ao, am + 0.6) : ao; let q = (lim - need + 1) * 0.8; if (q <= 0) continue; if (q > 1) q = 1; r += half[j * 3] * q; g += half[j * 3 + 1] * q; b += half[j * 3 + 2] * q; t += q; } C[k * 3] = r / t; C[k * 3 + 1] = g / t; C[k * 3 + 2] = b / t; }
    for (let y = 0, k = 0; y < H; y++) { const gy = Math.min(h - 1.001, Math.max(0, y / 2 - 0.25)), y0 = gy | 0, wy = gy - y0; for (let x = 0; x < W; x++, k++) { let near = 0; const gx = Math.min(w - 1.001, Math.max(0, x / 2 - 0.25)), x0 = gx | 0, wx = gx - x0, i = (y0 * w + x0), c = Math.abs(coc[k]); if (hc[i] < -0.5) near = Math.min(1, -hc[i] / 1.5); const f = Math.max(near, clamp((c - 0.6) / 1.4)); if (f <= 0) continue; const j = i + w, a0 = (1 - wx) * (1 - wy) * f, a1 = wx * (1 - wy) * f, a2 = (1 - wx) * wy * f, a3 = wx * wy * f, k3 = k * 3, o = 1 - f; L[k3] = L[k3] * o + C[i * 3] * a0 + C[i * 3 + 3] * a1 + C[j * 3] * a2 + C[j * 3 + 3] * a3; L[k3 + 1] = L[k3 + 1] * o + C[i * 3 + 1] * a0 + C[i * 3 + 4] * a1 + C[j * 3 + 1] * a2 + C[j * 3 + 4] * a3; L[k3 + 2] = L[k3 + 2] * o + C[i * 3 + 2] * a0 + C[i * 3 + 5] * a1 + C[j * 3 + 2] * a2 + C[j * 3 + 5] * a3; } }
  }

  /** Glow around bright things, dark corners of the picture, the colours of film, soft edges. */
  private develop(s: Shot) {
    const { W, H, L, out } = this, g = s.grade, w = W >> 2, h = H >> 2, b = new Float32Array(w * h * 3), X = g.exposure;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 3) { let r = 0, q = 0, c = 0; for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) { const o = ((y * 4 + j) * W + x * 4 + i) * 3; r += Math.min(L[o] * X, 9); q += Math.min(L[o + 1] * X, 9); c += Math.min(L[o + 2] * X, 9); } r /= 16; q /= 16; c /= 16; const l = r * 0.3 + q * 0.55 + c * 0.15, f = l / (l + 0.9); b[k] = r * f; b[k + 1] = q * f; b[k + 2] = c * f; }
    const wide = new Float32Array(b); blur3(b, w, h, 3); blur3(b, w, h, 3); blur3(wide, w, h, Math.round(h / 14)); blur3(wide, w, h, Math.round(h / 14)); const T = TONE(g), P = out;
    for (let y = 0, k = 0; y < H; y++) { const gy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / 4 - 0.5)), y0 = gy | 0, wy = gy - y0, vy = (y + 0.5) / H * 2 - 1; for (let x = 0; x < W; x++, k++) {
      const k3 = k * 3, gx = Math.min(w - 1.001, Math.max(0, (x + 0.5) / 4 - 0.5)), x0 = gx | 0, wx = gx - x0, i = (y0 * w + x0) * 3, j = i + w * 3, a0 = (1 - wx) * (1 - wy), a1 = wx * (1 - wy), a2 = (1 - wx) * wy, a3 = wx * wy, vx = (x + 0.5) / W * 2 - 1, vig = 1 - g.vignette * smooth((vx * vx * 0.62 + vy * vy * 0.55 - 0.18) / 1.05), m = X * vig, G = g.glow;
      const r = L[k3] * m + G * (b[i] * a0 + b[i + 3] * a1 + b[j] * a2 + b[j + 3] * a3 + 1.25 * (wide[i] * a0 + wide[i + 3] * a1 + wide[j] * a2 + wide[j + 3] * a3)) * vig, q = L[k3 + 1] * m + G * (b[i + 1] * a0 + b[i + 4] * a1 + b[j + 1] * a2 + b[j + 4] * a3 + 0.8 * (wide[i + 1] * a0 + wide[i + 4] * a1 + wide[j + 1] * a2 + wide[j + 4] * a3)) * vig, c = L[k3 + 2] * m + G * (b[i + 2] * a0 + b[i + 5] * a1 + b[j + 2] * a2 + b[j + 5] * a3 + 0.7 * (wide[i + 2] * a0 + wide[i + 5] * a1 + wide[j + 2] * a2 + wide[j + 5] * a3)) * vig;
      const l = r * 0.27 + q * 0.62 + c * 0.11, sh = 1 / (1 + l * 7), k4 = k * 4, hi = 1 - sh, R = lerp(l, r, g.color) * (g.cold[0] * sh + g.warm[0] * hi), Gg = lerp(l, q, g.color) * (g.cold[1] * sh + g.warm[1] * hi), B = lerp(l, c, g.color) * (g.cold[2] * sh + g.warm[2] * hi);
      P[k4] = T[Math.min(4095, Math.max(0, R * 512)) | 0]; P[k4 + 1] = T[Math.min(4095, Math.max(0, Gg * 512)) | 0]; P[k4 + 2] = T[Math.min(4095, Math.max(0, B * 512)) | 0]; P[k4 + 3] = 255;
    } }
    this.edges();
  }
  /** Takes the steps out of slanted edges. */
  private edges() {
    const { W, H, out: P } = this, l = this.sh, o = this.id; for (let k = 0, i = 0; k < W * H; k++, i += 4) l[k] = P[i] * 0.3 + P[i + 1] * 0.59 + P[i + 2] * 0.11; const src = new Uint32Array(P.buffer.slice(0)), d = new Uint8Array(src.buffer); void o;
    for (let y = 1; y < H - 1; y++) for (let x = 1, k = y * W + 1; x < W - 1; x++, k++) {
      const m = l[k], n = l[k - W], s = l[k + W], e = l[k + 1], w = l[k - 1], hi = Math.max(m, n, s, e, w), lo = Math.min(m, n, s, e, w); if (hi - lo < Math.max(6, hi * 0.11)) continue; const nw = l[k - W - 1], ne = l[k - W + 1], sw = l[k + W - 1], se = l[k + W + 1]; let dx = -((nw + ne) - (sw + se)), dy = (nw + sw) - (ne + se); const red = Math.max((nw + ne + sw + se) * 0.03125, 2), q = 1 / (Math.min(Math.abs(dx), Math.abs(dy)) + red); dx = clamp(dx * q, -6, 6); dy = clamp(dy * q, -6, 6);
      let r1 = 0, g1 = 0, b1 = 0, r2 = 0, g2 = 0, b2 = 0; for (let i = 0; i < 4; i++) { const f = i === 0 ? -1 / 6 : i === 1 ? 1 / 6 : i === 2 ? -0.5 : 0.5, X = clamp(x + dx * f, 0, W - 1.001), Y = clamp(y + dy * f, 0, H - 1.001), x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, a = (y0 * W + x0) * 4, b = a + W * 4, w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy, R = d[a] * w0 + d[a + 4] * w1 + d[b] * w2 + d[b + 4] * w3, G = d[a + 1] * w0 + d[a + 5] * w1 + d[b + 1] * w2 + d[b + 5] * w3, B = d[a + 2] * w0 + d[a + 6] * w1 + d[b + 2] * w2 + d[b + 6] * w3; if (i < 2) { r1 += R / 2; g1 += G / 2; b1 += B / 2; } r2 += R / 4; g2 += G / 4; b2 += B / 4; }
      const L2 = r2 * 0.3 + g2 * 0.59 + b2 * 0.11, i = k * 4; if (L2 < lo || L2 > hi) { P[i] = r1; P[i + 1] = g1; P[i + 2] = b1; } else { P[i] = r2; P[i + 1] = g2; P[i + 2] = b2; }
    }
  }
}
/** How much a triangle lies flat: 1 = like a table. */
function flat3(r: Float32Array, a: number, b: number, c: number) { const x1 = r[b] - r[a], y1 = r[b + 1] - r[a + 1], z1 = r[b + 2] - r[a + 2], x2 = r[c] - r[a], y2 = r[c + 1] - r[a + 1], z2 = r[c + 2] - r[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; return Math.abs(y) / (Math.sqrt(x * x + y * y + z * z) || 1); }
/** Looks into the six shadow pictures of a lamp: more than 1 = something stands nearer to the lamp. */
function peek(maps: Float32Array[], S: number, half: number, px: number, py: number, pz: number): number {
  const X1 = px < 0 ? -px : px, Y1 = py < 0 ? -py : py, Z1 = pz < 0 ? -pz : pz; let f: number, ma: number, su: number, sv: number; if (X1 >= Y1 && X1 >= Z1) { ma = X1; if (px > 0) { f = 0; su = pz; } else { f = 1; su = -pz; } sv = py; } else if (Y1 >= Z1) { ma = Y1; if (py > 0) { f = 2; su = px; sv = pz; } else { f = 3; su = px; sv = -pz; } } else { ma = Z1; if (pz > 0) { f = 4; su = -px; } else { f = 5; su = px; } sv = py; }
  const h = half / ma; let i = (half + su * h) | 0, j = (half - sv * h) | 0; if (i < 0) i = 0; else if (i >= S) i = S - 1; if (j < 0) j = 0; else if (j >= S) j = S - 1; return maps[f][j * S + i] * ma;
}
/** Colour of the sky in one direction: darker above, a glow at the end of the world, stars, a moon with a ring of light, torn clouds. */
function skyAt(q: Sky, x: number, y: number, z: number, E: Float32Array, o: number) {
  const l = 1 / Math.sqrt(x * x + y * y + z * z); x *= l; y *= l; z *= l; const t = smooth(clamp(y * 1.7 + 0.12)), n = q.glow ? Math.exp(-Math.max(0, y) * 9) : 0; let r = lerp(q.low[0], q.top[0], t), g = lerp(q.low[1], q.top[1], t), b = lerp(q.low[2], q.top[2], t); if (n > 0) { r += q.glow![0] * n; g += q.glow![1] * n; b += q.glow![2] * n; }
  let c = 0; if (q.clouds && y > 0.01) { const f = 1.6 / (y + 0.22), u = x * f, v = z * f; c = noise3(u * 1.3 + 7, 2, v * 1.3) * 0.6 + noise3(u * 3.1, 5, v * 3.1) * 0.28 + noise3(u * 7.3, 9, v * 7.3) * 0.13; c = smooth((c + q.clouds * 0.5 - 0.18) / 0.42) * smooth(y / 0.12); }
  let m = 0; if (q.moon) { const d = q.moon.dir, k = x * d[0] + y * d[1] + z * d[2]; if (k > 0) { const a = Math.sqrt(Math.max(0, 2 - 2 * k)), s = q.moon.size, disc = smooth((s - a) / (s * 0.08)), spots = 0.86 + 0.2 * noise3((x - d[0]) / s * 2.2 + 9, (y - d[1]) / s * 2.2, (z - d[2]) / s * 2.2); m = disc * spots * (1 - c * 0.75) * 1.0; const ring = 0.05 / (1 + (a / s) * (a / s) * 0.55) + 0.012 / (1 + a * a * 30); r += q.moon.color[0] * (m + ring * (1 + c)); g += q.moon.color[1] * (m + ring * (1 + c)); b += q.moon.color[2] * (m + ring * (1 + c)); } }
  if (q.stars && y > 0 && c < 0.9) { const G = 90, i = Math.floor(x * G), j = Math.floor(y * G), k = Math.floor(z * G); let h = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; if ((h & 255) < 9) { const fx = x * G - i - 0.5, fy = y * G - j - 0.5, fz = z * G - k - 0.5, w = Math.exp(-(fx * fx + fy * fy + fz * fz) * 34) * q.stars * (0.3 + ((h >>> 9) & 255) / 255) * (1 - c) * smooth(y * 4); r += w; g += w; b += w * 1.15; } }
  if (c > 0) { const k = 0.35 + (m ? 0.4 : 0); r = lerp(r, q.low[0] * 1.5 + r * k, c * 0.8); g = lerp(g, q.low[1] * 1.5 + g * k, c * 0.8); b = lerp(b, q.low[2] * 1.45 + b * k, c * 0.8); }
  E[o] = r; E[o + 1] = g; E[o + 2] = b;
}
/** The number of a material in this picture. */
interface Mats { list: Mat[]; at: Map<Mat, number>; w: Float32Array; sp: Float32Array; ex: Uint8Array; fz: Float32Array; tn: Uint8Array }
function own2(q: Mats, m: Mat): number { let i = q.at.get(m); if (i === undefined) { i = q.list.length; if (i > 250) throw new Error('too many materials'); q.list.push(m); q.at.set(m, i); q.w[i] = m.wrap ?? 0.08; const r = m.rough ?? 0.7; q.ex[i] = Math.round(lerp(9.5, 2.2, Math.pow(r, 0.7))); q.sp[i] = (m.spec ?? 0.04) * lerp(9, 1, Math.pow(r, 0.5)); q.fz[i] = m.fuzz ?? 0; q.tn[i] = m.toon ? 1 : 0; } return i; }
/** A quick soft blur of a small picture with three colours: three box passes. */
export function blur3(a: Float32Array, w: number, h: number, r: number) {
  if (r < 1) return; const b = new Float32Array(a.length), q = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) for (let c = 0; c < 3; c++) { let s = 0; const o = y * w * 3 + c; for (let i = -r; i <= r; i++) s += a[o + Math.min(w - 1, Math.max(0, i)) * 3]; for (let x = 0; x < w; x++) { b[o + x * 3] = s * q; s += a[o + Math.min(w - 1, x + r + 1) * 3] - a[o + Math.max(0, x - r) * 3]; } }
  for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; const o = x * 3 + c, W = w * 3; for (let i = -r; i <= r; i++) s += b[o + Math.min(h - 1, Math.max(0, i)) * W]; for (let y = 0; y < h; y++) { a[o + y * W] = s * q; s += b[o + Math.min(h - 1, y + r + 1) * W] - b[o + Math.max(0, y - r) * W]; } }
}
const tones = new Map<string, Uint8Array>();
/** From light to a number on the screen, with the soft shoulder of film. */
function TONE(g: Grade): Uint8Array { const key = `${g.contrast}`, hit = tones.get(key); if (hit) return hit; const t = new Uint8Array(4096); for (let i = 0; i < 4096; i++) { let x = i / 512; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); x = clamp(x); let v = x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; v = lerp(v, smooth(v), g.contrast); t[i] = Math.round(v * 255); } tones.set(key, t); return t; }
