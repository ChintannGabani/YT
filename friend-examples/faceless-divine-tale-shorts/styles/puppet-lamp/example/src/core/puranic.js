// Purana and epic places, in leather (added 2026-12-22): the cities, battlefields, courts, the roads of the afterlife and
// the great visions. Exported through Sets (sets.js). Scenes fill the frame and RETURN front() (call it after the
// puppets), like the other scenes; pieces stand on the floor at (x, y). Every scene asks for its own background sound
// (sound.js), so the soundtrack follows the picture by itself.
//
//   Scenes
//     dwaraka(t, o)        the golden city on the sea; o.sink 0..1 sinks it under rising waves (the end of Dwaraka);
//                          o.terrace: false = open water in front (no stone floor)
//     battlefield(t, o)    after the war: pyres, broken chariots, torn banners, arrows in the earth, smoke; o.crows
//     shoreCamp(t, o)      tents on a sea shore with a camp fire (the Yadavas at Prabhas, an army camp by the sea)
//     throneRoom(t, o)     a rich palace room: carved pillars, drapes, lamps, a throne on a dais (o.throne x, false = none)
//     court(t, o)          throneRoom + rows of seated courtiers on both sides; o.yama: true = Yama's court (red, dark)
//     yamaPuri(t, o)       Yama's city on the horizon, red glow, fog, the road to its gate
//     longRoad(t, o)       a road to the horizon: o.kind 'fire' (the southern road: embers, thorns, flames) |
//                          'flowers' (the eastern road: flowering trees, lamps, falling petals) | 'plain'; o.gate
//     vaitarani(t, o)      the dark river of the afterlife, mist, a small boat (o.boat x | false)
//     reading(t, o)        a home courtyard at night, a pandit reading the Purana to a family (the 13 days)
//     snowVillage(t, o)    a Himalayan village in snow: pines, snowy roofs, falling snow (Kalapa, Shambhala)
//     hilltop(t, o)        a lone hill against the sky, for a rider (Kalki): front.top = the y to stand on
//     courtroom(t, o)      a court of law today (a bridge from the old story to now): bench, railings, fans
//   Visions
//     vishwaroop(x, y, s, t, o)   the cosmic form: many heads and arms, rings of tiny beings, sun and moon, rays
//                                 (o.k 0..1 reveal, o.look (default Vishnu/Krishna), o.heads, o.arms)
//     spiritSerpent(from, to, k, t, o)  a white serpent of light leaving a body for the sea (Shesha leaving Balarama)
//   People
//     peopleRow(t, o)      a row of people in many colours (o.n, o.x0, o.x1, o.y, o.s, o.seat, o.pose, o.flip, o.looks)
//   Pieces
//     skyline(y, s, o) · pyre(x, y, s, t, o) · brokenChariot(x, y, s, o) · wheel(x, y, r, o) · banner(x, y, s, t, o) ·
//     arrowsStuck(x, y, n, s, o) · tent(x, y, s, t, o) · throne(x, y, s, o) (returns the seat's y) · boat(x, y, s, t, o) ·
//     pine(x, y, s, o) · parijata(x, y, s, t, o) · thorns(x, y, s, o) · sprout(x, y, s, t, o) · pyau(x, y, s, t, o) ·
//     woodpile(x, y, s, o)
//   Effects
//     fog(t, o) · embers(t, o) · snow(t, o) · focusDim(x, y, r, a) (screen: everything dark but a circle) ·
//     split(drawA, drawB, o) (two scenes at once: top/bottom in a Short, left/right in a long video; o.camA, o.camB,
//     o.k 0..1 slides the second in) · curtain(k, t) (main.js: the red curtain at the start and end, script "curtain")
import { ctx, W, H, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, softEll, depth, CAM, camMatrix, VIEW, eo, eio } from './lib.js';
import { leather, strip, inkLine, band, pleats, dotField, holes, ellPts, holeRosette, holeLine, LIGHT, INK } from './leather.js';
import { flame, puppet } from './puppet.js';
import * as St from './stage.js';
import * as K from './cast.js';
import { GY, haze, motes, fore, mountains, banyan, farTemple, lampPost, fgPlants, fgLamps, fgCurtains, fgPillars, fgRocks, fgReeds, ghost } from './sets.js';
import { flames, bonfire, waves, palm } from './pieces.js';
import { house, courtyard } from './places.js';
import { serpent } from './creatures.js';
import { godRays, birds } from './fx.js';
import { bed, hit, isNight } from './sound.js';

const GOLD = '#E3A93A';

