// The building kit of the model: boxes, round things, cloth, lamps. Channels use it to build their own furniture (see box/pieces in a channel skill).
// A piece is built in its own small space: x to the right, y towards its front, z up, all in metres, 0,0 in the middle of its place on the floor.
import type { Ctx } from '../../src/draw.ts';
import { linear, radial } from '../../src/draw.ts';
import { TAU, clamp, css, mixc, rng, shade } from '../../src/util.ts';
import { C, S, SIN, V, flat, near, onPlane, sheetBox, type P2, type P3 } from './iso.ts';
import { fillSurface } from './textures.ts';

export type Box = [number, number, number, number, number, number];                       // x0, y0, z0, x1, y1, z1
export const INK = '#1d1210';

/** Knows the size of the drawing, so lines never get too thin to see and surfaces stay sharp. */
export class Brush {
  scale: number;                                                                          // pixels for one sheet metre
  constructor(scale: number) { this.scale = scale; }
  lw(m: number, least = 0.8) { return Math.max(m, least / this.scale); }
  surface(c: Ctx, name: string, color: string, w: number, h: number, x = 0, y = 0) { fillSurface(c, name, color, w, h, this.scale, x, y); }
  /** Text on a plane; size in metres. */
  text(c: Ctx, s: string, x: number, y: number, size: number, o: { color?: string; font?: string; align?: 'left' | 'center' | 'right'; fit?: number } = {}) {
    c.save(); c.translate(x, y); const k = size / 100; c.scale(k, k); c.font = `100px ${o.font ?? 'StudioLabel'}`; c.textAlign = o.align ?? 'center'; c.textBaseline = 'middle'; c.fillStyle = o.color ?? INK;
    const w = c.measureText(s).width; if (o.fit && w * k > o.fit) c.scale(o.fit / (w * k), o.fit / (w * k)); c.fillText(s, 0, 0); c.restore();
  }
}
export type Paint = string | ((c: Ctx, w: number, h: number, D: Brush) => void);

/** What stops the light: a box (0), an upright cylinder (1) or a ball (2). */
export interface Solid { kind: 0 | 1 | 2; x: number; y: number; hx: number; hy: number; cos: number; sin: number; z0: number; z1: number; thin?: boolean }   // thin = leaves and nets: throws a shadow, but its own body is not seen
export interface Part { b: Box; draw: (c: Ctx, D: Brush) => void; solids: Solid[]; s: [number, number, number, number]; name: string }
export interface Lamp { x: number; y: number; z: number; r: number; k: number; color: P3; group: string; size: number; flicker: number }
export interface Glow { x: number; y: number; z: number; r: number; k: number; color: P3; group: string; twinkle: number; dot: number }
export interface Decal { draw: (c: Ctx, D: Brush) => void; s: [number, number, number, number]; z: number }
export interface Seat { x: number; y: number; z: number; h: number; angle: number; name: string }      // a place to sit: floor height z, seat height h, angle = where the person looks

export const WARM: P3 = [255, 178, 92], COOL: P3 = [150, 190, 255], WHITE: P3 = [255, 236, 206];
export const LIGHTS: Record<string, P3> = { warm: WARM, amber: [255, 150, 60], fire: [255, 128, 44], white: WHITE, tube: [214, 235, 255], cool: COOL, red: [255, 70, 50], green: [120, 255, 140], pink: [255, 130, 190], blue: [90, 140, 255] };

export interface BoxPaint { all?: Paint; top?: Paint; front?: Paint; back?: Paint; left?: Paint; right?: Paint; line?: string | false; edge?: number; solid?: boolean; round?: number }
export interface RoundPaint { side?: string; top?: Paint; line?: string | false; solid?: boolean; rings?: [number, string, number][]; shine?: number; soft?: boolean; cap?: string }
type Give = { solid?: boolean; name?: string };

const FACE = { top: 1.02, left: 0.95, right: 0.82 };                                      // small steps of tone, so a form can be read even in flat light
/** Tone of an upright face by its direction: brighter to the left, darker to the right. */
const tone = (nx: number, ny: number) => FACE.right + (FACE.left - FACE.right) * clamp(0.5 + (ny - nx) * 0.5);

