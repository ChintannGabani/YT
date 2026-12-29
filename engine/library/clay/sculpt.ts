// Sculpting: balls, sausages and cones of clay are pressed together softly, then the surface is cut into triangles.
// Every lump knows its colour and the bone it hangs on, so a figure can move later.
import { smooth } from '../../src/util.ts';
import { col, noise3, type M34, type Mat, type Mesh, type V3 } from './shape.ts';

export interface Lump {
  kind: 0 | 1 | 2 | 3;                     // 0 sausage from a to b, 1 egg, 2 skirt (a tapered tube that stands upright), 3 soft box
  a: V3; b: V3; r: number; r2: number;     // sausage: two ends and two radii. egg and box: middle a, half sizes b. skirt: a = foot, b = top, r.. see "ring"
  k: number;                               // how softly it melts into what is there already
  cut: boolean;                            // takes clay away
  c: V3; bone: number; bones?: (x: number, y: number, z: number) => [number, number][];   // bones: own rule for cloth over two legs
  inv?: M34;                               // turn of an egg or a box
  ring?: [number, number, number, number]; // skirt: half width and half depth at the foot, then at the top
  fold?: [number, number, number, number]; // folds of cloth: how many, how deep, phase, how far up they reach (0..1)
  paint?: number;                          // only colour: how strong
  mid: V3; far: number;                    // a ball around it, to skip it quickly
}
const L = (o: Partial<Lump> & { kind: Lump['kind']; a: V3; b: V3 }): Lump => { const q = { r: 0, r2: 0, k: 0.02, cut: false, c: [0.5, 0.5, 0.5] as V3, bone: 0, mid: [0, 0, 0] as V3, far: 0, ...o } as Lump; return q; };

export class Sculpt {
  lumps: Lump[] = []; private c: V3 = [0.5, 0.5, 0.5]; private bone = 0; private k = 0.02; private rule?: Lump['bones'];
  extra?: (x: number, y: number, z: number, d: number) => number;   // a last change of the surface: strands of hair, wrinkles
  tint?: (x: number, y: number, z: number, c: V3) => V3;
  grow = 0;                                 // how far "extra" reaches out of the lumps, in metres
  /** Colour, bone and softness for the next lumps. */
  set(o: { c?: string | V3; bone?: number; k?: number; bones?: Lump['bones'] | null }): this { if (o.c !== undefined) this.c = col(o.c); if (o.bone !== undefined) this.bone = o.bone; if (o.k !== undefined) this.k = o.k; if (o.bones !== undefined) this.rule = o.bones ?? undefined; return this; }
  private put(l: Lump): this { const [x, y, z] = l.a, [u, v, w] = l.b; if (l.kind === 0 || l.kind === 2) { l.mid = [(x + u) / 2, (y + v) / 2, (z + w) / 2]; l.far = Math.hypot(u - x, v - y, w - z) / 2 + (l.kind === 0 ? Math.max(l.r, l.r2) : Math.max(...l.ring!) + (l.fold ? Math.abs(l.fold[1]) : 0)); } else { l.mid = l.a; l.far = l.kind === 1 ? Math.max(u, v, w) : Math.hypot(u, v, w); } this.lumps.push(l); return this; }
  private base(o?: { k?: number; cut?: boolean; c?: string | V3 }) { return { k: o?.k ?? this.k, cut: !!o?.cut, c: o?.c ? col(o.c) : this.c, bone: this.bone, bones: this.rule }; }
  sausage(a: V3, b: V3, r: number, r2 = r, o?: { k?: number; cut?: boolean; c?: string | V3 }): this { return this.put(L({ kind: 0, a, b, r, r2, ...this.base(o) })); }
  line(pts: V3[], r: number | ((t: number) => number), o?: { k?: number; cut?: boolean; c?: string | V3 }): this { const f = typeof r === 'number' ? () => r : r, n = pts.length - 1; for (let i = 0; i < n; i++) this.sausage(pts[i], pts[i + 1], f(i / n), f((i + 1) / n), o); return this; }
  egg(a: V3, s: V3, o?: { k?: number; cut?: boolean; c?: string | V3; inv?: M34 }): this { return this.put(L({ kind: 1, a, b: s, inv: o?.inv, ...this.base(o) })); }
  ball(a: V3, r: number, o?: { k?: number; cut?: boolean; c?: string | V3 }): this { return this.egg(a, [r, r, r], o); }
  box(a: V3, s: V3, r: number, o?: { k?: number; cut?: boolean; c?: string | V3; inv?: M34 }): this { return this.put(L({ kind: 3, a, b: s, r, inv: o?.inv, ...this.base(o) })); }
  skirt(foot: V3, top: V3, ring: [number, number, number, number], o?: { k?: number; cut?: boolean; c?: string | V3; fold?: Lump['fold']; r?: number }): this { return this.put(L({ kind: 2, a: foot, b: top, ring, fold: o?.fold, r: o?.r ?? 0.012, ...this.base(o) })); }

