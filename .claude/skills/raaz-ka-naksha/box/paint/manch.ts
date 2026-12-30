// मंच, painted: the wedding stage. Red and gold cloth in folds, a ring of flowers, the chair of the bride, guests before it.
// Films can switch the light off here ("andhera") and let a gold sandal lie on the carpet ("sandal").
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, clamp, css, lerp, mixc, noise1, rnd, rng, shade } from '../../../../../engine/src/util.ts';
import { type P2, curve, ease, glowAt, oval, part, poly, sheet, strokes, tube } from '../../../../../engine/library/paint/kit.ts';
import { farTree, leaf, paintSky } from '../../../../../engine/library/paint/walls.ts';
import { drawSandal } from '../../../../../engine/library/paint/things.ts';
import type { Detail, PaintPlace, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { flower, flowers, garland, hanging } from './phool.ts';

/** The sheet with the back wall of the stage: points for a metre, and from where to where it goes. */
const S = 400,
  LEFT = -6,
  RIGHT = 6,
  TOP = 4.1,
  /** How far behind the people the cloth hangs, and where the chair stands. */ WALL = 0.8,
  CHAIR = 0.96,
  /** Where the sandal lies. */ SANDAL = 0.98;
const GOLD = '#e2b04a',
  RED = '#a01f38',
  WARM = '#ffc27a';
const px = (x: number) => (x - LEFT) * S,
  py = (y: number) => (TOP - y) * S;
type Chance = () => number;

// ------------------------------------------------------------------ painted once: the back of the stage
function backWall(): Canvas {
  const { c, g } = sheet((RIGHT - LEFT) * S, (TOP + 0.14) * S),
    r = rng(17);
  cloth(g, -4.7, 4.7, r);
  for (const s of [-1, 1]) lattice(g, s * 3.72, r);
  topBows(g);
  flowerRing(g, 0, 1.92, 1.12, r);
  for (const x of [-2.75, -2.4, -2.05, -1.7, 1.7, 2.05, 2.4, 2.75]) {
    const long = 1.0 + 0.55 * Math.abs(Math.sin(x * 2.3));
    garland(
      g,
      [
        [px(x), py(3.12)],
        [px(x), py(3.12 - long)],
      ],
      0.085 * S,
      Math.round(x * 40) + 300,
      true,
    );
    flower(g, px(x), py(3.08 - long), 0.17 * S, 4);
  }
  for (const s of [-1, 1]) pillar(g, s * 4.7, r);
  names(g);
  return c;
}

/** Heavy cloth in folds. Every fold is dark in the depth and light on its back. */
function cloth(g: Ctx, a: number, b: number, r: Chance) {
  const fold = 0.21;
  for (let x = a; x < b; x += fold) {
    const x0 = px(x),
      w = fold * S,
      dark = Math.floor((x - a) / fold) % 7 > 4 ? '#7a1a4c' : RED, // now and then a stripe in another red
      e = g.createLinearGradient(x0, 0, x0 + w, 0);
    e.addColorStop(0, css(shade(dark, 0.42)));
    e.addColorStop(0.3, css(shade(dark, 0.9)));
    e.addColorStop(0.55, css(shade(dark, 1.45)));
    e.addColorStop(0.8, css(shade(dark, 0.86)));
    e.addColorStop(1, css(shade(dark, 0.42)));
    g.fillStyle = e;
    g.fillRect(x0, py(3.6), w + 1, 3.7 * S);
  }
  strokes(g, [px(a), py(3.6), px(b), py(0)], 1500, 170, 9, (_x, _y, q) => (q() < 0.5 ? '#e0506a' : '#4a0b20'), {
    seed: 3,
    a: 0.16,
    spread: 0.05,
    turn: () => Math.PI / 2,
  });
  // small gold flowers in the cloth
  for (let i = 0; i < 520; i++) {
    const x = lerp(a, b, r()),
      y = lerp(0.1, 3.3, r());
    g.fillStyle = 'rgba(240,196,96,.5)';
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.arc(px(x) + Math.cos((k * TAU) / 4) * 5, py(y) + Math.sin((k * TAU) / 4) * 5, 3.2, 0, TAU);
      g.fill();
    }
  }
  const low = g.createLinearGradient(0, py(0.7), 0, py(0));
  low.addColorStop(0, 'rgba(30,4,16,0)');
  low.addColorStop(1, 'rgba(30,4,16,.65)');
  g.fillStyle = low;
  g.fillRect(px(a), py(0.7), (b - a) * S, 0.75 * S);
}