export class Kit {
  parts: Part[] = []; decals: Decal[] = []; lamps: Lamp[] = []; glows: Glow[] = []; seats: Seat[] = [];
  private px = 0; private py = 0; private pz = 0; private a = 0; private cos = 1; private sin = 0; private name = ''; private group = 'main';
  rnd: () => number = rng(1);

  /** Starts a new piece at a place of the model. "angle" in degrees: 0 = front to the left-down side, 90 = right-down, 180 = away. */
  put(name: string, x: number, y: number, z: number, angle: number, group = 'main', seed: number | string = `${name}${x}|${y}`) { this.name = name; this.px = x; this.py = y; this.pz = z; this.a = angle * Math.PI / 180; this.cos = Math.cos(this.a); this.sin = Math.sin(this.a); if (Math.abs(this.cos) < 1e-9) this.cos = 0; if (Math.abs(this.sin) < 1e-9) this.sin = 0; this.group = group; this.rnd = rng(seed); return this; }
  /** Own space to model space. */
  at(X: number, Y: number, Z = 0): P3 { return [this.px + X * this.cos + Y * this.sin, this.py - X * this.sin + Y * this.cos, this.pz + Z]; }
  /** Own space to the sheet: use it inside free(). */
  P = (X: number, Y: number, Z = 0): P2 => flat(...this.at(X, Y, Z));

  private add(b: Box, draw: Part['draw'], solids: Solid[]) { this.parts.push({ b, draw, solids, s: sheetBox(b), name: this.name }); }
  private bounds(X: number, Y: number, hw: number, hd: number, z: number, h: number): Box { const [x, y] = this.at(X, Y), ex = Math.abs(this.cos) * hw + Math.abs(this.sin) * hd, ey = Math.abs(this.sin) * hw + Math.abs(this.cos) * hd; return [x - ex, y - ey, this.pz + z, x + ex, y + ey, this.pz + z + h]; }

  /** A block. x, y = its middle, z = its bottom. Each side can have its own colour or drawing. */
  box(X: number, Y: number, z: number, w: number, d: number, h: number, p: Paint | BoxPaint = '#c9b28c') {
    const P: BoxPaint = typeof p === 'object' ? p : { all: p }, [x, y] = this.at(X, Y), { cos, sin } = this, z0 = this.pz + z, z1 = z0 + h, U: P3 = [cos, -sin, 0], W: P3 = [sin, cos, 0], hw = w / 2, hd = d / 2, b = this.bounds(X, Y, hw, hd, z, h);
    const sides = ([['front', W, hd, w], ['back', [-W[0], -W[1], 0], hd, w], ['right', U, hw, d], ['left', [-U[0], -U[1], 0], hw, d]] as [keyof BoxPaint, P3, number, number][]).filter(([, n]) => n[0] + n[1] > 1e-6).sort((q, r) => (q[1][0] + q[1][1]) * q[2] - (r[1][0] + r[1][1]) * r[2]);
    const baseOf = (q?: Paint) => (typeof q === 'string' ? q : typeof P.all === 'string' ? P.all : '#b99c74'), ink = P.line === false ? null : P.line ?? css(mixc(baseOf(P.front ?? P.top), INK, 0.72)), round = P.round ?? 0;
    this.add(b, (c, D) => {
      const fill = (q: Paint | undefined, k: number, fw: number, fh: number) => { const col = q ?? P.all ?? '#b99c74'; if (typeof col === 'string') { c.fillStyle = css(shade(col, k)); if (round) { c.beginPath(); c.roundRect(0, 0, fw, fh, round); c.fill(); } else c.fillRect(0, 0, fw, fh); } else { c.save(); c.beginPath(); c.rect(0, 0, fw, fh); c.clip(); col(c, fw, fh, D); c.restore(); if (k < 1) { c.fillStyle = `rgba(24,12,34,${(1 - k) * 0.9})`; c.fillRect(0, 0, fw, fh); } } };
      for (const [side, n, half, fw] of sides) { const u: P3 = [n[1], -n[0], 0], o: P3 = [x + n[0] * half - u[0] * fw / 2, y + n[1] * half - u[1] * fw / 2, z1]; c.save(); onPlane(c, o, u, [0, 0, -1]); fill(P[side] as Paint, tone(n[0], n[1]), fw, h); c.fillStyle = linear(c, 0, 0, 0, h, [[0, 'rgba(255,240,215,0.07)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(16,6,24,0.2)']]); c.fillRect(0, 0, fw, h); c.restore(); }
      c.save(); onPlane(c, [x - U[0] * hw - W[0] * hd, y - U[1] * hw - W[1] * hd, z1], U, W); fill(P.top, FACE.top, w, d); c.restore();
      if (!ink) return;
      const corner = (i: number, zz: number) => flat(x + U[0] * (i === 0 || i === 3 ? -hw : hw) + W[0] * (i < 2 ? -hd : hd), y + U[1] * (i === 0 || i === 3 ? -hw : hw) + W[1] * (i < 2 ? -hd : hd), zz), top = [0, 1, 2, 3].map(i => corner(i, z1)), low = [0, 1, 2, 3].map(i => corner(i, z0));
      const hull = outline([...top, ...low]); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = D.lw(0.022, 0.9); trace(c, hull, true); c.stroke();
      const k = P.edge ?? 0.5; if (k > 0) { c.strokeStyle = `rgba(255,244,220,${0.5 * k})`; c.lineWidth = D.lw(0.014, 0.7); for (let i = 0; i < 4; i++) { const m = (i + 1) % 4, mid: P2 = [(top[i][0] + top[m][0]) / 2, (top[i][1] + top[m][1]) / 2], cx = (top[0][0] + top[2][0]) / 2, cy = (top[0][1] + top[2][1]) / 2; if (mid[1] > cy + 1e-4 || (Math.abs(mid[1] - cy) < 1e-4 && mid[0] < cx)) { trace(c, [top[i], top[m]], false); c.stroke(); } } }
    }, P.solid === false ? [] : [{ kind: 0, x, y, hx: hw, hy: hd, cos, sin, z0, z1 }]);
    return this;
  }

