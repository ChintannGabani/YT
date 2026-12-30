// पुरानी गली, painted: moonlit sky, a far temple, a banyan with a swing, two old houses, mud with a puddle.
// The house on the right is locked. Behind its window somebody can stand.
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, clamp, css, lerp, mixc, noise1, rng, rnd, shade } from '../../../../../engine/src/util.ts';
import { type P2, curve, inner, oval, part, poly, sheet } from '../../../../../engine/library/paint/kit.ts';
import {
  bareBricks,
  boards,
  crack,
  farTree,
  grass,
  leaf,
  paintBanyan,
  paintGround,
  paintSky,
  plaster,
  tiles,
} from '../../../../../engine/library/paint/walls.ts';
import type { PaintPlace, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { bars, khidki, windowWall } from './khidki.ts';
import { deadEyes, deadRow } from './mare-hue.ts';

const S = 400,
  LEFT = -7.2,
  RIGHT = 8.8,
  TOP = 3.75,
  WALL = 0.86,
  TREE = 0.55;
/** Here the locked house begins. */
const HOUSE = 1.45;

/** The window of the locked house: left edge, lower edge, width, height in metres. */
const WINDOW = { x: 3.62, y: 1.0, w: 0.98, h: 1.08 };
const px = (x: number) => (x - LEFT) * S,
  py = (y: number) => (TOP - y) * S;

// ------------------------------------------------------------------ painted once
/** Far away: trees, roofs and the temple with its flag pole, only as shapes in the haze. */
function farLand(w: number, h: number): { c: Canvas; flag: P2 } {
  const { c, g } = sheet(w, h),
    r = rng(21),
    base = h * 0.8,
    tx = w * 0.475,
    tone = (y: number, k = 0) => mixc('#1d3e4b', '#456e76', clamp((y - base + 200) / 260) + k);
  for (let x = -40; x < w + 80; x += 92) farTree(g, x + r() * 60, base - 34 - r() * 52, 60 + r() * 52, tone, r);
  temple(g, tx, base);
  for (const [x, wide, high, lit] of [
    [0.1, 250, 120, 0],
    [0.27, 210, 96, 1],
    [0.6, 260, 112, 0],
    [0.74, 210, 140, 0],
    [0.88, 280, 104, 0],
  ]) {
    const X = x * w,
      y = base + 30;
    g.fillStyle = css(tone(y - high, -0.05));
    g.fill(
      poly([
        [X - wide * 0.6, y - high * 0.55],
        [X - wide * 0.42, y - high],
        [X + wide * 0.42, y - high],
        [X + wide * 0.6, y - high * 0.55],
      ]).path,
    );
    g.fillStyle = css(tone(y - high * 0.4, -0.12));
    g.fillRect(X - wide * 0.46, y - high * 0.56, wide * 0.92, high);
    if (!lit) continue;
    const e = g.createRadialGradient(X, y - high * 0.3, 0, X, y - high * 0.3, 70);
    e.addColorStop(0, 'rgba(255,200,120,.55)');
    e.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = e;
    g.fillRect(X - 70, y - high * 0.3 - 70, 140, 140);
    g.fillStyle = 'rgba(255,214,140,.9)';
    g.fillRect(X - 8, y - high * 0.38, 15, 19);
  }
  return { c, flag: [tx, base - 451] };
}

function temple(g: Ctx, x: number, base: number) {
  const side: P2[] = [];
  for (let i = 0; i <= 11; i++) {
    const u = i / 11,
      w = 78 * Math.pow(1 - Math.pow(u, 1.9), 0.62) + 9,
      y = base + 10 - u * 330;
    side.push([w, y], [w - 5, y - 9]);
  }
  const tower = poly([
      ...side.map(([w, y]): P2 => [x - w, y]),
      ...side
        .slice()
        .reverse()
        .map(([w, y]): P2 => [x + w, y]),
    ]),
    up = g.createLinearGradient(0, base - 330, 0, base + 10),
    across = g.createLinearGradient(x - 80, 0, x + 80, 0);
  up.addColorStop(0, '#234755');
  up.addColorStop(1, '#335c68');
  g.fillStyle = up;
  g.fill(tower.path);
  g.save();
  g.clip(tower.path);
  across.addColorStop(0, 'rgba(6,20,30,.55)');
  across.addColorStop(0.55, 'rgba(6,20,30,.10)');
  across.addColorStop(1, 'rgba(190,210,185,.30)');
  g.fillStyle = across;
  g.fillRect(x - 100, base - 340, 200, 360);
  g.fillStyle = 'rgba(6,20,30,.28)';
  g.fillRect(x - 14, base - 320, 28, 330);
  g.beginPath();
  g.moveTo(x - 20, base + 10);
  g.lineTo(x - 20, base - 40);
  g.quadraticCurveTo(x, base - 74, x + 20, base - 40);
  g.lineTo(x + 20, base + 10);
  g.fill();
  g.restore();
  g.fillStyle = '#234755';
  g.beginPath();
  g.ellipse(x, base - 326, 24, 9, 0, 0, TAU);
  g.fill();
  const hall = curve(
    (
      [
        [-210, 10],
        [-208, -74],
        [-190, -92],
        [-168, -118],
        [-140, -150],
        [-126, -176],
        [-112, -150],
        [-84, -118],
        [-62, -90],
        [-60, 10],
      ] as P2[]
    ).map(([a, b]): P2 => [x + a, base + b]),
    true,
    0.5,
  );
  g.fillStyle = '#1f404e';
  g.fill(hall.path);
  g.fillStyle = '#122b37';
  for (const a of [-190, -152, -114]) {
    g.beginPath();
    g.moveTo(x + a, base + 10);
    g.lineTo(x + a, base - 40);
    g.quadraticCurveTo(x + a + 13, base - 62, x + a + 26, base - 40);
    g.lineTo(x + a + 26, base + 10);
    g.fill();
  }
  g.strokeStyle = '#1b3b49';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(x, base - 341);
  g.lineTo(x, base - 451);
  g.stroke();
  g.fillStyle = '#1b3b49';
  g.beginPath();
  g.ellipse(x, base - 353, 15, 11, 0, 0, TAU);
  g.fill();
}

/** Both houses and the broken wall between them. */
function houses(): Canvas {
  const { c, g } = sheet((RIGHT - LEFT) * S, (TOP + 0.12) * S),
    r = rng(33);
  for (const q of [
    { a: LEFT, b: -2.35, h: 2.55, base: '#7f9fae', low: '#3f5d74', roof: 0.72, seed: 11 },
    { a: HOUSE, b: RIGHT, h: 2.62, base: '#c4a077', low: '#7d3d2a', roof: 0.86, seed: 23 },
  ])
    oneHouse(g, q, r);
  blueHouse(g, r);
  dungCakes(g, r);
  lockedDoor(g, r);
  shutters(g, r);
  brokenWall(g, r);
  grass(g, px(LEFT), px(RIGHT), py(-0.02), 260, r);
  return c;
}

function oneHouse(g: Ctx, q: { a: number; b: number; h: number; base: string; low: string; roof: number; seed: number }, r: () => number) {
  const x0 = px(q.a),
    x1 = px(q.b),
    y0 = py(q.h),
    y1 = py(0),
    edge: P2[] = [[x0 - 10, y1 + 60]];
  for (let i = 0; i <= 10; i++) edge.push([x0 + 5 * noise1(i, q.seed), lerp(y1, y0, i / 10)]);
  for (let i = 10; i >= 0; i--) edge.push([x1 + 5 * noise1(i, q.seed + 1), lerp(y1, y0, i / 10)]);
  edge.push([x1 + 10, y1 + 60]);
  g.save();
  g.clip(poly(edge).path);
  plaster(g, [x0 - 20, y0 - 10, x1 + 20, y1 + 60], q.base, q.low, 0.56 * S, q.seed);
  g.restore();
  for (const [x, w] of [
    [x0, 80],
    [x1, -80],
  ]) {
    const e = g.createLinearGradient(x, 0, x + w, 0);
    e.addColorStop(0, 'rgba(20,12,16,.6)');
    e.addColorStop(1, 'rgba(20,12,16,0)');
    g.fillStyle = e;
    g.fillRect(Math.min(x, x + w), y0, 80, y1 - y0);
  }
  const under = g.createLinearGradient(0, y0, 0, y0 + 210);
  under.addColorStop(0, 'rgba(12,8,14,.85)');
  under.addColorStop(1, 'rgba(12,8,14,0)');
  g.fillStyle = under;
  g.fillRect(x0, y0, x1 - x0, 210);
  for (let i = 0; i < 9; i++) crack(g, lerp(x0, x1, r()), lerp(y0 + 60, y1 - 200, r()), 90 + r() * 260, r() * 6, r);
  for (let x = x0 + 30; x < x1; x += 128) {
    g.fillStyle = '#2b1a14';
    g.beginPath();
    g.ellipse(x, y0 + 12, 13, 13, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#8a6440';
    g.beginPath();
    g.ellipse(x - 2, y0 + 10, 9, 9, 0, 0, TAU);
    g.fill();
  }

  tiles(g, x0 - 60, x1 + 60, y0 + 16, q.roof * S, r);
}

function blueHouse(g: Ctx, r: () => number) {
  const x = px(-5.2),
    y = py(0);
  bareBricks(g, px(-3.2), py(0.75), 130, 80, r);
  g.fillStyle = '#2a1c1a';
  g.fillRect(x - 12, y - 1.86 * S, S + 24, 1.86 * S);
  boards(g, x, y - 1.82 * S, S, 1.82 * S, 7, '#7a5a34', r);
  g.fillStyle = 'rgba(200,215,205,.62)';
  g.font = `${0.34 * S}px StudioHand`;
  g.fillText('शुभ', x - 0.62 * S, y - 1.25 * S);
  g.fillText('लाभ', x + 1.14 * S, y - 1.25 * S);
}

/** Cow dung cakes that dry on the wall, each one with the mark of a hand. */
function dungCakes(g: Ctx, r: () => number) {
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5; i++) {
      if (r() < 0.14) continue;
      const x = px(1.74 + i * 0.255 + (r() - 0.5) * 0.04),
        y = py(0.92 + j * 0.24 + (r() - 0.5) * 0.04),
        q = 0.108 * S;
      part(g, oval(x, y, q, q * 0.94), shade('#6b5232', 0.85 + r() * 0.3), { line: 2.5, soft: 14, dark: 0.7, rim: 6, lit: 0.25 });
      g.strokeStyle = 'rgba(30,20,12,.5)';
      g.lineWidth = 5;
      for (let f = 0; f < 4; f++) {
        g.beginPath();
        g.moveTo(x - 13 + f * 9, y + 15);
        g.lineTo(x - 17 + f * 12, y - 19);
        g.stroke();
      }
    }
}

/** The door that nobody opens: boards across, a chain, a lock, dry mango leaves above. */
function lockedDoor(g: Ctx, r: () => number) {
  const x = px(5.55),
    y = py(0),
    w = 1.12 * S,
    h = 1.92 * S,
    frame = '#6e4a30';
  bareBricks(g, px(7.45), py(1.7), 170, 95, r);
  bareBricks(g, px(3.42), py(0.62), 90, 52, r);
  g.fillStyle = '#23130f';
  g.fillRect(x - 34, y - h - 34, w + 68, h + 34);
  boards(g, x - 30, y - h - 30, w + 60, 28, 1, frame, r);
  boards(g, x - 30, y - h, 28, h, 1, frame, r);
  boards(g, x + w + 2, y - h, 28, h, 1, frame, r);
  boards(g, x, y - h, w, h, 8, '#5b6b52', r);
  g.fillStyle = '#17100e';
  g.fillRect(x + w / 2 - 3, y - h, 6, h);
  for (const b of [0.25, 0.55, 0.85]) {
    g.fillStyle = '#2b2a2c';
    g.fillRect(x + 4, y - h * b, w - 8, 17);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = '#6d6c70';
      g.beginPath();
      g.arc(x + 24 + (i * (w - 48)) / 8, y - h * b + 8, 4.5, 0, TAU);
      g.fill();
    }
  }
  for (const [at, turn, col] of [
    [0.66, -0.24, '#8a6a46'],
    [0.36, 0.2, '#7c5c3c'],
  ] as [number, number, string][]) {
    g.save();
    g.translate(x + w / 2, y - h * at);
    g.rotate(turn);
    boards(g, -w * 0.66, -22, w * 1.32, 44, 1, col, r);
    g.restore();
  }
  g.strokeStyle = '#4b4d55';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(x + w * 0.33, y - h * 0.5);
  g.quadraticCurveTo(x + w * 0.5, y - h * 0.44, x + w * 0.67, y - h * 0.5);
  g.stroke();
  part(
    g,
    curve([
      [x + w / 2 - 30, y - h * 0.47],
      [x + w / 2 + 30, y - h * 0.47],
      [x + w / 2 + 34, y - h * 0.4],
      [x + w / 2, y - h * 0.375],
      [x + w / 2 - 34, y - h * 0.4],
    ]),
    '#8c7a4a',
    { line: 3, soft: 14 },
  );
  for (let i = 0; i < 15; i++) {
    const u = i / 14;
    g.save();
    g.translate(lerp(x - 20, x + w + 20, u), y - h - 22 + 26 * Math.sin(u * Math.PI));
    g.rotate((r() - 0.5) * 0.7);
    part(
      g,
      curve([
        [0, -4],
        [11, 16],
        [0, 52 + r() * 14],
        [-11, 16],
      ]),
      mixc('#6b5a2c', '#4a3a20', r()),
      { line: 1.6, soft: 8, lit: 0.2 },
    );
    g.restore();
  }
}

