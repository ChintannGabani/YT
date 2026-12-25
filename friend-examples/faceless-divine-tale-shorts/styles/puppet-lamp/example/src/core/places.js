// Everyday places, in leather (added 2026-12-18: the homes, courtyards and weddings that ritual and vrat stories need).
// Exported through Sets (sets.js). Scenes return front() like the others; pieces stand on the floor at (x, y).
//   house(x, y, s, o)            a village house: mud-plastered wall, painted border, a tiled roof, a door with a small
//                                toran, a lattice window, rangoli at the step (o.lit, o.col, o.roof, o.dark, o.flip)
//   tulsiChaura(x, y, s, t, o)   the raised Tulsi altar: tiers, a lamp niche, a painted swastik, the Tulsi plant (o.lit)
//   peepal(x, y, s, t, o)        the sacred fig: a broad trunk wrapped in red and yellow thread, a platform round it,
//                                heart-shaped leaves (o.lamp: a diya on the platform)
//   mandap(x, y, s, t, o)        a wedding pavilion: banana-stem pillars, a red and gold canopy, marigold strings, the
//                                sacred fire in the middle (o.fire 0..1.2)
//   rangoli(x, y, s, o)          a rangoli of coloured dots and petals on the floor (o.cols)
//   village(t, o)                a village street: far hills, a row of far houses in haze, houses and huts, a peepal
//                                (o.mood, o.sun, o.moon, o.stars, o.houses: [[x, s], ...], o.peepal: x | false, o.lit)
//   courtyard(t, o)              a home courtyard: the back wall with lamp niches and a doorway, the Tulsi altar, a
//                                rangoli (o.mood, o.tulsi: x | false, o.door: x, o.moon, o.lamps)
//   wedding(t, o)                a wedding at night: strings of lights, far houses, the mandap with its fire (o.mood, o.x)
//   cityFire(t, o)               a burning city: two skylines of towers and domes, fire along them, smoke and sparks
//                                (o.mood ('ember'), o.gold: golden walls (Lanka))
import { ctx, W, H, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, softEll, depth } from './lib.js';
import { leather, strip, inkLine, band, pleats, dotField, holes, ellPts, holeRosette, holeLine, LIGHT, INK } from './leather.js';
import { flame } from './puppet.js';
import { cached } from './cache.js';
import * as St from './stage.js';
import { GY, haze, motes, fore, fgPlants, fgLamps, mountains } from './sets.js';
import { flames, yagna } from './pieces.js';
import { swastikMark } from './signs.js';
import { bed, isNight } from './sound.js';

/** a village house standing at (x, y) */
export function house(x, y, s = 1, o = {}) {
  const dk = o.dark || 0, col = o.col || '#C9A27A', roof = o.roof || '#A8482A';
  ctx.save(); ctx.translate(x, y); ctx.scale((o.flip ? -1 : 1) * s, s);
  leather([[-200, 0], [200, 0], [200, -250], [-200, -250]], { col, poly: true, holes: 20, dark: dk, deco: (I, B) => {
    band(B, B.y1 - 40, 30, { fillIn: '#F0E6D0', col: '#8E2A1E' });                // the painted skirting
    dotField({ ...B, y1: B.y1 - 50 }, 46, { col: rgba(INK, 0.1), r: 3 });
  } });
  leather([[-60, 0], [20, 0], [20, -170], [-60, -170]], { col: '#4A2A14', poly: true, holes: 0, glow: 0.4, dark: dk, deco: (I, B) => {   // the door
    if (o.lit) softEll(B.cx, B.cy, 60, 100, '#FFD27A', 0.9); else pleats(B, 20, { w: 2 });
  } });
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-56 + i * 18, -172); leather([[0, 0], [7, 10], [0, 26], [-7, 10]], { col: '#4F8A3A', edge: 2, holes: 0, dark: dk }); ctx.restore(); }   // a little toran over it
  leather([[70, -110], [160, -110], [160, -190], [70, -190]], { col: '#3A2210', poly: true, holes: 0, glow: 0.3, dark: dk, deco: (I, B) => {   // the lattice window
    if (o.lit) softEll(B.cx, B.cy, 50, 40, '#FFD27A', 0.8);
    for (let i = 1; i < 4; i++) { inkLine([[B.x0 + i * B.w / 4, B.y0], [B.x0 + i * B.w / 4, B.y1]], 3, '#5A3A1E'); inkLine([[B.x0, B.y0 + i * B.h / 4], [B.x1, B.y0 + i * B.h / 4]], 3, '#5A3A1E'); }
  } });
  leather([[-250, -230], [250, -230], [170, -370], [-170, -370]], { col: roof, poly: true, holes: 22, dark: dk, deco: (I, B) => {   // the tiled roof
    for (let r = 0; r < 5; r++) for (let c = 0; c < 18; c++) { const yy = B.y0 + 14 + r * 28, xx = B.x0 + c * 30 + (r & 1) * 15; ctx.strokeStyle = rgba(INK, 0.45); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(xx, yy, 13, 0, Math.PI); ctx.stroke(); }
  } });
  if (o.rangoli !== false) rangoli(-20, 24, 0.35, { dark: dk });
  ctx.restore();
}

