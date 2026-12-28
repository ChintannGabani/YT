// The light of the model. For every point of the picture it asks: which lamps can see this point, and how much does the corner around it hide?
// The answer is a "light sheet" that is multiplied with the drawing. So lamps throw real, soft shadows, and light falls through an open door.
import type { Canvas } from '../../src/draw.ts';
import { newCanvas } from '../../src/draw.ts';
import { TAU, clamp } from '../../src/util.ts';
import { C, COS, S, SIN, V, flat, floorAt, near, type P3 } from './iso.ts';
import type { Lamp, Solid } from './kit.ts';

export interface Mood { ambient: P3; key: { from: P3; color: P3; size: number }; lamps: number; exposure: number; fill: number }   // colours here are amounts of light, 1 = strong
export const MOODS_OF_DAY: Record<string, Mood> = {
  night: { ambient: [0.04, 0.056, 0.11], key: { from: [-0.42, 0.34, 0.84], color: [0.055, 0.084, 0.17], size: 0.1 }, lamps: 1.12, exposure: 1.68, fill: 0.55 },
  dusk: { ambient: [0.1, 0.09, 0.16], key: { from: [-0.7, 0.42, 0.5], color: [0.46, 0.24, 0.17], size: 0.09 }, lamps: 0.85, exposure: 1.4, fill: 0.5 },
  evening: { ambient: [0.17, 0.14, 0.17], key: { from: [-0.68, 0.44, 0.56], color: [0.95, 0.56, 0.28], size: 0.07 }, lamps: 0.6, exposure: 1.35, fill: 0.45 },
  morning: { ambient: [0.24, 0.25, 0.3], key: { from: [-0.55, 0.52, 0.66], color: [1.0, 0.82, 0.58], size: 0.06 }, lamps: 0.25, exposure: 1.3, fill: 0.4 },
  day: { ambient: [0.3, 0.32, 0.36], key: { from: [-0.4, 0.44, 0.82], color: [1.12, 1.02, 0.86], size: 0.05 }, lamps: 0.2, exposure: 1.3, fill: 0.35 },
  table: { ambient: [0.1, 0.088, 0.086], key: { from: [-0.42, 0.36, 0.83], color: [0.98, 0.74, 0.47], size: 0.12 }, lamps: 0.55, exposure: 1.45, fill: 0.45 },
};

export interface LightState { power: Record<string, number>; mood: Mood }
export interface Patch { x: number; y: number; w: number; h: number; s: number }      // part of the sheet: corner, size (sheet metres), pixels per sheet metre

const GAMMA = 1 / 2.2;
const TABLE = new Uint8ClampedArray(4096); for (let i = 0; i < 4096; i++) TABLE[i] = Math.round(255 * Math.pow(i / 4095, GAMMA));
/** Amount of light to a colour value 0..255: strong light bends softly to white, like on film. */
export const develop = (e: number, exposure: number) => TABLE[Math.min(4095, ((1 - Math.exp(-e * exposure)) * 1.04 * 4095) | 0)];

export class LightWorld {
  private n = 0; private kind = new Uint8Array(0); private d = new Float32Array(0); private solids: Solid[];
  private x0 = 0; private y0 = 0; private gw = 1; private gh = 1; private start = new Int32Array(0); private items = new Int32Array(0); private top = 6;
  readonly lamps: Lamp[]; private base: number;                       // base = height of the table under the model

