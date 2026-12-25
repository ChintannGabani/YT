// Kaagaz Lantern engine: canvas size, math, colour, the parallax camera, film grain.
// Two formats (script.json "format"): "short" = 1080x1920 (9:16) at 30 fps · "long" = 1920x1080 (16:9) at 24 fps.
// W, H are the LOGICAL size every drawing uses (world and screen units). PX scales it to the canvas's real pixels
// (1 = full size; 0.6667 = 720p for a long video on Claude web). Screen-space drawing uses screenT(), never
// setTransform(1, 0, 0, 1, 0, 0), so it works at any PX.
export let W = 1080, H = 1920, FPS = 30, PX = 1, FORMAT = 'short';
export function setFormat(fmt, px = 1) {
  FORMAT = fmt === 'long' ? 'long' : 'short';
  [W, H, FPS] = FORMAT === 'long' ? [1920, 1080, 24] : [1080, 1920, 30];
  PX = px || 1;
}
export const isLong = () => FORMAT === 'long';
export let ctx = null;
export function setCtx(c) { ctx = c; }
/** screen coordinates (0..W, 0..H) whatever PX is */
export function screenT(c = ctx) { c.setTransform(PX, 0, 0, PX, 0, 0); }

// ---------- math ----------
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / ((b - a) || 1e-6));
export const eo = (t) => 1 - Math.pow(1 - t, 3);
export const ei = (t) => t * t * t;
export const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const eob = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const sm = (t) => t * t * (3 - 2 * t);
export const rad = (d) => d * Math.PI / 180;
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** smooth 1-D value noise in -1..1 (wind, sway, flicker, handheld) */
export function noise(x, seed = 0) {
  const i = Math.floor(x), f = x - i, a = rnd(i + seed * 97.3) * 2 - 1, b = rnd(i + 1 + seed * 97.3) * 2 - 1;
  return lerp(a, b, sm(f));
}
export const fbm = (x, seed = 0) => noise(x, seed) * 0.6 + noise(x * 2.3, seed + 1) * 0.3 + noise(x * 5.1, seed + 2) * 0.1;
/** 0..1 blink: eyes close for ~0.13 s every 2.4-5 s (different per seed) */
export function blink(t, seed = 0) {
  const per = 2.4 + rnd(seed * 3.1) * 2.6, ph = (t + rnd(seed) * per) % per;
  return ph < 0.13 ? Math.sin((ph / 0.13) * Math.PI) : 0;
}
/** 0..1 mouth opening while talking (syllable-like) */
export const mouth = (t, seed = 0) => clamp(0.15 + 0.55 * Math.abs(noise(t * 9, seed)) + 0.3 * Math.abs(noise(t * 17, seed + 3)));

// ---------- colour ----------
export function hex2rgb(h) { if (h[0] !== '#') return [128, 128, 128]; const n = parseInt(h.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
export function mixc(a, b, t) { const p = hex2rgb(a), q = hex2rgb(b); return rgb2hex(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)); }
/** k > 0 lightens toward white, k < 0 darkens toward black (k in -1..1) */
export const shade = (h, k) => (k >= 0 ? mixc(h, '#FFFFFF', k) : mixc(h, '#000000', -k));

// ---------- gradients + soft shapes ----------
export function lg(x0, y0, x1, y1, stops, c = ctx) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(clamp(o), col)); return g; }
export function rg(x, y, r0, r1, stops, c = ctx) { const g = c.createRadialGradient(x, y, Math.max(0, r0), x, y, Math.max(1e-3, r1)); stops.forEach(([o, col]) => g.addColorStop(clamp(o), col)); return g; }
/** soft radial ellipse (shadows, pools, glows): colour at the centre fading to nothing */
export function softEll(x, y, rx, ry, color, a = 1, inner = 0) {
  if (a <= 0 || rx <= 0 || ry <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.globalAlpha *= a;
  ctx.fillStyle = rg(0, 0, rx * inner, rx, [[0, color], [1, rgba(color, 0)]]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}

// ---------- paths (Path2D: one outline, used for fill, shadow, texture and edge) ----------
/** smooth closed (or open) path through points (Catmull-Rom → Bézier) */
export function smooth(pts, closed = true, p = new Path2D()) {
  const n = pts.length; if (n < 2) return p;
  const P = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    p.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) p.closePath();
  return p;
}
export function poly(pts, p = new Path2D()) { p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; }
/** a jagged hand-cut edge: points along a polygon with small random wobble (the scissors) */
export function cut(pts, seed = 1, amp = 2.5, step = 18) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([lerp(a[0], b[0], t) + (rnd(seed + i * 31 + k) - 0.5) * amp, lerp(a[1], b[1], t) + (rnd(seed + i * 17 + k * 3) - 0.5) * amp]); }
  }
  return out;
}
/** ellipse outline points (rot in radians) */
export const ellPts = (x, y, rx, ry, rot = 0, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(rot), s = Math.sin(rot); return [x + Math.cos(a) * rx * c - Math.sin(a) * ry * s, y + Math.cos(a) * rx * s + Math.sin(a) * ry * c]; });
/** a tapered limb a→b as a closed outline (half-widths w0 at a, w1 at b), round ends */
export function limb(a, b, w0, w1, n = 8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, ang = Math.atan2(dy, dx);
  const pts = [[a[0] + nx * w0, a[1] + ny * w0], [b[0] + nx * w1, b[1] + ny * w1]];
  for (let i = 1; i < n; i++) { const t = ang + Math.PI / 2 - i / n * Math.PI; pts.push([b[0] + Math.cos(t) * w1, b[1] + Math.sin(t) * w1]); }
  pts.push([b[0] - nx * w1, b[1] - ny * w1], [a[0] - nx * w0, a[1] - ny * w0]);
  for (let i = 1; i < n; i++) { const t = ang - Math.PI / 2 - i / n * Math.PI; pts.push([a[0] + Math.cos(t) * w0, a[1] + Math.sin(t) * w0]); }
  return pts;
}
/** point at angle (degrees; 0 = straight down, 90 = right) and length L from p */
export const go = (p, ang, L) => [p[0] + Math.sin(rad(ang)) * L, p[1] + Math.cos(rad(ang)) * L];

