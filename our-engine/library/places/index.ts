// Places: layered scenery drawn in code. Layers further away move less with the camera (2.5D depth).
// Stage is 1920x1080; layers are painted from x -480..2400 and y -260..1340 so the camera can move.
// To add a place: write a function like village() (see also outdoor.ts and indoor.ts) and register it in PLACES at the bottom.
import type { Ctx } from '../../engine/draw.ts';
import { blob, curve, ellipse, glow, limb, line, linear, poly, radial, spline } from '../../engine/draw.ts';
import type { PlaceSpec } from '../../engine/types.ts';
import { css, hashStr, hex, lerp, mixc, noise1, rng, shade, type RGB } from '../../engine/util.ts';
import { H, SCRATCH, W, X0, X1, Y0, Y1, grass, hills, house, outdoorSound, painter, paletteOf, ripples, sky, tree, type Palette, type Place, type Win } from './kit.ts';
import { city, dhaba, forest, ghat, highway, market, roof, temple } from './outdoor.ts';
import { courtyard, haveli, hospital, school, station } from './indoor.ts';
export type { Layer, Light, Palette, Place, Shaft } from './kit.ts';
export { TIME_NAMES, WEATHER_NAMES, paletteOf } from './kit.ts';

// ------------------------------------------------------------------ village road
function village(p: PlaceSpec): Place {
  const pal = paletteOf(p), seed = p.seed ?? hashStr(JSON.stringify(p)), weather = p.weather ?? 'clear', L = painter(pal, weather === 'fog' ? 1 : 0), wet = weather === 'rain' || weather === 'storm';
  const HZ = 620, r = rng(seed), wins: Win[] = [], lamps: [number, number][] = [], puddles: [number, number, number, number][] = [];
  const count = Number(p.houses ?? 4), lampCount = Number(p.lamps ?? 2);
  for (let i = 0; i < lampCount; i++) lamps.push([lampCount === 1 ? 1330 : 330 + i * (1300 / Math.max(1, lampCount - 1)), 742]);
  if (wet) for (let i = 0; i < 6; i++) { const y = 800 + r() * 220; puddles.push([150 + r() * 1650, y, (70 + r() * 110) * (y - HZ) / 300, 11 + r() * 12]); }
  const walls = ['#d9b48a', '#c98f6b', '#a9c0b4', '#dccba4', '#b9a5b8', '#cfa07c'], roofs = ['#a4533a', '#8d4a38', '#7d5a45'];
  const lampOn = pal.night > 0.2;
  // paint houses once now, so window positions are known to the lights
  const drawTown = (c: Ctx) => {
    const q = rng(seed + 1); wins.length = 0;
    for (let i = 0; i < 9; i++) tree(c, L, X0 + 150 + i * 320 + q() * 120, 742, 260 + q() * 200, seed + i * 7, 0.3, q() > 0.4 ? '#4f7d3a' : '#5d7a35');
    for (let i = 0; i < count; i++) { const w = 230 + q() * 130; house(c, L, -120 + i * (2200 / count) + q() * 90, 752, w, 175 + q() * 70, walls[Math.floor(q() * walls.length)], roofs[Math.floor(q() * roofs.length)], q, 0.12, pal.night, wins); }
    for (const [x, y] of lamps) { line(c, L('#4a4642', 0.05), 9, [x, y + 12, x, y - 330]); line(c, L('#4a4642', 0.05), 6, [x, y - 322, x + 62, y - 334]); blob(c, lampOn ? '#ffe6ad' : L('#cfcfc4'), x + 66, y - 328, 15, 9); }
    for (let k = 0; k < 2; k++) for (let i = -1; i < lamps.length; i++) { const a = lamps[i]?.[0] ?? X0, b = lamps[i + 1]?.[0] ?? X1; curve(c, L('#2b2a2c', 0.1), 2, a, 420 + k * 13, (a + b) / 2, 470 + k * 13, b, 420 + k * 13); }
  };
  drawTown(SCRATCH());
  return {
    indoor: false, wet, pal, room: 0.05, ambience: outdoorSound(pal, weather),
    ground: { y: z => lerp(985, 775, z), s: z => (lerp(985, 775, z) - HZ) / (985 - HZ), surface: wet ? 'wet' : 'mud' },
    lights: lampOn ? lamps.map(([x, y]) => ({ x: x + 66, y: y - 320, r: 760, color: [255, 200, 125] as RGB, k: 0.62 * Math.max(0.45, pal.night), electric: true })) : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.8, paint: c => { hills(c, L('#6d8a86', 0.62), HZ + 10, 150, seed); hills(c, L('#55744f', 0.45), HZ + 26, 80, seed + 4, 34); } },
      { depth: 0.22, paint: c => { c.fillStyle = L('#6f8a48', 0.12); c.fillRect(X0, 690, W, 120); drawTown(c); } },
      {
        depth: 0,
        paint: c => {
          const q = rng(seed + 2);
          c.fillStyle = linear(c, 0, 745, 0, Y1, [[0, L('#7c9150', 0.12)], [0.3, L('#6f8a45')], [1, L('#4b6532')]]); c.fillRect(X0, 748, W, H);
          c.fillStyle = linear(c, 0, 765, 0, 1090, [[0, L('#b99870', 0.1)], [1, L(wet ? '#7d6048' : '#a9845c')]]); c.beginPath(); c.moveTo(X0, 790); c.bezierCurveTo(300, 752, 1500, 778, X1, 764); c.lineTo(X1, 1062); c.bezierCurveTo(1500, 1110, 500, 1062, X0, 1105); c.closePath(); c.fill();
          for (let i = 0; i < 420; i++) { const y = 790 + q() * 265, k = (y - HZ) / 365; blob(c, L('#8a6a4a', 0, q() > 0.5 ? 1.25 : 0.75), X0 + q() * W, y, (2 + q() * 7) * k, (1 + q() * 2.4) * k); }
          for (const o of [0, 60]) for (let s = 0; s < 2; s++) { const pts: number[] = []; for (let x = X0; x <= X1; x += 24) pts.push(x, 872 + s * 94 + o * 0.12 + noise1(x / 260, s + 3) * 9 + noise1(x / 60, s + 8) * 2); c.globalAlpha = 0.24; line(c, L('#5d422d'), 11, pts); c.globalAlpha = 1; }
          for (const [x, y, rx, ry] of puddles) { ellipse(c, x, y, rx, ry); c.fillStyle = css(mixc(pal.sky[1], pal.amb, 0.25), 0.72); c.fill(); ellipse(c, x - rx * 0.2, y - ry * 0.2, rx * 0.5, ry * 0.35); c.fillStyle = css(pal.sky[2], 0.4); c.fill(); }
          for (let i = 0; i < 90; i++) { const up = q() > 0.5, y = up ? 758 + q() * 24 : 1085 + q() * 60; grass(c, L, X0 + q() * W, y, up ? 16 + q() * 14 : 44 + q() * 34, q); }
        },
        animate: wet ? (c, t) => ripples(c, t, puddles, css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [{ depth: -0.3, paint: c => { const q = rng(seed + 9); for (const side of [-1, 1]) for (let i = 0; i < 9; i++) grass(c, L, side < 0 ? X0 + 330 + i * 46 : 1650 + i * 50, 1130 + q() * 40, 130 + q() * 90, q, 0, '#35502a'); } }],
    glows: (c, t, power) => {
      for (const w of wins) glow(c, w.x + w.w / 2, w.y + w.h / 2, 150, [255, 180, 90], 0.3 * power * pal.night);
      if (lampOn) lamps.forEach(([x, y], i) => { const f = power * (0.93 + 0.07 * noise1(t * 7, i)); glow(c, x + 66, y - 326, 300, [255, 198, 120], 0.5 * f); c.fillStyle = radial(c, x + 66, y - 326, 10, 560, [[0, `rgba(255,205,130,${0.2 * f})`], [1, 'rgba(255,190,110,0)']]); poly(c, [[x + 50, y - 326], [x + 82, y - 326], [x + 330, y + 130], [x - 200, y + 130]]); c.fill(); });
    },
  };
}

// ------------------------------------------------------------------ open fields
function field(p: PlaceSpec): Place {
  const pal = paletteOf(p), seed = p.seed ?? hashStr(JSON.stringify(p)), weather = p.weather ?? 'clear', L = painter(pal, weather === 'fog' ? 1 : 0), wet = weather === 'rain' || weather === 'storm', HZ = 600;
  const crop = String(p.crop ?? 'green') === 'gold' ? '#c9a544' : '#7d9f45', river = !!p.river, bigTree = p.tree !== false;
  return {
    indoor: false, wet, pal, room: 0.03, ambience: outdoorSound(pal, weather), lights: [], glows: () => {},
    ground: { y: z => lerp(985, 740, z), s: z => (lerp(985, 740, z) - HZ) / (985 - HZ), surface: wet ? 'wet' : 'grass' },
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.82, paint: c => { hills(c, L('#7d93a8', 0.7), HZ + 6, 210, seed); hills(c, L('#5f7f6d', 0.52), HZ + 16, 110, seed + 3); } },
      { depth: 0.45, paint: c => { const q = rng(seed + 1); c.fillStyle = L('#7f9a50', 0.3); c.fillRect(X0, HZ + 4, W, H); for (let i = 0; i < 22; i++) tree(c, L, X0 + i * 135 + q() * 70, HZ + 26 + q() * 14, 90 + q() * 70, seed + i, 0.38); if (river) { c.fillStyle = css(mixc(pal.sky[2], pal.sky[1], 0.3)); c.beginPath(); c.moveTo(X0, HZ + 52); c.bezierCurveTo(500, HZ + 30, 1300, HZ + 78, X1, HZ + 48); c.lineTo(X1, HZ + 88); c.bezierCurveTo(1300, HZ + 120, 500, HZ + 74, X0, HZ + 98); c.fill(); } } },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 2);
          c.fillStyle = linear(c, 0, 700, 0, Y1, [[0, L(crop, 0.14)], [1, L(crop, 0, 0.68)]]); c.fillRect(X0, 700, W, H);
          for (let i = -26; i < 27; i++) line(c, L(crop, 0, 0.8), 5, [960 + i * 46, 702, 960 + i * 210, Y1]);
          c.fillStyle = L('#b8966a'); c.beginPath(); c.moveTo(900, 700); c.bezierCurveTo(1060, 800, 560, 860, 620, Y1); c.lineTo(1420, Y1); c.bezierCurveTo(1220, 930, 1180, 800, 950, 700); c.closePath(); c.fill();
          for (let i = 0; i < 700; i++) { const y = 712 + Math.pow(q(), 1.3) * 480, k = (y - HZ) / 385, x = X0 + q() * W; if (Math.abs(x - 980) < 380 * k) continue; grass(c, L, x, y, 26 * k, q, 0, crop); }
          if (bigTree) tree(c, L, 330, 850, 640, seed + 40, 0.02);
        },
      },
    ],
    front: [{ depth: -0.3, paint: c => { const q = rng(seed + 9); for (let i = 0; i < 26; i++) grass(c, L, X0 + 200 + i * 100, 1160 + q() * 30, 130 + q() * 70, q, 0, crop); } }],
  };
}

