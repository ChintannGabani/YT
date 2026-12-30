// Painters for the things that places are made of: sky, trees, plaster, bricks, wood, roofs, ground. Everything is painted in the colours
// of the day with hundreds of brush strokes; the light of the night comes later (stage.ts). A place puts these painters together.
import { TAU, clamp, css, lerp, mixc, noise1, rng, shade } from '../../src/util.ts';
import type { Canvas, Ctx } from '../../src/draw.ts';
import { curve, dab, fbm2, inner, noise2, oval, part, sheet, strokes, tube, type Color, type P2 } from './kit.ts';

type Box = [number, number, number, number];
type Chance = () => number;

// ------------------------------------------------------------------ sky and far land
export interface SkyLook {
  top: string;
  middle: string;
  low: string;
  glow: string;
  moon?: { x: number; y: number; r: number } | null;
  stars?: number;
  clouds?: [string, string];
}

/** A sky with moon, stars and long clouds. */
export function paintSky(w: number, h: number, o: SkyLook): Canvas {
  const { c, g } = sheet(w, h),
    moon = o.moon ?? null,
    mx = (moon?.x ?? 0.6) * w,
    my = (moon?.y ?? 0.27) * h,
    r = rng(9);
  const colour = (x: number, y: number) => {
    const v = y / h,
      near = Math.hypot(x - mx, (y - my) * 1.1) / (w * 0.42);
    const base = v < 0.45 ? mixc(o.top, o.middle, v / 0.45) : mixc(o.middle, o.low, (v - 0.45) / 0.4);
    return moon ? mixc(base, o.glow, 0.55 * Math.pow(clamp(1 - near), 2.2)) : base;
  };
  const wind = (x: number, y: number) => 0.27 * noise2(x / 500, y / 300, 2);
  g.fillStyle = o.middle;
  g.fillRect(0, 0, w, h);
  strokes(g, [0, 0, w, h], 2600, 330, 90, (x, y, q) => shade(colour(x, y), 0.92 + q() * 0.16), {
    seed: 1,
    spread: 0.35,
    a: 0.75,
    turn: wind,
  });
  strokes(g, [0, 0, w, h * 0.9], 1500, 170, 34, (x, y, q) => shade(colour(x, y), 0.95 + q() * 0.2), {
    seed: 2,
    spread: 0.3,
    a: 0.5,
    turn: wind,
  });
  for (let i = 0; i < (o.stars ?? 170); i++) {
    const x = r() * w,
      y = r() * h * 0.5;
    if (moon && Math.hypot(x - mx, y - my) < moon.r * 3.2) continue;
    g.fillStyle = `rgba(230,240,235,${0.15 + r() * 0.6})`;
    g.beginPath();
    g.arc(x, y, 0.8 + r() * 1.7, 0, TAU);
    g.fill();
  }
  if (moon) paintMoon(g, mx, my, moon.r);
  const [dark, light] = o.clouds ?? ['#1b3646', '#d9d6ae'];
  for (const [dx, dy, long, a] of [
    [-250, 74, 620, 0.85],
    [210, -26, 420, 0.6],
    [-620, 190, 760, 0.6],
    [420, 190, 700, 0.7],
  ])
    for (let i = 0; i < 46; i++) {
      const u = r() - 0.5,
        x = mx + dx + u * long,
        y = my + dy + (r() - 0.5) * 44 * (1 - Math.abs(u) * 1.6),
        near = clamp(1 - Math.hypot(x - mx, y - my) / 520);
      dab(
        g,
        x,
        y,
        120 + r() * 130,
        14 + r() * 20,
        (r() - 0.5) * 0.12,
        mixc(dark, light, near * (0.35 + 0.55 * r())),
        a * (0.35 + 0.4 * r()),
        i,
      );
    }
  return c;
}

