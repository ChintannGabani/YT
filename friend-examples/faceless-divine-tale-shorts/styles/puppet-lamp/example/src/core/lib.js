// Divine Tale engine: canvas, palette, math, colour tools, soft shapes, the parallax camera and film grain.
// Every drawing function uses the shared `ctx` (set by main.js, or by board.js for the style sheet).
// W, H = the output frame: 1080x1920 for a Short (the default), 1920x1080 for a long video (setFormat('long')).
// The WORLD is the same in both: the stage is built around the rest framing (WX, WY) = (540, 960), floor GY 1270.
// A long video sees it wider (VIEW.k = 0.85: more set to each side, a little less sky). Screen-space overlays that were
// laid out for the Short (hud cards, the title plate) go through screenM(), which maps Short-screen points onto the frame.
export let W = 1080, H = 1920;
export const FPS = 30, WX = 540, WY = 960;
export const VIEW = { long: false, k: 1, x0: 0, x1: 1080, s: 1 };
export function setFormat(f) {
  const long = f === 'long' || f === '16:9' || f === 'landscape';
  W = long ? 1920 : 1080; H = long ? 1080 : 1920;
  VIEW.long = long; VIEW.k = long ? 0.85 : 1; VIEW.s = long ? 0.6 : 1;
  VIEW.x0 = WX - W / 2 / VIEW.k; VIEW.x1 = WX + W / 2 / VIEW.k;   // the world x range seen at rest
  FORMAT_HOOKS.forEach((h) => h());
}
/** modules that keep canvases of the frame's size register a function here (re-made when the format changes) */
export const FORMAT_HOOKS = [];
/** Short-screen point → this frame (identity for a Short) */
// (a long video: scale 0.6 and 70 px lower, so a card under a Short's festoon lands under the long video's tag)
export function screenM() { const s = VIEW.s; return new DOMMatrix([s, 0, 0, s, W / 2 - WX * s, H / 2 - WY * s + (VIEW.long ? 70 : 0)]); }
export const sx = (x) => W / 2 + (x - WX) * VIEW.s, sy = (y) => H / 2 + (y - WY) * VIEW.s;
/** a card's x: in a long video, `side` (Short points, e.g. 880) puts it beside the action instead of over it */
export const cardX = (x, side) => (VIEW.long && side != null ? side : x);
export let ctx = null;
export function setCtx(c) { ctx = c; }

// The style-sheet palette. Scenes use these plus shades made with shade()/mixc().
export const C = {
  // worlds
  navy: '#0E1A33', wave: '#2B4170', waveHi: '#3C5688', sand: '#D9C49A', sandDark: '#B99E6E', mist: '#8FBFB4',
  sky: '#CFE0E6', skyWarm: '#F1E6CF', storm: '#2A283A', stormHi: '#4B4862', indigo: '#1A1250', violet: '#3C2A8A',
  leaf: '#4F7D44', leafDark: '#2F5530', leafHi: '#7DA65A', rock: '#8C8068', rockDark: '#4E473A', earth: '#B48A5A',
  thatch: '#A27E4B', mud: '#C9A27A', gold: '#F2C14E', goldDeep: '#C9912E', goldPale: '#FBE7A6', marble: '#F0EADB',
  // people
  krishna: '#3F5CB0', pitambar: '#E9BA36', skin: '#B98258', skinLight: '#D7A77B', skinFair: '#E3B385',
  saffron: '#E07B2A', maroon: '#8E2530', red: '#C9452F', white: '#F2EEE4', hair: '#15121A', beard: '#ECEAE4',
  // ui
  ink: '#120F18', text: '#FFFFFF', textDim: 'rgba(255,255,255,0.5)', key: '#F5C04A', tag: '#E8B54B', cream: '#F6E3B4',
};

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
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** smooth 1-D value noise in -1..1 (wind, sway, flicker) */
export function noise(x, seed = 0) {
  const i = Math.floor(x), f = x - i, a = rnd(i + seed * 97.3) * 2 - 1, b = rnd(i + 1 + seed * 97.3) * 2 - 1;
  return lerp(a, b, sm(f));
}
/** a 0/1 blink signal: eyes close for ~0.12 s every 2.5-5 s (different per seed) */
export function blink(t, seed = 0) {
  const per = 2.6 + rnd(seed * 3.1) * 2.4, ph = (t + rnd(seed) * per) % per;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
}

// ---------- colour ----------
export function hex2rgb(h) { if (h[0] !== '#') return [128, 128, 128]; const n = parseInt(h.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export function rgba(h, a) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
export function mixc(a, b, t) { const p = hex2rgb(a), q = hex2rgb(b); return rgb2hex(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)); }
/** k > 0 lightens toward white, k < 0 darkens toward black (k in -1..1) */
export const shade = (h, k) => (k >= 0 ? mixc(h, '#FFFFFF', k) : mixc(h, '#000000', -k));

// ---------- gradients ----------
export function lg(x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(clamp(o), c)); return g; }
export function rg(x, y, r0, r1, stops) { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([o, c]) => g.addColorStop(clamp(o), c)); return g; }