/** A gold screen with a cut-out pattern, light behind it. */
function lattice(g: Ctx, x: number, r: Chance) {
  const w = 0.62,
    h = 2.75,
    x0 = px(x - w),
    y0 = py(h),
    glow = g.createLinearGradient(0, y0, 0, py(0));
  glow.addColorStop(0, '#ffcf7a');
  glow.addColorStop(1, '#d9713a');
  const frame = curve(
    [
      [px(x - w), py(0)],
      [px(x - w), py(h * 0.74)],
      [px(x - w * 0.7), py(h * 0.92)],
      [px(x), py(h * 1.04)],
      [px(x + w * 0.7), py(h * 0.92)],
      [px(x + w), py(h * 0.74)],
      [px(x + w), py(0)],
    ],
    true,
    0.35,
  );
  part(g, frame, '#d9713a', {
    line: 5,
    soft: 30,
    dark: 0.35,
    ink: '#5a2a1a',
    inside: () => {
      g.fillStyle = glow;
      g.fillRect(x0, y0 - 40, w * 2 * S, h * S + 60);
      g.strokeStyle = '#8a4a1e';
      g.lineWidth = 11;
      const q = 0.31 * S;
      for (let j = 0; j < 10; j++)
        for (let i = -1; i < 5; i++) {
          const X = x0 + i * q + ((j % 2) * q) / 2,
            Y = y0 - 20 + j * q * 0.86;
          g.beginPath();
          g.arc(X, Y, q * 0.5, 0, TAU);
          g.stroke();
          g.fillStyle = '#8a4a1e';
          g.beginPath();
          g.arc(X, Y, q * 0.13 + r() * 2, 0, TAU);
          g.fill();
        }
    },
  });
  g.strokeStyle = GOLD;
  g.lineWidth = 16;
  g.stroke(frame.path);
}

/** Cream and gold cloth in bows along the upper edge, with tassels. */
function topBows(g: Ctx) {
  for (let i = 0; i < 8; i++) {
    const a = -4.7 + i * 1.175,
      b = a + 1.175,
      deep = 0.52;
    part(
      g,
      curve(
        [
          [px(a), py(3.62)],
          [px(b), py(3.62)],
          [px(b - 0.04), py(3.3)],
          [px((a + b) / 2), py(3.3 - deep * 0.72)],
          [px(a + 0.04), py(3.3)],
        ],
        true,
        0.6,
      ),
      i % 2 ? '#e9c98a' : '#f0dfb8',
      {
        line: 4,
        soft: 40,
        rim: 9,
        inside: () => {
          g.strokeStyle = 'rgba(120,70,30,.4)';
          g.lineWidth = 4;
          for (let k = 1; k < 5; k++) {
            g.beginPath();
            g.moveTo(px(a), py(3.6 - k * 0.03));
            g.quadraticCurveTo(px((a + b) / 2), py(3.6 - k * 0.19), px(b), py(3.6 - k * 0.03));
            g.stroke();
          }
        },
      },
    );
    garland(g, hanging([px(a), py(3.32)], [px(b), py(3.32)], deep * 0.62 * S), 0.07 * S, i * 21, true);
    part(
      g,
      tube(
        [
          [px(b), py(3.36)],
          [px(b), py(3.02)],
        ],
        [0.03 * S, 0.055 * S],
      ),
      GOLD,
      { line: 3, soft: 10 },
    );
  }
}