/** The frame of the window and its two open wings. The hole stays empty: the dark room is drawn later. */
function shutters(g: Ctx, r: () => number) {
  const x = px(WINDOW.x),
    y = py(WINDOW.y + WINDOW.h),
    w = WINDOW.w * S,
    h = WINDOW.h * S,
    wood = '#7c5236';
  boards(g, x - 26, y - 26, w + 52, 26, 1, wood, r);
  boards(g, x - 26, y, 26, h, 1, wood, r);
  boards(g, x + w, y, 26, h, 1, wood, r);
  boards(g, x - 44, y + h, w + 88, 30, 1, '#94643f', r);
  for (const side of [0, 1]) {
    const s = w * 0.47;
    g.save();
    if (side) {
      g.translate(x + w + 26, y);
      g.transform(1, 0.1, 0.02, 1, 0, 0);
    } else {
      g.translate(x - 26 - s, y + 14);
      g.transform(1, -0.12, -0.015, 1, 0, 8);
    }
    boards(g, 0, 0, s, h, 4, '#4f6f63', r);
    g.fillStyle = 'rgba(20,14,14,.75)';
    g.fillRect(0, h * 0.16, s, 12);
    g.fillRect(0, h * 0.8, s, 12);
    g.strokeStyle = '#170f0f';
    g.lineWidth = 4;
    g.strokeRect(0, 0, s, h);
    g.restore();
  }
  g.clearRect(x, y, w, h);
}

