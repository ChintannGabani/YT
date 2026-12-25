// Sets: deep, layered scenes for the camera to travel through, and the tools for depth.
//
//   Depth tools
//     fore(fn, o)          draw fn as a FOREGROUND layer, nearer than the stage: it moves more than the puppets when the
//                          camera moves (depth o.d 1.4) and is soft (o.blur 3, in half-size pixels). Pieces at the
//                          frame's edges and bottom: pillars, plants, lamps, bells, clouds.
//     shadowOf(fn, o)      a puppet's big soft shadow on the cloth, for a looming presence (draw right after the
//                          background): o.scale 1.6, o.blur 10, o.a 0.4, o.at [x, y] the point it grows from, o.dx/dy
//     ghost(fn, o)         a see-through, glowing figure (a spirit, a vision, a disguise fading): o.a 0.55, o.glow
//     haze(y, o)           lamp-lit haze thickest at y (the horizon): pales whatever was drawn before it (o.a, o.h, o.d)
//     motes(t, o)          dust floating in the lamp light (o.n, o.col, o.d)
//   Pieces: mountains(y, t, o) · banyan(x, y, s, t, o) · lampPost(x, y, s, t) · farTemple(x, y, s, o) · cloudBank(y, t, o)
//           fg pieces for fore(): fgPillars · fgBells · fgLamps · fgPlants · fgClouds · fgCurtains · fgReeds · fgRocks
//   Scenes: each fills the frame (screen, far layers, haze, floor, near set) and RETURNS front(): call it after the
//     puppets to add the foreground. A whole shot:
//       const front = Sets.ashram(t, { mood: 'dusk' });  puppet(...);  front();  St.toran(t);
//     templeNight · ashram · heaven · palaceHall · forest · riverbank · kailash   (options in each function's comment)
//     o.behind(): drawn right after the screen, behind everything (a shadowOf(), a sun's path); templeNight's o.mid():
//     drawn after the temple, before the lingam
import { ctx, setCtx, W, H, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, softEll, lg, CAM, SHOT, camMatrix, depth, toScreen, VIEW, WX } from './lib.js';
import { leather, glowFill, holes, inkLine, band, pleats, dotField, holeRosette, holeLine, pin, ellPts, strip, LIGHT, INK } from './leather.js';
import { flame } from './puppet.js';
import * as St from './stage.js';
import { dust, godRays } from './fx.js';
import { cached } from './cache.js';
import { LIT } from './light.js';
import { palm, waves, yagna } from './pieces.js';
import { bed, isNight } from './sound.js';
export * from './places.js';   // village, courtyard, wedding, cityFire; house, tulsiChaura, peepal, mandap, rangoli
export * from './pieces.js';
export * from './puranic.js';   // Purana and epic places, visions, colour crowds, split screen, fog, the curtain (2026-12-22)

export const GY = 1270;

// ───────────── depth tools ─────────────
let FA = null, FB = null;
const mk = () => { const c = document.createElement('canvas'); c.width = W / 2; c.height = H / 2; return c; };
/** draw fn on the half-size buffer A through the camera at depth d; returns A's context */
function offDraw(fn, d) {
  if (!FA) { FA = mk(); FB = mk(); }
  const g = FA.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.shadowBlur = 0; g.shadowColor = 'transparent';
  g.clearRect(0, 0, W / 2, H / 2);
  const keep = ctx, base = CAM.base, light = { ...LIGHT }; CAM.base = new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]);
  setCtx(g); g.setTransform(camMatrix(d));
  LIT.depth++;   // shadows, ghosts and soft foregrounds: no halo, shadow or rods inside them
  try { fn(); } finally { LIT.depth--; setCtx(keep); CAM.base = base; Object.assign(LIGHT, light); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  return g;
}
/** buffer A blurred into buffer B */
function blurred(px) {
  const g = FB.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, W / 2, H / 2); g.filter = px > 0 ? `blur(${px}px)` : 'none'; g.drawImage(FA, 0, 0); g.filter = 'none';
  return FB;
}
function paste(c, a = 1, op = 'source-over', k = 1, px = W / 2, py = H / 2) {
  ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix()); ctx.globalAlpha = a; ctx.globalCompositeOperation = op;
  if (k !== 1) { ctx.translate(px, py); ctx.scale(k, k); ctx.translate(-px, -py); }
  ctx.drawImage(c, 0, 0, W, H); ctx.restore();
}
export function fore(fn, o = {}) { offDraw(fn, o.d ?? 1.4); paste(blurred(o.blur ?? 3), o.alpha ?? 1); }
export function shadowOf(fn, o = {}) {
  const g = offDraw(fn, o.d ?? 1);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = o.col || '#160802'; g.fillRect(0, 0, W / 2, H / 2); g.globalCompositeOperation = 'source-over';
  const [px, py] = o.at ? toScreen(o.at[0], o.at[1], o.d ?? 1) : [W / 2, H * 0.7];
  paste(blurred(o.blur ?? 10), o.a ?? 0.4, 'multiply', o.scale ?? 1.6, px + (o.dx ?? 0), py + (o.dy ?? 0));
}
export function ghost(fn, o = {}) {
  offDraw(fn, o.d ?? 1);
  const a = o.a ?? 0.55;
  paste(blurred(o.blur ?? 1), a, o.op || 'source-over');
  if (o.glow !== 0) paste(blurred(o.glowBlur ?? 9), a * (o.glow ?? 0.7), 'screen');
}
export function haze(y, o = {}) {
  const M = St.SCREEN.mood, col = o.col || mixc(M.mid, M.hot, 0.55), a = o.a ?? 0.32, h = o.h ?? 460;
  depth(o.d ?? 0.6, () => {
    ctx.fillStyle = lg(0, y - h, 0, y + h * 0.5, [[0, rgba(col, 0)], [0.66, rgba(col, a)], [1, rgba(col, a * 0.5)]]);
    ctx.fillRect(-1000, y - h, W + 2000, h * 1.5);
  });
}
export function motes(t, o = {}) {
  depth(o.d ?? 0.95, () => dust(t, { n: o.n ?? 22, x0: -300, x1: W + 300, y0: o.y0 ?? 300, y1: o.y1 ?? 1300, size: o.size ?? 2.6, a: o.a ?? 0.5, rise: o.rise ?? 9, color: o.col || '#FFE9B8', seed: o.seed ?? 5 }));
}

