// Shared scenery pieces used by every place: palettes for time and weather, sky, hills, trees, houses, people far away.
import type { Ctx } from '../../engine/draw.ts';
import { blob, curve, ellipse, glow, limb, line, linear, newCanvas, poly, radial } from '../../engine/draw.ts';
import type { PlaceSpec } from '../../engine/types.ts';
import type { Ground } from '../../engine/motion.ts';
import { loadFonts } from '../../engine/text.ts';
import { TAU, css, fbm, hashStr, lerp, mixc, mult, noise1, rng, shade, type RGB } from '../../engine/util.ts';

export interface Light { x: number; y: number; r: number; color: RGB; k: number; electric?: boolean }
export interface Layer { depth: number; paint?: (c: Ctx) => void; animate?: (c: Ctx, t: number) => void }
export interface Palette { sky: [RGB, RGB, RGB]; amb: RGB; haze: RGB; key: RGB; night: number; dir: 1 | -1 }
export interface Place {
  indoor: boolean; wet: boolean; pal: Palette; ground: Ground; back: Layer[]; front: Layer[]; lights: Light[];
  glows: (c: Ctx, t: number, power: number) => void;
  ambience: string[]; room: number;      // room = how much echo voices get
  gloss?: number;                        // 0..1: how much the floor mirrors people (polished stone)
  shafts?: Shaft[];                      // beams of light; outdoor places get their own from the sun
}
/** A beam of light: starts at x,y with width w0 and falls dx sideways over len, widening to w1. */
export interface Shaft { x: number; y: number; dx: number; len: number; w0: number; w1: number; k: number; color?: RGB }
export const X0 = -480, X1 = 2400, Y0 = -260, Y1 = 1340, W = X1 - X0, H = Y1 - Y0;

const TIMES: Record<string, [string, string, string, string, string, string, number]> = {
  // sky top, middle, horizon, light on everything, distance haze, key light, night amount
  dawn: ['#5b6fa8', '#e8a48c', '#ffd9a8', '#dcc3c4', '#e3b7a5', '#ffc79a', 0.35],
  morning: ['#6fb4e8', '#a9d6f2', '#fdf0d2', '#fff4e2', '#cfe3ee', '#ffe9bd', 0],
  day: ['#4fa3e3', '#8cc8f0', '#dff1f8', '#ffffff', '#cfe4ef', '#fff4d8', 0],
  evening: ['#46508f', '#e08a62', '#ffcf87', '#ecbd99', '#e0a07c', '#ffb46b', 0.25],
  dusk: ['#1f2a5a', '#5a4a86', '#c9768a', '#9a90c0', '#7a6a98', '#f0a9a0', 0.7],
  night: ['#070d26', '#101c44', '#263868', '#7886bd', '#1b2a55', '#a9c3ff', 1],
};
export const TIME_NAMES = Object.keys(TIMES);
export const WEATHER_NAMES = ['clear', 'cloudy', 'rain', 'storm', 'fog'];

export function paletteOf(p: PlaceSpec): Palette {
  const [a, b, c, amb, haze, key, night] = TIMES[p.time ?? 'day'], w = p.weather ?? 'clear';
  const k = { clear: 0, cloudy: 0.45, rain: 0.62, storm: 0.78, fog: 0.5 }[w], grey = mixc('#8a949f', '#151b2e', night);
  if (w === 'fog') { const f = mixc('#dfe5e8', '#4a5880', night); return { sky: [mixc(a, f, 0.55), mixc(b, f, 0.8), f], amb: shade(mixc(amb, f, 0.12), night > 0.5 ? 1.16 : 1), haze: mixc(haze, mixc('#eef1f2', '#7686ad', night), 0.75), key: mixc(key, '#cfd8e6', 0.5), night, dir: p.sun === 'left' ? -1 : 1 }; }
  const dim = { clear: 1, cloudy: 0.93, rain: 0.84, storm: 0.74, fog: 0.95 }[w];
  return {
    sky: [mixc(a, shade(grey, 0.8), k), mixc(b, grey, k), mixc(c, shade(grey, 1.25), k)], amb: shade(mixc(amb, grey, k * 0.25), dim),
    haze: mixc(haze, shade(grey, 1.15), k), key: mixc(key, '#cfd8e6', k * 0.6), night, dir: p.sun === 'left' ? -1 : 1,
  };
}

// ------------------------------------------------------------------ shared scenery pieces
export type Paint = (color: string | RGB, depth?: number, k?: number) => string;
export const painter = (pal: Palette, fog = 0): Paint => (color, depth = 0, k = 1) => css(mixc(shade(mult(color, pal.amb), k), pal.haze, Math.min(0.94, depth + fog * (0.18 + depth * 1.3))));