/** a rangoli on the floor at (x, y): rings of coloured dots and petals, seen a little from above */
export function rangoli(x, y, s = 1, o = {}) {
  const cols = o.cols || ['#E23A6A', '#F0A22E', '#F6E6C0', '#3E9A5A', '#5A6AD0'];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s * 0.42);
  for (let r = 0; r < 4; r++) {
    const R = 50 + r * 55, n = 8 + r * 6, c = cols[r % cols.length];
    for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.save(); ctx.translate(Math.cos(a) * R, Math.sin(a) * R); ctx.rotate(a); ctx.fillStyle = shade(c, -0.3 * (o.dark || 0)); ctx.beginPath(); ctx.ellipse(0, 0, 22, 10, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  }
  ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
  ctx.fillStyle = '#FFF4D0'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 250, Math.sin(a) * 250, 5, 0, TAU); ctx.fill(); }
  ctx.restore();
}

/** the Tulsi altar (tulsi chaura) */
export function tulsiChaura(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-120, 0], [120, 0], [120, -50], [-120, -50]], { col: '#C9A27A', poly: true, holes: 14, dark: dk, deco: (I, B) => band(B, B.y0 + 10, 22, { fillIn: '#B3261E', col: '#F0E6D0' }) });
  leather([[-90, -50], [90, -50], [80, -270], [-80, -270]], { col: '#E2C08A', poly: true, holes: 16, dark: dk, deco: (I, B) => {
    band(B, B.y0 + 6, 18, { fillIn: '#B3261E', dots: '#F6C64E', zig: false }); band(B, B.y1 - 26, 18, { fillIn: '#B3261E', dots: '#F6C64E', zig: false });
  } });
  leather([[-34, -90], [34, -90], [34, -160], [0, -186], [-34, -160]], { col: '#2A1408', poly: true, holes: 0, glow: 0.4, dark: dk, deco: () => { if (o.lit !== false) softEll(0, -130, 40, 50, '#FFD27A', 0.9); } });   // the lamp niche
  if (o.lit !== false) { ctx.save(); ctx.translate(0, -100); ctx.scale(0.36, 0.36); leather([[-50, 0], [50, 0], [30, 30], [-30, 30]], { col: '#B5652B', edge: 4, holes: 0 }); flame(0, -2, 1, t, 7); ctx.restore(); }
  ctx.save(); ctx.translate(0, -222); ctx.scale(0.5, 0.5); swastikMark(); ctx.restore();
  leather([[-100, -270], [100, -270], [110, -300], [-110, -300]], { col: '#C9862E', poly: true, holes: 12, dark: dk });
  // the Tulsi: a bushy plant of small leaves, purple flower spikes
  const sw = noise(t * 0.6 + x, 3) * 0.03;
  ctx.save(); ctx.translate(0, -300); ctx.rotate(sw);
  for (let i = 0; i < 7; i++) inkLine([[0, 0], [(i - 3) * 26, -120 - Math.abs(i - 3) * -8 - (3 - Math.abs(i - 3)) * 26]], 4, '#3A5A22');
  for (let i = 0; i < 26; i++) { const a = rnd(i * 3.1) * Math.PI, d = 40 + rnd(i * 7.7) * 110; ctx.save(); ctx.translate(Math.cos(a) * d * 0.9 * (rnd(i) > 0.5 ? 1 : -1), -60 - Math.sin(a) * d); ctx.rotate(rnd(i * 2.2) * 6); leather(ellPts(0, 0, 11, 19, 10), { col: rnd(i * 5) > 0.5 ? '#4F8A3A' : '#3E7A30', edge: 2, holes: 0, dark: dk }); ctx.restore(); }
  for (const px of [-70, 0, 70]) leather([[px - 6, -150], [px + 6, -150], [px + 3, -200], [px - 3, -200]], { col: '#7A3A6A', edge: 2, holes: 0, dark: dk });
  ctx.restore();
  ctx.restore();
}

