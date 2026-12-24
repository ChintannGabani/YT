// Built places: classroom, hospital ward, railway platform, old haveli, home courtyard.
import type { Ctx } from '../../engine/draw.ts';
import { blob, curve, ellipse, glow, limb, line, linear, poly, radial } from '../../engine/draw.ts';
import type { PlaceSpec } from '../../engine/types.ts';
import { TAU, css, hex, mixc, noise1, rng, type RGB } from '../../engine/util.ts';
import {
  H, LAMP, W, X0, X1, Y0, Y1, begin, beginInside, bench, board, bunting, bush, clayPot, cow, diyaCup, flame, garland, hills, indoorGround, lampGlow, lampPost, outdoorGround, outdoorSound, overhang, ripples, sky, skyline, tiles,
  tree, wash, painter, type Paint, type Place,
} from './kit.ts';

/** Darkens a wall or floor away from the lamp. */
function fall(c: Ctx, x: number, y: number, r0: number, r1: number, near: string, mid: string, far: string, box: [number, number, number, number], holes: [number, number, number, number][] = []) {
  c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = radial(c, x, y, r0, r1, [[0, near], [0.5, mid], [1, far]]); c.beginPath(); c.rect(...box); for (const h of holes) c.rect(...h); c.fill('evenodd'); c.restore();
}
function windowFrame(c: Ctx, L: Paint, x: number, y: number, w: number, h: number, wood: string, bars = 4) {
  c.strokeStyle = L(wood); c.lineWidth = 18; c.strokeRect(x - 4, y - 4, w + 8, h + 8); for (let i = 1; i < bars; i++) line(c, L(wood, 0, 0.7), 6, [x + w * i / bars, y, x + w * i / bars, y + h]); line(c, L(wood, 0, 0.7), 7, [x, y + h * 0.36, x + w, y + h * 0.36]); c.fillStyle = L(wood, 0, 1.1); c.fillRect(x - 28, y + h + 6, w + 56, 16);
}