export function sky(c: Ctx, pal: Palette, seed: number, weather: string, horizon: number) {
  const r = rng(seed + 5);
  c.fillStyle = linear(c, 0, Y0, 0, horizon + 60, [[0, css(pal.sky[0])], [0.6, css(pal.sky[1])], [1, css(pal.sky[2])]]); c.fillRect(X0, Y0, W, H);
  const clear = weather === 'clear' || weather === 'cloudy';
  if (pal.night > 0.5 && clear) for (let i = 0; i < 260; i++) { const y = Y0 + r() * r() * (horizon - Y0); blob(c, `rgba(255,250,235,${(0.25 + r() * 0.65) * pal.night})`, X0 + r() * W, y, 0.8 + r() * 1.6); }
  if (clear) {
    const sx = pal.dir > 0 ? 1420 : 480, sy = pal.night > 0.5 ? 190 : pal.night > 0.1 ? horizon - 90 : 170, R = pal.night > 0.5 ? 46 : 58;
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, sx, sy, R * 8, pal.key, 0.42); c.restore();
    blob(c, pal.night > 0.5 ? '#f3f0df' : '#fff6dc', sx, sy, R);
    if (pal.night > 0.5) { blob(c, 'rgba(190,190,190,0.25)', sx - 14, sy - 8, 11); blob(c, 'rgba(190,190,190,0.2)', sx + 13, sy + 14, 8); }
  }
  if (!clear) for (let i = 0; i < 26; i++) { const x = X0 + r() * W, y = Y0 + r() * (horizon - Y0 - 120), rr = 190 + r() * 260; c.fillStyle = radial(c, x, y, 0, rr, [[0, css(shade(pal.sky[r() > 0.5 ? 0 : 1], r() > 0.45 ? 0.82 : 1.14), 0.4)], [1, css(pal.sky[1], 0)]]); c.save(); c.translate(0, y * 0.55); c.scale(1, 0.45); c.fillRect(x - rr, y - rr, rr * 2, rr * 2); c.restore(); }
  const n = weather === 'clear' ? 6 : weather === 'cloudy' ? 14 : 0;
  for (let i = 0; i < n; i++) {
    const x = X0 + r() * W, y = 20 + r() * (horizon - 230), s = 0.7 + r() * 1.5, a = weather === 'clear' ? 0.35 : 0.3;
    c.fillStyle = css(mixc(pal.sky[2], pal.night > 0.5 ? pal.sky[1] : '#ffffff', 0.45), a);
    c.beginPath(); for (const [dx, dy, rx, ry] of [[0, 0, 120, 20], [-66, 7, 80, 14], [72, 8, 92, 14], [6, -17, 58, 24], [50, -11, 48, 18], [-38, -8, 40, 16]]) { c.moveTo(x + (dx + rx) * s, y + dy * s); c.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2); } c.fill();
  }
}

export function hills(c: Ctx, color: string, base: number, amp: number, seed: number, step = 60) {
  c.fillStyle = color; c.beginPath(); c.moveTo(X0, Y1); for (let x = X0; x <= X1 + step; x += step) c.lineTo(x, base - (fbm(x / 420, seed) * 0.5 + 0.5) * amp); c.lineTo(X1, Y1); c.closePath(); c.fill();
}

export function tree(c: Ctx, L: Paint, x: number, y: number, h: number, seed: number, depth: number, leaf = '#4f7d3a') {
  const r = rng(seed), tw = h * 0.045;
  limb(c, L('#6a4a32', depth), x, y, tw * 1.25, x + (r() - 0.5) * h * 0.06, y - h * 0.5, tw * 0.75);
  for (const s of [-1, 1]) limb(c, L('#6a4a32', depth), x, y - h * 0.38, tw * 0.6, x + s * h * (0.16 + r() * 0.08), y - h * (0.58 + r() * 0.08), tw * 0.3);
  const puffs: [number, number, number][] = [];
  for (let i = 0; i < 15; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); puffs.push([x + Math.cos(a) * d * h * 0.33, y - h * 0.72 + Math.sin(a) * d * h * 0.21, h * (0.11 + r() * 0.07)]); }
  for (const [px, py, pr] of puffs) blob(c, L(leaf, depth, 0.72), px, py + pr * 0.22, pr, pr * 0.92);
  for (const [px, py, pr] of puffs) blob(c, L(leaf, depth), px, py, pr * 0.94, pr * 0.84);
  for (const [px, py, pr] of puffs) if (r() > 0.35) blob(c, L(leaf, depth, 1.2), px + pr * 0.2, py - pr * 0.26, pr * 0.5, pr * 0.34, -0.3);
}