  /** An upright round thing: pot, glass, pillar, drum. */
  cyl(X: number, Y: number, z: number, r: number, h: number, p: string | RoundPaint = '#c9b28c') { return this.lathe(X, Y, z, [[0, r], [h, r]], p); }

  /** A round thing with a changing outline: list of [height, radius] from bottom to top. */
  lathe(X: number, Y: number, z: number, outlineOf: [number, number][], p: string | RoundPaint = '#c9b28c') {
    const P: RoundPaint = typeof p === 'object' ? p : { side: p }, col = P.side ?? '#c9b28c', [x, y] = this.at(X, Y), z0 = this.pz + z, prof = outlineOf.map(([a, r]) => [a, Math.max(0.0005, r)] as [number, number]), R = Math.max(...prof.map(q => q[1])), h = prof[prof.length - 1][0], rt = prof[prof.length - 1][1], rb = prof[0][1];
    // the light needs simple bodies: one cylinder for every stretch of about the same thickness
    const stack: [number, number, number][] = []; for (let i = 1; i < prof.length; i++) { const [a, r0] = prof[i - 1], [b, r1] = prof[i], n = Math.abs(r1 - r0) > 0.05 && Math.abs(r1 - r0) > 0.2 * Math.max(r0, r1) && b - a > 0.08 ? 3 : 1; for (let q = 0; q < n; q++) { const lo = a + (b - a) * q / n, hi = a + (b - a) * (q + 1) / n, m = r0 + (r1 - r0) * (q + 0.5) / n, last = stack[stack.length - 1]; if (hi - lo < 1e-4) continue; if (last && Math.abs(last[2] - m) < 0.02 + 0.18 * m) last[1] = hi; else stack.push([lo, hi, m]); } }
    this.add([x - R, y - R, z0, x + R, y + R, z0 + h], (c, D) => {
      const [cx, cy] = flat(x, y, z0), Y2 = (q: number) => cy - q * V, L: P2[] = prof.map(([a, r]) => [cx - r, Y2(a)]), Rr: P2[] = prof.map(([a, r]) => [cx + r, Y2(a)]);
      const body = () => { c.beginPath(); c.moveTo(...L[0]); smoothTo(c, L, !P.soft); c.ellipse(cx, Y2(h), rt, rt * SIN, 0, Math.PI, TAU); smoothTo(c, [...Rr].reverse(), !P.soft); c.ellipse(cx, Y2(prof[0][0]), rb, rb * SIN, 0, 0, Math.PI); c.closePath(); };
      body(); const k = P.shine ?? 0.5; c.fillStyle = linear(c, cx - R, 0, cx + R, 0, [[0, css(shade(col, 0.86))], [0.22, css(mixc(shade(col, 1.06), '#fff6e0', 0.16 * k))], [0.42, css(col)], [0.78, css(mixc(shade(col, 0.72), '#2a1a3a', 0.12))], [1, css(mixc(shade(col, 0.56), '#2a1a3a', 0.16))]]); c.fill();
      if (P.rings) { c.save(); body(); c.clip(); for (const [a, rc, w] of P.rings) { const r = radiusAt(prof, a); c.strokeStyle = rc; c.lineWidth = w * V; c.beginPath(); c.ellipse(cx, Y2(a), r, r * SIN, 0, 0, Math.PI); c.stroke(); } c.restore(); }
      const line = P.line === false ? null : P.line ?? css(mixc(col, INK, 0.7)); if (line) { c.strokeStyle = line; c.lineWidth = D.lw(0.02, 0.85); c.lineJoin = 'round'; body(); c.stroke(); }
      if (rt > 0.01) { c.save(); c.beginPath(); c.ellipse(cx, Y2(h), rt, rt * SIN, 0, 0, TAU); if (typeof P.top === 'function') { c.clip(); onPlane(c, [x - rt, y - rt, z0 + h], [1, 0, 0], [0, 1, 0]); P.top(c, rt * 2, rt * 2, D); } else { c.fillStyle = css(P.top ? P.top : shade(col, 1.1)); c.fill(); } c.restore(); c.beginPath(); c.ellipse(cx, Y2(h), rt, rt * SIN, 0, 0, TAU); if (line) { c.strokeStyle = line; c.lineWidth = D.lw(0.014, 0.7); c.stroke(); } }
    }, P.solid === false ? [] : stack.map(([a, b, m]) => ({ kind: 1, x, y, hx: m, hy: m, cos: 1, sin: 0, z0: z0 + a, z1: z0 + b })));
    return this;
  }