function paintMoon(g: Ctx, x: number, y: number, R: number) {
  const halo = g.createRadialGradient(x, y, R * 0.58, x, y, R * 5);
  halo.addColorStop(0, 'rgba(255,244,205,.75)');
  halo.addColorStop(0.25, 'rgba(220,228,190,.28)');
  halo.addColorStop(1, 'rgba(150,190,190,0)');
  g.save();
  g.globalCompositeOperation = 'screen';
  g.fillStyle = halo;
  g.fillRect(x - R * 5, y - R * 5, R * 10, R * 10);
  g.restore();
  const disc = oval(x, y, R, R);
  g.fillStyle = '#fbf3d6';
  g.fill(disc.path);
  g.save();
  g.clip(disc.path);
  strokes(
    g,
    [x - R, y - R, x + R, y + R],
    260,
    R * 0.44,
    R * 0.19,
    (a, b, q) => mixc('#fff8e0', '#cbc49f', clamp(0.35 + fbm2(a / 46, b / 46, 7) * 1.5) + q() * 0.1),
    { seed: 4, spread: 3, a: 0.7 },
  );
  inner(g, disc, 'rgba(120,130,110,.55)', R * 0.38, R * 0.19, R * 0.13);
  g.restore();
}

/** A round tree far away, only a soft shape. */
export function farTree(g: Ctx, x: number, y: number, size: number, tone: (y: number, k: number) => Color, r: Chance) {
  for (let i = 0; i < 90; i++) {
    const a = r() * TAU,
      d = Math.sqrt(r()) * size,
      X = x + Math.cos(a) * d * 1.25,
      Y = y + Math.sin(a) * d * 0.8;
    dab(g, X, Y, size * 0.45, size * 0.24, r() * 3, tone(Y, (r() - 0.6) * 0.16), 0.9, i);
  }
  g.fillStyle = css(tone(y + size, 0));
  g.fillRect(x - size * 0.06, y, size * 0.12, size * 1.6);
}

// ------------------------------------------------------------------ walls
/** Old plaster with stains, a wet foot and a darker band below. */
export function plaster(g: Ctx, [x0, y0, x1, y1]: Box, base: string, low: string, lowHigh: number, seed: number) {
  const colour = (x: number, y: number, r: Chance) => {
    const stain = clamp((fbm2(x / 210, y / 210, seed) + 0.16) * 1.6),
      v = (y - y0) / (y1 - y0),
      wet = clamp((v - 0.72) * 2.4) * 0.5,
      drip = clamp(noise1(x / 34, seed) * 1.4 - v * 2.2) * 0.45;
    const below = y > y1 - lowHigh + 10 * noise1(x / 60, seed + 3),
      c = below ? low : base,
      old = below ? mixc(low, '#2a1a16', 0.5) : mixc(base, '#6d5a45', 0.6);
    return shade(mixc(c, old, stain * 0.55 + drip + wet * 0.5), 0.88 + r() * 0.24);
  };
  g.fillStyle = base;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.fillStyle = low;
  g.fillRect(x0, y1 - lowHigh, x1 - x0, lowHigh);
  const area = (x1 - x0) * (y1 - y0);
  strokes(g, [x0, y0, x1, y1], area / 1100, 105, 38, colour, { seed, spread: 1.3, a: 0.7 });
  strokes(g, [x0, y0, x1, y1], area / 700, 46, 13, colour, { seed: seed + 1, spread: 1.8, a: 0.55 });
}

/** A crack that runs and splits. */
export function crack(g: Ctx, x: number, y: number, long: number, turn: number, r: Chance, wide = 2.4) {
  g.strokeStyle = 'rgba(35,22,18,.75)';
  let a = turn;
  for (let i = 0; i < 9; i++) {
    a += (r() - 0.5) * 1.1;
    const nx = x + (Math.cos(a) * long) / 9,
      ny = y + (Math.sin(a) * long) / 9;
    g.lineWidth = wide * (1 - i / 10);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(nx, ny);
    g.stroke();
    if (r() < 0.3 && long > 60) crack(g, nx, ny, long * 0.4, a + (r() < 0.5 ? 0.9 : -0.9), r, wide * 0.6);
    x = nx;
    y = ny;
  }
}