export interface Win { x: number; y: number; w: number; h: number; on: boolean }
export function house(c: Ctx, L: Paint, x: number, y: number, w: number, h: number, wall: string, roof: string, r: () => number, depth: number, night: number, wins: Win[]) {
  c.fillStyle = L(wall, depth); c.fillRect(x, y - h, w, h);
  c.fillStyle = L(wall, depth, 0.82); c.fillRect(x + w * 0.86, y - h, w * 0.14, h); c.fillStyle = L('#8a5a44', depth, 0.9); c.fillRect(x, y - h * 0.12, w, h * 0.12);
  c.save(); c.beginPath(); c.rect(x, y - h, w, h * 0.88); c.clip(); for (let i = 0; i < 7; i++) { c.fillStyle = L(wall, depth, r() > 0.5 ? 1.06 : 0.92); c.globalAlpha = 0.6; ellipse(c, x + r() * w * 0.8, y - h * (0.2 + r() * 0.7), 10 + r() * 28, 6 + r() * 16); c.fill(); } c.restore();
  if (r() > 0.4) { // tiled sloping roof
    poly(c, [[x - 26, y - h + 8], [x + w * 0.14, y - h * 1.36], [x + w * 0.86, y - h * 1.36], [x + w + 26, y - h + 8]]); c.fillStyle = L(roof, depth); c.fill();
    for (let i = 1; i < 6; i++) line(c, L(roof, depth, 0.76), 3, [lerp(x - 26, x + w * 0.14, i / 6), lerp(y - h + 8, y - h * 1.36, i / 6), lerp(x + w + 26, x + w * 0.86, i / 6), lerp(y - h + 8, y - h * 1.36, i / 6)]);
  } else { c.fillStyle = L(wall, depth, 0.9); c.fillRect(x - 10, y - h - 20, w + 20, 24); c.fillStyle = L('#30343c', depth); c.fillRect(x + w * 0.62, y - h - 62, 54, 42); }
  const dx = x + w * (0.12 + r() * 0.12), dw = Math.min(74, w * 0.26), dh = h * 0.66;
  c.fillStyle = L('#5b3a28', depth); c.fillRect(dx - 6, y - dh - 6, dw + 12, dh + 6); c.fillStyle = L(r() > 0.5 ? '#3f6f73' : '#7a4a35', depth); c.fillRect(dx, y - dh, dw, dh); line(c, L('#2c211c', depth), 3, [dx + dw / 2, y - dh, dx + dw / 2, y]);
  const ww = Math.min(82, w * 0.28), win: Win = { x: x + w * 0.55, y: y - h * 0.72, w: ww, h: h * 0.32, on: night > 0.4 && r() > 0.25 };
  c.fillStyle = L('#4a3428', depth); c.fillRect(win.x - 6, win.y - 6, ww + 12, win.h + 12);
  c.fillStyle = win.on ? '#ffc56e' : L('#33404f', depth); c.fillRect(win.x, win.y, ww, win.h);
  for (let i = 1; i < 5; i++) line(c, win.on ? '#5b3b22' : L('#1f252d', depth), 3, [win.x + ww * i / 5, win.y, win.x + ww * i / 5, win.y + win.h]);
  if (win.on) wins.push(win);
}

export function grass(c: Ctx, L: Paint, x: number, y: number, h: number, r: () => number, depth = 0, base = '#5f8a3e') {
  for (let i = 0; i < 7; i++) curve(c, L(base, depth, 0.75 + r() * 0.5), 2 + h * 0.05, x + (i - 3) * h * 0.1, y, x + (i - 3) * h * 0.16, y - h * 0.6, x + (i - 3) * h * 0.26 + (r() - 0.5) * h * 0.3, y - h * (0.7 + r() * 0.5));
}

export const ripples = (c: Ctx, t: number, spots: [number, number, number, number][], color: string) => {
  for (let i = 0; i < spots.length * 5; i++) {
    const [px, py, rx, ry] = spots[i % spots.length], cyc = t * 1.5 + i * 0.317, n = Math.floor(cyc), k = cyc - n, a = noise1(n * 3.7 + i, 3), b = noise1(n * 5.1 + i, 7);
    c.globalAlpha = 0.5 * (1 - k); c.strokeStyle = color; c.lineWidth = 1.6; ellipse(c, px + a * rx * 0.7, py + b * ry * 0.7, 3 + k * 24, (3 + k * 24) * 0.28); c.stroke();
  }
  c.globalAlpha = 1;
};


export function outdoorSound(pal: Palette, weather: string): string[] {
  if (weather === 'storm') return ['rain-heavy', 'wind']; if (weather === 'rain') return ['rain', 'wind-soft'];
  return pal.night > 0.5 ? ['crickets', 'wind-soft'] : ['birds', 'wind-soft'];
}

let scratch: Ctx | null = null;
export function SCRATCH(): Ctx { return (scratch ??= newCanvas(4, 4).getContext('2d')); }

