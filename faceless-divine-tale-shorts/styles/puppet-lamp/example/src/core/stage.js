// The stage: a cloth screen lit by an oil lamp from behind, in a mood, with leather set pieces in front of it.
//   screen(mood, t, o)  fills the frame: the lit cloth (bright where the lamp is), its weave, the lamp's flicker.
//                       moods: day · night · dusk · dawn · divine · danger · forest · water · void (a black stage) · ember · sea   (o.lamp = [x, y] of the hot spot)
//                       It is the farthest layer (depth o.d = 0.15): it drifts a little as the camera moves.
//   toran(t)            the hanging leaf festoon along the top (the channel's signature; on in every shot by default)
//   ground(y, kind, t)  the floor from y to the bottom of the frame: 'earth' | 'grass' | 'stone' | 'water' | 'rock' | 'cloud';
//                       near the viewer it darkens but keeps its detail (no flat black). o.rug: a mandala rug at x
// Set pieces (x, y = where they stand on the ground, s = scale): temple · palace · lingam · tree · hut · hills · kailash ·
// river · sunDisc · moonDisc · clouds · diyas · buffalo (o.bull: Nandi, white with a hump) · rays · stars · smoke · card
// (fx.js adds burst, dust, godRays, rain, lightning, birds ... for a moment that needs them)
import { ctx, W, H, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, softEll, camMatrix, lg, CAM, SHOT, VIEW, WX } from './lib.js';
import { leather, glowFill, holes, inkLine, band, pleats, dotField, holeRosette, holeLine, pin, ellPts, LIGHT, INK } from './leather.js';
import { flame } from './puppet.js';
import { cached } from './cache.js';
import { bed } from './sound.js';
export * from './signs.js';   // name tags, hanging plates, the pothi, symbol tokens, the lamp ring, the eye, seeds, aura, spotlight, objects
export * from './scripture.js';   // verse cards, book pages, source tags, steps, numbers, questions, diagrams, the map (2026-12-22)

export const MOODS = {
  day:    { hot: '#FFF0C8', mid: '#F1B866', rim: '#8A4416', edge: '#2A1206', light: '#FFC860', k: 1.0 },
  dawn:   { hot: '#FFE6C0', mid: '#EE9C6A', rim: '#7A3424', edge: '#241008', light: '#FFB070', k: 1.0 },
  dusk:   { hot: '#FFD38A', mid: '#E07A3A', rim: '#6A2210', edge: '#1E0904', light: '#FF9A40', k: 1.0 },
  night:  { hot: '#F6C98A', mid: '#4A4A86', rim: '#171A3C', edge: '#07081A', light: '#FFB650', k: 0.9 },
  divine: { hot: '#FFFBEA', mid: '#FFD36A', rim: '#C2741E', edge: '#5A2A08', light: '#FFE08A', k: 1.4 },
  danger: { hot: '#FFB27A', mid: '#B8341E', rim: '#4A0A06', edge: '#160302', light: '#FF6A30', k: 1.1 },
  forest: { hot: '#F7E8B0', mid: '#9DAE5C', rim: '#2E4A20', edge: '#0E1A08', light: '#FFD070', k: 1.0 },
  water:  { hot: '#EAF4F0', mid: '#6FAAB0', rim: '#1C4652', edge: '#071A20', light: '#FFE0A0', k: 1.0 },
  void:   { hot: '#E2BE84', mid: '#3A2C22', rim: '#120D0A', edge: '#050403', light: '#FFC060', k: 0.9 },   // a black stage, one pool of light
  ember:  { hot: '#FFD08A', mid: '#C2622A', rim: '#5A1E0C', edge: '#1A0804', light: '#FF8A3A', k: 1.1 },   // fire, a burning sky
  sea:    { hot: '#E6F2E8', mid: '#3D7A74', rim: '#163A3C', edge: '#061416', light: '#FFE0A0', k: 1.0 },   // the ocean, deep teal
  twilight: { hot: '#FFD8C0', mid: '#B07AA8', rim: '#3A2A5A', edge: '#0E0A1E', light: '#FFB880', k: 1.0 },   // pink-violet dusk, the hour of lamps
};

let WEAVE = null, SMALL = null;
/** the current shot's mood and lamp (set by screen(); sets.js tints haze and far layers with it) */
export const SCREEN = { mood: MOODS.day, lamp: [540, 860], mixing: false, seen: {} };
function weave() {   // the cloth's weave: faint light and dark threads on a see-through tile (drawn source-over: fast)
  if (WEAVE) return WEAVE;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (let i = 0; i < 64; i += 4) { g.fillStyle = 'rgba(255,255,255,0.022)'; g.fillRect(i, 0, 2, 64); g.fillStyle = 'rgba(0,0,0,0.026)'; g.fillRect(0, i, 64, 2); }
  for (let i = 0; i < 300; i++) { g.fillStyle = rnd(i) > 0.5 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.024)'; g.fillRect(rnd(i * 3.3) * 64, rnd(i * 5.1) * 64, 1 + rnd(i * 7) * 3, 1); }
  WEAVE = c; return c;
}

