// शादी का मेन गेट, painted: two stone pillars with brass pots, an arch of marigolds, the red carpet, the lit house behind.
// It is the same gate as on the map (box/places/shaadi.json, opening "gate"), seen by somebody who stands before it.
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, clamp, css, lerp, mixc, noise1, rnd, rng, shade } from '../../../../../engine/src/util.ts';
import { type P2, curve, dab, glowAt, oval, part, poly, sheet, strokes, tube } from '../../../../../engine/library/paint/kit.ts';
import { paintGuests, showGuests, type Guest } from '../../../../../engine/library/paint/comic/crowd.ts';
import { crack, farTree, leaf, paintGround, paintSky, plaster, pot } from '../../../../../engine/library/paint/walls.ts';
import type { Detail, PaintPlace, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { flower, flowers, garland, hanging } from './phool.ts';

/** The sheet with the wall: points for a metre, and from where to where it goes. */
const S = 400,
  LEFT = -6.6,
  RIGHT = 6.6,
  TOP = 4.2;
/** How far behind the people the wall stands (1 = where they walk). */
const WALL = 0.86;
/** Middle of a pillar, half its width, its height. */
const PILLAR = { x: 1.62, half: 0.27, high: 2.3 };
const RED = '#a8242c',
  GOLD = '#e2b04a',
  WARM = '#ffb45e';

const px = (x: number) => (x - LEFT) * S,
  py = (y: number) => (TOP - y) * S;
type Chance = () => number;

// ------------------------------------------------------------------ painted once: the party behind the gate
/** The house full of light, two tents, trees and guests. y = 720 is the ground there. */
function party(w: number, h: number): Canvas {
  const { c, g } = sheet(w, h),
    r = rng(12),
    base = 720;
  for (let x = -40; x < w + 80; x += 84)
    farTree(
      g,
      x + r() * 50,
      base - 90 - r() * 80,
      90 + r() * 70,
      (y, k) => mixc('#16233a', '#4a4452', clamp((y - base + 260) / 300) + k * 0.5),
      r,
    );
  lightsOnTrees(g, w, base, r);
  house(g, w * 0.5, base, r);
  tent(g, w * 0.215, base + 14, 430, r);
  tent(g, w * 0.785, base + 14, 430, r);
  // the far things are a little out of focus
  const soft = sheet(w, h);
  soft.g.filter = 'blur(1.6px)';
  soft.g.drawImage(c, 0, 0);
  return soft.c;
}

function lightsOnTrees(g: Ctx, w: number, base: number, r: Chance) {
  for (let i = 0; i < 520; i++) {
    const x = r() * w,
      y = base - 20 - r() * 210,
      q = 1.6 + r() * 2.6;
    g.fillStyle = ['rgba(255,214,140,.8)', 'rgba(255,170,90,.7)', 'rgba(255,240,205,.8)'][Math.floor(r() * 3)];
    g.beginPath();
    g.arc(x, y, q, 0, TAU);
    g.fill();
  }
}

/** Two floors with arched windows. Strings of light hang from the roof like a curtain. */
function house(g: Ctx, x: number, base: number, r: Chance) {
  const wide = 780,
    high = 400,
    x0 = x - wide / 2,
    y0 = base - high,
    wall = g.createLinearGradient(0, y0, 0, base);
  wall.addColorStop(0, '#6b4657');
  wall.addColorStop(0.55, '#a9684c');
  wall.addColorStop(1, '#e2a05c');
  g.fillStyle = wall;
  g.fillRect(x0, y0, wide, high);
  strokes(
    g,
    [x0, y0, x0 + wide, base],
    900,
    70,
    16,
    (_x, y, q) => shade(css(mixc('#7d5160', '#dc9a5c', (y - y0) / high)), 0.86 + q() * 0.3),
    { seed: 5, a: 0.35, spread: 0.2 },
  );
  // roof with small towers
  g.fillStyle = '#54384c';
  g.fillRect(x0 - 16, y0 - 14, wide + 32, 22);
  for (let i = 0; i <= 12; i++) g.fillRect(x0 - 10 + (i * (wide + 8)) / 12, y0 - 40, 12, 30);
  g.fillRect(x0 - 16, y0 - 46, wide + 32, 9);
  for (const s of [-1, 1]) dome(g, x + s * (wide / 2 - 54), y0 - 40, 46);
  dome(g, x, y0 - 46, 66);
  for (const floor of [0, 1])
    for (let i = 0; i < 7; i++) {
      if (floor && i === 3) continue;
      arch(g, x0 + 58 + (i * (wide - 116)) / 6, y0 + (floor ? 330 : 150), 56, floor ? 118 : 96, r() < 0.86);
    }
  arch(g, x, base - 14, 104, 170, true);
  // the balcony between the floors
  g.fillStyle = '#5c3c48';
  g.fillRect(x0 - 8, y0 + 178, wide + 16, 12);
  // the curtain of lights
  for (let i = 0; i <= 52; i++) {
    const X = x0 + (i * wide) / 52,
      long = 92 + 34 * Math.sin(i * 1.9) + (i % 4 === 0 ? 60 : 0);
    for (let y = 6; y < long; y += 11) {
      g.fillStyle = `rgba(255,${214 + (i % 3) * 12},${140 + (i % 4) * 20},${0.9 - (0.35 * y) / long})`;
      g.beginPath();
      g.arc(X + 1.5 * Math.sin(y), y0 + y, 2.5, 0, TAU);
      g.fill();
    }
  }
  g.save();
  g.globalCompositeOperation = 'screen';
  glowAt(g, x, base - 60, 560, '#ff9a48', 0.5);
  g.restore();
}

function dome(g: Ctx, x: number, y: number, q: number) {
  const s = curve(
    [
      [x - q, y],
      [x - q * 1.05, y - q * 0.6],
      [x - q * 0.5, y - q * 1.15],
      [x, y - q * 1.55],
      [x + q * 0.5, y - q * 1.15],
      [x + q * 1.05, y - q * 0.6],
      [x + q, y],
    ],
    true,
    0.7,
  );
  part(g, s, '#8a5560', { line: 1.5, soft: 26, dark: 0.55, rim: 6, lit: 0.6 });
  g.fillStyle = GOLD;
  g.fillRect(x - 2, y - q * 1.95, 4, q * 0.45);
}

/** An arched window or door with warm light in it. y = its foot. */
function arch(g: Ctx, x: number, y: number, wide: number, high: number, lit: boolean) {
  const shape = (more: number) => {
    const w = wide / 2 + more;
    g.beginPath();
    g.moveTo(x - w, y + more);
    g.lineTo(x - w, y - high * 0.62);
    g.quadraticCurveTo(x - w * 0.8, y - high - more, x, y - high * 1.12 - more);
    g.quadraticCurveTo(x + w * 0.8, y - high - more, x + w, y - high * 0.62);
    g.lineTo(x + w, y + more);
    g.fill();
  };
  g.fillStyle = '#4c2f3c';
  shape(7);
  const e = g.createLinearGradient(0, y - high, 0, y);
  e.addColorStop(0, lit ? '#ffcf7a' : '#4a3348');
  e.addColorStop(1, lit ? '#ffe9b4' : '#5c3e4a');
  g.fillStyle = e;
  shape(0);
  g.fillStyle = 'rgba(90,44,40,.65)';
  g.fillRect(x - 1.6, y - high * 1.05, 3.2, high * 1.05);
  g.fillRect(x - wide / 2, y - high * 0.6, wide, 3);
}

/** A striped wedding tent, light inside. */
function tent(g: Ctx, x: number, base: number, wide: number, r: Chance) {
  const w = wide / 2,
    high = 230,
    inside = g.createLinearGradient(0, base - high, 0, base);
  inside.addColorStop(0, '#d98a3c');
  inside.addColorStop(1, '#ffd993');
  g.fillStyle = inside;
  g.fillRect(x - w, base - high * 0.62, w * 2, high * 0.62);
  for (let i = 0; i < 16; i++) {
    const a = x - w * 1.08 + (i * w * 2.16) / 16,
      b = a + (w * 2.16) / 16,
      top = (X: number) => base - high * 0.66 - high * 0.62 * (1 - Math.abs(X - x) / (w * 1.08)) ** 1.35;
    g.fillStyle = i % 2 ? '#e8c06a' : '#a02a34';
    g.beginPath();
    g.moveTo(a, top(a));
    g.lineTo(b, top(b));
    g.lineTo(b, base - high * 0.58);
    g.quadraticCurveTo((a + b) / 2, base - high * 0.42, a, base - high * 0.58);
    g.fill();
  }
  g.strokeStyle = '#6a3a30';
  g.lineWidth = 5;
  for (const s of [-1, -0.34, 0.34, 1]) {
    g.beginPath();
    g.moveTo(x + s * w, base - high * 0.58);
    g.lineTo(x + s * w, base);
    g.stroke();
  }
  garland(g, hanging([x - w, base - high * 0.52], [x, base - high * 0.52], 26), 15, Math.floor(r() * 90));
  garland(g, hanging([x, base - high * 0.52], [x + w, base - high * 0.52], 26), 15, Math.floor(r() * 90));
}

/** The guests of the party. They stand in small groups and talk, and some dance left of the carpet. The carpet stays free. */
let people: Guest[] | undefined;
const guests = () =>
  (people ??= paintGuests({
    seed: 23,
    tone: '#3b2140',
    strong: 0.2,
    groups: [
      { x: -1120, y: 6, n: 3, tall: 84 },
      { x: -900, y: 26, n: 3, tall: 102 },
      { x: -745, y: 2, n: 2, tall: 80 },
      { x: -590, y: 20, n: 3, tall: 97 },
      { x: -455, y: -2, n: 2, tall: 78 },
      { x: -330, y: 8, n: 4, tall: 86, does: 'dance' },
      { x: -205, y: 30, n: 3, tall: 104, does: 'dance' },
      { x: -105, y: -3, n: 2, tall: 77 },
      { x: 118, y: 0, n: 2, tall: 79 },
      { x: 230, y: 24, n: 3, tall: 99 },
      { x: 385, y: 4, n: 3, tall: 83 },
      { x: 560, y: 22, n: 2, tall: 98 },
      { x: 760, y: 3, n: 3, tall: 82 },
      { x: 980, y: 20, n: 3, tall: 97 },
    ],
  }));

// ------------------------------------------------------------------ painted once: wall, pillars, arch
function wallSheet(): Canvas {
  const { c, g } = sheet((RIGHT - LEFT) * S, (TOP + 0.14) * S),
    r = rng(44);
  for (const s of [-1, 1]) sideWall(g, s, r);
  for (const s of [-1, 1]) ironWing(g, s);
  for (const s of [-1, 1]) pillar(g, s * PILLAR.x, r);
  board(g, -3.75, r);
  for (const x of [-2.45, 2.12, 3.42, 4.5]) flowerPot(g, x, r);
  stick(g, 3.12);
  camera(g);
  chair(g, 2.72);
  flowerArch(g, r);
  sign(g);
  return c;
}

/** The wall round the wedding ground, with glass on it. Nobody climbs over that. */
function sideWall(g: Ctx, s: number, r: Chance) {
  const a = s < 0 ? LEFT : PILLAR.x,
    b = s < 0 ? -PILLAR.x : RIGHT,
    high = 1.95,
    x0 = px(a),
    x1 = px(b),
    y0 = py(high);
  g.save();
  g.beginPath();
  g.rect(x0, y0, x1 - x0, py(-0.14) - y0);
  g.clip();
  plaster(g, [x0 - 20, y0 - 10, x1 + 20, py(-0.14)], '#d9b48a', '#8c4a3a', 0.5 * S, s < 0 ? 7 : 19);
  for (let i = 0; i < 5; i++) crack(g, lerp(x0, x1, r()), lerp(y0 + 80, py(0.4), r()), 80 + r() * 160, r() * 6, r);
  g.restore();
  // pieces of glass in the cement, they catch the light
  for (let x = x0; x < x1; x += 15 + r() * 14) {
    const h = 22 + r() * 34;
    g.fillStyle = ['rgba(150,205,190,.85)', 'rgba(110,160,120,.85)', 'rgba(190,215,225,.85)'][Math.floor(r() * 3)];
    g.fill(
      poly([
        [x, y0 - 22],
        [x + 5 + r() * 6, y0 - 22 - h],
        [x + 13, y0 - 22],
      ]).path,
    );
  }
  part(
    g,
    poly([
      [x0 - 8, y0 - 26],
      [x1 + 8, y0 - 26],
      [x1 + 8, y0 + 12],
      [x0 - 8, y0 + 12],
    ]),
    '#b98d68',
    { line: 3, soft: 14, rim: 5 },
  );
  // marigolds in bows along the wall
  for (let x = a; x < b - 0.2; x += 0.98) {
    const e = Math.min(b, x + 0.98);
    garland(g, hanging([px(x), y0 + 14], [px(e), y0 + 14], 0.24 * S), 0.075 * S, Math.round(x * 10) + 90, true);
    garland(
      g,
      [
        [px(x), y0 + 10],
        [px(x), y0 + 0.42 * S],
      ],
      0.075 * S,
      Math.round(x * 7) + 60,
    );
  }
}

/** Half of the iron gate. It stands open to the inside, so we see it narrow. */
function ironWing(g: Ctx, s: number) {
  const x0 = s * (PILLAR.x - PILLAR.half),
    x1 = s * (PILLAR.x - PILLAR.half - 0.42),
    at = (u: number, y: number): P2 => [px(lerp(x0, x1, u)), py(lerp(y, 1.2 + (y - 1.2) * 0.84, u))];
  g.lineCap = 'round';
  for (const [col, w, d] of [
    ['#0d1118', 13, 0],
    ['#3c4757', 7, -1.5],
  ] as [string, number, number][]) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    for (let i = 0; i <= 5; i++) {
      const u = i / 5,
        [a, b] = [at(u, 0.05), at(u, 1.9 + 0.16 * Math.sin(u * Math.PI))];
      g.moveTo(a[0] + d, a[1]);
      g.lineTo(b[0] + d, b[1]);
    }
    for (const y of [0.12, 0.95, 1.72]) {
      const [a, b] = [at(0, y), at(1, y)];
      g.moveTo(a[0], a[1] + d);
      g.lineTo(b[0], b[1] + d);
    }
    g.stroke();
  }
  g.fillStyle = GOLD;
  for (let i = 0; i <= 5; i++) {
    const [x, y] = at(i / 5, 1.98 + 0.16 * Math.sin((i / 5) * Math.PI));
    g.beginPath();
    g.ellipse(x, y, 8, 17, 0, 0, TAU);
    g.fill();
  }
}

