// Places, all invented, built as layers of cut paper at different depths (parallax). Each set draws its back layers
// and RETURNS a function that draws its front layer (grass near the lens, a door frame...): call it after the people.
//   const front = Sets.villageRoad(t, { gy }); ...people...; front();
// Every set sets the night colour; add lamps / moon as the story needs. Sets fill [-1700, W + 1700] so camera moves never
// show an edge. gy = the floor line (default: 72% down a Short, 80% down a long video).
//   villageRoad (o.road 'side': a road across the frame) · peepalNight · hutInside · hutOutside · haveli · highway · dhaba · cab · hostel · ward · platform · well · forest
import { ctx, W, H, TAU, clamp, lerp, rnd, noise, rad, ellPts, depth, shade, isLong, rgba, softEll, soft } from './lib.js';
import { piece, P, S, box, dot, oval, stroke } from './paper.js';
import { cached } from './cache.js';
import { night, lamp, moon as moonLight } from './light.js';
import { lantern, door, win, nimbu, chulha, charpai, matka, truck, bulb, tube, lampPost, bench, bed, drip, signal, clock } from './props.js';
import { fog, groundMist } from './fx.js';

const X0 = -1700, X1 = () => W + 1700;   // wide enough for long tracking shots
export const floorY = () => (isLong() ? H * 0.8 : H * 0.72);
const fillBack = (col, seed = 1) => piece(P([[X0, -900], [X1(), -900], [X1(), H + 900], [X0, H + 900]], seed, 0), col, { shadow: 0, tex: 0.5, edge: 0 });