function brokenWall(g: Ctx, r: () => number) {
  const left = curve(
      (
        [
          [-2.45, -0.12],
          [-2.45, 0.98],
          [-2, 1.02],
          [-1.55, 0.86],
          [-1.35, 0.6],
          [-0.9, 0.56],
          [-0.62, 0.3],
          [-0.3, 0.24],
          [-0.12, -0.12],
        ] as P2[]
      ).map(([x, y]): P2 => [px(x), py(y)]),
      true,
      0.35,
    ),
    right = curve(
      (
        [
          [0.95, -0.12],
          [1.02, 0.36],
          [1.2, 0.7],
          [1.5, 0.82],
          [1.62, -0.12],
        ] as P2[]
      ).map(([x, y]): P2 => [px(x), py(y)]),
      true,
      0.4,
    );
  g.save();
  g.clip(left.path);
  plaster(g, [px(-2.5), py(1.1), px(0), py(-0.12)], '#8d8068', '#6b5a48', 0.2 * S, 41);
  bareBricks(g, px(-1.2), py(0.35), 150, 70, r);
  inner(g, left, 'rgba(15,10,14,.8)', 24, -12, -4);
  g.restore();
  g.save();
  g.clip(right.path);
  plaster(g, [px(0.8), py(0.9), px(1.7), py(-0.12)], '#8d8068', '#6b5a48', 0.2 * S, 43);
  inner(g, right, 'rgba(15,10,14,.8)', 24, 12, -4);
  g.restore();
}