/** A place where the plaster fell off and the bricks look out. */
export function bareBricks(g: Ctx, cx: number, cy: number, rx: number, ry: number, r: Chance) {
  const pts = Array.from({ length: 13 }, (_, i): P2 => {
      const a = (i / 13) * TAU;
      return [cx + Math.cos(a) * rx * (0.78 + r() * 0.4), cy + Math.sin(a) * ry * (0.78 + r() * 0.4)];
    }),
    hole = curve(pts, true, 0.6);
  g.save();
  g.clip(hole.path);
  g.fillStyle = '#4a3a30';
  g.fillRect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8);
  for (let y = -ry * 1.3, row = 0; y < ry * 1.3; y += 27, row++)
    for (let x = -rx * 1.4 - (row % 2) * 34; x < rx * 1.4; x += 68) {
      g.fillStyle = css(shade('#a5573a', 0.75 + r() * 0.45));
      g.fillRect(cx + x + 2, cy + y + 2, 63, 22);
      dab(g, cx + x + 32, cy + y + 9, 60, 14, 0, shade('#c47550', 0.8 + r() * 0.4), 0.5, row);
    }
  inner(g, hole, 'rgba(15,8,10,.85)', 14, 7, 10);
  g.restore();
}

/** Old wood: boards that stand, or one beam that lies. */
export function boards(g: Ctx, x: number, y: number, w: number, h: number, n: number, col: string, r: Chance) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  if (w > h * 1.6) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < (w * h) / 260; i++)
      dab(g, x + w * r(), y + h * r(), 70 + r() * 110, 4 + r() * 6, (r() - 0.5) * 0.06, shade(col, 0.66 + r() * 0.6), 0.6, i);
    g.fillStyle = 'rgba(255,225,170,.22)';
    g.fillRect(x, y, w, 3);
    g.fillStyle = 'rgba(14,8,8,.6)';
    g.fillRect(x, y + h - 4, w, 4);
  } else
    for (let i = 0; i < n; i++) {
      const X = x + (i * w) / n,
        c = shade(col, 0.82 + r() * 0.34);
      g.fillStyle = css(c);
      g.fillRect(X, y, w / n + 1, h);
      for (let q = 0; q < h / 7; q++)
        dab(
          g,
          X + (w / n) * r(),
          y + h * r(),
          70 + r() * 110,
          4 + r() * 6,
          Math.PI / 2 + (r() - 0.5) * 0.06,
          shade(c, 0.68 + r() * 0.6),
          0.55,
          q,
        );
      g.fillStyle = 'rgba(14,8,8,.85)';
      g.fillRect(X - 1.6, y, 3.6, h);
      g.fillStyle = 'rgba(255,225,170,.12)';
      g.fillRect(X + 2.4, y, 2, h);
    }
  g.restore();
}

/** A window frame of wood round a hole, with a sill. The hole itself is cut out. */
export function windowFrame(g: Ctx, x: number, y: number, w: number, h: number, thick: number, col: string, r: Chance) {
  boards(g, x - thick, y - thick, w + 2 * thick, thick, 1, col, r);
  boards(g, x - thick, y, thick, h, 1, col, r);
  boards(g, x + w, y, thick, h, 1, col, r);
  boards(g, x - thick * 1.7, y + h, w + thick * 3.4, thick * 1.15, 1, css(shade(col, 1.2)), r);
  g.clearRect(x, y, w, h);
}