/** the sacred fig (peepal), threads tied round it, a platform at its foot */
export function peepal(x, y, s = 1, t = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.rotate(noise(t * 0.45, 31) * 0.006);
  cached(`peepal|${o.dark || 0}`, [-820, -1300, 820, 40], () => peepalBody(o));
  ctx.restore();
  if (o.lamp !== false) { ctx.save(); ctx.translate(150, -60); ctx.scale(0.5, 0.5); leather([[-50, 0], [50, 0], [30, 30], [-30, 30]], { col: '#B5652B', edge: 4, holes: 0 }); flame(0, -2, 1, t, 4); ctx.restore(); }
  ctx.restore();
}
function peepalBody(o) {
  const dk = o.dark || 0;
  leather([[-330, 0], [330, 0], [300, -70], [-300, -70]], { col: '#B9A27A', poly: true, holes: 24, dark: dk, deco: (I, B) => { for (let i = 0; i < 9; i++) inkLine([[B.x0 + i * 75, B.y0], [B.x0 + i * 75, B.y1]], 2, rgba(INK, 0.35)); } });   // the platform
  leather([[-120, -60], [-70, -160], [-60, -520], [-150, -760], [-110, -780], [-20, -600], [30, -820], [80, -800], [50, -560], [140, -740], [180, -720], [70, -460], [70, -160], [130, -60]], { col: '#6A4A2E', holes: 18, dark: dk, deco: (I, B) => {
    for (let i = 0; i < 7; i++) inkLine([[-50 + i * 16, -70], [-40 + i * 14, -500]], 2.4, rgba(INK, 0.4));
    for (const [yy, c] of [[-230, '#B3261E'], [-246, '#F0C030'], [-262, '#B3261E'], [-300, '#F0C030'], [-316, '#B3261E']]) { ctx.fillStyle = c; ctx.fillRect(-90, yy, 180, 9); }   // the kalava threads
  } });
  const leaf = (lx, ly, r, a, c) => { ctx.save(); ctx.translate(lx, ly); ctx.rotate(a); leather([[0, -r * 1.5], [r * 0.5, -r * 1.0], [r, -r * 0.2], [r * 0.6, r * 0.5], [0, r * 0.9], [-r * 0.6, r * 0.5], [-r, -r * 0.2], [-r * 0.5, -r * 1.0]], { col: c, edge: 2.5, holes: 0, glow: 0, dark: dk }); ctx.restore(); };
  const blobs = [[0, -900, 380, 240], [-330, -760, 260, 180], [330, -770, 270, 180], [-150, -1080, 260, 160], [170, -1060, 260, 170]];
  for (const [bx, by, rx, ry] of blobs) leather(ellPts(bx, by, rx, ry, 26).map(([px, py], i) => [px + Math.sin(i * 2.3) * 16, py + Math.cos(i * 1.7) * 16]), { col: '#3E6E2E', holes: 0, dark: dk });
  for (let i = 0; i < 90; i++) { const b = blobs[i % blobs.length], a = rnd(i * 3.7) * TAU, d = Math.sqrt(rnd(i * 5.1)); leaf(b[0] + Math.cos(a) * b[2] * d * 0.92, b[1] + Math.sin(a) * b[3] * d * 0.92, 15 + rnd(i) * 7, rnd(i * 9) * 6, rnd(i * 2) > 0.5 ? '#5E9A3E' : '#4C8434'); }
}