  ball(X: number, Y: number, z: number, r: number, col = '#c9b28c', o: { line?: string | false; solid?: boolean; shine?: number; squash?: number } = {}) {
    const [x, y] = this.at(X, Y), zc = this.pz + z + r, q = o.squash ?? 1;
    this.add([x - r, y - r, zc - r * q, x + r, y + r, zc + r * q], (c, D) => { const [cx, cy] = flat(x, y, zc); c.beginPath(); c.ellipse(cx, cy, r, r * (q * V + (1 - V) * 1), 0, 0, TAU); c.fillStyle = radial(c, cx - r * 0.35, cy - r * 0.42, 0, r * 1.5, [[0, css(mixc(col, '#fff8e8', 0.2 + 0.4 * (o.shine ?? 0.4)))], [0.42, css(col)], [1, css(mixc(shade(col, 0.55), '#24143a', 0.2))]]); c.fill(); if (o.line !== false) { c.strokeStyle = o.line ?? css(mixc(col, INK, 0.7)); c.lineWidth = D.lw(0.018, 0.8); c.stroke(); } }, o.solid === false ? [] : [{ kind: 2, x, y, hx: r, hy: r, cos: 1, sin: 0, z0: zc - r, z1: zc + r }]);
    return this;
  }

  /** A straight stick between two points: legs, poles, ropes. */
  rod(a: P3, b: P3, r: number, col = '#6b4a30', o: { line?: boolean; solid?: boolean } = {}) {
    const A = this.at(...a), B = this.at(...b), m = r; const box: Box = [Math.min(A[0], B[0]) - m, Math.min(A[1], B[1]) - m, Math.min(A[2], B[2]), Math.max(A[0], B[0]) + m, Math.max(A[1], B[1]) + m, Math.max(A[2], B[2]) + 0.001], up = Math.hypot(A[0] - B[0], A[1] - B[1]) < 0.05;
    this.add(box, (c, D) => { const p = flat(...A), q = flat(...B); c.lineCap = 'round'; if (o.line !== false) { c.strokeStyle = css(mixc(col, INK, 0.75)); c.lineWidth = r * 2 + D.lw(0.03, 1.2); trace(c, [p, q], false); c.stroke(); } c.strokeStyle = col; c.lineWidth = r * 2; trace(c, [p, q], false); c.stroke(); c.strokeStyle = 'rgba(255,245,220,0.35)'; c.lineWidth = r * 0.6; trace(c, [[p[0] - r * 0.4, p[1]], [q[0] - r * 0.4, q[1]]], false); c.stroke(); }, o.solid === false || !up ? [] : [{ kind: 1, x: A[0], y: A[1], hx: r, hy: r, cos: 1, sin: 0, z0: box[2], z1: box[5] }]);
    return this;
  }