  constructor(solids: Solid[], lamps: Lamp[], base = 0) {
    this.solids = solids; this.lamps = lamps; this.base = base; const n = (this.n = solids.length); this.kind = new Uint8Array(n); this.d = new Float32Array(n * 8);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, top = 1; const box: number[][] = [];
    solids.forEach((q, i) => { const ex = q.kind === 0 ? Math.abs(q.cos) * q.hx + Math.abs(q.sin) * q.hy : q.hx, ey = q.kind === 0 ? Math.abs(q.sin) * q.hx + Math.abs(q.cos) * q.hy : q.hy; this.kind[i] = q.kind === 0 && (Math.abs(q.sin) > 1e-6 && Math.abs(q.cos) > 1e-6) ? 3 : q.kind; const turned = q.kind === 0 && Math.abs(q.cos) < 1e-6; this.d.set([q.x, q.y, turned ? q.hy : q.hx, turned ? q.hx : q.hy, q.cos, q.sin, q.z0, q.z1], i * 8); box.push([q.x - ex, q.y - ey, q.x + ex, q.y + ey]); x0 = Math.min(x0, q.x - ex); y0 = Math.min(y0, q.y - ey); x1 = Math.max(x1, q.x + ex); y1 = Math.max(y1, q.y + ey); top = Math.max(top, q.z1); });
    if (!n) { x0 = y0 = 0; x1 = y1 = 1; } this.top = top; this.x0 = Math.floor(x0) - 1; this.y0 = Math.floor(y0) - 1; this.gw = Math.ceil(x1) + 1 - this.x0; this.gh = Math.ceil(y1) + 1 - this.y0;
    const cells: number[][] = Array.from({ length: this.gw * this.gh }, () => []); box.forEach((b, i) => { for (let y = Math.floor(b[1]) - this.y0; y <= Math.floor(b[3]) - this.y0; y++) for (let x = Math.floor(b[0]) - this.x0; x <= Math.floor(b[2]) - this.x0; x++) if (x >= 0 && y >= 0 && x < this.gw && y < this.gh) cells[y * this.gw + x].push(i); });
    this.start = new Int32Array(cells.length + 1); let m = 0; cells.forEach((q, i) => { this.start[i] = m; m += q.length; }); this.start[cells.length] = m; this.items = new Int32Array(m); cells.forEach((q, i) => this.items.set(q, this.start[i]));
  }

  /** Is something between o and o + d? */
  blocked(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): boolean {
    let tEnd = 1; if (dz > 1e-9) { const t = (this.top - oz) / dz; if (t <= 0) return false; if (t < tEnd) tEnd = t; }
    let cx = Math.floor(ox) - this.x0, cy = Math.floor(oy) - this.y0; const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ix = Math.abs(dx) > 1e-9 ? 1 / Math.abs(dx) : 1e9, iy = Math.abs(dy) > 1e-9 ? 1 / Math.abs(dy) : 1e9, fx = ox - Math.floor(ox), fy = oy - Math.floor(oy);
    let tx = (dx > 0 ? 1 - fx : fx) * ix, ty = (dy > 0 ? 1 - fy : fy) * iy, t = 0; const { gw, gh, start, items, d, kind } = this;
    for (let guard = 0; guard < 200; guard++) {
      if (cx >= 0 && cy >= 0 && cx < gw && cy < gh) for (let c = cy * gw + cx, k = start[c], e = start[c + 1]; k < e; k++) {
        const i = items[k], q = i * 8, z0 = d[q + 6], z1 = d[q + 7]; let a = 0, b = tEnd;
        if (Math.abs(dz) < 1e-9) { if (oz <= z0 || oz >= z1) continue; } else { let p = (z0 - oz) / dz, r = (z1 - oz) / dz; if (p > r) { const w = p; p = r; r = w; } if (p > a) a = p; if (r < b) b = r; if (a >= b) continue; }
        let lx = ox - d[q], ly = oy - d[q + 1], mx = dx, my = dy; const kd = kind[i], hx = d[q + 2], hy = d[q + 3];
        if (kd === 1) { const A = mx * mx + my * my, B = lx * mx + ly * my, D = lx * lx + ly * ly - hx * hx; if (A < 1e-12) { if (D < 0) return true; continue; } const di = B * B - A * D; if (di <= 0) continue; const r = Math.sqrt(di), p = (-B - r) / A, w = (-B + r) / A; if (Math.max(a, p) < Math.min(b, w) - 1e-5) return true; continue; }
        if (kd === 2) { const lz = oz - (z0 + z1) / 2, k2 = hx / Math.max(0.01, (z1 - z0) / 2), zz = lz * k2, mz = dz * k2, A = mx * mx + my * my + mz * mz, B = lx * mx + ly * my + zz * mz, D = lx * lx + ly * ly + zz * zz - hx * hx, di = B * B - A * D; if (di <= 0) continue; const r = Math.sqrt(di), p = (-B - r) / A, w = (-B + r) / A; if (Math.max(0, p) < Math.min(tEnd, w) - 1e-5) return true; continue; }
        if (kd === 3) { const co = d[q + 4], si = d[q + 5], ax = lx * co - ly * si, ay = lx * si + ly * co, bx = mx * co - my * si, by = mx * si + my * co; lx = ax; ly = ay; mx = bx; my = by; }
        if (Math.abs(mx) < 1e-9) { if (lx <= -hx || lx >= hx) continue; } else { let p = (-hx - lx) / mx, r = (hx - lx) / mx; if (p > r) { const w = p; p = r; r = w; } if (p > a) a = p; if (r < b) b = r; if (a >= b) continue; }
        if (Math.abs(my) < 1e-9) { if (ly <= -hy || ly >= hy) continue; } else { let p = (-hy - ly) / my, r = (hy - ly) / my; if (p > r) { const w = p; p = r; r = w; } if (p > a) a = p; if (r < b) b = r; if (a >= b) continue; }
        if (b - a > 1e-5) return true;
      }
      if (tx < ty) { t = tx; tx += ix; cx += sx; } else { t = ty; ty += iy; cy += sy; }
      if (t >= tEnd) return false;
    }
    return false;
  }