// ------------------------------------------------------------------ classroom
export function school(p: PlaceSpec): Place {
  const { pal, own, seed, weather, wet, L, lampOn, night } = beginInside(p, [255, 236, 196]), FL = 800, wall = String(p.wall ?? '#d8c48e'), chalk = String(p.board ?? 'आज का पाठ'), wins: [number, number, number, number][] = [[-250, 270, 260, 300], [1560, 270, 260, 300], [1960, 270, 260, 300]];
  return {
    indoor: true, wet: false, pal: own, room: 0.2, ambience: wet ? ['rain-indoor', 'room'] : ['room', night > 0.5 ? 'crickets-far' : 'birds-far'], ground: indoorGround,
    lights: lampOn ? [{ x: 960, y: 200, r: 1300, color: [255, 236, 196], k: 0.8, electric: true }] : [{ x: 1700, y: 420, r: 900, color: hex(pal.key), k: 0.34 }],
    shafts: !lampOn && !wet ? [{ x: 1690, y: 290, dx: -520, len: 760, w0: 240, w1: 420, k: 0.2 }] : [],
    back: [
      { depth: 0.7, paint: c => { sky(c, pal, seed, weather, 620); hills(c, painter(pal)('#5f8a5e', 0.35), 560, 80, seed); for (const x of [-120, 1700, 2110]) tree(c, painter(pal), x, 700, 420, seed + x, 0.25); } },
      {
        depth: 0.07, paint: c => {
          const q = rng(seed + 2); c.save(); c.beginPath(); c.rect(X0, Y0, W, FL - Y0); for (const w of wins) c.rect(...w); c.clip('evenodd'); c.fillStyle = L(wall); c.fillRect(X0, Y0, W, FL - Y0); wash(c, X0, Y0, W, FL - Y0, q, 120, 1.4); c.fillStyle = L('#7a4a3a', 0, 0.9); c.fillRect(X0, FL - 190, W, 190); wash(c, X0, FL - 190, W, 190, q, 30, 1.6); line(c, L('#efe3c4'), 6, [X0, FL - 190, X1, FL - 190]); c.restore(); for (const w of wins) windowFrame(c, L, ...w, '#5a6f5a');
          // blackboard with chalk drawings
          c.fillStyle = L('#6b4630'); c.beginPath(); c.roundRect(560, 206, 800, 366, 8); c.fill(); c.fillStyle = linear(c, 0, 220, 0, 560, [[0, L('#2c4a40')], [1, L('#233c35')]]); c.fillRect(580, 226, 760, 326); wash(c, 580, 226, 760, 326, q, 26, 1.6); board(c, chalk, 620, 240, 680, 118, 'rgba(0,0,0,0)', L('#f3f0e4', 0, 0.98), 'rgba(0,0,0,0)');
          c.globalAlpha = 0.72; const ch = L('#f3f0e4'); blobRing(c, L('#f5d77a'), 700, 452, 34); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; line(c, L('#f5d77a'), 4, [700 + Math.cos(a) * 46, 452 + Math.sin(a) * 46, 700 + Math.cos(a) * 62, 452 + Math.sin(a) * 62]); } line(c, ch, 4, [860, 520, 860, 440, 920, 396, 980, 440, 980, 520, 860, 520]); line(c, ch, 4, [900, 520, 900, 474, 938, 474, 938, 520]); line(c, L('#9fd08a'), 5, [1130, 520, 1130, 450]); blobRing(c, L('#9fd08a'), 1130, 424, 34); for (let i = 0; i < 4; i++) curve(c, ch, 3, 1200 + i * 26, 420 + (i % 2) * 12, 1210 + i * 26, 408 + (i % 2) * 12, 1220 + i * 26, 420 + (i % 2) * 12); c.globalAlpha = 1;
          c.fillStyle = L('#8a5c3f'); c.fillRect(556, 568, 808, 13); for (let i = 0; i < 4; i++) { c.fillStyle = L(['#f5f1e6', '#f0a0a0', '#f5d77a', '#f5f1e6'][i]); c.fillRect(1180 + i * 34, 560, 24, 8); }
          for (const [x, y, s] of [[170, 300, '#5a86a8'], [330, 300, '#b86a4a']] as const) { c.fillStyle = L('#f1ead7'); c.fillRect(x, y, 132, 176); c.fillStyle = L(s); c.fillRect(x + 12, y + 12, 108, 90); for (let i = 0; i < 4; i++) line(c, L('#8a8478'), 4, [x + 16, y + 118 + i * 14, x + 112 - i * 12, y + 118 + i * 14]); }
          blob(c, L('#4a3a32'), 960, 128, 46); blob(c, L('#f5efdd'), 960, 128, 38); line(c, L('#2b2320'), 5, [960, 128, 976, 112]); line(c, L('#2b2320'), 4, [960, 128, 956, 100]);
          if (lampOn) fall(c, 960, 300, 200, 1400, '#fff8e8', '#cdb79c', '#4b4460', [X0, Y0, W, FL - Y0], wins);
        },
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 4), fl = '#a98a6a'; c.fillStyle = linear(c, 0, FL, 0, 1200, [[0, L(fl, 0, 0.84)], [1, L(fl, 0, 1.02)]]); c.fillRect(X0, FL, W, H); wash(c, X0, FL, W, 540, q, 70, 1.4); tiles(c, L(fl, 0, 0.76), FL, 430, 160, 40, 22, 3); c.fillStyle = linear(c, 0, FL, 0, FL + 56, [[0, 'rgba(20,10,16,0.36)'], [1, 'rgba(20,10,16,0)']]); c.fillRect(X0, FL, W, 56);
          // teacher's table, then rows of desks at both sides
          c.fillStyle = L('#6a452e', 0, 0.8); for (const x of [1396, 1654]) c.fillRect(x, 722, 18, 116); poly(c, [[1376, 700], [1690, 700], [1712, 728], [1354, 728]]); c.fillStyle = L('#9a6a46'); c.fill(); c.fillStyle = L('#6a452e'); c.fillRect(1354, 728, 358, 16); for (const [i, col] of ['#c9483a', '#3f74b0', '#e0ac45'].entries()) { c.fillStyle = L(col); c.fillRect(1420 + i * 5, 686 - i * 15, 92 - i * 10, 14); } blob(c, L('#d9a441'), 1620, 680, 24); blob(c, L('#4f8a9a'), 1620, 680, 18); line(c, L('#4a3a32'), 5, [1620, 704, 1620, 712]);
          for (const [x, y, s] of [[-150, 900, 1], [160, 880, 0.94], [1880, 900, 1], [-60, 1050, 1.24], [1930, 1060, 1.24]] as const) { c.save(); c.translate(x, y); c.scale(s, s); blob(c, 'rgba(10,8,18,0.3)', 0, 4, 150, 12); for (const k of [-110, 96]) { c.fillStyle = L('#5b3a28'); c.fillRect(k, -118, 14, 120); } poly(c, [[-126, -142], [126, -142], [142, -112], [-142, -112]]); c.fillStyle = L('#a9744c'); c.fill(); c.fillStyle = L('#7a4f34'); c.fillRect(-142, -112, 284, 24); c.fillStyle = L('#efe6d2'); c.fillRect(-50, -148, 74, 9); c.restore(); }
          if (lampOn) fall(c, 960, 860, 120, 1300, '#fff4de', '#bba594', '#4a4260', [X0, FL, W, H]);
        },
      },
    ],
    front: [],
    glows: (c, _t, power) => { if (lampOn) { c.save(); c.globalCompositeOperation = 'source-over'; c.fillStyle = power > 0.4 ? '#fff9ea' : '#b9b4a8'; c.fillRect(700, 52, 520, 14); c.restore(); glow(c, 960, 60, 560, [255, 236, 196], 0.42 * power); } else if (!wet) { c.fillStyle = linear(c, 1560, 0, 1060, 0, [[0, css(pal.key, 0.16)], [1, css(pal.key, 0)]]); poly(c, [[1560, 270], [1820, 270], [1400, 1080], [960, 1080]]); c.fill(); } },
  };
}
function blobRing(c: Ctx, color: string, x: number, y: number, r: number) { c.strokeStyle = color; c.lineWidth = 5; ellipse(c, x, y, r, r); c.stroke(); }