  /** A flat upright sheet facing the front of the piece: painting, curtain, board, mirror. */
  panel(X: number, Y: number, z: number, w: number, h: number, p: Paint, o: { depth?: number; line?: string | false; back?: Paint; solid?: boolean } = {}) { return this.box(X, Y, z, w, o.depth ?? 0.04, h, { all: typeof p === 'string' ? p : '#8a6a4a', front: p, back: o.back, line: o.line, solid: o.solid ?? false, edge: 0.25 }); }

  /** A flat drawing on the floor (or on something at height z): carpet, paper, petals. */
  rug(X: number, Y: number, w: number, d: number, p: Paint, z = 0) {
    const U = this.at(X + 1, Y), O = this.at(X - w / 2, Y - d / 2, z), M = this.at(X, Y), u: P3 = [U[0] - M[0], U[1] - M[1], 0], v: P3 = [-u[1], u[0], 0], b = this.bounds(X, Y, w / 2, d / 2, z, 0.002);
    const draw = (c: Ctx, D: Brush) => { c.save(); onPlane(c, O, u, v); if (typeof p === 'string') { c.fillStyle = p; c.fillRect(0, 0, w, d); } else p(c, w, d, D); c.restore(); };
    if (this.pz + z < 0.02) this.decals.push({ draw, s: sheetBox(b), z: this.pz + z }); else this.add(b, draw, []); return this;
  }

  /** Any drawing of your own. box = [x0, y0, z0, x1, y1, z1] in the space of the piece; draw with k.P(x, y, z). */
  free(b: Box, draw: (c: Ctx, D: Brush, P: (X: number, Y: number, Z?: number) => P2) => void, o: Give & { solids?: ('box' | 'ball' | 'cyl' | 'thin') } = {}) {
    const q = [this.at(b[0], b[1], b[2]), this.at(b[3], b[1], b[2]), this.at(b[0], b[4], b[2]), this.at(b[3], b[4], b[5])], B: Box = [Math.min(...q.map(p => p[0])), Math.min(...q.map(p => p[1])), this.pz + b[2], Math.max(...q.map(p => p[0])), Math.max(...q.map(p => p[1])), this.pz + b[5]], at = { px: this.px, py: this.py, pz: this.pz, cos: this.cos, sin: this.sin };
    const P = (X: number, Y: number, Z = 0): P2 => flat(at.px + X * at.cos + Y * at.sin, at.py - X * at.sin + Y * at.cos, at.pz + Z), kind = o.solids === 'ball' || o.solids === 'thin' ? 2 : o.solids === 'cyl' ? 1 : 0, sz = o.solids === 'thin' ? 0.55 : 1;
    this.add(B, (c, D) => { c.save(); draw(c, D, P); c.restore(); }, o.solids ? [{ kind, x: (B[0] + B[3]) / 2, y: (B[1] + B[4]) / 2, hx: (B[3] - B[0]) / 2 * sz, hy: (B[4] - B[1]) / 2 * sz, cos: 1, sin: 0, z0: B[2], z1: B[5], thin: o.solids === 'thin' }] : []); return this;
  }