// ───────────── far pieces ─────────────
/** three ranges far → near, each at its own depth, haze between. y = the foot of the nearest range.
 *  o: { col, snow (white caps on the far range), seed, peak (a big centre peak: Kailash), haze } */
export function mountains(y, t = 0, o = {}) {
  const M = St.SCREEN.mood, base = o.col || '#6A5A7A', sd = o.seed ?? 1;
  const R = [
    { d: 0.2, top: y - 760, h: 380, n: 7, col: mixc(base, M.hot, 0.42), snow: o.snow, s: sd * 3 },
    { d: 0.38, top: y - 520, h: 300, n: 10, col: mixc(base, M.hot, 0.2), snow: o.snow && o.snowMid, s: sd * 7 },
    { d: 0.6, top: y - 260, h: 210, n: 14, col: shade(base, -0.08), s: sd * 11 },
  ];
  R.forEach((r, ri) => {
    depth(r.d, () => cached(`mtn|${ri}|${y}|${r.col}|${r.s}|${!!r.snow}`, [-1130, r.top - 80, W + 1130, y + 520], () => {
      const X0 = -1100, X1 = W + 1100, pts = [[X1, y + 500], [X0, y + 500]], peaks = [];
      const xs = Array.from({ length: r.n + 1 }, (_, i) => X0 + (i / r.n) * (X1 - X0) + (rnd(r.s + i) - 0.5) * 80);
      for (let i = 0; i <= r.n; i++) {
        const x = xs[i];
        const hgt = r.h * (0.45 + 0.55 * rnd(r.s * 2 + i));
        const py = r.top + r.h - hgt;
        pts.push([x - 40, py + 34 + rnd(i * 3 + r.s) * 20], [x, py], [x + 30, py + 26]);
        peaks.push([x, py]);
        if (i < r.n) pts.push([x + (X1 - X0) / r.n / 2, r.top + r.h * (0.75 + rnd(r.s + i * 5) * 0.2)]);
      }
      const ridge = pts.slice(2);                                    // glow only along the ridge (a glow on the whole range is slow)
      glowFill([[...ridge, ...ridge.slice().reverse().map(([x, y]) => [x, y + 60])]], { glow: 0.5, poly: true });
      leather(pts, { col: r.col, poly: true, holes: 34, glow: 0, alpha: 0.97, tex: ri < 2 ? 0 : 1, deco: (I, B) => {
        for (const [px, py] of peaks) {
          for (let k = -2; k <= 2; k++) inkLine([[px + k * 8, py + 20], [px + k * 60, py + 260]], 2.4, rgba(INK, 0.28));
          if (r.snow) leather([[px - 70, py + 80], [px, py - 2], [px + 60, py + 70], [px + 30, py + 56], [px + 4, py + 84], [px - 26, py + 60]], { col: '#F2EEE4', poly: true, edge: 3, holes: 0, glow: 0.6 });
        }
        dotField(B, 52, { col: rgba(INK, 0.16), r: 3 });
      } });
    }));
    if (ri === 0 && o.peak) depth(0.24, () => massif(o.peakX ?? WX, r.top + r.h + 150, 1.15, r.col));
    if (o.haze !== false) haze(r.top + r.h + 40, { d: r.d + 0.06, a: 0.26, h: 330 });
  });
}
/** the great snow peak (Kailash): a broad rounded pyramid with bands of snow, standing on y */
export function massif(x, y, s = 1, col = '#B8BCD0') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const P = [[-560, 0], [-430, -170], [-330, -330], [-220, -500], [-120, -640], [0, -700], [120, -640], [220, -500], [330, -330], [430, -170], [560, 0]];
  leather(P, { col, holes: 30, glow: 0.8, per: 6, deco: (I, B) => {
    leather([[-230, -490], [-130, -630], [0, -692], [130, -630], [230, -490], [160, -470], [100, -520], [40, -470], [-30, -530], [-100, -470], [-170, -500]], { col: '#F4F1EA', edge: 3, holes: 0, glow: 0.6 });
    for (let k = 0; k < 4; k++) { const yy = -400 + k * 80, w = 280 + k * 70; inkLine([[-w, yy], [-w * 0.4, yy - 14], [0, yy - 6], [w * 0.4, yy - 14], [w, yy]], 6 - k, rgba('#F4F1EA', 0.7 - k * 0.12)); }
    inkLine([[0, -690], [0, -60]], 3, rgba(INK, 0.35));
    for (let k = -3; k <= 3; k++) if (k) inkLine([[k * 30, -640], [k * 150, -20]], 2.4, rgba(INK, 0.25));
  } });
  ctx.restore();
}
/** a far temple (a silhouette in the haze) standing on y: a porch with a stepped roof and a curved tower */
export function farTemple(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(o.flip ? -s : s, s);
  const col = o.col || mixc('#7A4A3A', St.SCREEN.mood.mid, 0.3), dk = o.dark ?? 0.25, tone = shade(col, 0.1);
  cached(`far|${col}|${dk}`, [-300, -720, 280, 30], () => {
  leather([[-270, 0], [250, 0], [232, -40], [-252, -40]], { col: shade(col, -0.1), poly: true, holes: 18, dark: dk });
  leather([[-250, -40], [-70, -40], [-70, -150], [-250, -150]], { col, poly: true, holes: 12, dark: dk, deco: () => { for (let i = 0; i < 4; i++) inkLine([[-230 + i * 50, -50], [-230 + i * 50, -140]], 5, rgba(INK, 0.5)); } });
  leather([[-272, -150], [-48, -150], [-90, -205], [-120, -255], [-160, -285], [-200, -255], [-230, -205]], { col: tone, holes: 10, dark: dk, deco: (I, B) => { band(B, -175, 12, { fillIn: shade(col, -0.1) }); band(B, -225, 10, { fillIn: shade(col, -0.1) }); } });
  leather([[-112, -40], [112, -40], [114, -200], [104, -330], [80, -440], [44, -515], [0, -535], [-44, -515], [-80, -440], [-104, -330], [-114, -200]], { col, holes: 20, dark: dk, deco: (I, B) => {
    for (let i = 0; i < 10; i++) band(B, -70 - i * 46, 10, { fillIn: i % 2 ? tone : shade(col, -0.12), zig: i % 3 === 0 });
    inkLine([[0, -50], [0, -520]], 3, rgba(INK, 0.5));
  } });
  leather(ellPts(0, -548, 50, 18, 20), { col: '#B9862E', holes: 0, dark: dk, deco: () => { for (let i = -4; i <= 4; i++) inkLine([[i * 10, -562], [i * 10, -534]], 2, rgba(INK, 0.5)); } });
  leather([[-14, -566], [14, -566], [8, -600], [0, -612], [-8, -600]], { col: '#C99A3E', holes: 0, edge: 3, dark: dk });
  inkLine([[0, -606], [0, -690]], 4, '#2A1408');
  });
  leather([[2, -690], [64, -676 + noise((o.t || 0) * 1.4, 9) * 8], [2, -652]], { col: '#C8452E', holes: 0, edge: 3, dark: dk * 0.5 });
  ctx.restore();
}
/** a lamp pillar (deepastambha): tiers of little lamps on a tall post */
export function lampPost(x, y, s = 1, t = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const col = o.col || '#6E5A48';
  leather([[-60, 0], [60, 0], [44, -50], [-44, -50]], { col: shade(col, -0.1), poly: true, holes: 10 });
  leather([[-22, -50], [22, -50], [16, -560], [-16, -560]], { col, poly: true, holes: 14, deco: (I, B) => { for (let i = 0; i < 6; i++) band(B, -120 - i * 80, 10, { fillIn: shade(col, 0.15) }); } });
  for (let i = 0; i < 6; i++) {
    const yy = -110 - i * 80, w = 74 - i * 7;
    leather([[-w, yy], [w, yy], [w - 10, yy + 14], [-w + 10, yy + 14]], { col: '#8A6A4A', poly: true, edge: 3, holes: 0, glow: 0.4 });
    for (const sx of [-1, 1]) flame(sx * (w - 8), yy - 2, 0.55, t, i * 2 + (sx > 0 ? 1 : 0) + 20);
  }
  flame(0, -566, 0.8, t, 31);
  ctx.restore();
}
/** a bank of leather clouds across the whole width at y, drifting right (o.col, o.dark, o.seed, o.scale, o.speed, o.alpha) */
export function cloudBank(y, t = 0, o = {}) {
  const col = o.col || '#F2E2BC', s = o.scale ?? 1, sp = o.speed ?? 6, sd = o.seed || 0;
  const C = [[-210, 40], [-230, -10], [-170, -70], [-90, -80], [-40, -130], [50, -126], [110, -70], [190, -60], [230, 0], [200, 44]];
  const at = (i) => [-1260 + i * 360 - sd * 40, y + Math.sin(i * 1.9 + sd) * 40 * s, s * (1 + rnd(i + sd) * 0.4)];
  ctx.save(); ctx.translate((t - SHOT.at) * sp, 0);                // the whole bank drifts (drawn once a shot, cached)
  cached(`bank|${y}|${col}|${s}|${sd}|${o.dark ?? 0.05}|${o.alpha ?? 0.97}`, [-1600, y - 260 * s, W + 1600, y + 140 * s], () => {
    glowFill(Array.from({ length: 11 }, (_, i) => { const [x, yy, sx] = at(i); return C.map(([px, py]) => [x + px * sx, yy + py * s]); }), { glow: 0.9 });
    for (let i = 0; i < 11; i++) {
      const [x, yy, sx] = at(i);
      ctx.save(); ctx.translate(x, yy); ctx.scale(sx, s);
      leather(C, { col, holes: 18, dark: o.dark ?? 0.05, alpha: o.alpha ?? 0.97, glow: 0, deco: () => {
        for (let k = 0; k < 4; k++) { ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-130 + k * 80, 8, 30, Math.PI, TAU); ctx.stroke(); }
      } });
      ctx.restore();
    }
  });
  ctx.restore();
}