/** Before everything and out of focus: leaves, a cart wheel, a fence, grass. */
function nearThings(): Canvas {
  const H = 1080,
    { c, g } = sheet(4200, H + 80),
    r = rng(90),
    black = '#060b10';
  const bush = (x: number, y: number, n: number, q: number) => {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * q;
      leaf(
        g,
        x + Math.cos(a) * d * 1.5,
        y + Math.sin(a) * d * 0.7,
        26 + r() * 26,
        1.1 + (r() - 0.5) * 1.5,
        r() < 0.14 ? '#1c3532' : '#070d12',
        0.5,
      );
    }
  };
  bush(260, 40, 420, 300);
  bush(900, -20, 200, 210);
  bush(2500, 0, 260, 260);
  bush(3500, 30, 420, 300);
  g.strokeStyle = '#070d12';
  for (let i = 0; i < 9; i++) {
    g.lineWidth = 4 + r() * 9;
    const x = 60 + r() * 700,
      l = 200 + r() * 330;
    g.beginPath();
    g.moveTo(x, -20);
    g.quadraticCurveTo(x + 30 * (r() - 0.5), l * 0.5, x + 24 * (r() - 0.5), l);
    g.stroke();
  }
  const cx = 1500,
    cy = H + 200,
    R = 340;
  g.fillStyle = g.strokeStyle = black;
  g.lineWidth = 42;
  g.beginPath();
  g.arc(cx, cy, R, 0, TAU);
  g.stroke();
  g.lineWidth = 26;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.1;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    g.stroke();
  }
  g.beginPath();
  g.arc(cx, cy, 62, 0, TAU);
  g.fill();
  g.fillRect(cx - 40, cy - 60, 900, 44);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.translate(1950 + i * 78, H + 140);
    g.rotate(0.05 * Math.sin(i * 3));
    g.fillRect(0, -190 - 40 * rnd(i), 26, 300);
    g.restore();
  }
  g.fillRect(1930, H + 26, 620, 22);
  for (let i = 0; i < 60; i++) {
    const x = 2900 + r() * 1200,
      l = 40 + r() * 150;
    g.lineWidth = 6 + r() * 6;
    g.beginPath();
    g.moveTo(x, H + 70);
    g.quadraticCurveTo(x + 20, H - l * 0.4, x + (r() - 0.5) * 160, H - l + 40);
    g.stroke();
  }
  const soft = sheet(2100, 580);
  soft.g.filter = 'blur(5px)';
  soft.g.drawImage(c, 0, 0, 2100, 580);
  return soft.c;
}

