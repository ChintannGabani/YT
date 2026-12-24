// The Kaagaz Lantern look: every shape is a piece of cut paper: flat colour, paper fibres, a slightly dark cut edge,
// and a soft shadow on whatever is behind it (the layers float a little apart, like a diorama in a box).
//   piece(path, col, o)   draw one piece (path = Path2D; o: shadow blur, sx/sy offset, shadowA, tex, edge, alpha)
//   P(pts, seed, amp)     a polygon with a hand-cut (scissors) edge → Path2D
//   S(pts)                a smooth outline → Path2D (soft shapes: faces, cloth)
//   brad(x, y, r)         a brass split-pin (the puppet's joint)
//   strip(...)            a torn paper band (title card, end card)
import { ctx, TAU, rnd, smooth, poly, cut, rgba } from './lib.js';

let tex = null, texPat = null, texCtx = null;
function paperTex() {
  if (tex) return tex;
  tex = document.createElement('canvas'); tex.width = tex.height = 512; const c = tex.getContext('2d');
  c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = 110 + rnd(i) * 40 | 0; c.fillStyle = `rgba(${v},${v},${v},0.35)`; c.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 1 + rnd(i * 5) * 2, 1); }
  c.lineWidth = 0.8;
  for (let i = 0; i < 700; i++) {
    const x = rnd(i * 11) * 512, y = rnd(i * 13) * 512, a = rnd(i * 17) * TAU, L = 6 + rnd(i * 19) * 18, v = rnd(i * 23) > 0.5 ? 170 : 95;
    c.strokeStyle = `rgba(${v},${v},${v},0.5)`; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * L / 2 + 3, y + Math.sin(a) * L / 2, x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
  }
  return tex;
}
function pattern() {
  if (texCtx !== ctx) { texCtx = ctx; texPat = ctx.createPattern(paperTex(), 'repeat'); }
  return texPat;
}
export const GLOBAL = { shadow: 1, tex: 1 };   // scale every piece's shadow / texture (sheets and quick tests)

/** one paper piece */
export function piece(path, col, o = {}) {
  if (!path) return;
  const sh = (o.shadow ?? 14) * GLOBAL.shadow;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (sh > 0) { ctx.shadowColor = `rgba(6,5,12,${o.shadowA ?? 0.6})`; ctx.shadowBlur = sh; const m = ctx.getTransform(), k = Math.hypot(m.a, m.b); ctx.shadowOffsetX = (o.sx ?? 4) * k; ctx.shadowOffsetY = (o.sy ?? 7) * k; }
  ctx.fillStyle = col; ctx.fill(path);
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
  const tx = (o.tex ?? 0.55) * GLOBAL.tex;
  if (tx > 0) { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha *= tx; ctx.fillStyle = pattern(); ctx.fill(path); }
  ctx.restore();
  if ((o.edge ?? 2) > 0) { ctx.save(); if (o.alpha != null) ctx.globalAlpha *= o.alpha; ctx.lineWidth = o.edge ?? 2; ctx.strokeStyle = o.edgeCol || 'rgba(20,12,10,0.35)'; ctx.stroke(path); ctx.restore(); }
}
export const P = (pts, seed = 1, amp = 2.2, step = 18) => poly(cut(pts, seed, amp, step));
export const S = (pts, closed = true) => smooth(pts, closed);
/** a rectangle with cut edges */
export const box = (x, y, w, h, seed = 1, amp = 2.2) => P([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed, amp);

export function brad(x, y, r = 6) {
  ctx.save(); const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, '#FFE9A8'); g.addColorStop(0.5, '#C99A3A'); g.addColorStop(1, '#6E4E1A');
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2;
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
/** a plain filled shape, no shadow (small details: pupils, lines) */
export function dot(x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); ctx.fill(); }
export function oval(x, y, rx, ry, col, rot = 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); ctx.fill(); }
export function stroke(pts, col, w, closed = false) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.stroke(smooth(pts, closed)); ctx.restore();
}
/** a torn strip of paper (cards): centre cx, cy, width w, height h */
export function strip(cx, cy, w, h, col, seed = 7, o = {}) {
  const x0 = cx - w / 2, y0 = cy - h / 2, pts = [];
  for (let i = 0; i <= 24; i++) pts.push([x0 + w * i / 24, y0 + (rnd(seed + i) - 0.5) * h * 0.12]);
  for (let i = 0; i <= 6; i++) pts.push([x0 + w + (rnd(seed + 40 + i) - 0.5) * 14, y0 + h * i / 6]);
  for (let i = 24; i >= 0; i--) pts.push([x0 + w * i / 24, y0 + h + (rnd(seed + 60 + i) - 0.5) * h * 0.12]);
  for (let i = 6; i >= 0; i--) pts.push([x0 + (rnd(seed + 90 + i) - 0.5) * 14, y0 + h * i / 6]);
  piece(poly(pts), col, { shadow: 18, ...o });
}
export { rgba };