// ───────────── the banyan ─────────────
function leafPath(x, y, len, w, a) {
  const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  const p = [P(0, 0), P(len * 0.3, -w), P(len * 0.75, -w * 0.7), P(len, 0), P(len * 0.75, w * 0.7), P(len * 0.3, w)];
  ctx.beginPath(); ctx.moveTo(...p[0]); ctx.bezierCurveTo(...p[1], ...p[2], ...p[3]); ctx.bezierCurveTo(...p[4], ...p[5], ...p[0]); ctx.closePath();
}
/** a huge banyan standing on y: buttress roots, hanging roots, a canopy that fills the top of the frame.
 *  o: { col (leaves), dark, roots (hanging roots, 9) } */
export function banyan(x, y, s = 1, t = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(noise(t * 0.45, 22) * 0.006);
  cached(`banyan|${o.col}|${o.dark || 0}|${o.roots ?? 9}`, [-1010, -1450, 1010, 40], (tc) => banyanBody(tc, o));
  ctx.restore();
}
function banyanBody(t, o) {
  const bark = '#5A3A22', lc = o.col || '#4C7A34', dk = o.dark || 0;
  const sway = (i) => noise(t * 0.45 + i * 0.7, 21) * 8;
  // limbs (behind the trunk) reaching up into the canopy
  for (const [bx, by, ex, ey, w0, w1] of [[-60, -480, -520, -930, 70, 34], [50, -500, 480, -960, 70, 34], [0, -560, -120, -1080, 60, 30], [20, -560, 200, -1100, 56, 28]])
    leather(strip([[bx, by], [(bx + ex) / 2 + (ex - bx) * 0.08, (by + ey) / 2 - 40], [ex, ey]], w0, w1, 8), { col: shade(bark, -0.05), holes: 12, edge: 5, dark: dk, deco: (I, B) => inkLine([[bx, by], [ex, ey]], 2.4, rgba(INK, 0.4)) });
  // the trunk with buttress roots
  leather([[-320, 0], [-190, -30], [-125, -110], [-100, -300], [-98, -470], [-74, -640], [74, -640], [100, -470], [104, -300], [128, -110], [196, -30], [330, 0]],
    { col: bark, holes: 20, dark: dk, deco: () => { for (let i = 0; i < 9; i++) inkLine([[-100 + i * 25, -10], [-90 + i * 22 + Math.sin(i * 1.3) * 18, -420 - rnd(i) * 180]], 2.6, rgba(INK, 0.45)); holeRosette(10, -330, 16, 8, 2.4); } });
  // hanging roots, from inside the canopy down
  for (let i = 0; i < (o.roots ?? 9); i++) {
    const rx = -600 + i * 150 + rnd(i * 3) * 50, top = -900, len = 300 + rnd(i * 7) * 560, sw = sway(i) * 1.5;
    if (Math.abs(rx) < 170) continue;
    leather(strip([[rx, top], [rx + sw * 0.5, top + len * 0.5], [rx + sw, top + len]], 15, 7, 6), { col: shade(bark, 0.12), edge: 3, holes: 0, glow: 0.5, dark: dk });
  }
  // the canopy: an umbrella of rounded leaf masses with scalloped edges, leaves inked in, loose leaves round the rim
  const blobs = [[-560, -880, 230, 140], [-300, -930, 260, 160], [0, -960, 280, 160], [300, -940, 260, 160], [570, -880, 230, 140],
    [-430, -1090, 250, 150], [-140, -1150, 270, 150], [170, -1150, 270, 150], [450, -1080, 240, 140], [10, -1290, 250, 120], [-300, -1260, 200, 110], [320, -1250, 200, 110]];
  const scal = (bx, by, rx, ry, i) => Array.from({ length: 44 }, (_, k) => { const a = k / 44 * TAU, r = 1 + Math.abs(Math.sin(a * 5.5 + i)) * 0.1; return [bx + Math.cos(a) * rx * r, by + Math.sin(a) * ry * r]; });
  glowFill(blobs.map(([bx, by, rx, ry], i) => scal(bx + sway(i), by, rx, ry, i)), { glow: 0.8, per: 5 });
  blobs.forEach(([bx, by, rx, ry], i) => {
    bx += sway(i); const c = mixc(lc, i >= 5 ? '#5E8C3C' : '#2F5530', i >= 5 ? 0.35 : 0.45);
    leather(scal(bx, by, rx, ry, i), { col: c, holes: 0, glow: 0, dark: dk, per: 5, tex: 0, deco: () => {
      for (let k = 0; k < 15; k++) {
        const lx = bx + (rnd(k * 3.1 + i * 17) - 0.5) * rx * 1.7, ly = by + (rnd(k * 5.3 + i * 11) - 0.5) * ry * 1.6, a = rnd(k + i * 7) * TAU;
        leafPath(lx, ly, 48, 17, a); ctx.fillStyle = rgba(rnd(k * 9 + i) > 0.5 ? '#9CC46A' : '#1E3A18', 0.34); ctx.fill(); ctx.strokeStyle = rgba(INK, 0.55); ctx.lineWidth = 2; ctx.stroke();
        inkLine([[lx, ly], [lx + Math.cos(a) * 40, ly + Math.sin(a) * 40]], 1.4, rgba(INK, 0.4));
      }
    } });
  });
  for (let k = 0; k < 90; k++) {                                       // loose leaves round the rim
    const [bx, by, rx, ry] = blobs[k % blobs.length], a = rnd(k * 1.7) * TAU, lx = bx + Math.cos(a) * rx * 1.02 + sway(k % 5), ly = by + Math.sin(a) * ry * 1.02;
    if (k % blobs.length >= 5 && Math.sin(a) > 0.2) continue;          // the upper masses' lower rims are hidden anyway
    leafPath(lx, ly, 62, 21, a + (rnd(k) - 0.5)); ctx.fillStyle = INK; ctx.fill();
    leafPath(lx + Math.cos(a) * 4, ly + Math.sin(a) * 4, 54, 16, a + (rnd(k) - 0.5)); ctx.fillStyle = shade(lc, (rnd(k * 3) - 0.5) * 0.3 - dk * 0.45); ctx.fill();
  }
  holes(Array.from({ length: 34 }, (_, i) => [-680 + rnd(i * 7.7) * 1360, -1320 + rnd(i * 4.4) * 480]), 3.2, dk);
}