// ------------------------------------------------------------------ building blocks for new places
export const LAMP: RGB = [255, 200, 125];
/** The values nearly every place starts from. */
export function begin(p: PlaceSpec) {
  const pal = paletteOf(p), seed = p.seed ?? hashStr(JSON.stringify(p)), weather = p.weather ?? 'clear', wet = weather === 'rain' || weather === 'storm';
  return { pal, seed, weather, wet, L: painter(pal, weather === 'fog' ? 1 : 0), lampOn: pal.night > 0.2, night: pal.night };
}
/** Light inside a building: lamps when it is dark outside, daylight otherwise. */
export function beginInside(p: PlaceSpec, lamp: RGB = [255, 214, 150], floorAmb: RGB = [150, 128, 138]) {
  const b = begin(p), dark = Math.max(b.night, b.wet ? 0.35 : 0), lampOn = p.lamp !== false && dark > 0.3;
  const amb: RGB = lampOn ? floorAmb : (mixc(b.pal.amb, '#ffffff', b.night > 0.5 ? 0 : 0.25) as RGB), own: Palette = { ...b.pal, amb, key: lampOn ? lamp : b.pal.key };
  return { ...b, own, amb, lampOn, L: painter({ ...own, amb: lampOn ? (mixc(lamp, '#ffffff', 0.35) as RGB) : amb }) };
}
export const outdoorGround = (hz: number, wet: boolean, dry: string, near = 985, far = 775): Ground => ({ y: z => lerp(near, far, z), s: z => (lerp(near, far, z) - hz) / (near - hz), surface: wet ? 'wet' : dry });
export const indoorGround: Ground = { y: z => lerp(1000, 838, z), s: z => (lerp(1000, 838, z) - 430) / 570, surface: 'stone' };