/** A pillar of sandstone with carved flowers, a brass pot on top. */
function pillar(g: Ctx, x: number, r: Chance) {
  const w = PILLAR.half,
    box = (a: number, b: number, y0: number, y1: number) =>
      poly([
        [px(x - a), py(y1)],
        [px(x + a), py(y1)],
        [px(x + b), py(y0)],
        [px(x - b), py(y0)],
      ]),
    stone = '#c98f62';
  const block = (a: number, b: number, y0: number, y1: number, col = stone) =>
    part(g, box(a, b, y0, y1), col, {
      line: 3.5,
      soft: 34,
      dark: 0.6,
      rim: 8,
      lit: 0.4,
      light: [x < 0 ? 0.7 : -0.7, -0.4],
      inside: () =>
        strokes(
          g,
          [px(x - w * 1.5), py(y1), px(x + w * 1.5), py(y0)],
          ((y1 - y0) * S) / 1.4,
          60,
          11,
          (_a, _b, q) => shade(col, 0.76 + q() * 0.46),
          { seed: Math.round(y1 * 100), a: 0.5, spread: 0.25 },
        ),
    });
  block(w, w, 0.32, 2.12);
  g.strokeStyle = 'rgba(60,26,22,.5)';
  g.lineWidth = 3;
  for (const y of [0.78, 1.24, 1.68]) {
    g.beginPath();
    g.moveTo(px(x - w), py(y));
    g.lineTo(px(x + w), py(y));
    g.stroke();
  }
  block(w * 1.34, w * 1.42, -0.14, 0.14, '#b27a54');
  block(w * 1.16, w * 1.24, 0.13, 0.33, '#c08558');
  block(w * 1.42, w * 1.12, 2.1, 2.24, '#d29a68');
  block(w * 1.3, w * 1.42, 2.23, PILLAR.high + 0.02, '#b98256');
  for (const y of [0.55, 1.01, 1.46]) lotus(g, px(x), py(y), 0.15 * S);
  brassPot(g, px(x), py(PILLAR.high), 0.17 * S, r);
}