  /** A place to sit, h metres high. The person looks to the front of the piece. */
  seat(X: number, Y: number, h: number) { const [x, y] = this.at(X, Y); this.seats.push({ x, y, z: this.pz, h, angle: this.a, name: this.name }); return this; }
  /** A light. r = how far it reaches, k = how strong (1 = a good room lamp). */
  lamp(X: number, Y: number, z: number, o: { r?: number; k?: number; color?: string | P3; group?: string; size?: number; flicker?: number; glow?: number } = {}) {
    const [x, y, zz] = this.at(X, Y, z), color = typeof o.color === 'string' ? LIGHTS[o.color] ?? WARM : o.color ?? WARM, group = o.group ?? this.group;
    this.lamps.push({ x, y, z: zz, r: o.r ?? 6, k: o.k ?? 1, color, group, size: o.size ?? 0.14, flicker: o.flicker ?? 0 }); if (o.glow !== 0) this.glows.push({ x, y, z: zz, r: (o.glow ?? 1) * 0.9, k: 0.8, color, group, twinkle: o.flicker ? 0.35 : 0, dot: 0 }); return this;
  }
  /** Only a shine that we see, it lights nothing: small bulbs, candles, screens. */
  glow(X: number, Y: number, z: number, r: number, o: { k?: number; color?: string | P3; group?: string; twinkle?: number; dot?: number } = {}) { const [x, y, zz] = this.at(X, Y, z); this.glows.push({ x, y, z: zz, r, k: o.k ?? 1, color: typeof o.color === 'string' ? LIGHTS[o.color] ?? WARM : o.color ?? WARM, group: o.group ?? this.group, twinkle: o.twinkle ?? 0, dot: o.dot ?? 0 }); return this; }
}

/** A thing that channels can place by name. */
export interface Piece { note: string; build: (k: Kit, o: { [option: string]: any }) => void }

// ------------------------------------------------------------------ helpers for drawings
export function trace(c: Ctx, pts: P2[], close = true) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close) c.closePath(); }
/** Goes on through points with soft corners. */
export function smoothTo(c: Ctx, pts: P2[], straight = false) { if (straight || pts.length < 3) { for (const p of pts) c.lineTo(p[0], p[1]); return; } c.lineTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const m: P2 = i === pts.length - 2 ? pts[i + 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } }
export function radiusAt(prof: [number, number][], h: number) { for (let i = 1; i < prof.length; i++) if (h <= prof[i][0]) { const [a, r0] = prof[i - 1], [b, r1] = prof[i]; return r0 + (r1 - r0) * clamp((h - a) / Math.max(1e-6, b - a)); } return prof[prof.length - 1][1]; }
/** Outer line around points. */
export function outline(pts: P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (q: P2[]) => { const h: P2[] = []; for (const a of q) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], a) <= 1e-9) h.pop(); h.push(a); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}

// ------------------------------------------------------------------ what is in front of what
const E = 0.004;
/** Can a stand in front of b? Boxes that do not cut each other give a clear answer. */
const over = (a: Box, b: Box) => a[3] > b[0] + E && a[4] > b[1] + E && a[5] > b[2] + E;
/** True when a must be painted after b. */
export function isInFront(a: Box, b: Box) { const f = over(a, b), g = over(b, a); return f && g ? near((a[0] + a[3]) / 2, (a[1] + a[4]) / 2, (a[2] + a[5]) / 2) > near((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2) : f; }
export const meet = (a: readonly number[], b: readonly number[], m = 0) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;

/** Paint order: every part after all parts that stand behind it. */
export function inOrder(parts: Part[]): Part[] {
  const n = parts.length, idx = parts.map((_, i) => i).sort((a, b) => parts[a].s[0] - parts[b].s[0]), after: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) { const a = parts[idx[i]]; for (let j = i + 1; j < n; j++) { const b = parts[idx[j]]; if (b.s[0] >= a.s[2]) break; if (a.s[1] < b.s[3] && a.s[3] > b.s[1]) { const f = over(a.b, b.b), g = over(b.b, a.b); if (!f && !g) continue; if (isInFront(a.b, b.b)) after[idx[i]].push(idx[j]); else after[idx[j]].push(idx[i]); } } }
  const out: Part[] = [], state = new Uint8Array(n), start = parts.map((_, i) => i).sort((a, b) => { const p = parts[a].b, q = parts[b].b; return p[0] + p[1] + p[2] - (q[0] + q[1] + q[2]); });
  for (const s of start) { if (state[s]) continue; const st: [number, number][] = [[s, 0]]; state[s] = 1; while (st.length) { const top = st[st.length - 1], list = after[top[0]]; if (top[1] < list.length) { const k = list[top[1]++]; if (!state[k]) { state[k] = 1; st.push([k, 0]); } } else { state[top[0]] = 2; out.push(parts[top[0]]); st.pop(); } } }
  return out;
}
export { C, S, V, SIN };