// ───────────── foreground pieces (draw them inside fore()) ─────────────
/** carved stone pillars at the frame's edges (o.x: their centres, default just inside both edges) */
export function fgPillars(o = {}) {
  const col = o.col || '#5A4232';
  for (const x of o.x || [VIEW.x0 - 80, VIEW.x1 + 80]) {   // the frame's edges (wider in a long video)
    ctx.save(); ctx.translate(x, 0);
    leather([[-95, -500], [95, -500], [95, 2500], [-95, 2500]], { col, poly: true, holes: 30, dark: o.dark ?? 0.55, glow: 0.8, deco: (I, B) => {
      for (const y of [260, 330, 900, 980, 1560]) band(B, y, 40, { fillIn: shade(col, 0.15), dots: '#2A1408', zig: y % 2 === 0 });
      pleats({ ...B, y0: 380, y1: 860 }, 34, { w: 3 }); holeRosette(0, 1250, 30, 12, 3.4); holeRosette(0, 620, 22, 10, 3);
    } });
    leather([[-140, 120], [140, 120], [105, 200], [-105, 200]], { col: shade(col, 0.1), poly: true, holes: 12, dark: o.dark ?? 0.55 });
    ctx.restore();
  }
}
/** temple bells hanging on chains from the top, swinging */
export function fgBells(t, o = {}) {
  for (const [x, len, s] of o.at || [[230, 420, 1.1], [880, 300, 0.9]]) {
    ctx.save(); ctx.translate(x, -60); ctx.rotate(noise(t * 0.7 + x, 4) * 0.07);
    for (let y = 0; y < len; y += 26) leather(ellPts(0, y + 13, 7, 14, 10), { col: '#B9862E', edge: 3, holes: 0, glow: 0.4 });
    ctx.translate(0, len); ctx.scale(s, s);
    leather([[-20, 0], [20, 0], [34, 40], [52, 130], [70, 150], [-70, 150], [-52, 130], [-34, 40]], { col: '#C99A3E', holes: 12, glow: 1, deco: (I, B) => { band(B, 110, 16, { fillIn: '#8E5A1E', dots: '#F2C870' }); } });
    leather(ellPts(0, 162, 16, 16, 12), { col: '#8E5A1E', edge: 3, holes: 0 });
    ctx.restore();
  }
}
/** a row of big oil lamps along the bottom edge (o.n, o.y, o.s) */
export function fgLamps(t, o = {}) {
  const n = o.n ?? 4, y = o.y ?? 1880, s = o.s ?? 1.9;
  for (let i = 0; i < n; i++) {
    const x = lerp(o.x0 ?? VIEW.x0 + 60, o.x1 ?? VIEW.x1 - 60, n === 1 ? 0.5 : i / (n - 1));
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -30, 120, 90, '#FFB650', 0.35 + noise(t * 5 + i, 3) * 0.08); ctx.restore();
    leather([[-50, 0], [50, 0], [30, 30], [-30, 30]], { col: '#9A5426', edge: 4, holes: 8 });
    flame(0, -2, 1.1, t, 40 + i);
    ctx.restore();
  }
}
/** big leaves, ferns and grass rising from the bottom corners, swaying (o.side: 'both' | 'left' | 'right', o.col) */
export function fgPlants(t, o = {}) {
  const col = o.col || '#355A28', sides = o.side === 'left' ? [-1] : o.side === 'right' ? [1] : [-1, 1];
  for (const sd of sides) {
    const bx = sd < 0 ? VIEW.x0 + 60 : VIEW.x1 - 60;
    for (let i = 0; i < 6; i++) {                                    // long leaves
      const a = (sd < 0 ? -0.15 : 0.15) * (i - 2.5) - sd * 0.25 + noise(t * 0.6 + i + sd, 6) * 0.06, len = 420 + rnd(i * 5 + sd) * 360;
      ctx.save(); ctx.translate(bx + sd * (rnd(i * 3) * 160 - 60), 2150); ctx.rotate(a);
      const pts = [[0, 0], [-46, -len * 0.35], [-40, -len * 0.7], [0, -len], [40, -len * 0.7], [46, -len * 0.35]];
      leather(pts, { col: shade(col, (rnd(i) - 0.5) * 0.2), holes: 14, glow: 0.8, dark: 0.35, deco: () => { inkLine([[0, -10], [0, -len + 30]], 3, rgba(INK, 0.6)); for (let k = 1; k < 9; k++) { const yy = -len * k / 10; inkLine([[0, yy], [-34, yy + 40]], 2, rgba(INK, 0.4)); inkLine([[0, yy], [34, yy + 40]], 2, rgba(INK, 0.4)); } } });
      ctx.restore();
    }
    for (let i = 0; i < 14; i++) {                                   // grass blades
      const x = bx + sd * (rnd(i * 7 + 2) * 380 - 80), h = 160 + rnd(i * 2) * 240, sw = noise(t * 0.9 + i, 8) * 20;
      leather([[x - 12, 2000], [x + sw * 0.6 + sd * 10, 2000 - h * 0.6], [x + sw + sd * 30, 2000 - h], [x + 12, 2000]], { col: shade(col, -0.1), holes: 0, edge: 3, glow: 0.5, dark: 0.4, poly: true });
    }
  }
}
/** soft cloud puffs at the bottom corners (heaven) */
export function fgClouds(t, o = {}) {
  for (const [x, y, s] of o.at || [[80, 1820, 1.5], [980, 1860, 1.7], [520, 2010, 1.9]]) {
    ctx.save(); ctx.translate(x + noise(t * 0.2 + x, 5) * 30, y); ctx.scale(s, s);
    leather([[-210, 40], [-230, -10], [-170, -70], [-90, -80], [-40, -130], [50, -126], [110, -70], [190, -60], [230, 0], [200, 44]], { col: o.col || '#F6E7C4', holes: 18, glow: 1.2, alpha: 0.92 });
    ctx.restore();
  }
}
/** heavy curtains tied back at the top corners (palace) */
export function fgCurtains(t, o = {}) {
  const col = o.col || '#8E1E1E';
  for (const sd of [-1, 1]) {
    const x0 = sd < 0 ? VIEW.x0 - 80 : VIEW.x1 + 80, sw = noise(t * 0.4 + sd, 7) * 10;
    const pts = sd < 0 ? [[x0, -200], [x0 + 420, -200], [x0 + 330 + sw, 260], [x0 + 200, 520], [x0 + 150, 900], [x0, 1000]]
      : [[x0, -200], [x0 - 420, -200], [x0 - 330 + sw, 260], [x0 - 200, 520], [x0 - 150, 900], [x0, 1000]];
    leather(pts, { col, holes: 22, glow: 0.9, dark: 0.25, deco: (I, B) => { pleats(B, 46, { w: 4 }); band(B, -170, 40, { fillIn: '#D89A3E', dots: '#5A1010' }); } });
    const tx = sd < 0 ? x0 + 190 : x0 - 190;
    leather(ellPts(tx, 540, 40, 22, 14), { col: '#D89A3E', edge: 3, holes: 0 });
    leather([[tx - 10, 560], [tx + 10, 560], [tx + 26, 700], [tx - 26, 700]], { col: '#D89A3E', poly: true, edge: 3, holes: 0 });
  }
}
/** reeds and lotus leaves at the water's edge (riverbank) */
export function fgReeds(t, o = {}) {
  for (const sd of [-1, 1]) {
    const bx = sd < 0 ? VIEW.x0 + 40 : VIEW.x1 - 40;
    for (let i = 0; i < 12; i++) {
      const x = bx + sd * rnd(i * 3 + sd) * 300, h = 380 + rnd(i * 5) * 420, sw = noise(t * 0.7 + i + sd * 3, 9) * 26;
      leather([[x - 10, 2100], [x + sw * 0.5, 2100 - h * 0.6], [x + sw, 2100 - h], [x + 10, 2100]], { col: '#4A5A28', poly: true, holes: 0, edge: 3, glow: 0.5, dark: 0.35 });
      if (i % 3 === 0) leather(ellPts(x + sw, 2100 - h - 30, 12, 40, 12), { col: '#6A4A22', edge: 3, holes: 0, dark: 0.3 });
    }
    leather(ellPts(bx + sd * 120, 1960, 220, 70, 24), { col: '#3E6E32', holes: 16, dark: 0.3, deco: () => inkLine([[bx + sd * 120, 1960], [bx + sd * 300, 1930]], 3, rgba(INK, 0.5)) });
  }
}
/** dark rocks at the bottom corners (mountains) */
export function fgRocks(t, o = {}) {
  for (const [x, y, rx, ry, s] of [[60, 1880, 300, 200, 1], [1010, 1900, 320, 230, 2], [540, 2060, 260, 120, 3]]) {
    leather(ellPts(x, y, rx, ry, 14).map(([px, py], i) => [px + (rnd(i + s * 9) - 0.5) * 60, py + (rnd(i * 2 + s) - 0.5) * 50]), { col: o.col || '#4E4450', holes: 20, glow: 0.7, dark: 0.35, poly: true, deco: (I, B) => { for (let i = 0; i < 4; i++) inkLine([[x - rx * 0.6 + i * 50, y - ry * 0.5], [x - rx * 0.3 + i * 60, y + ry * 0.3]], 3, rgba(INK, 0.4)); } });
  }
}