/** mix two moods (k = 0..1), for a shot that changes its light */
export function moodMix(a, b, k) {
  const A = MOODS[a], B = MOODS[b]; if (!A || !B) throw new Error(`no mood ${a}/${b} (have: ${Object.keys(MOODS)})`);
  const o = {}; for (const key of ['hot', 'mid', 'rim', 'edge', 'light']) o[key] = mixc(A[key], B[key], k); o.k = lerp(A.k, B.k, k); o.name = k < 0.5 ? a : b; return o;
}
/** the lit cloth screen. mood: a name or a moodMix(); o: { lamp: [x, y], flicker (1) } */
export function screen(mood, t, o = {}) {
  const M = typeof mood === 'string' ? MOODS[mood] : mood;
  if (!M) throw new Error(`no mood "${mood}" (have: ${Object.keys(MOODS)})`);
  const [lx, ly] = o.lamp || [540, 860], fl = 1 + noise(t * 7, 1) * 0.025 * (o.flicker ?? 1);
  // the lit cloth: a smooth gradient, drawn at quarter size and scaled up (fast, and no visible difference)
  if (!SMALL) { SMALL = document.createElement('canvas'); SMALL.width = W / 4; SMALL.height = H / 4; }
  const sg = SMALL.getContext('2d'), base = CAM.base; CAM.base = new DOMMatrix([0.25, 0, 0, 0.25, 0, 0]);
  sg.setTransform(camMatrix(o.d ?? 0.15)); CAM.base = base;
  const g = sg.createRadialGradient(lx, ly, 40, lx, ly + 60, 1300 * fl);
  g.addColorStop(0, M.hot); g.addColorStop(0.38, M.mid); g.addColorStop(0.82, M.rim); g.addColorStop(1, M.edge);
  sg.fillStyle = g; sg.fillRect(-900, -900, W + 1800, H + 1800);
  ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix()); ctx.drawImage(SMALL, 0, 0, W, H);
  ctx.setTransform(camMatrix(o.d ?? 0.15)); ctx.fillStyle = ctx.createPattern(weave(), 'repeat'); ctx.fillRect(-900, -900, W + 1800, H + 1800);
  ctx.restore();
  SCREEN.mood = M; SCREEN.name = typeof mood === 'string' ? mood : M.name || ''; SCREEN.lamp = [lx, ly];
  // a mix of moods that changes from frame to frame can't be cached (cache.js); a steady mix can
  const mk = [M.hot, M.mid, M.rim, M.edge, M.light].join(), seen = SCREEN.seen[SHOT.id];
  SCREEN.mixing = typeof mood !== 'string' && seen != null && seen !== mk; SCREEN.seen[SHOT.id] = mk;
  LIGHT.col = M.light; LIGHT.k = M.k * (0.94 + noise(t * 6, 2) * 0.06 * (o.flicker ?? 1)); LIGHT.edge = '#1C0D05';
}

/** the leaf festoon across the top: mango leaves and marigold on a cord (always the same: it is the brand's mark) */
/** main.js sets TORAN.defer: the toran a shot asks for is drawn once, on top, after the stage light (so the grade
 *  never dims the brand and a dissolve never doubles it) */
export const TORAN = { defer: false, t: null };
export function toran(t, y = 0, o = {}) {
  if (TORAN.defer && !o.now) { TORAN.t = t; return; }
  const ts = VIEW.long ? 0.78 : 1, TW = W / ts;   // a long video: the same festoon, a little smaller, more leaves
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(0, y); ctx.scale(ts, ts);
  const n = Math.round(11 * TW / 1080) | 1;
  ctx.strokeStyle = '#2A1408'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-20, 54);
  for (let i = 0; i <= 40; i++) { const x = i / 40 * (TW + 40) - 20; ctx.lineTo(x, 54 + Math.sin(i / 40 * Math.PI * n) * 6); }
  ctx.stroke();
  leather([[-20, 0], [TW + 20, 0], [TW + 20, 46], [-20, 46]], { col: '#8E2A1E', poly: true, edge: 5, holes: 22, glow: 0.5, deco: (I, B) => band(B, 8, 30, { fillIn: '#C9862E', dots: '#8E2A1E' }) });
  for (let i = 0; i < n; i++) {
    const x = 50 + i * (TW - 100) / (n - 1), sw = noise(t * 0.8 + i, 5) * 0.12, big = i % 2 === 0;
    ctx.save(); ctx.translate(x, 56); ctx.rotate(sw);
    if (big) leather([[0, 0], [22, 30], [26, 80], [0, 132], [-26, 80], [-22, 30]], { col: '#4F8A3A', edge: 4, holes: 0, deco: () => inkLine([[0, 6], [0, 124]], 2.4, rgba(INK, 0.7)) });
    else { for (let k = 0; k < 3; k++) leather(ellPts(0, 18 + k * 26, 16, 14, 12), { col: k === 1 ? '#F0A22E' : '#E2762A', edge: 3, holes: 0, deco: (I, B) => dotField(B, 8, { col: rgba(INK, 0.4), r: 1.6 }) }); }
    ctx.restore();
  }
  ctx.restore();
}

