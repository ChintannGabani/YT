// Colours and small paintings that many things of this channel share: cloth with folds, carpets, flower strings, books, plates.
import type { Ctx } from '../../../../../engine/src/draw.ts';
import { linear, radial } from '../../../../../engine/src/draw.ts';
import { TAU, css, lerp, mixc, rng, shade } from '../../../../../engine/src/util.ts';
import type { Brush, Kit, Paint } from '../../../../../engine/library/map/kit.ts';

export const COL = { teak: '#8a5530', dark: '#5a3420', cane: '#c79a5b', gold: '#d9a441', brass: '#c8963e', steel: '#aeb6bd', cream: '#efe2c6', white: '#f3ede0', red: '#a8242c', maroon: '#7a1f2b', marigold: '#f2a01f', green: '#3f7a4a', leaf: '#4f8a3f', teal: '#2f6f73', navy: '#24385c', pink: '#d86a8a', rose: '#c03a55', clay: '#b5653a', black: '#26222a' };

export const wood = (col = COL.teak): Paint => (c, w, h, D) => D.surface(c, 'wood', col, w, h);
/** Hanging or stretched cloth with soft folds and, if you like, a border. */
export const cloth = (col: string, o: { folds?: number; hem?: string; hemSize?: number; swag?: string } = {}): Paint => (c, w, h, D) => {
  D.surface(c, 'cloth', col, w, h); const n = Math.max(1, Math.round(w * (o.folds ?? 4)));
  if (o.folds !== 0) for (let i = 0; i < n; i++) { const x = w * (i + 0.5) / n, s = w / n * 0.5; c.fillStyle = linear(c, x - s, 0, x + s, 0, [[0, 'rgba(0,0,0,0.2)'], [0.35, 'rgba(255,255,255,0.13)'], [0.6, 'rgba(255,255,255,0)'], [1, 'rgba(0,0,0,0.2)']]); c.fillRect(x - s, 0, s * 2, h); }
  if (o.hem) { const s = o.hemSize ?? 0.09; c.fillStyle = o.hem; c.fillRect(0, h - s, w, s); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, h - s, w, 0.012); for (let x = 0.05; x < w; x += 0.1) { c.fillStyle = 'rgba(90,20,20,0.6)'; c.beginPath(); c.arc(x, h - s / 2, s * 0.2, 0, TAU); c.fill(); } }
  if (o.swag) { const k = Math.max(1, Math.round(w / 0.7)), s = w / k; c.fillStyle = o.swag; for (let i = 0; i < k; i++) { c.beginPath(); c.moveTo(i * s, 0); c.quadraticCurveTo((i + 0.5) * s, h * 0.7, (i + 1) * s, 0); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 0.012; c.stroke(); } }
};
/** One flower seen from above, made of petals. */
export function flower(c: Ctx, x: number, y: number, r: number, col: string, eye = '#7a3a12', n = 7) {
  c.fillStyle = css(shade(col, 0.72)); c.beginPath(); c.arc(x, y + r * 0.12, r, 0, TAU); c.fill(); c.fillStyle = col; for (let i = 0; i < n; i++) { const a = TAU * i / n; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.46, r * 0.36, a, 0, TAU); c.fill(); } c.fillStyle = css(mixc(col, '#fff4c8', 0.45)); c.beginPath(); c.arc(x - r * 0.12, y - r * 0.14, r * 0.42, 0, TAU); c.fill(); c.fillStyle = eye; c.beginPath(); c.arc(x, y, r * 0.16, 0, TAU); c.fill();
}
/** A string of flowers that hangs between two points of the picture. */
export function garland(c: Ctx, a: [number, number], b: [number, number], sag: number, r = 0.05, cols = [COL.marigold, '#e8601c', '#f7c948']) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + sag * 1.4, n = Math.max(2, Math.round(len / (r * 1.45))); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) + sag * 4 * t * (1 - t), col = cols[i % cols.length]; c.fillStyle = css(shade(col, 0.6)); c.beginPath(); c.arc(x, y + r * 0.2, r * 1.04, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = css(mixc(col, '#fff6d8', 0.5)); c.beginPath(); c.arc(x - r * 0.25, y - r * 0.3, r * 0.42, 0, TAU); c.fill(); }
}
/** Flower string straight down, with a bell or a big flower at its end. */
export const drop = (c: Ctx, p: [number, number], len: number, r = 0.045, cols?: string[]) => { garland(c, p, [p[0], p[1] + len], 0, r, cols); flower(c, p[0], p[1] + len + r * 1.2, r * 1.8, COL.rose, '#ffe08a'); };