// ───────── shared pieces ─────────
export function moonDisc(x, y, r = 95, o = {}) {
  piece(P(ellPts(x, y, r, r, 0, 40), 2, 1.5), '#F1E9CC', { shadow: 30, sx: 0, sy: 0, shadowA: 0.5 });
  ctx.save(); ctx.globalAlpha = 0.12; oval(x - r * 0.3, y - r * 0.1, r * 0.25, r * 0.2, '#8A8470'); oval(x + r * 0.25, y + r * 0.3, r * 0.18, r * 0.14, '#8A8470'); ctx.restore();
  if (o.cloud !== false) piece(P([[x - r * 2, y + r * 0.4], [x + r * 1.8, y + r * 0.2], [x + r * 2.3, y + r * 0.6], [x + r * 1.4, y + r * 0.9], [x - r * 2.2, y + r * 0.85]], 4, 5), o.cloudCol || '#55618C', { shadow: 12 });
  if (o.light !== false) moonLight(x, y, o.light || r * 7, o.k ?? 0.9);
}
export function stars(n = 40, y1 = 700, seed = 3) { ctx.save(); for (let i = 0; i < n; i++) { ctx.globalAlpha = 0.3 + rnd(i * 3 + seed) * 0.5; dot(X0 + rnd(i + seed) * (X1() - X0), -300 + rnd(i * 7 + seed) * (y1 + 300), 1.5 + rnd(i * 5) * 2, '#DDE4FF'); } ctx.restore(); }
export function hills(y, col, seed = 6, amp = 70) {
  const pts = [[X0, H + 900]]; for (let x = X0; x <= X1(); x += 180) pts.push([x, y - amp * (0.5 + 0.5 * Math.sin(x * 0.004 + seed) * Math.cos(x * 0.0017 + seed * 2))]);
  pts.push([X1(), H + 900]); piece(P(pts, seed, 4), col, { shadow: 14 });
}
export function ground(gy, col = '#5D5A4E', seed = 8) { piece(P([[X0, gy], [X1(), gy - 10], [X1(), H + 900], [X0, H + 900]], seed, 4), col, { shadow: 16 }); }
export function hut(x, y, s = 1, o = {}) {
  piece(P([[x - 60 * s, y], [x - 60 * s, y - 52 * s], [x + 60 * s, y - 52 * s], [x + 60 * s, y]], x, 1.5), o.wall || '#6B5444', { shadow: 8 });
  piece(P([[x - 84 * s, y - 46 * s], [x, y - 116 * s], [x + 84 * s, y - 46 * s]], x + 1, 2), o.roof || '#8A6E4C', { shadow: 8 });
  for (let i = 0; i < 6; i++) stroke([[x - 70 * s + i * 24 * s, y - 50 * s], [x - 10 * s + i * 4 * s, y - 104 * s]], 'rgba(40,24,10,0.3)', 2 * s);
  if (o.lit) { piece(box(x - 12 * s, y - 38 * s, 24 * s, 22 * s, x + 2, 0.5), '#FFC870', { shadow: 0 }); lamp(x, y - 27 * s, 120 * s, { k: 0.6, flick: x % 17, glow: true }); }
  else piece(box(x - 12 * s, y - 38 * s, 24 * s, 22 * s, x + 2, 0.5), '#1A1418', { shadow: 0 });
}
export function grassTufts(gy, n = 40, o = {}) {
  const { x0 = X0, x1 = X1(), col = '#3E4A3A', h = 40, seed = 600, depthY = 500 } = o;
  for (let i = 0; i < n; i++) { const y = gy + rnd(i * 9 + seed) * depthY, x = x0 + rnd(i + seed) * (x1 - x0), hh = h * (0.6 + (y - gy) / depthY); piece(P([[x - 20, y], [x - 6, y - hh], [x + 2, y - hh * 0.5], [x + 12, y - hh * 1.1], [x + 22, y]], i + seed, 1), col, { shadow: 6 }); }
}
/** grass close to the lens: dark, soft, moves more than the scene */
export function foreGrass(t, o = {}) {
  const { col = '#1E2620', n = 34, h = 200, seed = 1 } = o;
  depth(o.d ?? 1.35, () => soft(() => {
    for (let i = 0; i < n; i++) { const gx = X0 + 300 + i * (X1() - X0 - 600) / n, gh = h * (0.6 + rnd(i * 3 + seed) * 0.8), sw = noise(t * 0.8, i) * 10, gy = H + 60;
      piece(P([[gx, gy], [gx + 18 + sw, gy - gh], [gx + 30, gy - gh * 0.4], [gx + 50 + sw, gy - gh * 0.9], [gx + 64, gy]], i + seed, 2), col, { shadow: 0, tex: 0, edge: 0 }); }
  }, o.down ?? 5));
}
function leafPts(x, y, r, a) {
  const pts = [[0, -1], [0.55, -0.85], [0.95, -0.35], [0.8, 0.25], [0.35, 0.75], [0, 1.6], [-0.35, 0.75], [-0.8, 0.25], [-0.95, -0.35], [-0.55, -0.85]];
  return pts.map(([u, v]) => [x + (u * Math.cos(a) - v * Math.sin(a)) * r, y + (u * Math.sin(a) + v * Math.cos(a)) * r]);
}
/** the old peepal: buttress roots, big branches, a crown of heart leaves, hanging aerial roots. (x, y) = its foot */
export function peepal(x, y, s = 1, seed = 1, o = {}) {
  cached(`peepal${seed}${x}${y}${s}`, [x - 560 * s, y - 1060 * s, x + 560 * s, y + 40], () => {
    const tr = [[x - 120 * s, y], [x - 60 * s, y - 60 * s], [x - 50 * s, y - 380 * s], [x - 170 * s, y - 640 * s], [x - 120 * s, y - 660 * s], [x - 10 * s, y - 470 * s], [x + 30 * s, y - 700 * s], [x + 80 * s, y - 690 * s], [x + 50 * s, y - 420 * s], [x + 200 * s, y - 600 * s], [x + 230 * s, y - 570 * s], [x + 60 * s, y - 300 * s], [x + 70 * s, y - 50 * s], [x + 150 * s, y]];
    piece(P(tr, seed, 3), o.trunk || '#4A3B30', { shadow: 20 });
    ctx.save(); ctx.strokeStyle = 'rgba(30,20,16,0.5)'; ctx.lineWidth = 3; for (let i = 0; i < 9; i++) { const xx = x + (i - 4) * 12 * s; ctx.beginPath(); ctx.moveTo(xx, y - 10); ctx.bezierCurveTo(xx + 8, y - 120 * s, xx - 10, y - 220 * s, xx + 4, y - 340 * s); ctx.stroke(); } ctx.restore();
    if (o.thread) { for (let k = 0; k < 3; k++) stroke([[x - 64 * s, y - (150 + k * 14) * s], [x + 66 * s, y - (146 + k * 14) * s]], k === 1 ? '#C83A2A' : '#E8DCC0', 3 * s); }   // the sacred thread tied round it (respect, not mockery)
    for (let i = 0; i < 14; i++) { const rx = x + (rnd(seed + i) - 0.5) * 700 * s, top = y - (560 + rnd(i * 3 + seed) * 120) * s, L = (180 + rnd(i * 5) * 380) * s; ctx.save(); ctx.strokeStyle = o.root || '#3B3028'; ctx.lineWidth = (3 + rnd(i * 7) * 3) * s / 0.8; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 4; ctx.beginPath(); ctx.moveTo(rx, top); ctx.bezierCurveTo(rx + 10 * s, top + L * 0.3, rx - 14 * s, top + L * 0.7, rx + 4 * s, top + L); ctx.stroke(); ctx.restore(); }
    const cols = o.leaves || ['#2F4A36', '#3B5A3E', '#466B45', '#2A3F31'];
    for (let i = 0; i < 150; i++) {
      const a = rnd(i * 1.7 + seed) * TAU, d = Math.sqrt(rnd(i * 2.3 + seed)), cx = x + 20 * s + Math.cos(a) * d * 430 * s, cy = y - 760 * s + Math.sin(a) * d * 230 * s;
      piece(P(leafPts(cx, cy, (26 + rnd(i) * 12) * s, rnd(i * 9) * 1.2 - 0.6 + (Math.cos(a) > 0 ? 0.3 : -0.3)), i, 1.2), cols[i % cols.length], { shadow: 8, sx: 3, sy: 5, edge: 1.2, tex: 0.4 });
    }
  });
}
/** a bare dead tree (well, forest, highway) */
export function deadTree(x, y, s = 1, seed = 1, col = '#2E2622') {
  cached(`dead${seed}${x}${y}${s}`, [x - 400 * s, y - 900 * s, x + 400 * s, y + 20], () => {
    piece(P([[x - 50 * s, y], [x - 30 * s, y - 500 * s], [x - 10 * s, y - 760 * s], [x + 20 * s, y - 760 * s], [x + 34 * s, y - 480 * s], [x + 56 * s, y]], seed, 3), col, { shadow: 18 });
    ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 5;
    const br = (x0, y0, a, L, w, k) => { if (k > 3 || L < 20) return; const x1 = x0 + Math.sin(a) * L, y1 = y0 - Math.cos(a) * L; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); br(x1, y1, a - 0.5 - rnd(seed + k + L) * 0.3, L * 0.68, w * 0.62, k + 1); br(x1, y1, a + 0.45 + rnd(seed + k * 3 + L) * 0.3, L * 0.62, w * 0.6, k + 1); };
    for (const [yy, a, L] of [[-420, -0.9, 260], [-560, 0.8, 240], [-700, -0.3, 200], [-720, 0.4, 180]]) br(x, y + yy * s, a, L * s, 18 * s, 0);
    ctx.restore();
  });
}
function wallTex(x0, y0, x1, y1, col, seed = 1) {
  piece(P([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], seed, 2), col, { shadow: 0, tex: 0.7 });
  ctx.save(); ctx.globalAlpha = 0.12; for (let i = 0; i < 26; i++) softEll(x0 + rnd(i + seed) * (x1 - x0), y0 + rnd(i * 3 + seed) * (y1 - y0), 60 + rnd(i * 5) * 120, 30 + rnd(i * 7) * 60, '#000000', 1); ctx.restore();
}