// ------------------------------------------------------------------ hospital ward
export function hospital(p: PlaceSpec): Place {
  const tube: RGB = [214, 236, 246], { pal, own, seed, weather, wet, L, lampOn, night } = beginInside(p, tube, [128, 146, 160]), FL = 800, bed = Number(p.bedX ?? 1240), win: [number, number, number, number] = [330, 260, 280, 290], wall = String(p.wall ?? '#b9d3cc');
  return {
    indoor: true, wet: false, pal: own, room: 0.18, ambience: wet ? ['rain-indoor', 'room'] : ['room'], ground: indoorGround, gloss: 0.12,
    lights: lampOn ? [{ x: 960, y: 150, r: 1350, color: tube, k: 0.7, electric: true }] : [{ x: 470, y: 420, r: 900, color: hex(pal.key), k: 0.36 }],
    shafts: !lampOn && !wet ? [{ x: 470, y: 280, dx: 360, len: 760, w0: 250, w1: 420, k: 0.18 }] : [],
    back: [
      { depth: 0.7, paint: c => { sky(c, pal, seed, weather, 620); skyline(c, painter(pal), 620, 80, 260, seed, 0.45, night); } },
      {
        depth: 0.07, paint: c => {
          const q = rng(seed + 2); c.save(); c.beginPath(); c.rect(X0, Y0, W, FL - Y0); c.rect(...win); c.clip('evenodd'); c.fillStyle = L(wall); c.fillRect(X0, Y0, W, FL - Y0); wash(c, X0, Y0, W, FL - Y0, q, 90, 1); c.fillStyle = L('#6fa39a'); c.fillRect(X0, FL - 210, W, 210); c.fillStyle = L('#eef6f2'); c.fillRect(X0, FL - 216, W, 9); for (let x = X0; x < X1; x += 70) line(c, L('#5b8c84'), 2, [x, FL - 206, x, FL]); line(c, L('#5b8c84'), 2, [X0, FL - 104, X1, FL - 104]); c.restore(); windowFrame(c, L, ...win, '#e8eeea', 3);
          c.fillStyle = L('#5a7f8f'); c.fillRect(-60, 300, 236, 500); c.fillStyle = L('#7fa8b6'); c.fillRect(-44, 316, 204, 484); c.fillStyle = L('#d5ecf4', 0, night > 0.4 ? 1.1 : 1); c.fillRect(20, 372, 76, 130); blob(c, L('#e8eeea'), 138, 580, 9);
          c.fillStyle = L('#f4f8f6'); c.fillRect(bed + 40, 300, 150, 106); c.fillStyle = L('#cf4a43'); c.fillRect(bed + 102, 318, 26, 70); c.fillRect(bed + 80, 340, 70, 26); board(c, String(p.sign ?? 'वार्ड 3'), 700, 250, 210, 76, L('#2f6f86'), L('#f4f8f6'));
          c.fillStyle = L('#8fa3a6'); c.fillRect(880, 176, 1100, 8); for (let i = 0; i < 9; i++) { const x = 1700 + i * 30; c.fillStyle = linear(c, x, 0, x + 30, 0, [[0, L('#a9d0c0', 0, 1.1)], [0.5, L('#a9d0c0')], [1, L('#7fae9d')]]); c.beginPath(); c.moveTo(x, 184); c.lineTo(x + 32, 184); c.quadraticCurveTo(x + 36, 480, x + 32, 740); c.lineTo(x + 2, 740); c.quadraticCurveTo(x - 4, 480, x, 184); c.fill(); }
          if (lampOn) fall(c, 960, 260, 260, 1500, '#f8ffff', '#a9bcc4', '#3a4862', [X0, Y0, W, FL - Y0], [win]);
        },
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 4), fl = '#c2cbc6'; c.fillStyle = linear(c, 0, FL, 0, 1200, [[0, L(fl, 0, 0.84)], [1, L(fl)]]); c.fillRect(X0, FL, W, H); wash(c, X0, FL, W, 540, q, 50, 1); tiles(c, L(fl, 0, 0.84), FL, 430, 130, 32, 18, 3); c.fillStyle = linear(c, 0, FL, 0, FL + 56, [[0, 'rgba(10,20,30,0.34)'], [1, 'rgba(10,20,30,0)']]); c.fillRect(X0, FL, W, 56);
          blob(c, 'rgba(10,16,28,0.3)', bed + 230, 898, 330, 20); for (const x of [bed - 40, bed + 480]) { line(c, L('#d7dee0'), 13, [x, 890, x, x < bed ? 610 : 676]); blob(c, '#26262c', x, 894, 11); } for (let i = 0; i < 4; i++) line(c, L('#d7dee0'), 7, [bed - 40, 640 + i * 26, bed + 4, 640 + i * 26]); line(c, L('#d7dee0'), 13, [bed - 40, 612, bed + 6, 612, bed + 6, 760]); c.fillStyle = L('#a7b3b6'); c.fillRect(bed - 40, 796, 524, 14);
          c.fillStyle = linear(c, 0, 730, 0, 800, [[0, L('#f6f9f8')], [1, L('#cdd8d8')]]); c.beginPath(); c.roundRect(bed - 34, 734, 512, 64, 16); c.fill(); c.fillStyle = L('#fdfefd'); c.beginPath(); c.roundRect(bed - 14, 692, 132, 56, 24); c.fill(); c.fillStyle = L('#78a9b8'); c.beginPath(); c.moveTo(bed + 170, 730); c.quadraticCurveTo(bed + 330, 712, bed + 482, 732); c.lineTo(bed + 490, 846); c.quadraticCurveTo(bed + 330, 858, bed + 172, 840); c.closePath(); c.fill(); for (const k of [220, 300, 390]) curve(c, 'rgba(20,40,60,0.16)', 5, bed + k, 732, bed + k + 8, 790, bed + k - 6, 846);
          const iv = bed - 120; line(c, L('#c5ced2'), 8, [iv, 892, iv, 400]); line(c, L('#c5ced2'), 7, [iv - 34, 404, iv + 34, 404]); for (const k of [-34, 0, 34]) line(c, L('#c5ced2'), 7, [iv, 878, iv + k * 1.3, 900]); c.fillStyle = L('#d9ecf4', 0, 1); c.beginPath(); c.roundRect(iv + 14, 412, 42, 78, 12); c.fill(); c.fillStyle = L('#9fcfe0'); c.beginPath(); c.roundRect(iv + 17, 446, 36, 42, 9); c.fill(); curve(c, L('#d9ecf4'), 3, iv + 35, 490, iv + 30, 690, bed + 60, 740);
          bench(c, L, -20, 880, 330, '#5f8a94', true); if (lampOn) fall(c, 960, 860, 160, 1400, '#f4ffff', '#9fb2bc', '#3a4862', [X0, FL, W, H]);
        },
      },
    ],
    front: [],
    glows: (c, t, power) => { if (lampOn) { const f = power * (rngFlick(t) ? 0.86 : 1); c.save(); c.globalCompositeOperation = 'source-over'; c.fillStyle = power > 0.4 ? '#f4fdff' : '#9aa6ac'; c.fillRect(680, 70, 560, 13); c.restore(); glow(c, 960, 76, 620, tube, 0.4 * f); } },
  };
}
const rngFlick = (t: number) => noise1(t * 3.1, 77) > 0.86;