// ---------- primitives ----------
export function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
export function ell(x, y, rx, ry, fill, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); ctx.fillStyle = fill; ctx.fill(); }
export function line(pts, color, w, cap = 'round') {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.stroke();
}
export function poly(pts, fill) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } }
/** a smooth closed curve through the points (Catmull-Rom as Béziers); leaves the path open for fill/stroke */
export function smooth(pts, closed = true, k = 0.5) {
  const n = pts.length, P = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k / 3, p1[1] + (p2[1] - p0[1]) * k / 3, p2[0] - (p3[0] - p1[0]) * k / 3, p2[1] - (p3[1] - p1[1]) * k / 3, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}
/** an irregular rounded blob (foliage, clouds, rocks): n lobes around (x, y) */
export function blobPts(x, y, rx, ry, n = 9, seed = 1, wob = 0.18) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 + (rnd(seed * 13.7 + i) - 0.5) * 2 * wob; pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
  return pts;
}
/** soft radial ellipse (shadows, pools, glows): colour at the centre fading to nothing */
export function softEll(x, y, rx, ry, color, a = 1, inner = 0) {
  if (a <= 0 || rx <= 0 || ry <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.globalAlpha *= a;
  ctx.fillStyle = rg(0, 0, rx * inner, rx, [[0, color], [1, rgba(color, 0)]]);
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
}
/** additive light: a soft glow that brightens whatever is under it */
export function glow(x, y, r, color, a = 0.6) { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(x, y, r, r, color, a); ctx.restore(); }
export function fillAll(color) { ctx.fillStyle = color; ctx.fillRect(-1200, -600, 3480, 3120); }

// ---------- text ----------
export const FONT = { ui: 'Poppins, "Noto Sans", Script, sans-serif' };
export function font(weight, size) { return `${weight} ${size}px ${FONT.ui}`; }

// ---------- camera with parallax ----------
// main.js sets CAM each frame: the world point (fx, fy) the frame is centred on, zoom z, roll r (radians), shake
// (sx, sy) and `base` (the transform before the camera). depth(d, fn) draws fn as a layer at depth d:
//   d = 1 moves with the camera (characters, ground) · d = 0.2-0.6 moves less (sky, far hills: the background)
//   d = 0 is fixed to the screen · d = 1.3-1.5 moves MORE (foreground pieces near the lens). That's the 2.5D parallax.
// A layer at depth d sees the camera's offset from the rest framing (540, 960, zoom 1) scaled by d.
export const CAM = { fx: 540, fy: 960, z: 1, r: 0, sx: 0, sy: 0, ox: 0, oy: 0, base: null };
/** the shot being drawn (main.js sets it): its id, start time and closest zoom (cache.js uses them) */
export const SHOT = { id: '', at: 0, zmax: 1 };
export function camMatrix(d = 1) {
  const z = Math.max(0.05, 1 + (CAM.z - 1) * d) * VIEW.k, m = new DOMMatrix(CAM.base || undefined);
  m.translateSelf(W / 2 + CAM.sx * d + (CAM.ox || 0), H / 2 + CAM.sy * d + (CAM.oy || 0));   // ox, oy: a split screen's half
  if (CAM.r) m.rotateSelf(CAM.r * d * 180 / Math.PI);
  m.scaleSelf(z, z);
  m.translateSelf(-(WX + (CAM.fx - WX) * d), -(WY + (CAM.fy - WY) * d));
  return m;
}
export function depth(d, fn) { ctx.save(); ctx.setTransform(camMatrix(d)); fn(); ctx.restore(); }
/** draw fn on the screen itself, in Short-screen points (cards that must stay put while the set moves; mapped for a long video) */
export function hud(fn) { ctx.save(); ctx.setTransform(screenM()); fn(); ctx.restore(); }
/** where world point (x, y) on layer d lands on the screen */
export function toScreen(x, y, d = 1) { const p = camMatrix(d).transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; }

// ---------- film grain (painterly texture over everything) ----------
let grainCv = null;
export function grain(t, a = 0.06) {
  if (a <= 0) return;
  if (!grainCv) {
    grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 256;
    const g = grainCv.getContext('2d'), im = g.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (rnd(i * 0.37 + 11) - 0.5) * 160; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'overlay';
  const f = Math.floor(t * 24), ox = Math.floor(rnd(f) * 256), oy = Math.floor(rnd(f + 7) * 256);
  ctx.fillStyle = ctx.createPattern(grainCv, 'repeat'); ctx.translate(-ox, -oy); ctx.fillRect(0, 0, W + 256, H + 256);
  ctx.restore();
}