/** Roof of round clay tiles; y = its lower edge. */
export function tiles(g: Ctx, x0: number, x1: number, y: number, high: number, r: Chance, holes = 0.03) {
  const rows = 7,
    wide = 44;
  for (let j = 0; j < rows; j++) {
    const top = y - high + (j / rows) * high,
      h = (high / rows) * 1.5,
      slope = (rows - j) * 5;
    for (let x = x0 - 26 + slope; x < x1 + 26 - slope; x += wide) {
      if (r() < holes) {
        g.fillStyle = '#1a1010';
        g.fillRect(x, top, wide, h);
        continue;
      }
      const c = shade(mixc('#a8553a', '#6c3a2c', r()), 0.72 + 0.45 * r()),
        dy = (r() - 0.5) * 7;
      const tile = (grow: number, low: number, hang: number) => {
        g.beginPath();
        g.moveTo(x - grow, top + dy);
        g.lineTo(x + wide + grow, top + dy);
        g.lineTo(x + wide + grow, top + h * low + dy);
        g.quadraticCurveTo(x + wide / 2, top + h * hang + dy, x - grow, top + h * low + dy);
        g.fill();
      };
      g.fillStyle = '#1d0f10';
      tile(2, 0.86, 1.32);
      g.fillStyle = css(c);
      tile(-2, 0.8, 1.2);
      dab(g, x + wide * 0.36, top + h * 0.5 + dy, h, wide * 0.34, Math.PI / 2, shade(c, 1.35), 0.6, j);
      dab(g, x + wide * 0.82, top + h * 0.5 + dy, h, wide * 0.26, Math.PI / 2, shade(c, 0.55), 0.6, j + 1);
      if (r() < 0.16) dab(g, x + wide / 2, top + h * 0.7 + dy, 30, 14, 0, '#54663a', 0.7, 2);
    }
  }
}

/** Grass along a line. */
export function grass(g: Ctx, x0: number, x1: number, y: number, tufts: number, r: Chance, high = 60) {
  for (let i = 0; i < tufts; i++) {
    const x = lerp(x0, x1, r()),
      Y = y + r() * 20,
      blades = 4 + r() * 5;
    for (let k = 0; k < blades; k++) {
      const a = (r() - 0.5) * 1.1,
        l = high * (0.24 + r() * 0.76);
      g.strokeStyle = css(mixc('#3e5230', '#8a9a58', r()));
      g.lineWidth = 1.4 + r() * 2.4;
      g.beginPath();
      g.moveTo(x + (r() - 0.5) * 22, Y + 8);
      g.quadraticCurveTo(x + Math.sin(a) * l * 0.4, Y - l * 0.6, x + Math.sin(a) * l, Y - l);
      g.stroke();
    }
  }
}

// ------------------------------------------------------------------ ground
export interface GroundLook {
  base: string;
  light: string;
  dark: string;
  rut?: string;
  ruts?: number[];
  stones?: number;
  stone?: [string, string];
  seed?: number;
}

/** The ground seen flat: u runs along the walking line, v from the wall to the camera. */
export function paintGround(w: number, h: number, o: GroundLook): Canvas {
  const { c, g } = sheet(w, h),
    seed = o.seed ?? 61,
    r = rng(seed + 2);
  g.fillStyle = o.base;
  g.fillRect(0, 0, w, h);
  const colour = (x: number, y: number, q: Chance) => {
    const v = y / h,
      t = clamp(0.5 + fbm2(x / 330, y / 60, seed - 10) * 1.4);
    const rut = (o.ruts ?? []).reduce(
      (s, at, i) => s + Math.exp(-Math.pow((v - at + 0.03 * noise1(x / 300, 4 + i * 4)) / (0.05 + 0.02 * i), 2)),
      0,
    );
    return shade(mixc(mixc(o.light, o.dark, t), o.rut ?? o.dark, Math.min(1, rut * 0.55)), 0.85 + q() * 0.3);
  };
  strokes(g, [0, 0, w, h], (w * h) / 360, 150, 22, colour, { seed, spread: 0.12, a: 0.75 });
  strokes(g, [0, 0, w, h], (w * h) / 360, 60, 9, colour, { seed: seed + 1, spread: 0.2, a: 0.6 });
  const [s1, s2] = o.stone ?? ['#8d8577', '#5f5a55'];
  for (let i = 0; i < (o.stones ?? 330); i++) {
    const y = Math.pow(r(), 0.8) * h,
      x = r() * w,
      a = (7 + r() * 24) * (0.35 + y / h);
    part(g, oval(x, y, a, a * 0.42), shade(mixc(s1, s2, r()), 0.8 + r() * 0.4), {
      line: 2,
      soft: 9,
      dark: 0.7,
      rim: 4,
      lit: 0.35,
      light: [0.3, -0.9],
    });
  }
  return c;
}

// ------------------------------------------------------------------ trees
export interface TreePainting {
  c: Canvas;
  w: number;
  h: number;
  S: number;
  /** Hanging roots: x, y, length, thickness. */ roots: number[][];
  /** Where a rope can hang. */ branch: P2;
}