// ------------------------------------------------------------------ railway platform
export function station(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 610, name = String(p.name ?? 'रामपुर'), train = !!p.train, green = p.signal === 'green', lx = 760;
  const lamps: [number, number][] = [[lx, 352], [1420, 352]], coach = (c: Ctx, x: number, col: string) => {
    c.fillStyle = linear(c, 0, 330, 0, 740, [[0, L(col, 0.03, 1.14)], [0.6, L(col, 0.03)], [1, L(col, 0.03, 0.66)]]); c.beginPath(); c.roundRect(x, 330, 1010, 400, 22); c.fill(); c.fillStyle = L('#f0dfb0', 0.03); c.fillRect(x, 566, 1010, 16); c.fillStyle = L('#d8dade', 0.03, 0.8); c.beginPath(); c.roundRect(x + 4, 306, 1002, 44, 20); c.fill();
    for (let i = 0; i < 8; i++) { const wx = x + 120 + i * 98; c.fillStyle = L('#241f28'); c.fillRect(wx - 5, 407, 78, 126); c.fillStyle = night > 0.2 || wet ? '#ffd58c' : L('#5d7684'); c.fillRect(wx, 412, 68, 116); for (let k = 1; k < 5; k++) line(c, 'rgba(40,26,26,0.75)', 3, [wx, 412 + k * 24, wx + 68, 412 + k * 24]); if ((i * 7 + seed) % 3 === 0) { blob(c, '#6a3f2a', wx + 34, 462, 15, 18); blob(c, '#7f4a44', wx + 34, 516, 27, 28); } } for (const dx of [26, 926]) { c.fillStyle = L('#2a2028'); c.fillRect(x + dx, 392, 62, 338); c.fillStyle = night > 0.2 ? 'rgba(255,205,130,0.55)' : L('#574a50'); c.fillRect(x + dx + 6, 398, 50, 332); } board(c, `S${1 + (Math.round(x) % 7 + 7) % 7}`, x + 470, 592, 84, 46, L('#f0dfb0'), L('#4a2620'));
    c.fillStyle = L('#1f1c22'); c.fillRect(x - 40, 728, 1090, 24); };
  return {
    indoor: false, wet, pal, room: 0.1, ambience: train ? ['station', ...(wet ? ['rain'] : [])] : outdoorSound(pal, weather), gloss: 0.12, shafts: p.roof !== false ? [] : undefined, ground: outdoorGround(HZ, wet, 'stone', 1000, 812),
    lights: lampOn ? lamps.map(([x, y]) => ({ x, y, r: 780, color: LAMP, k: 0.56, electric: true })) : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.78, paint: c => { hills(c, L('#6d8396', 0.68), HZ + 8, 170, seed); hills(c, L('#55744f', 0.5), HZ + 24, 80, seed + 4, 30); } },
      { depth: 0.36, paint: c => { const q = rng(seed + 1); c.fillStyle = L('#74884c', 0.24); c.fillRect(X0, HZ + 30, W, 300); for (let i = 0; i < 13; i++) tree(c, L, X0 + i * 240 + q() * 100, 730, 220 + q() * 190, seed + i * 5, 0.32); const sx = 1690; line(c, L('#5b5560', 0.12), 13, [sx, 780, sx, 300]); for (let i = 0; i < 8; i++) line(c, L('#5b5560', 0.12), 5, [sx - 16, 350 + i * 52, sx + 16, 350 + i * 52]); c.fillStyle = L('#26232c', 0.05); c.beginPath(); c.roundRect(sx - 30, 258, 60, 124, 16); c.fill(); blob(c, green ? L('#4a2422') : '#ff5140', sx, 292, 17); blob(c, green ? '#5dff9a' : L('#1f3a2a'), sx, 346, 17); }, animate: (c, t) => { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 1690, green ? 346 : 292, 130, green ? [90, 255, 150] : [255, 70, 50], 0.7 + 0.1 * Math.sin(t * 2)); c.restore(); } },
      { depth: 0.12, paint: c => { c.fillStyle = linear(c, 0, 706, 0, 820, [[0, L('#6b6468', 0.08)], [1, L('#3d383e')]]); c.fillRect(X0, 712, W, 120); const q = rng(seed + 6); for (let i = 0; i < 700; i++) blob(c, L('#8a8288', 0, 0.6 + q() * 0.6), X0 + q() * W, 724 + q() * 70, 3 + q() * 5, 2 + q() * 3); for (let x = X0; x < X1; x += 44) { c.fillStyle = L('#5a4436', 0.04); c.fillRect(x, 750, 24, 14); } for (const y of [742, 764]) { c.fillStyle = L('#aab2ba', 0, night > 0.3 ? 1.1 : 1); c.fillRect(X0, y, W, 5); } if (train) for (let i = -1; i < 3; i++) coach(c, -260 + i * 1030, String(p.trainColor ?? '#8f3b34')); } },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 3), fl = '#a99a90'; c.fillStyle = L('#e9b52c', 0, 0.96); c.fillRect(X0, 792, W, 12); c.fillStyle = L(fl, 0, 0.55); c.fillRect(X0, 804, W, 8); c.fillStyle = linear(c, 0, 812, 0, Y1, [[0, L(fl, 0.02, 0.96)], [1, L(fl, 0, wet ? 0.6 : 0.8)]]); c.fillRect(X0, 812, W, H); wash(c, X0, 812, W, 528, q, 90, 1.5); tiles(c, L(fl, 0, 0.76), 812, 450, 150, 40, 24, 3);
          // name board, posts, roof edge, bench, clock
          for (const x of [1044, 1386]) line(c, L('#4a4652'), 12, [x, 850, x, 560]); board(c, name, 1010, 470, 410, 134, L('#f2c437'), L('#211d26'));
          if (p.roof !== false) { for (const x of [lx, 1420, 120, 2060]) { c.fillStyle = linear(c, x - 15, 0, x + 15, 0, [[0, L('#6f8f8a', 0, 1.15)], [1, L('#6f8f8a', 0, 0.55)]]); c.fillRect(x - 13, 200, 26, 648); c.fillStyle = L('#5b7a76', 0, 0.8); c.fillRect(x - 24, 830, 48, 22); for (const s of [-1, 1]) curve(c, L('#5b7a76'), 9, x, 330, x + s * 18, 226, x + s * 120, 206); } c.fillStyle = L('#7a4a3e', 0, 0.78); c.fillRect(X0, 132, W, 74); for (let x = X0; x < X1; x += 34) { c.fillStyle = L('#d9c6a0', 0, x / 34 % 2 ? 0.8 : 1); poly(c, [[x, 204], [x + 30, 204], [x + 30, 232], [x + 15, 250], [x, 232]]); c.fill(); } c.fillStyle = L('#3a2a30', 0, 0.8); c.fillRect(X0, Y0, W, 392); }
          bench(c, L, 390, 866, 300, '#4f7a86', true); c.fillStyle = L('#3b3440'); c.fillRect(1100, 232, 8, 60); blob(c, L('#2c2830'), 1104, 330, 48); blob(c, '#f8f0da', 1104, 330, 40); line(c, '#2b2320', 5, [1104, 330, 1118, 312]); line(c, '#2b2320', 4, [1104, 330, 1104, 300]);
          for (const [x, y] of lamps) { line(c, L('#3d3c44'), 7, [x, 206, x, y - 26]); poly(c, [[x - 12, y - 30], [x + 12, y - 30], [x + 40, y - 4], [x - 40, y - 4]]); c.fillStyle = L('#2e2d34'); c.fill(); blob(c, lampOn ? '#fff0c4' : L('#cfcfc4'), x, y, 22, 9); }
        },
        animate: wet ? (c, t) => ripples(c, t, [[500, 900, 160, 18], [1300, 960, 200, 24], [900, 1050, 200, 24]], css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [],
    glows: (c, t, power) => { if (lampOn) lamps.forEach(([x, y], i) => lampGlow(c, x, y, 900, power * (0.95 + 0.05 * noise1(t * 7, i)))); if (train && night > 0.2) { c.fillStyle = linear(c, 0, 800, 0, 930, [[0, 'rgba(255,205,130,0.22)'], [1, 'rgba(255,205,130,0)']]); c.fillRect(X0, 806, W, 130); } },
  };
}