/** a wedding pavilion with the sacred fire */
export function mandap(x, y, s = 1, t = 0, o = {}) {
  const dk = o.dark || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-360, 0], [360, 0], [340, -50], [-340, -50]], { col: '#C9A27A', poly: true, holes: 20, dark: dk, deco: (I, B) => band(B, B.y0 + 8, 22, { fillIn: '#B3261E', dots: '#F6C64E', zig: false }) });
  const pillar = (px, back) => leather([[px - 22, -50], [px + 22, -50], [px + 22, -640], [px - 22, -640]], { col: back ? '#5A8A3A' : '#6E9E46', poly: true, holes: 0, dark: dk + (back ? 0.3 : 0), deco: (I, B) => { for (let i = 0; i < 9; i++) inkLine([[B.x0, -90 - i * 62], [B.x1, -110 - i * 62]], 3, rgba('#2A4A1A', 0.6)); } });
  pillar(-240, true); pillar(240, true);
  if ((o.fire ?? 1) > 0) { ctx.save(); ctx.translate(0, -50); yagna(0, 0, 0.55, t, { size: o.fire ?? 1, dark: dk }); ctx.restore(); }
  pillar(-330, false); pillar(330, false);
  for (const px of [-330, 330]) { ctx.save(); ctx.translate(px, -640); ctx.scale(0.7, 0.7); leather([[-46, -16], [46, -16], [58, 30], [40, 76], [-40, 76], [-58, 30]], { col: '#C9963E', edge: 4, holes: 10, dark: dk }); ctx.restore(); }
  leather([[-420, -650], [420, -650], [380, -720], [0, -800], [-380, -720]], { col: '#B3261E', holes: 22, dark: dk, deco: (I, B) => { band(B, -684, 22, { fillIn: '#F0C030', dots: '#B3261E' }); dotField({ ...B, y1: -700 }, 34, { col: rgba('#F6C64E', 0.5), r: 4 }); } });
  for (let i = 0; i < 9; i++) {   // the scalloped hem and marigold strings
    const px = -380 + i * 95;
    leather(ellPts(px + 47, -650, 47, 26, 14).filter(([, py]) => py >= -650), { col: '#F0C030', poly: true, edge: 3, holes: 0, dark: dk });
    const len = 4 + (i % 3) * 2, sw = noise(t * 0.8 + i, 8) * 4;
    for (let k = 0; k < len; k++) leather(ellPts(px + sw * k / len, -630 + k * 24, 11, 10, 10), { col: k % 2 ? '#F0A22E' : '#E2762A', edge: 2, holes: 0, glow: 0.4, dark: dk });
  }
  ctx.restore();
}