/** Woven carpet with a border, a middle and corners. */
export const carpet = (field = COL.maroon, edge = COL.navy, gold = '#e0b565'): Paint => (c, w, h, D) => {
  D.surface(c, 'carpet', edge, w, h); const m = Math.min(w, h), b = m * 0.13, line = (i: number, col: string, t: number) => { c.strokeStyle = col; c.lineWidth = t; c.strokeRect(i, i, w - 2 * i, h - 2 * i); };
  c.save(); c.beginPath(); c.rect(b, b, w - 2 * b, h - 2 * b); c.clip(); D.surface(c, 'carpet', field, w, h); const step = m * 0.14; for (let y = b + step / 2; y < h - b; y += step) for (let x = b + step / 2; x < w - b; x += step) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = css(gold, 0.3); c.fillRect(-step * 0.1, -step * 0.1, step * 0.2, step * 0.2); c.restore(); }
  c.translate(w / 2, h / 2); for (const [k, col] of [[0.4, edge], [0.34, gold], [0.31, css(shade(field, 1.25))], [0.2, edge], [0.17, gold], [0.13, css(shade(field, 0.8))], [0.06, gold]] as [number, string][]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 32; i++) { const a = TAU * i / 32, q = m * k * (1 + 0.12 * Math.cos(a * 8)) * (i % 2 ? 0.94 : 1); c.lineTo(Math.cos(a) * q * Math.min(1.9, w / m), Math.sin(a) * q * Math.min(1.9, h / m)); } c.fill(); } c.restore();
  for (const [x, y, sx, sy] of [[b, b, 1, 1], [w - b, b, -1, 1], [b, h - b, 1, -1], [w - b, h - b, -1, -1]]) { c.save(); c.translate(x, y); c.scale(sx, sy); c.fillStyle = edge; c.beginPath(); c.moveTo(0, 0); c.lineTo(m * 0.22, 0); c.quadraticCurveTo(m * 0.13, m * 0.13, 0, m * 0.22); c.fill(); c.strokeStyle = gold; c.lineWidth = m * 0.012; c.stroke(); c.restore(); }
  line(b * 0.16, gold, m * 0.012); line(b * 0.9, gold, m * 0.014); const n = Math.round((w - b) / (b * 0.9)), v = Math.round((h - b) / (b * 0.9)); for (let i = 0; i <= n; i++) for (const y of [b * 0.53, h - b * 0.53]) flower(c, b * 0.53 + (w - b * 1.06) * i / n, y, b * 0.2, i % 2 ? gold : css(shade(field, 1.35)), edge, 5); for (let i = 1; i < v; i++) for (const x of [b * 0.53, w - b * 0.53]) flower(c, x, b * 0.53 + (h - b * 1.06) * i / v, b * 0.2, i % 2 ? gold : css(shade(field, 1.35)), edge, 5);
  c.strokeStyle = COL.cream; c.lineWidth = 0.012; for (let y = 0.02; y < h; y += 0.05) { c.beginPath(); c.moveTo(-0.06, y); c.lineTo(0, y); c.moveTo(w, y); c.lineTo(w + 0.06, y); c.stroke(); }
};
/** Floor drawing of coloured powder. */
export const rangoli = (cols = ['#e2455f', '#f7b32b', '#2f9e8f', '#f4f0e6', '#7b4bb3']): Paint => (c, w, h) => { const R = Math.min(w, h) / 2; c.translate(w / 2, h / 2); [1, 0.82, 0.62, 0.42, 0.22].forEach((k, i) => { c.fillStyle = cols[i % cols.length]; const n = 16 - i * 2; c.beginPath(); for (let q = 0; q < n; q++) { const a = TAU * q / n, b = TAU * (q + 1) / n, m = (a + b) / 2; if (!q) c.moveTo(Math.cos(a) * R * k * 0.86, Math.sin(a) * R * k * 0.86); c.quadraticCurveTo(Math.cos(m) * R * k * 1.16, Math.sin(m) * R * k * 1.16, Math.cos(b) * R * k * 0.86, Math.sin(b) * R * k * 0.86); } c.fill(); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = R * 0.018; c.stroke(); }); for (let i = 0; i < 12; i++) { const a = TAU * i / 12; c.fillStyle = '#fff'; c.beginPath(); c.arc(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92, R * 0.03, 0, TAU); c.fill(); } };
/** Petals that somebody threw. */
export const petals = (n = 60, cols = [COL.rose, '#e8637c', COL.marigold, '#f7d060'], seed = 'petals'): Paint => (c, w, h) => { const r = rng(seed + n); for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()), x = w / 2 + Math.cos(a) * q * w / 2, y = h / 2 + Math.sin(a) * q * h / 2; c.save(); c.translate(x, y); c.rotate(r() * TAU); c.fillStyle = 'rgba(20,10,10,0.25)'; c.beginPath(); c.ellipse(0.01, 0.015, 0.05, 0.03, 0, 0, TAU); c.fill(); c.fillStyle = cols[i % cols.length]; c.beginPath(); c.ellipse(0, 0, 0.05, 0.03, 0, 0, TAU); c.fill(); c.restore(); } };
/** Backs of books in a shelf. */
export const books = (rows = 3, seed = 'books'): Paint => (c, w, h, D) => { D.surface(c, 'wood', COL.dark, w, h); const r = rng(seed), hh = h / rows; for (let j = 0; j < rows; j++) { c.fillStyle = 'rgba(10,5,5,0.55)'; c.fillRect(0.04, j * hh + 0.03, w - 0.08, hh - 0.05); let x = 0.05; while (x < w - 0.12) { const b = 0.035 + r() * 0.05, q = (hh - 0.07) * (0.62 + r() * 0.36), col = ['#8c2f2f', '#2f5d62', '#c98a3a', '#3f4f7a', '#6a7f4a', '#d8c39a', '#7a3f5f'][Math.floor(r() * 7)]; if (r() > 0.9) { x += 0.08; continue; } c.fillStyle = col; c.fillRect(x, (j + 1) * hh - 0.02 - q, b, q); c.fillStyle = 'rgba(255,240,200,0.55)'; c.fillRect(x, (j + 1) * hh - 0.02 - q * 0.8, b, 0.014); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + b - 0.008, (j + 1) * hh - 0.02 - q, 0.008, q); x += b + 0.004; } } };