// ───────────── scenes ─────────────
/** a temple courtyard by night: stars, moon, far hills and a far tower in the haze, the temple, lamp pillars, the
 *  lingam and diyas; in front, the mandapa's pillars and bells (or lamps).
 *  o: { mood ('night'), lamp, moon (x or false), templeX (210), lx (lingam x, 300; false = none), glow (0.35), lit,
 *       post (lamp pillar x, 930; false), front: any of 'pillars,bells,lamps' ('pillars,bells'; 'none'), pillars: { x: [..] },
 *       stars, sun (x), mid() }   Pillars sweep across the frame in big pans: use 'bells,lamps' when the camera travels far. */
export function templeNight(t, o = {}) {
  St.screen(o.mood || 'night', t, { lamp: o.lamp || [360, 880] }); bed(isNight(St.SCREEN.name) ? 'crickets_night' : 'birds_morning');
  if (o.behind) o.behind();
  depth(0.18, () => { if (o.stars !== false) St.stars(t, 26, 700); if (o.moon !== false) St.moonDisc(o.moon ?? 830, 400, 66); if (o.sun) St.sunDisc(o.sun, o.sunY ?? 420, 76, t); });
  depth(0.45, () => St.hills(GY - 250, t, { col: '#3A3456', seed: 4, dark: 0.35 }));
  haze(GY - 260, { d: 0.5, a: 0.22 });
  depth(0.7, () => { farTemple(o.farX ?? 760, GY - 120, 0.8, { dark: 0.45 }); });
  haze(GY - 80, { d: 0.75, a: 0.18, h: 300 });
  St.ground(GY, 'stone', t);
  if (o.post !== false) lampPost(o.post ?? 930, GY + 10, 0.9, t);
  if (o.templeX !== false) St.temple(o.templeX ?? 210, GY, 0.9, { lit: o.lit ?? true, t });
  if (o.mid) o.mid();
  if (o.lx !== false) St.lingam(o.lx ?? 300, GY + 30, o.ls ?? 0.72, { glow: (o.glow ?? 0.35) * (1 + Math.sin(t * 2.2) * 0.12) });
  St.diyas(GY + 60, t, 4, 80, 1000, 0.55);
  motes(t, { n: 16 });
  const fr = o.front ?? 'pillars,bells';
  return () => {
    if (fr === 'none') return;
    fore(() => { if (/pillars|both/.test(fr)) fgPillars(o.pillars); if (/bells|both/.test(fr)) fgBells(t); if (/lamps|both/.test(fr)) fgLamps(t); }, { d: 1.4, blur: 3 });
  };
}
/** the forest hermitage: sun or moon, layered mountains, a huge banyan, the hut; plants in front.
 *  o: { mood ('day'), lamp, sun (x or false), sunY, moon, treeX (820), hutX (190), lit, front ('plants' | 'none'), river } */