// ───────────── scenes ─────────────
export function village(t, o = {}) {
  St.screen(o.mood || 'day', t, { lamp: o.lamp || [600, 760] }); bed(isNight(St.SCREEN.name) ? 'crickets_night' : 'village');
  if (o.behind) o.behind();
  depth(0.15, () => { if (o.moon) St.moonDisc(o.moon, o.moonY ?? 420, 60); else if (o.sun !== false) St.sunDisc(o.sun ?? 820, o.sunY ?? 440, 80, t); if (o.stars) St.stars(t, 24, 620); });
  depth(0.3, () => St.clouds(360, t, { n: 2, seed: 7 }));
  mountains(GY - 80, t, { col: o.hillCol || '#7A6A58', seed: 5 });
  depth(0.6, () => { for (let i = 0; i < 7; i++) { const hx = -500 + i * 340; (i % 3 === 1 ? St.hut(hx, GY - 150, 0.45, { lit: o.lit, dark: 0.35 }) : house(hx, GY - 150, 0.45, { dark: 0.35, lit: o.lit && i % 2, rangoli: false, flip: i % 2 })); } });
  haze(GY - 170, { d: 0.6, a: 0.22, h: 260 });
  St.ground(GY, 'earth', t);
  if (o.peepal !== false) peepal(o.peepal ?? 900, GY, 0.62, t, { lamp: o.lit });
  for (const [hx, hs, flip] of o.houses || [[-120, 0.9], [330, 0.82, true]]) house(hx, GY, hs, { lit: o.lit, flip });
  motes(t, { n: 12, col: '#FFF4C8' });
  return () => { if (o.front !== 'none') fore(() => fgPlants(t, { side: o.plants }), { d: 1.4, blur: 3 }); };
}
export function courtyard(t, o = {}) {
  St.screen(o.mood || 'dusk', t, { lamp: o.lamp || [540, 700] }); bed(/day|dawn/.test(St.SCREEN.name) ? 'birds_morning' : 'crickets_night');
  if (o.behind) o.behind();
  depth(0.15, () => { if (o.moon !== false) St.moonDisc(o.moon ?? 820, 360, 54); if (o.stars !== false) St.stars(t, 18, 520); });
  depth(0.85, () => {   // the back wall of the house, lamp niches, the doorway
    const top = GY - 640, X0 = -900, X1 = W + 900;
    leather([[X0, GY + 20], [X1, GY + 20], [X1, top], [X0, top]], { col: o.wall || '#C9A27A', poly: true, holes: 40, deco: (I, B) => {
      band(B, top + 10, 30, { fillIn: '#B3261E', dots: '#F6C64E' }); band(B, GY - 70, 40, { fillIn: '#F0E6D0', col: '#8E2A1E' });
      dotField({ ...B, y0: top + 60, y1: GY - 90 }, 60, { col: rgba(INK, 0.08), r: 4 });
    } });
    leather([[X0, top + 8], [X1, top + 8], [X1, top - 50], [X0, top - 50]], { col: '#A8482A', poly: true, holes: 30, deco: (I, B) => { for (let c = 0; c < 140; c++) { ctx.strokeStyle = rgba(INK, 0.4); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(B.x0 + c * 26, B.y0 + 16, 12, 0, Math.PI); ctx.stroke(); } } });
    const dx = o.door ?? 890;
    leather([[dx - 110, GY + 20], [dx + 110, GY + 20], [dx + 110, GY - 330], [dx, GY - 400], [dx - 110, GY - 330]], { col: '#3A2210', poly: true, holes: 0, glow: 0.5, deco: (I, B) => { softEll(B.cx, B.cy + 40, 120, 220, '#FFD27A', o.doorLit === false ? 0 : 0.6); pleats(B, 36, { w: 2.4, col: rgba('#1A0C04', 0.5) }); } });
    for (let i = 0; i < 7; i++) { ctx.save(); ctx.translate(dx - 96 + i * 32, GY - 336 - Math.sin(i / 6 * Math.PI) * 50); leather([[0, 0], [9, 14], [0, 34], [-9, 14]], { col: '#4F8A3A', edge: 2, holes: 0 }); ctx.restore(); }
    for (const nx of o.lamps || [-300, 110, 1340]) {   // niches with lamps
      leather([[nx - 44, GY - 280], [nx + 44, GY - 280], [nx + 44, GY - 380], [nx, GY - 420], [nx - 44, GY - 380]], { col: '#2A1408', poly: true, holes: 0, glow: 0.4, deco: () => softEll(nx, GY - 330, 50, 60, '#FFD27A', 0.9) });
      ctx.save(); ctx.translate(nx, GY - 296); ctx.scale(0.4, 0.4); leather([[-50, 0], [50, 0], [30, 30], [-30, 30]], { col: '#B5652B', edge: 4, holes: 0 }); flame(0, -2, 1, t, nx); ctx.restore();
    }
  });
  St.ground(GY, 'earth', t);
  rangoli(o.rangoli ?? 300, GY + 120, 0.9);
  if (o.tulsi !== false) tulsiChaura(o.tulsi ?? 330, GY + 10, 0.95, t);
  motes(t, { n: 12, col: '#FFF4C8' });
  return () => { if (o.front !== 'none') fore(() => fgLamps(t, { n: 4 }), { d: 1.35, blur: 2 }); };
}
export function wedding(t, o = {}) {
  St.screen(o.mood || 'night', t, { lamp: o.lamp || [540, 820] }); bed('crowd_murmur');
  if (o.behind) o.behind();
  depth(0.15, () => { St.moonDisc(o.moon ?? 860, 380, 50); St.stars(t, 26, 600); });
  depth(0.5, () => {   // strings of little lights across the sky
    for (let r = 0; r < 3; r++) for (let i = 0; i < 40; i++) { const u = i / 39, px = lerp(-700, W + 700, u), py = 420 + r * 90 + Math.sin(u * Math.PI * 3) * 50; const on = 0.6 + 0.4 * Math.sin(t * 3 + i + r); ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(px, py, 16, 16, r % 2 ? '#FFD27A' : '#FF9A5A', on); ctx.restore(); ctx.fillStyle = '#FFF2C0'; ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 6; i++) house(-400 + i * 420, GY - 120, 0.5, { dark: 0.45, lit: true, rangoli: false, flip: i % 2 });
  });
  haze(GY - 140, { d: 0.5, a: 0.2, h: 240 });
  St.ground(GY, 'earth', t, { rug: o.x ?? 540 });
  mandap(o.x ?? 540, GY + 10, o.s ?? 0.9, t, { fire: o.fire });
  St.diyas(GY + 70, t, 6, 70, 1010, 0.6);
  motes(t, { n: 14, col: '#FFE4A8' });
  return () => { if (o.front !== 'none') fore(() => fgLamps(t, { n: 5 }), { d: 1.35, blur: 2 }); };
}
export function cityFire(t, o = {}) {
  St.screen(o.mood || 'ember', t, { lamp: o.lamp || [540, 760] }); bed('fire', 'wind');
  if (o.behind) o.behind();
  const sky = (d, y, s, dk, seed, fire) => depth(d, () => {
    for (let i = 0; i < 9; i++) {
      const bx = -700 + i * 300 + rnd(i * seed) * 80, h = (260 + rnd(i * 3.3 + seed) * 260) * s, wv = 110 * s;
      leather([[bx - wv, y], [bx + wv, y], [bx + wv, y - h], [bx + wv * 0.6, y - h - 60 * s], [bx, y - h - 150 * s], [bx - wv * 0.6, y - h - 60 * s], [bx - wv, y - h]], { col: o.gold ? '#C9962E' : '#4A2416', dark: dk, holes: 14, deco: (I, B) => {
        band(B, y - h * 0.55, 18, { fillIn: shade(o.gold ? '#C9962E' : '#4A2416', 0.2), zig: false });
        for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c++) {   // arched windows, lit from inside
          const wx = bx + c * wv * 0.55, wy = y - h * (0.2 + r * 0.24), ww = 16 * s, wh = 34 * s;
          leather([[wx - ww, wy], [wx + ww, wy], [wx + ww, wy - wh], [wx, wy - wh - ww], [wx - ww, wy - wh]], { col: '#2A0C04', edge: 2, holes: 0, glow: 0, deco: () => softEll(wx, wy - wh * 0.5, ww * 1.6, wh, '#FF8A2A', 0.85) });
        }
      } });
      ctx.save(); ctx.translate(bx, y - h - 150 * s); ctx.scale(s, s); leather([[-6, 0], [6, 0], [3, -50], [-3, -50]], { col: '#E2B04A', edge: 2, holes: 0, dark: dk }); leather(ellPts(0, -56, 10, 10, 10), { col: '#E2B04A', edge: 2, holes: 0, dark: dk }); ctx.restore();
      if (fire) { ctx.save(); ctx.translate(bx + 30, y - h * (0.3 + rnd(i) * 0.5)); ctx.scale(0.55 * s, 0.6 * s); flames(t, 0.9, i + seed); ctx.restore(); }
    }
  });
  sky(0.35, GY - 300, 0.7, 0.55, 5, true);
  haze(GY - 320, { d: 0.4, a: 0.25, h: 280, col: '#FF8A3A' });
  sky(0.65, GY - 120, 1, 0.25, 9, true);
  St.smoke(t, 0.35);
  St.ground(GY, 'stone', t);
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-200 + i * 360, GY + 20); ctx.scale(0.8, 0.9); flames(t, 1 + rnd(i) * 0.4, i + 20); ctx.restore(); }
  motes(t, { n: 30, col: '#FFB050', size: 3.2, rise: 60 });
  return () => {};
}