// ------------------------------------------------------------------ old haveli hall
export function haveli(p: PlaceSpec): Place {
  const ruined = !!p.ruined, lamp: RGB = [255, 190, 110], b = beginInside({ ...p, lamp: p.lamp ?? !ruined }, lamp, [146, 116, 130]), { pal, seed, weather, wet, lampOn, night } = b, FL = 800, moon = night > 0.5 && !lampOn;
  const amb: RGB = moon ? [104, 118, 172] : b.amb, own = { ...b.own, amb, key: moon ? ([168, 196, 255] as RGB) : b.own.key }, L = moon ? painter({ ...own, amb }) : b.L, wall = String(p.wall ?? (ruined ? '#7d7f88' : '#b9705a')), arches: [number, number, number][] = [[430, 230, 0], [960, 270, 1], [1490, 230, 2]];
  const arch = (c: Ctx, x: number, w: number, top: number, bot: number) => { c.moveTo(x - w / 2, bot); c.lineTo(x - w / 2, top + w * 0.55); c.bezierCurveTo(x - w * 0.52, top + w * 0.2, x - w * 0.2, top + w * 0.16, x, top); c.bezierCurveTo(x + w * 0.2, top + w * 0.16, x + w * 0.52, top + w * 0.2, x + w / 2, top + w * 0.55); c.lineTo(x + w / 2, bot); c.closePath(); };
  return {
    indoor: true, wet: false, pal: own, room: 0.34, ambience: wet ? ['rain-indoor', 'wind'] : ruined || night > 0.5 ? ['wind-soft', 'crickets-far'] : ['room', 'birds-far'], ground: indoorGround, gloss: ruined ? 0.05 : 0.2,
    lights: lampOn ? [{ x: 960, y: 230, r: 1300, color: lamp, k: 0.78 }] : [{ x: 960, y: 420, r: 900, color: moon ? [120, 156, 255] : hex(pal.key), k: 0.42 }],
    shafts: lampOn || wet ? [] : arches.map(([x], i) => ({ x, y: 300, dx: -180 + i * 40, len: 800, w0: 170, w1: 330, k: moon ? 0.24 : 0.2, color: own.key })),
    back: [
      { depth: 0.75, paint: c => { sky(c, pal, seed, weather, 700); hills(c, painter(pal)('#3f5a48', 0.4), 640, 90, seed); for (const x of [380, 1010, 1560]) tree(c, painter(pal), x, 760, 480, seed + x, 0.3); } },
      {
        depth: 0.08, paint: c => {
          const q = rng(seed + 2); c.save(); c.beginPath(); c.rect(X0, Y0, W, FL - Y0); for (const [x, w] of arches) arch(c, x, w, 250, 690); c.clip('evenodd'); c.fillStyle = linear(c, 0, 0, 0, FL, [[0, L(wall, 0, 0.86)], [1, L(wall)]]); c.fillRect(X0, Y0, W, FL - Y0); wash(c, X0, Y0, W, FL - Y0, q, 150, ruined ? 2.6 : 1.5);
          c.fillStyle = L('#e2c58a', 0, ruined ? 0.66 : 1); c.fillRect(X0, 96, W, 16); c.fillRect(X0, 196, W, 10); for (let x = X0 + 20; x < X1; x += 72) { c.strokeStyle = L('#e2c58a', 0, ruined ? 0.6 : 0.95); c.lineWidth = 4; c.beginPath(); c.arc(x, 154, 26, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; blob(c, L(i % 2 ? '#e2c58a' : '#4f8f9a', 0, ruined ? 0.55 : 0.95), x + Math.cos(a) * 13, 154 + Math.sin(a) * 13, 8, 5, a); } }
          if (ruined) for (let i = 0; i < 14; i++) { let x = X0 + q() * W, y = 200 + q() * 400; const pts = [x, y]; for (let k = 0; k < 9; k++) { x += (q() - 0.5) * 54; y += 12 + q() * 28; pts.push(x, y); } line(c, 'rgba(16,12,24,0.5)', 3, pts); } c.restore();
          for (const [x, w] of arches) { c.beginPath(); arch(c, x, w, 250, 690); c.strokeStyle = L('#e2c58a', 0, ruined ? 0.72 : 1.05); c.lineWidth = 13; c.stroke(); for (let i = 1; i < 6; i++) line(c, L('#4a342c', 0, 0.9), 5, [x - w / 2 + w * i / 6, 690, x - w / 2 + w * i / 6, 520]); c.fillStyle = L('#6a4636'); c.fillRect(x - w / 2 - 6, 508, w + 12, 13); c.fillStyle = L('#e2c58a', 0, 0.7); c.fillRect(x - w / 2 - 22, 688, w + 44, 20); }
          for (const x of [165, 695, 1225, 1755]) { const g = linear(c, x - 44, 0, x + 44, 0, [[0, L(wall, 0, 1.36)], [0.4, L(wall, 0, 1.1)], [1, L(wall, 0, 0.5)]]); c.fillStyle = g; c.fillRect(x - 36, 262, 72, 492); c.fillRect(x - 56, 226, 112, 38); c.fillRect(x - 56, 750, 112, 50); c.fillStyle = L('#e2c58a', 0, ruined ? 0.62 : 0.95); c.fillRect(x - 40, 300, 80, 9); c.fillRect(x - 40, 706, 80, 9); for (let i = -2; i <= 2; i++) line(c, L(wall, 0, 0.66), 3, [x + i * 13, 320, x + i * 13, 700]); }
          for (const x of [-40, 1950]) { c.fillStyle = L('#8a6034'); c.fillRect(x - 86, 300, 172, 226); c.fillStyle = L('#3b2f3a'); c.fillRect(x - 70, 316, 140, 194); blob(c, L('#a5795c'), x, 382, 27, 32); blob(c, L('#c9483a'), x, 350, 34, 17); blob(c, L('#5a3f5e'), x, 480, 54, 60); }
          if (lampOn) fall(c, 960, 320, 180, 1350, '#fff2da', '#c39f90', '#40365a', [X0, Y0, W, FL - Y0]);
        },
        animate: ruined ? (c, t) => { for (const [x, s] of [[640, 1], [1290, -1], [1810, -1]] as const) { const k = Math.sin(t * 0.7 + x) * 5; c.globalAlpha = 0.34; for (let i = 0; i < 6; i++) curve(c, '#d5dbe8', 1.5, x, 112 + i * 4, x + s * (34 + i * 9) + k, 150 + i * 20, x + s * (110 - i * 8), 112); line(c, '#d5dbe8', 1.4, [x + s * 40, 130, x + s * 40 + k * 1.6, 310]); c.globalAlpha = 1; } } : undefined,
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 4), VY = 430, f = (x: number, y: number) => 960 + (x - 960) * (y - VY) / (FL - VY), a = ruined ? '#6f7078' : '#d9c4a4', d = ruined ? '#46464f' : '#7a3f3a'; c.fillStyle = L(a); c.fillRect(X0, FL, W, H);
          const ys = [FL]; for (let i = 0; i < 9; i++) ys.push(ys[i] + 24 + i * 13); for (let r = 0; r < 9; r++) for (let k = -26; k < 26; k++) if ((r + k) % 2 === 0) { const x0 = 960 + k * 118, x1 = x0 + 118; poly(c, [[f(x0, ys[r]), ys[r]], [f(x1, ys[r]), ys[r]], [f(x1, ys[r + 1]), ys[r + 1]], [f(x0, ys[r + 1]), ys[r + 1]]]); c.fillStyle = L(d); c.fill(); }
          wash(c, X0, FL, W, 540, q, 110, ruined ? 2.8 : 1.4); c.fillStyle = linear(c, 0, FL, 0, FL + 70, [[0, 'rgba(14,8,22,0.5)'], [1, 'rgba(14,8,22,0)']]); c.fillRect(X0, FL, W, 70); if (ruined) for (let i = 0; i < 46; i++) { const x = X0 + q() * W, y = 810 + q() * 90; poly(c, [[x, y], [x + 12 + q() * 22, y - 10 - q() * 14], [x + 30 + q() * 20, y + 3]]); c.fillStyle = L('#7d7f88', 0, 0.5 + q() * 0.5); c.fill(); }
          if (lampOn) fall(c, 960, 860, 120, 1300, '#fff0d4', '#b5958c', '#40365a', [X0, FL, W, H]);
        },
      },
    ],
    front: [{ depth: -0.24, paint: c => { for (const s of [-1, 1]) { const x = s < 0 ? X0 + 330 : X1 - 330; c.fillStyle = linear(c, x - 110, 0, x + 110, 0, s < 0 ? [[0, L(wall, 0, 0.2)], [1, L(wall, 0, 0.5)]] : [[0, L(wall, 0, 0.5)], [1, L(wall, 0, 0.2)]]); c.fillRect(x - 100, Y0, 200, H); } } }],
    glows: (c, t, power) => { if (p.lamp === false || ruined && !p.lamp) return; const sw = Math.sin(t * 0.7) * 5; c.save(); c.globalCompositeOperation = 'source-over'; line(c, '#2a2024', 5, [960, Y0, 960 + sw, 150]); for (const s of [-1, 1]) curve(c, '#c8913a', 7, 960 + sw, 150, 960 + s * 70 + sw, 236, 960 + s * 128 + sw, 196); for (const k of [-128, -64, 0, 64, 128]) { c.fillStyle = '#c8913a'; c.fillRect(960 + k + sw - 11, 196 - Math.abs(Math.abs(k) - 64) * 0, 22, 8); if (lampOn) flame(c, 960 + k + sw, 196, 1, t, k); } c.restore(); if (lampOn) glow(c, 960, 190, 560, lamp, 0.5 * power * (0.94 + 0.06 * noise1(t * 6))); },
  };
}