/** the stage floor from y to the bottom of the frame (and well past it, for camera moves) */
export function ground(y, kind = 'earth', t = 0, o = {}) {
  const cols = { earth: '#7A4A22', grass: '#4F6E2C', stone: '#7E6E58', water: '#2E6C78', rock: '#5E4A38', cloud: '#E6D2A8' };
  const col = cols[kind] || kind, deep = o.deep ?? 110, X0 = -900, X1 = W + 900, n = 40, pts = [[X0, y + deep], [X0, y + 20]];
  for (let i = 0; i <= n; i++) { const x = X0 + i * (X1 - X0) / n; pts.push([x, y + Math.sin(i * 1.7) * 10 + (kind === 'rock' ? rnd(i) * 26 : 0) + (kind === 'cloud' ? Math.sin(i * 2.3 + t * 0.5) * 8 - 8 : 0)]); }
  pts.push([X1, y + deep]);
  const still = kind === 'stone' || kind === 'earth' || kind === 'rock';   // these never move: drawn once a shot
  if (still) { cached(`ground|${y}|${kind}|${col}|${deep}|${o.rug}|${o.rugCol}|${SCREEN.lamp}|${SCREEN.mood.light}`, [X0 - 10, y - 50, X1 + 10, y + 1500], () => body(0)); return; }
  body(t);
  function body(t) {
  nearFloor(y + deep - 24, kind, col, t, o);
  leather(pts, { col, poly: true, edge: 6, holes: 26, glow: 0.6, alpha: kind === 'cloud' ? 0.96 : 1, deco: (I, B) => {
    if (kind === 'grass') for (let i = 0; i < 90; i++) { const x = X0 + rnd(i * 3) * (X1 - X0); inkLine([[x, y + 30], [x + 6, y + 6], [x + 10, y + 30]], 2.4, rgba(INK, 0.5)); }
    band(B, y + 40, 26, { fillIn: shade(col, -0.18) });
    if (kind === 'water') for (let i = 0; i < 3; i++) inkLine(Array.from({ length: 70 }, (_, k) => [X0 + k * 40 - 40, y + 30 + i * 28 + Math.sin(k * 0.9 + t * 1.5 + i) * 6]), 3, rgba('#E9F4F0', 0.45));
    if (kind === 'cloud') for (let i = 0; i < 26; i++) { ctx.strokeStyle = rgba(INK, 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X0 + 40 + i * 110, y + 60, 34, Math.PI, TAU); ctx.stroke(); }
  } });
  }
}
/** the floor in front of the stage line, down past the frame's bottom: the same leather, darker toward the viewer,
 *  with a pattern for each kind (flagstones, earth and pebbles, grass, water with lotus pads, rocks, cloud banks) */
