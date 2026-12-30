// Shapes of the clay world: a small set of builders that make triangles. Everything looks made by hand: round edges, a little uneven.
// Metres. x = right, y = up, z = to the front of the stage. A mesh keeps its own "rest" place, so that the grain of the clay sticks to it when it moves.
import { hashStr, hex, lerp, rng } from '../../src/util.ts';

export type V3 = [number, number, number];
export type M34 = Float64Array;            // 3 rows of 4: turn and place
export interface Mat {
  id: string;
  rough?: number;                          // 0 = mirror, 1 = dull
  spec?: number;                           // how strong the shine is
  clay?: number;                           // depth of finger marks
  wrap?: number;                           // soft light around the edge (skin, wax)
  glow?: V3;                               // gives light by itself
  tex?: string;                            // name of a painted surface (surface.ts)
  round?: boolean;                         // the painted surface goes round the body (clothes)
  kind?: 'eye' | 'flame' | 'glass' | 'ink'; // drawn in an own way. ink = the dark line of the toon drawing: no light falls on it
  toon?: boolean;                          // two flat tones instead of soft light: the people of the toon drawing
  two?: boolean;                           // both sides are visible (cloth, leaves)
  noShadow?: boolean;                      // throws no shadow (glass, flame)
  noSee?: boolean;                         // only throws a shadow (roof over a room)
  fuzz?: number;                           // light that catches in wool and hair
}
export interface Mesh { p: Float32Array; n: Float32Array; c: Float32Array; uv: Float32Array | null; r: Float32Array | null; i: Uint32Array; mat: Mat }

export const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
export const col = (c: string | V3): V3 => { if (typeof c !== 'string') return c; const [r, g, b] = hex(c); return [lin(r), lin(g), lin(b)]; };