// ------------------------------------------------------------------ a room in an Indian home
const ROOM_ITEMS = ['window', 'door', 'charpai', 'table', 'shelf', 'frame', 'clock', 'bulb', 'mat', 'pots'];
function room(p: PlaceSpec): Place {
  const pal = paletteOf(p), seed = p.seed ?? hashStr(JSON.stringify(p)), weather = p.weather ?? 'clear', rain = weather === 'rain' || weather === 'storm';
  const items = (p.items as string[] | undefined) ?? ['window', 'door', 'shelf', 'frame', 'bulb', 'mat', 'charpai'], has = (x: string) => items.includes(x);
  const wall = String(p.wall ?? '#7fa8a0'), floor = String(p.floor ?? '#9a5b45'), FL = 800, bx = Number(p.bulbX ?? 980), wx = Number(p.windowX ?? 1240);
  const dark = Math.max(pal.night, rain ? 0.35 : 0), lampOn = has('bulb') && dark > 0.3;
  const amb: RGB = lampOn ? [150, 128, 138] : (mixc(pal.amb, '#ffffff', 0.25) as RGB), own: Palette = { ...pal, amb, key: lampOn ? [255, 205, 135] : pal.key };
  const L = painter({ ...own, amb: lampOn ? [255, 226, 190] : amb }), win = { x: wx, y: 300, w: 290, h: 280 };
  return {
    indoor: true, wet: false, pal: own, room: 0.16, ambience: rain ? ['rain-indoor', 'room'] : pal.night > 0.5 ? ['crickets-far', 'room'] : ['room', 'birds-far'],
    ground: { y: z => lerp(1000, 838, z), s: z => (lerp(1000, 838, z) - 430) / 570, surface: 'stone' },
    lights: [...(lampOn ? [{ x: bx, y: 270, r: 1250, color: [255, 214, 150] as RGB, k: 0.82, electric: true }] : []), ...(has('window') ? [{ x: win.x + 145, y: 440, r: 700, color: pal.night > 0.5 ? [120, 150, 230] as RGB : hex(pal.key), k: lampOn ? 0.12 : 0.4 }] : [])],
    back: [
      { depth: 0.7, paint: c => { if (!has('window')) return; c.save(); sky(c, pal, seed, weather, 620); tree(c, painter(pal), win.x + 60, 700, 420, seed + 3, 0.35); hills(c, painter(pal)('#4e6d58', 0.4), 600, 60, seed); c.restore(); } },
      {
        depth: 0.06, paint: c => {
          const q = rng(seed + 2);
          c.beginPath(); c.rect(X0, Y0, W, FL - Y0); if (has('window')) c.rect(win.x, win.y, win.w, win.h); c.save(); c.clip('evenodd');
          c.fillStyle = L(wall); c.fillRect(X0, Y0, W, FL - Y0);
          for (let i = 0; i < 130; i++) { const x = X0 + q() * W, y = Y0 + q() * (FL - Y0), rr = 50 + q() * 170; c.fillStyle = radial(c, x, y, 0, rr, [[0, q() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(30,25,40,0.07)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
          c.fillStyle = L(wall, 0, 0.68); c.fillRect(X0, FL - 170, W, 170); line(c, L('#efe6d2', 0, 0.9), 5, [X0, FL - 170, X1, FL - 170]);
          for (let i = 0; i < 5; i++) { let x = X0 + q() * W, y = Y0 + 200 + q() * 400; const pts = [x, y]; for (let k = 0; k < 6; k++) { x += (q() - 0.5) * 40; y += 14 + q() * 26; pts.push(x, y); } line(c, 'rgba(40,35,45,0.2)', 2, pts); }
          c.restore();
          if (has('window')) {
            c.strokeStyle = L('#6b4630'); c.lineWidth = 20; c.strokeRect(win.x - 4, win.y - 4, win.w + 8, win.h + 8);
            for (let i = 1; i < 6; i++) line(c, L('#3a322e'), 6, [win.x + win.w * i / 6, win.y, win.x + win.w * i / 6, win.y + win.h]); line(c, L('#3a322e'), 6, [win.x, win.y + win.h / 2, win.x + win.w, win.y + win.h / 2]);
            c.fillStyle = L('#7c5238'); c.fillRect(win.x - 34, win.y + win.h + 8, win.w + 68, 18);
            for (const s of [-1, 1]) { const cx = s < 0 ? win.x - 62 : win.x + win.w - 22; for (let i = 0; i < 5; i++) { c.fillStyle = L('#c96f4a', 0, i % 2 ? 0.9 : 1.05); c.beginPath(); c.moveTo(cx + i * 17, win.y - 34); c.quadraticCurveTo(cx + i * 17 + s * 5, win.y + 160, cx + i * 17 + 3, win.y + win.h + 36); c.lineTo(cx + i * 17 + 19, win.y + win.h + 36); c.lineTo(cx + i * 17 + 17, win.y - 34); c.fill(); } }
            line(c, L('#5a4030'), 9, [win.x - 84, win.y - 36, win.x + win.w + 84, win.y - 36]);
          }
          if (has('door')) { const dx = Number(p.doorX ?? 170), dh = 500; c.fillStyle = L('#5a3a28'); c.fillRect(dx - 18, FL - dh - 18, 256, dh + 18); c.fillStyle = L('#7a4d34'); c.fillRect(dx, FL - dh, 220, dh); for (const [px, py, pw, ph] of [[20, 24, 80, 190], [120, 24, 80, 190], [20, 246, 80, 220], [120, 246, 80, 220]]) { c.fillStyle = L('#5f3b28'); c.fillRect(dx + px, FL - dh + py, pw, ph); c.fillStyle = L('#875840'); c.fillRect(dx + px + 7, FL - dh + py + 9, pw - 12, ph - 14); } blob(c, L('#d9a441'), dx + 112, FL - 232, 8); for (let i = 0; i < 9; i++) { blob(c, L(i % 2 ? '#e58a2b' : '#f0b93a'), dx - 6 + i * 29, FL - dh - 6 + Math.sin(i / 8 * Math.PI) * 26, 12); if (i % 2) poly(c, [[dx - 14 + i * 29, FL - dh + 6], [dx + 2 + i * 29, FL - dh + 6], [dx - 6 + i * 29, FL - dh + 42]]), c.fillStyle = L('#4f8040'), c.fill(); } }
          if (has('shelf')) { const sx = Number(p.shelfX ?? 520); c.fillStyle = L('#6d4a33'); c.fillRect(sx, 420, 320, 16); c.fillRect(sx + 20, 436, 12, 26); c.fillRect(sx + 288, 436, 12, 26); let x = sx + 22; while (x < sx + 280) { const w = 26 + q() * 26, h = 34 + q() * 44; c.fillStyle = linear(c, x, 0, x + w, 0, [[0, L('#8d949a')], [0.35, L('#e9eef0')], [1, L('#767e85')]]); c.beginPath(); c.roundRect(x, 420 - h, w, h, 6); c.fill(); c.fillStyle = L('#aab1b6'); c.fillRect(x - 2, 420 - h - 4, w + 4, 6); x += w + 12; } }
          if (has('frame')) { const fx = Number(p.frameX ?? 610); c.fillStyle = L('#8a6034'); c.fillRect(fx, 200, 120, 150); c.fillStyle = L('#efe3c8'); c.fillRect(fx + 11, 211, 98, 128); c.fillStyle = L('#a58f78'); blob(c, L('#9c8570'), fx + 44, 262, 17, 20); blob(c, L('#8a7462'), fx + 44, 320, 30, 34); blob(c, L('#ab927a'), fx + 80, 272, 14, 17); blob(c, L('#97806c'), fx + 80, 324, 24, 32); c.fillStyle = L('#8a6034'); c.fillRect(fx, 339, 120, 11); }
          if (has('clock')) { const kx = Number(p.clockX ?? 900); blob(c, L('#5a3a28'), kx, 260, 52); blob(c, L('#f3ecd9'), kx, 260, 43); line(c, L('#2b2320'), 5, [kx, 260, kx + 18, 240]); line(c, L('#2b2320'), 3.5, [kx, 260, kx - 6, 228]); }
          if (lampOn) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = radial(c, bx, 330, 180, 1350, [[0, '#fff6e2'], [0.45, '#c9ac98'], [1, '#4b4460']]); c.beginPath(); c.rect(X0, Y0, W, FL - Y0); if (has('window')) c.rect(win.x + 6, win.y + 6, win.w - 12, win.h - 12); c.fill('evenodd'); c.restore(); }
        },
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 4), VX = 960, VY = 430, fx = (x: number, y: number) => VX + (x - VX) * (y - VY) / (FL - VY);
          c.fillStyle = linear(c, 0, FL, 0, 1200, [[0, L(floor, 0, 0.82)], [1, L(floor)]]); c.fillRect(X0, FL, W, H);
          for (let x = -1800; x < 3800; x += 118) line(c, L(floor, 0, 0.72), 3, [fx(x, FL), FL, fx(x, Y1), Y1]);
          for (let i = 0, y = FL; y < Y1; i++, y += 26 + i * 15) line(c, L(floor, 0, 0.72), 3, [X0, y, X1, y]);
          for (let i = 0; i < 60; i++) { c.fillStyle = q() > 0.5 ? 'rgba(255,235,215,0.05)' : 'rgba(30,10,10,0.07)'; ellipse(c, X0 + q() * W, FL + q() * 400, 40 + q() * 110, 8 + q() * 16); c.fill(); }
          c.fillStyle = L('#6b4636'); c.fillRect(X0, FL - 16, W, 18); c.fillStyle = linear(c, 0, FL, 0, FL + 60, [[0, 'rgba(20,10,16,0.4)'], [1, 'rgba(20,10,16,0)']]); c.fillRect(X0, FL, W, 60);
          if (has('mat')) { poly(c, [[640, 905], [1250, 905], [1330, 1015], [560, 1015]]); c.fillStyle = L('#b8573f'); c.fill(); poly(c, [[662, 914], [1230, 914], [1298, 1005], [592, 1005]]); c.fillStyle = L('#d9a55a'); c.fill(); poly(c, [[692, 925], [1202, 925], [1256, 993], [636, 993]]); c.fillStyle = L('#8f3f3a'); c.fill(); }
          if (has('charpai')) { const cx = Number(p.charpaiX ?? 1370); for (const [x, y] of [[cx + 20, 850], [cx + 470, 850], [cx - 20, 905], [cx + 510, 905]]) limb(c, L('#6a452e'), x, y - 80, 10, x, y, 8); poly(c, [[cx + 10, 770], [cx + 480, 770], [cx + 525, 832], [cx - 34, 832]]); c.fillStyle = L('#cdb58a'); c.fill(); for (let i = 0; i < 18; i++) { line(c, L('#a58c62'), 2.5, [cx + 10 + i * 27, 770, cx - 34 + i * 32, 832]); } line(c, L('#7a5136'), 15, [cx - 34, 834, cx + 525, 834]); line(c, L('#7a5136'), 10, [cx + 10, 770, cx + 480, 770]); spline(c, [[cx + 330, 768], [cx + 350, 734], [cx + 450, 732], [cx + 486, 760], [cx + 470, 800], [cx + 352, 800]]); c.fillStyle = L('#e8dcc6'); c.fill(); }
          if (has('table')) { const tx = Number(p.tableX ?? 420); for (const x of [tx + 14, tx + 226]) limb(c, L('#5b3a28'), x, 780, 8, x, 880, 7); poly(c, [[tx + 6, 752], [tx + 234, 752], [tx + 256, 790], [tx - 16, 790]]); c.fillStyle = L('#8a5c3f'); c.fill(); c.fillStyle = L('#6a432d'); c.fillRect(tx - 16, 790, 272, 13); c.fillStyle = L('#c9d0d4'); c.beginPath(); c.roundRect(tx + 60, 722, 28, 44, 4); c.fill(); }
          if (has('pots')) for (const [x, w] of [[90, 74], [178, 54]]) { spline(c, [[x - w * 0.42, 770], [x - w * 0.95, 820], [x - w * 0.6, 868], [x + w * 0.6, 868], [x + w * 0.95, 820], [x + w * 0.42, 770]]); c.fillStyle = L('#a65b3c'); c.fill(); blob(c, L('#6f3a26'), x, 772, w * 0.45, 9); }
          if (lampOn) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = radial(c, bx, 860, 120, 1300, [[0, '#fff1d8'], [0.5, '#b99c92'], [1, '#4a4260']]); c.fillRect(X0, FL - 16, W, H); c.restore(); }
        },
      },
    ],
    front: [],
    glows: (c, t, power) => {
      if (has('bulb')) { const f = power * (0.96 + 0.04 * noise1(t * 11)), sw = Math.sin(t * 0.8) * 3; c.save(); c.globalCompositeOperation = 'source-over'; line(c, '#2a2422', 4, [bx, Y0, bx + sw, 190]); c.fillStyle = '#3b322d'; c.fillRect(bx + sw - 9, 186, 18, 20); blob(c, lampOn && power > 0.4 ? '#fff3cf' : '#b9b4a8', bx + sw, 224, 19, 23); c.restore(); if (lampOn) { glow(c, bx + sw, 224, 420, [255, 205, 130], 0.55 * f); } }
      if (has('window') && pal.night < 0.6 && !lampOn) { c.fillStyle = linear(c, win.x, 0, win.x - 420, 0, [[0, css(pal.key, 0.16)], [1, css(pal.key, 0)]]); poly(c, [[win.x, win.y], [win.x + win.w, win.y], [win.x - 160, 1040], [win.x - 620, 1040]]); c.fill(); }
    },
  };
}