function nearFloor(y, kind, col, t, o) {
  const X0 = -900, X1 = W + 900, Y1 = y + 1500, base = shade(col, kind === 'cloud' ? -0.08 : -0.22);
  leather([[X0, y], [X1, y], [X1, Y1], [X0, Y1]], { col: base, poly: true, edge: 0, holes: 0, glow: 0, deco: (I, B) => {
    ctx.save();
    const row = (k) => y + 70 * k + 16 * k * k;                       // rows grow toward the viewer (a hint of perspective)
    if (kind === 'stone') {
      for (let k = 0; k < 9; k++) {
        const y0 = row(k), y1 = row(k + 1), w = 150 + k * 46;
        inkLine([[X0, y1], [X1, y1]], 3 + k * 0.6, rgba(INK, 0.55));
        for (let x = X0 + (k % 2) * w / 2; x < X1; x += w) {
          inkLine([[x, y0], [x + (x - WX) * 0.05, y1]], 3 + k * 0.5, rgba(INK, 0.5));
          if (rnd(x * 0.13 + k) > 0.55) { ctx.fillStyle = rgba('#FFE7B0', 0.06); ctx.fillRect(x + 8, y0 + 6, w - 16, y1 - y0 - 12); }
        }
      }
    } else if (kind === 'earth' || kind === 'rock') {
      for (let i = 0; i < 220; i++) {
        const x = X0 + rnd(i * 1.7 + 3) * (X1 - X0), yy = y + 30 + Math.pow(rnd(i * 2.9 + 1), 0.8) * 1000, r = 4 + rnd(i * 4.1) * 10 * (1 + (yy - y) / 500);
        ctx.fillStyle = rgba(rnd(i) > 0.5 ? '#E8C08A' : INK, 0.16 + rnd(i * 7) * 0.12); ctx.beginPath(); ctx.ellipse(x, yy, r, r * 0.6, 0, 0, TAU); ctx.fill();
      }
      for (let k = 0; k < 7; k++) inkLine(Array.from({ length: 50 }, (_, j) => [X0 + j * 60, row(k) + 20 + Math.sin(j * 0.7 + k * 2) * 10]), 2.5 + k * 0.4, rgba(INK, 0.3));
    } else if (kind === 'grass') {
      for (let i = 0; i < 260; i++) {
        const x = X0 + rnd(i * 1.3 + 5) * (X1 - X0), yy = y + 20 + Math.pow(rnd(i * 3.1 + 2), 0.9) * 1000, h = 18 + (yy - y) * 0.06, sw = noise(t * 0.8 + i * 0.3, 4) * 6;
        inkLine([[x - h * 0.3, yy], [x + sw, yy - h], [x + h * 0.3, yy]], 2.5 + (yy - y) / 300, rgba(rnd(i) > 0.3 ? INK : '#B8D07A', 0.45));
      }
    } else if (kind === 'water') {
      for (let k = 0; k < 9; k++) inkLine(Array.from({ length: 50 }, (_, j) => [X0 + j * 60 + ((t * 24) % 60), row(k) + 20 + Math.sin(j * 0.8 + t * 1.3 + k) * (5 + k)]), 2.5 + k * 0.5, rgba('#E9F4F0', 0.28));
      for (let i = 0; i < 9; i++) { const x = rnd(i * 5.3) * W, yy = y + 140 + rnd(i * 2.2) * 500, r = 40 + (yy - y) * 0.12; ctx.fillStyle = rgba('#4F8A3A', 0.75); ctx.beginPath(); ctx.ellipse(x + noise(t * 0.3 + i, 2) * 6, yy, r, r * 0.4, 0, 0.3, TAU - 0.3); ctx.lineTo(x, yy); ctx.fill(); }
    } else if (kind === 'cloud') {
      for (let k = 0; k < 8; k++) {                                    // rows of cloud tops, bigger and warmer toward the viewer
        const yy = row(k) - 10, r = 44 + k * 18, step = r * 1.7, x0 = X0 - step + (k % 2) * step / 2 + Math.sin(t * 0.25 + k * 1.3) * 14;
        ctx.beginPath(); ctx.moveTo(x0 - r, yy + 3 * r);
        for (let x = x0; x < X1 + step; x += step) ctx.arc(x, yy + r, r * (0.85 + rnd(x * 0.01 + k) * 0.3), Math.PI, TAU);
        ctx.lineTo(X1 + step, yy + 3.2 * r); ctx.lineTo(x0 - r, yy + 3.2 * r); ctx.closePath();
        ctx.fillStyle = lg(0, yy, 0, yy + 2.6 * r, [[0, mixc(col, '#FFF6DE', 0.55 - k * 0.04)], [0.55, mixc(col, '#E9B878', 0.3)], [1, mixc(col, '#B87A44', 0.6)]]); ctx.fill();
        ctx.strokeStyle = rgba(INK, 0.32); ctx.lineWidth = 3 + k * 0.5; ctx.stroke();
      }
    }
    if (o.rug != null) rug(o.rug, row(2.2), o.rugCol);
    // the lamp's warm pool on the floor nearest the screen
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(SCREEN.lamp[0], y + 40, 900, 260, SCREEN.mood.light, kind === 'cloud' ? 0.15 : 0.28); ctx.restore();
    // the lamp light falls off toward the viewer: darker, never flat black
    const dk = kind === 'cloud' ? [0.32, 0.62] : [0.28, 0.5];
    ctx.fillStyle = lg(0, y, 0, y + 900, [[0, 'rgba(10,4,1,0)'], [0.45, `rgba(40,16,4,${dk[0]})`], [1, `rgba(10,4,1,${dk[1]})`]]); ctx.fillRect(X0, y, X1 - X0, 1500);
    ctx.restore();
  } });
}
/** a round mandala rug on the near floor, squashed by the view (centre x, y) */
function rug(x, y, col = '#8E2A1E') {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.32);
  const ring = (r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); };
  ring(430, INK); ring(420, col); ring(330, '#C9862E'); ring(320, shade(col, -0.2)); ring(200, '#E3B26A'); ring(190, col); ring(70, '#C9862E');
  for (let i = 0; i < 16; i++) { ctx.save(); ctx.rotate(i / 16 * TAU); ctx.fillStyle = '#E3B26A'; ctx.beginPath(); ctx.ellipse(0, -260, 22, 52, 0, 0, TAU); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, -375, 9, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
/** where a rider sits on buffalo(x, y, s): the waist point */
export const saddle = (x, y, s, flip) => [x + (flip ? 40 : -40) * s, y - 330 * s];

// ---------- set pieces ----------
export function temple(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const col = o.col || '#B9652E';
  cached(`temple|${col}|${o.dark || 0}|${!!o.lit}`, [-220, -830, 220, 30], () => {
  leather([[-190, 0], [190, 0], [190, -40], [-190, -40]], { col: shade(col, -0.15), poly: true, holes: 20, dark: o.dark, deco: (I, B) => band(B, -36, 30, { fillIn: '#D89A3E' }) });
  leather([[-150, -40], [150, -40], [150, -260], [-150, -260]], { col, poly: true, holes: 20, dark: o.dark, deco: (I, B) => { pleats({ ...B, y0: -250, y1: -50 }, 40, { w: 3 }); band(B, -262, 26, { fillIn: '#D89A3E', dots: '#8E2A1E' }); } });
  leather([[-70, -40], [70, -40], [70, -180], [0, -220], [-70, -180]], { col: '#2A1408', poly: true, holes: 0, glow: 0.4, dark: o.dark, deco: (I, B) => { if (o.lit) { softEll(0, -110, 80, 100, '#FFD27A', 0.9); } } });
  leather([[-170, -260], [170, -260], [130, -380], [90, -500], [40, -600], [0, -640], [-40, -600], [-90, -500], [-130, -380]], { col, holes: 18, dark: o.dark, deco: (I, B) => {
    for (let i = 0; i < 6; i++) band(B, -300 - i * 55, 20, { fillIn: shade(col, i % 2 ? -0.1 : 0.08), zig: i % 2 === 0 });
  } });
  leather(ellPts(0, -660, 46, 24, 20), { col: '#D89A3E', holes: 10, dark: o.dark });
  leather([[-6, -680], [6, -680], [6, -800], [-6, -800]], { col: '#4A2A10', poly: true, holes: 0, dark: o.dark });
  holeRosette(0, -440, 22, 10, 3); holeRosette(0, -330, 16, 8, 2.6);
  }); 
  const fw = noise((o.t || 0) * 1.4, 9) * 14;
  leather([[6, -800], [90, -776 + fw], [6, -740]], { col: '#D8452E', holes: 0, dark: o.dark });
  ctx.restore();
}
/** the Shiva lingam on its base; o.glow 0..1 makes it shine (divine moments) */
export function lingam(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.glow) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -150, 260 * (1 + o.glow * 0.3), 300, '#FFE7A0', 0.8 * o.glow); ctx.restore(); }
  leather([[-120, 0], [120, 0], [100, -40], [-100, -40]], { col: '#4E4A52', poly: true, holes: 14, dark: o.dark });
  leather([[-150, -40], [150, -40], [210, -60], [214, -84], [150, -100], [-150, -100], [-160, -70]], { col: '#5A5560', holes: 18, dark: o.dark, deco: (I, B) => band(B, -90, 22, { fillIn: '#6E6872' }) });
  leather([[-70, -100], [70, -100], [72, -200], [60, -260], [0, -290], [-60, -260], [-72, -200]], { col: '#615C68', holes: 16, dark: o.dark, deco: () => {
    for (let i = 0; i < 3; i++) inkLine([[-48, -210 + i * 14], [48, -210 + i * 14]], 6, '#F1E9D6');
    ctx.fillStyle = '#C0302E'; ctx.beginPath(); ctx.arc(0, -196, 6, 0, TAU); ctx.fill();
  } });
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-30 + i * 30, -104); ctx.rotate(-0.5 + i * 0.5); leather([[0, 0], [14, -26], [0, -46], [-14, -26]], { col: '#4F8A3A', edge: 3, holes: 0, dark: o.dark }); ctx.restore(); }
  ctx.restore();
}
export function tree(x, y, s = 1, t = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-34, 0], [34, 0], [26, -200], [60, -300], [40, -310], [10, -240], [-14, -320], [-34, -312], [-20, -210]], { col: '#5A3A1E', holes: 12, dark: o.dark, deco: (I, B) => { for (let i = 0; i < 4; i++) inkLine([[-14 + i * 9, -10], [-10 + i * 8, -200]], 2, rgba(INK, 0.4)); } });
  const sw = noise(t * 0.5, 3) * 0.02;
  ctx.rotate(sw);
  const blobs = [[0, -420, 210, 140], [-150, -330, 130, 100], [150, -340, 140, 100], [-60, -540, 150, 110], [90, -520, 140, 110]];
  for (const [bx, by, rx, ry] of blobs) {
    leather(ellPts(bx, by, rx, ry, 26).map(([px, py], i) => [px + Math.sin(i * 2.3) * 10, py + Math.cos(i * 1.7) * 10]), { col: o.col || '#4C7A34', holes: 0, dark: o.dark, deco: (I, B) => {
      for (let i = 0; i < 14; i++) { const lx = B.x0 + rnd(i * 3 + bx) * B.w, ly = B.y0 + rnd(i * 5 + by) * B.h; ctx.save(); ctx.translate(lx, ly); ctx.rotate(rnd(i) * 3); inkLine([[0, -12], [0, 12]], 2, rgba(INK, 0.5)); ctx.restore(); }
    } });
    holes(Array.from({ length: 9 }, (_, i) => [bx + (rnd(i * 7 + by) - 0.5) * rx * 1.4, by + (rnd(i * 11 + bx) - 0.5) * ry * 1.3]), 3.2, o.dark);
  }
  ctx.restore();
}
export function hut(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-160, 0], [160, 0], [160, -170], [-160, -170]], { col: '#B98A56', poly: true, holes: 16, dark: o.dark, deco: (I, B) => pleats(B, 26, { w: 2.4 }) });
  leather([[-40, 0], [40, 0], [40, -120], [-40, -120]], { col: '#2A1408', poly: true, holes: 0, glow: 0.3, dark: o.dark, deco: () => { if (o.lit) softEll(0, -60, 50, 80, '#FFD27A', 0.8); } });
  leather([[-220, -150], [220, -150], [120, -330], [-120, -330]], { col: '#A27E4B', holes: 18, dark: o.dark, deco: (I, B) => { for (let i = 0; i < 18; i++) inkLine([[-200 + i * 24, -160], [-110 + i * 12, -320]], 2, rgba(INK, 0.45)); } });
  ctx.restore();
}
/** a king's palace: a gate between two towers with domes and flags; o.lit lights the gate */
export function palace(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const col = o.col || '#C98A3E', dk = o.dark, fw = noise((o.t || 0) * 1.4, 4) * 12;
  for (const sx of [-1, 1]) {
    ctx.save(); ctx.translate(sx * 230, 0);
    leather([[-80, 0], [80, 0], [80, -420], [-80, -420]], { col, poly: true, holes: 22, dark: dk, deco: (I, B) => { pleats({ ...B, y0: -400, y1: -30 }, 40, { w: 3 }); band(B, -150, 24, { fillIn: '#D89A3E', dots: '#8E2A1E' }); band(B, -300, 24, { fillIn: '#D89A3E', dots: '#8E2A1E' }); } });
    leather([[-96, -420], [96, -420], [80, -470], [50, -530], [0, -560], [-50, -530], [-80, -470]], { col: shade(col, 0.12), holes: 12, dark: dk, deco: (I, B) => band(B, -440, 18, { fillIn: shade(col, -0.15), zig: true }) });
    leather([[-4, -560], [4, -560], [4, -640], [-4, -640]], { col: '#4A2A10', poly: true, holes: 0, dark: dk });
    leather([[4, -640], [64, -624 + fw * sx], [4, -600]], { col: '#D8452E', holes: 0, dark: dk });
    leather([[-30, -210], [30, -210], [30, -270], [0, -296], [-30, -270]], { col: '#2A1408', poly: true, holes: 0, glow: 0.3, dark: dk, deco: () => { if (o.lit) softEll(0, -250, 34, 40, '#FFD27A', 0.8); } });
    ctx.restore();
  }
  leather([[-160, 0], [160, 0], [160, -300], [-160, -300]], { col: shade(col, -0.08), poly: true, holes: 20, dark: dk, deco: (I, B) => { band(B, -296, 28, { fillIn: '#D89A3E', dots: '#8E2A1E' }); dotField({ ...B, y1: -40 }, 40, { col: rgba(INK, 0.18), r: 3 }); } });
  leather([[-90, 0], [90, 0], [90, -170], [60, -230], [0, -262], [-60, -230], [-90, -170]], { col: '#2A1408', holes: 0, glow: 0.4, dark: dk, deco: () => { if (o.lit) softEll(0, -120, 90, 140, '#FFD27A', 0.9); } });
  holeRosette(0, -282, 14, 8, 2.6);
  ctx.restore();
}
/** a river across the stage from y down: blue leather with ripples that flow (o.flow: speed, o.col) */
export function river(y, t = 0, o = {}) {
  bed('river');
  const col = o.col || '#2E6C78', h = o.h ?? 130, pts = [[-700, y + h], [-700, y]];
  for (let i = 0; i <= 32; i++) pts.push([-700 + i * (W + 1400) / 32, y + Math.sin(i * 1.3 + t * 0.8) * 8]);
  pts.push([W + 700, y + h]);
  leather(pts, { col, poly: true, edge: 5, holes: 24, glow: 0.7, deco: () => {
    for (let i = 0; i < 4; i++) inkLine(Array.from({ length: 64 }, (_, k) => [k * 40 - 700 + ((t * (o.flow ?? 30)) % 40), y + 24 + i * 26 + Math.sin(k * 0.9 + t * 1.6 + i) * 6]), 3, rgba('#E9F4F0', 0.5));
  } });
}
export function hills(y, t = 0, o = {}) {
  const col = o.col || '#6A5A7A';
  const pts = [[-700, y + 400], [-700, y]];
  for (let i = 0; i <= 16; i++) pts.push([-700 + i * 155, y - 120 - Math.abs(Math.sin((i - 4) * 1.3 + (o.seed || 0))) * 220]);
  pts.push([W + 700, y], [W + 700, y + 400]);
  cached(`hills|${y}|${col}|${o.seed || 0}|${o.dark ?? 0.25}|${o.alpha ?? 0.9}`, [-740, y - 400, W + 740, y + 420], () => {
    const ridge = pts.slice(2, -2);
    glowFill([[...ridge, ...ridge.slice().reverse().map(([x, yy]) => [x, yy + 60])]], { glow: 1 });
    leather(pts, { col, holes: 30, glow: 0, dark: o.dark ?? 0.25, alpha: o.alpha ?? 0.9, deco: (I, B) => dotField(B, 46, { col: rgba(INK, 0.25), r: 3 }) });
  });
}
export function kailash(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-420, 0], [-260, -260], [-140, -360], [0, -560], [140, -360], [260, -260], [420, 0]], { col: '#C8CCD8', holes: 24, dark: o.dark ?? 0.15, deco: (I, B) => { for (let i = 0; i < 7; i++) inkLine([[-200 + i * 66, -10], [-40 + i * 16, -420]], 2.4, rgba('#3A4A6A', 0.4)); } });
  ctx.restore();
}
export function sunDisc(x, y, r = 110, t = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.08);
  const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; pts.push([Math.cos(a) * (i & 1 ? r : r * 1.32), Math.sin(a) * (i & 1 ? r : r * 1.32)]); }
  leather(pts, { col: o.col || '#F2A93A', per: 2, holes: 0, glow: 1.5, deco: () => { ctx.strokeStyle = rgba(INK, 0.6); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, TAU); ctx.stroke(); } });
  holes(Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * TAU) * r * 0.85, Math.sin(i / 16 * TAU) * r * 0.85]), 3.4);
  ctx.restore();
}
export function moonDisc(x, y, r = 80, o = {}) {
  ctx.save(); ctx.translate(x, y);
  ctx.globalCompositeOperation = 'screen'; softEll(0, 0, r * 2.6, r * 2.6, '#FFF1C8', 0.35); ctx.globalCompositeOperation = 'source-over';
  leather(ellPts(0, 0, r, r, 32), { col: '#F3E6C2', holes: 0, glow: 1.6, deco: () => dotField({ x0: -r, y0: -r, x1: r, y1: r, w: 2 * r, h: 2 * r }, 30, { col: rgba('#8A7A5A', 0.25), r: 6 }) });
  ctx.restore();
}
export function clouds(y, t = 0, o = {}) {
  for (let i = 0; i < (o.n ?? 3); i++) {
    const x = ((i * 420 + t * (o.speed ?? 14) + (o.seed || 0) * 97) % (W + 1500)) - 750, yy = y + Math.sin(i * 2.1) * 60;
    ctx.save(); ctx.translate(x, yy);
    leather([[-150, 20], [-160, -10], [-120, -50], [-60, -60], [-20, -96], [50, -90], [90, -50], [150, -44], [170, 0], [150, 24]], { col: o.col || '#E9DCC0', holes: 16, dark: o.dark ?? 0.1, alpha: 0.95, deco: () => { for (let k = 0; k < 3; k++) { ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-80 + k * 70, 0, 26, Math.PI, TAU); ctx.stroke(); } } });
    ctx.restore();
  }
}
/** a row of oil lamps along y */
export function diyas(y, t, n = 5, x0 = 120, x1 = 960, s = 1) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : lerp(x0, x1, i / (n - 1));
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    leather([[-46, 0], [46, 0], [28, 28], [-28, 28]], { col: '#B5652B', edge: 4, holes: 8 });
    flame(0, -2, 1, t, i + 1);
    ctx.restore();
  }
}
/** Yama's buffalo, facing right, standing on y; o: { walk 0..1, flip, dark, col, bull (Nandi: white, a hump, short horns),
 *  legs (1..4: how many it stands on, the bull of dharma: 4 in Satya yuga, 1 in Kali yuga; the others lift) } */