/** The big ring of flowers behind the bride. */
function flowerRing(g: Ctx, x: number, y: number, R: number, r: Chance) {
  const X = px(x),
    Y = py(y),
    q = R * S;
  part(g, oval(X, Y, q * 0.94, q * 0.94), '#f2dcae', {
    line: 5,
    soft: 70,
    dark: 0.45,
    inside: () => {
      // a lotus of gold lines
      g.strokeStyle = 'rgba(190,120,40,.7)';
      g.lineWidth = 6;
      for (const [n, long] of [
        [16, 0.82],
        [12, 0.56],
        [8, 0.32],
      ])
        for (let i = 0; i < n; i++) {
          g.save();
          g.translate(X, Y);
          g.rotate((i / n) * TAU);
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(q * 0.13, -q * long * 0.6, 0, -q * long);
          g.quadraticCurveTo(-q * 0.13, -q * long * 0.6, 0, 0);
          g.stroke();
          g.restore();
        }
    },
  });
  for (let i = 0; i < 240; i++) {
    const a = r() * TAU,
      d = q * (0.92 + r() * 0.22);
    leaf(
      g,
      X + Math.cos(a) * d,
      Y + Math.sin(a) * d,
      40 + r() * 26,
      a + (r() - 0.5),
      css(shade(css(mixc('#28502c', '#5c8a3c', r())), 0.8 + r() * 0.4)),
      0.42,
    );
  }
  for (let i = 0; i < 520; i++) {
    const a = (i / 520) * TAU,
      d = q * (0.9 + r() * 0.19),
      rose = Math.sin(a * 6) > 0.45;
    flower(
      g,
      X + Math.cos(a) * d,
      Y + Math.sin(a) * d,
      (0.08 + r() * 0.055) * S,
      rose ? 4 : r() < 0.2 ? 3 : Math.floor(r() * 3),
      r() * TAU,
    );
  }
}

function pillar(g: Ctx, x: number, r: Chance) {
  part(
    g,
    poly([
      [px(x - 0.16), py(3.7)],
      [px(x + 0.16), py(3.7)],
      [px(x + 0.16), py(0)],
      [px(x - 0.16), py(0)],
    ]),
    '#c98a3a',
    { line: 4, soft: 30, rim: 8 },
  );
  for (let i = 0; i < 46; i++) {
    const y = 0.1 + (i / 46) * 3.5,
      w = Math.sin(i * 0.62) * 0.14; // the flowers wind round the pillar
    flower(g, px(x + w), py(y), 0.13 * S, i % 6 === 0 ? 4 : Math.floor(r() * 3), i);
  }
}