/** Plates, glasses and bowls on a table top at height z. */
export function dishes(k: Kit, list: [number, number][], z: number) { for (const [x, y] of list) { k.cyl(x, y, z, 0.12, 0.018, { side: '#e9e4d8', solid: false, top: (c, w) => { c.fillStyle = '#f7f3ea'; c.fillRect(0, 0, w, w); c.strokeStyle = '#b8485a'; c.lineWidth = 0.012; c.beginPath(); c.arc(w / 2, w / 2, w * 0.4, 0, TAU); c.stroke(); c.fillStyle = COL.marigold; c.beginPath(); c.arc(w * 0.42, w * 0.5, w * 0.12, 0, TAU); c.fill(); c.fillStyle = COL.green; c.beginPath(); c.arc(w * 0.6, w * 0.45, w * 0.1, 0, TAU); c.fill(); } }); } }
export function glass(k: Kit, x: number, y: number, z: number, col = '#d98b3a') { k.lathe(x, y, z, [[0, 0.03], [0.12, 0.042]], { side: css(mixc(col, '#ffffff', 0.35)), top: col, solid: false }); }
export const metal = (col: string = COL.steel) => (c: Ctx, w: number, h: number) => { c.fillStyle = linear(c, 0, 0, w, h, [[0, css(shade(col, 1.18))], [0.35, css(shade(col, 0.86))], [0.55, css(shade(col, 1.22))], [1, css(shade(col, 0.78))]]); c.fillRect(0, 0, w, h); };
export const shine = (c: Ctx, x: number, y: number, r: number, a = 0.6) => { c.fillStyle = radial(c, x, y, 0, r, [[0, `rgba(255,250,235,${a})`], [1, 'rgba(255,250,235,0)']]); c.fillRect(x - r, y - r, r * 2, r * 2); };
export type { Brush };