// ------------------------------------------------------------------ places and turns
export const ident = (): M34 => Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0);
export const mul = (a: M34, b: M34): M34 => { const o = new Float64Array(12); for (let r = 0; r < 3; r++) { const k = r * 4; for (let c = 0; c < 4; c++) o[k + c] = a[k] * b[c] + a[k + 1] * b[4 + c] + a[k + 2] * b[8 + c] + (c === 3 ? a[k + 3] : 0); } return o; };
export const move = (x: number, y: number, z: number): M34 => Float64Array.of(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z);
export const size = (x: number, y = x, z = x): M34 => Float64Array.of(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0);
export const turnX = (a: number): M34 => { const c = Math.cos(a), s = Math.sin(a); return Float64Array.of(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0); };
export const turnY = (a: number): M34 => { const c = Math.cos(a), s = Math.sin(a); return Float64Array.of(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0); };
export const turnZ = (a: number): M34 => { const c = Math.cos(a), s = Math.sin(a); return Float64Array.of(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0); };
export const all = (...m: M34[]): M34 => m.reduce(mul);
export const at = (m: M34, x: number, y: number, z: number): V3 => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
export const dir = (m: M34, x: number, y: number, z: number): V3 => [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** The shortest turn that brings direction a to direction b. */
export function aim(a: V3, b: V3): M34 {
  const u = unit(a), v = unit(b), c = dot(u, v); if (c > 0.999999) return ident(); let k = cross(u, v); if (c < -0.99999) { k = unit(Math.abs(u[0]) < 0.8 ? cross(u, [1, 0, 0]) : cross(u, [0, 1, 0])); return spin(k, Math.PI); }
  const q = 1 / (1 + c), [x, y, z] = k; return Float64Array.of(x * x * q + c, x * y * q - z, x * z * q + y, 0, x * y * q + z, y * y * q + c, y * z * q - x, 0, x * z * q - y, y * z * q + x, z * z * q + c, 0);
}
export function spin(axis: V3, a: number): M34 { const [x, y, z] = unit(axis), c = Math.cos(a), s = Math.sin(a), q = 1 - c; return Float64Array.of(x * x * q + c, x * y * q - z * s, x * z * q + y * s, 0, x * y * q + z * s, y * y * q + c, y * z * q - x * s, 0, x * z * q - y * s, y * z * q + x * s, z * z * q + c, 0); }

// ------------------------------------------------------------------ smooth noise in space, for uneven hands
const P = new Uint8Array(512); { const r = rng('clay'), a = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const val = (x: number, y: number, z: number) => P[P[P[x & 255] + (y & 255)] + (z & 255)] / 127.5 - 1;
export function noise3(x: number, y: number, z: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
  return lerp(lerp(lerp(val(X, Y, Z), val(X + 1, Y, Z), u), lerp(val(X, Y + 1, Z), val(X + 1, Y + 1, Z), u), v), lerp(lerp(val(X, Y, Z + 1), val(X + 1, Y, Z + 1), u), lerp(val(X, Y + 1, Z + 1), val(X + 1, Y + 1, Z + 1), u), v), w);
}

// ------------------------------------------------------------------ meshes
export const count = (m: Mesh) => m.p.length / 3;
export function place(m: Mesh, t: M34, keep = true): Mesh {
  const n = m.p.length, p = new Float32Array(n), q = new Float32Array(n), a = t; let flip = a[0] * (a[5] * a[10] - a[6] * a[9]) - a[1] * (a[4] * a[10] - a[6] * a[8]) + a[2] * (a[4] * a[9] - a[5] * a[8]) < 0;
  // normals need the inverse transpose when the size is not the same in every direction
  const cx = [a[5] * a[10] - a[6] * a[9], a[6] * a[8] - a[4] * a[10], a[4] * a[9] - a[5] * a[8], a[2] * a[9] - a[1] * a[10], a[0] * a[10] - a[2] * a[8], a[1] * a[8] - a[0] * a[9], a[1] * a[6] - a[2] * a[5], a[2] * a[4] - a[0] * a[6], a[0] * a[5] - a[1] * a[4]], sg = flip ? -1 : 1;
  for (let i = 0; i < n; i += 3) {
    const x = m.p[i], y = m.p[i + 1], z = m.p[i + 2]; p[i] = a[0] * x + a[1] * y + a[2] * z + a[3]; p[i + 1] = a[4] * x + a[5] * y + a[6] * z + a[7]; p[i + 2] = a[8] * x + a[9] * y + a[10] * z + a[11];
    const u = m.n[i], v = m.n[i + 1], w = m.n[i + 2]; let X = (cx[0] * u + cx[1] * v + cx[2] * w) * sg, Y = (cx[3] * u + cx[4] * v + cx[5] * w) * sg, Z = (cx[6] * u + cx[7] * v + cx[8] * w) * sg; const l = Math.hypot(X, Y, Z) || 1; q[i] = X / l; q[i + 1] = Y / l; q[i + 2] = Z / l;
  }
  let idx = m.i; if (flip) { idx = new Uint32Array(m.i); for (let k = 0; k < idx.length; k += 3) { const s = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = s; } }
  return { p, n: q, c: m.c, uv: m.uv, r: keep ? m.r ?? m.p : null, i: idx, mat: m.mat };
}
export function join(list: Mesh[], mat = list[0].mat): Mesh {
  const N = list.reduce((s, m) => s + m.p.length, 0), T = list.reduce((s, m) => s + m.i.length, 0), uv = list.some(m => m.uv), rr = list.some(m => m.r), o: Mesh = { p: new Float32Array(N), n: new Float32Array(N), c: new Float32Array(N), uv: uv ? new Float32Array(N / 3 * 2) : null, r: rr ? new Float32Array(N) : null, i: new Uint32Array(T), mat }; let a = 0, t = 0;
  for (const m of list) { o.p.set(m.p, a); o.n.set(m.n, a); o.c.set(m.c, a); if (o.uv && m.uv) o.uv.set(m.uv, a / 3 * 2); if (o.r) o.r.set(m.r ?? m.p, a); const v = a / 3; for (let k = 0; k < m.i.length; k++) o.i[t + k] = m.i[k] + v; a += m.p.length; t += m.i.length; }
  return o;
}
/** New smooth normals from the triangles. */
export function normals(m: Mesh, weld = true): Mesh {
  const n = m.n.fill(0), p = m.p; for (let k = 0; k < m.i.length; k += 3) { const a = m.i[k] * 3, b = m.i[k + 1] * 3, c = m.i[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; } }
  if (weld) { const same = new Map<string, number[]>(); for (let i = 0; i < p.length; i += 3) { const k = `${Math.round(p[i] * 4e3)},${Math.round(p[i + 1] * 4e3)},${Math.round(p[i + 2] * 4e3)}`, l = same.get(k); if (l) l.push(i); else same.set(k, [i]); } for (const l of same.values()) if (l.length > 1) { let x = 0, y = 0, z = 0; for (const i of l) { x += n[i]; y += n[i + 1]; z += n[i + 2]; } for (const i of l) { n[i] = x; n[i + 1] = y; n[i + 2] = z; } } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return m;
}
/** Makes a surface uneven, as if fingers pressed it. */
export function dent(m: Mesh, amount: number, scale = 7, seed = 0): Mesh {
  if (!m.r) m.r = new Float32Array(m.p); for (let i = 0; i < m.p.length; i += 3) { const x = m.r[i] * scale + seed * 7.3, y = m.r[i + 1] * scale, z = m.r[i + 2] * scale + seed * 3.1, d = (noise3(x, y, z) + 0.45 * noise3(x * 2.3 + 5, y * 2.3, z * 2.3)) * amount; m.p[i] += m.n[i] * d; m.p[i + 1] += m.n[i + 1] * d; m.p[i + 2] += m.n[i + 2] * d; } return normals(m);
}
export function paint(m: Mesh, f: (x: number, y: number, z: number, c: V3) => V3): Mesh { const c = new Float32Array(m.c.length); for (let i = 0; i < c.length; i += 3) { const q = f(m.p[i], m.p[i + 1], m.p[i + 2], [m.c[i], m.c[i + 1], m.c[i + 2]]); c[i] = q[0]; c[i + 1] = q[1]; c[i + 2] = q[2]; } m.c = c; return m; }
const tinted = (n: number, c: V3) => { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = c[0]; o[i * 3 + 1] = c[1]; o[i * 3 + 2] = c[2]; } return o; };

/** A net of points: rows x columns. Closed in one direction when "round". */
export function net(rows: number, cols: number, f: (u: number, v: number) => V3, mat: Mat, c: string | V3, uv?: (u: number, v: number) => [number, number], smooth = true): Mesh {
  const n = (rows + 1) * (cols + 1), p = new Float32Array(n * 3), t = uv ? new Float32Array(n * 2) : null, idx = new Uint32Array(rows * cols * 6); let k = 0;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = i / cols, v = j / rows, q = f(u, v), a = j * (cols + 1) + i; p[a * 3] = q[0]; p[a * 3 + 1] = q[1]; p[a * 3 + 2] = q[2]; if (t) { const w = uv!(u, v); t[a * 2] = w[0]; t[a * 2 + 1] = w[1]; } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, d = a + cols + 1, e = d + 1; idx[k++] = a; idx[k++] = b; idx[k++] = e; idx[k++] = a; idx[k++] = e; idx[k++] = d; }
  return normals({ p, n: new Float32Array(n * 3), c: tinted(n, col(c)), uv: t, r: null, i: idx, mat }, smooth);
}
/** A flat board: 4 corners, seen from the side where they run against the clock. uvSize = metres of the painted surface in each direction. */
export function sheet(a: V3, b: V3, c: V3, d: V3, mat: Mat, color: string | V3, cells = 1, uvOf?: (u: number, v: number) => [number, number]): Mesh {
  const w = len(sub(b, a)), h = len(sub(d, a)); return net(Math.max(1, Math.round(cells * h)), Math.max(1, Math.round(cells * w)), (u, v) => mix3(mix3(a, b, u), mix3(d, c, u), v), mat, color, uvOf ?? ((u, v) => [u * w, v * h]), false);
}
/** A block with round edges. The middle of its foot is at 0, 0, 0. */
export function block(w: number, h: number, d: number, mat: Mat, c: string | V3, o: { round?: number; dent?: number; seed?: number; fine?: number } = {}): Mesh {
  const r = Math.min(o.round ?? 0.02, w / 2.02, h / 2.02, d / 2.02), step = o.fine ?? 0.12, list: Mesh[] = [], ax: [V3, V3, V3, number, number, number][] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1], w, h, d], [[-1, 0, 0], [0, 1, 0], [0, 0, -1], w, h, d], [[0, 0, -1], [0, 1, 0], [1, 0, 0], d, h, w], [[0, 0, 1], [0, 1, 0], [-1, 0, 0], d, h, w], [[1, 0, 0], [0, 0, -1], [0, 1, 0], w, d, h], [[1, 0, 0], [0, 0, 1], [0, -1, 0], w, d, h]];
  const line = (L: number) => { const n = Math.max(1, Math.round((L - 2 * r) / step)), a = [-L / 2, -L / 2 + r * 0.35, -L / 2 + r]; for (let i = 1; i < n; i++) a.push(-L / 2 + r + (L - 2 * r) * i / n); a.push(L / 2 - r, L / 2 - r * 0.35, L / 2); return a; };
  for (const [U, V, N, lu, lv, ln] of ax) {
    const us = line(lu), vs = line(lv), m = net(vs.length - 1, us.length - 1, (u, v) => { const a = us[Math.round(u * (us.length - 1))], b = vs[Math.round(v * (vs.length - 1))]; return [U[0] * a + V[0] * b + N[0] * ln / 2, U[1] * a + V[1] * b + N[1] * ln / 2, U[2] * a + V[2] * b + N[2] * ln / 2]; }, mat, c, undefined, false);
    list.push(m);
  }
  const m = join(list, mat), hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, n = m.n;   // push the corners onto a ball: that is a round edge
  for (let i = 0; i < m.p.length; i += 3) { const x = m.p[i], y = m.p[i + 1], z = m.p[i + 2], qx = Math.max(-hx, Math.min(hx, x)), qy = Math.max(-hy, Math.min(hy, y)), qz = Math.max(-hz, Math.min(hz, z)); let dx = x - qx, dy = y - qy, dz = z - qz; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; m.p[i] = qx + dx * r; m.p[i + 1] = qy + dy * r + h / 2; m.p[i + 2] = qz + dz * r; n[i] = dx; n[i + 1] = dy; n[i + 2] = dz; }
  m.r = new Float32Array(m.p); return o.dent ? dent(m, o.dent, 5, o.seed ?? 0) : m;
}
/** A turned shape, like on a potter's wheel: [radius, height] from bottom to top. */
export function lathe(profile: [number, number][], mat: Mat, c: string | V3, seg = 28, wobble = 0): Mesh {
  const m = net(profile.length - 1, seg, (u, v) => { const [r, y] = profile[Math.round(v * (profile.length - 1))], a = -u * Math.PI * 2, k = 1 + (wobble ? wobble * noise3(Math.cos(a) * 1.7 + 4, y * 9, Math.sin(a) * 1.7) : 0); return [Math.cos(a) * r * k, y, Math.sin(a) * r * k]; }, mat, c); m.r = new Float32Array(m.p); return m;
}
/** Makes a line of corner points round. */
export function curve(pts: [number, number][], steps = 5): [number, number][] { const o: [number, number][] = [], q = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < steps; s++) { const t = s / steps, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([Math.max(0, f(0)), f(1)]); } o.push(pts[pts.length - 1]); return o; }
export const ball = (r: number, mat: Mat, c: string | V3, seg = 24, sy = 1): Mesh => { const m = lathe(Array.from({ length: Math.ceil(seg / 2) + 1 }, (_, i) => { const a = -Math.PI / 2 + i / Math.ceil(seg / 2) * Math.PI; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy] as [number, number]; }), mat, c, seg); return m; };
/** A rope, a wire or a branch along points. */
export function tube(path: V3[], r: number | ((t: number) => number), mat: Mat, c: string | V3, seg = 8, closed = false): Mesh {
  const n = path.length - 1, R = typeof r === 'number' ? () => r : r; let up: V3 = Math.abs(unit(sub(path[1], path[0]))[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const fr = path.map((_, i) => { const t = unit(sub(path[Math.min(n, i + 1)], path[Math.max(0, i - 1)])), s = unit(cross(up, t)); up = cross(t, s); return { s, u: up }; });
  const m = net(n, seg, (u, v) => { const i = Math.round(v * n), a = u * Math.PI * 2, q = R(i / n) * (closed || (i > 0 && i < n) ? 1 : 0.72), p = path[i], f = fr[i]; return [p[0] + (f.s[0] * Math.cos(a) + f.u[0] * Math.sin(a)) * q, p[1] + (f.s[1] * Math.cos(a) + f.u[1] * Math.sin(a)) * q, p[2] + (f.s[2] * Math.cos(a) + f.u[2] * Math.sin(a)) * q]; }, mat, c);
  const caps: Mesh[] = [m]; if (!closed) for (const e of [0, n]) { const p = path[e], f = fr[e], q = R(e / n) * 0.72, t = cross(f.s, f.u), s = e ? 1 : -1, k = 5; caps.push(net(1, seg, (u, v) => { const a = u * Math.PI * 2 * s, z = v ? 0 : 1; return [p[0] + (f.s[0] * Math.cos(a) + f.u[0] * Math.sin(a)) * q * z + t[0] * s * q * 0.25 * v, p[1] + (f.s[1] * Math.cos(a) + f.u[1] * Math.sin(a)) * q * z + t[1] * s * q * 0.25 * v, p[2] + (f.s[2] * Math.cos(a) + f.u[2] * Math.sin(a)) * q * z + t[2] * s * q * 0.25 * v]; }, mat, c)); void k; }
  const o = join(caps, mat); o.r = new Float32Array(o.p); return o;
}
export const path3 = (f: (t: number) => V3, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const seedOf = (s: string) => hashStr(s) % 997;
