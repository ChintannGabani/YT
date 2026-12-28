// The ink pen: brush lines of changing width, flat shapes with a black shadow side, a lit edge and hatching.
// Everything in the ink style is drawn with this. Line widths are given in picture pixels (on a 1080 wide picture),
// so a close shot and a wide shot both look as if they were drawn for that size.
import { Path2D } from '@napi-rs/canvas';
import type { Ctx } from '../../src/draw.ts';
import { clamp, hashStr, lerp, rng } from '../../src/util.ts';

export type Pt = [number, number, number?];   // a third number 1 = sharp corner
export type Line = [number, number][];

/** A smooth line through points. step = distance between the points of the result. */
export function curve(P: Pt[], closed = true, step = 5): Line {
  const n = P.length, out: Line = [], at = (i: number) => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2), L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = clamp(Math.ceil(L / step), 2, 90);
    const lim = (x: number, y: number): [number, number] => { const q = Math.hypot(x, y), mx = L * 1.2; return q > mx ? [x * mx / q, y * mx / q] : [x, y]; };
    const a = p1[2] ? lim((p2[0] - p1[0]) * 0.6, (p2[1] - p1[1]) * 0.6) : lim((p2[0] - p0[0]) * 0.5, (p2[1] - p0[1]) * 0.5), b = p2[2] ? lim((p2[0] - p1[0]) * 0.6, (p2[1] - p1[1]) * 0.6) : lim((p3[0] - p1[0]) * 0.5, (p3[1] - p1[1]) * 0.5);
    for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = 3 * t2 - 2 * t3, h4 = t3 - t2; out.push([h1 * p1[0] + h2 * a[0] + h3 * p2[0] + h4 * b[0], h1 * p1[1] + h2 * a[1] + h3 * p2[1] + h4 * b[1]]); }
  }
  if (!closed) out.push([P[n - 1][0], P[n - 1][1]]); return out;
}
export const pathOf = (pts: Line, closed = true): Path2D => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (closed) p.closePath(); return p; };
export const taper = (w: number, a = 0.15, b = 0.3) => (t: number) => w * Math.min(1, t / a + 0.12) * Math.min(1, (1 - t) / b + 0.08);
export const ring = (x: number, y: number, rx: number, ry = rx, n = 40): Line => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * rx, y + Math.sin(i / n * 6.2832) * ry]);

export interface ShapeOpts {
  fill?: string;
  light?: string; lw?: number; hot?: string;             // lit edge: colour, width in units, a hotter thin edge
  dark?: number; feather?: number; hatch?: number;       // black side: width and length of the feather strokes in units; hatch 0 = no strokes
  line?: number;                                         // outline in pixels, 0 = none
  folds?: Line[]; fw?: number;                           // creases, width in pixels
  inside?: () => void;                                   // extra drawing, kept inside the shape
  L?: [number, number];                                  // own light direction
}
export interface Tube { pts: Line; at: (u: number, s: number) => [number, number]; n: (u: number) => [number, number] }

export class Pen {
  c: Ctx; K: string; boil: number;
  /** One picture pixel (on a 1080 wide picture) in drawing units, with the pen weight for this size of shot. */
  px: number; step: number;
  light: [number, number];     // unit vector towards the light
  view: [number, number, number, number] | null = null;   // what the picture shows, in drawing units
  private R = rng(1);
  constructor(c: Ctx, o: { scale: number; weight?: number; ink?: string; boil?: number; light?: [number, number] }) {
    this.c = c; this.K = o.ink ?? '#0a0d18'; this.boil = o.boil ?? 0; const s = o.scale, k = Math.pow(clamp(s / 4, 0.12, 3), 0.34) * (o.weight ?? 1);
    this.px = k / s; this.step = clamp(5 / s, 0.35, 9); const l = o.light ?? [0.7, -0.7], m = Math.hypot(l[0], l[1]) || 1; this.light = [l[0] / m, l[1] / m];
  }
  seed(name: string | number, still = false) { this.R = rng((typeof name === 'number' ? name * 131 : hashStr(name)) + (still ? 0 : this.boil * 7919)); return this.R; }
  rnd() { return this.R(); }
  curve(P: Pt[], closed = true) { return curve(P, closed, this.step); }
  fill(pts: Line, color: string) { this.c.fillStyle = color; this.c.fill(pathOf(pts)); }

