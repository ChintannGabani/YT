// Small helpers for the things of this box: letters, leaves, flowers, cloth.
import type { Kit } from '../../../../../engine/library/clay/kit.ts';
import type { V3 } from '../../../../../engine/library/clay/shape.ts';
import { newCanvas } from '../../../../../engine/src/draw.ts';
import { loadFonts } from '../../../../../engine/src/text.ts';
import { clamp, hex, rng, smooth } from '../../../../../engine/src/util.ts';

export type O = Record<string, any>;
export { rng, smooth };
export const num = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
export const ring = (r: number, n = 24, y = 0): V3[] => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r] as V3);
/** A soft curve through some points: handles, wires, spouts. */
export function bend(p: V3[], n = 6): V3[] { const out: V3[] = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1, 2].map(e => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)) as V3); } } out.push(p[p.length - 1]); return out; }
/** A flat round face that looks up: tea in a cup, water in a bucket. */
export const disc = (k: Kit, r: number, y: number, c: string, x = 0, z = 0, m = 'matt') => k.lathe([[r, y - 0.0004], [r * 0.5, y], [0, y]], m, c, { soft: 0, seg: 26, x, z });
/** The same colour, darker (k < 1) or lighter (k > 1). */
export const tone = (c: string, k: number) => `#${hex(c).map(v => Math.round(clamp(k > 1 ? v + (255 - v) * (k - 1) : v * k, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
/** Words painted on a board. Every point of a fine net gets the colour of the letters or of the board. */
export function likha(k: Kit, text: string, w: number, h: number, ink: string, ground: string, y = 0, z = 0, m = 'gloss') {
  loadFonts(); const nx = Math.min(300, Math.round(w / 0.005)), ny = Math.max(20, Math.round(nx * h / w)), cv = newCanvas(nx + 1, ny + 1), c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, nx + 1, ny + 1); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const rows = text.split('\n'), set = (q: number) => { c.font = `800 ${q}px StudioRound, StudioLatin`; }; let px = ny / rows.length * 0.74; set(px); const wide = Math.max(...rows.map(r => c.measureText(r).width)); if (wide > nx * 0.9) { px *= nx * 0.9 / wide; set(px); } rows.forEach((r, i) => c.fillText(r, nx / 2, ny * (i + 0.5) / rows.length + px * 0.32));
  const d = c.getImageData(0, 0, nx + 1, ny + 1).data; k.net(ny, nx, (u, v) => [(u - 0.5) * w, y + v * h, z], m, '#ffffff'); const q = k.list[k.list.length - 1], A = hexLin(ground), B = hexLin(ink); for (let j = 0, i = 0; j <= ny; j++) for (let x = 0; x <= nx; x++, i++) { const t = d[((ny - j) * (nx + 1) + x) * 4] / 255; for (let e = 0; e < 3; e++) q.c[i * 3 + e] = A[e] + (B[e] - A[e]) * t; }
}
const hexLin = (c: string) => hex(c).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
/** One leaf: a = where it points (round), b = up or down. */
export function leaf(k: Kit, p: V3, a: number, b: number, s: number, c: string, wide = 0.62) { k.net(3, 2, (u, v) => { const w = (u - 0.5) * s * wide * Math.sin(Math.PI * Math.min(1, v * 0.86 + 0.12)) * 2, l = v * s, droop = 0.18 * s * v * v; return [p[0] + Math.cos(a) * l * Math.cos(b) - Math.sin(a) * w * 0.5, p[1] + Math.sin(b) * l - droop + 0.05 * s * Math.abs(u - 0.5) * 2, p[2] + Math.sin(a) * l * Math.cos(b) + Math.cos(a) * w * 0.5]; }, 'leaf', c); }
/** A round bush: a dark soft heart and many leaves around it. */
export function bush(k: Kit, x: number, y: number, z: number, R: number, r: () => number, greens = ['#4f9a48', '#62b055', '#3f8644', '#7cc060'], n = 90, s = 0.16) {
  k.sculpt(q => { q.set({ c: greens[2], k: R * 0.4 }); q.ball([x, y, z], R * 0.74); for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(); q.ball([x + Math.cos(a) * R * 0.45, y + (r() - 0.35) * R * 0.7, z + Math.sin(a) * R * 0.45], R * 0.46); } }, 'matt', R * 0.11);
  for (let i = 0; i < n; i++) { const a = r() * 6.2832, t = Math.acos(1 - 1.75 * r()), d = R * (0.74 + r() * 0.22), p: V3 = [x + Math.sin(t) * Math.cos(a) * d, y + Math.cos(t) * d * 0.94, z + Math.sin(t) * Math.sin(a) * d]; leaf(k, p, a + (r() - 0.5) * 1.2, 0.9 - t * 0.9 + (r() - 0.5) * 0.6, s * (0.75 + r() * 0.6), greens[Math.floor(r() * greens.length)]); }
}
export function flower(k: Kit, x: number, y: number, z: number, s: number, c: string, turn = 0) { for (let i = 0; i < 6; i++) { const a = turn + i * 1.0472; k.net(2, 2, (u, v) => { const w = (u - 0.5) * s * 0.85 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.18)), l = v * s; return [x + Math.cos(a) * l - Math.sin(a) * w, y + 0.3 * l, z + Math.sin(a) * l + Math.cos(a) * w]; }, 'leaf', c); } k.ball(x, y + s * 0.12, z, s * 0.26, 'matt', '#ffd44a', 0.7, 8); }
/** A clay pot with a plant. */
export function gamla(k: Kit, x: number, y: number, z: number, s: number, c: string, bloom: string | null, r: () => number) { k.at(x, y, z, q => { q.lathe([[0, 0], [0.1, 0], [0.145, 0.19], [0.165, 0.195], [0.168, 0.24], [0.145, 0.242], [0.135, 0.2], [0, 0.2]], 'matt', c, { seg: 22, soft: 0 }); for (let i = 0; i < 26; i++) { const a = r() * 6.28, b = 0.5 + r() * 0.8; leaf(q, [Math.cos(a) * 0.05, 0.21 + r() * 0.16, Math.sin(a) * 0.05], a, b, 0.13 + r() * 0.1, ['#4f9a48', '#62b055', '#3f8644'][i % 3]); } if (bloom) for (let i = 0; i < 8; i++) { const a = i * 0.8 + r(), d = 0.05 + r() * 0.11; flower(q, Math.cos(a) * d, 0.36 + r() * 0.13, Math.sin(a) * d, 0.052, bloom, a); } }, r() * 90, 0, 0, s); }
/** Cloth that hangs from a line or a rail: soft folds, a wavy lower edge. */
export function kapda(k: Kit, x: number, y: number, z: number, w: number, h: number, c: string, m = 'cloth', wave = 0.03, seed = 1) { k.net(10, 14, (u, v) => { const d = 1 - v; return [x + (u - 0.5) * w * (1 - 0.05 * d), y - d * h + 0.015 * Math.sin(u * 9 + seed), z + wave * (0.25 + d) * Math.sin(u * 13 + seed * 2.1) + wave * 0.6 * d * Math.sin(u * 5 + seed)]; }, m, c); }
