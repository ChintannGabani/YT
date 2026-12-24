// The light map: the whole frame is multiplied by the night colour, except where a light falls. That is what makes
// the paper box scary: you only see what the lantern (or the moon, a phone, a torch, a lightning flash) shows.
// Calls go INSIDE a shot's draw, in world coordinates (any depth layer: the point is read from the current transform):
//   night('#1B2244', k)                     the dark colour (k > 1 = brighter night)
//   lamp(x, y, r, { k, col, flick, glow })   a round light (lantern, diya, window, fire). col: 'warm' (default) 'cool'
//                                            'ghost' (pale blue-white) 'red' 'fire' 'phone' or [r, g, b]. flick = seed of a
//                                            flame flicker. glow = the bright bloom around the flame (default for warm)
//   moon(x, y, r, k)                         a big cool wash from the moon
//   beam(x, y, angDeg, len, spreadDeg, o)    a torch / headlight cone (0° = pointing right, 90° = down)
//   flash(k)                                 lightning: the whole night goes pale blue for a moment (fx.lightning sets it)
//   unlit()                                  this shot has no light map at all (title / end cards)
// main.js calls beginLight() before the shot and applyLight() after it; the shot's returned function (eye glints, rain,
// fog in front) is drawn after the light, so it shines in the dark.
import { ctx, W, H, PX, clamp, noise, here, SHOT, screenT, mixc, hex2rgb } from './lib.js';

export const LIT = { night: '#1B2244', nk: 1, lamps: [], flash: 0, off: false };
const COLS = {
  warm: [[255, 236, 190], [240, 170, 90], [120, 60, 40]], fire: [[255, 220, 150], [250, 140, 60], [140, 50, 30]],
  cool: [[190, 205, 255], [120, 140, 210], [50, 60, 110]], ghost: [[225, 235, 255], [150, 175, 225], [60, 70, 120]],
  red: [[255, 120, 100], [200, 40, 30], [90, 10, 10]], phone: [[215, 230, 255], [140, 170, 230], [50, 60, 100]],
};
export function beginLight() { LIT.night = '#1B2244'; LIT.nk = 1; LIT.lamps.length = 0; LIT.flash = 0; LIT.off = false; }
export function night(col = '#1B2244', k = 1) { LIT.night = col; LIT.nk = k; }
export function unlit() { LIT.off = true; }
export function flash(k) { LIT.flash = Math.max(LIT.flash, clamp(k)); }
const colOf = (c) => (Array.isArray(c) && typeof c[0] === 'number' ? [c, c.map((v) => v * 0.75), c.map((v) => v * 0.35)] : COLS[c || 'warm'] || COLS.warm);
export function lamp(x, y, r, o = {}) {
  const [sx, sy, sc] = here(x, y);
  let k = o.k ?? 1;
  if (o.flick != null) { const t = SHOT.t; k *= 0.86 + 0.1 * noise(t * 7, o.flick) + 0.05 * noise(t * 19, o.flick + 5); }
  LIT.lamps.push({ type: 'lamp', x: sx, y: sy, r: r * sc, k, col: o.col || 'warm', glow: o.glow ?? (!o.col || o.col === 'warm' || o.col === 'fire') });
}
export function moon(x, y, r, k = 0.9) { const [sx, sy, sc] = here(x, y); LIT.lamps.push({ type: 'lamp', x: sx, y: sy, r: r * sc, k, col: 'cool', glow: false, soft: true }); LIT.lamps.push({ type: 'lamp', x: sx, y: sy, r: r * sc * 3, k: k * 0.35, col: 'cool', glow: false, soft: true }); }
export function beam(x, y, ang, len, spread = 22, o = {}) {
  const [sx, sy, sc] = here(x, y), m = ctx.getTransform(), rot = Math.atan2(m.b, m.a);
  LIT.lamps.push({ type: 'beam', x: sx, y: sy, ang: ang * Math.PI / 180 + rot, len: len * sc, spread: spread * Math.PI / 180, k: o.k ?? 1, col: o.col || 'warm', glow: o.glow ?? true });
}

const SCALE = 3;   // the light map is drawn at 1/3 size and stretched: it is all soft gradients anyway
let L = null, LC = null;
export function applyLight() {
  if (LIT.off) return;
  const w = Math.ceil(W / SCALE), h = Math.ceil(H / SCALE);
  if (!L || L.width !== w || L.height !== h) { L = document.createElement('canvas'); L.width = w; L.height = h; LC = L.getContext('2d'); }
  const c = LC; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
  let nc = LIT.night;
  if (LIT.nk !== 1) { const [r, g, b] = hex2rgb(nc); nc = `rgb(${clamp(r * LIT.nk, 0, 255)},${clamp(g * LIT.nk, 0, 255)},${clamp(b * LIT.nk, 0, 255)})`; }
  if (LIT.flash > 0) nc = mixc(LIT.nk !== 1 ? LIT.night : LIT.night, '#D8E0FF', LIT.flash * 0.85);
  c.fillStyle = nc; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'lighter'; c.scale(1 / SCALE, 1 / SCALE);
  for (const l of LIT.lamps) {
    const [a, b, d] = colOf(l.col), k = l.k;
    if (l.type === 'lamp') {
      const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, Math.max(1, l.r));
      if (l.soft) { g.addColorStop(0, `rgba(${b},${0.8 * k})`); g.addColorStop(0.5, `rgba(${d},${0.45 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); }
      else { g.addColorStop(0, `rgba(${a},${k})`); g.addColorStop(0.35, `rgba(${b},${0.75 * k})`); g.addColorStop(0.75, `rgba(${d},${0.25 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); }
      c.fillStyle = g; c.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    } else {
      c.save(); c.translate(l.x, l.y); c.rotate(l.ang);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, l.len);
      g.addColorStop(0, `rgba(${a},${k})`); g.addColorStop(0.5, `rgba(${b},${0.6 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(0, 0); const n = 12;
      for (let i = 0; i <= n; i++) { const t = -l.spread + 2 * l.spread * i / n; c.lineTo(Math.cos(t) * l.len, Math.sin(t) * l.len); }
      c.closePath(); c.fill();
      const g2 = c.createRadialGradient(0, 0, 0, 0, 0, l.len * 0.12); g2.addColorStop(0, `rgba(${a},${k})`); g2.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g2; c.fillRect(-l.len * 0.12, -l.len * 0.12, l.len * 0.24, l.len * 0.24);
      c.restore();
    }
  }
  ctx.save(); screenT(); ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(L, 0, 0, W, H);
  // the bloom around flames (screen), so a lantern glows instead of only lighting
  ctx.globalCompositeOperation = 'screen';
  for (const l of LIT.lamps) {
    if (!l.glow) continue;
    const r = (l.type === 'lamp' ? l.r : l.len) * 0.26, [a, b] = colOf(l.col);
    const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r); g.addColorStop(0, `rgba(${a},${0.5 * l.k})`); g.addColorStop(0.4, `rgba(${b},${0.18 * l.k})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
  }
  ctx.restore();
}