export const PLACES: Record<string, { make: (p: PlaceSpec) => Place; options: string[]; note: string }> = {
  village: { make: village, options: ['houses', 'lamps', 'sun'], note: 'village road with houses, trees, electric poles; puddles when it rains' },
  field: { make: field, options: ['crop', 'river', 'tree', 'sun'], note: 'open fields, hills, a path and a big tree' },
  room: { make: room, options: ['items', 'wall', 'floor', 'bulbX', 'windowX', 'doorX', 'shelfX', 'frameX', 'clockX', 'charpaiX', 'tableX', 'sun'], note: `room in an Indian home; items: ${ROOM_ITEMS.join(', ')}` },
  temple: { make: temple, options: ['templeX', 'stone', 'diyas', 'sun'], note: 'temple courtyard with towers, flags, bells, rangoli; oil lamps burn in the evening' },
  forest: { make: forest, options: ['bare', 'leaf', 'sun'], note: 'deep forest with a path; "bare": true gives leafless, scary trees' },
  ghat: { make: ghat, options: ['boat', 'boatX', 'diyas', 'sun'], note: 'stone steps at a river with a boat; lamps float on the water at night' },
  highway: { make: highway, options: ['sign', 'truck', 'headlights', 'sun'], note: 'long road between trees; "sign" writes the milestone, "headlights": true sends a vehicle from far away' },
  dhaba: { make: dhaba, options: ['stallX', 'sign', 'cloth', 'dog', 'sun'], note: 'roadside tea stall with a kettle on the fire and bulbs; "dog": true' },
  market: { make: market, options: ['shops', 'people', 'cow', 'sun'], note: 'bazaar with shops, lights and people walking; "shops" is a list of names, "cow": true' },
  city: { make: city, options: ['people', 'auto', 'autoX', 'sun'], note: 'city street with flats, street lamps, an auto rickshaw and people' },
  roof: { make: roof, options: ['wall', 'clothes', 'kites', 'sun'], note: 'house rooftop over the city with clothes on a line; "kites": true in the day' },
  school: { make: school, options: ['board', 'wall', 'lamp', 'sun'], note: 'classroom; "board" writes on the blackboard' },
  hospital: { make: hospital, options: ['bedX', 'sign', 'wall', 'lamp', 'sun'], note: 'hospital ward with a bed, drip stand and bench' },
  station: { make: station, options: ['name', 'train', 'trainColor', 'signal', 'roof', 'sun'], note: 'railway platform; "name" writes the board, "train": true, "signal": "green"' },
  haveli: { make: haveli, options: ['ruined', 'lamp', 'wall', 'sun'], note: 'big old mansion hall; "ruined": true gives cracks, webs and moonlight' },
  courtyard: { make: courtyard, options: ['wall', 'pump', 'cow', 'festive', 'sun'], note: 'courtyard of a village home with folk paintings, tulsi plant and hand pump; "festive": true, "cow": true' },
};
export const makePlace = (p: PlaceSpec): Place => PLACES[p.type].make(p);
export { shade };