// ------------------------------------------------------------------ drawn for every picture
/** Bats before the moon. */
function bats(s: Stage) {
  const { g, T, u, W } = s;
  g.fillStyle = '#08131b';
  for (let i = 0; i < 6; i++) {
    const way = (T * 0.085 + i * 0.045 + 0.1 * rnd(i)) % 1.6,
      x = lerp(0.91, 0.2, way * 1.15) * W + 26 * u * Math.sin(T * 2 + i),
      y = (300 + 70 * Math.sin(T * 1.3 + i * 1.9) - i * 16) * u,
      f = Math.sin(T * 17 + i * 2),
      q = (13 + 5 * rnd(i + 9)) * u;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x - q, y - q * 1.1 * f, x - q * 2.3, y - q * 0.4 * f);
    g.quadraticCurveTo(x - q * 1.2, y + q * 0.1, x, y + q * 0.5);
    g.quadraticCurveTo(x + q * 1.2, y + q * 0.1, x + q * 2.3, y - q * 0.4 * f);
    g.quadraticCurveTo(x + q, y - q * 1.1 * f, x, y);
    g.fill();
  }
}

function flag(s: Stage, at: { x: number; y: number; s: number }) {
  const { g, T } = s,
    q = at.s,
    [fx, fy] = s.sheet('far').more!.flag as P2,
    x = at.x + fx * q,
    y = at.y + fy * q,
    w = (i: number) => 7 * q * Math.sin(T * 5 - i * 1.1);
  g.fillStyle = '#7d2f28';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x - 28 * q, y + 6 * q + w(1), x - 74 * q, y + 24 * q + w(2));
  g.quadraticCurveTo(x - 32 * q, y + 30 * q + w(1), x, y + 46 * q);
  g.fill();
}