/** A carved lotus in the stone. */
function lotus(g: Ctx, x: number, y: number, q: number) {
  for (let ring = 0; ring < 2; ring++)
    for (let i = 0; i < 8; i++) {
      const a = ((i + ring * 0.5) / 8) * TAU,
        d = q * (0.55 - ring * 0.25);
      part(g, oval(x + Math.cos(a) * d, y + Math.sin(a) * d, q * 0.34, q * 0.17, a), ring ? '#dda678' : '#b97e54', {
        line: 1.8,
        soft: 8,
        dark: 0.5,
        rim: 3,
        lit: 0.45,
      });
    }
  part(g, oval(x, y, q * 0.17, q * 0.17), GOLD, { line: 1.8, soft: 6 });
}

/** The pot of good luck: brass, mango leaves, a coconut, a red cloth. (x, y) = its foot. */
function brassPot(g: Ctx, x: number, y: number, q: number, r: Chance) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.33;
    leaf(g, x + Math.cos(a) * q * 0.9, y - q * 1.66 + Math.sin(a) * q * 0.62, q * 1.0, a, css(shade('#3f6b34', 0.8 + r() * 0.5)), 0.36);
  }
  part(g, oval(x, y - q * 2.3, q * 0.42, q * 0.5), '#7a4a2a', { line: 2.5, soft: 14 });
  part(
    g,
    curve([
      [x - q * 0.42, y - q * 2.3],
      [x, y - q * 2.1],
      [x + q * 0.42, y - q * 2.3],
      [x + q * 0.34, y - q * 1.95],
      [x - q * 0.34, y - q * 1.95],
    ]),
    RED,
    { line: 2, soft: 8 },
  );
  part(
    g,
    tube(
      [
        [x, y - q * 0.1],
        [x, y - q * 0.8],
        [x, y - q * 1.5],
      ],
      [q * 0.4, q * 0.92, q * 0.44],
    ),
    '#d59a35',
    {
      line: 3,
      soft: 30,
      dark: 0.7,
      rim: 9,
      lit: 0.9,
      inside: () => {
        g.fillStyle = 'rgba(255,240,190,.75)';
        g.beginPath();
        g.ellipse(x - q * 0.42, y - q * 1.0, q * 0.1, q * 0.3, 0.4, 0, TAU);
        g.fill();
      },
    },
  );
  part(g, oval(x, y - q * 1.56, q * 0.6, q * 0.12), '#e8b850', { line: 2.5, soft: 6 });
}

