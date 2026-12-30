// Small painting kit: brush strokes, soft shading, splines, noise. Pure code, no pictures.
import { createCanvas, GlobalFonts, Path2D } from '../../../engine/node_modules/@napi-rs/canvas/index.js';
export { createCanvas, GlobalFonts, Path2D };
export const W = 1920, H = 1080, TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, ease = (t, a, b) => smooth((t - a) / (b - a));
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rng = seed => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const noise = (x, s = 0) => { const i = Math.floor(x), f = x - i; return lerp(hash(i + s * 57.3), hash(i + 1 + s * 57.3), f * f * (3 - 2 * f)) * 2 - 1; };
export const noise2 = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), h = (a, b) => hash(a * 1.13 + b * 41.7 + s * 13.1); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v) * 2 - 1; };
export const fbm2 = (x, y, s = 0, o = 4) => { let v = 0, a = 0.5; for (let i = 0; i < o; i++) { v += a * noise2(x, y, s + i); x *= 2.03; y *= 2.03; a *= 0.5; } return v; };
export const hex = c => (Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))), rgb = (c, a = 1) => { const q = hex(c); return `rgba(${clamp(Math.round(q[0]), 0, 255)},${clamp(Math.round(q[1]), 0, 255)},${clamp(Math.round(q[2]), 0, 255)},${a})`; };
export const mix = (a, b, k) => { const p = hex(a), q = hex(b); return p.map((x, i) => lerp(x, q[i], clamp(k))); }, bright = (c, k) => hex(c).map(x => x * k);
export const sheet = (w = W, h = H) => { const c = createCanvas(Math.ceil(w), Math.ceil(h)); return { c, g: c.getContext('2d'), w: Math.ceil(w), h: Math.ceil(h) }; };
const box = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
/** A smooth line through points. Handles never get longer than a part of their own piece, so thin things do not split at the ends. */
export function curve(pts, closed = true, k = 1) {
  const p = new Path2D(), n = pts.length, at = i => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]), hold = (x, y, m) => { const l = Math.hypot(x, y); return l > m && l > 0 ? [x * m / l, y * m / l] : [x, y]; }; p.moveTo(...pts[0]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), q = k / 6, m = 0.40 * Math.hypot(c[0] - b[0], c[1] - b[1]), u = hold((c[0] - a[0]) * q, (c[1] - a[1]) * q, m), v = hold((d[0] - b[0]) * q, (d[1] - b[1]) * q, m); p.bezierCurveTo(b[0] + u[0], b[1] + u[1], c[0] - v[0], c[1] - v[1], c[0], c[1]); }
  if (closed) p.closePath(); return { p, b: box(pts), pts };
}
export function poly(pts) { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); return { p, b: box(pts), pts }; }
export function oval(x, y, rx, ry, a = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, TAU); const m = Math.max(rx, ry); return { p, b: [x - m, y - m, x + m, y + m] }; }
/** A soft tube along points, with its own thickness at every point (arms, legs, sleeves, noses). */
export function tube(pts, r, caps = 5) {
  const L = [], R = [], n = pts.length, d = i => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < n; i++) { const [x, y] = d(i); L.push([pts[i][0] - y * r[i], pts[i][1] + x * r[i]]); R.push([pts[i][0] + y * r[i], pts[i][1] - x * r[i]]); }
  const cap = (i, s) => { const [x, y] = d(i), o = []; for (let k = 1; k < caps; k++) { const a = Math.PI * k / caps - Math.PI / 2; const c = Math.cos(a) * r[i] * s, q = -Math.sin(a) * r[i]; o.push([pts[i][0] + x * c - y * q * 1, pts[i][1] + y * c + x * q * 1]); } return o; };
  const end = cap(n - 1, 1), start = cap(0, -1).reverse(); return curve([...L, ...end, ...R.reverse(), ...start]);
}
/** The shadow or shine that runs along the inside of an edge. dx, dy: from which side it comes. */
export function inner(g, s, col, blur, dx, dy) { const [a, b, c, d] = s.b, m = blur * 2 + 60, p = new Path2D(); p.rect(a - m, b - m, c - a + 2 * m, d - b + 2 * m); p.addPath(s.p); g.save(); g.shadowColor = col; g.shadowBlur = blur; g.shadowOffsetX = dx; g.shadowOffsetY = dy; g.fillStyle = '#000'; g.fill(p, 'evenodd'); g.restore(); }
/** One drawn part: ink line, colour, dark side, lit edge. l = direction to the light on the paper. */
export function part(g, s, col, o = {}) {
  if (o.flat) { g.fillStyle = o.flat; g.fill(s.p); return; }
  const { ink = '#140c12', line = 3, l = [0.7, -0.4], soft = 26, dark = 0.62, rim = 7, lit = 0.5, tone = '#1a1028', shine = '#ffd9a0' } = o; g.lineJoin = 'round'; g.lineCap = 'round';
  if (line) { g.strokeStyle = ink; g.lineWidth = line * 2; g.stroke(s.p); } g.fillStyle = rgb(col); g.fill(s.p); g.save(); g.clip(s.p); if (o.inside) o.inside(g); if (dark) inner(g, s, rgb(tone, dark), soft, l[0] * soft * 0.8, l[1] * soft * 0.8); if (lit) { g.globalCompositeOperation = 'screen'; inner(g, s, rgb(shine, lit), rim, -l[0] * rim * 0.9, -l[1] * rim * 0.9); } g.restore();
}
// ---------- brush
const N = 7, BR = []; { const r = rng(5); for (let i = 0; i < N; i++) { const s = sheet(160, 56); for (let k = 0; k < 46; k++) { const y = 4 + r() * 48, e = Math.abs(y - 28) / 28; s.g.strokeStyle = `rgba(255,255,255,${(0.25 + 0.7 * r()) * (1 - e * e * 0.7)})`; s.g.lineWidth = 0.8 + r() * 2.6; s.g.beginPath(); const x0 = 2 + r() * 22 + e * 14, x1 = 158 - r() * 30 - e * 26; s.g.moveTo(x0, y + (r() - 0.5) * 3); s.g.quadraticCurveTo(80, y + (r() - 0.5) * 5, x1, y + (r() - 0.5) * 3); s.g.stroke(); } BR.push(s.c); } }
const ink = new Map(); const tinted = (i, col) => { const q = hex(col).map(x => clamp(Math.round(x / 6) * 6, 0, 255)), key = i * 16777216 + q[0] * 65536 + q[1] * 256 + q[2]; let s = ink.get(key); if (!s) { const t = sheet(160, 56); t.g.drawImage(BR[i], 0, 0); t.g.globalCompositeOperation = 'source-in'; t.g.fillStyle = rgb(q); t.g.fillRect(0, 0, 160, 56); s = t.c; if (ink.size > 6000) ink.clear(); ink.set(key, s); } return s; };
export function dab(g, x, y, len, wid, ang, col, a = 1, i = 0) { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(ang); g.drawImage(tinted(i % N, col), -len / 2, -wid / 2, len, wid); g.restore(); }
/** Fills an area with many brush strokes. col(x, y, r) gives the colour of one stroke. */
export function paint(g, [x0, y0, x1, y1], n, len, wid, col, o = {}) { const r = rng(o.seed ?? 3); for (let k = 0; k < n; k++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), c = col(x, y, r); if (!c) continue; const s = 0.6 + r() * 0.8; dab(g, x, y, len * s, wid * s, (o.ang ? o.ang(x, y) : 0) + (r() - 0.5) * (o.spread ?? 0.5), c, (o.a ?? 0.8) * (0.6 + 0.4 * r()), Math.floor(r() * N)); } }
/** Soft cloud of fog, one tile that can repeat sideways. */
export function fogTile(w, h, s, col, pow = 1.6, k = 1) { const f = sheet(w, h), d = f.g.createImageData(w, h), q = hex(col); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w * 4, v = y / h * 2.2, a = fbm2(u, v, s, 5), b = fbm2(u - 4, v, s, 5), m = x / w, n = lerp(a, b, smooth(m)), e = Math.sin(Math.PI * clamp(y / h)); const i = (y * w + x) * 4; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = 255 * k * clamp(Math.pow(clamp(n * 0.9 + 0.5), pow) * e); } f.g.putImageData(d, 0, 0); return f.c; }
for (const [f, n] of [['RozhaOne-Regular', 'Rozha'], ['NotoSansDevanagari', 'Noto'], ['Kalam-Bold', 'Kalam'], ['Khand-Bold', 'Khand']]) GlobalFonts.registerFromPath(new URL(`../../../engine/assets/fonts/${f}.ttf`, import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), n);