/** A big old banyan. The ground is the lower edge of the sheet, S = points for a metre. */
export function paintBanyan(S = 260): TreePainting {
  const w = 9.4 * S,
    h = 5.7 * S,
    { c, g } = sheet(w, h),
    r = rng(77),
    cx = w * 0.5,
    gy = h - 6;
  const wood = (pts: P2[], from: number, to: number, n: number) => {
    const m = pts.length,
      thick = pts.map((_, i) => lerp(from, to, i / (m - 1))),
      t = tube(pts, thick);
    g.fillStyle = '#2b2422';
    g.fill(t.path);
    g.save();
    g.clip(t.path);
    for (let i = 0; i < n; i++) {
      const u = r() * (m - 1.001),
        j = Math.floor(u),
        a = pts[j],
        b = pts[j + 1],
        q = thick[j],
        off = (r() * 2 - 1) * q,
        turn = Math.atan2(b[1] - a[1], b[0] - a[0]),
        side = -Math.sin(turn) * off;
      dab(
        g,
        lerp(a[0], b[0], u - j) - Math.sin(turn) * off,
        lerp(a[1], b[1], u - j) + Math.cos(turn) * off,
        40 + r() * 80,
        5 + r() * 10,
        turn + (r() - 0.5) * 0.25,
        mixc('#231f20', '#8f8674', clamp(0.24 + (side / q) * 0.42 + (r() - 0.5) * 0.3)),
        0.8,
        i,
      );
    }
    g.restore();
  };
  const trunk: [number, number, number, number, number][] = [
    [-0.05, -0.35, 1.5, -0.2, 0.42],
    [0.28, 0.1, 1.5, 0.35, 0.36],
    [0.02, -0.05, 1.6, 0.1, 0.5],
  ];
  for (const [a, b, up, e, f] of trunk)
    wood(
      [
        [cx + a * S * 1.6, gy],
        [cx + (a + b) * 0.7 * S, gy - 0.7 * S],
        [cx + b * S * 0.5, gy - up * S],
        [cx + e * S, gy - 2.4 * S],
      ],
      f * S,
      f * S * 0.62,
      150,
    );
  const arms: P2[][] = [
    [
      [0, 2.2],
      [-0.7, 2.8],
      [-1.7, 3.1],
      [-2.8, 3],
    ],
    [
      [0, 2.2],
      [0.6, 2.9],
      [1.6, 3.2],
      [2.9, 3.05],
    ],
    [
      [0, 2.3],
      [-0.2, 3.1],
      [-0.7, 3.9],
    ],
    [
      [0.1, 2.3],
      [0.5, 3.2],
      [0.9, 4],
    ],
  ];
  for (const p of arms)
    wood(
      p.map(([x, y]): P2 => [cx + x * S, gy - y * S]),
      0.24 * S,
      0.07 * S,
      90,
    );
  crown(g, cx, gy, S, r);
  const roots = Array.from({ length: 46 }, () => {
    const u = r() * 2 - 1,
      x = u * 2.9,
      y = 3.05 - Math.abs(u) * 0.1 + r() * 0.25,
      l = 0.7 + r() * 1.5 * (r() < 0.25 ? 1.6 : 1);
    return [cx + x * S, gy - y * S, l * S, 1.5 + r() * 4];
  });
  return { c, w, h, S, roots, branch: [cx + 1.75 * S, gy - 3.1 * S] };
}