  /** A brush line; w(t) is the width in units along the line. */
  brush(pts: Line, w: (t: number) => number, color = this.K, rough = 0.06) {
    let q = pts; if (q.length < 2) return;
    if (q.length === 2) { const [a, b] = q; q = Array.from({ length: 7 }, (_, i) => [lerp(a[0], b[0], i / 6), lerp(a[1], b[1], i / 6)]); }
    const n = q.length, A: Line = [], B: Line = []; let j = 0; const lo = 0.35 * this.px;
    for (let i = 0; i < n; i++) {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, v = w(i / (n - 1));
      j = j * 0.72 + (this.R() - 0.5) * rough * v * 2; const h = Math.max(lo, v) / 2 + j; A.push([q[i][0] + nx * h, q[i][1] + ny * h]); B.push([q[i][0] - nx * h, q[i][1] - ny * h]);
    }
    this.c.fillStyle = color; this.c.fill(pathOf([...A, ...B.reverse()]));
  }
  /** A stroke with thin ends, through points; width in pixels. */
  stroke(P: Pt[], w: number, color = this.K, a = 0.15, b = 0.3) { this.brush(this.curve(P, false), taper(w * this.px, a, b), color); }
  /** An outline that is thick in some places and thin in others. */
  outline(pts: Line, w: number, closed = true, color = this.K) {
    const q = closed ? [...pts, pts[0], pts[1]] : pts, ph = this.R() * 9, W = w * this.px, len = q.length * this.step / (this.px * 60);
    this.brush(q, t => W * (0.62 + 0.5 * Math.abs(Math.sin(ph + t * len * 0.5)) + 0.18 * Math.sin(ph * 3 + t * len * 1.3)), color, 0.05);
  }
  sees(pts: Line, m = 0) { const v = this.view; if (!v) return true; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return c > v[0] - m && a < v[2] + m && d > v[1] - m && b < v[3] + m; }