// ───────────── pieces ─────────────
/** towers and domes in a row (a city): o.col, o.win (window light), o.n, o.seed, o.dark, o.span [x0, x1], o.flags, o.t */
export function skyline(y, s = 1, o = {}) {
  const n = o.n ?? 10, col = o.col || '#C9962E', dk = o.dark || 0, seed = o.seed ?? 3, win = o.win ?? '#FFC060', [X0, X1] = o.span || [-800, W + 800], t = o.t ?? 0;
  for (let i = 0; i < n; i++) {
    const bx = lerp(X0, X1, (i + 0.5) / n) + (rnd(i * seed + 1) - 0.5) * 90, kind = Math.floor(rnd(i * 7.1 + seed) * 3), h = (200 + rnd(i * 3.3 + seed) * 280) * s, wv = (64 + rnd(i * 5.1 + seed) * 50) * s;
    let P, top;
    if (kind === 0) { P = [[-wv, 0], [wv, 0], [wv, -h * 0.45], [wv * 0.8, -h * 0.7], [wv * 0.45, -h * 0.92], [0, -h], [-wv * 0.45, -h * 0.92], [-wv * 0.8, -h * 0.7], [-wv, -h * 0.45]]; top = -h; }
    else if (kind === 1) { P = [[-wv, 0], [wv, 0], [wv, -h * 0.6], [wv * 0.85, -h * 0.66], [wv * 0.75, -h * 0.82], [wv * 0.35, -h * 0.95], [0, -h], [-wv * 0.35, -h * 0.95], [-wv * 0.75, -h * 0.82], [-wv * 0.85, -h * 0.66], [-wv, -h * 0.6]]; top = -h; }
    else { P = []; const tiers = 4; for (let k = 0; k < tiers; k++) { const f = 1 - k * 0.2; P.push([wv * f, -h * k / tiers], [wv * f, -h * (k + 0.85) / tiers]); } P.push([wv * 0.25, -h], [-wv * 0.25, -h]); for (let k = tiers - 1; k >= 0; k--) { const f = 1 - k * 0.2; P.push([-wv * f, -h * (k + 0.85) / tiers], [-wv * f, -h * k / tiers]); } top = -h; }
    ctx.save(); ctx.translate(bx, y);
    leather(P, { col: shade(col, (rnd(i) - 0.5) * 0.18), poly: kind === 2, dark: dk, holes: 16, edge: 5, deco: (I, B) => {
      band(B, -h * 0.3, 14 * s, { fillIn: shade(col, 0.22), zig: false, dots: shade(col, -0.4) });
      for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) {   // arched windows lit from inside
        const wx = c * wv * 0.5, wy = -h * (0.12 + r * 0.16), ww = 11 * s, wh = 24 * s;
        ctx.fillStyle = '#1A0A04'; ctx.beginPath(); ctx.moveTo(wx - ww, wy); ctx.lineTo(wx - ww, wy - wh); ctx.quadraticCurveTo(wx, wy - wh - ww * 1.6, wx + ww, wy - wh); ctx.lineTo(wx + ww, wy); ctx.fill();
        if (win) softEll(wx, wy - wh * 0.5, ww * 1.4, wh * 0.9, win, (0.6 + 0.3 * Math.sin(t * 2 + i + r + c)) * (1 - dk * 0.6));
      }
    } });
    leather(ellPts(0, top - 14 * s, 9 * s, 13 * s, 10), { col: GOLD, edge: 2, holes: 0, dark: dk });   // the kalash finial
    if (o.flags) { inkLine([[0, top - 22 * s], [0, top - 80 * s]], 2.4 * s, INK); const w = Math.sin(t * 4 + i) * 6 * s; leather([[0, top - 80 * s], [42 * s, top - 70 * s + w], [0, top - 58 * s]], { col: '#D8452E', poly: true, edge: 2, holes: 0, dark: dk }); }
    ctx.restore();
  }
}
/** a funeral pyre: crossed logs, flames, a column of smoke (no body is ever shown) */
export function pyre(x, y, s = 1, t = 0, o = {}) {
  bed('fire');
  const dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) {
    const yy = -r * 30, ln = 300 - r * 26, ang = (r % 2 ? 0.06 : -0.06) * (c ? 1 : -1);
    ctx.save(); ctx.translate(0, yy - c * 12); ctx.rotate(ang);
    leather([[-ln / 2, -13], [ln / 2, -13], [ln / 2 + 8, 0], [ln / 2, 13], [-ln / 2, 13], [-ln / 2 - 8, 0]], { col: shade('#5A3A22', -0.06 * c), poly: true, edge: 3, holes: 0, dark: dk, glow: 0.3, deco: (I, B) => inkLine([[B.x0 + 10, B.cy], [B.x1 - 10, B.cy + 2]], 1.6, rgba(INK, 0.5)) });
    ctx.restore();
  }
  if (o.fire !== 0) { ctx.save(); ctx.translate(0, -150); ctx.scale(1.25 * (o.fire ?? 1), 1.3 * (o.fire ?? 1)); flames(t, 1.1, x); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -170, 260, 200, '#FF8A3A', 0.45 * (1 - dk * 0.5)); ctx.restore();
  for (let k = 0; k < 4; k++) { const u = ((t * 0.12 + k / 4) % 1); softEll(noise(t * 0.3 + k, 5) * 60 + u * 40, -360 - u * 700, 90 + u * 140, 70 + u * 110, '#3A2A28', 0.32 * (1 - u)); }
  ctx.restore();
}
/** a chariot wheel: rim, spokes, hub (o.flat: lying on the ground, seen from above-ish) */
export function wheel(x, y, r, o = {}) {
  const dk = o.dark || 0, n = o.spokes ?? 10, ry = o.flat ? r * 0.32 : r;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? 0);
  for (let i = 0; i < n; i++) { const a = i / n * TAU + (o.turn ?? 0); if (o.broken && i % 4 === 1) continue; leather(strip([[0, 0], [Math.cos(a) * r * 0.92, Math.sin(a) * ry * 0.92]], 10, 7), { col: '#6A4428', edge: 2, holes: 0, dark: dk, glow: 0.2 }); }
  const R = []; const gapA = o.broken ? 0.9 : 0; for (let i = 0; i <= 40; i++) { const a = gapA + i / 40 * (TAU - gapA * 1.4); R.push([Math.cos(a) * r, Math.sin(a) * ry]); }
  leather(strip(R, 20, 20), { col: '#7A4E2C', edge: 3, holes: 10, dark: dk, deco: (I, B) => dotField(B, 26, { col: rgba(GOLD, 0.6), r: 3 }) });
  leather(ellPts(0, 0, r * 0.16, ry * 0.16, 14), { col: GOLD, edge: 3, holes: 0, dark: dk });
  ctx.restore();
}
/** a broken chariot after the battle: the box tipped over, one wheel standing, one fallen, the pole snapped */
export function brokenChariot(x, y, s = 1, o = {}) {
  const dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
  wheel(170, -30, 120, { flat: true, dark: dk + 0.15, rot: 0.1 });
  inkLine([[-200, -60], [-420, 10]], 16, '#4A2E1A'); inkLine([[-430, 12], [-470, 4]], 12, '#4A2E1A');   // the snapped pole
  ctx.save(); ctx.rotate(-0.22);
  leather([[-200, -200], [150, -230], [180, -60], [-180, -40]], { col: '#8A5A2E', poly: true, edge: 5, holes: 18, dark: dk, deco: (I, B) => { band(B, B.y0 + 14, 22, { fillIn: GOLD, dots: '#8E2A1E' }); pleats(B, 30, { w: 2 }); } });
  leather([[-190, -320], [-160, -320], [-150, -200], [-180, -200]], { col: '#6A4428', poly: true, edge: 3, holes: 0, dark: dk });
  ctx.restore();
  wheel(-110, -120, 130, { dark: dk, broken: true, rot: 0.3 });
  ctx.restore();
}
/** a war banner on a pole, torn, waving (o.col, o.flip, o.torn) */
export function banner(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0, col = o.col || '#B3261E';
  ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s); ctx.rotate(o.lean ?? 0.05);
  leather([[-6, 0], [6, 0], [4, -520], [-4, -520]], { col: '#5A3A22', poly: true, edge: 2, holes: 0, dark: dk });
  const w = (k) => Math.sin(t * 3.4 + k) * 14 + noise(t, k) * 8;
  leather([[4, -510], [120, -500 + w(1)], [190, -480 + w(2)], [140, -460 + w(3)], [200, -430 + w(4)], [110, -410 + w(5)], [4, -400]], { col, edge: 3, holes: 8, dark: dk, deco: (I, B) => band(B, B.y0 + 10, 12, { fillIn: GOLD, zig: false }) });
  ctx.restore();
}
/** arrows stuck in the ground */
export function arrowsStuck(x, y, n = 5, s = 1, o = {}) {
  for (let i = 0; i < n; i++) {
    const ax = x + (rnd(i * 3.7 + (o.seed ?? 1)) - 0.5) * 260 * s, a = -0.5 + rnd(i * 5.3) * 0.9, L = (120 + rnd(i) * 60) * s;
    ctx.save(); ctx.translate(ax, y + rnd(i * 2.1) * 20 * s); ctx.rotate(a);
    inkLine([[0, 0], [0, -L]], 4 * s, '#4A2E1A');
    leather([[0, -L], [-10 * s, -L + 26 * s], [0, -L + 18 * s], [10 * s, -L + 26 * s]], { col: '#D9CDB4', poly: true, edge: 2, holes: 0, glow: 0 });
    ctx.restore();
  }
}
/** a camp tent with a lit doorway (o.col, o.stripe, o.lit) */
export function tent(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0, col = o.col || '#E3D3A8';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  inkLine([[-230, 0], [-150, -200]], 2, rgba(INK, 0.8)); inkLine([[230, 0], [150, -200]], 2, rgba(INK, 0.8));   // guy ropes
  leather([[-200, 0], [200, 0], [150, -180], [0, -330], [-150, -180]], { col, poly: true, edge: 5, holes: 16, dark: dk, deco: (I, B) => {
    for (let k = -3; k <= 3; k++) inkLine([[k * 60, 0], [k * 10, -330]], 10, rgba(o.stripe || '#B3261E', 0.5));
    band(B, -60, 18, { fillIn: o.stripe || '#B3261E', zig: false, dots: GOLD });
  } });
  leather([[-55, 0], [55, 0], [0, -150]], { col: '#2A1408', poly: true, edge: 3, holes: 0, glow: 0.4, dark: dk, deco: () => { if (o.lit !== false) softEll(0, -40, 70, 90, '#FFC060', 0.85); } });
  inkLine([[0, -330], [0, -400]], 4, '#4A2E1A'); const w = Math.sin(t * 4 + x) * 6;
  leather([[0, -400], [56, -388 + w], [0, -372]], { col: o.flag || '#E07B2A', poly: true, edge: 2, holes: 0, dark: dk });
  ctx.restore();
}
/** a throne on a two-step dais; returns the y of the seat (a seated puppet's waist = that - 40·s) */
export function throne(x, y, s = 1, o = {}) {
  const dk = o.dark || 0, col = o.col || GOLD, cush = o.cushion || '#B3261E';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-300, 30], [300, 30], [280, -20], [-280, -20]], { col: '#7A4A2A', poly: true, edge: 4, holes: 16, dark: dk, deco: (I, B) => band(B, -10, 16, { fillIn: GOLD, zig: false, dots: '#8E2A1E' }) });
  leather([[-240, -20], [240, -20], [220, -70], [-220, -70]], { col: '#8A5A34', poly: true, edge: 4, holes: 14, dark: dk, deco: (I, B) => band(B, -60, 14, { fillIn: GOLD, zig: false }) });
  // the high back with its arch and a sun disc
  leather([[-170, -70], [170, -70], [170, -360], [140, -440], [70, -500], [0, -520], [-70, -500], [-140, -440], [-170, -360]], { col, edge: 6, holes: 20, dark: dk, deco: (I, B) => { band(B, -330, 22, { fillIn: shade(col, -0.25), dots: '#8E2A1E' }); holeRosette(0, -430, 30, 12, 3); holeRosette(0, -430, 14, 8, 2.4); } });
  leather([[-150, -180], [150, -180], [150, -330], [-150, -330]], { col: cush, poly: true, edge: 4, holes: 0, dark: dk, deco: (I, B) => dotField(B, 34, { col: rgba(GOLD, 0.6), r: 3.4, ring: true }) });
  leather([[-200, -70], [200, -70], [200, -190], [-200, -190]], { col: shade(col, -0.1), poly: true, edge: 5, holes: 16, dark: dk });
  for (const sx of [-1, 1]) leather([[sx * 200, -190], [sx * 250, -190], [sx * 260, -250], [sx * 220, -270], [sx * 200, -250]], { col: shade(col, -0.05), poly: true, edge: 4, holes: 0, dark: dk });   // armrests
  leather([[-160, -190], [160, -190], [150, -230], [-150, -230]], { col: cush, poly: true, edge: 3, holes: 0, dark: dk });
  ctx.restore();
  return y - 230 * s;
}
/** a small boat (o.flip, o.dark): its deck's y is returned (a standing puppet's feet) */
export function boat(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0, bob = Math.sin(t * 1.4 + x) * 6;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale((o.flip ? -1 : 1) * s, s); ctx.rotate(Math.sin(t * 1.1) * 0.02);
  leather([[-260, -60], [-200, 10], [200, 10], [270, -70], [300, -130], [250, -90], [-220, -60]], { col: o.col || '#5A3A22', edge: 5, holes: 18, dark: dk, deco: (I, B) => { for (let k = 0; k < 3; k++) inkLine([[B.x0, -40 + k * 16], [B.x1, -46 + k * 16]], 2, rgba(INK, 0.5)); } });
  inkLine([[120, -60], [260, 120]], 6, '#4A2E1A');   // the oar
  ctx.restore();
  return y + bob - 60 * s;
}
export function pine(x, y, s = 1, o = {}) {
  const dk = o.dark || 0, sn = o.snow ?? true;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-14, 0], [14, 0], [10, -60], [-10, -60]], { col: '#4A2E1A', poly: true, edge: 3, holes: 0, dark: dk });
  for (let k = 0; k < 4; k++) {
    const yy = -50 - k * 90, w = 150 - k * 30;
    leather([[-w, yy], [w, yy], [0, yy - 170]], { col: '#2E4A3A', poly: true, edge: 4, holes: 8, dark: dk });
    if (sn) leather([[-w * 0.5, yy - 80], [0, yy - 170], [w * 0.5, yy - 80], [w * 0.2, yy - 92], [0, yy - 84], [-w * 0.2, yy - 94]], { col: '#F2F4F6', poly: true, edge: 2, holes: 0, glow: 0.4, dark: dk });
  }
  ctx.restore();
}
/** the parijata tree: a dark trunk, a crown of leaves dotted with white flowers (falling petals in longRoad) */
export function parijata(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
  leather([[-22, 0], [22, 0], [16, -200], [60, -300], [40, -310], [6, -240], [-30, -330], [-50, -320], [-14, -220]], { col: '#4A3022', edge: 4, holes: 0, dark: dk });
  for (let k = 0; k < 6; k++) {
    const bx = (rnd(k * 3.3) - 0.5) * 300, by = -300 - rnd(k * 1.7) * 180;
    leather(ellPts(bx, by, 120 + rnd(k) * 40, 80 + rnd(k * 2) * 30, 14), { col: shade('#3E6A3A', (rnd(k * 5) - 0.5) * 0.2), edge: 4, holes: 10, dark: dk, deco: (I, B) => {
      for (let f = 0; f < 16; f++) { const fx = B.x0 + rnd(f * 7.1 + k) * B.w, fy = B.y0 + rnd(f * 3.9 + k) * B.h; ctx.fillStyle = '#FBF6EA'; for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.arc(fx + Math.cos(p / 5 * TAU) * 5, fy + Math.sin(p / 5 * TAU) * 5, 3.4, 0, TAU); ctx.fill(); } ctx.fillStyle = '#E8862E'; ctx.beginPath(); ctx.arc(fx, fy, 2.4, 0, TAU); ctx.fill(); }
    } });
  }
  ctx.restore();
}
/** a thorny bush (the southern road) */
export function thorns(x, y, s = 1, o = {}) {
  const P = []; for (let i = 0; i < 26; i++) { const a = Math.PI + i / 25 * Math.PI, r = i % 2 ? 60 : 120 + rnd(i) * 40; P.push([Math.cos(a) * r * 1.4, Math.sin(a) * r]); }
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); leather(P, { col: o.col || '#3A2418', poly: true, edge: 3, holes: 0, dark: o.dark || 0 }); ctx.restore();
}
/** a young sprout of grain: the seed of a new age (o.k 0..1 grows it) */
export function sprout(x, y, s = 1, t = 0, o = {}) {
  const k = clamp(o.k ?? 1);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather(ellPts(0, 10, 90, 22, 18), { col: '#5A3A22', edge: 3, holes: 0 });
  const h = 160 * eo(k), sw = noise(t * 0.8, 3) * 0.08;
  ctx.rotate(sw); inkLine([[0, 0], [0, -h]], 6, '#4F8A3A');
  for (const sd of [-1, 1]) { ctx.save(); ctx.translate(0, -h * 0.75); ctx.rotate(sd * (0.9 - 0.3 * k)); leather([[0, 0], [sd * 20, -40 * k], [0, -90 * k], [-sd * 10, -40 * k]], { col: '#6FAA4A', edge: 2, holes: 0, glow: 0.6 }); ctx.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, -h * 0.7, 120, 120, '#E8F2A0', 0.3 * k); ctx.restore();
  ctx.restore();
}
/** a roadside water stall (pyau): a thatch shade on poles over clay pots */
export function pyau(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const px of [-150, 150]) leather([[px - 8, 0], [px + 8, 0], [px + 6, -250], [px - 6, -250]], { col: '#5A3A22', poly: true, edge: 2, holes: 0, dark: dk });
  leather([[-220, -230], [220, -230], [180, -300], [-180, -300]], { col: '#A27E4B', poly: true, edge: 4, holes: 12, dark: dk, deco: (I, B) => pleats(B, 12, { slant: 6, w: 1.6 }) });
  for (let i = 0; i < 3; i++) { const px = -90 + i * 90; leather([[px - 40, -10], [px + 40, -10], [px + 46, -60], [px + 24, -100], [px - 24, -100], [px - 46, -60]], { col: '#B5652B', edge: 3, holes: 0, dark: dk, deco: (I, B) => band(B, -70, 10, { zig: false, fillIn: '#F2EEE4' }) }); leather(ellPts(px, -102, 24, 7, 12), { col: '#3A2418', edge: 2, holes: 0, dark: dk }); }
  ctx.restore();
}
/** a stack of firewood */
export function woodpile(x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5 - r; c++) leather(ellPts(-100 + r * 25 + c * 50, -22 - r * 40, 24, 22, 12), { col: shade('#7A4E2C', (rnd(r * 5 + c) - 0.5) * 0.3), edge: 3, holes: 0, dark: o.dark || 0, deco: (I, B) => { ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(B.cx, B.cy, 10, 0, TAU); ctx.stroke(); } });
  ctx.restore();
}