// ───────── 1. the village road at night ─────────
export function villageRoad(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#1B2244', o.nk ?? 1);
  depth(0.08, () => { fillBack('#3A4775'); stars(50, gy - 500); });
  depth(0.12, () => moonDisc(o.moon?.[0] ?? W * 0.24, o.moon?.[1] ?? gy - 860, 95, { light: o.moonR }));
  depth(0.3, () => hills(gy - 420, '#46507A', 6, 70));
  depth(0.45, () => { cached('huts', [X0, gy - 520, X1(), gy - 280], () => { for (let i = 0; i < 14; i++) hut(X0 + 300 + i * (X1() - X0 - 600) / 13 + rnd(i) * 120, gy - 330 + rnd(i * 3) * 20, 0.55 + rnd(i * 5) * 0.3, { lit: false }); });
    if (o.litHut !== false) hut(o.hutX ?? W * 0.3, gy - 320, 0.7, { lit: true }); });
  depth(0.7, () => { ground(gy - 30, '#4E4C44', 7); grassTufts(gy - 30, 30, { depthY: 120, h: 26, col: '#353F35' }); });
  ground(gy, '#5D5A4E', 8);
  const cx = o.pathX ?? W / 2;
  if (o.road === 'side') {   // a dirt road running across the frame (people walk along it in profile)
    piece(P([[X0, gy + 20], [X1(), gy + 10], [X1(), gy + 200], [X0, gy + 210]], 9, 5), '#9A8664', { shadow: 10 });
    cached('ruts', [X0, gy, X1(), gy + 220], () => { for (let i = 0; i < 90; i++) { const x = X0 + rnd(i * 7) * (X1() - X0), y = gy + 30 + rnd(i * 3) * 170; piece(P(ellPts(x, y, 10 + rnd(i) * 12, 5, 0, 10), i + 500, 1), rnd(i * 5) > 0.5 ? '#7E6C50' : '#B09A74', { shadow: 5, sx: 2, sy: 3 }); } });
    grassTufts(gy + 200, 40, { depthY: H + 300 - gy, h: 40 });
  } else {
  piece(P([[cx - 60, gy], [cx + 60, gy], [cx + 420, H + 300], [cx - 420, H + 300]], 9, 5), '#B29C76', { shadow: 10 });
  cached('pebbles' + cx, [cx - 600, gy - 20, cx + 600, H + 320], () => {
    for (let i = 0; i < 60; i++) { const y = gy + 20 + Math.pow(rnd(i * 3), 1.6) * (H + 300 - gy), sx = 0.3 + (y - gy) / 900, x = cx + (rnd(i * 7) - 0.5) * (120 + (y - gy) * 0.8); piece(P(ellPts(x, y, 14 * sx * (1 + rnd(i)), 7 * sx, 0, 10), i + 500, 1), rnd(i * 5) > 0.5 ? '#8E7B5C' : '#C4AE86', { shadow: 6, sx: 2, sy: 3 }); }
    grassTufts(gy, 50, { x0: X0, x1: X1(), depthY: H + 200 - gy, h: 34 });
  });
  }
  if (o.tree !== false) peepal(o.tree ?? W * 0.76, gy + 10, o.treeS ?? 0.8, 3, { thread: true });
  if (o.mist !== false) groundMist(t, gy, { a: 0.22 });
  return () => { if (o.fore !== false) foreGrass(t); };
}

