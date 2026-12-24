// The leather look: every puppet part and set piece is a cut-out of dyed, see-through leather held against a lamp-lit
// screen. leather(pts, o) draws one piece: a dark cut edge with lamp light bleeding round it, the dye glowing from
// behind (brighter in the middle), a leather grain, ink patterns, and a row of punched holes that shine.
// Pure functions of their inputs, so every frame renders the same twice.
import { ctx, TAU, clamp, lerp, rnd, rgba, mixc, shade } from './lib.js';

/** the stage light, set per shot (stage.js): its colour tints the glow round every piece and the holes */
export const DBG = { tex: true };
export const LIGHT = { col: '#FFB54A', hole: '#FFF0C2', k: 1, edge: '#1C0D05' };

// ---------- geometry ----------
/** points along a smooth closed (or open) Catmull-Rom curve through pts: `per` samples per span */
export function sample(pts, closed = true, per = 7) {
  const n = pts.length, out = [], P = (i) => pts[closed ? ((i % n) + n) % n : clamp(i, 0, n - 1)];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
const area = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
/** the outline moved d units inwards (negative d = outwards) */
export function inset(P, d) {
  const s = area(P) > 0 ? 1 : -1, n = P.length;
  return P.map((p, i) => {
    const a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
    let nx = (b[1] - a[1]), ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    return [p[0] - nx * d * s, p[1] - ny * d * s];
  });
}
export function trace(P, closed = true) {
  ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
  if (closed) ctx.closePath();
}
/** evenly spaced points every `step` units along a closed outline */
export function along(P, step, closed = true) {
  const out = []; let carry = step * 0.5;
  const m = closed ? P.length : P.length - 1;
  for (let i = 0; i < m; i++) {
    const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let s = carry;
    while (s < l) { out.push([lerp(a[0], b[0], s / l), lerp(a[1], b[1], s / l)]); s += step; }
    carry = s - l;
  }
  return out;
}
export function bbox(P) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
/** a band along a centre line (a tail, a trunk, a snake, a bow): outline points, width w0 at the start → w1 at the end */
export function strip(center, w0, w1 = w0, per = 6) {
  const C = center.length > 2 ? sample(center, false, per) : center, L = [], R = [], n = C.length;
  for (let i = 0; i < n; i++) {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = lerp(w0, w1, i / (n - 1)) / 2, nx = -dy / l * w, ny = dx / l * w;
    L.push([C[i][0] + nx, C[i][1] + ny]); R.push([C[i][0] - nx, C[i][1] - ny]);
  }
  return L.concat(R.reverse());
}
/** a rounded box / ellipse / ring as outline points, for quick pieces */
export const ellPts = (x, y, rx, ry, n = 28, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * TAU; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

// ---------- the leather grain (made once) ----------
let TEX = null, TEXP = null;
function texture() {
  if (TEX) return TEX;
  TEX = document.createElement('canvas'); TEX.width = TEX.height = 384;
  const g = TEX.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 140; i++) {                       // soft blotches: the uneven dye and thickness of hide
    const x = rnd(i * 3.1) * 384, y = rnd(i * 7.7) * 384, r = 14 + rnd(i * 1.9) * 60, light = rnd(i * 5.3) > 0.5;
    for (const [ox, oy] of [[0, 0], [384, 0], [-384, 0], [0, 384], [0, -384]]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)'); gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {                       // fibres
    const x = rnd(i * 2.3 + 9) * 384, y = rnd(i * 4.9 + 1) * 384, a = rnd(i * 6.1) * TAU, l = 6 + rnd(i * 8.3) * 22;
    g.strokeStyle = rnd(i * 1.7) > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'; g.lineWidth = 1 + rnd(i) * 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  const im = g.getImageData(0, 0, 384, 384);
  for (let i = 0; i < im.data.length; i += 4) { const v = (rnd(i * 0.13 + 5) - 0.5) * 26; im.data[i] += v; im.data[i + 1] += v; im.data[i + 2] += v; }
  g.putImageData(im, 0, 0);
  return TEX;
}

// ---------- one leather piece ----------
/**
 * pts: outline points (local units). o:
 *   col     the dye colour                     edge   width of the dark cut edge (6)
 *   holes   spacing of the punched holes along the edge (18; 0 = none)   holeR (2.6)   holeIn (7)
 *   deco(I, B)  ink patterns, drawn clipped inside the dye (I = inner outline, B = its box)
 *   glow    lamp light bleeding round the edge (1; 0 = none)   dark   0..1 darker (a piece further back)
 *   per     curve smoothness (7)   poly: true = straight sides (no curve)   alpha
 */
export function leather(pts, o = {}) {
  const P = o.poly ? pts : sample(pts, true, o.per ?? 7);
  const edge = o.edge ?? 6, col = o.dark ? shade(o.col || '#C27A35', -0.45 * o.dark) : (o.col || '#C27A35');
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const gl = (o.glow ?? 1) * LIGHT.k;
  if (gl > 0) { ctx.shadowColor = rgba(LIGHT.col, Math.min(0.85, 0.6 * gl)); ctx.shadowBlur = 22 * gl; }
  trace(P); ctx.fillStyle = o.ink || LIGHT.edge; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  const I = edge > 0 ? inset(P, edge) : P, B = bbox(I);
  ctx.save(); trace(I); ctx.clip();
  const r = Math.max(B.w, B.h) * 0.75;
  const gr = ctx.createRadialGradient(B.cx - B.w * 0.08, B.cy - B.h * 0.12, 0, B.cx, B.cy, r);
  gr.addColorStop(0, shade(col, 0.34)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, -0.38));
  ctx.fillStyle = gr; ctx.fillRect(B.x0 - 2, B.y0 - 2, B.w + 4, B.h + 4);
  if (o.tex !== 0 && DBG.tex) {
    if (!TEXP) TEXP = ctx.createPattern(texture(), 'repeat');
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha *= 0.9; ctx.fillStyle = TEXP; ctx.fillRect(B.x0 - 2, B.y0 - 2, B.w + 4, B.h + 4);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = o.alpha ?? 1;
  }
  if (o.deco) o.deco(I, B);
  ctx.restore();
  const hs = o.holes ?? 18;
  if (hs > 0 && edge > 0) holes(along(inset(P, edge + (o.holeIn ?? 7)), hs), o.holeR ?? 2.6, o.dark);
  ctx.restore();
  return { P, I, B };
}

/** one lamp glow round several pieces at once (much faster than a glow on each): draw it first, then the pieces with
 *  glow: 0. polys: outlines as for leather(); o: { glow (1), per, poly } */
export function glowFill(polys, o = {}) {
  const gl = (o.glow ?? 1) * LIGHT.k; if (gl <= 0 || !polys.length) return;
  ctx.save(); ctx.shadowColor = rgba(LIGHT.col, Math.min(0.85, 0.6 * gl)); ctx.shadowBlur = 22 * gl;
  ctx.beginPath();
  for (const pts of polys) { const P = o.poly ? pts : sample(pts, true, o.per ?? 7); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
  ctx.fillStyle = o.ink || LIGHT.edge; ctx.fill(); ctx.restore();
}

/** punched holes: lamp light shining through */
export function holes(pts, r = 2.6, dark = 0) {
  const c = dark ? mixc(LIGHT.hole, '#7A5A30', 0.5 * dark) : LIGHT.hole;
  ctx.fillStyle = rgba(LIGHT.col, 0.35 * LIGHT.k);
  for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, TAU); ctx.fill(); }
  ctx.fillStyle = c;
  for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
}