export function ashram(t, o = {}) {
  St.screen(o.mood || 'day', t, { lamp: o.lamp || [600, 760] }); bed(isNight(St.SCREEN.name) ? 'crickets_night' : 'birds_forest');
  if (o.behind) o.behind();
  depth(0.15, () => { if (o.sun !== false) St.sunDisc(o.sun ?? 820, o.sunY ?? 420, 80, t); if (o.moon) St.moonDisc(o.moon, o.moonY ?? 420, 60); if (o.stars) St.stars(t, 22, 600); });
  depth(0.3, () => St.clouds(330, t, { n: 2, seed: 3 }));
  mountains(GY - 60, t, { col: o.hillCol || '#7A6A58', seed: 2 });
  if (o.river) { St.river(GY - 40, t, { h: 60 }); }
  St.ground(GY, 'earth', t);
  if (o.treeX !== false) banyan(o.treeX ?? 820, GY, o.treeS ?? 0.95, t);
  if (o.hutX !== false) St.hut(o.hutX ?? 190, GY, 0.85, { lit: o.lit });
  if (o.yagna) yagna(o.yagna === true ? 540 : o.yagna, GY + 40, 0.6, t);   // o.yagna: a fire altar (true = centre, or an x)
  motes(t, { n: 14, col: '#FFF4C8' });
  return () => { if (o.front !== 'none') fore(() => fgPlants(t, { side: o.plants }), { d: 1.4, blur: 3 }); };
}
/** heaven: rays, cloud banks at three depths, a floor of cloud; soft clouds in front.
 *  o: { ry (rays' y, 760), r (620), a (0.85), mood ('divine'), front ('clouds' | 'none'), rayCol } */
