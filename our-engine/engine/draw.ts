// Drawing helpers shared by characters, places, props and effects.
import { createCanvas, type Canvas, type SKRSContext2D } from '@napi-rs/canvas';
import { TAU, clamp } from './util.ts';

export type Ctx = SKRSContext2D;
export type { Canvas };
export const newCanvas = (w: number, h: number) => createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));

export const ellipse = (c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.01, Math.abs(rx)), Math.max(0.01, Math.abs(ry)), rot, 0, TAU); };
export const blob = (c: Ctx, color: string, x: number, y: number, rx: number, ry = rx, rot = 0) => { c.fillStyle = color; ellipse(c, x, y, rx, ry, rot); c.fill(); };

/** Two circles joined by tangent lines: arms, legs, branches. */
export function capsule(c: Ctx, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1), d = Math.max(0.001, Math.hypot(x2 - x1, y2 - y1));
  const k = Math.acos(clamp((r1 - r2) / d, -1, 1));
  c.beginPath(); c.arc(x1, y1, r1, a + k, a - k + TAU); c.arc(x2, y2, r2, a - k, a + k); c.closePath();
}
export const limb = (c: Ctx, color: string, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) => { c.fillStyle = color; capsule(c, x1, y1, r1, x2, y2, r2); c.fill(); };

export function line(c: Ctx, color: string, w: number, pts: number[], close = false) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); c.stroke();
}
export function curve(c: Ctx, color: string, w: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
}
/** Smooth closed (or open) curve through points: soft cloth and body outlines. */
export function spline(c: Ctx, pts: [number, number][], closed = true, k = 1 / 6) {
  const n = pts.length;
  if (n < 3) { poly(c, pts); return; }
  const P = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
  }
  if (closed) c.closePath();
}
export function poly(c: Ctx, pts: [number, number][]) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }
export function radial(c: Ctx, x: number, y: number, r0: number, r1: number, stops: [number, string][]) { const g = c.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(r0 + 0.01, r1)); stops.forEach(([o, col]) => g.addColorStop(clamp(o), col)); return g; }
export function linear(c: Ctx, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(clamp(o), col)); return g; }

/** A soft round glow (lamps, windows, the moon), best drawn with 'lighter'. */
export function glow(c: Ctx, x: number, y: number, r: number, color: [number, number, number], a: number) {
  if (a <= 0.003) return;
  const [R, G, B] = color.map(v => Math.round(v));
  c.fillStyle = radial(c, x, y, 0, r, [[0, `rgba(${R},${G},${B},${a})`], [0.35, `rgba(${R},${G},${B},${a * 0.42})`], [1, `rgba(${R},${G},${B},0)`]]);
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Soft dark ellipse on the ground under a person or object. */
export function contactShadow(c: Ctx, x: number, y: number, rx: number, ry: number, a: number) {
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  c.fillStyle = radial(c, 0, 0, 0, rx, [[0, `rgba(10,8,18,${a})`], [0.55, `rgba(10,8,18,${a * 0.6})`], [1, 'rgba(10,8,18,0)']]);
  c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore();
}

export const resetCtx = (c: Ctx) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; };
