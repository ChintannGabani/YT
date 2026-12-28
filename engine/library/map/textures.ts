// Surfaces painted by code: wood, marble, grass, cloth, carpets. Each one is a square tile that repeats without a seam.
// A tile is painted again for every size it is needed in, so it stays sharp when the camera is close.
import type { Canvas, Ctx } from '../../src/draw.ts';
import { newCanvas, radial } from '../../src/draw.ts';
import { TAU, css, mixc, rng, shade } from '../../src/util.ts';

type Rand = () => number;
interface Surface { size: number; paint: (c: Ctx, n: number, r: Rand, color: string) => void }   // size = metres covered by one tile; paint works in metres

/** Repeats a drawing at the edges, so the tile has no seam. */
const wrap = (n: number, x: number, y: number, m: number, f: (x: number, y: number) => void) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) if (x + dx > -m && x + dx < n + m && y + dy > -m && y + dy < n + m) f(x + dx, y + dy); };
const base = (c: Ctx, n: number, col: string) => { c.fillStyle = col; c.fillRect(-0.01, -0.01, n + 0.02, n + 0.02); };
/** Soft light and dark clouds: takes the flatness out of any surface. */
function clouds(c: Ctx, n: number, r: Rand, a = 0.08, count = 14) {
  for (let i = 0; i < count; i++) { const R = n * (0.12 + r() * 0.22), white = r() > 0.5; wrap(n, r() * n, r() * n, R, (x, y) => { c.fillStyle = radial(c, x, y, 0, R, [[0, white ? `rgba(255,250,235,${a})` : `rgba(20,10,30,${a})`], [1, white ? 'rgba(255,250,235,0)' : 'rgba(20,10,30,0)']]); c.fillRect(x - R, y - R, R * 2, R * 2); }); }
}
function specks(c: Ctx, n: number, r: Rand, count: number, size: number, cols: string[]) { for (let i = 0; i < count; i++) { c.fillStyle = cols[Math.floor(r() * cols.length)]; const s = size * (0.5 + r()); c.fillRect(r() * n, r() * n, s, s * (0.6 + r() * 0.8)); } }