/** The banyan with roots that move a little, and a swing that moves although nobody sits on it. */
function tree(s: Stage) {
  const p = s.sheet('tree'),
    { roots, branch } = p.more as { roots: number[][]; branch: P2 },
    k = (s.v.k * TREE) / 260,
    x0 = s.x(p.x, TREE),
    y0 = s.y(p.top, TREE),
    T = s.T;
  s.lit(
    'tree',
    TREE,
    g => {
      s.painting(g, 'tree', TREE);
      g.lineCap = 'round';
      g.strokeStyle = '#4d463d';
      for (const [x, y, l, w] of roots) {
        const a = 0.05 * noise1(T * 0.5 + x, 3);
        g.lineWidth = w * k * 1.5;
        g.beginPath();
        g.moveTo(x0 + x * k, y0 + y * k);
        g.quadraticCurveTo(x0 + (x + a * l * 0.4) * k, y0 + (y + l * 0.5) * k, x0 + (x + a * l) * k, y0 + (y + l) * k);
        g.stroke();
      }
      const l = 2.45 * s.v.k * TREE,
        u = s.v.k / 300;
      g.save();
      g.translate(x0 + branch[0] * k, y0 + branch[1] * k);
      g.rotate(0.3 * Math.sin(T * 1.9));
      g.strokeStyle = '#b7a888';
      g.lineWidth = 3.4 * u;
      for (const m of [-1, 1]) {
        g.beginPath();
        g.moveTo(m * 30 * u, 0);
        g.lineTo(m * 36 * u, l);
        g.stroke();
      }
      g.fillStyle = '#9a7a52';
      g.fillRect(-46 * u, l, 92 * u, 11 * u);
      g.restore();
    },
    { reach: 'far' },
  );
}

function wall(s: Stage) {
  const k = s.v.k * WALL,
    x = s.x(WINDOW.x, WALL),
    y = s.y(WINDOW.y + WINDOW.h, WALL),
    w = WINDOW.w * k,
    h = WINDOW.h * k;
  s.lit(
    'wall',
    WALL,
    g => {
      g.fillStyle = '#0c1016';
      g.fillRect(x, y, w, h);
      bars(g, x, y, w, h);
      s.painting(g, 'wall', WALL);
    },
    { shadow: true },
  );
}

/** Water on the ground, with the lamp in it. */
function puddle(s: Stage, at: number) {
  const lamp = s.now.lamps[0];
  if (!lamp) return;
  const { g, T } = s,
    x = s.x(at, 1.12),
    y = s.y(0, 1.13),
    w = 0.62 * s.v.k,
    edge = curve(
      Array.from({ length: 18 }, (_, i): P2 => {
        const a = (i / 18) * TAU,
          z = 0.82 + 0.3 * noise1(i * 0.9, 77);
        return [x + Math.cos(a) * w * z, y + Math.sin(a) * w * 0.115 * z];
      }),
    );
  g.save();
  g.fillStyle = 'rgba(16,34,48,.9)';
  g.fill(edge.path);
  g.clip(edge.path);
  g.globalCompositeOperation = 'screen';
  const e = g.createLinearGradient(0, y - w * 0.12, 0, y + w * 0.12);
  e.addColorStop(0, 'rgba(120,160,165,.38)');
  e.addColorStop(1, 'rgba(30,60,80,.2)');
  g.fillStyle = e;
  g.fillRect(x - w, y - w, w * 2, w * 2);
  const L = s.x(lamp.at[0]),
    near = clamp(1 - Math.abs(L - x) / (w * 1.5)) * lamp.power;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = `rgba(255,196,110,${0.5 * near})`;
    g.beginPath();
    g.ellipse(lerp(x, L, 0.7) + 9 * s.u * noise1(T * 3, i), y - w * 0.1 + i * w * 0.04, w * (0.11 - i * 0.009), 3.4 * s.u, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}

function fallingLeaves(s: Stage) {
  const { g, T, W, H, u } = s,
    lamp = s.now.lamps[0];
  for (let i = 0; i < 7; i++) {
    const way = (T * 0.13 + rnd(i + 40)) % 1,
      x = lerp(-0.05, 1.1, rnd(i + 50)) * W + (90 * Math.sin(T * 1.6 + i * 2) - s.v.x * 60 + 200) * u,
      y = lerp(-40 * u, H * 0.86, way),
      lit = lamp && lamp.power > 0.2 && Math.hypot(x - s.x(lamp.at[0]), y - s.y(lamp.at[1])) < 1.6 * s.v.k;
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin(T * 3.1 + i) * 1.3);
    g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(T * 4.3 + i * 1.7)));
    leaf(g, 0, 0, (11 + 7 * rnd(i)) * u, 0, lit ? '#8a7038' : '#1a2f33', 0.7);
    g.restore();
  }
}