/** Uneven painted colour, so big flat areas look like a hand-painted wall or floor. */
export function wash(c: Ctx, x: number, y: number, w: number, h: number, r: () => number, n = 90, k = 1) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'soft-light';
  for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h, rr = 50 + r() * 180; c.fillStyle = radial(c, px, py, 0, rr, [[0, r() > 0.5 ? `rgba(255,250,235,${Math.min(0.5, 0.16 * k)})` : `rgba(20,12,35,${Math.min(0.6, 0.2 * k)})`], [1, 'rgba(0,0,0,0)']]); c.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  c.restore();
}
/** Floor lines running to a vanishing point. */
export function tiles(c: Ctx, color: string, fl: number, vy: number, gap = 118, first = 26, grow = 15, w = 3) {
  const f = (x: number, y: number) => 960 + (x - 960) * (y - vy) / (fl - vy);
  for (let x = 960 - gap * 24; x < 960 + gap * 24; x += gap) line(c, color, w, [f(x, fl), fl, f(x, Y1), Y1]);
  for (let i = 0, y = fl; y < Y1; i++, y += first + i * grow) line(c, color, w, [X0, y, X1, y]);
}
/** Dark leaves hanging in from the top corner: a soft frame around the picture. */
export function overhang(c: Ctx, L: Paint, side: -1 | 1, seed: number, leaf = '#2f4a26', reach = 620) {
  const r = rng(seed), x0 = side < 0 ? -120 : 2040, dir = -side;
  limb(c, L('#2e221b'), x0, -60, 24, x0 + dir * reach * 0.86, 24 + r() * 30, 6);
  for (let i = 0; i < 64; i++) { const k = Math.pow(r(), 0.8), x = x0 + dir * k * reach, y = -190 + r() * (330 - k * 210); limb(c, L(leaf, 0, 0.7 + r() * 0.6), x, y, 20 + r() * 16, x + (r() - 0.3) * 40 * dir, y + 44 + r() * 38, 3); }
}
export function bareTree(c: Ctx, color: string, x: number, y: number, len: number, a: number, w: number, r: () => number, n = 6) {
  if (n === 0 || w < 1) return; const x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len; limb(c, color, x, y, w, x2, y2, w * 0.68);
  const k = n > 4 ? 2 : 2 + (r() > 0.6 ? 1 : 0); for (let i = 0; i < k; i++) bareTree(c, color, x2, y2, len * (0.62 + r() * 0.24), a + (i - (k - 1) / 2) * (0.75 + r() * 0.35) + (r() - 0.5) * 0.35, w * 0.62, r, n - 1);
}
export function bush(c: Ctx, L: Paint, x: number, y: number, s: number, seed: number, leaf = '#4a7a38', depth = 0) {
  const r = rng(seed); for (let i = 0; i < 9; i++) { const bx = x + (r() - 0.5) * s * 1.7, by = y - r() * s * 0.6, br = s * (0.28 + r() * 0.2); blob(c, L(leaf, depth, 0.72), bx, by + br * 0.2, br, br * 0.85); blob(c, L(leaf, depth, 0.95 + r() * 0.3), bx + br * 0.1, by - br * 0.1, br * 0.82, br * 0.66); }
}
const sagY = (y0: number, y1: number, sag: number, k: number) => lerp(y0, y1, k) + Math.sin(Math.PI * k) * sag;
/** Marigold string between two points. */
export function garland(c: Ctx, L: Paint, x0: number, y0: number, x1: number, y1: number, sag: number, size = 12) {
  const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / (size * 1.5)));
  for (let i = 0; i <= n; i++) { const k = i / n, x = lerp(x0, x1, k), y = sagY(y0, y1, sag, k), col = i % 3 ? '#ef8f22' : '#f7c238'; blob(c, L(col, 0, 0.78), x, y + size * 0.2, size, size * 0.92); blob(c, L(col, 0, 1.08), x - size * 0.12, y - size * 0.14, size * 0.72, size * 0.62); }
}
export function bunting(c: Ctx, L: Paint, x0: number, y0: number, x1: number, y1: number, sag: number, n = 14, depth = 0) {
  const cols = ['#d9482f', '#f1b434', '#3f8f6b', '#e77b9a', '#3f74b0'], pts: number[] = []; for (let i = 0; i <= 24; i++) pts.push(lerp(x0, x1, i / 24), sagY(y0, y1, sag, i / 24)); line(c, L('#4a3b34', depth), 2.5, pts);
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = lerp(x0, x1, k), y = sagY(y0, y1, sag, k), s = Math.abs(x1 - x0) / n * 0.4; poly(c, [[x - s, y], [x + s, y], [x, y + s * 2]]); c.fillStyle = L(cols[i % cols.length], depth); c.fill(); }
}
/** Small lamps on a wire. Returns the lamp positions, so they can glow. */
export function bulbString(c: Ctx, L: Paint, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, on: boolean): [number, number][] {
  const pts: number[] = [], out: [number, number][] = []; for (let i = 0; i <= 24; i++) pts.push(lerp(x0, x1, i / 24), sagY(y0, y1, sag, i / 24)); line(c, L('#2b2523'), 2.5, pts);
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = lerp(x0, x1, k), y = sagY(y0, y1, sag, k) + 11; blob(c, on ? '#ffedb8' : L('#d8d0bd'), x, y, 7, 9); out.push([x, y]); } return out;
}
/** Painted board with words (our own lettering, any text). */
export function board(c: Ctx, text: string, x: number, y: number, w: number, h: number, bg: string, fg: string, border = fg) {
  loadFonts(); c.fillStyle = bg; c.beginPath(); c.roundRect(x, y, w, h, Math.min(w, h) * 0.08); c.fill(); c.strokeStyle = border; c.lineWidth = Math.min(w, h) * 0.05; c.beginPath(); c.roundRect(x + h * 0.07, y + h * 0.07, w - h * 0.14, h * 0.86, h * 0.06); c.stroke();
  let px = h * 0.5; c.font = `600 ${px}px StudioSans, StudioLatin`; const m = c.measureText(text).width; if (m > w * 0.84) { px *= w * 0.84 / m; c.font = `600 ${px}px StudioSans, StudioLatin`; }
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x + w / 2, y + h * 0.53); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
export function bench(c: Ctx, L: Paint, x: number, y: number, w: number, color = '#7c5238', back = false) {
  if (back) { for (const k of [0.08, 0.92]) limb(c, L(color, 0, 0.62), x + w * k, y - 190, 6, x + w * k, y - 90, 7); for (const o of [0, 34]) { c.fillStyle = L(color, 0, 0.9); c.fillRect(x, y - 186 + o, w, 24); } }
  for (const k of [0.08, 0.92]) limb(c, L(color, 0, 0.6), x + w * k, y - 92, 8, x + w * k, y, 8);
  poly(c, [[x + 14, y - 112], [x + w - 14, y - 112], [x + w + 8, y - 88], [x - 8, y - 88]]); c.fillStyle = L(color, 0, 1.12); c.fill(); c.fillStyle = L(color, 0, 0.78); c.fillRect(x - 8, y - 88, w + 16, 12);
}
export function clayPot(c: Ctx, L: Paint, x: number, y: number, s: number, color = '#a65b3c') {
  c.fillStyle = linear(c, x - s, 0, x + s, 0, [[0, L(color, 0, 1.15)], [0.5, L(color)], [1, L(color, 0, 0.68)]]);
  c.beginPath(); c.moveTo(x - s * 0.42, y - s * 1.5); c.bezierCurveTo(x - s * 1.35, y - s * 1.15, x - s * 1.1, y, x, y); c.bezierCurveTo(x + s * 1.1, y, x + s * 1.35, y - s * 1.15, x + s * 0.42, y - s * 1.5); c.closePath(); c.fill(); blob(c, L(color, 0, 0.55), x, y - s * 1.5, s * 0.5, s * 0.12);
}
export function lampPost(c: Ctx, L: Paint, x: number, y: number, h: number, on: boolean, side: -1 | 1 = 1): [number, number] {
  line(c, L('#3d3c44', 0.04), 11, [x, y, x, y - h]); curve(c, L('#3d3c44', 0.04), 8, x, y - h, x + side * 14, y - h - 40, x + side * 66, y - h - 30); poly(c, [[x + side * 42, y - h - 34], [x + side * 90, y - h - 34], [x + side * 102, y - h - 12], [x + side * 30, y - h - 12]]); c.fillStyle = L('#2e2d34'); c.fill();
  blob(c, on ? '#fff0c4' : L('#cfcfc4'), x + side * 66, y - h - 10, 26, 7); return [x + side * 66, y - h - 8];
}
/** Lamp light falling as a cone. */
export function lampGlow(c: Ctx, x: number, y: number, floor: number, k: number, color: RGB = LAMP) {
  glow(c, x, y, 300, color, 0.5 * k); c.fillStyle = radial(c, x, y, 10, floor - y + 60, [[0, css(color, 0.2 * k)], [1, css(color, 0)]]); poly(c, [[x - 16, y], [x + 16, y], [x + 270, floor], [x - 270, floor]]); c.fill();
}