// ───────── 2. under the peepal (close) ─────────
export function peepalNight(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#141833', o.nk ?? 1);
  depth(0.1, () => { fillBack('#2C3458'); stars(30, gy - 600); if (o.moon !== false) moonDisc(o.moon?.[0] ?? W * 0.8, o.moon?.[1] ?? gy - 1000, 80, { light: 1400 }); });
  depth(0.35, () => { hills(gy - 300, '#363E64', 9, 60); });
  ground(gy, '#4E4B40', 8);
  const tx = o.x ?? W * 0.72;
  // the trunk, huge, with its sacred thread
  cached('trunk' + tx, [tx - 500, -900, tx + 500, gy + 60], () => {
    piece(P([[tx - 300, gy + 30], [tx - 160, gy - 80], [tx - 150, gy - 700], [tx - 230, -900], [tx + 260, -900], [tx + 170, gy - 700], [tx + 180, gy - 80], [tx + 320, gy + 30]], 31, 4), '#4A3B30', { shadow: 26 });
    ctx.save(); ctx.strokeStyle = 'rgba(25,16,12,0.55)'; ctx.lineWidth = 4; for (let i = 0; i < 14; i++) { const xx = tx - 140 + i * 21; ctx.beginPath(); ctx.moveTo(xx, gy); ctx.bezierCurveTo(xx + 12, gy - 300, xx - 14, gy - 600, xx + 6, -900); ctx.stroke(); } ctx.restore();
    for (let k = 0; k < 3; k++) stroke([[tx - 158, gy - 420 - k * 20], [tx + 172, gy - 414 - k * 20]], k === 1 ? '#C83A2A' : '#E8DCC0', 5);
    piece(P([[tx - 60, gy - 2], [tx + 60, gy - 2], [tx + 50, gy - 40], [tx - 50, gy - 40]], 33, 2), '#8A7A64', { shadow: 10 });   // a small stone platform
  });
  if (o.diya) { const { diya } = o; }
  // hanging roots and leaves framing the top (they sway a little)
  depth(1.08, () => {
    for (let i = 0; i < 14; i++) { const rx = X0 + 400 + i * (X1() - X0 - 800) / 13 + rnd(i) * 40, L = 260 + rnd(i * 3) * 520, sw = noise(t * 0.4, i) * 14; ctx.save(); ctx.strokeStyle = '#3B3028'; ctx.lineWidth = 8 + rnd(i * 5) * 8; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 6; ctx.beginPath(); ctx.moveTo(rx, -400); ctx.bezierCurveTo(rx + 20, L * 0.4 - 300, rx - 24 + sw, L * 0.7 - 300, rx + 6 + sw * 1.5, L - 300); ctx.stroke(); ctx.restore(); }
    cached('canopy', [X0, -500, X1(), 300], () => { for (let i = 0; i < 60; i++) piece(P(leafPts(X0 + rnd(i) * (X1() - X0), -420 + rnd(i * 3) * 600, 40 + rnd(i * 5) * 16, rnd(i * 7) * 2 - 1), i + 300, 1.4), ['#2F4A36', '#3B5A3E', '#2A3F31'][i % 3], { shadow: 10 }); });
  });
  grassTufts(gy, 30, { depthY: 400 });
  if (o.mist !== false) groundMist(t, gy, { a: 0.28 });
  return () => { if (o.fore) foreGrass(t); };
}

// ───────── 3. inside the hut ─────────
export function hutInside(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#2A1E26', o.nk ?? 1);
  wallTex(X0, -900, X1(), gy, '#9A7452', 11);
  for (let i = 0; i < 7; i++) piece(box(X0 + 200 + i * (X1() - X0 - 400) / 6, -900, 40, 200 + rnd(i) * 40, 70 + i, 2), '#3A2A1C', { shadow: 12 });   // roof beams
  piece(P([[X0, -900], [X1(), -900], [X1(), -650], [X0, -650]], 77, 6), '#5A4030', { shadow: 16 });   // the thatch
  piece(P([[X0, gy], [X1(), gy], [X1(), H + 900], [X0, H + 900]], 12, 3), '#6E5038', { shadow: 18 });   // mud floor
  ctx.save(); ctx.globalAlpha = 0.18; for (let i = 0; i < 8; i++) stroke([[X0, gy + 40 + i * 70], [X1(), gy + 50 + i * 70]], '#3A2618', 4); ctx.restore();
  const dx = o.doorX ?? W * 0.2, wx = o.winX ?? W * 0.72;
  if (o.door !== false) door(dx - 130, gy - 620, 260, 620, { open: o.doorOpen || 0, nimbu: true, t, single: true, inside: o.doorInside });
  if (o.window !== false) win(wx - 110, gy - 760, 220, 200, { sky: '#1A2242', bars: 4, shutters: true, face: o.winFace });
  if (o.clock) clock(o.clock[0], o.clock[1], 0.8, { h: 12, m: 0 });
  if (o.shelf !== false) { piece(box(wx + 220, gy - 520, 300, 22, 80, 1), '#5A3E2A', { shadow: 10 }); matka(wx + 290, gy - 520, 0.6); matka(wx + 420, gy - 520, 0.5); }
  if (o.chulha !== false) chulha(o.chulhaX ?? W * 0.58, gy + 10, 1, { pot: true, light: o.fireR ?? 900, k: o.fireK ?? 1 }, t);
  if (o.cot) charpai(o.cot[0], o.cot[1], o.cot[2] || 1);
  return () => {};
}