// ------------------------------------------------------------------ courtyard of a village home
export function courtyard(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 620, mud = String(p.wall ?? '#c08a5c'), white = '#f2e9d6'; void lampPost;
  return {
    indoor: false, wet, pal, room: 0.06, ambience: outdoorSound(pal, weather), ground: outdoorGround(HZ, wet, 'mud'),
    lights: lampOn ? [{ x: 700, y: 480, r: 780, color: LAMP, k: 0.5, electric: true }, { x: 1300, y: 660, r: 420, color: [255, 176, 92], k: 0.4 }] : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.6, paint: c => { hills(c, L('#5f7f6d', 0.55), HZ, 120, seed); const q = rng(seed + 1); for (let i = 0; i < 12; i++) tree(c, L, X0 + i * 260 + q() * 90, 700, 380 + q() * 160, seed + i, 0.36); } },
      {
        depth: 0.09, paint: c => {
          const q = rng(seed + 2); c.fillStyle = linear(c, 0, 340, 0, 800, [[0, L(mud, 0, 1.06)], [1, L(mud, 0, 0.82)]]); c.fillRect(X0, 384, W, 420); wash(c, X0, 384, W, 420, q, 90, 1.8);
          // folk drawings in white on the mud wall
          const w = L(white), man = (x: number, y: number, s: number, a: number) => { poly(c, [[x - 11 * s, y - 34 * s], [x + 11 * s, y - 34 * s], [x, y - 14 * s]]); c.fillStyle = w; c.fill(); poly(c, [[x - 9 * s, y + 6 * s], [x + 9 * s, y + 6 * s], [x, y - 14 * s]]); c.fill(); blob(c, w, x, y - 43 * s, 6 * s); line(c, w, 2.6 * s, [x - 8 * s, y + 6 * s, x - 10 * s, y + 26 * s]); line(c, w, 2.6 * s, [x + 8 * s, y + 6 * s, x + 10 * s, y + 26 * s]); line(c, w, 2.6 * s, [x - 11 * s, y - 33 * s, x - 22 * s, y - 33 * s - a * 14 * s]); line(c, w, 2.6 * s, [x + 11 * s, y - 33 * s, x + 22 * s, y - 33 * s + a * 10 * s]); };
          for (let i = 0; i < 7; i++) man(1010 + i * 54, 562 + Math.sin(i * 0.9) * 8, 1, i % 2 ? 1 : -1); for (let i = 0; i < 30; i++) { poly(c, [[X0 + i * 98, 772], [X0 + 49 + i * 98, 736], [X0 + 98 + i * 98, 772]]); c.strokeStyle = w; c.lineWidth = 4; c.stroke(); blob(c, w, X0 + 49 + i * 98, 760, 5); } line(c, w, 5, [X0, 726, X1, 726]); c.strokeStyle = w; c.lineWidth = 4; for (const r of [54, 38, 20]) { ellipse(c, 1560, 560, r, r); c.stroke(); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(c, w, 4, [1560 + Math.cos(a) * 58, 560 + Math.sin(a) * 58, 1560 + Math.cos(a) * 76, 560 + Math.sin(a) * 76]); }
          // verandah: roof tiles, wooden posts, door with leaves over it
          c.fillStyle = L('#3a2630', 0, 0.9); c.fillRect(420, 440, 520, 364); c.fillStyle = L('#5a3a28'); c.fillRect(590, 476, 186, 328); c.fillStyle = L('#2f7a74', 0, 0.94); c.fillRect(604, 490, 158, 314); line(c, L('#1f4f4c'), 4, [683, 490, 683, 804]); for (const [x, y] of [[616, 510], [696, 510], [616, 654], [696, 654]]) { c.strokeStyle = L('#1f4f4c'); c.lineWidth = 5; c.strokeRect(x, y, 54, 120); } blob(c, L('#e0ac45'), 670, 640, 6); for (let i = 0; i < 9; i++) { const x = 594 + i * 22; poly(c, [[x - 8, 474], [x + 8, 474], [x, 508]]); c.fillStyle = L(i % 2 ? '#4f8040' : '#ef8f22'); c.fill(); }
          for (const x of [440, 920]) { limb(c, L('#7a5136'), x, 420, 13, x, 804, 15); c.fillStyle = L('#5a3a28'); c.fillRect(x - 24, 424, 48, 16); } const roof = (y0: number, y1: number, x0: number, x1: number) => { poly(c, [[x0 + 60, y0], [x1 - 60, y0], [x1, y1], [x0, y1]]); c.fillStyle = L('#a4533a'); c.fill(); for (let r = 0; r < 5; r++) { const k = r / 5, y = y0 + (y1 - y0) * (k + 0.2); for (let x = x0 + 60 * (1 - k); x < x1 - 60 * (1 - k); x += 30) { c.fillStyle = L('#a4533a', 0, 0.78 + ((Math.floor(x / 30) + r) % 3) * 0.14); c.beginPath(); c.arc(x + 15, y, 15, 0, Math.PI); c.fill(); } } }; roof(250, 414, 350, 1010); roof(330, 396, 1010, X1 + 40); roof(330, 396, X0 - 40, 350);
          if (lampOn) { c.fillStyle = radial(c, 700, 560, 20, 340, [[0, 'rgba(255,190,105,0.42)'], [1, 'rgba(255,170,90,0)']]); c.fillRect(420, 420, 520, 384); }
        },
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 3); c.fillStyle = linear(c, 0, 796, 0, Y1, [[0, L('#c39b6e', 0.02)], [1, L(wet ? '#7a5c42' : '#a07a52')]]); c.fillRect(X0, 800, W, H); wash(c, X0, 800, W, 540, q, 90, 1.5); for (let i = 0; i < 200; i++) blob(c, L('#8a6a4a', 0, q() > 0.5 ? 1.2 : 0.75), X0 + q() * W, 812 + q() * 330, 2 + q() * 5, 1 + q() * 2);
          // tulsi plant on its painted stand
          const tx = 1300; c.fillStyle = L('#d8764a', 0, 0.9); c.fillRect(tx - 86, 800, 172, 34); c.fillStyle = linear(c, tx - 60, 0, tx + 60, 0, [[0, L('#e6a052', 0, 1.1)], [1, L('#e6a052', 0, 0.7)]]); c.fillRect(tx - 60, 690, 120, 112); c.fillStyle = L('#d8764a'); c.fillRect(tx - 72, 676, 144, 20); poly(c, [[tx, 712], [tx + 26, 746], [tx, 780], [tx - 26, 746]]); c.fillStyle = L(white); c.fill(); blob(c, L('#c9483a'), tx, 746, 10); bush(c, L, tx, 676, 74, seed + 5, '#4f8a3e'); diyaCup(c, L, tx, 690, 0.01); diyaCup(c, L, tx - 74, 796, 1.1);
          if (p.pump !== false) { const hx = 1690; c.fillStyle = L('#a99a90'); c.beginPath(); c.ellipse(hx, 866, 150, 26, 0, 0, TAU); c.fill(); c.fillStyle = L('#3f7a8a'); c.fillRect(hx - 17, 660, 34, 200); c.fillRect(hx - 28, 640, 56, 30); limb(c, L('#3f7a8a'), hx - 12, 712, 9, hx - 74, 726, 9); limb(c, L('#3f7a8a'), hx - 74, 726, 9, hx - 76, 752, 8); curve(c, L('#2f5f6d'), 12, hx + 6, 644, hx + 60, 590, hx + 128, 660); clayPot(c, L, hx - 84, 872, 32); }
          const cx = -60; for (const [x, y] of [[cx + 20, 860], [cx + 430, 860], [cx - 20, 915], [cx + 470, 915]]) limb(c, L('#6a452e'), x, y - 80, 10, x, y, 8); poly(c, [[cx + 10, 780], [cx + 440, 780], [cx + 485, 842], [cx - 34, 842]]); c.fillStyle = L('#cdb58a'); c.fill(); for (let i = 0; i < 17; i++) line(c, L('#a58c62'), 2.5, [cx + 10 + i * 26, 780, cx - 34 + i * 31, 842]); line(c, L('#7a5136'), 14, [cx - 34, 844, cx + 485, 844]); for (const [x, s] of [[462, 40], [530, 28]]) clayPot(c, L, x, 846, s); if (p.festive) { bunting(c, L, X0, 250, 960, 230, 90, 20); bunting(c, L, 960, 230, X1, 250, 90, 20); for (let i = 0; i < 4; i++) garland(c, L, 440 + i * 120, 446, 560 + i * 120, 446, 40, 10); }
        },
        animate: (c, t) => { if (night > 0.15) flame(c, 1226, 790, 1, t, 4); if (p.cow) cow(c, L, 420, 948, 1.1, t); if (wet) ripples(c, t, [[600, 900, 150, 18], [1100, 980, 180, 22]], css(mixc(pal.sky[2], '#ffffff', 0.4))); },
      },
    ],
    front: [{ depth: -0.28, paint: c => overhang(c, L, 1, seed + 60, '#35582a', 700) }],
    glows: (c, t, power) => { if (lampOn) { const f = power * (0.95 + 0.05 * noise1(t * 7)); c.save(); c.globalCompositeOperation = 'source-over'; line(c, '#2b2523', 3, [520, 414, 520, 470]); blob(c, power > 0.4 ? '#fff3cf' : '#b9b4a8', 520, 482, 12, 15); c.restore(); glow(c, 520, 482, 400, LAMP, 0.55 * f); glow(c, 1226, 776, 210, [255, 176, 92], 0.4); } },
  };
}