// ------------------------------------------------------------------ life in the distance
const TOPS = ['#c4553f', '#3f7f8a', '#d9a441', '#7a5aa0', '#5f8a4a', '#e6ddcb', '#b8566f', '#4d6fa8'], SKINS = ['#a86f47', '#c08658', '#b87a4c', '#8f5c3a'];
/** One small far-away person. phase < 0 = standing. */
export function passer(c: Ctx, L: Paint, x: number, y: number, h: number, id: number, phase: number, dir: number, depth: number) {
  const r = rng(id * 77 + 5), fem = r() > 0.55, top = TOPS[Math.floor(r() * TOPS.length)], skin = SKINS[Math.floor(r() * SKINS.length)], low = fem ? top : ['#4a4f63', '#e8e2d4', '#5b5148'][Math.floor(r() * 3)], u = h / 100;
  const sw = phase < 0 ? 0 : Math.sin(phase * TAU), bob = phase < 0 ? 0 : Math.abs(Math.cos(phase * TAU)) * u * 1.6, yy = y - bob; c.save(); c.translate(x, yy); c.scale(dir, 1);
  if (fem) { poly(c, [[-11 * u, -52 * u], [10 * u, -52 * u], [16 * u + sw * 3 * u, 0], [-15 * u + sw * 3 * u, 0]]); c.fillStyle = L(low, depth, 0.86); c.fill(); }
  else for (const s of [-1, 1]) limb(c, L(low, depth, s < 0 ? 0.7 : 0.9), s * 2 * u, -48 * u, 6 * u, s * 2 * u + s * sw * 13 * u, 0, 3.6 * u);
  limb(c, L(top, depth, 0.75), 2 * u, -72 * u, 3.6 * u, 4 * u + sw * 10 * u, -46 * u, 2.8 * u);
  c.fillStyle = L(top, depth); c.beginPath(); c.roundRect(-12 * u, -78 * u, 23 * u, 34 * u, 8 * u); c.fill();
  limb(c, L(top, depth, 1.12), -4 * u, -72 * u, 3.8 * u, -5 * u - sw * 10 * u, -46 * u, 2.8 * u); blob(c, L(skin, depth), -5 * u - sw * 11 * u, -43 * u, 3 * u);
  blob(c, L(skin, depth), 1 * u, -89 * u, 9.5 * u, 10.5 * u); blob(c, L('#241814', depth), -2 * u, -93 * u, 10.5 * u, 8.5 * u); if (fem) blob(c, L('#241814', depth), -10 * u, -90 * u, 4.6 * u); c.restore();
}
/** People walking by at a given line. */
export function crowd(L: Paint, n: number, y: number, h: number, seed: number, depth: number): (c: Ctx, t: number) => void {
  const r = rng(seed), ps = Array.from({ length: n }, (_, i) => ({ id: seed % 1000 + i * 13, x: r() * 3400, y: y + r() * 26, h: h * (0.88 + r() * 0.2), sp: (34 + r() * 30) * (r() > 0.5 ? 1 : -1), stand: r() > 0.72 })).sort((a, b) => a.y - b.y);
  return (c, t) => { for (const q of ps) { const x = q.stand ? X0 + (q.x % W) : ((q.x + q.sp * t) % 3400 + 3400) % 3400 - 740; passer(c, L, x, q.y, q.h, q.id, q.stand ? -1 : t * Math.abs(q.sp) / 38, q.sp > 0 ? 1 : -1, depth); } };
}
export function cow(c: Ctx, L: Paint, x: number, y: number, s: number, t: number, flip = false, color = '#e9dfcf', depth = 0) {
  c.save(); c.translate(x, y); c.scale((flip ? -1 : 1) * s, s); const nod = Math.sin(t * 0.8) * 3, tail = Math.sin(t * 1.9) * 14, D = (k: number) => L(color, depth, k);
  for (const [lx, k] of [[-62, 0.7], [44, 0.7], [-78, 0.92], [58, 0.92]] as const) { limb(c, D(k), lx, -72, 12, lx + 2, -8, 7.5); c.fillStyle = L('#3b2f2b', depth); c.fillRect(lx - 7, -8, 17, 8); }
  curve(c, D(0.8), 6, -96, -124, -120, -96, -112 + tail, -48); blob(c, L('#5a463c', depth), -112 + tail, -42, 8, 13);
  c.fillStyle = D(1); c.beginPath(); c.moveTo(-98, -128); c.bezierCurveTo(-60, -146, 6, -136, 34, -150); c.bezierCurveTo(56, -166, 78, -146, 84, -124); c.bezierCurveTo(86, -80, 66, -64, 40, -62); c.bezierCurveTo(-10, -48, -60, -54, -86, -66); c.bezierCurveTo(-106, -84, -106, -116, -98, -128); c.fill();
  blob(c, L('#a5714c', depth), -40, -112, 26, 18, 0.2); blob(c, L('#a5714c', depth), 18, -90, 18, 13, -0.3);
  c.save(); c.translate(84, -138 + nod); limb(c, D(0.94), -16, 16, 26, 24, -8, 18); blob(c, D(1.02), 40, -10, 26, 20, 0.5); blob(c, L('#d9a08c', depth), 58, 6, 14, 12, 0.5); blob(c, '#241814', 40, -16, 3.6); blob(c, D(0.8), 14, -18, 17, 7, -0.35);
  curve(c, L('#6b5a4c', depth), 6, 26, -28, 22, -48, 36, -56); garland(c, L, -24, 0, 0, 30, 12, 5); c.restore(); c.restore();
}
export function dog(c: Ctx, L: Paint, x: number, y: number, s: number, t: number, flip = false, color = '#b98a55', depth = 0) {
  c.save(); c.translate(x, y); c.scale((flip ? -1 : 1) * s, s); const wag = Math.sin(t * 9) * 8, D = (k: number) => L(color, depth, k), br = Math.sin(t * 5) * 1.2;
  curve(c, D(0.9), 8, -34, -16, -62, -18, -64 + wag * 0.4, -46 + wag); spline2(c, D(1), [[-40, 0], [-46, -30], [-18, -62], [10, -74 + br], [24, -50], [20, 0]]); limb(c, D(0.86), 8, -46, 9, 18, -2, 6); limb(c, D(1.06), 16, -48, 9, 28, -2, 6); blob(c, D(0.86), -22, -8, 24, 11);
  blob(c, D(1.05), 22, -88 + br, 19, 18); limb(c, D(1.1), 30, -84 + br, 10, 46, -80 + br, 7); blob(c, '#241814', 51, -83 + br, 4.4); blob(c, '#241814', 28, -92 + br, 2.8); limb(c, D(0.62), 10, -100 + br, 8, 2, -80 + br, 5); c.restore();
}
function spline2(c: Ctx, color: string, pts: [number, number][]) { c.fillStyle = color; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i], [px, py] = pts[i - 1]; c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); } c.lineTo(...pts[pts.length - 1]); c.closePath(); c.fill(); }
/** Flame of an oil lamp or a stove, with its own glow. */
export function flame(c: Ctx, x: number, y: number, s: number, t: number, id: number, lit = 1) {
  const f = 1 + 0.16 * noise1(t * 9, id) + 0.05 * Math.sin(t * 27 + id); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y - 14 * s, 80 * s, [255, 170, 80], 0.5 * lit * f); c.restore();
  c.fillStyle = '#ffb648'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 9 * s, y - 10 * s, x + noise1(t * 6, id + 3) * 2 * s, y - 27 * s * f); c.quadraticCurveTo(x + 9 * s, y - 10 * s, x, y); c.fill(); blob(c, '#fff4cf', x, y - 7 * s, 2.8 * s, 5 * s);
}
export const diyaCup = (c: Ctx, L: Paint, x: number, y: number, s: number) => { c.fillStyle = L('#b0603a'); c.beginPath(); c.moveTo(x - 14 * s, y - 6 * s); c.quadraticCurveTo(x, y + 9 * s, x + 14 * s, y - 6 * s); c.closePath(); c.fill(); };
export function steam(c: Ctx, x: number, y: number, s: number, t: number, id = 0) { for (let i = 0; i < 4; i++) { const p = (t * 0.32 + i * 0.25 + id * 0.13) % 1; blob(c, `rgba(255,250,240,${0.2 * Math.sin(Math.PI * p)})`, x + Math.sin(t * 1.4 + i * 2) * 14 * s * p, y - p * 120 * s, (10 + 26 * p) * s); } }