const gali: PaintPlace = {
  name: 'पुरानी गली',
  note: 'the old lane at night: moon, banyan with a swing, a blue house on the left, the locked house on the right with its window',
  camera: { x: 0.6 },
  reach: [-7, 8.6],
  breath: true,
  floor: 'mud',
  sounds: ['wind-soft', 'crickets-far'],
  life: ['dog', 'owl'],
  noises: [{ name: 'swing', every: 3.3, gain: -20, at: -2.4 }],
  spots: {
    'neela-ghar': { x: -4.7, face: 'away', note: 'at the door of the blue house' },
    'ped-ke-paas': { x: -2.6, face: 'viewer', note: 'before the banyan' },
    'tooti-deewar': { x: -1.4, face: 'right', note: 'at the broken wall' },
    beech: { x: 0.4, face: 'viewer', note: 'middle of the lane, next to the puddle' },
    'khidki-ke-pehle': { x: 1.95, face: 'right', note: 'before the window, sees it' },
    'khidki-ke-paas': { x: 3.0, face: 'right', note: 'at the window' },
    'khidki-ke-andar': { x: 4.1, z: -0.9, face: 'viewer', note: 'behind the bars, only in the near picture "khidki"' },
    'band-darwaza': { x: 5.5, face: 'away', note: 'at the locked door' },
    'gali-ka-mod': { x: 7.8, face: 'left', note: 'far end on the right' },
    'bahar-baayein': { x: -8.2, face: 'right', note: 'outside of the picture on the left' },
    'bahar-daayein': { x: 9.6, face: 'left', note: 'outside of the picture on the right' },
  },
  tones: {
    night: {
      wall: ['#7299b6', '#30485f'],
      tree: ['#82aab6', '#5a8692'],
      ground: ['#4a6a82', '#364e64'],
      people: ['#587a9a', '#33485f'],
      moon: ['#8fb4cf', '#8fb4cf'],
      rim: ['#a9d6e6', '#a9d6e6'],
    },
  },
  things: {
    saaye: 'the row of the dead in the fog, far behind (show, hide; turn = they look at the viewer)',
    andhera: 'everything gets dark; only the eyes of the dead still shine (move, value 0 to 1)',
  },
  paint(): Record<string, Painting> {
    const sky = paintSky(2300, 1080, {
        top: '#07101d',
        middle: '#0f2a3d',
        low: '#3c6470',
        glow: '#a9b89c',
        moon: { x: 0.6, y: 0.27, r: 104 },
      }),
      land = farLand(2600, 900),
      banyan = paintBanyan(260);
    return {
      sky: { c: sky, S: 1, x: 0, top: 0 },
      far: { c: land.c, S: 1, x: 0, top: 0, more: { flag: land.flag } },
      tree: { c: banyan.c, S: 260, x: -3.15 - 4.7, top: 5.615, more: { roots: banyan.roots, branch: banyan.branch } },
      wall: { c: houses(), S, x: LEFT, top: TOP },
      ground: {
        c: paintGround(3600, 520, { base: '#6b5a46', light: '#8a7355', dark: '#54473b', rut: '#372f2c', ruts: [0.42, 0.74] }),
        S: 3600 / 17.5,
        x: -8,
        top: 0,
      },
      front: { c: nearThings(), S: 1, x: 0, top: 0 },
      khidki: windowWall(),
    };
  },
  draw(s) {
    s.sky();
    bats(s);
    flag(s, s.land('far', { slide: 22, foot: 720, drop: 96, shift: 60 }));
    s.fog(2, 330, 620, 14, 0.75);
    tree(s);
    s.fog(0, 170, 470, -22, 0.62);
    s.fog(2, 20, 360, 30, 0.55);
    deadRow(s, s.is('saaye'), s.is('saaye:turn'));
    wall(s);
    s.ground('ground');
    puddle(s, 0.55);
    s.people();
    s.glow();
    s.dust();
    fallingLeaves(s);
    s.fog(1, -194, 420, 46, 0.3);
    if (s.v.k < 430 * s.u) s.curtain('front', 1.75, 0.2);
    const dark = s.is('andhera');
    if (dark > 0) {
      s.g.fillStyle = `rgba(3,6,12,${0.9 * dark})`;
      s.g.fillRect(0, 0, s.W, s.H);
      deadEyes(s, dark * s.is('saaye') * s.is('saaye:turn'), x => x < s.x(HOUSE, WALL) - 8 * s.u);
    }
  },
  details: { khidki },
};

export const places = { gali };