export function heaven(t, o = {}) {
  const ry = o.ry ?? 760;
  St.screen(o.mood || 'divine', t, { lamp: [o.rx ?? 540, ry] }); bed('temple');   // a soft hum with a far bell
  if (!LIT.depth) LIT.stage = { dimAbs: o.dim ?? 1.4, corner: 0.72 };   // pale cloud stages: dim them to the dark range
  if (o.behind) o.behind();
  depth(0.3, () => St.rays(o.rx ?? 540, ry, o.r ?? 620, t, o.a ?? 0.85, o.rayCol));
  depth(0.25, () => cloudBank(GY - 520, t, { col: '#FBEFD2', scale: 0.6, alpha: 0.75, seed: 1, speed: 4 }));
  haze(GY - 420, { d: 0.3, a: 0.25 });
  depth(0.5, () => cloudBank(GY - 300, t, { col: '#F6E2B8', scale: 0.8, seed: 3, speed: 7 }));
  haze(GY - 180, { d: 0.55, a: 0.2, h: 300 });
  depth(0.78, () => cloudBank(GY - 90, t, { col: '#F2D9A8', scale: 0.95, seed: 5, speed: 10 }));
  St.ground(GY, 'cloud', t);
  motes(t, { n: 20, col: '#FFF0B0', size: 3 });
  return () => { if (o.front !== 'none') fore(() => fgClouds(t), { d: 1.4, blur: 4 }); };
}
/** a palace hall: scalloped arches open to the sky and a far city, lattice screens with light coming through, hanging
 *  lamps, a mandala rug; curtains in front.  o: { mood ('dusk'), lamp, rug (x, 540), front ('curtains' | 'none'), col } */
export function palaceHall(t, o = {}) {
  St.screen(o.mood || 'dusk', t, { lamp: o.lamp || [540, 700] });
  depth(0.2, () => { if (o.moon) St.moonDisc(o.moon, 520, 60); });
  depth(0.4, () => { for (let i = 0; i < 5; i++) farTemple(-200 + i * 380, GY - 360, 0.55 + rnd(i) * 0.2, { col: '#7A4A3A', dark: 0.5 }); });
  haze(GY - 420, { d: 0.45, a: 0.3 });
  const col = o.col || '#B9773E';
  // the arcade: piers and scalloped arches from x -700 to W + 700
  for (let i = -3; i <= 5; i++) {
    const cx = i * 300 - 60;
    leather([[cx - 40, GY + 20], [cx + 40, GY + 20], [cx + 40, GY - 640], [cx - 40, GY - 640]], { col, poly: true, holes: 20, deco: (I, B) => { band(B, GY - 120, 24, { fillIn: '#D89A3E', dots: '#8E2A1E' }); pleats({ ...B, y0: GY - 600, y1: GY - 160 }, 26, { w: 2.4 }); } });
    const a0 = cx + 40, a1 = cx + 260, ay = GY - 640, pts = [[a0, GY - 1100], [a1, GY - 1100], [a1, ay]];
    for (let k = 0; k <= 10; k++) { const u = k / 10, x = lerp(a1, a0, u), lift = Math.sin(u * Math.PI) * 170 + (k % 2 ? 20 : 0); pts.push([x, ay - lift]); }
    leather(pts, { col: shade(col, 0.05), poly: true, holes: 16, deco: (I, B) => { band(B, GY - 1080, 30, { fillIn: '#D89A3E', dots: '#8E2A1E' }); holeRosette((a0 + a1) / 2, GY - 950, 18, 10, 2.8); } });
    if (i % 2 === 0) {                                                // a lattice screen in every other arch, lit from behind
      leather([[a0 + 20, GY + 10], [a1 - 20, GY + 10], [a1 - 20, GY - 420], [a0 + 20, GY - 420]], { col: '#C9A06A', poly: true, holes: 0, glow: 1.2, deco: (I, B) => { for (let gx = B.x0 + 16; gx < B.x1; gx += 30) for (let gy = B.y0 + 16; gy < B.y1; gy += 30) holes([[gx, gy]], 5.5); inkLine([[B.x0, B.y0 + 4], [B.x1, B.y0 + 4]], 4); } });
    }
  }
  leather([[-900, GY - 1100], [W + 900, GY - 1100], [W + 900, GY - 1400], [-900, GY - 1400]], { col: shade(col, -0.12), poly: true, holes: 30, deco: (I, B) => band(B, GY - 1130, 34, { fillIn: '#D89A3E', dots: '#8E2A1E', zig: true }) });
  godRays(o.beamX ?? 700, GY - 700, { n: 7, len: 900, spread: 0.7, dir: -0.35, a: 0.22, t });
  St.ground(GY, 'stone', t, { rug: o.rug ?? 540, rugCol: o.rugCol });
  for (const [x, len] of o.hang || [[300, 340], [780, 280]]) {    // hanging lamps
    inkLine([[x, -100], [x, len]], 4, '#2A1408');
    ctx.save(); ctx.translate(x, len); leather([[-40, 0], [40, 0], [26, 40], [-26, 40]], { col: '#B9862E', edge: 3, holes: 6 }); flame(0, -2, 0.8, t, x); ctx.restore();
  }
  motes(t, { n: 18 });
  return () => { if (o.front !== 'none') fore(() => fgCurtains(t, o), { d: 1.4, blur: 3 }); };
}
/** a deep forest: trunks at three depths in the haze, grass floor; big plants in front.  o: { mood ('forest'), lamp } */
export function forest(t, o = {}) {
  St.screen(o.mood || 'forest', t, { lamp: o.lamp || [540, 760] }); bed(isNight(St.SCREEN.name) ? 'crickets_night' : 'birds_forest');
  mountains(GY - 200, t, { col: '#4E6A44', seed: 5, haze: true });
  for (const [d, n, dk, s] of [[0.55, 6, 0.5, 0.7], [0.78, 4, 0.3, 0.85]]) {
    depth(d, () => { for (let i = 0; i < n; i++) St.tree(-300 + i * (1700 / (n - 1)) + rnd(i * d * 9) * 120, GY - 40 * (1 - d), s, t, { dark: dk, col: '#3E6A30' }); });
    haze(GY - 200, { d: d + 0.05, a: 0.2, h: 380 });
  }
  St.ground(GY, 'grass', t);
  if (o.treeX !== false) banyan(o.treeX ?? 900, GY, 0.85, t, { roots: 6 });
  motes(t, { n: 18, col: '#F6F0B0' });
  return () => { if (o.front !== 'none') fore(() => fgPlants(t, { col: '#2E5224' }), { d: 1.4, blur: 3 }); };
}
/** a river ghat: stone steps down to the river, a far shore with a temple, reeds and lotus leaves in front.  o: { mood ('dawn'), lamp, sun } */
export function riverbank(t, o = {}) {
  St.screen(o.mood || 'dawn', t, { lamp: o.lamp || [540, 780] }); bed('river', isNight(St.SCREEN.name) ? 'crickets_night' : 'birds_morning');
  depth(0.15, () => { if (o.sun !== false) St.sunDisc(o.sun ?? 760, o.sunY ?? 640, 76, t); });
  mountains(GY - 300, t, { col: '#6A5A78', seed: 6 });
  depth(0.55, () => farTemple(o.farX ?? 300, GY - 330, 0.5, { dark: 0.35, t }));
  haze(GY - 330, { d: 0.6, a: 0.2, h: 300 });
  depth(0.8, () => St.river(GY - 300, t, { h: 320, flow: 18 }));
  for (let k = 0; k < 3; k++) leather([[-900, GY - 120 + k * 40], [W + 900, GY - 120 + k * 40], [W + 900, GY - 70 + k * 40], [-900, GY - 70 + k * 40]], { col: shade('#8A7A60', 0.08 * k), poly: true, holes: 24, edge: 4, glow: 0.5, deco: (I, B) => { for (let x = -900 + k * 60; x < W + 900; x += 180) inkLine([[x, B.y0], [x, B.y1]], 3, rgba(INK, 0.45)); } });
  St.ground(GY, 'stone', t);
  motes(t, { n: 14 });
  return () => { if (o.front !== 'none') fore(() => fgReeds(t), { d: 1.4, blur: 3 }); };
}
/** Mount Kailash: snowy ranges with the great peak in the middle, rock floor, mist; rocks in front.
 *  o: { mood ('dawn'), lamp, moon } */