  /** A closed shape: flat colour, lit edge, black side with hatching, creases and outline. */
  shape(name: string, pts: Line, o: ShapeOpts) {
    if (!this.sees(pts, 12)) return; this.seed(name); const c = this.c, pp = pathOf(pts), [ux, uy] = o.L ?? this.light;
    if (o.fill) { c.fillStyle = o.fill; c.fill(pp); }
    if (o.light || o.dark || o.folds || o.inside) {
      c.save(); c.clip(pp); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const m = Math.max(x1 - x0, y1 - y0) + 60, edge = (dx: number, dy: number, col: string) => { const p = new Path2D(); p.rect(x0 - m, y0 - m, x1 - x0 + m * 2, y1 - y0 + m * 2); p.addPath(pathOf(pts.map(q => [q[0] + dx, q[1] + dy]))); c.fillStyle = col; c.fill(p, 'evenodd'); };
      if (o.light) { const s = o.lw ?? 5; edge(-ux * s, -uy * s, o.light); if (o.hot) edge(-ux * s * 0.42, -uy * s * 0.42, o.hot); }
      o.inside?.();
      if (o.dark) { edge(ux * o.dark, uy * o.dark, this.K); if (o.hatch !== 0) this.feathers(pts, o.dark, o.feather ?? o.dark * 1.6, [ux, uy]); }
      for (const f of o.folds ?? []) this.brush(f, taper((o.fw ?? 7) * this.px), this.K, 0.08);
      c.restore();
    }
    if (o.line !== 0) this.outline(pts, o.line ?? 8);
  }
  /** Short strokes that grow out of the black side, like a pen drawing turning a form. */
  private feathers(pts: Line, dk: number, ft: number, [ux, uy]: [number, number]) {
    const n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; } const sg = area > 0 ? 1 : -1, gap = Math.max(1, Math.round(13 * this.px / this.step));
    for (let i = 0; i < n; i += gap) {
      const p = pts[i], q = pts[(i + 1) % n], m = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / m * sg, ny = (q[0] - p[0]) / m * sg, f = nx * ux + ny * uy; if (f < 0.3) continue;
      const k = dk * f, len = ft * (0.5 + this.R() * 0.8) * f, b0 = 7.5 * this.px; this.brush([[p[0] + nx * k * 0.4, p[1] + ny * k * 0.4], [p[0] + nx * (k + len * 0.5) + ux * len * 0.08, p[1] + ny * (k + len * 0.5)], [p[0] + nx * (k + len), p[1] + ny * (k + len)]], t => b0 * (1 - t) + 0.3 * this.px, this.K, 0.05);
    }
  }

  // ------------------------------------------------------------------ arms and legs
  /** A tube between two points, w0 and w1 are half widths; bulge makes the middle a little wider; flat < 1 cuts the end straight, like a sleeve. */
  tube(a: [number, number], b: [number, number], w0: number, w1: number, bulge = 0.06, bend = 0, flat = 1): Tube {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, tx = dx / L, ty = dy / L, nx = -ty, ny = tx, N = Math.max(6, Math.ceil(L / this.step / 2));
    const wd = (u: number) => lerp(w0, w1, u) * (1 + bulge * Math.sin(Math.PI * clamp(u))), mid = (u: number): [number, number] => [a[0] + dx * u + nx * bend * Math.sin(Math.PI * clamp(u)), a[1] + dy * u + ny * bend * Math.sin(Math.PI * clamp(u))];
    const at = (u: number, s: number): [number, number] => { const [x, y] = mid(u), w = wd(clamp(u)) * s; return [x + nx * w, y + ny * w]; }, pts: Line = [], cap = Math.max(5, Math.ceil(w0 * 3 / this.step / 2));
    for (let i = 0; i <= N; i++) pts.push(at(i / N, 1)); for (let i = 1; i < cap; i++) { const g = Math.PI * i / cap, w = w1, e = w * Math.sin(g) * flat; pts.push([b[0] + nx * w * Math.cos(g) + tx * e, b[1] + ny * w * Math.cos(g) + ty * e]); }
    for (let i = N; i >= 0; i--) pts.push(at(i / N, -1)); for (let i = 1; i < cap; i++) { const g = Math.PI * i / cap, w = w0; pts.push([a[0] - nx * w * Math.cos(g) - tx * w * Math.sin(g), a[1] - ny * w * Math.cos(g) - ty * w * Math.sin(g)]); }
    return { pts, at, n: () => [nx, ny] };
  }
  /** Several tubes drawn as one form: one outline round all of them, a black side and a lit side. */
  limb(name: string, T: Tube[], o: { fill: string; light?: string; dark?: number; line?: number; thin?: boolean }) {
    if (!T.some(t => this.sees(t.pts, 12))) return; this.seed(name); const [ux, uy] = this.light;
    for (const t of T) this.outline(t.pts, (o.line ?? 8) * 1.9); for (const t of T) this.fill(t.pts, o.fill);
    T.forEach((t, k) => {
      const [nx, ny] = t.n(0), d = nx * ux + ny * uy, sg = d > 0 ? -1 : 1, f = Math.abs(d), dk = (o.dark ?? 0.5) * (0.35 + 0.65 * f), a = 0, b = 1, N = 16, grow = (i: number) => (o.thin && k === 0 ? Math.min(1, i / 5) : 1), band: Line = [];
      if (o.light && f > 0.2) { const lb: Line = []; for (let i = 0; i <= N; i++) lb.push(t.at(lerp(a, b, i / N), -sg)); for (let i = N; i >= 0; i--) lb.push(t.at(lerp(a, b, i / N), -sg * (1 - 0.3 * f * Math.sin(Math.PI * (0.08 + 0.84 * i / N))))); this.fill(lb, o.light); }
      if (dk > 0.05) {
        for (let i = 0; i <= N; i++) band.push(t.at(lerp(a, b, i / N), sg)); for (let i = N; i >= 0; i--) band.push(t.at(lerp(a, b, i / N), sg * (1 - dk * grow(i) * (0.75 + 0.25 * Math.sin(i * 1.7 + k))))); this.fill(band, this.K);
        const L = Math.hypot(t.at(1, 0)[0] - t.at(0, 0)[0], t.at(1, 0)[1] - t.at(0, 0)[1]), m = Math.max(2, Math.round(L / (13 * this.px))); for (let i = o.thin && k === 0 ? Math.ceil(m * 0.22) : 1; i < m; i++) { const u = lerp(a, b, i / m), e = 1 - dk - (0.25 + 0.3 * this.R()) * f - 0.1; this.brush([t.at(u, sg * (1 - dk * 0.6)), t.at(u + 0.02, sg * lerp(1 - dk, e, 0.6)), t.at(u + 0.035, sg * e)], q => 7 * this.px * (1 - q) + 0.3 * this.px); }
      }
    });
  }

  // ------------------------------------------------------------------ surfaces
  /** Many short strokes, like grass, cloud or water. dir in radians, spread in units along the stroke. */
  strokes(n: number, area: [number, number, number, number], len: [number, number], w: [number, number], colors: string[], dir = 0, bendy = 0.12, near = 0) {
    const [x0, y0, x1, y1] = area; for (let i = 0; i < n; i++) {
      const r = near ? Math.pow(this.R(), near) : this.R(), y = lerp(y0, y1, r), k = near ? 0.25 + 0.95 * r : 1, x = lerp(x0, x1, this.R()), l = lerp(len[0], len[1], this.R()) * k, a = dir + (this.R() - 0.5) * bendy * 2, q: Pt[] = [[x, y], [x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 - l * bendy * (this.R() - 0.3)], [x + Math.cos(a) * l, y + Math.sin(a) * l]];
      const P = this.curve(q, false), W = lerp(w[0], w[1], this.R()) * k, col = colors[Math.floor(this.R() * colors.length)]; if (this.sees(P, W)) this.brush(P, t => W * Math.sin(Math.PI * clamp(t * 0.96 + 0.04)), col, 0.05);
    }
  }
  /** Rings of light with torn edges and rays: the lamp, the sun, a shock. colors go from the outside in. */
  rings(x: number, y: number, r: number, colors: string[], o: { rays?: number; ray?: string[]; squash?: number; seed?: string } = {}) {
    this.seed(o.seed ?? 'rings'); const sq = o.squash ?? 1, n = colors.length;
    colors.forEach((col, i) => { const R0 = r * Math.pow(1 - i / (n + 0.35), 0.9), j = r * 0.035; this.fill(Array.from({ length: 110 }, (_, k) => { const a = k / 110 * 6.2832, q = R0 + (this.R() - 0.5) * j; return [x + Math.cos(a) * q, y + Math.sin(a) * q * sq]; }), col); });
    for (let k = 0; k < (o.rays ?? 0); k++) { const a = (k + this.R() * 0.5) / (o.rays ?? 1) * 6.2832, r0 = r * (0.6 + this.R() * 0.12), r1 = r * (0.8 + this.R() * 0.42), cols = o.ray ?? [this.K, this.K, this.K, colors[Math.min(2, n - 1)]]; this.brush([[x + Math.cos(a) * r0, y + Math.sin(a) * r0 * sq], [x + Math.cos(a) * r1, y + Math.sin(a) * r1 * sq]], t => r * (0.003 + 0.013 * t), cols[k % cols.length], 0.05); }
  }
  /** Lines that run towards one point: the eye goes there. */
  burst(x: number, y: number, r0: number, r1: number, n: number, w: number, colors: string[]) {
    for (let k = 0; k < n; k++) { const a = (k + this.R() * 0.8) / n * 6.2832, q = r0 * (0.86 + this.R() * 0.5), W = w * (0.4 + this.R()); this.brush([[x + Math.cos(a) * q, y + Math.sin(a) * q * 1.25], [x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 1.25]], t => W * t + 0.1 * this.px, colors[Math.floor(this.R() * colors.length)], 0.02); }
  }
}
