// Weather and air: fog, rain, dust, lightning, fireflies, falling leaves; the vignette.
// Fog drawn BEFORE the light is lit by the lamps (a glowing haze around the lantern); rain drawn AFTER it (in the shot's
// returned function) shines like it catches the light.
import { ctx, W, H, TAU, clamp, lerp, rnd, noise, rgba, rg, lg, screenT, softEll, depth } from './lib.js';
import { flash } from './light.js';
import { piece, P } from './paper.js';

/** fog banks drifting across the frame: soft paper-grey bands at height y (world), thickness h */
export function fog(t, o = {}) {
  const { y = H * 0.62, h = 260, a = 0.35, col = '#9AA3C0', n = 7, speed = 18, x0 = -300, x1 = W + 300, seed = 1 } = o;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const span = x1 - x0, x = x0 + ((rnd(seed + i) * span + t * speed * (0.6 + rnd(seed + i * 3) * 0.8)) % span), yy = y + (rnd(seed + i * 7) - 0.5) * h;
    softEll(x, yy, 260 + rnd(seed + i * 5) * 240, h * (0.35 + rnd(i + seed) * 0.3), col, a * (0.6 + 0.4 * noise(t * 0.3, i + seed)));
  }
  ctx.restore();
}
/** low ground mist hugging a floor line gy */
export function groundMist(t, gy, o = {}) { fog(t, { y: gy - 20, h: 120, a: 0.3, n: 9, speed: 12, ...o }); }

/** rain streaks over the whole screen (call it after the light: in the shot's returned function) */
export function rain(t, o = {}) {
  const { n = 220, a = 0.35, len = 60, wind = 0.18, col = '#C9D3F0', speed = 1900 } = o;
  ctx.save(); screenT(); ctx.strokeStyle = rgba(col, a); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const L = len * (0.6 + rnd(i * 3) * 0.8), sp = speed * (0.8 + rnd(i * 5) * 0.4), y = ((rnd(i) * (H + 200) + t * sp) % (H + 200)) - 100, x = (rnd(i * 7) * (W + 200) - 100 + y * wind) % (W + 200);
    ctx.moveTo(x, y); ctx.lineTo(x + L * wind, y + L);
  }
  ctx.stroke(); ctx.restore();
}
/** dust or ash floating in the light (screen space, after the light) */
export function motes(t, o = {}) {
  const { n = 40, a = 0.5, col = '#FFE2B0', x0 = 0, y0 = 0, w = W, h = H } = o;
  ctx.save(); screenT(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const x = x0 + ((rnd(i) * w + noise(t * 0.2, i) * 60 + t * 6) % w), y = y0 + ((rnd(i * 3) * h - t * (8 + rnd(i * 5) * 10)) % h + h) % h;
    softEll(x, y, 3 + rnd(i * 7) * 4, 3 + rnd(i * 7) * 4, col, a * (0.4 + 0.6 * Math.abs(noise(t * 0.7, i + 3))));
  }
  ctx.restore();
}
/** fireflies: tiny green-gold lights (after the light) */
export function fireflies(t, x0, y0, w, h, n = 10) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd(i) * w + noise(t * 0.3, i) * 60, y = y0 + rnd(i * 3) * h + noise(t * 0.25, i + 9) * 40, k = clamp(0.5 + noise(t * 1.3, i + 4));
    softEll(x, y, 12, 12, '#D8FF8A', 0.7 * k); softEll(x, y, 3, 3, '#FFFFE0', k);
  }
  ctx.restore();
}
/** lightning: a bright flicker at time `at` (call before applyLight so the night flashes); draws the bolt in the sky
 *  when bolt = [x, yTop, yBottom]. Returns the flash strength 0..1 (use it to show a shape only in the flash). */
export function lightning(t, at, o = {}) {
  const u = t - at; if (u < 0 || u > 0.6) return 0;
  const k = u < 0.06 ? 1 : u < 0.12 ? 0.25 : u < 0.2 ? 0.9 : Math.max(0, 0.7 * (1 - (u - 0.2) / 0.4));
  flash(k * (o.k ?? 1));
  if (o.bolt && k > 0.3) {
    const [x, y0, y1] = o.bolt, pts = [[x, y0]]; let xx = x;
    for (let i = 1; i <= 9; i++) { xx += (rnd(at * 10 + i) - 0.5) * 80; pts.push([xx, lerp(y0, y1, i / 9)]); }
    ctx.save(); ctx.lineJoin = 'round'; ctx.shadowColor = '#DDE6FF'; ctx.shadowBlur = 30;
    ctx.strokeStyle = rgba('#F4F7FF', k); ctx.lineWidth = 6; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); ctx.restore();
  }
  return k;
}
/** paper leaves falling and turning (world coordinates) */
export function leavesFall(t, x0, y0, w, h, o = {}) {
  const { n = 8, col = ['#5A4A2A', '#3B5A3E', '#6B5A32'], s = 1 } = o;
  for (let i = 0; i < n; i++) {
    const fall = (t * (40 + rnd(i * 3) * 30) + rnd(i) * h) % h, x = x0 + rnd(i * 5) * w + Math.sin(t * 1.3 + i) * 40, y = y0 + fall, a = t * (1 + rnd(i * 7)) + i;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(Math.cos(t * 2 + i) * s, s);
    piece(P([[0, -14], [9, -4], [6, 8], [0, 16], [-6, 8], [-9, -4]], i, 1), col[i % col.length], { shadow: 6, sx: 2, sy: 3, edge: 1 }); ctx.restore();
  }
}
/** smoke or breath rising from (x, y) */
export function smoke(t, x, y, o = {}) {
  const { n = 6, col = '#B8B8C8', a = 0.25, rise = 160, r = 40 } = o;
  for (let i = 0; i < n; i++) { const ph = ((t * 0.35 + i / n) % 1); softEll(x + noise(t * 0.5 + i, 7) * 30 * ph, y - ph * rise, r * (0.5 + ph), r * (0.4 + ph * 0.7), col, a * Math.sin(ph * Math.PI)); }
}
/** the dark edge of the paper box (screen space) */
export function vignette(a = 0.6) {
  if (a <= 0) return;
  ctx.save(); screenT();
  const R = Math.max(W, H);
  ctx.fillStyle = rg(W / 2, H * 0.47, R * 0.22, R * 0.62, [[0, 'rgba(0,0,0,0)'], [1, `rgba(4,3,10,${a})`]]); ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
/** red-black pulse on a scare (screen space): k 0..1 */
export function scareTint(k) {
  if (k <= 0) return;
  ctx.save(); screenT(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(150,40,40,${0.5 * k})`; ctx.fillRect(0, 0, W, H); ctx.restore();
}
export { depth };