export function kailash(t, o = {}) {
  St.screen(o.mood || 'dawn', t, { lamp: o.lamp || [540, 700] }); bed('wind_high');
  depth(0.15, () => { if (o.moon !== false && o.moon != null) St.moonDisc(o.moon, 380, 56); if (o.stars) St.stars(t, 24, 600); });
  mountains(GY - 80, t, { col: '#8A90A8', seed: 9, snow: true, snowMid: true, peak: true });
  St.ground(GY, 'rock', t);
  motes(t, { n: 16, col: '#F2F6FF' });
  return () => { if (o.front !== 'none') fore(() => fgRocks(t), { d: 1.4, blur: 3 }); };
}

/** The ocean: sun or moon low over the horizon, rows of rolling waves far → near, an optional shore with palms; the
 *  nearest waves in front. o: { mood ('sea'), lamp, sun, moon, stars, shore: 'left' | 'right' | false, palms: [x, ...] } */
export function sea(t, o = {}) {
  St.screen(o.mood || 'sea', t, { lamp: o.lamp || [540, 820] }); bed('waves');
  depth(0.15, () => { if (o.moon != null && o.moon !== false) St.moonDisc(o.moon, 520, 64); else if (o.sun !== false) St.sunDisc(o.sun ?? 760, o.sunY ?? 700, 80, t); if (o.stars) St.stars(t, 30, 700); });
  depth(0.3, () => waves(GY - 380, t, { col: '#3E7C7A', dark: 0.45, step: 110, amp: 0.5, speed: 12 }));
  haze(GY - 360, { d: 0.35, a: 0.22, h: 260 });
  depth(0.55, () => waves(GY - 250, t, { col: '#2F6A70', dark: 0.25, step: 140, amp: 0.75, speed: 18 }));
  depth(0.8, () => waves(GY - 120, t, { col: '#245C64', dark: 0.1, step: 170, amp: 0.9, speed: 24 }));
  if (o.shore) {
    const sx = o.shore === 'left' ? -1 : 1;
    leather([[sx < 0 ? -900 : W + 900, GY - 60], [sx < 0 ? 300 : 780, GY - 40], [sx < 0 ? 420 : 660, GY + 60], [sx < 0 ? -900 : W + 900, GY + 80]], { col: '#C9A26A', poly: false, holes: 20, edge: 5 });
    for (const px of o.palms || (sx < 0 ? [60, 220] : [880, 1010])) palm(px, GY - 20, 0.9, t, { lean: sx < 0 ? 0.45 : -0.45 });
  }
  waves(GY, t, { col: '#1E525A', step: 200, amp: 1, speed: 30 });
  St.ground(GY + 120, 'water', t);
  motes(t, { n: 14, col: '#F2FAF4' });
  return () => { if (o.front !== 'none') fore(() => waves(GY + 380, t, { col: '#163E46', step: 260, amp: 1.4, speed: 40 }), { d: 1.4, blur: 3 }); };
}

/** a crowd or an army as black cut-out silhouettes that can turn to colour (k 0 = black, 1 = full colour).
 *  fn draws the figures (puppets with { light: false }), e.g. () => { for (...) puppet(...) } */
export function crowd(fn, o = {}) {
  const k = clamp(o.k ?? 0);
  if (k < 1) {
    const g = offDraw(fn, o.d ?? 1);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = o.col || '#120A05'; g.fillRect(0, 0, W / 2, H / 2); g.globalCompositeOperation = 'source-over';
    paste(FA, 1 - k * 0.999);
  }
  if (k > 0) { ctx.save(); ctx.globalAlpha *= k; fn(); ctx.restore(); }
}

/** figures as black cut-outs with a red rim of light: death, danger, a killing told without gore (o.rim, o.glow, o.col, o.a) */
export function silhouette(fn, o = {}) {
  const g = offDraw(fn, o.d ?? 1);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = o.col || '#0E0604'; g.fillRect(0, 0, W / 2, H / 2); g.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix()); ctx.globalAlpha *= o.a ?? 1;
  ctx.shadowColor = o.rim || '#FF3A1A'; ctx.shadowBlur = o.glow ?? 26;
  ctx.drawImage(FA, 0, 0, W, H); ctx.drawImage(FA, 0, 0, W, H);
  ctx.restore();
}