  /** How the light goes round corners: it spreads over the floor and through doors, but not through walls. */
  private spread(state: LightState) {
    const m = 0.5, w = this.gw * 2, h = this.gh * 2, F = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)], src = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)], open = this.open ??= (() => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const px = this.x0 + (x + 0.5) * m, py = this.y0 + (y + 0.5) * m; if (x + 1 < w && !this.blocked(px, py, 1, m, 0, 0)) o[y * w + x] |= 1; if (y + 1 < h && !this.blocked(px, py, 1, 0, m, 0)) o[y * w + x] |= 2; } return o; })();
    for (const l of this.lamps) { const k = l.k * (state.power[l.group] ?? 1) * state.mood.lamps; if (k <= 0 || l.r > 24) continue; const x = Math.floor((l.x - this.x0) / m), y = Math.floor((l.y - this.y0) / m); if (x < 0 || y < 0 || x >= w || y >= h) continue; for (let c = 0; c < 3; c++) src[c][y * w + x] += k * Math.pow(l.color[c] / 255, 2.2) * l.r * 0.42; }
    for (let it = 0; it < 70; it++) for (let c = 0; c < 3; c++) { const f = F[c], s = src[c]; for (let q = 0; q < w * h; q++) { const p = it % 2 ? w * h - 1 - q : q, x = p % w, o = open[p]; let sum = s[p], n = 0.16; if (o & 1) { sum += f[p + 1]; n++; } if (o & 2) { sum += f[p + w]; n++; } if (x > 0 && open[p - 1] & 1) { sum += f[p - 1]; n++; } if (p >= w && open[p - w] & 2) { sum += f[p - w]; n++; } f[p] = sum / n; } }
    return (x: number, y: number, c: number) => { const u = clamp((x - this.x0) / m - 0.5, 0, w - 1.001), v = clamp((y - this.y0) / m - 0.5, 0, h - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, f = F[c], p = j * w + i; return (f[p] * (1 - a) + f[p + 1] * a) * (1 - b) + (f[p + w] * (1 - a) + f[p + w + 1] * a) * b; };
  }
  private open?: Uint8Array; private spreads = new Map<string, ReturnType<LightWorld['spread']>>();
  private fillOf(state: LightState) { const key = JSON.stringify(state); let f = this.spreads.get(key); if (!f) { f = this.spread(state); this.spreads.set(key, f); if (this.spreads.size > 6) this.spreads.delete(this.spreads.keys().next().value!); } return f; }

  /** Which point of the model is behind every pixel: its nearness and the direction its surface looks to. */
  private see(p: Patch) {
    const W = Math.ceil(p.w * p.s), H = Math.ceil(p.h * p.s), depth = new Float32Array(W * H), nx = new Int8Array(W * H), ny = new Int8Array(W * H), nz = new Int8Array(W * H), is = 1 / p.s;
    nz.fill(127); for (let j = 0; j < H; j++) { const sy = p.y + (j + 0.5) * is, v = (sy + this.base * V) / SIN * COS + this.base * SIN; depth.fill(v, j * W, (j + 1) * W); }   // the table
    /** Fills a flat four-sided face. Its nearness changes evenly over the picture. */
    const face = (q: P3[], n: P3) => {
      const a = q.map(v => { const [sx, sy] = flat(...v); return [(sx - p.x) * p.s, (sy - p.y) * p.s, near(...v)]; }), [A, B, , D] = a, det = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]); if (Math.abs(det) < 1e-6) return;
      const gx = ((B[2] - A[2]) * (D[1] - A[1]) - (D[2] - A[2]) * (B[1] - A[1])) / det, gy = ((D[2] - A[2]) * (B[0] - A[0]) - (B[2] - A[2]) * (D[0] - A[0])) / det, y0 = Math.max(0, Math.ceil(Math.min(...a.map(v => v[1])) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(...a.map(v => v[1])) - 0.5)), N = n.map(v => Math.round(v * 127));
      for (let j = y0; j <= y1; j++) { const y = j + 0.5; let l = 1e9, r = -1e9; for (let i = 0; i < 4; i++) { const u = a[i], v = a[(i + 1) % 4]; if ((u[1] <= y) !== (v[1] <= y)) { const x = u[0] + (v[0] - u[0]) * (y - u[1]) / (v[1] - u[1]); if (x < l) l = x; if (x > r) r = x; } } const i0 = Math.max(0, Math.ceil(l - 0.5)), i1 = Math.min(W - 1, Math.floor(r - 0.5)); let v = A[2] + (i0 + 0.5 - A[0]) * gx + (y - A[1]) * gy; for (let i = i0, k = j * W + i0; i <= i1; i++, k++, v += gx) if (v > depth[k]) { depth[k] = v; nx[k] = N[0]; ny[k] = N[1]; nz[k] = N[2]; } }
    };
    for (const q of this.solids) {
      if (q.thin) continue; const m = Math.max(q.hx, q.hy) * 1.5, [cx, cy] = flat(q.x, q.y, 0); if (cx + m < p.x || cx - m > p.x + p.w || cy - q.z1 * V - m > p.y + p.h || cy - q.z0 * V + m < p.y) continue;
      if (q.kind === 0) {
        const U = [q.cos, -q.sin], Wv = [q.sin, q.cos], pt = (a: number, b: number, z: number): P3 => [q.x + U[0] * a * q.hx + Wv[0] * b * q.hy, q.y + U[1] * a * q.hx + Wv[1] * b * q.hy, z];
        for (const [a, b, n] of [[1, 0, U], [-1, 0, [-U[0], -U[1]]], [0, 1, Wv], [0, -1, [-Wv[0], -Wv[1]]]] as [number, number, number[]][]) if (n[0] + n[1] > 1e-6) { const l = a ? [pt(a, 1, q.z1), pt(a, -1, q.z1), pt(a, -1, q.z0), pt(a, 1, q.z0)] : [pt(-1, b, q.z1), pt(1, b, q.z1), pt(1, b, q.z0), pt(-1, b, q.z0)]; face(l, [n[0], n[1], 0]); }
        face([pt(-1, -1, q.z1), pt(1, -1, q.z1), pt(1, 1, q.z1), pt(-1, 1, q.z1)], [0, 0, 1]); continue;
      }
      const r = q.hx, zc = (q.z0 + q.z1) / 2, ball = q.kind === 2, x0 = Math.max(0, Math.floor((cx - r - p.x) * p.s)), x1 = Math.min(W - 1, Math.ceil((cx + r - p.x) * p.s)), yt = cy - q.z1 * V - r * SIN, yb = cy - q.z0 * V + r * SIN, y0 = Math.max(0, Math.floor((yt - p.y) * p.s)), y1 = Math.min(H - 1, Math.ceil((yb - p.y) * p.s)), v0 = near(q.x, q.y, zc), h2 = (q.x + q.y);
      for (let j = y0; j <= y1; j++) { const sy = p.y + (j + 0.5) * is; for (let i = x0; i <= x1; i++) { const sx = p.x + (i + 0.5) * is, dx = sx - cx, k = j * W + i; if (Math.abs(dx) >= r) continue;
        if (ball) { const dy = sy - (cy - zc * V), w2 = r * r - dx * dx - dy * dy; if (w2 <= 0) continue; const w = Math.sqrt(w2), v = v0 + w; if (v > depth[k]) { depth[k] = v; nx[k] = Math.round(127 * (dx * C + dy * Math.SQRT1_2 * SIN + w * Math.SQRT1_2 * COS) / r); ny[k] = Math.round(127 * (-dx * C + dy * Math.SQRT1_2 * SIN + w * Math.SQRT1_2 * COS) / r); nz[k] = Math.round(127 * (-dy * COS + w * SIN) / r); } continue; }
        const [fx, fy] = floorAt(sx, sy, q.z1); if ((fx - q.x) ** 2 + (fy - q.y) ** 2 < r * r) { const v = near(fx, fy, q.z1); if (v > depth[k]) { depth[k] = v; nx[k] = ny[k] = 0; nz[k] = 127; } continue; }
        const o = Math.sqrt(r * r - dx * dx), z = ((h2 + o * Math.SQRT2) * S - sy) / V; if (z >= q.z0 && z <= q.z1) { const X = q.x + (dx + o) * Math.SQRT1_2, Y = q.y + (o - dx) * Math.SQRT1_2, v = near(X, Y, z); if (v > depth[k]) { depth[k] = v; nx[k] = Math.round(127 * (X - q.x) / r); ny[k] = Math.round(127 * (Y - q.y) / r); nz[k] = 0; } } } }
    }
    return { W, H, depth, nx, ny, nz };
  }

  /** Paints the light for a part of the sheet. quality 1 = final, lower is faster and a little rougher. */
  bake(p: Patch, state: LightState, quality = 1): Canvas {
    const { W, H, depth, nx, ny, nz } = this.see(p), n = W * H, E = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], [R, G, B] = E, is = 1 / p.s, { mood } = state, rays = quality >= 1 ? 6 : 4, soft = quality >= 1 ? 4 : 3, fill = this.fillOf(state);
    const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    for (let j = 0, k = 0; j < H; j++) { const sy = p.y + (j + 0.5) * is; for (let i = 0; i < W; i++, k++) { const sx = p.x + (i + 0.5) * is, v = depth[k]; X[k] = sx * C + sy * Math.SQRT1_2 * SIN + v * Math.SQRT1_2 * COS; Y[k] = -sx * C + sy * Math.SQRT1_2 * SIN + v * Math.SQRT1_2 * COS; Z[k] = v * SIN - sy * COS; } }
    // ---- light from everywhere, less of it in corners and under furniture
    const reach = 1.5, lift = 0.02, kl = Math.hypot(...mood.key.from), K = mood.key.from.map(v => v / kl), key = mood.key.color, far = 9;
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      const a = nx[k] / 127, b = ny[k] / 127, c = nz[k] / 127, x = X[k] + a * lift, y = Y[k] + b * lift, z = Z[k] + c * lift, cell = SPIN[(i & 3) + (j & 3) * 4];
      let ux: number, uy: number, uz: number; if (Math.abs(c) > 0.9) { ux = 1; uy = 0; uz = 0; } else { const l = Math.hypot(a, b) || 1; ux = -b / l; uy = a / l; uz = 0; } const vx = b * uz - c * uy, vy = c * ux - a * uz, vz = a * uy - b * ux; let free = 0;
      for (let q = 0; q < rays; q++) { const u = (q + cell[0]) / rays, f = TAU * ((q * 0.618034 + cell[1]) % 1), r = Math.sqrt(u), up = Math.sqrt(1 - u), ca = Math.cos(f) * r, sa = Math.sin(f) * r, dx = ux * ca + vx * sa + a * up, dy = uy * ca + vy * sa + b * up, dz = uz * ca + vz * sa + c * up; if (dz < 0 && z + dz * reach < (Z[k] >= -0.01 ? 0 : this.base)) continue; if (!this.blocked(x, y, z, dx * reach, dy * reach, dz * reach)) free++; }
      const ao = 0.16 + 0.84 * free / rays, up = 0.62 + 0.38 * c, w = mood.fill * (0.35 + 0.65 * ao) * (0.62 + 0.38 * up); R[k] = mood.ambient[0] * ao * up + fill(x, y, 0) * w; G[k] = mood.ambient[1] * ao * up + fill(x, y, 1) * w; B[k] = mood.ambient[2] * ao * up + fill(x, y, 2) * w;
      // the big light above the table: moon, sun or table lamp
      const nl = a * K[0] + b * K[1] + c * K[2]; if (nl > 0.02) { let lit = 0; for (let q = 0; q < soft; q++) { const f = TAU * ((q + cell[1]) / soft), r = mood.key.size * Math.sqrt((q + cell[0]) / soft); if (!this.blocked(x, y, z, (K[0] + Math.cos(f) * r) * far, (K[1] + Math.sin(f) * r) * far, K[2] * far)) lit++; } const e = nl * lit / soft; R[k] += key[0] * e; G[k] += key[1] * e; B[k] += key[2] * e; }
    }
    // ---- every lamp that reaches this part
    for (const l of this.lamps) {
      const power = l.k * (state.power[l.group] ?? 1) * mood.lamps; if (power <= 0.002) continue; const [cx, cy] = flat(l.x, l.y, 0), i0 = Math.max(0, Math.floor((cx - l.r - p.x) * p.s)), i1 = Math.min(W - 1, Math.ceil((cx + l.r - p.x) * p.s)), j0 = Math.max(0, Math.floor((cy - l.r * SIN - 3 * V - p.y) * p.s)), j1 = Math.min(H - 1, Math.ceil((cy + l.r * SIN - p.y) * p.s)), col = l.color.map(v => Math.pow(v / 255, 2.2) * power * 1.9);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * W + i, dx = l.x - X[k], dy = l.y - Y[k], dz = l.z - Z[k], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= l.r * l.r) continue; const a = nx[k] / 127, b = ny[k] / 127, c = nz[k] / 127, d = Math.sqrt(d2), nl = (a * dx + b * dy + c * dz) / d; if (nl <= 0.01) continue;
        const x = X[k] + a * lift, y = Y[k] + b * lift, z = Z[k] + c * lift, cell = SPIN[(i & 3) + (j & 3) * 4], q0 = soft; let lit = 0; for (let q = 0; q < q0; q++) { const f = TAU * ((q + cell[1]) / q0), r = l.size * Math.sqrt((q + cell[0]) / q0); if (!this.blocked(x, y, z, (l.x + Math.cos(f) * r - x) * 0.97, (l.y + Math.sin(f) * r - y) * 0.97, (l.z + (q % 2 ? r : -r) * 0.5 - z) * 0.97)) lit++; }
        if (!lit) continue; const w = 1 - d2 / (l.r * l.r), e = Math.sqrt(nl) * w * w / (1 + d2 * 0.16) * lit / q0; R[k] += col[0] * e; G[k] += col[1] * e; B[k] += col[2] * e;
      }
    }
    // ---- smooth the grain, but never over an edge, then "develop" it like a photo
    const cv = newCanvas(W, H), ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), out = im.data, gap = 0.12 + 1.6 * is;
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) {
      let r = 0, g = 0, b = 0, m = 0; const v = depth[k], a = nx[k], c = ny[k];
      for (let y = -1; y < 3; y++) { const jj = j + y; if (jj < 0 || jj >= H) continue; for (let x = -1; x < 3; x++) { const ii = i + x; if (ii < 0 || ii >= W) continue; const q = jj * W + ii; if (Math.abs(depth[q] - v) > gap || Math.abs(nx[q] - a) > 40 || Math.abs(ny[q] - c) > 40) continue; r += R[q]; g += G[q]; b += B[q]; m++; } }
      const q = k * 4; out[q] = develop(r / m, mood.exposure); out[q + 1] = develop(g / m, mood.exposure); out[q + 2] = develop(b / m, mood.exposure); out[q + 3] = 255;
    }
    ctx.putImageData(im, 0, 0); return cv;
  }

  /** The light on something that stands at a point: on its left side, its right side and from above, and where its shadow falls. */
  at(x: number, y: number, z: number, state: LightState): { left: P3; right: P3; up: P3; from: { x: number; y: number; z: number; k: number }[] } {
    const { mood } = state, f = this.fillOf(state), kl = Math.hypot(...mood.key.from), K = mood.key.from.map(v => v / kl), N: P3[] = [[0, 1, 0], [1, 0, 0], [0, 0, 1]], out: P3[] = N.map(n => { const w = mood.fill * 0.95, up = 0.75 + 0.25 * n[2]; return [0, 1, 2].map(c => mood.ambient[c] * up * 1.25 + f(x, y, c) * w) as P3; }), from: { x: number; y: number; z: number; k: number }[] = [];
    const keyLit = this.blocked(x, y, z, K[0] * 9, K[1] * 9, K[2] * 9) ? 0 : 1; if (keyLit) { N.forEach((n, i) => { const e = Math.max(0, n[0] * K[0] + n[1] * K[1] + n[2] * K[2]); for (let c = 0; c < 3; c++) out[i][c] += mood.key.color[c] * e; }); from.push({ x: x + K[0] * 9, y: y + K[1] * 9, z: z + K[2] * 9, k: (mood.key.color[0] + mood.key.color[1] + mood.key.color[2]) * 0.4 }); }
    for (const l of this.lamps) { const p = l.k * (state.power[l.group] ?? 1) * mood.lamps, dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (p <= 0.002 || d2 >= l.r * l.r) continue; let lit = 0; for (const [a, b] of [[0, 0], [l.size, 0], [-l.size, l.size]]) if (!this.blocked(x, y, z, (dx + a) * 0.97, (dy + b) * 0.97, dz * 0.97)) lit++; if (!lit) continue; const w = 1 - d2 / (l.r * l.r), d = Math.sqrt(d2), e = p * 1.9 * w * w / (1 + d2 * 0.16) * lit / 3; N.forEach((n, i) => { const q = Math.sqrt(Math.max(0, (n[0] * dx + n[1] * dy + n[2] * dz) / d)) * 0.85 + 0.15; for (let c = 0; c < 3; c++) out[i][c] += Math.pow(l.color[c] / 255, 2.2) * e * q; }); from.push({ x: l.x, y: l.y, z: l.z, k: e }); }
    const dev = (v: P3): P3 => v.map(q => develop(q, mood.exposure)) as P3; return { left: dev(out[0]), right: dev(out[1]), up: dev(out[2]), from: from.sort((a, b) => b.k - a.k).slice(0, 2) };
  }
}
/** Start angles for the rays of 16 neighbour pixels: together they look in all directions. */
const SPIN: [number, number][] = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v, i) => [(v + 0.5) / 16, ((i * 7) % 16 + 0.5) / 16]);