/** The leaves of the banyan: dark balls, and thousands of single leaves that get lighter to the moon. */
function crown(g: Ctx, cx: number, gy: number, S: number, r: Chance) {
  const balls: V3s[] = [],
    groups: [number, number, number, number][] = [
      [-2.55, 3.45, 0.9, 13],
      [-1.5, 3.95, 1.05, 17],
      [0, 4.2, 1.15, 20],
      [1.5, 3.95, 1.05, 17],
      [2.65, 3.45, 0.9, 13],
      [-0.7, 3.4, 0.7, 7],
      [0.9, 3.45, 0.7, 7],
    ];
  for (const [x, y, q, n] of groups)
    for (let i = 0; i < n; i++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * q;
      balls.push([x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * 0.7, 0.26 + r() * 0.24]);
    }
  g.fillStyle = '#1a2e28';
  for (const [x, y, q] of balls) {
    g.beginPath();
    g.ellipse(cx + x * S, gy - y * S, q * S * 0.8, q * S * 0.55, 0, 0, TAU);
    g.fill();
  }
  balls.sort((a, b) => a[1] - b[1]);
  for (const [x, y, q] of balls)
    for (let i = 0; i < 260; i++) {
      const a = r() * TAU,
        d = Math.sqrt(r()) * q * 1.18,
        X = x + Math.cos(a) * d * 1.2,
        Y = y + Math.sin(a) * d * 0.85;
      const light = clamp(clamp(((Y - y) / q) * 0.6 + 0.4) * 0.65 + clamp(((X - x) / q) * 0.5 + 0.5) * 0.35 + (r() - 0.5) * 0.4),
        c = light > 0.78 ? mixc('#5f8a63', '#b9cf9a', (light - 0.78) * 3) : mixc('#12221d', '#3c5f47', light);
      leaf(g, cx + X * S, gy - Y * S, 9 + r() * 9, r() * TAU, css(c));
    }
}

type V3s = [number, number, number];

/** One leaf. */
export function leaf(g: Ctx, x: number, y: number, long: number, turn: number, col: string, wide = 0.55) {
  const a = Math.cos(turn) * long,
    b = Math.sin(turn) * long;
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x - a, y - b);
  g.quadraticCurveTo(x - b * wide, y + a * wide, x + a, y + b);
  g.quadraticCurveTo(x + b * wide, y - a * wide, x - a, y - b);
  g.fill();
}

// ------------------------------------------------------------------ things that stand about
/** A clay pot. (x, y) = the middle of its foot. */
export function pot(
  g: Ctx,
  x: number,
  y: number,
  r: number,
  col: string,
  chance: Chance,
  o: { neck?: number; band?: string; line?: number; light?: P2 } = {},
) {
  const n = o.neck ?? 0.5,
    body: P2[] = [
      [-0.42, 0],
      [-0.86, -0.42],
      [-0.98, -0.95],
      [-0.7, -1.45],
      [-n, -1.66],
      [-n * 1.02, -1.8],
      [-n * 1.28, -1.95],
      [n * 1.28, -1.95],
      [n * 1.02, -1.8],
      [n, -1.66],
      [0.7, -1.45],
      [0.98, -0.95],
      [0.86, -0.42],
      [0.42, 0],
    ];
  part(
    g,
    curve(
      body.map(([a, b]): P2 => [x + a * r, y + b * r]),
      true,
      0.8,
    ),
    col,
    {
      line: o.line ?? 3,
      soft: r * 0.55,
      dark: 0.7,
      rim: r * 0.12,
      lit: 0.4,
      light: o.light ?? [0.5, -0.5],
      inside: () => {
        for (let i = 0; i < 26; i++)
          dab(g, x + (chance() * 2 - 1) * r, y - chance() * 1.9 * r, r * 0.9, r * 0.12, 0, shade(col, 0.75 + chance() * 0.5), 0.5, i);
        if (o.band) {
          g.strokeStyle = o.band;
          g.lineWidth = r * 0.07;
          for (const v of [-1.18, -0.82]) {
            g.beginPath();
            g.moveTo(x - r * 1.05, y + v * r);
            g.quadraticCurveTo(x, y + (v + 0.16) * r, x + r * 1.05, y + v * r);
            g.stroke();
          }
          for (let i = -4; i <= 4; i++) {
            g.beginPath();
            g.arc(x + i * r * 0.21, y + (-1 + 0.13) * r, r * 0.045, 0, TAU);
            g.fillStyle = o.band;
            g.fill();
          }
        }
      },
    },
  );
  part(g, oval(x, y - 1.95 * r, n * 1.24 * r, n * 0.3 * r), '#1c1210', { line: (o.line ?? 3) * 0.7, dark: 0, lit: 0 });
}