/** Where the arch of flowers runs: u = 0 left, 1 right. */
const archAt = (u: number): P2 => [px(lerp(-PILLAR.x + 0.12, PILLAR.x - 0.12, u)), py(2.42 + 0.62 * Math.pow(Math.sin(u * Math.PI), 0.72))];

function flowerArch(g: Ctx, r: Chance) {
  for (let i = 0; i < 420; i++) {
    const [x, y] = archAt(r()),
      a = r() * TAU,
      d = Math.sqrt(r()) * 0.2 * S;
    leaf(
      g,
      x + Math.cos(a) * d,
      y + Math.sin(a) * d,
      34 + r() * 30,
      a + (r() - 0.5),
      css(shade(css(mixc('#28502c', '#5c8a3c', r())), 0.7 + r() * 0.4)),
      0.42,
    );
  }
  for (let i = 0; i < 640; i++) {
    const u = (i + r()) / 640,
      [x, y] = archAt(u),
      a = r() * TAU,
      d = Math.sqrt(r()) * 0.135 * S,
      size = (0.075 + r() * 0.06) * S,
      group = Math.sin(u * 34) > 0.55 ? 4 : r() < 0.16 ? 3 : Math.floor(r() * 3); // red roses stand in groups
    flower(g, x + Math.cos(a) * d, y + Math.sin(a) * d, size, group, a);
  }
}