/** the family's hut from outside: mud wall, thatch, a door with nimbu-mirchi, a window (o.winLit, o.winFace) */
export function hutOutside(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#1B2244', o.nk ?? 1);
  depth(0.08, () => { fillBack('#36416E'); stars(40, gy - 600); });
  depth(0.12, () => moonDisc(o.moon?.[0] ?? W * 0.85, o.moon?.[1] ?? gy - 1050, 80));
  depth(0.35, () => hills(gy - 380, '#424C78', 5, 60));
  ground(gy, '#5D5A4E', 8);
  const hx = o.x ?? W * 0.55, hw = 900, hh = 620;
  cached('hutO' + hx, [hx - hw / 2 - 200, gy - hh - 420, hx + hw / 2 + 200, gy + 40], () => {
    piece(P([[hx - hw / 2, gy + 10], [hx - hw / 2, gy - hh], [hx + hw / 2, gy - hh], [hx + hw / 2, gy + 10]], 141, 3), '#8A6A4E', { shadow: 22 });
    ctx.save(); ctx.globalAlpha = 0.14; for (let i = 0; i < 18; i++) softEll(hx - hw / 2 + rnd(i) * hw, gy - rnd(i * 3) * hh, 60 + rnd(i * 5) * 80, 30 + rnd(i * 7) * 40, '#000', 1); ctx.restore();
    piece(P([[hx - hw / 2 - 160, gy - hh + 40], [hx, gy - hh - 380], [hx + hw / 2 + 160, gy - hh + 40]], 142, 6), '#7A5E3A', { shadow: 22 });
    for (let i = 0; i < 26; i++) stroke([[hx - hw / 2 - 140 + i * 46, gy - hh + 30], [hx - 60 + i * 5, gy - hh - 340]], 'rgba(40,24,10,0.3)', 3);
    piece(P([[hx - hw / 2 - 160, gy - hh + 40], [hx + hw / 2 + 160, gy - hh + 40], [hx + hw / 2 + 140, gy - hh + 70], [hx - hw / 2 - 140, gy - hh + 70]], 143, 3), '#5A4228', { shadow: 10 });
  });
  door(hx - hw / 2 + 110, gy - 440, 220, 440, { open: o.doorOpen || 0, nimbu: true, t, single: true });
  win(hx + 120, gy - 440, 200, 170, { lit: o.winLit !== false, bars: 3, shutters: true, face: o.winFace, light: o.winLight || 700, k: o.winK ?? 0.85 });
  grassTufts(gy, 40, { depthY: 500, h: 36 });
  if (o.mist !== false) groundMist(t, gy, { a: 0.2 });
  return () => { if (o.fore !== false) foreGrass(t); };
}

// ───────── 4. the haveli corridor ─────────
export function haveli(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#1E1A2E', o.nk ?? 1);
  const vx = o.vx ?? W / 2, vy = gy - (isLong() ? 360 : 520);
  wallTex(X0, -900, X1(), H + 900, '#6E5A4A', 21);
  // arches receding to the vanishing point
  for (let k = 5; k >= 0; k--) {
    const sc = Math.pow(0.66, k), aw = 900 * sc, ah = 1300 * sc, cx = vx, by = lerp(vy, gy + 300, sc);
    depth(lerp(0.4, 1, sc), () => {
      const col = shade('#8A705A', -0.1 * k);
      const L = cx - aw / 2, R = cx + aw / 2, top = by - ah;
      piece(P([[L - 140 * sc, top - 200 * sc], [R + 140 * sc, top - 200 * sc], [R + 140 * sc, by], [R, by], [R, top + aw * 0.35], [cx, top], [L, top + aw * 0.35], [L, by], [L - 140 * sc, by]], 22 + k, 3), col, { shadow: 22 });
      for (const px of [L - 70 * sc, R + 70 * sc]) { piece(box(px - 40 * sc, top + 40 * sc, 80 * sc, by - top - 40 * sc, 30 + k, 1.5), shade(col, -0.15), { shadow: 12 }); }
      if (k === 1 && o.lamp !== false) { lantern(cx, top + aw * 0.16, 1.1 * sc, { light: 900 * sc, swing: 0.08 }, t); }
    });
  }
  piece(P([[X0, gy], [X1(), gy], [X1(), H + 900], [X0, H + 900]], 23, 3), '#4A3A30', { shadow: 16 });
  ctx.save(); ctx.globalAlpha = 0.25; for (let i = -8; i <= 8; i++) stroke([[vx + i * 30, vy + 40], [vx + i * 400, H + 600]], '#2A1E16', 3); ctx.restore();
  return () => {};
}