  dist(l: Lump, x: number, y: number, z: number): number {
    if (l.kind === 0) { const ax = l.a[0], ay = l.a[1], az = l.a[2], bx = l.b[0] - ax, by = l.b[1] - ay, bz = l.b[2] - az, px = x - ax, py = y - ay, pz = z - az, bb = bx * bx + by * by + bz * bz; let t = bb > 0 ? (px * bx + py * by + pz * bz) / bb : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (l.r + (l.r2 - l.r) * t); }
    let px = x - l.a[0], py = y - l.a[1], pz = z - l.a[2]; const m = l.inv; if (m) { const qx = m[0] * px + m[1] * py + m[2] * pz, qy = m[4] * px + m[5] * py + m[6] * pz; pz = m[8] * px + m[9] * py + m[10] * pz; px = qx; py = qy; }
    if (l.kind === 1) { const u = px / l.b[0], v = py / l.b[1], w = pz / l.b[2], k0 = Math.sqrt(u * u + v * v + w * w), a = u / l.b[0], b = v / l.b[1], c = w / l.b[2], k1 = Math.sqrt(a * a + b * b + c * c); return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(l.b[0], l.b[1], l.b[2]); }
    if (l.kind === 3) { const qx = Math.abs(px) - l.b[0] + l.r, qy = Math.abs(py) - l.b[1] + l.r, qz = Math.abs(pz) - l.b[2] + l.r, ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0); return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(0, Math.max(qx, qy, qz)) - l.r; }
    const hy = l.b[1] - l.a[1], t0 = py / hy, t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0, g = l.ring!, rx = g[0] + (g[2] - g[0]) * t, rz = g[1] + (g[3] - g[1]) * t, cx = (l.b[0] - l.a[0]) * t, cz = (l.b[2] - l.a[2]) * t; let qx = px - cx, qz = pz - cz; const k = Math.sqrt(qx * qx / (rx * rx) + qz * qz / (rz * rz)); let d = k > 1e-6 ? (k - 1) * Math.sqrt(qx * qx + qz * qz) / k : -Math.min(rx, rz); if (l.fold) { const [n, amp, ph, up] = l.fold, an = Math.atan2(qx / rx, qz / rz), f = 1 - smooth((t - up * 0.35) / (up * 0.65)); d += amp * f * (Math.sin(an * n + ph + Math.sin(an * 2 + ph) * 1.4) * 0.75 + 0.25 * Math.sin(an * n * 2.3 + ph * 2)); }
    const cap = (Math.abs(py - hy / 2) - hy / 2), a = Math.max(d + l.r, 0), b = Math.max(cap + l.r, 0); return Math.sqrt(a * a + b * b) + Math.min(0, Math.max(d + l.r, cap + l.r)) - l.r;
  }
  /** Distance to the surface: less than 0 = inside the clay. */
  at(list: Lump[], x: number, y: number, z: number): number {
    let d = 1; for (const l of list) { if (l.paint !== undefined) continue; const q = this.dist(l, x, y, z), k = l.k; if (l.cut) { const e = -q, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k * 0.25; } else if (k > 0) { const h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * 0.25; } else d = Math.min(d, q); }
    return this.extra ? this.extra(x, y, z, d) : d;
  }

  /** Cuts the clay into triangles. cell = size of one step in metres. */
  mesh(cell: number, mat: Mat, part?: { min: V3; max: V3; out?: boolean }): Skin {
    const pad = cell * 2.5 + this.grow; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const l of this.lumps) if (!l.cut && l.paint === undefined) { const e = box(l); x0 = Math.min(x0, e[0]); y0 = Math.min(y0, e[1]); z0 = Math.min(z0, e[2]); x1 = Math.max(x1, e[3]); y1 = Math.max(y1, e[4]); z1 = Math.max(z1, e[5]); }
    if (part && !part.out) { x0 = Math.max(x0, part.min[0]); y0 = Math.max(y0, part.min[1]); z0 = Math.max(z0, part.min[2]); x1 = Math.min(x1, part.max[0]); y1 = Math.min(y1, part.max[1]); z1 = Math.min(z1, part.max[2]); }
    x0 -= pad; y0 -= pad; z0 -= pad; const B = 6, bx = Math.ceil((x1 + pad - x0) / cell / B), by = Math.ceil((y1 + pad - y0) / cell / B), bz = Math.ceil((z1 + pad - z0) / cell / B), nx = bx * B + 1, ny = by * B + 1, nz = bz * B + 1, V = new Float32Array(nx * ny * nz).fill(1), near = new Map<number, Lump[]>(), R = B * cell * 0.87;
    // only blocks that the surface goes through are looked at
    for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
      const cx = x0 + (i + 0.5) * B * cell, cy = y0 + (j + 0.5) * B * cell, cz = z0 + (k + 0.5) * B * cell, list = this.lumps.filter(l => l.paint !== undefined || Math.hypot(cx - l.mid[0], cy - l.mid[1], cz - l.mid[2]) - l.far < R + l.k + cell * 3 + this.grow), solid = list.filter(l => l.paint === undefined); if (!solid.some(l => !l.cut)) continue; const d = this.at(solid, cx, cy, cz); if (Math.abs(d) > R * 1.45 + 0.012 + this.grow * 0.5) { if (d < 0) for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = ((k * B + c) * ny + j * B + b) * nx + i * B + a; if (V[q] === 1) V[q] = -1; } continue; }
      near.set((k * by + j) * bx + i, list); for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = ((k * B + c) * ny + j * B + b) * nx + i * B + a; V[q] = this.at(solid, x0 + (i * B + a) * cell, y0 + (j * B + b) * cell, z0 + (k * B + c) * cell); }
    }
    // one point in every cell that the surface crosses, then squares between them
    const id = new Int32Array(nx * ny * nz).fill(-1), P: number[] = [], own: Lump[][] = [], I: number[] = [], X = 1, Y = nx, Z = nx * ny, corner = [0, X, Y, X + Y, Z, X + Z, Y + Z, X + Y + Z], ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (const [key, list] of near) { const i0 = (key % bx) * B, j0 = (Math.floor(key / bx) % by) * B, k0 = Math.floor(key / bx / by) * B; for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) { const o = (k * ny + j) * nx + i; let s = 0; for (let c = 0; c < 8; c++) if (V[o + corner[c]] < 0) s |= 1 << c; if (s === 0 || s === 255) continue; let px = 0, py = 0, pz = 0, n = 0; for (const [a, b] of ed) { const va = V[o + corner[a]], vb = V[o + corner[b]]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } id[o] = own.length; own.push(list); P.push(x0 + (i + px / n) * cell, y0 + (j + py / n) * cell, z0 + (k + pz / n) * cell); } }
    const m0 = part?.min, m1 = part?.max, inner = (a: number) => { const x = P[a * 3], y = P[a * 3 + 1], z = P[a * 3 + 2]; return x > m0![0] && y > m0![1] && z > m0![2] && x < m1![0] && y < m1![1] && z < m1![2]; };
    const quad = (a: number, b: number, c: number, d: number, f: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (part && (part.out ? inner(a) && inner(b) && inner(c) && inner(d) : !inner(a) && !inner(b) && !inner(c) && !inner(d))) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (const key of near.keys()) { const i0 = (key % bx) * B, j0 = (Math.floor(key / bx) % by) * B, k0 = Math.floor(key / bx / by) * B; for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) { const o = (k * ny + j) * nx + i; if (id[o] < 0) continue; const v = V[o] < 0; if (j && k && v !== V[o + X] < 0) quad(id[o - Y - Z], id[o - Z], id[o], id[o - Y], v); if (i && k && v !== V[o + Y] < 0) quad(id[o - X - Z], id[o - X], id[o], id[o - Z], v); if (i && j && v !== V[o + Z] < 0) quad(id[o - X - Y], id[o - Y], id[o], id[o - X], v); } }
    // every point is moved onto the true surface; then its direction, colour and bones
    const n = own.length, p = new Float32Array(P), N = new Float32Array(n * 3), C = new Float32Array(n * 3), bone = new Uint8Array(n * 4), weight = new Float32Array(n * 4), h = cell * 0.5;
    for (let i = 0, o = 0; i < n; i++, o += 3) {
      const list = own[i], solid = list.filter(l => l.paint === undefined); let x = p[o], y = p[o + 1], z = p[o + 2], gx = 0, gy = 0, gz = 0; for (let s = 0; s < 2; s++) { gx = this.at(solid, x + h, y, z) - this.at(solid, x - h, y, z); gy = this.at(solid, x, y + h, z) - this.at(solid, x, y - h, z); gz = this.at(solid, x, y, z + h) - this.at(solid, x, y, z - h); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (s === 0) { let d = this.at(solid, x, y, z); d = Math.max(-cell * 0.6, Math.min(cell * 0.6, d)); x -= gx * d; y -= gy * d; z -= gz * d; } } p[o] = x; p[o + 1] = y; p[o + 2] = z; N[o] = gx; N[o + 1] = gy; N[o + 2] = gz;
      // colour of the nearest lump, bones of all near lumps
      let best = 1e9, c: V3 = [0.5, 0.5, 0.5]; const ds: [number, Lump][] = []; for (const l of solid) { const d = this.dist(l, x, y, z); if (l.cut) { if (-d > -0.0035 && -d < 0.004 + cell * 0.4 && l.c[0] >= 0) { best = -1e8; c = l.c; } continue; } ds.push([d, l]); if (d < best) { best = d; c = l.c; } }
      if (best > -1e7) { let r = 0, g = 0, b = 0, w = 0; for (const [d, l] of ds) { const q = Math.exp((best - d) / (cell * 0.32)); if (q < 0.02) continue; r += l.c[0] * q; g += l.c[1] * q; b += l.c[2] * q; w += q; } c = [r / w, g / w, b / w]; }
      for (const l of list) if (l.paint !== undefined) { const d = this.dist(l, x, y, z), t = l.paint * (1 - smooth((d + l.k) / l.k)); if (t > 0) c = [c[0] + (l.c[0] - c[0]) * t, c[1] + (l.c[1] - c[1]) * t, c[2] + (l.c[2] - c[2]) * t]; } if (this.tint) c = this.tint(x, y, z, c); C[o] = c[0]; C[o + 1] = c[1]; C[o + 2] = c[2];
      const w = new Map<number, number>(); let m = 1e9; for (const [d] of ds) if (d < m) m = d; for (const [d, l] of ds) { const f = Math.exp(-(d - m) / 0.018); if (f < 0.02) continue; if (l.bones) for (const [b, q] of l.bones(x, y, z)) w.set(b, (w.get(b) ?? 0) + q * f); else w.set(l.bone, (w.get(l.bone) ?? 0) + f); } const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, q) => s + q[1], 0) || 1; top.forEach(([b, q], j) => { bone[i * 4 + j] = b; weight[i * 4 + j] = q / sum; });
    }
    return { p, n: N, c: C, i: new Uint32Array(I), bone, weight, mat };
  }
  /** Paints without changing the shape. */
  dye(a: V3, s: V3, c: string | V3, strong = 0.6, soft = 0.03): this { const l = L({ kind: 1, a, b: s, k: soft, c: col(c) }); l.paint = strong; l.mid = a; l.far = 9; this.lumps.push(l); return this; }
}
function box(l: Lump): number[] { if (l.kind === 0) { const r = Math.max(l.r, l.r2); return [Math.min(l.a[0], l.b[0]) - r, Math.min(l.a[1], l.b[1]) - r, Math.min(l.a[2], l.b[2]) - r, Math.max(l.a[0], l.b[0]) + r, Math.max(l.a[1], l.b[1]) + r, Math.max(l.a[2], l.b[2]) + r]; } return [l.mid[0] - l.far, l.mid[1] - l.far, l.mid[2] - l.far, l.mid[0] + l.far, l.mid[1] + l.far, l.mid[2] + l.far]; }