// ───────────── effects ─────────────
/** fog drifting in bands across the scene (o.d depth, o.y, o.h, o.a, o.col) */
export function fog(t, o = {}) {
  const M = St.SCREEN.mood, col = o.col || mixc(M.hot, '#FFFFFF', 0.3), y = o.y ?? GY - 150, a = o.a ?? 0.28, n = o.n ?? 7;
  depth(o.d ?? 0.9, () => {
    for (let i = 0; i < n; i++) {
      const sp = 14 + rnd(i * 2.3) * 22, x = ((rnd(i * 5.7) * 2600 + t * sp * (i % 2 ? 1 : -1)) % 2600 + 2600) % 2600 - 800;
      softEll(x, y + (rnd(i * 3.1) - 0.5) * (o.h ?? 260), 420 + rnd(i) * 300, 70 + rnd(i * 4) * 50, col, a * (0.6 + 0.4 * Math.sin(t * 0.4 + i)));
    }
  });
}
/** embers rising from a fire or a burning field */
export function embers(t, o = {}) { motes(t, { n: o.n ?? 30, col: o.col || '#FFA040', size: o.size ?? 3.2, rise: o.rise ?? 70, a: o.a ?? 0.85, y0: o.y0 ?? 300, y1: o.y1 ?? 1500, seed: o.seed ?? 11, d: o.d }); }
/** falling snow (o.n, o.d, o.a) */
export function snow(t, o = {}) {
  depth(o.d ?? 1, () => { ctx.save(); ctx.fillStyle = rgba('#FFFFFF', o.a ?? 0.8);
    for (let i = 0; i < (o.n ?? 90); i++) { const sp = 40 + rnd(i * 1.7) * 70, x = ((rnd(i * 3.3) * 2400 + Math.sin(t * 0.7 + i) * 40 + t * 12) % 2400) - 700, y = ((rnd(i * 5.9) * 2400 + t * sp) % 2400) - 300, r = 1.6 + rnd(i * 2.2) * 3; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    ctx.restore(); });
}
/** everything dark except a circle at screen point (x, y) (Short-screen points): a freeze on one figure */
export function focusDim(x, y, r = 260, a = 0.8) {
  if (a <= 0) return;
  const X = VIEW.long ? W / 2 + (x - 540) * 0.6 : x, Y = VIEW.long ? H / 2 + (y - 960) * 0.6 : y, R = VIEW.long ? r * 0.6 : r;
  ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix());
  const g = ctx.createRadialGradient(X, Y, R * 0.55, X, Y, R * 1.25); g.addColorStop(0, 'rgba(6,3,2,0)'); g.addColorStop(1, `rgba(6,3,2,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
/** two scenes at once: a Short splits top / bottom, a long video left / right. drawA / drawB draw whole scenes (with
 *  their puppets and front()); o.camA / o.camB = [fx, fy, z] for each half (the shot's own move is added to both);
 *  o.k 0..1 slides the second half in (1 = halves) */
export function split(drawA, drawB, o = {}) {
  const keep = { ...CAM }, long = VIEW.long, k = eo(clamp(o.k ?? 1)), span = long ? W : H, b = lerp(span, span / 2, k), gap = 4;
  const halves = [[drawA, o.camA || [540, 960, 1.1], 0, b - gap], [drawB, o.camB || [540, 960, 1.1], b + gap, span]];
  for (const [fn, cam, a0, a1] of halves) {
    if (a1 - a0 < 2) continue;
    ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix()); ctx.beginPath();
    if (long) ctx.rect(a0, 0, a1 - a0, H); else ctx.rect(0, a0, W, a1 - a0); ctx.clip();
    const off = (a0 + a1) / 2 - span / 2;
    Object.assign(CAM, { fx: cam[0] + (keep.fx - 540), fy: cam[1] + (keep.fy - 960), z: (cam[2] ?? 1) * keep.z, ox: long ? off : 0, oy: long ? 0 : off });
    ctx.setTransform(camMatrix(1)); fn(); ctx.restore();
    Object.assign(CAM, keep);
  }
  if (k > 0.02) {   // the divider: a gold leather band with a diya in the middle
    ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix());
    if (long) { ctx.translate(b, H / 2); ctx.rotate(Math.PI / 2); } else ctx.translate(W / 2, b);
    const L = (long ? H : W) / 2 + 40;
    leather([[-L, -12], [L, -12], [L, 12], [-L, 12]], { col: GOLD, poly: true, edge: 3, holes: 30, glow: 1.2, deco: (I, B) => band(B, -8, 16, { fillIn: '#C9862E', zig: false, dots: '#8E2A1E' }) });
    leather(ellPts(0, 0, 40, 40, 20), { col: '#8E2A1E', edge: 4, holes: 10, glow: 1 }); if (long) ctx.rotate(-Math.PI / 2); flame(0, -4, 0.7, o.t ?? 0, 3);
    ctx.restore();
  }
}
/** the red curtain (k 0 = closed, 1 = open), our own: maroon leather drapes with gold borders and fringe, a scalloped
 *  valance with marigold; drawn on the screen by main.js (script.json "curtain": true) */
export function curtain(k, t = 0) {
  if (k >= 1) return;
  const e = eio(clamp(k)), half = W / 2 + 30, wd = lerp(half, -40, e);
  ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix());
  for (const sd of [-1, 1]) {
    if (wd <= 0) continue;
    const x0 = sd < 0 ? 0 : W, xi = sd < 0 ? wd : W - wd, P = [[x0 - sd * 40, -40], [xi, -40]];
    for (let i = 0; i <= 16; i++) { const y = -40 + i / 16 * (H + 80); P.push([xi + Math.sin(i * 1.7 + t * 1.3) * 10 * (1 - e) - sd * Math.sin(i / 16 * Math.PI) * 30 * e, y]); }
    P.push([x0 - sd * 40, H + 40]);
    leather(P, { col: '#7A1414', poly: true, edge: 6, holes: 0, glow: 1, deco: (I, B) => {
      const n = Math.max(3, Math.round(Math.abs(xi - x0) / 70));
      for (let j = 0; j <= n; j++) { const x = lerp(x0, xi, j / n); ctx.fillStyle = rgba('#2A0606', 0.35); ctx.fillRect(x - 10, -40, 20, H + 80); ctx.fillStyle = rgba('#C0402A', 0.22); ctx.fillRect(x + 12, -40, 14, H + 80); }
      ctx.fillStyle = GOLD; ctx.fillRect(xi - (sd < 0 ? 26 : -6), -40, 20, H + 80);
      dotField({ x0: Math.min(x0, xi), x1: Math.max(x0, xi), y0: H - 90, y1: H - 40, w: Math.abs(xi - x0), h: 50 }, 26, { col: GOLD, r: 4 });
    } });
  }
  const vy = lerp(0, -220, e);   // the valance: scallops with marigold
  const V = [[-40, -40 + vy], [W + 40, -40 + vy], [W + 40, 150 + vy]];
  for (let i = 0; i <= 24; i++) { const x = W + 40 - i / 24 * (W + 80); V.push([x, 150 + vy + (i % 2 ? 50 : 0)]); }
  leather(V, { col: '#8E1A16', poly: true, edge: 5, holes: 20, glow: 1, deco: (I, B) => band(B, 60 + vy, 28, { fillIn: GOLD, dots: '#8E2A1E' }) });
  for (let i = 0; i < 24; i++) { const x = W + 40 - (i + 0.5) / 24 * (W + 80); leather(ellPts(x, 180 + vy + (i % 2 ? 26 : 0), 16, 16, 12), { col: i % 2 ? '#F2A23A' : '#E8862E', edge: 2, holes: 0, glow: 0.5 }); }
  ctx.restore();
}

// ───────────── people ─────────────
const CLOTH = ['#E8DCC0', '#C0302E', '#2F7A4A', '#E7B22E', '#1F3A7A', '#8E2E5A', '#E8862E', '#3B7A9E', '#7A4A2A', '#F2EEE4'];
/** a row of people in many colours (a crowd in colour, an army, an audience). o: n, x0, x1, y (waist; default standing),
 *  s, seat ('cross' | 'kneel'), pose, flip (true / false / 'alt'), looks [..], dark, light, seed, walk */
export function peopleRow(t, o = {}) {
  const n = o.n ?? 7, s = o.s ?? 0.5, x0 = o.x0 ?? -60, x1 = o.x1 ?? W + 60, seed = o.seed ?? 1;
  const base = o.looks || [K.VILLAGER, K.MOTHER, K.SAGE, K.VILLAGER, K.MOTHER, K.KING];
  const y = o.y ?? (o.seat ? GY - (o.seat === 'kneel' ? 156 : 110) * s : GY - 430 * s);
  for (let i = 0; i < n; i++) {
    const L = base[(i + seed) % base.length], c = CLOTH[(i * 3 + seed) % CLOTH.length], c2 = CLOTH[(i * 7 + seed + 4) % CLOTH.length];
    const look = { ...L, ...(L.female ? { sari: c, top: c2 } : { lower: c, trim: c2 }), seed: 300 + i + seed * 17 };
    const x = n > 1 ? lerp(x0, x1, i / (n - 1)) + (rnd(i * 3.1 + seed) - 0.5) * 40 : (x0 + x1) / 2, yy = y + (rnd(i * 5.3 + seed) - 0.5) * 16 * s;
    const flip = o.flip === 'alt' ? i % 2 === 1 : o.flip === 'in' ? x > 540 : !!o.flip;
    const pose = { ...(o.seat ? { seat: o.seat } : {}), arm: [20 + rnd(i * 2.7) * 40, 20 + rnd(i) * 30], talk: o.talk ?? 0.3, walk: o.walk || 0, ...(typeof o.pose === 'function' ? o.pose(i) : o.pose || {}) };
    puppet(x, yy, s, look, pose, t + i * 0.37, { flip, light: o.light ?? false, dark: o.dark || 0, seed: i + seed });
  }
}

// ───────────── scenes ─────────────
export function dwaraka(t, o = {}) {
  const sink = clamp(o.sink ?? 0);
  St.screen(o.mood || (sink > 0.3 ? St.moodMix('sea', 'night', sink) : 'sea'), t, { lamp: o.lamp || [600, 760] });
  bed('waves'); if (sink > 0.05) bed('rumble');
  if (o.behind) o.behind();
  depth(0.15, () => { const nite = isNight(St.SCREEN.name); if (o.moon || (nite && o.moon !== false)) St.moonDisc(o.moon || 780, 420, 60); else if (o.sun !== false) St.sunDisc(o.sun ?? 840, o.sunY ?? 560, 80, t); if (o.stars ?? isNight(St.SCREEN.name)) St.stars(t, 26, 600); });
  depth(0.3, () => waves(GY - 400, t, { col: '#3E7C7A', dark: 0.45, step: 110, amp: 0.5, speed: 12 }));
  haze(GY - 380, { d: 0.35, a: 0.2, h: 240 });
  depth(0.5, () => {
    ctx.save(); ctx.translate(0, sink * 460);
    leather([[-900, GY - 250], [W + 900, GY - 250], [W + 900, GY - 170], [-900, GY - 170]], { col: '#C9A060', poly: true, holes: 30, edge: 5, deco: (I, B) => { band(B, GY - 240, 18, { fillIn: GOLD, zig: false, dots: '#8E2A1E' }); for (let x = -900; x < W + 900; x += 90) inkLine([[x, B.y0 + 22], [x, B.y1]], 2, rgba(INK, 0.4)); } });
    skyline(GY - 250, 0.95, { col: '#D9A640', win: '#FFD27A', seed: 5, n: 12, flags: true, t, span: [-700, W + 700] });
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < 14; i++) { const x = -300 + i * 130 + Math.sin(t * 0.8 + i) * 10; softEll(x, GY - 150, 30, 60, '#FFD27A', 0.2 * (1 - sink)); } ctx.restore();
  });
  depth(0.56, () => waves(GY - 230 - sink * 90, t, { col: '#2F6A70', dark: 0.2, step: 140, amp: 0.8 + sink * 1.4, speed: 18 + sink * 34 }));
  depth(0.8, () => waves(GY - 110, t, { col: '#245C64', dark: 0.1, step: 170, amp: 0.9 + sink * 0.8, speed: 24 + sink * 20 }));
  if (o.terrace !== false) St.ground(GY, 'stone', t);
  else { waves(GY, t, { col: '#1E525A', step: 200, amp: 1, speed: 30 }); St.ground(GY + 120, 'water', t); }
  if (sink > 0.2) St.smoke(t, 0.2 * sink);
  motes(t, { n: 14, col: '#F2FAF4' });
  return () => { if (o.front !== 'none') fore(() => (o.terrace !== false ? fgLamps(t, { n: 3 }) : waves(GY + 380, t, { col: '#163E46', step: 260, amp: 1.4, speed: 40 })), { d: 1.4, blur: 3 }); };
}
export function battlefield(t, o = {}) {
  St.screen(o.mood || 'ember', t, { lamp: o.lamp || [620, 780] });
  bed('wind', 'fire');
  if (o.behind) o.behind();
  depth(0.15, () => { if (o.sun !== false && !isNight(St.SCREEN.name)) St.sunDisc(o.sun ?? 780, o.sunY ?? 640, 92, t); if (o.moon) St.moonDisc(o.moon, 420, 56); });
  if (o.crows !== false) depth(0.3, () => birds(t, { n: 5, y: 380, speed: 40, color: '#1A1210', s: 1.2 }));
  mountains(GY - 140, t, { col: '#5A4040', seed: 8 });
  depth(0.55, () => { for (let i = 0; i < 6; i++) pyre(-500 + i * 400 + rnd(i) * 80, GY - 200, 0.32, t + i, { dark: 0.35 }); banner(-260, GY - 190, 0.5, t, { dark: 0.4 }); banner(1300, GY - 200, 0.45, t, { dark: 0.4, col: '#2F4A7A', flip: true }); });
  haze(GY - 200, { d: 0.6, a: 0.25, h: 300 });
  depth(0.8, () => { brokenChariot(-80, GY - 60, 0.55, { dark: 0.2 }); pyre(o.pyreX ?? 900, GY - 70, 0.6, t, { dark: 0.1 }); banner(1180, GY - 60, 0.7, t, { dark: 0.15 }); arrowsStuck(300, GY - 60, 6, 0.8, { seed: 3 }); });
  haze(GY - 80, { d: 0.85, a: 0.15, h: 260 });
  St.ground(GY, 'earth', t);
  arrowsStuck(700, GY + 30, 5, 1.1, { seed: 7 });
  St.smoke(t, 0.3);
  embers(t, { n: 18 });
  return () => { if (o.front !== 'none') fore(() => { wheel(-40, GY + 380, 170, { flat: false, broken: true, rot: 0.4 }); arrowsStuck(1050, GY + 470, 5, 1.6, { seed: 9 }); }, { d: 1.4, blur: 3 }); };
}
export function shoreCamp(t, o = {}) {
  St.screen(o.mood || 'dusk', t, { lamp: o.lamp || [560, 760] });
  bed('waves');
  if (o.behind) o.behind();
  depth(0.15, () => { const nite = isNight(St.SCREEN.name); if (o.moon || (nite && o.moon !== false)) St.moonDisc(o.moon || 780, 420, 60); else if (o.sun !== false) St.sunDisc(o.sun ?? 800, o.sunY ?? 660, 84, t); if (o.stars ?? isNight(St.SCREEN.name)) St.stars(t, 26, 600); });
  depth(0.3, () => waves(GY - 380, t, { col: '#3E6C74', dark: 0.4, step: 110, amp: 0.5, speed: 12 }));
  depth(0.5, () => waves(GY - 280, t, { col: '#2F6070', dark: 0.25, step: 140, amp: 0.7, speed: 18 }));
  haze(GY - 260, { d: 0.55, a: 0.2, h: 220 });
  depth(0.7, () => { for (let i = 0; i < 7; i++) tent(-600 + i * 380, GY - 160, 0.42, t + i, { dark: 0.35, col: i % 2 ? '#E3D3A8' : '#D9B880', stripe: i % 3 ? '#B3261E' : '#2F4A7A' }); palm(-260, GY - 150, 0.6, t, { lean: 0.3, dark: 0.4 }); palm(1350, GY - 150, 0.65, t, { lean: -0.35, dark: 0.4 }); });
  haze(GY - 150, { d: 0.75, a: 0.15, h: 240 });
  St.ground(GY, 'earth', t);
  for (const [x, s] of o.tents || [[-80, 0.8], [1120, 0.75]]) tent(x, GY, s, t, {});
  if (o.fire !== false) bonfire(o.fire ?? 760, GY + 50, 0.55, t);
  motes(t, { n: 14 });
  return () => { if (o.front !== 'none') fore(() => fgReeds(t), { d: 1.4, blur: 3 }); };
}
export function throneRoom(t, o = {}) {
  const yama = !!o.yama;
  St.screen(o.mood || (yama ? 'danger' : 'dusk'), t, { lamp: o.lamp || [540, 660] });
  if (yama) bed('rumble'); else if (o.court) bed('crowd_murmur');
  if (o.behind) o.behind();
  const wall = o.wall || (yama ? '#4A1A12' : '#9A6034'), pil = yama ? '#3A1A14' : '#B9773E';
  depth(0.7, () => {
    leather([[-900, GY + 20], [W + 900, GY + 20], [W + 900, GY - 1200], [-900, GY - 1200]], { col: wall, poly: true, holes: 40, deco: (I, B) => { band(B, GY - 1150, 34, { fillIn: GOLD, dots: '#8E2A1E' }); band(B, GY - 120, 30, { fillIn: shade(wall, 0.25), dots: GOLD }); dotField({ ...B, y0: GY - 1100, y1: GY - 160 }, 70, { col: rgba(GOLD, 0.18), r: 5, ring: true }); } });
    for (const ax of [-320, 540, 1400]) {   // three tall arches with lit lattices
      leather([[ax - 170, GY], [ax + 170, GY], [ax + 170, GY - 600], [ax + 120, GY - 720], [ax, GY - 790], [ax - 120, GY - 720], [ax - 170, GY - 600]], { col: yama ? '#2A0C06' : '#C9A06A', poly: true, holes: 0, glow: 1.2, deco: (I, B) => { for (let gx = B.x0 + 18; gx < B.x1; gx += 34) for (let gy = B.y0 + 18; gy < B.y1; gy += 34) holes([[gx, gy]], 6); if (yama) softEll(ax, GY - 400, 200, 360, '#FF5A2A', 0.5); } });
    }
  });
  haze(GY - 500, { d: 0.72, a: 0.12, h: 500 });
  depth(0.88, () => { for (const px of [-480, 120, 960, 1560]) {
    leather([[px - 55, GY + 10], [px + 55, GY + 10], [px + 45, GY - 900], [px + 80, GY - 960], [px - 80, GY - 960], [px - 45, GY - 900]], { col: pil, poly: true, holes: 22, deco: (I, B) => { band(B, GY - 940, 30, { fillIn: GOLD, dots: '#8E2A1E' }); band(B, GY - 120, 26, { fillIn: GOLD }); pleats({ ...B, y0: GY - 880, y1: GY - 160 }, 22, { w: 2.4 }); } });
  } });
  // the swag drapes across the top
  for (let i = -2; i < 6; i++) { const x0 = i * 340 - 120, x1 = x0 + 340; leather([[x0, GY - 1240], [x1, GY - 1240], [x1, GY - 1080], [(x0 + x1) / 2, GY - 960], [x0, GY - 1080]], { col: yama ? '#5A0E0A' : '#8E1A16', edge: 5, holes: 12, deco: (I, B) => band(B, B.y0 + 30, 18, { fillIn: GOLD, zig: false }) }); }
  St.ground(GY, 'stone', t, { rug: o.rug ?? (o.throne === false ? 540 : o.throne ?? 540), rugCol: yama ? '#5A0E0A' : undefined });
  let seat = null;
  if (o.throne !== false) seat = throne(o.throne ?? 540, GY + 40, o.ts ?? 0.75, { col: yama ? '#6A2A1E' : GOLD, cushion: yama ? '#2A0C06' : '#B3261E' });
  for (const [x, len] of o.hang || [[220, 300], [860, 300]]) { inkLine([[x, -100], [x, len]], 4, '#2A1408'); ctx.save(); ctx.translate(x, len); leather([[-40, 0], [40, 0], [26, 40], [-26, 40]], { col: '#B9862E', edge: 3, holes: 6 }); flame(0, -2, 0.8, t, x); ctx.restore(); }
  if (yama) { St.diyas(GY + 60, t, 6, 60, 1020, 0.7); embers(t, { n: 12 }); } else motes(t, { n: 14 });
  const front = () => { if (o.front !== 'none') fore(() => fgCurtains(t, o), { d: 1.4, blur: 3 }); };
  front.seat = seat; return front;
}
export function court(t, o = {}) {
  const front = throneRoom(t, { ...o, court: true });
  const rows = o.rows ?? 2, yama = !!o.yama;
  for (let r = 0; r < rows; r++) {   // courtiers seated on both sides, the back row darker
    const s = 0.42 + r * 0.06, dk = (rows - 1 - r) * 0.25, y = GY + 20 + r * 70 - 110 * s;
    for (const side of [-1, 1]) peopleRow(t + r, { n: 3, x0: side < 0 ? -120 + r * 40 : 760 - r * 40, x1: side < 0 ? 300 - r * 40 : 1200 - r * 40, y, s, seat: 'cross', flip: side > 0, dark: dk + (yama ? 0.15 : 0), seed: r * 5 + (side > 0 ? 3 : 0), looks: yama ? [K.SAGE, K.VASHISHTHA, K.KING, K.SAGE] : [K.KING, K.SAGE, K.VILLAGER, K.KING], pose: { talk: 0.2 } });
  }
  return front;
}
export function yamaPuri(t, o = {}) {
  St.screen(o.mood || 'danger', t, { lamp: o.lamp || [540, 820] });
  bed('rumble', 'wind');
  if (o.behind) o.behind();
  depth(0.15, () => { if (o.stars !== false) St.stars(t, 20, 500); });
  depth(0.35, () => {
    skyline(GY - 330, 0.75, { col: '#3A1610', win: '#FF6A2A', seed: 13, n: 11, span: [-700, W + 700], t });
    const gx = o.gateX ?? 540;   // the great gate, fire inside it
    leather([[gx - 150, GY - 330], [gx + 150, GY - 330], [gx + 150, GY - 640], [gx, GY - 760], [gx - 150, GY - 640]], { col: '#2A0C06', poly: true, holes: 20, edge: 6, glow: 1.4, deco: () => softEll(gx, GY - 470, 150, 260, '#FF7A30', 0.9) });
  });
  haze(GY - 340, { d: 0.4, a: 0.32, h: 300 });
  fog(t, { d: 0.5, y: GY - 300, a: 0.22 });
  const front = longRoad(t, { kind: o.road || 'fire', hy: GY - 330, noScreen: true, gate: false });
  fog(t, { d: 1.1, y: GY + 120, a: 0.16, n: 5 });
  return front;
}
/** a road from the horizon (hy) to the viewer; puppets stand on it at GY */
export function longRoad(t, o = {}) {
  const kind = o.kind || 'plain', hy = o.hy ?? GY - 330, vx = o.vx ?? 540;
  if (!o.noScreen) {
    St.screen(o.mood || (kind === 'fire' ? 'ember' : kind === 'flowers' ? 'twilight' : 'dusk'), t, { lamp: o.lamp || [vx, hy - 60] });
    if (o.behind) o.behind();
    depth(0.15, () => { if (o.moon) St.moonDisc(o.moon, 420, 56); else if (o.sun) St.sunDisc(o.sun, o.sunY ?? hy - 80, 80, t); if (o.stars ?? kind === 'flowers') St.stars(t, 26, 600); });
    mountains(hy + 40, t, { col: kind === 'fire' ? '#4A2418' : '#5A5070', seed: 12 });
    if (o.gate) depth(0.45, () => { if (o.gate === 'temple') farTemple(vx, hy, 0.6, { dark: 0.3 }); else leather([[vx - 70, hy], [vx + 70, hy], [vx + 70, hy - 150], [vx, hy - 210], [vx - 70, hy - 150]], { col: '#2A0C06', poly: true, holes: 10, glow: 1.4, deco: () => softEll(vx, hy - 80, 70, 120, kind === 'flowers' ? '#FFE0A0' : '#FF7A30', 0.9) }); });
    haze(hy - 20, { d: 0.5, a: 0.25, h: 240 });
  }
  if (kind === 'fire') bed('fire', 'wind'); else if (kind === 'flowers') bed(isNight(St.SCREEN.name) ? 'crickets_night' : 'birds_forest'); else bed('wind');
  // the land from the horizon down, then the road on it
  St.ground(hy, kind === 'flowers' ? 'grass' : 'earth', t);
  const near = H + 900, Rd = (u) => { const y = lerp(hy, near, u * u), w = lerp(26, 1500, u * u); return [y, w]; };
  const R = []; for (let i = 0; i <= 20; i++) { const [y, w] = Rd(i / 20); R.push([vx - w / 2, y]); } for (let i = 20; i >= 0; i--) { const [y, w] = Rd(i / 20); R.push([vx + w / 2, y]); }
  leather(R, { col: kind === 'fire' ? '#6A2A16' : kind === 'flowers' ? '#C9A97A' : '#A0805A', poly: true, edge: 4, holes: 0, glow: 0.4, deco: () => {
    for (let r = 1; r < 26; r++) { const u = r / 26, [y, w] = Rd(u), n = 3 + Math.floor(u * 6); for (let c = 0; c < n; c++) { const x = vx - w / 2 + (c + 0.5 + (rnd(r * 9 + c) - 0.5) * 0.6) * w / n; ctx.fillStyle = rgba(INK, 0.22); ctx.beginPath(); ctx.ellipse(x, y, w / n * 0.3, 6 + u * 22, 0, 0, TAU); ctx.fill(); } }
    if (kind === 'fire') for (let k = 0; k < 14; k++) { const u = rnd(k * 3.1), [y, w] = Rd(0.2 + u * 0.8), x = vx + (rnd(k * 7.7) - 0.5) * w * 0.8; ctx.save(); ctx.globalCompositeOperation = 'screen'; inkLine([[x - 30 * u, y], [x, y + 8 * u], [x + 40 * u, y - 4]], 3 + u * 4, rgba('#FF6A20', 0.7)); ctx.restore(); }
  } });
  // along the sides: flames and thorns, or flowering trees and lamps, far → near
  for (let i = 0; i < 9; i++) {
    const u = 0.12 + i / 8 * 0.62, [y, w] = Rd(u), s = lerp(0.08, 1.1, u * u);
    for (const sd of [-1, 1]) {
      const x = vx + sd * (w / 2 + 60 * s + 40);
      if (kind === 'fire') { ctx.save(); ctx.translate(x, y); ctx.scale(0.7 * s, 0.8 * s); flames(t, 1, i * 2 + (sd > 0 ? 1 : 0)); ctx.restore(); thorns(x + sd * 160 * s, y, s * 0.8, { dark: 0.1 }); }
      else if (kind === 'flowers') { parijata(x + sd * 120 * s, y, s * 0.8, t, { flip: sd > 0, dark: 0.35 * (1 - u) }); ctx.save(); ctx.translate(vx + sd * (w / 2 + 10), y); ctx.scale(s, s); leather([[-26, 0], [26, 0], [16, 18], [-16, 18]], { col: '#B5652B', edge: 3, holes: 0 }); flame(0, -2, 0.7, t, i + sd); ctx.restore(); }
      else if (i % 2) St.tree(x + sd * 140 * s, y, s * 0.7, t, { dark: 0.3 * (1 - u) });
    }
  }
  if (kind === 'fire') embers(t, { n: 30 });
  if (kind === 'flowers') { depth(1, () => { for (let i = 0; i < 26; i++) { const x = ((rnd(i * 3.1) * 1800 + t * 20 + Math.sin(t + i) * 30) % 1800) - 360, y = ((rnd(i * 7.3) * 1600 + t * (40 + rnd(i) * 30)) % 1600) + 200; ctx.fillStyle = rgba('#FBF6EA', 0.85); ctx.beginPath(); ctx.ellipse(x, y, 5, 3, t + i, 0, TAU); ctx.fill(); } }); motes(t, { n: 14, col: '#FFF2C8' }); }
  return () => { if (o.front !== 'none') fore(() => (kind === 'fire' ? fgRocks(t) : fgPlants(t, { side: o.plants })), { d: 1.4, blur: 3 }); };
}
export function vaitarani(t, o = {}) {
  St.screen(o.mood || 'danger', t, { lamp: o.lamp || [560, 780] });
  bed('river', 'rumble');
  if (o.behind) o.behind();
  depth(0.15, () => { if (o.moon !== false) St.moonDisc(o.moon ?? 300, 420, 54); });
  mountains(GY - 300, t, { col: '#2E1A1A', seed: 14 });
  haze(GY - 320, { d: 0.45, a: 0.3, h: 260 });
  depth(0.75, () => St.river(GY - 300, t, { h: 320, flow: 10, col: '#5A1612' }));
  fog(t, { d: 0.8, y: GY - 200, a: 0.3, col: '#E8B0A0' });
  if (o.boat !== false) depth(0.78, () => boat(o.boat ?? 760, GY - 150, 0.5, t, { dark: 0.3 }));
  St.ground(GY, 'earth', t);
  for (let i = 0; i < 4; i++) leather(ellPts(-100 + i * 380, GY + 40 + rnd(i) * 30, 60, 26, 12), { col: '#3A2A22', edge: 3, holes: 0 });
  return () => { if (o.front !== 'none') fore(() => { fgReeds(t); }, { d: 1.4, blur: 3 }); };
}
export function reading(t, o = {}) {
  const front = courtyard(t, { mood: o.mood || 'night', tulsi: o.tulsi ?? 120, ...o, front: 'none' });
  const s = o.s ?? 0.5, sy = (k) => GY + 40 - 110 * k;
  // the pandit with the open book, a lamp before him; the family round him
  puppet(o.x ?? 640, sy(s * 1.05), s * 1.05, o.reader || K.SAGE, { seat: 'cross', arm: [70, 80], hold: 'book', armB: [50, 70], talk: 0.6 }, t, { flip: true });
  ctx.save(); ctx.translate((o.x ?? 640) - 150, GY + 70); ctx.scale(0.55, 0.55); leather([[-46, 0], [46, 0], [28, 28], [-28, 28]], { col: '#B5652B', edge: 4, holes: 8 }); flame(0, -2, 1, t, 9); ctx.restore();
  const fam = o.family || [[300, K.MOTHER, 0.95], [170, K.VILLAGER, 1], [430, K.BOY, 0.8]];
  for (const [x, look, k] of fam) puppet(x, sy(s * k), s * k, look, { seat: 'cross', arm: [40, 70], armB: [30, 60], hand: 'open', eyes: 'open', talk: 0 }, t, { seed: x });
  return () => { if (o.front !== 'none') fore(() => fgLamps(t, { n: 3 }), { d: 1.35, blur: 2 }); };
}
export function snowVillage(t, o = {}) {
  St.screen(o.mood || 'dawn', t, { lamp: o.lamp || [580, 760] });
  bed('wind_high');
  if (o.behind) o.behind();
  depth(0.15, () => { const nite = isNight(St.SCREEN.name); if (o.moon || (nite && o.moon !== false)) St.moonDisc(o.moon || 780, 420, 56); else if (o.sun !== false) St.sunDisc(o.sun ?? 820, o.sunY ?? 520, 70, t); if (o.stars ?? isNight(St.SCREEN.name)) St.stars(t, 26, 600); });
  mountains(GY - 120, t, { col: '#8A90A8', seed: 21, snow: true, snowMid: true });
  depth(0.55, () => { for (let i = 0; i < 9; i++) pine(-600 + i * 300 + rnd(i) * 80, GY - 180, 0.45, { dark: 0.4 }); });
  haze(GY - 180, { d: 0.6, a: 0.25, h: 260, col: '#E8ECF4' });
  depth(0.75, () => { for (let i = 0; i < 5; i++) house(-300 + i * 420, GY - 90, 0.55, { dark: 0.25, roof: '#E8ECF0', lit: o.lit ?? true, rangoli: false, flip: i % 2 }); });
  St.ground(GY, 'rock', t);
  for (let i = 0; i < 7; i++) leather(ellPts(-300 + i * 260, GY + 30 + rnd(i) * 60, 160 + rnd(i * 2) * 80, 30, 16), { col: '#EEF0F2', edge: 2, holes: 0, glow: 0.4 });
  for (const [x, s] of o.pines || [[-60, 1], [1100, 0.9]]) pine(x, GY + 10, s);
  snow(t, { d: 0.8, n: 60, a: 0.6 });
  return () => { if (o.front !== 'none') fore(() => snow(t, { d: 1.4, n: 40, a: 0.9 }), { d: 1.4, blur: 2 }); };
}
export function hilltop(t, o = {}) {
  St.screen(o.mood || 'dawn', t, { lamp: o.lamp || [o.x ?? 540, 820] });
  bed('wind');
  if (o.behind) o.behind();
  depth(0.15, () => { const nite = isNight(St.SCREEN.name); if (o.moon || (nite && o.moon !== false)) St.moonDisc(o.moon || 780, 420, 60); else if (o.sun !== false) St.sunDisc(o.sun ?? (o.x ?? 540) + 150, o.sunY ?? 760, 110, t); if (o.stars ?? isNight(St.SCREEN.name)) St.stars(t, 30, 700); });
  depth(0.3, () => St.clouds(380, t, { n: 3, seed: 9 }));
  mountains(GY - 40, t, { col: o.hillCol || '#5A5070', seed: 17 });
  St.ground(GY + 140, 'grass', t);
  const x = o.x ?? 540, top = GY - 230;
  leather([[x - 900, GY + 200], [x - 520, GY + 20], [x - 260, top + 30], [x - 60, top], [x + 120, top + 10], [x + 330, top + 60], [x + 600, GY + 60], [x + 1000, GY + 200]], { col: o.col || '#4F6A3A', edge: 5, holes: 26, deco: (I, B) => { for (let k = 0; k < 40; k++) { const gx = B.x0 + rnd(k * 3.7) * B.w, gy = top + 40 + rnd(k * 5.3) * (B.y1 - top - 40); inkLine([[gx, gy], [gx + 6, gy - 16]], 2, rgba(INK, 0.4)); } } });
  motes(t, { n: 12, col: '#FFF4C8' });
  const front = () => { if (o.front !== 'none') fore(() => fgPlants(t, { side: o.plants }), { d: 1.4, blur: 3 }); };
  front.top = top + 6; return front;
}
export function courtroom(t, o = {}) {
  St.screen(o.mood || 'day', t, { lamp: o.lamp || [540, 700] });
  bed('crowd_murmur');
  if (o.behind) o.behind();
  depth(0.75, () => {
    leather([[-900, GY + 20], [W + 900, GY + 20], [W + 900, GY - 1200], [-900, GY - 1200]], { col: '#8A6A4A', poly: true, holes: 30, deco: (I, B) => { for (let x = -900; x < W + 900; x += 160) { inkLine([[x, B.y0], [x, B.y1]], 3, rgba(INK, 0.35)); } band(B, GY - 500, 20, { fillIn: '#6A4A2E', zig: false }); } });
    // the balance scales on the wall (justice), our own simple sign
    ctx.save(); ctx.translate(540, GY - 900); leather([[-8, 0], [8, 0], [6, 220], [-6, 220]], { col: GOLD, poly: true, edge: 2, holes: 0 }); inkLine([[-150, 20], [150, 20]], 8, GOLD);
    for (const sx of [-1, 1]) { inkLine([[sx * 150, 20], [sx * 110, 120]], 2, GOLD); inkLine([[sx * 150, 20], [sx * 190, 120]], 2, GOLD); leather([[sx * 150 - 60, 120], [sx * 150 + 60, 120], [sx * 150 + 40, 150], [sx * 150 - 40, 150]], { col: GOLD, poly: true, edge: 3, holes: 0 }); }
    ctx.restore();
    for (const fx of [140, 940]) { ctx.save(); ctx.translate(fx, GY - 1120); inkLine([[0, -100], [0, 0]], 5, '#3A2A1A'); for (let b = 0; b < 3; b++) { ctx.save(); ctx.rotate(t * 7 + b * TAU / 3); ctx.scale(1, 0.28); leather([[0, -10], [190, -16], [200, 0], [190, 16], [0, 10]], { col: '#5A4A3A', poly: true, edge: 2, holes: 0, glow: 0 }); ctx.restore(); } ctx.restore(); }
  });
  St.ground(GY, 'stone', t);
  // the judge's bench, raised, with a desk; files on it
  leather([[160, GY + 10], [920, GY + 10], [920, GY - 330], [160, GY - 330]], { col: '#6A4A2E', poly: true, edge: 5, holes: 24, deco: (I, B) => { band(B, B.y0 + 10, 22, { fillIn: '#8A6A44', zig: false }); for (let x = B.x0 + 60; x < B.x1; x += 120) leather([[x - 40, B.y0 + 60], [x + 40, B.y0 + 60], [x + 40, B.y1 - 30], [x - 40, B.y1 - 30]], { col: '#7A5A3A', poly: true, edge: 2, holes: 0, glow: 0 }); } });
  for (let i = 0; i < 3; i++) leather([[260 + i * 30, GY - 330 - i * 14], [380 + i * 30, GY - 330 - i * 14], [380 + i * 30, GY - 344 - i * 14], [260 + i * 30, GY - 344 - i * 14]], { col: ['#E8DCC0', '#D9B880', '#C9A06A'][i], poly: true, edge: 2, holes: 0 });
  motes(t, { n: 10 });
  return () => { if (o.front !== 'none') fore(() => { for (let x = -600; x < W + 600; x += 70) leather([[x - 8, GY + 520], [x + 8, GY + 520], [x + 8, GY + 260], [x - 8, GY + 260]], { col: '#5A3A22', poly: true, edge: 2, holes: 0 }); leather([[-700, GY + 250], [W + 700, GY + 250], [W + 700, GY + 280], [-700, GY + 280]], { col: '#6A4A2E', poly: true, edge: 3, holes: 20 }); }, { d: 1.4, blur: 3 }); };
}

// ───────────── visions ─────────────
const ARMS = [[100, -10, 'chakra'], [-95, -10, 'conch'], [125, -20, 'gada'], [-120, -20, 'lotus'], [75, 0, 'sword'], [-70, 0, 'bow'], [148, -15, 'trishul'], [-142, -15, 'vajra'], [55, 10, 'arrow'], [-50, 10, 'flower']];   // fanned out to both sides (up would hide behind the heads)
/** the cosmic form (Vishwaroop): x, y = the waist; s about 0.8-1; o.k 0..1 reveals it; o.look, o.heads (5), o.arms (8) */
export function vishwaroop(x, y, s = 0.85, t = 0, o = {}) {
  if (VIEW.long && !o.keepSize) { y += 40 * s; s *= 0.8; }   // the 16:9 frame is lower: the crowns stay in view
  const k = clamp(o.k ?? 1), cy = y - 330 * s;
  hit('vision');
  ctx.save(); ctx.globalAlpha *= clamp(k * 1.6);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(x, cy, 1100 * s, 1100 * s, '#FFD27A', 0.45 * k); ctx.restore();
  St.rays(x, cy, 980 * s * (0.6 + 0.4 * k), t, 0.85 * k, '#F6C64E');
  for (const [r, n, d] of [[520, 22, 1], [700, 30, -1], [880, 38, 1]]) {   // rings of tiny beings turning slowly
    ctx.save(); ctx.translate(x, cy); ctx.rotate(t * 0.05 * d);
    ctx.strokeStyle = rgba('#FFE7A8', 0.35); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * s, 0, TAU); ctx.stroke();
    for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.save(); ctx.translate(Math.cos(a) * r * s, Math.sin(a) * r * s); ctx.rotate(a + Math.PI / 2); ctx.scale(s * 0.9, s * 0.9);
      leather([[-9, 30], [9, 30], [6, 0], [-6, 0]], { col: i % 3 ? '#E9C66A' : '#F2EEE4', poly: true, edge: 2, holes: 0, glow: 0.4 }); leather(ellPts(0, -8, 8, 8, 10), { col: '#E9C66A', edge: 2, holes: 0, glow: 0.4 }); ctx.restore(); }
    ctx.restore();
  }
  St.sunDisc(x - 420 * s, cy - 360 * s, 70 * s, t); St.moonDisc(x + 420 * s, cy - 360 * s, 56 * s);
  for (let i = 0; i < 40; i++) { const a = rnd(i) * TAU, r = (300 + rnd(i * 3) * 700) * s; ctx.fillStyle = rgba('#FFF4D0', 0.5 + 0.4 * Math.sin(t * 2 + i)); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4, 0, TAU); ctx.fill(); }
  const look = { ...(o.look || K.VISHNU), heads: o.heads ?? 5, headGap: o.headGap ?? 76, arms: ARMS.slice(0, o.arms ?? 8), halo: true, haloSize: 1.5, haloCol: '#FFE08A' };
  const sc = s * (0.7 + 0.3 * eo(k));
  puppet(x, y + (1 - eo(k)) * 60, sc, look, { arm: [150, 30], hand: 'bless', armB: [120, 30], holdB: 'chakra' }, t, { seed: 77 });
  ctx.restore();
}
/** a white serpent of light leaving a body (from) for the sea (to): k 0..1 how far it has gone; o.heads (5), o.a */
export function spiritSerpent(from, to, k, t = 0, o = {}) {
  const kk = clamp(k); if (kk <= 0.02) return;
  const [x0, y0] = from, [x1, y1] = to, n = 18, P = [];
  for (let i = 0; i <= n; i++) { const u = i / n * kk, x = lerp(x0, x1, u), y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * (o.arc ?? 260) + Math.sin(u * 10 - t * 3) * 26; P.push([x, y]); }
  ghost(() => serpent(0, 0, o.s ?? 0.7, t, { kind: 'rope', path: P, col: '#F4F2EA', belly: '#FFF8E0', heads: o.heads ?? 5 }), { a: o.a ?? 0.75, glow: 1.2 });
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(P[P.length - 1][0], P[P.length - 1][1], 160, 160, '#E8F4FF', 0.5); ctx.restore();
}
