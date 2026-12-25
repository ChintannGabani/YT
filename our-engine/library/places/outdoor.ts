// Outdoor places: temple, forest, river ghat, highway, tea stall, market, city street, rooftop.
// Each is our own drawing. Options are listed next to the place in index.ts.
import type { Ctx } from '../../engine/draw.ts';
import { blob, curve, ellipse, glow, limb, line, linear, poly, radial, spline } from '../../engine/draw.ts';
import type { PlaceSpec } from '../../engine/types.ts';
import { TAU, css, mixc, noise1, rng, type RGB } from '../../engine/util.ts';
import {
  H, LAMP, W, X0, X1, Y0, Y1, bareTree, begin, bench, blobsOf, board, bulbString, bunting, bush, clayPot, cow, crowd, diyaCup, dog, flag, flame, garland, grass, hills, house,
  lampGlow, lampPost, outdoorGround, outdoorSound, overhang, ripples, shimmer, sky, skyline, steam, tiles, tower, tree, wash, type Place, type Win,
} from './kit.ts';

// ------------------------------------------------------------------ temple courtyard
export function temple(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 610, cx = Number(p.templeX ?? 960), stone = String(p.stone ?? '#d8a06a'), diyas: [number, number][] = [];
  for (let i = 0; i < 15; i++) diyas.push([cx - 470 + i * 67, 756]);
  const lit = p.diyas !== false && night > 0.15;
  return {
    indoor: false, wet, pal, room: 0.1, ambience: outdoorSound(pal, weather), gloss: 0.1, ground: outdoorGround(HZ, wet, 'stone'),
    lights: [{ x: cx, y: 600, r: 780, color: [255, 184, 104], k: 0.3 + 0.35 * night }, ...(lit ? [{ x: cx - 380, y: 740, r: 520, color: [255, 176, 92] as RGB, k: 0.3 }, { x: cx + 380, y: 740, r: 520, color: [255, 176, 92] as RGB, k: 0.3 }] : [])],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.8, paint: c => { hills(c, L('#6f8396', 0.66), HZ + 8, 190, seed); hills(c, L('#5b7a5e', 0.5), HZ + 24, 90, seed + 4, 34); } },
      { depth: 0.36, paint: c => { const q = rng(seed + 1); c.fillStyle = L('#7f8f52', 0.26); c.fillRect(X0, HZ + 20, W, 300); for (let i = 0; i < 15; i++) tree(c, L, X0 + 60 + i * 200 + q() * 80, 690, 230 + q() * 170, seed + i * 3, 0.34); } },
      {
        depth: 0.15, paint: c => {
          const q = rng(seed + 2);
          tower(c, L, cx - 330, 440, 170, 250, stone, 0.12); tower(c, L, cx + 330, 440, 170, 250, stone, 0.12); tower(c, L, cx, 440, 400, 610, stone, 0.06);
          c.fillStyle = linear(c, 0, 436, 0, 700, [[0, L('#3a2230')], [1, L('#5a3428')]]); c.fillRect(cx - 440, 436, 880, 262);           // shaded hall
          const door = () => { c.beginPath(); c.moveTo(cx - 92, 700); c.lineTo(cx - 92, 540); c.quadraticCurveTo(cx - 84, 474, cx, 456); c.quadraticCurveTo(cx + 84, 474, cx + 92, 540); c.lineTo(cx + 92, 700); c.closePath(); };
          door(); c.fillStyle = radial(c, cx, 640, 10, 210, [[0, '#ffe2a0'], [0.35, '#f0983c'], [1, '#6a2c1c']]); c.fill(); door(); c.strokeStyle = L('#e3b04a', 0, 1.05); c.lineWidth = 11; c.stroke();
          clayPot(c, L, cx, 700, 24, '#c98a3c'); blob(c, '#fff0c0', cx, 650, 9, 15);
          for (const px of [-430, -270, -130, 130, 270, 430]) { const x = cx + px; c.fillStyle = linear(c, x - 26, 0, x + 26, 0, [[0, L(stone, 0, 1.18)], [0.5, L(stone)], [1, L(stone, 0, 0.62)]]); c.fillRect(x - 20, 470, 40, 210); c.fillRect(x - 30, 462, 60, 18); c.fillRect(x - 30, 672, 60, 28); c.fillStyle = L(stone, 0, 0.72); for (const yy of [520, 575, 630]) c.fillRect(x - 21, yy, 42, 6); }
          c.fillStyle = L(stone, 0, 1.08); c.fillRect(cx - 480, 424, 960, 30); c.fillStyle = L(stone, 0, 0.7); c.fillRect(cx - 480, 452, 960, 10); for (let i = 0; i < 32; i++) { c.fillStyle = L(stone, 0, i % 2 ? 0.86 : 1.16); c.beginPath(); c.arc(cx - 465 + i * 30, 462, 14, 0, Math.PI); c.fill(); }
          for (let i = 0; i < 6; i++) garland(c, L, cx - 430 + i * 144, 470, cx - 286 + i * 144, 470, 46, 9);
          for (const [k, y, h] of [[540, 700, 26], [580, 724, 26], [620, 748, 30]] as const) { c.fillStyle = L(stone, 0, 1.06); c.fillRect(cx - k, y, k * 2, 8); c.fillStyle = L(stone, 0, 0.78); c.fillRect(cx - k, y + 8, k * 2, h); }
          for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(40,20,20,${0.05 + q() * 0.08})`; ellipse(c, cx - 600 + q() * 1200, 700 + q() * 70, 20 + q() * 60, 3 + q() * 6); c.fill(); }
          tree(c, L, cx - 830, 770, 720, seed + 44, 0.04, '#466f35'); tree(c, L, cx + 850, 770, 660, seed + 51, 0.04, '#4d7a3a');
          for (let i = 0; i < 5; i++) { c.fillStyle = L('#d8453a'); c.fillRect(cx - 862, 560 + i * 15, 66, 5); }                          // threads tied round the old tree
          for (const [x, y] of diyas) diyaCup(c, L, x, y, 1);
        },
        animate: (c, t) => { flag(c, L, cx, 440 - 610 - 116, 1.1, t); flag(c, L, cx - 330, 440 - 250 - 46, 0.6, t + 1, '#e8641f'); flag(c, L, cx + 330, 440 - 250 - 46, 0.6, t + 2, '#e8641f'); if (lit) diyas.forEach(([x, y], i) => flame(c, x, y - 5, 0.95, t, i)); },
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 3), fl = '#b79274'; c.fillStyle = linear(c, 0, 776, 0, Y1, [[0, L(fl, 0.08, 0.9)], [1, L(fl, 0, wet ? 0.62 : 0.86)]]); c.fillRect(X0, 778, W, H); wash(c, X0, 778, W, 562, q, 80, 1.3); tiles(c, L(fl, 0, 0.66), 778, 470, 150, 34, 20, 3);
          // rangoli drawn on the floor
          c.save(); c.translate(cx, 1012); c.scale(1, 0.27); for (const [R, n, col] of [[230, 16, '#f3ead8'], [170, 12, '#e8762c'], [112, 10, '#d23c55'], [60, 8, '#f1c23c']] as const) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; blob(c, L(col, 0, 1.05), Math.cos(a) * R, Math.sin(a) * R, R * 0.17, R * 0.09, a); } c.strokeStyle = L(col); c.lineWidth = 5; ellipse(c, 0, 0, R * 0.84, R * 0.84); c.stroke(); } c.restore();
        },
        animate: wet ? (c, t) => ripples(c, t, [[500, 860, 160, 20], [1300, 930, 190, 24], [900, 1030, 220, 26]], css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [{ depth: -0.26, paint: c => { for (let i = 0; i < 6; i++) garland(c, L, X0 + 240 + i * 400, -10, X0 + 640 + i * 400, -10, 92, 17); for (const x of [470, 1450]) { line(c, L('#5b4630'), 6, [x, Y0, x, 92]); c.fillStyle = linear(c, x - 52, 0, x + 52, 0, [[0, L('#f0c869')], [0.4, L('#c8913a')], [1, L('#6d4a1e')]]); c.beginPath(); c.moveTo(x - 20, 92); c.bezierCurveTo(x - 38, 130, x - 34, 168, x - 56, 190); c.lineTo(x + 56, 190); c.bezierCurveTo(x + 34, 168, x + 38, 130, x + 20, 92); c.closePath(); c.fill(); blob(c, L('#8a5f28'), x, 198, 13, 15); } } }],
    glows: (c, t, power) => { const f = 0.92 + 0.08 * noise1(t * 5); glow(c, cx, 620, 420, [255, 170, 80], (0.28 + 0.34 * night) * f * power); if (lampOn) glow(c, cx, 200, 620, [255, 150, 90], 0.16 * night); },
  };
}

// ------------------------------------------------------------------ forest
export function forest(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, night } = begin(p), HZ = 600, bare = !!p.bare, leaf = String(p.leaf ?? '#41682f'), bark = '#5a4232';
  const trunks = (c: Ctx, n: number, y: number, w: number, depth: number, s: number, top: number) => { const q = rng(seed + s); for (let i = 0; i < n; i++) { const x = X0 + (i + 0.2 + q() * 0.6) * (W / n), ww = w * (0.7 + q() * 0.6); if (bare) bareTree(c, L(bark, depth, 0.8), x, y, 150 * (1.2 - depth), (q() - 0.5) * 0.24, ww * 0.6, q, 6); else { limb(c, L(bark, depth), x, y + 10, ww, x + (q() - 0.5) * 60, Y0, ww * 0.6); limb(c, L(bark, depth, 0.72), x + ww * 0.42, y + 10, ww * 0.5, x + ww * 0.4, Y0, ww * 0.26); } } if (!bare) blobsOf(c, L, leaf, depth, X0, X1, Y0 - 40, top, 90 + depth * 60, seed + s + 1); };
  return {
    indoor: false, wet, pal, room: 0.06, ambience: night > 0.5 ? ['crickets', 'wind-soft'] : outdoorSound(pal, weather), lights: [], ground: outdoorGround(HZ, wet, 'grass'),
    back: [
      { depth: 0.96, paint: c => { sky(c, pal, seed, weather, HZ); } },
      { depth: 0.74, paint: c => { c.fillStyle = linear(c, 0, 100, 0, 700, [[0, L('#6d8f78', 0.72)], [1, L('#4f7355', 0.6)]]); if (!bare) { hills(c, L('#557a58', 0.66), 420, 260, seed, 24); } hills(c, L('#4b6e4c', 0.58), HZ + 10, 170, seed + 2, 22); } },
      { depth: 0.52, paint: c => trunks(c, 17, 690, 17, 0.5, 10, 210) },
      { depth: 0.28, paint: c => { c.fillStyle = L('#4e6a36', 0.34); c.fillRect(X0, 690, W, 300); trunks(c, 10, 748, 28, 0.27, 20, 90); const q = rng(seed + 21); for (let i = 0; i < 20; i++) bush(c, L, X0 + q() * W, 760, 60 + q() * 60, seed + i, leaf, 0.24); } },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 3); c.fillStyle = linear(c, 0, 740, 0, Y1, [[0, L('#56703a', 0.12)], [0.4, L('#48602f')], [1, L('#2e4120')]]); c.fillRect(X0, 748, W, H);
          c.fillStyle = linear(c, 0, 750, 0, 1200, [[0, L('#a48860', 0.12)], [1, L(wet ? '#5b4632' : '#7f6444')]]); c.beginPath(); c.moveTo(1010, 748); c.bezierCurveTo(1100, 800, 560, 850, 470, 1000); c.bezierCurveTo(420, 1100, 380, 1240, 360, Y1); c.lineTo(1560, Y1); c.bezierCurveTo(1480, 1120, 1360, 960, 1240, 880); c.bezierCurveTo(1170, 830, 1170, 790, 1080, 748); c.closePath(); c.fill();
          for (let i = 0; i < 300; i++) { const y = 760 + q() * 380; blob(c, L(q() > 0.5 ? '#8f6a34' : '#6b7d38', 0, 0.8 + q() * 0.5), X0 + q() * W, y, 4 + q() * 8, 2 + q() * 3, q() * 3); }
          for (const [x, w, s] of [[150, 86, 5], [1790, 100, 9]] as const) { if (bare) bareTree(c, L('#3c2c26'), x, 930, 260, s === 5 ? 0.12 : -0.14, 46, rng(seed + s), 7); else { limb(c, L(bark, 0, 0.9), x, 930, w, x + 10, Y0, w * 0.72); for (let i = 0; i < 16; i++) curve(c, L(bark, 0, 0.62), 5, x - w * 0.7 + q() * w * 1.4, 900 - i * 70, x - w * 0.6 + q() * w * 1.2, 850 - i * 70, x - w * 0.7 + q() * w * 1.4, 800 - i * 70); } for (const k of [-1, 1]) limb(c, L(bark, 0, 0.8), x + k * w * 0.4, 900, 30, x + k * w * 1.5, 960, 8); }
          for (let i = 0; i < 70; i++) { const x = X0 + q() * W, y = 770 + q() * 330; if (x > 420 && x < 1450 && y > 790) continue; grass(c, L, x, y, 26 + (y - 740) * 0.15, q, 0, leaf); }
        },
      },
    ],
    front: [{ depth: -0.3, paint: c => { if (!bare) { overhang(c, L, -1, seed + 60, '#26401d', 760); overhang(c, L, 1, seed + 61, '#26401d', 720); } else for (const s of [-1, 1]) bareTree(c, L('#1f1718'), s < 0 ? X0 + 330 : X1 - 330, 1240, 330, s < 0 ? 0.32 : -0.32, 34, rng(seed + 60 + s), 6); const q = rng(seed + 9); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) curve(c, L('#24381c', 0, 0.8 + q() * 0.4), 13, s < 0 ? X0 + 420 : X1 - 420, 1230, (s < 0 ? X0 + 420 : X1 - 420) - s * (60 + i * 16), 900 + i * 12, (s < 0 ? X0 + 420 : X1 - 420) - s * (110 + i * 40), 1010 + i * 22); } }],
    glows: () => {},
  };
}

// ------------------------------------------------------------------ stone steps at a river
export function ghat(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, night } = begin(p), WL = 500, HZ = 600, water = mixc(mixc(pal.sky[1], pal.sky[2], 0.45), [40, 70, 90], 0.24 + 0.2 * night), sun = pal.dir > 0 ? 1290 : 620, float = p.diyas !== false && night > 0.2, clear = weather === 'clear' || weather === 'cloudy';
  return {
    indoor: false, wet, pal, room: 0.05, ambience: ['river', ...(night > 0.5 ? ['crickets'] : wet ? ['rain'] : ['birds'])], gloss: 0.08, ground: outdoorGround(HZ, wet, 'stone'),
    lights: night > 0.2 ? [{ x: 330, y: 560, r: 760, color: LAMP, k: 0.42 }] : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, WL) },
      { depth: 0.78, paint: c => { hills(c, L('#74889a', 0.72), WL + 6, 120, seed); const q = rng(seed + 1); for (let i = 0; i < 11; i++) { const x = X0 + i * 270 + q() * 130; tower(c, L, x, WL + 8, 60 + q() * 40, 90 + q() * 90, '#a07a72', 0.62); c.fillStyle = L('#8f7470', 0.6, 0.9 + q() * 0.2); c.fillRect(x + 50, WL - 34 - q() * 40, 90 + q() * 60, 90); if (night > 0.3) for (let k = 0; k < 4; k++) blob(c, '#ffce7c', x + 60 + k * 26, WL - 14, 3); } c.fillStyle = L('#8a7a64', 0.55); c.fillRect(X0, WL - 2, W, 14); } },
      { depth: 0.5, paint: c => { c.fillStyle = linear(c, 0, WL, 0, 830, [[0, css(mixc(water, pal.sky[2], 0.5))], [1, css(water)]]); c.fillRect(X0, WL + 8, W, 420); if (clear) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = linear(c, sun - 210, 0, sun + 210, 0, [[0, css(pal.key, 0)], [0.5, css(pal.key, 0.3)], [1, css(pal.key, 0)]]); c.fillRect(sun - 210, WL + 8, 420, 330); c.restore(); } }, animate: (c, t) => { shimmer(c, t, WL + 14, 800, css(mixc(pal.sky[2], '#ffffff', 0.35), 0.5), 60, seed % 50); if (clear) shimmer(c, t, WL + 12, 800, css(pal.key, 0.9), 34, 7, sun); } },
      {
        depth: 0.3, animate: (c, t) => {
          if (p.boat !== false) { const bx = Number(p.boatX ?? 1230) + Math.sin(t * 0.22) * 26, by = 640 + Math.sin(t * 1.1) * 4; c.save(); c.translate(bx, by); c.rotate(Math.sin(t * 0.9) * 0.012); blob(c, 'rgba(20,24,40,0.3)', 0, 24, 200, 12); c.beginPath(); c.moveTo(-200, -34); c.quadraticCurveTo(-120, 30, 0, 30); c.quadraticCurveTo(120, 30, 210, -46); c.quadraticCurveTo(100, -2, 0, -2); c.quadraticCurveTo(-110, -2, -200, -34); c.closePath(); c.fillStyle = L('#6d4630', 0.08); c.fill(); curve(c, L('#d98a3c', 0.08), 7, -196, -30, 0, 14, 206, -42); limb(c, L('#8a6a48', 0.08), -60, 8, 4, 30, -150, 3); c.restore(); }
          if (float) for (let i = 0; i < 13; i++) { const x = ((i * 233 + t * (7 + i % 4 * 2)) % 2300) - 200, y = 560 + (i * 61 % 170) + Math.sin(t * 1.2 + i) * 3; blob(c, 'rgba(255,170,80,0.22)', x, y + 12, 20, 5); diyaCup(c, L, x, y, 0.7); flame(c, x, y - 4, 0.62, t, i + 30); }
        },
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 3), st = '#b98f74'; for (let i = 0; i < 4; i++) { const y = 724 + i * 15; c.fillStyle = L(st, 0.08, 1.1); c.fillRect(X0, y, W, 6); c.fillStyle = L(st, 0.05, 0.62 + i * 0.04); c.fillRect(X0, y + 6, W, 12); }
          c.fillStyle = linear(c, 0, 780, 0, Y1, [[0, L(st, 0.05)], [1, L(st, 0, 0.74)]]); c.fillRect(X0, 782, W, H); wash(c, X0, 782, W, 560, q, 90, 1.4); tiles(c, L(st, 0, 0.68), 782, 440, 190, 40, 26, 3);
          // small stone pavilion and a palm-leaf sunshade
          const px = 330; c.fillStyle = L(st, 0, 0.86); c.fillRect(px - 170, 742, 340, 46); for (const k of [-130, 130]) { c.fillStyle = linear(c, px + k - 18, 0, px + k + 18, 0, [[0, L(st, 0, 1.2)], [1, L(st, 0, 0.66)]]); c.fillRect(px + k - 16, 470, 32, 274); } c.fillStyle = L(st, 0, 1.12); c.fillRect(px - 176, 446, 352, 28); c.beginPath(); c.moveTo(px - 150, 446); c.bezierCurveTo(px - 160, 330, px - 60, 300, px, 262); c.bezierCurveTo(px + 60, 300, px + 160, 330, px + 150, 446); c.closePath(); c.fillStyle = linear(c, px - 150, 0, px + 150, 0, [[0, L('#d8764a', 0, 1.1)], [1, L('#d8764a', 0, 0.66)]]); c.fill(); limb(c, L('#e0a93a'), px, 262, 8, px, 222, 2);
          const ux = 1640; line(c, L('#6a4a32'), 11, [ux, 800, ux - 24, 440]); c.save(); c.translate(ux - 24, 452); c.rotate(-0.12); c.beginPath(); c.moveTo(-230, 34); c.quadraticCurveTo(0, -120, 230, 34); c.quadraticCurveTo(0, -4, -230, 34); c.closePath(); c.fillStyle = linear(c, -230, 0, 230, 0, [[0, L('#d2b070', 0, 1.1)], [1, L('#d2b070', 0, 0.62)]]); c.fill(); for (let i = -5; i <= 5; i++) curve(c, L('#a5844c'), 3, 0, -44, i * 24, -24, i * 44, 22 - Math.abs(i) * 1); c.restore();
          poly(c, [[ux - 170, 770], [ux + 130, 770], [ux + 156, 800], [ux - 196, 800]]); c.fillStyle = L('#8a5c3f'); c.fill(); for (let i = 0; i < 4; i++) clayPot(c, L, ux - 130 + i * 62, 776, 15 + (i % 2) * 5);
        },
        animate: wet ? (c, t) => ripples(c, t, [[600, 850, 160, 18], [1200, 940, 200, 24]], css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [{ depth: -0.28, paint: c => overhang(c, L, 1, seed + 60, '#2f4a26', 640) }],
    glows: (c, t, power) => { if (night > 0.2) { glow(c, 330, 560, 340, LAMP, 0.4 * power * (0.94 + 0.06 * noise1(t * 6))); } },
  };
}

// ------------------------------------------------------------------ highway
export function highway(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 600, sign = String(p.sign ?? 'रामपुर 12'), lamps: [number, number][] = [];
  const truck = (c: Ctx, x: number, y: number, s: number) => { c.save(); c.translate(x, y); c.scale(s, s); blob(c, 'rgba(10,8,18,0.4)', 0, 4, 190, 16); c.fillStyle = L('#c9682f'); c.fillRect(-170, -250, 340, 214); c.fillStyle = L('#f0b93a'); c.fillRect(-170, -250, 340, 26); for (let i = 0; i < 9; i++) { c.fillStyle = L(['#d8453a', '#3f8f6b', '#3f74b0'][i % 3]); c.beginPath(); c.arc(-150 + i * 37, -210, 11, 0, TAU); c.fill(); } c.fillStyle = L('#2f3f4c', 0, 1.1); c.fillRect(-140, -186, 280, 76); c.fillStyle = L('#8a3f22'); c.fillRect(-170, -96, 340, 60); board(c, 'शुभ यात्रा', -90, -92, 180, 44, L('#f3e2b2'), L('#a32d22')); for (const k of [-1, 1]) { blob(c, night > 0.2 ? '#fff6d8' : L('#e6e2d4'), k * 132, -66, 19); c.fillStyle = '#1b1a1e'; c.fillRect(k * 122 - 28, -40, 56, 42); } c.restore(); };
  return {
    indoor: false, wet, pal, room: 0.03, ambience: ['road', ...outdoorSound(pal, weather)], gloss: 0, ground: outdoorGround(HZ, wet, 'stone'),
    lights: lampOn ? [{ x: 420, y: 330, r: 860, color: LAMP, k: 0.55, electric: true }, ...(p.truck || p.headlights ? [{ x: 1180, y: 660, r: 700, color: [255, 236, 200] as RGB, k: 0.5 }] : [])] : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.8, paint: c => { hills(c, L('#75899c', 0.7), HZ + 6, 170, seed); hills(c, L('#5e7d63', 0.54), HZ + 14, 70, seed + 3, 30); } },
      {
        depth: 0.2, paint: c => {
          const q = rng(seed + 1); c.fillStyle = linear(c, 0, HZ, 0, 830, [[0, L('#8a9a58', 0.4)], [1, L('#7c8d49', 0.1)]]); c.fillRect(X0, HZ + 6, W, 400);
          for (let i = 11; i >= 1; i--) { const k = 1 / (0.55 + i * 0.42); for (const s of [-1, 1]) { const x = 960 + s * (70 + 900 * k), y = HZ + 175 * k, h = 560 * k; tree(c, L, x, y, h, seed + i * 5 + s, Math.min(0.5, 0.03 + i * 0.05), s > 0 ? '#4f7d3a' : '#5a7a35'); c.fillStyle = L('#f0ebe0', Math.min(0.5, 0.03 + i * 0.05)); c.fillRect(x - h * 0.05, y - h * 0.17, h * 0.1, h * 0.12); c.fillStyle = L('#b8453a', Math.min(0.5, 0.03 + i * 0.05)); c.fillRect(x - h * 0.05, y - h * 0.1, h * 0.1, h * 0.025); } }
          for (let i = 0; i < 26; i++) grass(c, L, X0 + q() * W, 760 + q() * 20, 24 + q() * 20, q, 0.1);
        },
        animate: p.headlights ? (c, t) => { const k = (t * 0.11) % 1, s = 0.12 + k * k * 0.5, x = 1010 + k * k * 170, y = HZ + 14 + k * k * 120; c.save(); c.globalCompositeOperation = 'lighter'; for (const d of [-1, 1]) glow(c, x + d * 60 * s, y, 220 * s + 30, [255, 240, 205], 0.75); c.restore(); } : undefined,
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 3); c.fillStyle = linear(c, 0, 760, 0, Y1, [[0, L('#8d8a4e', 0.08)], [1, L('#5f6a35')]]); c.fillRect(X0, 762, W, H);
          c.fillStyle = L('#b59a72', 0.02); poly(c, [[720, 762], [1200, 762], [2350, Y1], [-430, Y1]]); c.fill(); const road = wet ? '#3c3f4a' : '#5b5a60'; c.fillStyle = linear(c, 0, 762, 0, Y1, [[0, L(road, 0.14)], [1, L(road, 0, 0.8)]]); poly(c, [[770, 762], [1150, 762], [2140, Y1], [-220, Y1]]); c.fill(); wash(c, X0, 762, W, 580, q, 70, 1.1);
          c.fillStyle = L('#efe9da', 0, 0.96); poly(c, [[786, 762], [794, 762], [-90, Y1], [-150, Y1]]); c.fill(); poly(c, [[1126, 762], [1134, 762], [2070, Y1], [2010, Y1]]); c.fill(); for (const [a, b] of [[770, 800], [836, 892], [946, 1040], [1120, 1260]]) { const w0 = (a - 640) * 0.045, w1 = (b - 640) * 0.045; poly(c, [[960 - w0, a], [960 + w0, a], [960 + w1, b], [960 - w1, b]]); c.fill(); }
          for (let i = 0; i < 40; i++) { const l = q() > 0.5; grass(c, L, l ? X0 + q() * 700 : 1750 + q() * 640, 800 + q() * 300, 40 + q() * 40, q); }
          c.fillStyle = L('#f3efe4'); c.beginPath(); c.moveTo(150, 890); c.lineTo(150, 760); c.quadraticCurveTo(210, 700, 270, 760); c.lineTo(270, 890); c.closePath(); c.fill(); c.fillStyle = L('#e9b52c'); c.beginPath(); c.moveTo(150, 790); c.lineTo(150, 760); c.quadraticCurveTo(210, 700, 270, 760); c.lineTo(270, 790); c.closePath(); c.fill(); board(c, sign, 156, 800, 108, 62, L('#f3efe4'), L('#26232a'), 'rgba(0,0,0,0)');
          lamps.length = 0; lamps.push(lampPost(c, L, 354, 800, 470, lampOn)); if (p.truck) truck(c, 1420, 846, 1.15);
        },
        animate: wet ? (c, t) => ripples(c, t, [[600, 900, 160, 18], [1250, 960, 200, 24], [960, 1040, 200, 24]], css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [{ depth: -0.3, paint: c => { const q = rng(seed + 9); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) grass(c, L, s < 0 ? X0 + 300 + i * 40 : 1720 + i * 46, 1140 + q() * 40, 130 + q() * 90, q, 0, '#3f4f26'); } }],
    glows: (c, t, power) => { if (lampOn) lampGlow(c, 420, 322, 860, power * (0.94 + 0.06 * noise1(t * 7))); if (p.truck && lampOn) for (const k of [-1, 1]) glow(c, 1420 + k * 152, 770, 330, [255, 240, 205], 0.6); },
  };
}

// ------------------------------------------------------------------ tea stall by the road
export function dhaba(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 620, sx = Number(p.stallX ?? 1060), sign = String(p.sign ?? 'गरम चाय'), wins: Win[] = [], cloth = String(p.cloth ?? '#c9483a'); let bulbs: [number, number][] = [];
  const stall = (c: Ctx) => {
    const x0 = sx - 330, x1 = sx + 330; c.fillStyle = L('#7d6a58', 0, 0.62); c.fillRect(x0 + 20, 400, x1 - x0 - 40, 400); wash(c, x0 + 20, 400, x1 - x0 - 40, 400, rng(seed + 5), 20); for (const x of [x0 + 14, x1 - 14]) limb(c, L('#6a4a32'), x, 400, 11, x, 800, 12);
    for (const y of [486, 576]) { c.fillStyle = L('#6d4a33'); c.fillRect(x0 + 60, y, 540, 11); const q = rng(seed + y); for (let x = x0 + 74; x < x0 + 580;) { const w = 34 + q() * 14, h = 46 + q() * 16, col = ['#d9a441', '#b8573f', '#e6ddcb', '#7a9a55', '#c77b3a'][Math.floor(q() * 5)]; c.fillStyle = L('#cfe0e2', 0, 0.95); c.beginPath(); c.roundRect(x, y - h, w, h, 6); c.fill(); c.fillStyle = L(col); c.fillRect(x + 3, y - h * 0.72, w - 6, h * 0.7); c.fillStyle = L('#b8453a'); c.fillRect(x + 2, y - h - 6, w - 4, 9); x += w + 11; } }
    c.fillStyle = L('#8a5c3f'); c.fillRect(x0 - 10, 652, x1 - x0 + 20, 20); c.fillStyle = linear(c, 0, 672, 0, 806, [[0, L('#9a4f38')], [1, L('#6f3526')]]); c.fillRect(x0, 672, x1 - x0, 134); for (let i = 0; i < 11; i++) { c.fillStyle = L(i % 2 ? '#e9c46a' : '#f0ead8', 0, 0.92); poly(c, [[x0 + i * 60, 700], [x0 + 30 + i * 60, 732], [x0 + i * 60, 764], [x0 - 30 + i * 60, 732]]); if (i) c.fill(); }
    const top = 300, bot = 408; for (let i = 0; i < 12; i++) { const a = x0 + 20 + i * (x1 - x0 - 40) / 12, b = x0 + 20 + (i + 1) * (x1 - x0 - 40) / 12, A = x0 - 50 + i * (x1 - x0 + 100) / 12, B = x0 - 50 + (i + 1) * (x1 - x0 + 100) / 12; c.fillStyle = L(i % 2 ? '#f0e6d2' : cloth, 0, 1.02); c.beginPath(); c.moveTo(a, top); c.lineTo(b, top); c.lineTo(B, bot); c.arc((A + B) / 2, bot, (B - A) / 2, 0, Math.PI); c.closePath(); c.fill(); }
    c.fillStyle = linear(c, 0, 418, 0, 480, [[0, 'rgba(20,10,20,0.45)'], [1, 'rgba(20,10,20,0)']]); c.fillRect(x0 + 20, 420, x1 - x0 - 40, 60); board(c, sign, sx - 170, 206, 340, 86, L('#f3d27a'), L('#9a2a22')); for (const k of [-150, 150]) line(c, L('#4a3b34'), 7, [sx + k, 292, sx + k, 312]);
    // stove and kettle
    c.fillStyle = L('#4a4148'); c.beginPath(); c.roundRect(x0 + 66, 616, 104, 40, 8); c.fill(); c.fillStyle = linear(c, x0 + 70, 0, x0 + 170, 0, [[0, L('#dfe4e6')], [0.4, L('#9aa2a8')], [1, L('#5c6368')]]); c.beginPath(); c.moveTo(x0 + 76, 606); c.quadraticCurveTo(x0 + 82, 546, x0 + 118, 546); c.quadraticCurveTo(x0 + 154, 546, x0 + 160, 606); c.closePath(); c.fill(); limb(c, L('#8f979d'), x0 + 156, 592, 8, x0 + 188, 560, 5); curve(c, L('#4a4148'), 7, x0 + 88, 552, x0 + 118, 496, x0 + 148, 552); for (let i = 0; i < 5; i++) { c.fillStyle = L('#b5652b'); c.fillRect(x0 + 300 + i * 34, 624, 20, 27); c.fillStyle = L('#e8f0f2', 0, 1); c.fillRect(x0 + 300 + i * 34, 616, 20, 9); }
  };
  return {
    indoor: false, wet, pal, room: 0.05, ambience: ['fire', ...outdoorSound(pal, weather)], ground: outdoorGround(HZ, wet, 'mud'),
    lights: lampOn ? [{ x: sx, y: 470, r: 900, color: [255, 196, 118], k: 0.62, electric: true }, { x: sx - 210, y: 640, r: 360, color: [255, 150, 70], k: 0.3 }] : [{ x: sx - 210, y: 640, r: 300, color: [255, 150, 70], k: 0.14 }],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.8, paint: c => { hills(c, L('#6d8a86', 0.62), HZ + 10, 150, seed); hills(c, L('#55744f', 0.45), HZ + 26, 80, seed + 4, 34); } },
      { depth: 0.3, paint: c => { const q = rng(seed + 1); wins.length = 0; c.fillStyle = L('#6f8a48', 0.16); c.fillRect(X0, 690, W, 120); for (let i = 0; i < 12; i++) tree(c, L, X0 + 60 + i * 250 + q() * 90, 742, 260 + q() * 200, seed + i * 7, 0.3); for (const x of [-160, 1720]) house(c, L, x, 752, 250, 190, '#c98f6b', '#a4533a', q, 0.2, night, wins); } },
      { depth: 0.07, paint: stall, animate: (c, t) => { flame(c, sx - 226, 640, 0.8, t, 2); flame(c, sx - 206, 640, 0.95, t, 3); steam(c, sx - 140, 556, 0.8, t); } },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 2); c.fillStyle = linear(c, 0, 796, 0, Y1, [[0, L('#b8956a', 0.04)], [1, L(wet ? '#74583f' : '#94714a')]]); c.fillRect(X0, 800, W, H); wash(c, X0, 800, W, 540, q, 80, 1.3); for (let i = 0; i < 260; i++) { const y = 812 + q() * 330, k = (y - HZ) / 365; blob(c, L('#8a6a4a', 0, q() > 0.5 ? 1.25 : 0.72), X0 + q() * W, y, (2 + q() * 6) * k, (1 + q() * 2) * k); }
          bench(c, L, sx - 720, 866, 330); bench(c, L, sx + 390, 866, 300); tree(c, L, sx - 760, 826, 700, seed + 40, 0.02, '#47702f'); clayPot(c, L, sx + 372, 842, 40); clayPot(c, L, sx + 440, 838, 28); for (let i = 0; i < 40; i++) grass(c, L, X0 + q() * W, 806 + q() * 10, 14 + q() * 12, q);
          bulbs = bulbString(c, L, sx - 720, 372, sx - 380, 330, 60, 6, lampOn).concat(bulbString(c, L, sx + 380, 330, sx + 900, 380, 70, 7, lampOn));
        },
        animate: p.dog ? (c, t) => dog(c, L, sx - 470, 930, 1, t) : wet ? (c, t) => ripples(c, t, [[560, 920, 150, 18], [1350, 980, 180, 22]], css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [{ depth: -0.28, paint: c => { overhang(c, L, -1, seed + 60, '#2f4a26', 560); } }],
    glows: (c, t, power) => { const f = power * (0.95 + 0.05 * noise1(t * 8)); for (const w of wins) glow(c, w.x + w.w / 2, w.y + w.h / 2, 150, [255, 180, 90], 0.3 * power * night); if (lampOn) { c.save(); c.globalCompositeOperation = 'source-over'; line(c, '#2b2523', 3, [sx, 400, sx, 440]); blob(c, power > 0.4 ? '#fff3cf' : '#b9b4a8', sx, 454, 13, 16); c.restore(); glow(c, sx, 460, 460, [255, 196, 118], 0.55 * f); for (const [x, y] of bulbs) glow(c, x, y, 70, [255, 206, 130], 0.42 * f); } glow(c, sx - 214, 630, 130, [255, 150, 70], 0.4 * (0.9 + 0.1 * noise1(t * 10, 4))); },
  };
}

// ------------------------------------------------------------------ bazaar
export function market(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 620, wins: Win[] = [], names = (p.shops as string[] | undefined) ?? ['किराना', 'कपड़े', 'मिठाई', 'बर्तन', 'सब्ज़ी', 'किताबें', 'चूड़ियाँ']; let bulbs: [number, number][] = [];
  const cols = ['#c9483a', '#2f8074', '#d99a2b', '#6a4f9a', '#3f74b0', '#c25a86', '#5f8a4a'], n = 7, sw = 410;
  const shop = (c: Ctx, i: number) => {
    const x = X0 + 20 + i * sw, q = rng(seed + i * 11), col = cols[(i + seed) % cols.length]; c.fillStyle = L(['#cfae88', '#b9a5b8', '#a9c0b4', '#dccba4'][i % 4], 0.08); c.fillRect(x - 6, 250, sw + 2, 540); wash(c, x - 6, 250, sw, 200, q, 10); c.fillStyle = L('#2c2130'); c.fillRect(x + 24, 470, sw - 52, 230); c.fillStyle = radial(c, x + sw / 2, 560, 10, 240, [[0, `rgba(255,190,110,${0.24 + 0.36 * night})`], [1, 'rgba(255,170,90,0)']]); c.fillRect(x + 24, 470, sw - 52, 230);
    const kind = i % 4; if (kind === 0 || kind === 2) for (const y of [540, 612]) { c.fillStyle = L('#6d4a33'); c.fillRect(x + 34, y, sw - 72, 8); for (let k = 0; k < 9; k++) { c.fillStyle = L(cols[Math.floor(q() * cols.length)], 0, 0.9 + q() * 0.3); c.beginPath(); c.roundRect(x + 42 + k * 37, y - 42, 28, 42, 5); c.fill(); } }
    if (kind === 1) for (let k = 0; k < 8; k++) { c.fillStyle = L(cols[(k * 3 + i) % cols.length], 0, 1.05); c.beginPath(); c.moveTo(x + 36 + k * 43, 478); c.lineTo(x + 72 + k * 43, 478); c.quadraticCurveTo(x + 76 + k * 43, 570, x + 70 + k * 43, 632 + q() * 30); c.lineTo(x + 38 + k * 43, 636); c.closePath(); c.fill(); }
    if (kind === 3) for (let k = 0; k < 6; k++) clayPot(c, L, x + 70 + k * 54, k % 2 ? 640 : 600, 20 + q() * 10, k % 2 ? '#c9923a' : '#b0b8bc');
    c.fillStyle = L('#8a5c3f'); c.fillRect(x + 8, 690, sw - 22, 16); c.fillStyle = L(col, 0, 0.62); c.fillRect(x + 14, 706, sw - 34, 88); for (let k = 0; k < 5; k++) { const hx = x + 56 + k * 74, hc = ['#d9482f', '#e8a23a', '#5f8a3e', '#7a3f6a', '#e6d9a8'][(k + i) % 5]; c.fillStyle = L('#a5814e'); poly(c, [[hx - 32, 690], [hx + 32, 690], [hx + 25, 712], [hx - 25, 712]]); c.fill(); for (let m = 0; m < 11; m++) blob(c, L(hc, 0, 0.8 + q() * 0.4), hx - 24 + (m % 5) * 12 + (m > 4 ? 6 : 0) - (m > 8 ? -12 : 0), 686 - Math.floor(m / 5) * 10, 7.5); }
    for (let k = 0; k < 8; k++) { const a = x + 8 + k * (sw - 24) / 8, b = a + (sw - 24) / 8; c.fillStyle = L(k % 2 ? '#f0e6d2' : col, 0, 1.02); c.beginPath(); c.moveTo(a + 6, 404); c.lineTo(b + 6 - 12 * (k / 8), 404); c.lineTo(b, 474); c.arc((a + b) / 2, 474, (b - a) / 2, 0, Math.PI); c.closePath(); c.fill(); }
    board(c, names[i % names.length], x + 60, 318, sw - 136, 74, L(i % 2 ? '#2f4f6a' : '#8d2f28'), L('#f7e3a8')); const w: Win = { x: x + sw / 2 - 40, y: 262, w: 0, h: 0, on: night > 0.4 }; wins.push(w);
  };
  return {
    indoor: false, wet, pal, room: 0.07, ambience: ['crowd', ...(wet ? ['rain'] : [])], ground: outdoorGround(HZ, wet, 'stone'),
    lights: lampOn ? [350, 960, 1570].map(x => ({ x, y: 520, r: 760, color: [255, 196, 120] as RGB, k: 0.46, electric: true })) : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.42, paint: c => { const q = rng(seed + 1); for (let i = 0; i < 12; i++) { const x = X0 + i * 250, h = 420 + q() * 260; c.fillStyle = L(['#c9a07c', '#a98fa0', '#9fb0a4', '#d2b98f'][i % 4], 0.3); c.fillRect(x, 790 - h, 236, h); c.fillStyle = L('#8a6a5a', 0.3); c.fillRect(x - 6, 790 - h - 14, 248, 18); for (let k = 0; k < 6; k++) { const on = night > 0.3 && q() > 0.4; c.fillStyle = on ? '#ffce7c' : L('#4a4654', 0.24); c.fillRect(x + 28 + (k % 3) * 68, 790 - h + 40 + Math.floor(k / 3) * 110, 40, 62); } } } },
      { depth: 0.14, paint: c => { wins.length = 0; for (let i = 0; i < n; i++) shop(c, i); }, animate: p.people === 0 ? undefined : crowd(L, Number(p.people ?? 9), 796, 250, seed + 3, 0.1) },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 2), fl = wet ? '#6a5a52' : '#a08468'; c.fillStyle = linear(c, 0, 790, 0, Y1, [[0, L(fl, 0.06)], [1, L(fl, 0, 0.78)]]); c.fillRect(X0, 792, W, H); wash(c, X0, 792, W, 548, q, 90, 1.5); for (let i = 0; i < 460; i++) { const y = 800 + q() * 420, k = (y - HZ) / 365; c.fillStyle = L(fl, 0, 0.8 + q() * 0.36); c.beginPath(); c.roundRect(X0 + q() * W, y, 46 * k, 15 * k, 6 * k); c.fill(); }
          bulbs = []; for (const [a, b, y] of [[X0, 420, 236], [420, 1360, 206], [1360, X1, 236]]) { bunting(c, L, a, y - 70, b, y - 70, 70, 16); bulbs.push(...bulbString(c, L, a, y, b, y, 78, 9, lampOn)); }
        },
        animate: p.cow ? (c, t) => cow(c, L, 380, 905, 1.25, t) : wet ? (c, t) => ripples(c, t, [[500, 880, 170, 20], [1300, 960, 200, 24]], css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [{ depth: -0.3, paint: c => { const q = rng(seed + 9); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s < 0 ? X0 + 420 + k * 130 : X1 - 420 - k * 130, y = 1150 + k * 26; c.fillStyle = L('#6d4a2c', 0, 0.8); poly(c, [[x - 90, y - 50], [x + 90, y - 50], [x + 70, y + 60], [x - 70, y + 60]]); c.fill(); for (let m = 0; m < 16; m++) blob(c, L(['#c9482f', '#d99a2b', '#6d8f3a'][(k + (s > 0 ? 1 : 0)) % 3], 0, 0.7 + q() * 0.4), x - 74 + (m % 6) * 30, y - 54 - Math.floor(m / 6) * 20, 20); } } }],
    glows: (c, t, power) => { if (!lampOn) return; const f = power * (0.96 + 0.04 * noise1(t * 6)); for (const w of wins) glow(c, w.x + 40, 580, 260, [255, 184, 100], 0.32 * f); for (const [x, y] of bulbs) glow(c, x, y, 78, [255, 208, 132], 0.4 * f); },
  };
}

// ------------------------------------------------------------------ city street
export function city(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 610, lamps: [number, number][] = [];
  const auto = (c: Ctx, x: number, y: number, s: number) => { c.save(); c.translate(x, y); c.scale(s, s); blob(c, 'rgba(10,8,18,0.4)', 0, 2, 150, 14); c.fillStyle = L('#2f7a4c'); c.beginPath(); c.moveTo(-140, -30); c.lineTo(-140, -104); c.lineTo(96, -104); c.quadraticCurveTo(148, -84, 148, -30); c.closePath(); c.fill(); c.fillStyle = L('#e9b52c'); c.beginPath(); c.moveTo(-146, -104); c.lineTo(-138, -196); c.quadraticCurveTo(-20, -232, 72, -196); c.lineTo(110, -104); c.lineTo(94, -104); c.lineTo(60, -182); c.lineTo(-34, -186); c.lineTo(-34, -104); c.closePath(); c.fill(); c.fillStyle = L('#26232c'); c.fillRect(-28, -180, 84, 76); c.fillStyle = css(pal.sky[2], 0.32); poly(c, [[64, -180], [104, -106], [66, -106]]); c.fill(); for (const wx of [-88, 96]) { blob(c, '#1d1b20', wx, -20, 26); blob(c, L('#9a9aa2'), wx, -20, 11); } blob(c, night > 0.2 ? '#fff3cf' : L('#e8e2d2'), 144, -62, 10); c.restore(); };
  return {
    indoor: false, wet, pal, room: 0.04, ambience: ['road', ...(wet ? ['rain'] : [])], gloss: 0.04, ground: outdoorGround(HZ, wet, 'stone'),
    lights: lampOn ? [{ x: 466, y: 300, r: 820, color: LAMP, k: 0.56, electric: true }, { x: 1526, y: 300, r: 820, color: LAMP, k: 0.56, electric: true }] : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.76, paint: c => skyline(c, L, 640, 160, 430, seed, 0.6, night, '#8a86a0') },
      { depth: 0.46, paint: c => skyline(c, L, 760, 240, 640, seed + 5, 0.34, night, '#96808c') },
      {
        depth: 0.13, paint: c => {
          const q = rng(seed + 1); for (let i = 0; i < 8; i++) {
            const x = X0 + i * 366, h = 300 + q() * 260, wall = ['#c7a386', '#8fa6a8', '#b98f86', '#d2bd94'][Math.floor(q() * 4)]; if (i === 4) { tree(c, L, x + 180, 790, 460, seed + 8, 0.12, '#4a7538'); continue; } c.fillStyle = linear(c, x, 0, x + 350, 0, [[0, L(wall, 0.08, 1.06)], [1, L(wall, 0.08, 0.76)]]); c.fillRect(x, 790 - h, 350, h); wash(c, x, 790 - h, 350, h, q, 14, 1.2);
            for (let yy = 790 - h + 36; yy < 560; yy += 128) for (const k of [40, 206]) { const on = night > 0.25 && q() > 0.35; c.fillStyle = L('#4a3a38', 0.05); c.fillRect(x + k - 7, yy - 7, 112, 92); c.fillStyle = on ? '#ffcf82' : L('#41505f', 0.05); c.fillRect(x + k, yy, 98, 78); if (on && q() > 0.5) passer(c, x + k + 50, yy + 96); line(c, L('#4a3a38', 0.05), 5, [x + k + 49, yy, x + k + 49, yy + 78]); c.fillStyle = L(wall, 0.05, 0.62); c.fillRect(x + k - 16, yy + 84, 130, 10); for (let b = 0; b < 8; b++) line(c, L('#3b3440', 0.05), 3, [x + k - 10 + b * 17, yy + 84, x + k - 10 + b * 17, yy + 50]); }
            const col = ['#51606e', '#7a4a44', '#4b6b5c'][Math.floor(q() * 3)]; c.fillStyle = L(col, 0.05); c.fillRect(x + 26, 612, 298, 178); for (let s = 0; s < 11; s++) line(c, L(col, 0.05, 0.74), 3, [x + 26, 626 + s * 15, x + 324, 626 + s * 15]);
          }
          function passer(cc: Ctx, x: number, y: number) { cc.save(); cc.beginPath(); cc.rect(x - 50, y - 96, 98, 78); cc.clip(); blob(cc, '#7a4a30', x, y - 62, 13, 15); blob(cc, '#8a4f3a', x, y - 22, 26, 28); cc.restore(); }
        },
        animate: p.people === 0 ? undefined : crowd(L, Number(p.people ?? 5), 798, 236, seed + 3, 0.12),
      },
      {
        depth: 0, paint: c => {
          const q = rng(seed + 2), rd = wet ? '#363a46' : '#57565e'; c.fillStyle = L('#a89c94', 0.04); c.fillRect(X0, 792, W, 46); c.fillStyle = linear(c, 0, 836, 0, Y1, [[0, L(rd, 0.06)], [1, L(rd, 0, 0.78)]]); c.fillRect(X0, 846, W, H); for (let x = X0, i = 0; x < X1; x += 76, i++) { c.fillStyle = L(i % 2 ? '#e8b72e' : '#26242b', 0.02); c.fillRect(x, 834, 76, 14); } wash(c, X0, 846, W, 494, q, 80, 1.3); for (let x = X0; x < X1; x += 270) { c.fillStyle = L('#ece6d6', 0, 0.92); poly(c, [[x, 1052], [x + 150, 1052], [x + 144, 1070], [x - 10, 1070]]); c.fill(); }
          lamps.length = 0; lamps.push(lampPost(c, L, 400, 842, 540, lampOn), lampPost(c, L, 1460, 842, 540, lampOn)); if (p.auto !== false) auto(c, Number(p.autoX ?? 1620), 880, 1.25);
        },
        animate: wet ? (c, t) => ripples(c, t, [[600, 920, 170, 20], [1250, 990, 200, 24], [950, 1060, 200, 24]], css(mixc(pal.sky[2], '#ffffff', 0.4))) : undefined,
      },
    ],
    front: [],
    glows: (c, t, power) => { if (!lampOn) return; for (const x of [466, 1526]) lampGlow(c, x, 294, 900, power * (0.95 + 0.05 * noise1(t * 7, x))); for (let i = 0; i < 6; i++) { const x = ((i * 521 + t * (150 + i * 24) * (i % 2 ? 1 : -1)) % 3200 + 3200) % 3200 - 640; glow(c, x, 800, 90, i % 2 ? [255, 236, 200] : [255, 90, 70], 0.4); } },
  };
}

// ------------------------------------------------------------------ rooftop
export function roof(p: PlaceSpec): Place {
  const { pal, seed, weather, wet, L, lampOn, night } = begin(p), HZ = 600; let bulbs: [number, number][] = [];
  return {
    indoor: false, wet, pal, room: 0.03, ambience: ['wind-soft', ...(wet ? ['rain'] : night > 0.5 ? ['crickets-far'] : ['birds'])], ground: outdoorGround(HZ, wet, 'stone'),
    lights: lampOn ? [{ x: 960, y: 330, r: 980, color: LAMP, k: 0.42, electric: true }] : [],
    back: [
      { depth: 0.96, paint: c => sky(c, pal, seed, weather, HZ) },
      { depth: 0.8, paint: c => skyline(c, L, 640, 90, 260, seed, 0.66, night, '#8f8aa4') },
      { depth: 0.5, paint: c => { skyline(c, L, 720, 90, 300, seed + 5, 0.38, night, '#a08a8c'); const q = rng(seed + 6); for (let i = 0; i < 9; i++) tree(c, L, X0 + i * 330 + q() * 120, 790, 220 + q() * 80, seed + i, 0.36); }, animate: p.kites && !wet && night < 0.5 ? (c, t) => { for (let i = 0; i < 4; i++) { const x = 420 + i * 370 + Math.sin(t * 0.5 + i * 2) * 60, y = 210 + (i % 2) * 110 + Math.cos(t * 0.7 + i) * 34, a = Math.sin(t * 0.9 + i) * 0.3; curve(c, 'rgba(60,50,60,0.45)', 1.5, x, y, x + 40, y + 260, x - 120 + i * 60, 700); c.save(); c.translate(x, y); c.rotate(a); poly(c, [[0, -34], [28, 0], [0, 38], [-28, 0]]); c.fillStyle = L(['#d9482f', '#f1b434', '#3f8f6b', '#c25a86'][i], 0.06); c.fill(); curve(c, L('#4a3b34', 0.1), 2.4, -28, 0, 0, -20, 28, 0); poly(c, [[0, 34], [10, 58], [-10, 58]]); c.fill(); c.restore(); } } : undefined },
      {
        depth: 0.06, paint: c => {
          const q = rng(seed + 1), wl = String(p.wall ?? '#c98f6b'); c.fillStyle = linear(c, 0, 628, 0, 800, [[0, L(wl, 0, 1.04)], [1, L(wl, 0, 0.74)]]); c.fillRect(X0, 640, W, 170); wash(c, X0, 640, W, 170, q, 40, 1.4); c.fillStyle = L('#e6d8c0'); c.fillRect(X0, 622, W, 24); for (let x = X0 + 40; x < X1; x += 132) { c.fillStyle = L('#3a2a34', 0, 0.9); c.beginPath(); c.moveTo(x, 780); c.lineTo(x, 716); c.quadraticCurveTo(x + 24, 676, x + 48, 716); c.lineTo(x + 48, 780); c.closePath(); c.fill(); }
          c.fillStyle = L('#8a8f98', 0, 0.8); for (const x of [196, 344]) c.fillRect(x, 470, 12, 170); c.fillStyle = linear(c, 170, 0, 386, 0, [[0, L('#4a5160', 0, 1.3)], [0.4, L('#343a46')], [1, L('#20242e')]]); c.beginPath(); c.roundRect(170, 318, 216, 170, 22); c.fill(); for (const y of [352, 396, 440]) { c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(170, y, 216, 7); } blob(c, L('#262b35'), 278, 316, 52, 13);
          line(c, L('#4a4652'), 8, [1716, 640, 1716, 430]); c.save(); c.translate(1716, 420); c.rotate(-0.5); c.fillStyle = L('#cfd2d6'); c.beginPath(); c.arc(0, 0, 72, 0.2, Math.PI - 0.2); c.closePath(); c.fill(); line(c, L('#4a4652'), 5, [0, 30, 0, -34]); c.restore();
        },
      },
      {
        depth: 0, paint: c => { const q = rng(seed + 2), fl = '#b3a294'; c.fillStyle = linear(c, 0, 806, 0, Y1, [[0, L(fl, 0.03, 0.86)], [1, L(fl, 0, wet ? 0.6 : 0.82)]]); c.fillRect(X0, 806, W, H); wash(c, X0, 806, W, 534, q, 90, 1.6); tiles(c, L(fl, 0, 0.7), 806, 440, 260, 60, 40, 3); c.fillStyle = linear(c, 0, 806, 0, 850, [[0, 'rgba(20,10,30,0.34)'], [1, 'rgba(20,10,30,0)']]); c.fillRect(X0, 806, W, 44); for (const [x, s] of [[96, 46], [178, 34], [1800, 48]]) { clayPot(c, L, x, 862, s); bush(c, L, x, 862 - s * 1.5, s * 1.7, seed + x, '#4f8a3e'); } bulbs = bulbString(c, L, 250, 330, 1000, 300, 96, 11, lampOn).concat(bulbString(c, L, 1000, 300, 1716, 430, 80, 10, lampOn)); line(c, L('#4a4652'), 9, [1000, 640, 1000, 292]); },
        animate: (c, t) => { if (p.clothes === false) return; line(c, L('#3b3440'), 3, [1000, 430, 1716, 470]); [['#d9705a', 92], ['#e6ddcb', 74], ['#4f8f9a', 100], ['#e0ac45', 66], ['#8a6ab0', 88]].forEach(([col, w], i) => { const x = 1050 + i * 128, y = 434 + (x - 1000) * 0.056, s = Math.sin(t * 1.6 + i * 0.9) * 12, ww = w as number; spline(c, [[x, y], [x + ww * 0.5, y + 4], [x + ww, y + 5], [x + ww + s, y + 92], [x + ww + s * 1.6, y + 172], [x + ww * 0.5 + s * 1.7, y + 166], [x + s * 1.5, y + 174], [x + s * 0.8, y + 88]], true, 0.12); c.fillStyle = L(col as string); c.fill(); curve(c, 'rgba(30,15,30,0.14)', 5, x + ww * 0.4, y + 8, x + ww * 0.4 + s * 0.5, y + 90, x + ww * 0.45 + s * 1.5, y + 160); }); },
      },
    ],
    front: [{ depth: -0.28, paint: c => overhang(c, L, -1, seed + 60, '#35502a', 520) }],
    glows: (c, t, power) => { if (lampOn) for (const [x, y] of bulbs) glow(c, x, y, 92, [255, 208, 132], 0.46 * power * (0.94 + 0.06 * noise1(t * 4, x))); },
  };
}