// ───────── 5. the highway at night (side view) ─────────
export function highway(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#161C36', o.nk ?? 1);
  depth(0.08, () => { fillBack('#2A3260'); stars(60, gy - 400); });
  if (o.moon !== false) depth(0.12, () => moonDisc(o.moon?.[0] ?? W * 0.7, o.moon?.[1] ?? gy - (isLong() ? 700 : 900), 80, { light: 1300 }));
  depth(0.25, () => hills(gy - 300, '#313A66', 4, 90));
  const scroll = (o.speed || 0) * t;
  depth(0.5, () => { const sp = 700, off = (scroll * 0.5) % sp; for (let i = -2; i < (X1() - X0) / sp + 2; i++) deadTree(X0 + i * sp - off + 200, gy - 150, 0.55, 7 + ((i + Math.floor(scroll * 0.5 / sp)) % 3 + 3) % 3, '#262036'); });
  ground(gy - 120, '#3A3A3A', 31);
  piece(P([[X0, gy - 120], [X1(), gy - 125], [X1(), gy + 200], [X0, gy + 200]], 32, 2), '#2A2A2E', { shadow: 10 });   // the road
  { const sp = 360, off = scroll % sp; for (let i = -2; i < (X1() - X0) / sp + 2; i++) piece(box(X0 + i * sp - off, gy + 30, 180, 16, 40 + i, 1), '#D8D0B0', { shadow: 2 }); }
  piece(P([[X0, gy + 200], [X1(), gy + 200], [X1(), H + 900], [X0, H + 900]], 33, 4), '#3E3A30', { shadow: 16 });
  { const sp = 1400, off = scroll % sp; for (let i = -1; i < (X1() - X0) / sp + 2; i++) { const kx = X0 + i * sp - off + 600; piece(P([[kx - 40, gy - 120], [kx - 40, gy - 230], [kx, gy - 260], [kx + 40, gy - 230], [kx + 40, gy - 120]], 41 + i, 1.5), '#E8E2D0', { shadow: 8 }); piece(P([[kx - 40, gy - 230], [kx, gy - 260], [kx + 40, gy - 230], [kx + 40, gy - 210], [kx - 40, gy - 210]], 42 + i, 1), '#D0A020', { shadow: 0 }); } }
  return () => { if (o.fore !== false) foreGrass(t, { col: '#161A16', h: 160 }); };
}
/** the dhaba: a lit roadside eatery with a tin roof, charpais and a stove */
export function dhaba(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#161C36', o.nk ?? 1);
  depth(0.08, () => { fillBack('#2A3260'); stars(50, gy - 400); });
  depth(0.25, () => hills(gy - 300, '#313A66', 5, 90));
  ground(gy, '#4A4236', 51);
  const x = o.x ?? W / 2;
  piece(P([[x - 520, gy], [x - 520, gy - 460], [x + 520, gy - 460], [x + 520, gy]], 52, 3), '#8A6A4A', { shadow: 20 });
  piece(P([[x - 600, gy - 440], [x - 560, gy - 560], [x + 560, gy - 560], [x + 600, gy - 440]], 53, 3), '#6A7078', { shadow: 18 });
  for (let i = 0; i < 12; i++) stroke([[x - 560 + i * 100, gy - 556], [x - 590 + i * 104, gy - 444]], 'rgba(30,30,40,0.4)', 4);
  piece(box(x - 300, gy - 400, 600, 300, 54, 2), '#2A1A12', { shadow: 6 });
  piece(box(x - 230, gy - 520, 460, 70, 55, 2), '#C83A2A', { shadow: 10 });
  ctx.save(); ctx.font = `700 44px Yatra, Poppins`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#F6E3B4'; ctx.fillText(o.name || 'शेरू ढाबा', x, gy - 484); ctx.restore();
  chulha(x + 160, gy - 100, 0.9, { light: 900 }, t);
  charpai(x - 700, gy - 40, 0.9); charpai(x + 760, gy - 40, 0.9);
  bulb(x - 200, gy - 420, 1, { wire: 40, light: 1000, flick: o.flick }, t);
  bulb(x + 300, gy - 420, 1, { wire: 40, light: 900 }, t);
  return () => {};
}
/** inside a truck's cab at night: the windscreen shows the road (o.road fn, or headlights on an empty road) */
export function cab(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#121628', o.nk ?? 1);
  const top = H * 0.08, bot = H * 0.55, l = -200, r = W + 200;
  // the view through the windscreen
  ctx.save(); ctx.beginPath(); ctx.rect(l, top, r - l, bot - top); ctx.clip();
  fillBack('#1E2448');
  const vx = W / 2, vy = top + (bot - top) * 0.45, sp = (o.speed ?? 1) * t;
  piece(P([[X0, vy], [X1(), vy], [X1(), bot + 200], [X0, bot + 200]], 61, 2), '#20222A', { shadow: 0 });
  piece(P([[vx - 20, vy], [vx + 20, vy], [vx + 900, bot + 200], [vx - 900, bot + 200]], 62, 2), '#34343C', { shadow: 6 });
  for (let i = 0; i < 6; i++) { const k = ((i / 6 + sp * 0.6) % 1), y = lerp(vy, bot + 100, k * k), w = lerp(3, 40, k * k); ctx.fillStyle = '#D8D0B0'; ctx.fillRect(vx - w / 2, y, w, lerp(4, 90, k * k)); }
  for (let i = 0; i < 8; i++) { const k = ((i / 8 + sp * 0.4) % 1), y = lerp(vy, bot + 200, k * k), side = i % 2 ? 1 : -1, x = vx + side * lerp(40, 1400, k * k), sc = lerp(0.05, 1.2, k * k); piece(P([[x - 30 * sc, y], [x - 10 * sc, y - 500 * sc], [x + 14 * sc, y - 500 * sc], [x + 30 * sc, y]], 63 + i, 1), '#1A1622', { shadow: 0 }); }
  if (o.road) o.road(vx, vy, bot);
  ctx.restore();
  lamp(vx, bot - 40, 900, { k: 1, col: 'warm', glow: false });
  // the cab around it: dashboard, pillars, roof, wheel, a hanging charm
  piece(P([[X0, -900], [X1(), -900], [X1(), top], [X0, top]], 64, 3), '#3A2E28', { shadow: 18 });
  piece(P([[l, top], [l + 160, top], [l + 260, bot], [l, bot]], 65, 2), '#4A3A30', { shadow: 18 });
  piece(P([[r, top], [r - 160, top], [r - 260, bot], [r, bot]], 66, 2), '#4A3A30', { shadow: 18 });
  piece(P([[X0, bot], [X1(), bot], [X1(), H + 900], [X0, H + 900]], 67, 3), '#5A4636', { shadow: 22 });
  ctx.save(); ctx.globalAlpha = 0.3; for (let i = 0; i < 6; i++) stroke([[X0, bot + 30 + i * 22], [X1(), bot + 30 + i * 22]], '#2A1E16', 3); ctx.restore();
  for (let i = 0; i < 3; i++) { oval(W * 0.3 + i * 90, bot + 70, 24, 24, '#1A1A1E'); oval(W * 0.3 + i * 90, bot + 70, 16, 16, i === 1 ? '#C8E880' : '#E8C080'); }
  if (o.charm !== false) { const sw = Math.sin(t * 2.4) * 0.15; ctx.save(); ctx.translate(W * 0.62, top + 10); ctx.rotate(sw); nimbu(0, 0, 0.8, 0); ctx.restore(); }
  return () => {
    if (o.wheel !== false) { const wx = o.wheelX ?? W * 0.35, wy = H * 0.72, R = isLong() ? 260 : 300; ctx.save(); ctx.lineWidth = 34; ctx.strokeStyle = '#1A1A1E'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10; ctx.beginPath(); ctx.ellipse(wx, wy, R, R * 0.42, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(wx - R, wy); ctx.lineTo(wx + R, wy); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy + R * 0.42); ctx.stroke(); ctx.restore(); }
  };
}