// ---------- ink patterns (call inside deco) ----------
export const INK = '#1C0D05';
export function inkLine(pts, w = 3, col = INK) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
/** a horizontal band of the given height with a zigzag inside (hems, borders) */
export function band(B, y, h, o = {}) {
  ctx.fillStyle = o.fill || rgba(INK, 0.85); ctx.fillRect(B.x0 - 4, y, B.w + 8, 3);
  ctx.fillRect(B.x0 - 4, y + h - 3, B.w + 8, 3);
  if (o.fillIn) { ctx.fillStyle = o.fillIn; ctx.fillRect(B.x0 - 4, y + 3, B.w + 8, h - 6); }
  const st = o.step ?? h * 0.9, zz = [];
  for (let x = B.x0 - st; x < B.x1 + st; x += st / 2) zz.push([x, y + ((Math.round((x - B.x0) / (st / 2)) & 1) ? 5 : h - 5)]);
  if (o.zig !== false) inkLine(zz, 2.4, o.col || INK);
  if (o.dots) { ctx.fillStyle = o.dots; for (let x = B.x0 + st / 4; x < B.x1; x += st / 2) { ctx.beginPath(); ctx.arc(x, y + h / 2, 2.4, 0, TAU); ctx.fill(); } }
}
/** vertical stripes (pleats) */
export function pleats(B, gap = 22, o = {}) {
  for (let x = B.x0 + gap / 2; x < B.x1; x += gap) inkLine([[x, B.y0 - 4], [x + (o.slant || 0), B.y1 + 4]], o.w ?? 2, o.col || rgba(INK, 0.55));
}
/** a field of small rosettes / dots (block-print cloth) */
export function dotField(B, gap = 30, o = {}) {
  let row = 0;
  for (let y = B.y0 + gap / 2; y < B.y1; y += gap * 0.86, row++)
    for (let x = B.x0 + (row & 1 ? gap / 2 : 0); x < B.x1 + gap; x += gap) {
      ctx.fillStyle = o.col || rgba(INK, 0.6); ctx.beginPath(); ctx.arc(x, y, o.r ?? 3.2, 0, TAU); ctx.fill();
      if (o.ring) { ctx.strokeStyle = o.col || rgba(INK, 0.6); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, (o.r ?? 3.2) * 2.4, 0, TAU); ctx.stroke(); }
    }
}
/** holes punched in a pattern inside a piece (a flower of holes, a line of holes) */
export function holeRosette(x, y, r = 14, n = 8, hr = 2.4) { holes([[x, y], ...Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r])], hr); }
export function holeLine(a, b, step = 14, hr = 2.3) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(l / step)); holes(Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]), hr); }

/** a joint pin (the knot of thread that holds two pieces) */
export function pin(x, y, r = 7) {
  ctx.fillStyle = '#2A170B'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba('#E8C27A', 0.8); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, TAU); ctx.stroke();
}