/** A mesh that hangs on bones. */
export interface Skin { p: Float32Array; n: Float32Array; c: Float32Array; i: Uint32Array; bone: Uint8Array; weight: Float32Array; mat: Mat }
/** Moves a skin with its bones. "out" is used again for the next picture. */
export function pose(s: Skin, bones: M34[], out?: Mesh): Mesh {
  const o = out ?? { p: new Float32Array(s.p.length), n: new Float32Array(s.p.length), c: s.c, uv: null, r: s.p, i: s.i, mat: s.mat }, { p, n, bone, weight } = s, P = o.p, N = o.n;
  for (let v = 0, k = 0, w = 0; k < p.length; v++, k += 3, w += 4) { const x = p[k], y = p[k + 1], z = p[k + 2], a = n[k], b = n[k + 1], c = n[k + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, C = 0; for (let j = 0; j < 4; j++) { const f = weight[w + j]; if (f === 0) break; const m = bones[bone[w + j]]; X += f * (m[0] * x + m[1] * y + m[2] * z + m[3]); Y += f * (m[4] * x + m[5] * y + m[6] * z + m[7]); Z += f * (m[8] * x + m[9] * y + m[10] * z + m[11]); A += f * (m[0] * a + m[1] * b + m[2] * c); B += f * (m[4] * a + m[5] * b + m[6] * c); C += f * (m[8] * a + m[9] * b + m[10] * c); } P[k] = X; P[k + 1] = Y; P[k + 2] = Z; const l = 1 / (Math.sqrt(A * A + B * B + C * C) || 1); N[k] = A * l; N[k + 1] = B * l; N[k + 2] = C * l; }
  return o;
}
export { noise3 };