/** City buildings far away, with lit windows at night. */
export function skyline(c: Ctx, L: Paint, base: number, lo: number, hi: number, seed: number, depth: number, night: number, body = '#8d8598') {
  const r = rng(seed); for (let x = X0; x < X1;) { const w = 90 + r() * 130, h = lo + r() * (hi - lo), k = 0.85 + r() * 0.3; c.fillStyle = L(body, depth, k); c.fillRect(x, base - h, w, h + 400); if (r() > 0.55) { c.fillStyle = L(body, depth, k * 0.8); c.fillRect(x + w * 0.2, base - h - 26, w * 0.3, 26); } else line(c, L(body, depth, k * 0.7), 3, [x + w * 0.7, base - h, x + w * 0.7, base - h - 44]);
    for (let yy = base - h + 24; yy < base - 20; yy += 34) for (let xx = x + 14; xx < x + w - 20; xx += 27) { const on = night > 0.3 && r() > 0.52; c.fillStyle = on ? (r() > 0.3 ? '#ffce7c' : '#cfe2ff') : L(body, depth, k * 0.72); c.globalAlpha = on ? 0.55 + r() * 0.45 : 0.8; c.fillRect(xx, yy, 13, 18); } c.globalAlpha = 1; x += w + (r() > 0.7 ? 20 : 2); }
}
/** Tapering temple tower. */
export function tower(c: Ctx, L: Paint, x: number, y: number, w: number, h: number, stone: string, depth: number) {
  const path = () => { c.beginPath(); c.moveTo(x - w / 2, y); c.bezierCurveTo(x - w * 0.5, y - h * 0.55, x - w * 0.26, y - h * 0.86, x - w * 0.1, y - h); c.lineTo(x + w * 0.1, y - h); c.bezierCurveTo(x + w * 0.26, y - h * 0.86, x + w * 0.5, y - h * 0.55, x + w / 2, y); c.closePath(); };
  path(); c.fillStyle = linear(c, x - w / 2, 0, x + w / 2, 0, [[0, L(stone, depth, 1.14)], [0.45, L(stone, depth)], [1, L(stone, depth, 0.66)]]); c.fill(); c.save(); path(); c.clip();
  for (let i = 1; i < 12; i++) { const yy = y - h * (i / 12); c.fillStyle = L(stone, depth, 0.7); c.fillRect(x - w, yy, w * 2, 4 + h * 0.006); c.fillStyle = L(stone, depth, 1.2); c.fillRect(x - w, yy + 5, w * 2, 3); } for (const k of [-0.22, 0, 0.22]) curve(c, L(stone, depth, 0.74), w * 0.025, x + w * k * 1.3, y, x + w * k * 1.2, y - h * 0.6, x + w * k * 0.2, y - h); c.restore();
  blob(c, L(stone, depth, 0.86), x, y - h - w * 0.03, w * 0.15, w * 0.06); const g = L('#e0a93a', depth * 0.5); blob(c, g, x, y - h - w * 0.13, w * 0.07, w * 0.075); limb(c, g, x, y - h - w * 0.18, w * 0.03, x, y - h - w * 0.3, w * 0.006);
}
export function flag(c: Ctx, L: Paint, x: number, y: number, s: number, t: number, color = '#e8641f', depth = 0) {
  line(c, L('#4a3b34', depth), 4 * s, [x, y, x, y - 92 * s]); c.fillStyle = L(color, depth, 1.1); c.beginPath(); c.moveTo(x, y - 92 * s); for (let i = 1; i <= 8; i++) { const k = i / 8; c.lineTo(x + k * 86 * s, y - 92 * s + k * 26 * s + Math.sin(t * 5 - k * 5) * 8 * s * k); } c.lineTo(x, y - 40 * s); c.closePath(); c.fill();
}
/** Moving light on water. */
export function shimmer(c: Ctx, t: number, y0: number, y1: number, color: string, n: number, seed: number, cx?: number) {
  c.strokeStyle = color; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const k = (i * 0.618 + seed * 0.1) % 1, y = y0 + (y1 - y0) * k * k, w = (16 + 90 * k) * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.1)), x = cx === undefined ? X0 + ((i * 397.3 + seed * 31 + t * 9 * (i % 2 ? 1 : -1)) % W + W) % W : cx + noise1(t * 0.8 + i * 3, i) * (40 + 170 * k); c.globalAlpha = 0.28 + 0.5 * Math.max(0, Math.sin(t * 1.7 + i * 1.3)); c.lineWidth = 1.5 + 3.5 * k; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); } c.globalAlpha = 1;
}
/** Where the sun or moon stands in the sky layer. */
export const sunAt = (pal: Palette, horizon: number) => ({ x: pal.dir > 0 ? 1420 : 480, y: pal.night > 0.5 ? 190 : pal.night > 0.1 ? horizon - 90 : 170 });

/** A band of leaves between two heights: the roof of a forest. */
export function blobsOf(c: Ctx, L: Paint, leaf: string, depth: number, x0: number, x1: number, y0: number, y1: number, size: number, seed: number) {
  const r = rng(seed), step = size * 0.62; for (let y = y0; y < y1 + size * 0.6; y += step * 0.8) for (let x = x0; x < x1; x += step) { const px = x + (r() - 0.5) * step * 1.6, py = y + (r() - 0.5) * step * 1.4 + noise1(px / 210, seed) * size * 0.9, rr = size * (0.42 + r() * 0.34); blob(c, L(leaf, depth, 0.62 + r() * 0.5), px, py, rr, rr * 0.8, r() * 3); }
}