/** One wooden plank with grain, from (x, y), length along x. */
function plank(c: Ctx, r: Rand, x: number, y: number, w: number, h: number, col: string) {
  const tone = 0.86 + r() * 0.26; c.fillStyle = css(shade(col, tone)); c.fillRect(x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const knot = r() < 0.35 ? { x: x + w * (0.15 + r() * 0.7), y: y + h * (0.25 + r() * 0.5) } : null;
  for (let i = 0; i < 9; i++) { const yy = y + h * (i + r()) / 9, dark = r() > 0.35; c.strokeStyle = dark ? `rgba(38,18,8,${0.1 + r() * 0.16})` : `rgba(255,220,170,${0.06 + r() * 0.1})`; c.lineWidth = h * (0.02 + r() * 0.035); c.beginPath(); for (let k = 0; k <= 12; k++) { const px = x + w * k / 12; let py = yy + Math.sin(k * 0.9 + i * 2.1) * h * 0.022; if (knot) { const d = Math.hypot(px - knot.x, (yy - knot.y) * 2.2) / (h * 0.9); if (d < 1.6) py += Math.sign(yy - knot.y || 1) * h * 0.16 * Math.exp(-d * d); } if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
  if (knot) { c.fillStyle = 'rgba(45,20,8,0.42)'; c.beginPath(); c.ellipse(knot.x, knot.y, h * 0.1, h * 0.055, 0, 0, TAU); c.fill(); }
  c.restore();
}
function planks(c: Ctx, n: number, r: Rand, col: string, rows: number, gap: string) {
  base(c, n, gap); const h = n / rows; for (let j = 0; j < rows; j++) { const cut = n * (0.2 + r() * 0.6), g = h * 0.035; for (const [a, b] of [[0, cut], [cut, n]] as const) plank(c, r, a + g * 0.5, j * h + g * 0.5, b - a - g, h - g, col); }
}
function vein(c: Ctx, n: number, r: Rand, col: string, w: number, a: number) {
  let x = r() * n, y = r() * n, d = r() * TAU; c.strokeStyle = css(col, a); c.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const nx = x + Math.cos(d) * n * 0.035, ny = y + Math.sin(d) * n * 0.035; wrap(n, x, y, n * 0.1, (px, py) => { c.lineWidth = w * (0.3 + r()); c.beginPath(); c.moveTo(px, py); c.lineTo(px + nx - x, py + ny - y); c.stroke(); }); x = nx; y = ny; d += (r() - 0.5) * 0.9; }
}
function slabs(c: Ctx, n: number, r: Rand, k: number, cols: string[], joint: string, gap: number, inside?: (x: number, y: number, s: number, i: number, j: number) => void) {
  base(c, n, joint); const s = n / k; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { c.fillStyle = css(shade(cols[(i + j) % cols.length], 0.95 + r() * 0.1)); c.fillRect(i * s + gap / 2, j * s + gap / 2, s - gap, s - gap); inside?.(i * s, j * s, s, i, j); }
}

export const SURFACES: Record<string, Surface> = {
  wood: { size: 2.4, paint: (c, n, r, col) => { planks(c, n, r, col, 10, css(shade(col, 0.42))); clouds(c, n, r, 0.06, 8); } },
  desk: { size: 30, paint: (c, n, r, col) => { const rows = 4, h = n / rows; for (let j = 0; j < rows; j++) { const y = j * h, tone = 0.92 + r() * 0.16; c.save(); c.beginPath(); c.rect(0, y, n, h); c.clip(); base(c, n, css(shade(col, tone))); for (let i = 0; i < 150; i++) { const q = y + r() * h, a = (r() - 0.5) * 0.5, k = Math.floor(1 + r() * 3) * TAU / n, f = r() * TAU, dark = r() > 0.42; c.strokeStyle = dark ? `rgba(40,18,8,${0.08 + r() * 0.17})` : `rgba(255,214,160,${0.03 + r() * 0.08})`; c.lineWidth = 0.02 + r() * r() * 0.2; c.beginPath(); for (let x = 0; x <= n + 0.01; x += n / 40) { const v = q + a * Math.sin(x * k + f) + 0.05 * Math.sin(x * k * 5 + f * 3); if (x) c.lineTo(x, v); else c.moveTo(x, v); } c.stroke(); } c.restore(); c.fillStyle = 'rgba(20,8,4,0.6)'; c.fillRect(0, y - 0.035, n, 0.07); c.fillStyle = 'rgba(255,220,170,0.12)'; c.fillRect(0, y + 0.035, n, 0.05); } clouds(c, n, r, 0.13, 26); for (let i = 0; i < 90; i++) { const x = r() * n, y = r() * n, a = r() * TAU, l = 0.3 + r() * 1.8; c.strokeStyle = `rgba(255,226,180,${0.03 + r() * 0.06})`; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.3); c.stroke(); } } },
  marble: { size: 4, paint: (c, n, r, col) => { slabs(c, n, r, 4, [col], css(shade(col, 0.72)), 0.018); for (let i = 0; i < 9; i++) vein(c, n, r, css(shade(col, 0.55)), 0.02, 0.16); clouds(c, n, r, 0.07); } },
  checks: { size: 2.4, paint: (c, n, r, col) => { slabs(c, n, r, 4, [col, css(mixc(col, '#241a26', 0.72))], css(shade(col, 0.5)), 0.014); for (let i = 0; i < 6; i++) vein(c, n, r, '#ffffff', 0.012, 0.14); clouds(c, n, r, 0.05); } },
  tiles: { size: 1.6, paint: (c, n, r, col) => { slabs(c, n, r, 4, [col], css(shade(col, 0.66)), 0.02, (x, y, s) => { c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(x + 0.02, y + s - 0.03); c.lineTo(x + 0.02, y + 0.02); c.lineTo(x + s - 0.03, y + 0.02); c.stroke(); }); clouds(c, n, r, 0.05, 6); } },
  painted: { size: 1.6, paint: (c, n, r, col) => { const dark = css(shade(col, 0.55)), warm = '#c65a36'; slabs(c, n, r, 4, ['#efe3c8'], '#b9a888', 0.014, (x, y, s) => { const m = s / 2; c.save(); c.translate(x + m, y + m); c.strokeStyle = dark; c.fillStyle = css(col); c.lineWidth = 0.014; for (let q = 0; q < 4; q++) { c.rotate(Math.PI / 2); c.beginPath(); c.arc(m, m, s * 0.3, Math.PI, Math.PI * 1.5); c.stroke(); c.beginPath(); c.ellipse(0, -s * 0.17, s * 0.06, s * 0.13, 0, 0, TAU); c.fill(); } c.fillStyle = warm; c.beginPath(); c.arc(0, 0, s * 0.07, 0, TAU); c.fill(); c.restore(); }); clouds(c, n, r, 0.05, 6); } },
  bricks: { size: 1.6, paint: (c, n, r, col) => { base(c, n, css(shade(col, 0.52))); const h = n / 10; for (let j = 0; j < 10; j++) for (let i = -1; i < 5; i++) { const w = n / 4, x = i * w + (j % 2 ? w / 2 : 0); c.fillStyle = css(shade(col, 0.82 + r() * 0.3)); c.fillRect(x + 0.012, j * h + 0.012, w - 0.024, h - 0.024); } clouds(c, n, r, 0.1, 8); } },
  paving: { size: 3, paint: (c, n, r, col) => { base(c, n, css(shade(col, 0.55))); const h = n / 6; for (let j = 0; j < 6; j++) { let x = -r() * 0.4; const row = j * h; while (x < n) { const w = 0.5 + r() * 0.5; for (const q of x < 0 ? [0, n] : [0]) { c.fillStyle = css(shade(col, 0.84 + (r() * 0.26))); c.beginPath(); c.roundRect(x + q + 0.02, row + 0.02, Math.min(w, n - x) - 0.04, h - 0.04, 0.05); c.fill(); } x += w; } } clouds(c, n, r, 0.09); specks(c, n, r, 260, 0.02, ['rgba(255,255,255,0.18)', 'rgba(0,0,0,0.2)']); } },
  grass: { size: 5, paint: (c, n, r, col) => { base(c, n, col); clouds(c, n, r, 0.13, 26); c.lineCap = 'round'; for (let i = 0; i < 5200; i++) { const x = r() * n, y = r() * n, l = 0.04 + r() * 0.09, k = r(); c.strokeStyle = css(k > 0.55 ? mixc(col, '#c7d97a', 0.2 + r() * 0.35) : mixc(col, '#0c2a16', 0.25 + r() * 0.4), 0.75); c.lineWidth = 0.012 + r() * 0.012; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 0.05, y - l); c.stroke(); } for (let i = 0; i < 46; i++) { c.fillStyle = ['#fff3c9', '#ffd6e8', '#ffffff'][i % 3]; c.beginPath(); c.arc(r() * n, r() * n, 0.022, 0, TAU); c.fill(); } } },
  mud: { size: 4, paint: (c, n, r, col) => { base(c, n, col); clouds(c, n, r, 0.14, 24); specks(c, n, r, 900, 0.03, [css(shade(col, 0.7), 0.6), css(shade(col, 1.25), 0.5), 'rgba(0,0,0,0.12)']); } },
  road: { size: 4, paint: (c, n, r, col) => { base(c, n, col); specks(c, n, r, 5200, 0.022, ['rgba(255,255,255,0.09)', 'rgba(0,0,0,0.2)', 'rgba(255,240,210,0.07)']); clouds(c, n, r, 0.12, 16); } },
  cloth: { size: 0.8, paint: (c, n, r, col) => { base(c, n, col); c.lineWidth = 0.004; for (let i = 0; i < 100; i++) { const p = n * i / 100; c.strokeStyle = i % 2 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)'; c.beginPath(); c.moveTo(0, p); c.lineTo(n, p); c.stroke(); c.beginPath(); c.moveTo(p, 0); c.lineTo(p, n); c.stroke(); } clouds(c, n, r, 0.05, 5); } },
  carpet: { size: 1, paint: (c, n, r, col) => { base(c, n, col); specks(c, n, r, 2600, 0.014, [css(shade(col, 0.78), 0.8), css(shade(col, 1.24), 0.7), css(shade(col, 0.9), 0.8)]); } },
  plaster: { size: 3, paint: (c, n, r, col) => { base(c, n, col); clouds(c, n, r, 0.09, 22); specks(c, n, r, 520, 0.018, ['rgba(255,255,255,0.12)', 'rgba(60,30,10,0.1)']); for (let i = 0; i < 5; i++) vein(c, n, r, '#5a3a22', 0.006, 0.16); } },
  paper: { size: 8, paint: (c, n, r, col) => { base(c, n, col); clouds(c, n, r, 0.08, 30); specks(c, n, r, 1500, 0.03, ['rgba(110,70,30,0.14)', 'rgba(255,255,255,0.18)']); for (let i = 0; i < 240; i++) { const x = r() * n, y = r() * n, a = r() * TAU; c.strokeStyle = 'rgba(120,80,40,0.16)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.14, x + Math.cos(a) * 0.22, y + Math.sin(a) * 0.2); c.stroke(); } } },
  water: { size: 3, paint: (c, n, r, col) => { base(c, n, col); clouds(c, n, r, 0.16, 18); c.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = r() * n, y = r() * n, l = 0.12 + r() * 0.3; wrap(n, x, y, 0.5, (px, py) => { c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + l / 2, py - 0.04, px + l, py); c.stroke(); }); } } },
};

const cache = new Map<string, Canvas>();
/** The tile, painted for about "scale" pixels per metre. */
function tile(name: string, color: string, scale: number): { cv: Canvas; ppm: number } {
  const s = SURFACES[name], most = Math.min(320, 1500 / s.size), ppm = Math.min(most, scale <= 48 ? 56 : scale <= 100 ? 112 : scale <= 190 ? 200 : 320), key = `${name}|${color}|${ppm}`; let cv = cache.get(key);
  if (!cv) { const n = Math.round(s.size * ppm); cv = newCanvas(n, n); const c = cv.getContext('2d'); c.scale(n / s.size, n / s.size); s.paint(c, s.size, rng(`${name}${color}`), color); cache.set(key, cv); if (cache.size > 90) cache.delete(cache.keys().next().value!); }
  return { cv, ppm: cv.width / s.size };
}
/** Fills w x h metres of the current plane with a surface. */
export function fillSurface(c: Ctx, name: string, color: string, w: number, h: number, scale: number, x = 0, y = 0) {
  if (!SURFACES[name]) throw new Error(`Surface "${name}" does not exist. Choices: ${Object.keys(SURFACES).join(', ')}`);
  const { cv, ppm } = tile(name, color, scale); c.save(); c.scale(1 / ppm, 1 / ppm); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.fillStyle = c.createPattern(cv, 'repeat')!; c.fillRect(x * ppm, y * ppm, w * ppm, h * ppm); c.restore();
}