// ---------- camera with parallax ----------
// main.js sets CAM each frame: the world point (fx, fy) at the frame's centre, zoom z, roll r (radians), shake (sx, sy).
// depth(d, fn) draws fn as a layer at depth d: 1 moves with the camera (people, ground) · 0.2-0.6 moves less (sky, far
// hills) · 0 is fixed to the screen · 1.2-1.5 moves MORE (things near the lens). A layer at depth d sees the camera's
// offset from the rest framing (W/2, H/2, zoom 1) scaled by d. That's the 2.5D parallax.
export const CAM = { fx: 540, fy: 960, z: 1, r: 0, sx: 0, sy: 0 };
/** the shot being drawn (main.js sets it): id, start time, closest zoom, local time (cache.js and light.js use them) */
export const SHOT = { id: '', at: 0, zmax: 1, t: 0, lt: 0 };
export function camMatrix(d = 1) {
  const z = Math.max(0.05, 1 + (CAM.z - 1) * d), m = new DOMMatrix([PX, 0, 0, PX, 0, 0]);
  m.translateSelf(W / 2 + CAM.sx * d, H / 2 + CAM.sy * d);
  if (CAM.r) m.rotateSelf(CAM.r * d * 180 / Math.PI);
  m.scaleSelf(z, z);
  m.translateSelf(-(W / 2 + (CAM.fx - W / 2) * d), -(H / 2 + (CAM.fy - H / 2) * d));
  return m;
}
export function depth(d, fn) { ctx.save(); ctx.setTransform(camMatrix(d)); const r = fn(); ctx.restore(); return r; }
/** where world point (x, y) on layer d lands on the screen (logical units) */
export function toScreen(x, y, d = 1) { const p = camMatrix(d).transformPoint(new DOMPoint(x, y)); return [p.x / PX, p.y / PX]; }
/** the current transform's point (x, y) in screen units, and its scale (light.js uses it) */
export function here(x, y) { const m = ctx.getTransform(), p = m.transformPoint(new DOMPoint(x, y)); return [p.x / PX, p.y / PX, Math.hypot(m.a, m.b) / PX]; }

// ---------- soft layers (no ctx.filter: blur filters cost ~0.5 s a draw in software rendering) ----------
// soft(fn, down) draws fn at 1/down of the screen's resolution and stretches it back: an out-of-focus layer (grass
// near the lens, a shadow) for almost nothing. o.black: the layer becomes a black silhouette (shadows); o.alpha.
const SOFTS = []; let softDepth = 0;
export function soft(fn, down = 4, o = {}) {
  const c = ctx, w = Math.ceil(c.canvas.width / down), h = Math.ceil(c.canvas.height / down);
  const S = SOFTS[softDepth] ||= document.createElement('canvas');
  if (S.width !== w || S.height !== h) { S.width = w; S.height = h; }
  const g = S.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, w, h);
  const m = c.getTransform(); g.setTransform(m.a / down, m.b / down, m.c / down, m.d / down, m.e / down, m.f / down);
  setCtx(g); softDepth++;
  try { fn(); } finally { setCtx(c); softDepth--; }
  if (o.black) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.globalAlpha = 1; g.fillStyle = o.black === true ? '#000' : o.black; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = o.alpha ?? 1; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(S, 0, 0, c.canvas.width, c.canvas.height); c.restore();
}

// ---------- film grain ----------
let grainCv = null;
export function grain(t, a = 0.06) {
  if (a <= 0) return;
  if (!grainCv) {
    grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 256;
    const g = grainCv.getContext('2d'), im = g.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (rnd(i * 0.37 + 11) - 0.5) * 170; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  }
  ctx.save(); screenT(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
  const f = Math.floor(t * 12), ox = Math.floor(rnd(f) * 256), oy = Math.floor(rnd(f + 7) * 256);
  ctx.fillStyle = ctx.createPattern(grainCv, 'repeat'); ctx.translate(-ox, -oy); ctx.fillRect(0, 0, W + 256, H + 256);
  ctx.restore();
}