// ───────── 6. the hostel corridor ─────────
export function hostel(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#141C2A', o.nk ?? 1);
  wallTex(X0, -900, X1(), gy, '#A8B0A0', 71);
  piece(P([[X0, gy - 260], [X1(), gy - 260], [X1(), gy], [X0, gy]], 72, 2), '#5A7068', { shadow: 6 });   // the painted dado
  const sp = isLong() ? 520 : 460;
  for (let i = -2; i < (X1() - X0) / sp; i++) { const dx = X0 + 200 + i * sp; door(dx, gy - 560, 220, 560, { col: '#6A5038', open: o.openDoor === i ? (o.open ?? 0.4) : 0, single: true }); ctx.save(); ctx.font = '600 34px Poppins'; ctx.fillStyle = '#E8E2D0'; ctx.textAlign = 'center'; ctx.fillText(String(200 + i + 4), dx + 110, gy - 600); ctx.restore(); }
  piece(P([[X0, gy], [X1(), gy], [X1(), H + 900], [X0, H + 900]], 73, 2), '#6A6A64', { shadow: 16 });
  ctx.save(); ctx.globalAlpha = 0.2; for (let i = -20; i < 40; i++) stroke([[X0 + i * 120, gy], [X0 + i * 120 - 300, H + 900]], '#2A2A2A', 3); ctx.restore();
  for (const tx of o.tubes || [W * 0.25, W * 0.8]) tube(tx, gy - 760, 220, { flick: o.flick === tx ? 7 : undefined, light: 800, k: 0.5 }, t);
  return () => {};
}

// ───────── 7. the night ward ─────────
export function ward(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#10201E', o.nk ?? 1);
  wallTex(X0, -900, X1(), gy, '#B8C8C0', 81);
  piece(P([[X0, gy], [X1(), gy], [X1(), H + 900], [X0, H + 900]], 82, 2), '#8A948E', { shadow: 16 });
  ctx.save(); ctx.globalAlpha = 0.18; for (let i = -10; i < 30; i++) { stroke([[X0 + i * 160, gy], [X0 + i * 160, H + 900]], '#2A3A34', 2); stroke([[X0, gy + i * 90], [X1(), gy + i * 90]], '#2A3A34', 2); } ctx.restore();
  const beds = o.beds || [W * 0.25, W * 0.8];
  for (const bx of beds) { bed(bx, gy, 0.9, { body: o.bodies }); drip(bx - 330, gy, 0.9); }
  if (o.curtain) { const cx = o.curtain, sw = noise(t * 0.5, 4) * 10; for (let i = 0; i < 8; i++) piece(P([[cx + i * 40 + sw * (i / 8), gy - 1000], [cx + i * 40 + 40, gy - 1000], [cx + i * 40 + 42 + sw, gy - 120], [cx + i * 40 + sw, gy - 120]], 85 + i, 1), i % 2 ? '#8AB0A0' : '#7AA090', { shadow: 10 }); }
  tube(o.tube ?? W * 0.5, gy - 900, 260, { col: [150, 200, 180], flick: o.flick, light: 900, k: 0.55 }, t);
  return () => {};
}