export function buffalo(x, y, s = 1, t = 0, o = {}) {
  const ph = t * 4.4 * (o.walk || 0), dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y + Math.abs(Math.sin(ph)) * -6 * (o.walk ? 1 : 0)); ctx.scale((o.flip ? -1 : 1) * s, s);
  const col = o.col || (o.bull ? '#ECE4D2' : '#2E2A30');
  const legs = [[-200, -150, 0.35, 1], [-120, -150, 0, -1], [130, -150, 0.35, -1], [200, -150, 0, 1]];
  const lifted = new Set([[], [0, 2, 1], [0, 2], [2], []][clamp(Math.round(o.legs ?? 4), 1, 4)].map((i) => legs[i]));   // o.legs: how many it stands on
  for (const [lx, ly, d, dir] of legs.filter((l) => l[2] > 0)) leg(lx, ly, d, dir);
  leather([[-270, -300], [-180, -360], [40, -370], [200, -340], [270, -290], [250, -170], [160, -130], [-180, -130], [-260, -170], [-290, -230]], { col, holes: 22, dark: dk, deco: (I, B) => { band(B, -290, 26, { fillIn: '#8E2A1E', dots: '#E3A93A' }); dotField({ ...B, y0: -250 }, 40, { col: rgba('#E9DCC0', 0.12), r: 4 }); } });
  inkLine([[-270, -270], [-330, -220], [-320, -160]], 7, '#1A1416');                     // tail
  if (o.bull) leather([[90, -350], [130, -420], [190, -410], [220, -340]], { col: shade(col, -0.06), holes: 8, dark: dk });   // Nandi's hump
  for (const [lx, ly, d, dir] of legs.filter((l) => l[2] === 0)) leg(lx, ly, d, dir);
  ctx.save(); ctx.translate(250, -300); ctx.rotate(Math.sin(t * 1.2) * 0.04 + 0.2);
  leather([[-30, -40], [60, -60], [130, -20], [150, 40], [120, 80], [40, 70], [-20, 40]], { col, holes: 12, dark: dk, deco: () => { ctx.fillStyle = '#E8C060'; ctx.beginPath(); ctx.ellipse(70, -12, 10, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#140C08'; ctx.beginPath(); ctx.arc(72, -12, 4, 0, TAU); ctx.fill(); } });
  const hc = o.bull ? '#5A4030' : '#D9CDB4';
  if (o.bull) { leather([[0, -46], [-20, -100], [-4, -120], [14, -60]], { col: hc, edge: 4, holes: 0, dark: dk }); leather([[34, -50], [44, -110], [64, -124], [54, -56]], { col: hc, edge: 4, holes: 0, dark: dk }); }
  else {
    leather([[0, -50], [-80, -110], [-130, -110], [-100, -90], [-60, -80], [20, -30]], { col: hc, edge: 4, holes: 0, dark: dk });
    leather([[30, -54], [60, -130], [110, -150], [90, -120], [70, -80], [50, -40]], { col: hc, edge: 4, holes: 0, dark: dk });
  }
  leather(ellPts(110, 70, 16, 14, 12), { col: '#E3A93A', edge: 3, holes: 0, dark: dk });
  ctx.restore();
  ctx.restore();
  function leg(lx, ly, d, dir) {
    const up = lifted.has(legs.find((l) => l[0] === lx && l[1] === ly));
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(up ? (lx > 0 ? -0.75 : 0.75) : Math.sin(ph) * 0.25 * dir * (o.walk ? 1 : 0)); if (up) { ctx.translate(0, -18); ctx.scale(1, 0.8); }
    leather([[-26, 0], [26, 0], [20, 120], [26, 150], [-24, 150], [-18, 120]], { col, holes: 8, dark: Math.min(1, dk + d) });
    pin(0, 6, 6); ctx.restore();
  }
}
/** a burst of light rays (leather rays that turn slowly) behind something divine */
export function rays(x, y, r, t, a = 1, col = '#F6C64E') {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.15); ctx.globalAlpha *= a;
  ctx.globalCompositeOperation = 'screen'; softEll(0, 0, r * 1.2, r * 1.2, '#FFF0C0', 0.7); ctx.globalCompositeOperation = 'source-over';
  const R = 640; ctx.scale(r / R, r / R);                          // drawn once at radius 640 (cached), scaled to r
  cached(`rays|${col}`, [-R - 40, -R - 40, R + 40, R + 40], () => {
    for (let i = 0; i < 16; i++) { ctx.save(); ctx.rotate(i / 16 * TAU); leather([[-R * 0.07, -R * 0.25], [0, -R], [R * 0.07, -R * 0.25]], { col: i % 2 ? col : shade(col, 0.25), poly: true, edge: 4, holes: 0, glow: 1.2 }); ctx.restore(); }
  });
  ctx.restore();
}
/** stars on a night screen */
export function stars(t, n = 40, y1 = 900) {
  ctx.save(); for (let i = 0; i < Math.round(n * 1.55); i++) { const x = -300 + rnd(i * 3.7) * (W + 600), y = 160 + rnd(i * 9.1) * (y1 - 160), tw = 0.6 + 0.4 * Math.sin(t * 2 + i); ctx.globalAlpha = tw; holes([[x, y]], 2 + rnd(i) * 2.2); } ctx.restore();
}
/** drifting lamp smoke (soft, never hides the puppets) */
export function smoke(t, a = 0.25) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) softEll((rnd(i) * W + t * 18 * (i % 2 ? 1 : -1) + W) % (W + 400) - 200, 300 + rnd(i * 4) * 1200, 320, 160, '#FFE8C0', a * 0.35);
  ctx.restore();
}
/** a leather card (a choice, a number, a name), centred on x, y */
export function card(x, y, w, h, text, o = {}) {
  ctx.save(); ctx.translate(x, y); if (o.scale) ctx.scale(o.scale, o.scale); if (o.rot) ctx.rotate(o.rot);
  const r = Math.min(w, h) * 0.18, pts = [[-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r]];
  leather(pts, { col: o.col || '#E9C27A', poly: true, edge: 7, holes: 16, glow: o.glow ?? 1, deco: (I, B) => { band(B, -h / 2 + 6, 22, { fillIn: shade(o.col || '#E9C27A', -0.2), dots: '#8E2A1E' }); band(B, h / 2 - 28, 22, { fillIn: shade(o.col || '#E9C27A', -0.2), dots: '#8E2A1E' }); } });
  const lines = String(text).split('\n');
  ctx.fillStyle = o.ink || '#3A1606'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => { const big = i === 0; const px = big ? (o.size || 72) : (o.size2 || 38), F = (n) => `${n}px Yatra, Poppins, sans-serif`;
    ctx.font = F(px); const tw = ctx.measureText(ln).width, max = w - 48; if (tw > max) ctx.font = F(px * max / tw);   // a long word shrinks to stay on the card
    ctx.fillText(ln, 0, (i - (lines.length - 1) / 2) * (o.lh || 70) + (big ? 0 : 6)); });
  ctx.restore();
}