/** The red board under the arch. */
function sign(g: Ctx) {
  const x = px(0),
    y = py(2.62),
    w = 0.8 * S,
    h = 0.17 * S;
  part(
    g,
    curve(
      [
        [x - w, y],
        [x - w * 0.9, y - h],
        [x, y - h * 1.35],
        [x + w * 0.9, y - h],
        [x + w, y],
        [x + w * 0.9, y + h],
        [x, y + h * 1.2],
        [x - w * 0.9, y + h],
      ],
      true,
      0.55,
    ),
    '#8c1f2a',
    { line: 5, soft: 26, rim: 7, lit: 0.6, ink: '#e2b04a' },
  );
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${0.235 * S}px StudioDisplay`;
  g.fillStyle = '#4a0d14';
  g.fillText('शुभ विवाह', x + 3, y + 6);
  g.fillStyle = '#ffd98a';
  g.fillText('शुभ विवाह', x, y + 2);
  g.restore();
}

/** A painted board on the wall. */
function board(g: Ctx, at: number, r: Chance) {
  const x = px(at),
    y = py(1.2),
    w = 0.62 * S,
    h = 0.27 * S;
  part(
    g,
    poly([
      [x - w, y - h],
      [x + w, y - h],
      [x + w * 1.22, y],
      [x + w, y + h],
      [x - w, y + h],
    ]),
    '#f0dcae',
    {
      line: 5,
      soft: 24,
      inside: () => {
        for (let i = 0; i < 60; i++)
          dab(g, x + (r() * 2 - 1) * w, y + (r() * 2 - 1) * h, 80, 12, 0, shade('#ecd3a0', 0.85 + r() * 0.3), 0.5, i);
      },
    },
  );
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#8c1f2a';
  g.font = `${0.17 * S}px StudioDisplay`;
  g.fillText('विवाह स्थल', x, y - 0.06 * S);
  g.font = `${0.09 * S}px StudioLabel`;
  g.fillStyle = '#3a2a4a';
  g.fillText('मेहमान इधर से आएँ', x, y + 0.13 * S);
  g.restore();
}

/** A clay pot with marigolds, at the foot of the wall. */
function flowerPot(g: Ctx, at: number, r: Chance) {
  const x = px(at),
    y = py(-0.02),
    q = 0.13 * S,
    all = flowers();
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * (0.08 + 0.84 * r());
    leaf(
      g,
      x + Math.cos(a) * q * 0.7,
      y - q * 1.7 + Math.sin(a) * q * 0.7,
      q * (0.8 + r() * 0.6),
      a,
      css(shade('#4f7d38', 0.65 + r() * 0.6)),
      0.34,
    );
  }
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * (0.02 + 0.96 * r()),
      d = q * (0.6 + r() * 1.0),
      size = 0.1 * S * (0.8 + 0.5 * r());
    g.drawImage(all[Math.floor(r() * 3)], x + Math.cos(a) * d - size / 2, y - q * 1.75 + Math.sin(a) * d - size / 2, size, size);
  }
  pot(g, x, y, q * 0.86, '#a8553a', r, { neck: 0.86, band: '#f0e2c2', line: 3 });
}

/** The long stick of the guard leans at the wall. Nobody holds it. */
function stick(g: Ctx, at: number) {
  part(
    g,
    tube(
      [
        [px(at + 0.1), py(0)],
        [px(at), py(1.5)],
      ],
      [0.022 * S, 0.018 * S],
    ),
    '#a87a48',
    { line: 3, soft: 8 },
  );
  for (const y of [0.06, 1.42])
    part(
      g,
      tube(
        [
          [px(at + 0.1 - y * 0.066), py(y)],
          [px(at + 0.1 - (y + 0.06) * 0.066), py(y + 0.06)],
        ],
        [0.026 * S, 0.026 * S],
      ),
      GOLD,
      { line: 2, soft: 4 },
    );
}

/** The camera that sees the gate all night. It looks at the empty chair too. */
function camera(g: Ctx) {
  const x = px(PILLAR.x + PILLAR.half),
    y = py(1.98);
  g.strokeStyle = '#1a1e28';
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(x, y + 26);
  g.lineTo(x + 34, y + 20);
  g.lineTo(x + 52, y);
  g.stroke();
  g.save();
  g.translate(x + 62, y - 6);
  g.rotate(0.3);
  part(
    g,
    poly([
      [-34, -19],
      [44, -19],
      [44, 17],
      [-34, 17],
    ]),
    '#e6e4dc',
    { line: 3, soft: 14 },
  );
  part(
    g,
    poly([
      [-40, -26],
      [58, -26],
      [54, -15],
      [-40, -15],
    ]),
    '#c9c8c2',
    { line: 3, soft: 8 },
  );
  part(g, oval(47, 0, 9, 15), '#141826', { line: 3, soft: 5, lit: 0.8 });
  g.restore();
}

/** The chair of the guard: red plastic, with a small radio on it. */
function chair(g: Ctx, at: number) {
  const P = (x: number, y: number): P2 => [px(at + x), py(y)],
    red = '#b23a32',
    leg = (x: number, y: number, to: number) =>
      part(g, tube([P(x, y), P(to, 0.0)], [0.03 * S, 0.024 * S]), shade(red, 0.8), { line: 3, soft: 8 });
  g.fillStyle = 'rgba(10,4,10,.45)';
  g.beginPath();
  g.ellipse(...P(0.02, 0), 0.36 * S, 0.05 * S, 0, 0, TAU);
  g.fill();
  leg(-0.2, 0.44, -0.24);
  leg(0.2, 0.44, 0.25);
  part(g, curve([P(-0.23, 0.46), P(-0.26, 0.98), P(0, 1.04), P(0.26, 0.98), P(0.23, 0.46)], true, 0.45), red, {
    line: 4,
    soft: 26,
    inside: () => {
      for (const x of [-0.12, 0, 0.12]) {
        g.fillStyle = 'rgba(40,8,14,.8)';
        g.fill(tube([P(x, 0.62), P(x * 1.1, 0.9)], [0.022 * S, 0.022 * S]).path);
      }
    },
  });
  for (const s of [-1, 1])
    part(g, tube([P(s * 0.27, 0.42), P(s * 0.29, 0.68), P(s * 0.25, 0.72)], [0.024 * S, 0.026 * S, 0.026 * S]), shade(red, 0.92), {
      line: 3,
      soft: 8,
    });
  leg(-0.25, 0.42, -0.29);
  leg(0.25, 0.42, 0.29);
  part(g, curve([P(-0.27, 0.48), P(0.27, 0.48), P(0.31, 0.4), P(-0.31, 0.4)], true, 0.4), shade(red, 1.15), { line: 4, soft: 12 });
  // the radio: handle, loudspeaker with its cloth, a window with the numbers, two knobs, the aerial
  part(g, tube([P(-0.1, 0.665), P(-0.085, 0.715), P(0.085, 0.715), P(0.1, 0.665)], [0.008 * S, 0.008 * S, 0.008 * S, 0.008 * S]), '#2a2f36', { line: 2.5, soft: 3 });
  g.strokeStyle = '#c8ccd2';
  g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(...P(0.12, 0.665));
  g.lineTo(...P(0.24, 0.95));
  g.stroke();
  part(g, oval(...P(0.24, 0.95), 5, 5), '#e8ecf0', { line: 2, soft: 2 });
  part(g, curve([P(-0.155, 0.668), P(0.155, 0.668), P(0.155, 0.482), P(-0.155, 0.482)], true, 0.12), '#7a3f24', { line: 3.2, soft: 10 });
  part(g, poly([P(-0.14, 0.655), P(0.14, 0.655), P(0.14, 0.495), P(-0.14, 0.495)]), '#d9c69a', { line: 1.6, soft: 6 });
  part(g, oval(...P(-0.063, 0.574), 0.062 * S, 0.062 * S), '#3a3330', { line: 2.4, soft: 6 });
  g.fillStyle = 'rgba(214,190,140,.85)';
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 11) g.fillRect(P(-0.063 + i * 0.015, 0)[0] - 1.4, P(0, 0.574 + j * 0.015)[1] - 1.4, 2.8, 2.8);
  part(g, poly([P(0.02, 0.64), P(0.125, 0.64), P(0.125, 0.592), P(0.02, 0.592)]), '#ffe9a8', { line: 1.8, soft: 3 });
  g.strokeStyle = '#5a3020';
  g.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.moveTo(...P(0.03 + i * 0.0125, 0.635));
    g.lineTo(...P(0.03 + i * 0.0125, i % 2 ? 0.622 : 0.612));
    g.stroke();
  }
  g.strokeStyle = '#c2352b';
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(...P(0.082, 0.638));
  g.lineTo(...P(0.082, 0.594));
  g.stroke();
  for (const x of [0.045, 0.1]) part(g, oval(...P(x, 0.54), 0.02 * S, 0.02 * S), '#4a3a34', { line: 2, soft: 3 });
}

// ------------------------------------------------------------------ painted once: the ground, and flowers before the camera
const GROUND = 330; // points for a metre

/** The road seen flat, with the red carpet, a pattern of coloured powder and lost petals. */
function road(): Canvas {
  const w = (RIGHT - LEFT) * GROUND,
    h = 640,
    c = paintGround(w, h, { base: '#7a6458', light: '#a08470', dark: '#584650', stones: 0, seed: 23 }),
    g = c.getContext('2d'),
    at = (x: number) => (x - LEFT) * GROUND,
    r = rng(31);
  // flat stones
  g.strokeStyle = 'rgba(34,20,30,.42)';
  g.lineWidth = 3;
  for (let j = 0; j < 9; j++) {
    const y = h * Math.pow(j / 9, 1.05);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
    for (let x = (j % 2) * 105; x < w; x += 210) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 4, h * Math.pow((j + 1) / 9, 1.05));
      g.stroke();
    }
  }
  // the carpet
  const [a, b] = [at(-0.92), at(0.92)];
  g.fillStyle = RED;
  g.fillRect(a, 0, b - a, h);
  strokes(g, [a, 0, b, h], 2600, 46, 7, (_x, _y, q) => shade(RED, 0.72 + q() * 0.5), { seed: 8, a: 0.5, spread: 0.4 });
  for (const [x, wide] of [
    [a, 26],
    [b - 26, 26],
  ]) {
    g.fillStyle = GOLD;
    g.fillRect(x, 0, wide, h);
    g.fillStyle = '#7a1820';
    for (let y = 8; y < h; y += 26)
      g.fill(
        poly([
          [x + 13, y],
          [x + 22, y + 9],
          [x + 13, y + 18],
          [x + 4, y + 9],
        ]).path,
      );
  }
  rangoli(g, at(-2.35), 128, 0.62 * GROUND, 0.27);
  const all = flowers();
  for (let i = 0; i < 260; i++) {
    const x = at(lerp(-3.4, 3.4, (r() + r()) / 2)),
      y = r() * h,
      q = 7 + r() * 12;
    g.save();
    g.translate(x, y);
    g.scale(1, 0.4);
    g.globalAlpha = 0.9;
    g.drawImage(all[Math.floor(r() * 5)], -q, -q, q * 2, q * 2);
    g.restore();
  }
  return c;
}

/** A pattern of coloured powder with small lamps, lying on the ground. */
function rangoli(g: Ctx, x: number, y: number, R: number, flat: number) {
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  for (const [k, n, col, second] of [
    [1, 16, '#e84c6a', '#fff2dc'],
    [0.76, 12, '#f2a72c', '#7a2a7c'],
    [0.52, 10, '#2fa29a', '#fff2dc'],
    [0.28, 8, '#f7d54a', '#d8342f'],
  ] as [number, number, string, string][]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.save();
      g.rotate(a);
      g.fillStyle = i % 2 ? col : second;
      g.beginPath();
      g.ellipse(R * k * 0.82, 0, R * 0.2, (R * k * 2.4) / n, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.fillStyle = css(shade(col, 0.8));
    g.beginPath();
    g.arc(0, 0, R * k * 0.72, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** Out of focus before the camera: flowers hang from above, leaves at the sides. */
function nearFlowers(): Canvas {
  const { c, g } = sheet(3600, 1160),
    r = rng(6);
  for (const [x0, n] of [
    [40, 7],
    [2960, 7],
  ])
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 88 + r() * 30,
        long = 190 + r() * 420;
      garland(
        g,
        [
          [x, -40],
          [x + 8, long],
        ],
        66,
        i * 13 + x0,
      );
      const all = flowers();
      g.drawImage(all[4], x - 46, long - 40, 104, 104);
    }
  const soft = sheet(1800, 580);
  soft.g.filter = 'blur(7px) brightness(.62)';
  soft.g.drawImage(c, 0, 0, 1800, 580);
  return soft.c;
}

// ------------------------------------------------------------------ drawn for every picture
/** The lawn and the carpet behind the gate, with rows of small lamps along the way. They lie at their real depth, so they slide when the camera moves. */
function wayIn(s: Stage) {
  const { g } = s,
    far = 0.2,
    y0 = s.y(0, far),
    y1 = s.y(0, WALL) + 8 * s.u,
    lawn = g.createLinearGradient(0, y0, 0, y1);
  lawn.addColorStop(0, '#8a6a3e');
  lawn.addColorStop(0.25, '#4c5636');
  lawn.addColorStop(1, '#2a3a2e');
  g.fillStyle = lawn;
  g.fillRect(0, y0, s.W, y1 - y0);
  const strip = (half: number, col: string) => {
    g.fillStyle = col;
    g.fill(
      poly([
        [s.x(-half, far), y0],
        [s.x(half, far), y0],
        [s.x(half, WALL), y1],
        [s.x(-half, WALL), y1],
      ]).path,
    );
  };
  strip(0.92, '#c08f3c');
  strip(0.85, '#7e1d27');
  strip(0.4, 'rgba(255,150,90,.13)');
  [0.26, 0.34, 0.45, 0.6].forEach((d, i) => {
    for (const side of [-1, 1]) {
      const x = s.x(side * 1.14, d),
        y = s.y(0, d),
        top = s.y(0.62, d),
        k = s.v.k * d;
      g.strokeStyle = '#2a1c1c';
      g.lineWidth = 0.035 * k;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, top);
      g.stroke();
      const burns = 0.85 + 0.15 * noise1(s.T * 7, i * 3 + side);
      g.save();
      g.globalCompositeOperation = 'screen';
      glowAt(g, x, top, 0.42 * k, WARM, 0.75 * burns);
      glowAt(g, x, y, 0.5 * k, '#ff9a48', 0.28 * burns);
      g.restore();
      g.fillStyle = '#fff0c4';
      g.beginPath();
      g.arc(x, top, 0.045 * k, 0, TAU);
      g.fill();
    }
  });
}

/** Fireworks over the house: every few seconds a new one, somewhere else in the sky. */
function fireworks(s: Stage) {
  const { g, W, u, T } = s;
  g.save();
  g.globalCompositeOperation = 'screen';
  g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const every = 3.1 + i * 0.7,
      round = Math.floor(T / every + i * 0.37),
      t = (T / every + i * 0.37 - round) * every, // seconds since this one opened
      fade = clamp(1 - t / 1.9);
    if (fade <= 0) continue;
    const seed = round * 7 + i * 31,
      x = (0.12 + 0.76 * rnd(seed)) * W - s.v.x * 26 * u,
      y = s.v.horizon - (330 + 150 * rnd(seed + 1)) * u,
      far = (1 - Math.exp(-t * 2.6)) * (105 + 60 * rnd(seed + 2)) * u,
      col = ['#ffcf6a', '#ff7a8a', '#8fd0ff', '#b8f09a'][Math.floor(rnd(seed + 3) * 4)];
    glowAt(g, x, y, far * 1.9 + 20 * u, col, 0.5 * fade);
    g.strokeStyle = col;
    for (let k = 0; k < 42; k++) {
      const a = (k / 42) * TAU,
        d = far * (0.55 + 0.45 * rnd(seed + k)),
        drop = 26 * t * t * u,
        X = x + Math.cos(a) * d,
        Y = y + Math.sin(a) * d + drop;
      g.globalAlpha = fade * (0.8 + 0.2 * Math.sin(T * 30 + k));
      g.lineWidth = 3.8 * u;
      g.beginPath();
      g.moveTo(lerp(X, x, 0.16), lerp(Y, y + drop * 0.6, 0.16));
      g.lineTo(X, Y);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  g.restore();
}

/** Big soft spots of light far behind. They go on and off slowly. */
function farLights(s: Stage) {
  const { g, W, u, T } = s;
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 26; i++) {
    const x = ((rnd(i) * 1.3 - 0.15) * W - s.v.x * 34 * u) | 0,
      y = s.v.horizon - (60 + 330 * rnd(i + 40)) * u,
      a = 0.34 * clamp(0.6 + 0.6 * Math.sin(T * (0.7 + rnd(i + 8)) + i * 2.1)),
      q = (12 + 20 * rnd(i + 20)) * u;
    glowAt(g, x, y, q, ['#ffb45e', '#ff7d6a', '#ffe2a0'][i % 3], a, 0.9);
  }
  g.restore();
}

/** Small lamps along the arch and the pillars. They run from left to right, as on every wedding gate. */
function runningLights(s: Stage) {
  const { g, T } = s,
    k = s.v.k * WALL,
    lamp = (x: number, y: number, i: number) => {
      const on = 0.35 + 0.65 * clamp(Math.sin(T * 5 - i * 0.7) * 1.6 + 0.5),
        X = s.x(x, WALL),
        Y = s.y(y, WALL);
      glowAt(g, X, Y, 0.085 * k, WARM, 0.8 * on);
      g.fillStyle = `rgba(255,246,214,${0.55 + 0.45 * on})`;
      g.beginPath();
      g.arc(X, Y, 0.013 * k, 0, TAU);
      g.fill();
    };
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i <= 34; i++) {
    const [x, y] = archAt(i / 34);
    lamp(x / S + LEFT, TOP - y / S - 0.21, i);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++) for (const e of [-1, 1]) lamp(side * PILLAR.x + e * PILLAR.half * 1.06, 0.42 + i * 0.21, i + 12);
  // small coloured lamps on a wire over the wall
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1,
      along = 0.08 + (Math.floor(i / 2) / 23) * 4.6,
      x = side * (PILLAR.x + PILLAR.half + along);
    lamp(x, 1.62 - 0.1 * Math.sin(((along % 1.15) / 1.15) * Math.PI), i);
  }
  g.restore();
}

/** Strings of flowers that hang from the arch and move in the wind. */
function flowerStrings(s: Stage) {
  s.lit(
    'strings',
    WALL,
    g => {
      const k = s.v.k * WALL;
      for (let i = 0; i < 12; i++) {
        const u = (i + 0.7) / 12.4,
          [ax, ay] = archAt(u),
          x = ax / S + LEFT,
          y = TOP - ay / S - 0.12,
          side = Math.abs(u - 0.5) * 2,
          long = 0.14 + 0.62 * side ** 1.6, // long at the sides, short in the middle: the way stays free
          sway = 0.07 * long * noise1(s.T * 0.9 + i * 0.4, 6);
        if (Math.abs(x) < 0.84) continue; // here hangs the board
        garland(g, hanging([s.x(x, WALL), s.y(y, WALL)], [s.x(x + sway, WALL), s.y(y - long, WALL)], 0, 3), 0.075 * k, i * 17, i % 2 === 0);
      }
    },
    { tone: 'wall' },
  );
}

/** Rose petals come down slowly. */
function petals(s: Stage) {
  const { g, T, W, H, u } = s;
  for (let i = 0; i < 16; i++) {
    const way = (T * (0.07 + 0.05 * rnd(i)) + rnd(i + 40)) % 1,
      x = ((rnd(i + 50) * 1.2 - 0.1) * W + (70 * Math.sin(T * 1.2 + i * 2) - s.v.x * 80) * u) % W,
      y = lerp(-30 * u, H * 0.95, way);
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin(T * 2 + i) * 1.4);
    g.scale(1, 0.35 + 0.6 * Math.abs(Math.cos(T * 2.6 + i * 1.7)));
    leaf(g, 0, 0, (9 + 8 * rnd(i)) * u, 0, ['#d8445a', '#f2a02c', '#c42f45'][i % 3], 1);
    g.restore();
  }
}

/** The lanterns on the pillars, and the small red eye of the camera. */
function lanterns(s: Stage) {
  const { g, T } = s,
    k = s.v.k * WALL;
  for (const side of [-1, 1]) {
    const x = s.x(side * PILLAR.x, WALL),
      y = s.y(1.9, WALL),
      q = 0.075 * k;
    part(
      g,
      poly([
        [x - q, y - q * 1.3],
        [x + q, y - q * 1.3],
        [x + q * 0.7, y + q * 1.3],
        [x - q * 0.7, y + q * 1.3],
      ]),
      '#ffdf9a',
      { line: Math.max(1, 0.01 * k), soft: 4, dark: 0, lit: 0, ink: '#3a2418' },
    );
    part(
      g,
      poly([
        [x - q * 1.3, y - q * 1.3],
        [x, y - q * 2.1],
        [x + q * 1.3, y - q * 1.3],
      ]),
      '#4a3020',
      { line: Math.max(1, 0.008 * k), soft: 4 },
    );
  }
  if (Math.sin(T * 4) > -0.2) {
    const x = s.x(PILLAR.x + PILLAR.half + 0.2, WALL),
      y = s.y(1.975, WALL);
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, x, y, 0.06 * k, '#ff3a2a', 1);
    g.restore();
  }
}

/** What the camera of the gate has recorded: the empty chair, and the clock that runs. A red ring is drawn round the chair. */
const cctv: Detail = {
  note: 'the recording of the gate camera: 9:05 to 9:15, the chair of the guard is empty',
  draw(s) {
    const { g, W, H, u, t, now } = s,
      k = 360 * u,
      run = clamp((t - 0.4) / 3.4); // ten minutes go by in some seconds
    s.now = { ...now, view: { ...now.view, x: 1.95, k, horizon: H * 0.5 }, actors: [], fallen: [], T: now.T }; // the clock runs fast, but people move as people do
    gate.draw(s);
    const chairAt: P2 = [s.x(2.72, WALL), s.y(0.55, WALL)],
      ring = 0.62 * s.v.k * WALL;
    s.now = now;
    g.save();
    // a cheap camera at night: hardly any colour, a little green, lines across
    g.globalCompositeOperation = 'saturation';
    g.fillStyle = 'rgba(128,128,128,.86)';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#b4d6c4';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(4,14,12,.22)';
    for (let y = 0; y < H; y += 6 * u) g.fillRect(0, y, W, 2.4 * u);
    const bar = ((t * 0.33) % 1.2) * H;
    g.fillStyle = 'rgba(210,255,235,.06)';
    g.fillRect(0, bar - 90 * u, W, 90 * u);
    // the words of the machine, on a dark strip
    g.fillStyle = 'rgba(0,8,8,.72)';
    g.fillRect(0, 0, W, 138 * u);
    const minutes = 5 + run * 10,
      two = (n: number) => String(Math.floor(n)).padStart(2, '0');
    g.font = `${54 * u}px StudioLabel`;
    g.textBaseline = 'top';
    g.fillStyle = '#eafff4';
    g.fillText('कैमरा 1 · मेन गेट', 70 * u, 54 * u);
    g.textAlign = 'right';
    g.fillText(`9:${two(minutes)}:${two((minutes % 1) * 60)}`, W - 70 * u, 54 * u);
    if (Math.sin(t * 6) > -0.3) {
      g.fillStyle = '#ff3b30';
      g.beginPath();
      g.arc(W - 330 * u, 84 * u, 13 * u, 0, TAU);
      g.fill();
    }
    // the red pencil of the detective
    const drawn = clamp((t - 1.0) / 0.7);
    if (drawn > 0) {
      g.strokeStyle = '#d8342f';
      g.lineWidth = 11 * u;
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 60 * drawn; i++) {
        const a = -1.9 + (i / 60) * TAU * 1.12,
          q = ring * (1 + 0.05 * Math.sin(i * 0.21));
        g.lineTo(chairAt[0] + Math.cos(a) * q, chairAt[1] + Math.sin(a) * q * 0.98);
      }
      g.stroke();
    }
    g.restore();
  },
};

const gate: PaintPlace = {
  name: 'मेन गेट',
  note: 'the main gate of the wedding ground at night, seen from the road: arch of marigolds, red carpet, the lit house behind, the chair of the guard, the camera',
  camera: { x: 0 },
  reach: [-6.2, 6.2],
  gloom: 0.45,
  floor: 'stone',
  sounds: [{ name: 'crowd', gain: -9 }, { name: 'crickets' }, { name: 'dhol', gain: -12 }],
  spots: {
    'gate-guard': { x: 1.05, z: 0, face: 'viewer', note: 'where the guard has to stand' },
    chair: { x: 2.7, z: -0.3, face: 'viewer', note: 'before the chair of the guard' },
    carpet: { x: 0, z: 0, face: 'viewer', note: 'in the middle, on the red carpet' },
    'before-guard': { x: -0.12, z: 0.05, face: 'right', note: 'talks to the guard' },
    board: { x: -3.6, face: 'viewer', note: 'before the painted board on the wall' },
    'out-left': { x: -7.4, face: 'right', note: 'outside of the picture on the left' },
    'out-right': { x: 7.4, face: 'left', note: 'outside of the picture on the right' },
  },
  tones: {
    night: {
      wall: ['#a89cc8', '#94809f'],
      ground: ['#b39cae', '#8a7896'],
      people: ['#f4e6de', '#cdb6b8'],
      moon: ['#ffd9b0', '#ffd9b0'],
      rim: ['#ffcf8c', '#ffcf8c'],
    },
  },
  lamps: [
    { id: 'left-lamp', at: [-PILLAR.x, 1.9, -0.7], color: WARM, power: 1.15, flicker: 0.1 },
    { id: 'right-lamp', at: [PILLAR.x, 1.9, -0.7], color: WARM, power: 1.15, flicker: 0.1 },
    { id: 'arch-lamp', at: [0, 2.7, -0.7], color: '#ffc27a', power: 0.8, flicker: 0.1 },
    { id: 'wall-left', at: [-4.1, 1.75, -0.7], color: '#ff9f5a', power: 0.7, flicker: 0.1 },
    { id: 'wall-right', at: [4.1, 1.75, -0.7], color: '#ff9f5a', power: 0.7, flicker: 0.1 },
  ],
  paint(): Record<string, Painting> {
    return {
      sky: {
        c: paintSky(2300, 1080, {
          top: '#0a1230',
          middle: '#26284f',
          low: '#8a5a5c',
          glow: '#ffc48a',
          stars: 260,
          clouds: ['#2a2a50', '#a87a72'],
        }),
        S: 1,
        x: 0,
        top: 0,
      },
      far: { c: party(2600, 800), S: 1, x: 0, top: 0 },
      wall: { c: wallSheet(), S, x: LEFT, top: TOP },
      ground: { c: road(), S: GROUND, x: LEFT, top: 0 },
      front: { c: nearFlowers(), S: 1, x: 0, top: 0 },
    };
  },
  draw(s) {
    s.sky();
    fireworks(s);
    farLights(s);
    s.land('far', { slide: 60, foot: 720, drop: 72 });
    wayIn(s);
    showGuests(s, guests(), { slide: 60, drop: 92 });
    s.fog(1, 60, 300, 12, 0.16, ['#c98a5a', '#d89a6a', '#a06a5a']);
    s.lit('wall', WALL, g => s.painting(g, 'wall', WALL));
    flowerStrings(s);
    lanterns(s);
    runningLights(s);
    s.ground('ground');
    s.people();
    s.glow(0.55);
    s.dust(30);
    petals(s);
    if (s.v.k < 340 * s.u) s.curtain('front', 1.7);
  },
  details: { cctv },
};

export const places = { gate };