// ───────── 8. the railway platform ─────────
export function platform(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#141830', o.nk ?? 1);
  depth(0.08, () => { fillBack('#262C52'); stars(40, gy - 500); });
  depth(0.3, () => hills(gy - 360, '#2E3460', 8, 50));
  depth(0.6, () => { piece(P([[X0, gy - 160], [X1(), gy - 160], [X1(), gy - 120], [X0, gy - 120]], 91, 2), '#3A3A40', { shadow: 6 }); for (let i = 0; i < 40; i++) piece(box(X0 + i * 140, gy - 150, 18, 30, 92 + i, 1), '#4A3A2A', { shadow: 3 }); stroke([[X0, gy - 145], [X1(), gy - 145]], '#8A8A90', 6); stroke([[X0, gy - 128], [X1(), gy - 128]], '#8A8A90', 6); });
  piece(P([[X0, gy - 60], [X1(), gy - 60], [X1(), H + 900], [X0, H + 900]], 93, 2), '#7A7468', { shadow: 18 });
  piece(box(X0, gy - 70, X1() - X0, 26, 94, 1), '#D8C040', { shadow: 4 });
  const bx = o.board ?? W * 0.62;
  piece(box(bx - 200, gy - 760, 400, 130, 95, 2), '#E8E2C8', { shadow: 14 }); for (const dx of [-160, 160]) piece(box(bx + dx - 8, gy - 630, 16, 570, 96 + dx, 1), '#2A2A30', { shadow: 8 });
  ctx.save(); ctx.font = '700 64px Yatra, Poppins'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1A1A2A'; ctx.fillText(o.name || 'सुनपुर', bx, gy - 704); ctx.restore();
  bench(o.bench ?? W * 0.3, gy - 40, 1);
  lampPost(o.post ?? W * 0.08, gy - 40, 1, { flick: o.flick, light: 1100 }, t);
  if (o.signal !== false) depth(0.6, () => signal(o.sig ?? W * 0.9, gy - 140, 0.8, { red: true }));
  return () => {};
}

// ───────── 9. the old well ─────────
export function well(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#161A34', o.nk ?? 1);
  depth(0.08, () => { fillBack('#323A68'); stars(50, gy - 400); });
  depth(0.12, () => moonDisc(o.moon?.[0] ?? W * 0.2, o.moon?.[1] ?? gy - 900, 110, { light: 1500, k: 1 }));
  depth(0.35, () => hills(gy - 260, '#3A4270', 3, 60));
  ground(gy, '#4E4A3C', 101); grassTufts(gy, 50, { depthY: 600, col: '#3A4232' });
  if (o.tree !== false) deadTree(o.treeX ?? W * 0.85, gy + 10, 0.9, 5);
  const wx = o.x ?? W / 2, wy = gy + 120;
  piece(P(ellPts(wx, wy - 150, 300, 70, 0, 36), 102, 2), '#0A0A10', { shadow: 0 });
  return () => {   // the near half of the rim, the crossbar and the bucket: in front of whatever rises from the well
    piece(P([[wx - 300, wy - 150], [wx - 296, wy], [wx - 200, wy + 50], [wx, wy + 70], [wx + 200, wy + 50], [wx + 296, wy], [wx + 300, wy - 150], [wx + 200, wy - 100], [wx, wy - 80], [wx - 200, wy - 100]], 103, 3), '#7A7266', { shadow: 18 });
    ctx.save(); ctx.globalAlpha = 0.35; for (let i = 0; i < 8; i++) stroke([[wx - 290 + i * 80, wy - 120], [wx - 290 + i * 80, wy + 40]], '#3A3630', 3); stroke([[wx - 296, wy - 60], [wx + 296, wy - 60]], '#3A3630', 3); ctx.restore();
    for (const dx of [-260, 260]) piece(box(wx + dx - 14, wy - 520, 28, 380, 104 + dx, 1.5), '#4A3A2A', { shadow: 12 });
    piece(box(wx - 290, wy - 540, 580, 30, 106, 1.5), '#4A3A2A', { shadow: 12 });
    const sw = Math.sin(t * 1.1) * 8; stroke([[wx, wy - 520], [wx + sw, wy - 340]], '#C8B890', 4);
    piece(P([[wx - 40 + sw, wy - 340], [wx + 40 + sw, wy - 340], [wx + 32 + sw, wy - 280], [wx - 32 + sw, wy - 280]], 107, 1), '#6A6A70', { shadow: 10 });
  };
}

// ───────── 10. the forest ─────────
export function forest(t, o = {}) {
  const gy = o.gy ?? floorY(); night(o.night || '#10182A', o.nk ?? 1);
  depth(0.1, () => fillBack('#202A44'));
  for (const [d, col, n, w] of [[0.3, '#2A3450', 14, 40], [0.55, '#222A40', 10, 70], [0.8, '#1A2030', 8, 110]]) depth(d, () => {
    for (let i = 0; i < n; i++) { const x = X0 + rnd(i * 3 + d * 10) * (X1() - X0); piece(P([[x - w / 2, gy + 40], [x - w / 2 + 10, -900], [x + w / 2 - 10, -900], [x + w / 2, gy + 40]], i + d * 100, 3), col, { shadow: 14 }); }
    fog(t, { y: gy - 200, a: 0.18, seed: d * 10 });
  });
  ground(gy, '#2E3428', 111);
  piece(P([[W / 2 - 120, gy], [W / 2 + 120, gy], [W / 2 + 600, H + 300], [W / 2 - 600, H + 300]], 112, 5), '#5A5040', { shadow: 10 });
  grassTufts(gy, 40, { depthY: 600, col: '#26302A' });
  return () => { depth(1.3, () => { for (let i = 0; i < 2; i++) { const x = i ? W + 120 : -120; piece(P([[x - 140, H + 300], [x - 120, -900], [x + 120, -900], [x + 140, H + 300]], 120 + i, 4), '#0C1018', { shadow: 20 }); } }); };
}