/** The names of the two, over the ring. */
function names(g: Ctx) {
  const x = px(0),
    y = py(3.16);
  part(
    g,
    curve(
      [
        [x - 1.28 * S, y],
        [x - 1.1 * S, y - 0.17 * S],
        [x + 1.1 * S, y - 0.17 * S],
        [x + 1.28 * S, y],
        [x + 1.1 * S, y + 0.17 * S],
        [x - 1.1 * S, y + 0.17 * S],
      ],
      true,
      0.4,
    ),
    '#6d1230',
    { line: 6, ink: GOLD, soft: 26 },
  );
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${0.23 * S}px StudioDisplay`;
  g.fillStyle = '#ffd98a';
  g.fillText('काव्या संग आरव', x, y + 4);
  g.restore();
}

// ------------------------------------------------------------------ painted once: the chair, the carpet, the guests before the stage
/** The chair of the bride: carved gold, red velvet, wide enough for a big dress. The seat lies 0.46 m high. */
function throne(): Painting {
  const w = 2.4,
    h = 1.9,
    { c, g } = sheet(w * S, h * S),
    P = (x: number, y: number): P2 => [(x + w / 2) * S, (h - 0.06 - y) * S],
    gold = { line: 4, soft: 20, rim: 8, lit: 0.8 };
  for (const s of [-1, 1])
    part(g, tube([P(s * 0.6, 0.34), P(s * 0.68, 0.16), P(s * 0.62, 0.02)], [0.05 * S, 0.04 * S, 0.05 * S]), GOLD, gold);
  part(
    g,
    curve(
      [P(-0.72, 0.4), P(-0.82, 1.02), P(-0.6, 1.28), P(-0.3, 1.4), P(0, 1.66), P(0.3, 1.4), P(0.6, 1.28), P(0.82, 1.02), P(0.72, 0.4)],
      true,
      0.62,
    ),
    GOLD,
    gold,
  );
  const back = curve(
    [P(-0.6, 0.42), P(-0.68, 0.98), P(-0.48, 1.18), P(-0.22, 1.27), P(0, 1.42), P(0.22, 1.27), P(0.48, 1.18), P(0.68, 0.98), P(0.6, 0.42)],
    true,
    0.62,
  );
  part(g, back, '#b3203a', {
    line: 4,
    soft: 50,
    rim: 8,
    inside: () => {
      // velvet with buttons
      for (let j = 0; j < 5; j++)
        for (let i = -3; i <= 3; i++) {
          const [x, y] = P((i + (j % 2) * 0.5) * 0.2, 0.56 + j * 0.19);
          g.strokeStyle = 'rgba(70,4,20,.55)';
          g.lineWidth = 4;
          for (const d of [-1, 1]) {
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x + d * 0.03 * S, y - 0.1 * S, x + d * 0.1 * S, y - 0.19 * S);
            g.stroke();
          }
          part(g, oval(x, y, 7, 7), GOLD, { line: 1.5, soft: 3 });
        }
    },
  });
  part(g, oval(...P(0, 1.55), 0.1 * S, 0.1 * S), '#d8283c', gold);
  for (const s of [-1, 1]) {
    part(g, tube([P(s * 0.72, 0.42), P(s * 0.8, 0.7), P(s * 0.66, 0.78)], [0.05 * S, 0.06 * S, 0.07 * S]), GOLD, gold);
    part(g, oval(...P(s * 0.66, 0.78), 0.085 * S, 0.085 * S), shade(GOLD, 1.1), gold);
  }
  part(g, curve([P(-0.7, 0.5), P(0.7, 0.5), P(0.76, 0.36), P(-0.76, 0.36)], true, 0.45), '#c42a44', { line: 4, soft: 26, rim: 10 });
  part(g, poly([P(-0.76, 0.37), P(0.76, 0.37), P(0.72, 0.28), P(-0.72, 0.28)]), GOLD, gold);
  return { c, S: S * 1.08, x: -w / 2 / 1.08, top: (h - 0.06) / 1.08 };
}

const GROUND = 330; // points for a metre
/** The floor seen flat: the red carpet of the stage, its edge with flowers, then the dark lawn. */
function floor(): Canvas {
  const w = (RIGHT - LEFT) * GROUND,
    h = 700,
    edge = 0.52 * h,
    { c, g } = sheet(w, h),
    r = rng(8);
  g.fillStyle = '#9c1f30';
  g.fillRect(0, 0, w, edge);
  strokes(g, [0, 0, w, edge], 5200, 60, 8, (_x, _y, q) => shade('#a3202f', 0.66 + q() * 0.6), { seed: 4, a: 0.5, spread: 0.3 });
  // a pattern of gold in the carpet
  for (let x = 60; x < w; x += 118)
    for (const y of [edge * 0.3, edge * 0.68]) {
      g.save();
      g.translate(x + (y > edge * 0.5 ? 59 : 0), y);
      g.scale(1, 0.42);
      g.fillStyle = 'rgba(226,176,74,.55)';
      for (let i = 0; i < 6; i++) {
        g.rotate(TAU / 6);
        g.beginPath();
        g.ellipse(17, 0, 13, 6, 0, 0, TAU);
        g.fill();
      }
      g.restore();
    }
  g.fillStyle = GOLD;
  g.fillRect(0, edge - 26, w, 15);
  const lawn = g.createLinearGradient(0, edge, 0, h);
  lawn.addColorStop(0, '#1a1420');
  lawn.addColorStop(0.2, '#2c3a2c');
  lawn.addColorStop(1, '#1c2a24');
  g.fillStyle = lawn;
  g.fillRect(0, edge, w, h - edge);
  for (let i = 0; i < 520; i++) {
    const x = (i / 520) * w + r() * 8,
      q = 24 + r() * 12;
    g.save();
    g.translate(x, edge - 4 + r() * 12);
    g.scale(1, 0.55);
    flower(g, 0, 0, q * 2, i % 9 < 2 ? 4 : Math.floor(r() * 4), r() * TAU);
    g.restore();
  }
  const all = flowers();
  for (let i = 0; i < 170; i++) {
    const q = 7 + r() * 10;
    g.save();
    g.translate(lerp(w * 0.16, w * 0.84, r()), r() * edge * 0.92);
    g.scale(1, 0.4);
    g.drawImage(all[Math.floor(r() * 5)], -q, -q, q * 2, q * 2);
    g.restore();
  }
  return c;
}

/** Heads of guests who sit before the stage. We look over their shoulders, so they are dark and out of focus. */
function audience(): Canvas {
  const { c, g } = sheet(3600, 1160),
    r = rng(29);
  for (let i = 0; i < 12; i++) {
    const x = 90 + i * 312 + (r() - 0.5) * 90,
      y = 985 + r() * 70,
      q = 92 + r() * 22,
      dress = ['#3a1c3e', '#22304e', '#4a2620', '#1f3f3a', '#4c1c2c'][i % 5],
      edge = { line: 0, soft: 46, dark: 0.55, rim: 13, lit: 0.75, light: [0, -1] as P2 };
    part(
      g,
      curve(
        [
          [x - q * 1.75, 1240],
          [x - q * 1.5, y + q * 1.2],
          [x - q * 0.5, y + q * 0.72],
          [x + q * 0.5, y + q * 0.72],
          [x + q * 1.5, y + q * 1.2],
          [x + q * 1.75, 1240],
        ],
        true,
        0.6,
      ),
      dress,
      edge,
    );
    part(g, oval(x, y, q * 0.78, q * 0.92), '#1c1216', edge);
    if (i % 3 === 0) {
      part(
        g,
        curve(
          [
            [x - q * 0.95, y - q * 0.1],
            [x - q * 0.8, y - q * 0.95],
            [x, y - q * 1.32],
            [x + q * 0.8, y - q * 0.95],
            [x + q * 0.95, y - q * 0.1],
            [x, y - q * 0.36],
          ],
          true,
          0.8,
        ),
        i % 2 ? '#d0762a' : '#a8242c',
        edge,
      );
    } else if (i % 3 === 1) part(g, oval(x, y + q * 0.42, q * 0.4, q * 0.36), '#241519', edge);
  }
  const soft = sheet(1800, 580);
  soft.g.filter = 'blur(4px) brightness(.72)';
  soft.g.drawImage(c, 0, 0, 1800, 580);
  return soft.c;
}

function trees(w: number, h: number): Canvas {
  const { c, g } = sheet(w, h),
    r = rng(5);
  for (let x = -40; x < w + 80; x += 76)
    farTree(
      g,
      x + r() * 40,
      h * 0.72 - r() * 90,
      110 + r() * 80,
      (y, k) => mixc('#152038', '#46414e', clamp((y - h * 0.4) / 300) + k * 0.5),
      r,
    );
  for (let i = 0; i < 420; i++) {
    g.fillStyle = ['rgba(255,214,140,.85)', 'rgba(255,150,110,.75)', 'rgba(255,240,205,.85)'][i % 3];
    g.beginPath();
    g.arc(r() * w, h * 0.4 + r() * h * 0.4, 2 + r() * 2.8, 0, TAU);
    g.fill();
  }
  return c;
}

// ------------------------------------------------------------------ drawn for every picture
/** Many small lamps in the cloth. They glow slowly, each one in its own beat. */
function smallLamps(s: Stage) {
  const { g, T } = s,
    k = s.v.k * WALL;
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 120; i++) {
    const row = i % 12,
      x = -4.4 + row * 0.8 + 0.08 * Math.sin(i * 7),
      y = 0.35 + Math.floor(i / 12) * 0.3;
    if (Math.hypot(x, y - 1.92) < 1.3 || Math.abs(Math.abs(x) - 3.72) < 0.66) continue; // not on the ring, not on the screens
    const on = 0.3 + 0.7 * clamp(0.5 + 0.7 * Math.sin(T * 2.2 + i * 2.4));
    glowAt(g, s.x(x, WALL), s.y(y, WALL), 0.09 * k, WARM, 0.75 * on);
    g.fillStyle = `rgba(255,248,220,${on})`;
    g.beginPath();
    g.arc(s.x(x, WALL), s.y(y, WALL), 0.012 * k, 0, TAU);
    g.fill();
  }
  // lamps run round the ring of flowers
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU,
      on = 0.3 + 0.7 * clamp(Math.sin(T * 4 - i * 0.6) * 1.6 + 0.4);
    glowAt(g, s.x(Math.cos(a) * 1.3, WALL), s.y(1.92 + Math.sin(a) * 1.3, WALL), 0.09 * k, WARM, 0.85 * on);
  }
  g.restore();
}

/** Two lamps of glass that hang from above and move a little. */
function chandeliers(s: Stage) {
  const { g, T } = s,
    d = 1.04,
    k = s.v.k * d;
  for (const side of [-1, 1]) {
    const sway = 0.02 * Math.sin(T * 1.3 + side),
      x = s.x(side * 1.95 + sway, d),
      y = s.y(2.52, d),
      line = Math.max(1, 0.006 * k);
    g.strokeStyle = '#6a4a22';
    g.lineWidth = line * 1.6;
    g.beginPath();
    g.moveTo(s.x(side * 1.95, d), -10);
    g.lineTo(x, y - 0.2 * k);
    g.stroke();
    for (const [wide, drop] of [
      [0.3, 0],
      [0.2, 0.13],
    ]) {
      part(
        g,
        curve(
          [
            [x - wide * k, y + drop * k],
            [x, y + (drop - 0.07) * k],
            [x + wide * k, y + drop * k],
            [x, y + (drop + 0.05) * k],
          ],
          true,
          0.8,
        ),
        GOLD,
        { line, soft: 6, lit: 0.8 },
      );
      for (let i = -4; i <= 4; i++) {
        const X = x + (i / 4) * wide * k * 0.95,
          Y = y + (drop + 0.05 + 0.03 * Math.cos(i * 0.7)) * k;
        part(
          g,
          curve(
            [
              [X, Y - 0.025 * k],
              [X + 0.012 * k, Y + 0.02 * k],
              [X, Y + 0.05 * k],
              [X - 0.012 * k, Y + 0.02 * k],
            ],
            true,
            0.8,
          ),
          '#fff2cc',
          { line: line * 0.5, soft: 2, dark: 0.2 },
        );
      }
    }
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, x, y, 0.85 * k, WARM, 0.5 + 0.03 * noise1(T * 6, side));
    for (let i = 0; i < 5; i++) glowAt(g, x + (i - 2) * 0.11 * k, y - 0.03 * k, 0.07 * k, '#fff0c8', 0.9);
    g.restore();
  }
}

function chairShadow(s: Stage) {
  const { g } = s,
    k = s.v.k * CHAIR;
  g.save();
  g.filter = `blur(${0.03 * k}px)`;
  g.fillStyle = 'rgba(24,2,12,.6)';
  g.beginPath();
  g.ellipse(s.x(0, CHAIR), s.y(0.01, CHAIR), 0.84 * k, 0.06 * k, 0, 0, TAU);
  g.fill();
  g.restore();
}

/** The gold sandal that lies on the carpet. Now and then it shines, so the viewer finds it. */
function lostSandal(s: Stage) {
  const { g, T } = s,
    k = s.v.k,
    x = s.x(SANDAL, 1.03),
    y = s.y(0, 1.03);
  g.fillStyle = 'rgba(24,2,12,.5)';
  g.beginPath();
  g.ellipse(x + 0.16 * k, y, 0.18 * k, 0.018 * k, 0, 0, TAU);
  g.fill();
  drawSandal({ g, line: Math.max(0.8, 0.006 * k) }, [x, y], 0.32 * k, 0.04);
  const shine = Math.max(0, Math.sin(T * 3.4)) ** 4;
  g.save();
  g.globalCompositeOperation = 'screen';
  glowAt(g, x + 0.25 * k, y - 0.09 * k, 0.2 * k, '#fff0c0', 0.35 + 0.5 * shine);
  g.strokeStyle = `rgba(255,250,225,${shine})`;
  g.lineWidth = 0.008 * k;
  for (const [a, b] of [
    [1, 0],
    [0, 1],
  ]) {
    g.beginPath();
    g.moveTo(x + (0.25 - 0.12 * a) * k, y - (0.09 + 0.12 * b) * k);
    g.lineTo(x + (0.25 + 0.12 * a) * k, y - (0.09 - 0.12 * b) * k);
    g.stroke();
  }
  g.restore();
}

/** Rose petals that somebody throws. */
function petals(s: Stage) {
  const { g, T, W, H, u } = s;
  for (let i = 0; i < 18; i++) {
    const way = (T * (0.08 + 0.05 * rnd(i)) + rnd(i + 40)) % 1;
    g.save();
    g.translate(((rnd(i + 50) * 1.2 - 0.1) * W + (70 * Math.sin(T * 1.2 + i * 2) - s.v.x * 80) * u) % W, lerp(-30 * u, H * 0.95, way));
    g.rotate(Math.sin(T * 2 + i) * 1.4);
    g.scale(1, 0.35 + 0.6 * Math.abs(Math.cos(T * 2.6 + i * 1.7)));
    leaf(g, 0, 0, (9 + 8 * rnd(i)) * u, 0, ['#e8506a', '#f2a02c', '#d43a50'][i % 3], 1);
    g.restore();
  }
}

/** The power is gone: nearly black, only cold light of the night. value 1 = dark. */
function darkness(s: Stage, dark: number) {
  if (dark <= 0) return;
  const { g, W, H } = s;
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = css(mixc('#ffffff', '#0b1430', dark));
  g.fillRect(0, 0, W, H);
  g.restore();
  g.fillStyle = `rgba(4,8,22,${0.35 * dark})`;
  g.fillRect(0, 0, W, H);
}

/** The sandal from very near, on the red carpet. With "rui" somebody pulls the white cotton out of it. */
const sandal: Detail = {
  note: 'the gold sandal on the red carpet; "rui" 0 to 1: the cotton comes out of it',
  draw(s) {
    const { g, W, H, u, t, T } = s,
      out = s.is('rui'),
      e = g.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, W * 0.62);
    e.addColorStop(0, '#c22c42');
    e.addColorStop(1, '#4a0c1c');
    g.fillStyle = e;
    g.fillRect(0, 0, W, H);
    const p = s.sheet('velvet');
    g.globalAlpha = 0.8;
    g.drawImage(p.c, -30 * u - t * 9 * u, -20 * u, W * 1.08, H * 1.08);
    g.globalAlpha = 1;
    g.save();
    g.globalCompositeOperation = 'screen';
    for (let i = 0; i < 16; i++)
      glowAt(
        g,
        rnd(i) * W - t * 14 * u,
        rnd(i + 9) * H * 0.42,
        (40 + 70 * rnd(i + 3)) * u,
        ['#ffb45e', '#ff7d6a', '#ffe2a0'][i % 3],
        0.2 + 0.12 * Math.sin(T * 2 + i),
        0.9,
      );
    g.restore();
    const zoom = 1 + 0.05 * t,
      long = 930 * u * zoom,
      x = W * 0.5 - long * 0.5,
      y = H * 0.7;
    g.fillStyle = 'rgba(30,2,12,.55)';
    g.filter = `blur(${16 * u}px)`;
    g.beginPath();
    g.ellipse(W * 0.5, y + 12 * u, long * 0.52, 34 * u, 0, 0, TAU);
    g.fill();
    g.filter = 'none';
    drawSandal({ g, line: 4.5 * u }, [x, y], long, 0, ease(out, 0, 1));
    // a light runs over the gold
    const run = ((t * 0.45) % 1.6) - 0.2;
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, x + long * run, y - long * 0.2, 170 * u, '#fff0c0', 0.5);
    g.restore();
  },
};

/** Velvet: many short strokes in one direction. */
function velvet(): Canvas {
  const { c, g } = sheet(1100, 620);
  strokes(g, [0, 0, 1100, 620], 9000, 34, 5, (_x, y, q) => shade('#a82238', 0.55 + q() * 0.6 + y / 2600), {
    seed: 9,
    a: 0.5,
    spread: 0.5,
    turn: () => -0.5,
  });
  return c;
}

const manch: PaintPlace = {
  name: 'मंच',
  note: 'the wedding stage at night: red cloth, a ring of flowers, the gold chair of the bride in the middle, guests before it',
  camera: { x: 0 },
  reach: [-5.2, 5.2],
  gloom: 0.45,
  seats: true,
  floor: 'wood',
  sounds: [
    { name: 'crowd', gain: -5 },
    { name: 'dhol', gain: -9 },
  ],
  spots: {
    'bride-seat': { x: 0, z: 0, face: 'viewer', note: 'the gold chair. Act: sit' },
    'left-of-chair': { x: -1.35, z: 0.05, face: 'right', note: 'next to the chair' },
    'right-of-chair': { x: 1.35, z: 0.05, face: 'left', note: 'next to the chair' },
    'at-sandal': { x: 1.42, z: 0.05, face: 'left', note: 'next to the sandal that lies on the carpet' },
    'far-left': { x: -2.6, z: 0, face: 'right', note: 'under the left lamp' },
    'far-right': { x: 2.6, z: 0, face: 'left', note: 'under the right lamp' },
    'out-left': { x: -6.4, face: 'right', note: 'outside of the picture on the left' },
    'out-right': { x: 6.4, face: 'left', note: 'outside of the picture on the right' },
  },
  things: {
    andhera: 'the power is gone (move, value 0 to 1)',
    sandal: 'the gold sandal lies before the chair (show, hide)',
    rui: 'near picture "sandal": the cotton comes out (move, value 0 to 1)',
  },
  tones: {
    night: {
      wall: ['#c4a6b8', '#a88c98'],
      chair: ['#d8c2c4', '#c0a4a8'],
      ground: ['#c4a8ae', '#94808e'],
      people: ['#f4e6de', '#cdb6b8'],
      moon: ['#ffd9b0', '#ffd9b0'],
      rim: ['#ffcf8c', '#ffcf8c'],
    },
  },
  lamps: [
    { id: 'left-lamp', at: [-1.95, 2.45, 0], color: WARM, power: 1.05, flicker: 0.1 },
    { id: 'right-lamp', at: [1.95, 2.45, 0], color: WARM, power: 1.05, flicker: 0.1 },
    { id: 'ring-lamp', at: [0, 1.9, -0.6], color: '#ffd08a', power: 0.7, flicker: 0.1 },
  ],
  paint(): Record<string, Painting> {
    return {
      sky: {
        c: paintSky(2300, 1080, { top: '#0a1230', middle: '#26284f', low: '#7a5058', glow: '#ffc48a', stars: 240 }),
        S: 1,
        x: 0,
        top: 0,
      },
      far: { c: trees(2600, 900), S: 1, x: 0, top: 0 },
      wall: { c: backWall(), S, x: LEFT, top: TOP },
      throne: throne(),
      ground: { c: floor(), S: GROUND, x: LEFT, top: 0 },
      front: { c: audience(), S: 1, x: 0, top: 0 },
      velvet: { c: velvet(), S: 1, x: 0, top: 0 },
    };
  },
  draw(s) {
    s.sky();
    s.land('far', { slide: 40, foot: 720, drop: 90 });
    s.lit('wall', WALL, g => s.painting(g, 'wall', WALL));
    smallLamps(s);
    s.ground('ground', { from: WALL });
    chairShadow(s);
    s.lit('chair', CHAIR, g => s.painting(g, 'throne', CHAIR));
    if (s.is('sandal') > 0.5) lostSandal(s);
    s.people();
    chandeliers(s);
    s.glow(0.4);
    s.dust(30);
    petals(s);
    if (s.v.k < 340 * s.u) s.curtain('front', 1.75);
    darkness(s, s.is('andhera'));
  },
  details: { sandal },
};

export const places = { manch };
