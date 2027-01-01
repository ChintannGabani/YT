// दुल्हन का कमरा, painted: the room in which the bride gets ready. Salmon walls with a gold pattern, a mirror with bulbs, the green cupboard with the old
// red dress on it, the bed full of gifts, a window to the lights of the party, a door that somebody knocks on.
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, clamp, css, lerp, mixc, noise1, rnd, rng, shade, smooth } from '../../../../../engine/src/util.ts';
import { type P2, curve, glowAt, oval, part, poly, sheet, strokes, tube } from '../../../../../engine/library/paint/kit.ts';
import type { PaintPlace, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { drawPhone } from '../../../../../engine/library/paint/things.ts';
import { depthOf } from '../../../../../engine/library/paint/view.ts';
import { S, WALL, bulbs, clockFace, clockHands, floorPoint, onFloor, sheetFor, swingDoor, text, type Door } from './kaam.ts';
import { flower, garland, hanging } from './phool.ts';

const LEFT = -5.6,
  RIGHT = 6.4,
  HIGH = 2.95;
const SALMON = '#cf8468',
  DADO = '#8f3f38',
  WOOD = '#7a4526',
  GOLD = '#e2b04a',
  RED = '#b3202c',
  TEAL = '#5d8a84',
  CREAM = '#f0e4cf',
  WARM = '#ffc98a';
const DOOR: Door = { a: -2.5, b: -1.55, high: 2.08, hinge: 'a' },
  WINDOW = { a: 3.25, b: 4.75, low: 1.2, high: 2.4 },
  /** The mirror: its glass. */ GLASS = { a: 1.2, b: 2.12, low: 0.96, high: 1.98 },
  TABLE = { a: 0.9, b: 2.42, high: 0.78, d: 0.875 },
  BED = { a: 3.05, b: 5.25, high: 0.5, d: 0.92 },
  CUPBOARD = { a: -1.12, b: -0.02, high: 2.0, d: 0.845 },
  CLOCK: P2 = [0.44, 2.28];
type Chance = () => number;

// ------------------------------------------------------------------ painted once: the wall with what hangs on it
function wall(): Painting {
  const w = sheetFor(LEFT, RIGHT, HIGH, 0.14),
    { g, Q, box } = w,
    r = rng(61),
    W = w.c.width;
  const e = g.createLinearGradient(0, 0, 0, Q(0, 0.9)[1]);
  e.addColorStop(0, css(shade(SALMON, 0.82)));
  e.addColorStop(0.3, SALMON);
  e.addColorStop(1, css(shade(SALMON, 0.94)));
  g.fillStyle = e;
  g.fillRect(0, 0, W, Q(0, 0.86)[1]);
  strokes(g, [0, 0, W, Q(0, 0.9)[1]], 900, 240, 60, (_x, _y, q) => shade(SALMON, 0.92 + q() * 0.15), { seed: 3, a: 0.28, spread: 0.6 });
  // gold flowers, printed by hand: no two are the same strong
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 44; i++) {
      const [x, y] = Q(LEFT + 0.14 + (i + (j % 2) * 0.5) * 0.28, 2.78 - j * 0.26);
      g.save();
      g.globalAlpha = 0.2 + 0.2 * rnd(i * 7 + j);
      g.translate(x, y);
      g.fillStyle = '#f6cf86';
      for (let n = 0; n < 5; n++) {
        g.rotate(TAU / 5);
        g.beginPath();
        g.ellipse(0, -0.026 * S, 0.01 * S, 0.018 * S, 0, 0, TAU);
        g.fill();
      }
      g.beginPath();
      g.arc(0, 0, 0.008 * S, 0, TAU);
      g.fill();
      g.restore();
    }
  // the lower part is dark red, with a painted border of lotus leaves
  const low = g.createLinearGradient(0, Q(0, 0.86)[1], 0, Q(0, 0)[1]);
  low.addColorStop(0, css(shade(DADO, 1.06)));
  low.addColorStop(1, css(shade(DADO, 0.66)));
  g.fillStyle = low;
  g.fillRect(0, Q(0, 0.86)[1], W, S);
  strokes(g, [0, Q(0, 0.86)[1], W, Q(0, 0)[1]], 500, 220, 46, (_x, _y, q) => shade(DADO, 0.86 + q() * 0.26), { seed: 5, a: 0.3, spread: 0.3 });
  g.fillStyle = CREAM;
  g.fillRect(0, Q(0, 0.97)[1], W, 0.11 * S);
  g.fillStyle = DADO;
  for (let x = LEFT; x < RIGHT; x += 0.11) {
    g.beginPath();
    g.ellipse(...Q(x, 0.915), 0.03 * S, 0.042 * S, 0, 0, TAU);
    g.fill();
  }
  g.fillStyle = css(GOLD, 0.9);
  for (const y of [0.975, 0.862]) g.fillRect(0, Q(0, y)[1], W, 0.01 * S);
  part(g, box(LEFT, 0, RIGHT, 0.11), WOOD, { line: 2.5, dark: 0.45, soft: 12, lit: 0.35 });
  part(g, box(LEFT, 2.84, RIGHT, 2.95), '#e9d3b8', { line: 2.5, dark: 0.35, soft: 10 });
  const up = g.createLinearGradient(0, Q(0, 2.84)[1], 0, Q(0, 2.45)[1]);
  up.addColorStop(0, 'rgba(60,14,26,.42)');
  up.addColorStop(1, 'rgba(60,14,26,0)');
  g.fillStyle = up;
  g.fillRect(0, Q(0, 2.84)[1], W, 0.4 * S);
  window(g, Q, box, r);
  door(g, Q, box, r);
  hands(g, Q, r);
  pictures(g, Q, box);
  calendar(g, Q, box);
  clockFace(g, Q(...CLOCK));
  return w.out();
}
type QF = (x: number, y: number) => P2;
type BoxF = (a: number, y0: number, b: number, y1: number) => ReturnType<typeof poly>;

/** Night outside: trees, the tent of the party with its lights out of focus. */
function window(g: Ctx, Q: QF, box: BoxF, r: Chance) {
  const { a, b, low, high } = WINDOW;
  part(g, box(a - 0.1, low - 0.1, b + 0.1, high + 0.1), WOOD, { line: 4, dark: 0.42, soft: 16 });
  part(g, box(a, low, b, high), '#1a2146', {
    line: 4,
    dark: 0.35,
    lit: 0,
    inside: () => {
      const [x0, y0] = Q(a, high),
        w = (b - a) * S,
        h = (high - low) * S,
        e = g.createLinearGradient(0, y0, 0, y0 + h);
      e.addColorStop(0, '#101738');
      e.addColorStop(0.6, '#33305c');
      e.addColorStop(1, '#8a5646');
      g.fillStyle = e;
      g.fillRect(x0, y0, w, h);
      g.save();
      g.filter = 'blur(5px)';
      for (let i = 0; i < 9; i++) {
        g.fillStyle = css(mixc('#0c1428', '#1f2c3c', r()));
        g.beginPath();
        g.arc(x0 + r() * w, y0 + h * (0.42 + r() * 0.16), (0.1 + r() * 0.16) * S, 0, TAU);
        g.fill();
      }
      // the red and yellow tent
      for (let i = 0; i < 7; i++) {
        g.fillStyle = i % 2 ? '#d9a33c' : '#a82a34';
        g.fill(poly([Q(a + 0.3 + i * 0.13, low + 0.42), Q(a + 0.43 + i * 0.13, low + 0.42), Q(a + 0.5 + i * 0.15, low), Q(a + 0.34 + i * 0.15, low)]).path);
      }
      g.restore();
      for (let i = 0; i < 34; i++) glowAt(g, x0 + r() * w, y0 + h * (0.5 + r() * 0.42), (0.02 + r() * 0.05) * S, ['#ffc36a', '#ff8a5a', '#ffe2a0', '#9ad0ff'][i % 4], 0.75, 0.8);
    },
  });
  for (let i = 1; i < 6; i++) part(g, box(a + (i * (b - a)) / 6 - 0.008, low, a + (i * (b - a)) / 6 + 0.008, high), '#4a3428', { line: 1.2, dark: 0.3, soft: 4, lit: 0.3 });
  part(g, box(a, (low + high) / 2 - 0.02, b, (low + high) / 2 + 0.02), '#6a3c22', { line: 2, dark: 0.3, soft: 6 });
  part(g, box(a - 0.15, low - 0.17, b + 0.15, low - 0.09), '#8a5230', { line: 3, dark: 0.4, soft: 10 });
  // curtains, tied to the sides with gold bands
  for (const s of [-1, 1]) {
    const edge = s < 0 ? a - 0.2 : b + 0.2,
      X = (u: number) => edge - s * u,
      c = curve([Q(X(-0.04), high + 0.18), Q(X(0.5), high + 0.18), Q(X(0.4), 2.0), Q(X(0.15), 1.52), Q(X(0.24), 1.1), Q(X(0.26), 0.66), Q(X(-0.08), 0.66), Q(X(-0.06), 1.4)], true, 0.5);
    part(g, c, '#a8303c', {
      line: 3,
      dark: 0.5,
      soft: 24,
      inside: () => {
        for (let i = 0; i < 8; i++) {
          g.strokeStyle = i % 2 ? 'rgba(60,6,20,.5)' : 'rgba(255,170,140,.16)';
          g.lineWidth = 6;
          g.stroke(curve([Q(X(0.0 + i * 0.065), high + 0.18), Q(X(0.0 + i * 0.05), 2.0), Q(X(0.01 + i * 0.018), 1.52), Q(X(-0.02 + i * 0.034), 1.0), Q(X(-0.04 + i * 0.04), 0.66)], false).path);
        }
        g.fillStyle = GOLD;
        g.fillRect(...Q(Math.min(X(-0.2), X(0.5)), 0.74), 0.7 * S, 0.035 * S);
      },
    });
    part(g, tube([Q(X(-0.07), 1.56), Q(X(0.05), 1.5), Q(X(0.17), 1.55)], [0.022 * S, 0.026 * S, 0.02 * S], 4), GOLD, { line: 2, dark: 0.35, soft: 6 });
  }
  part(g, tube([Q(a - 0.36, high + 0.2), Q(b + 0.36, high + 0.2)], [0.018 * S, 0.018 * S], 3), '#c9963a', { line: 2, dark: 0.4, soft: 6 });
  for (const x of [a - 0.38, b + 0.38]) part(g, oval(...Q(x, high + 0.2), 0.036 * S, 0.036 * S), GOLD, { line: 2, dark: 0.4, soft: 6 });
}

/** A wooden door with four fields. It is painted shut; swingDoor opens it. Over it mango leaves and marigolds. */
function door(g: Ctx, Q: QF, box: BoxF, r: Chance) {
  const { a, b, high } = DOOR,
    w = b - a;
  part(g, box(a - 0.12, 0, b + 0.12, high + 0.12), css(shade(WOOD, 0.82)), { line: 4, dark: 0.45, soft: 14 });
  part(g, box(a, 0, b, high), WOOD, {
    line: 3,
    dark: 0.42,
    soft: 22,
    inside: () => {
      for (let i = 0; i < 60; i++) {
        g.strokeStyle = `rgba(${r() > 0.5 ? '40,16,8' : '190,120,70'},${0.1 + r() * 0.16})`;
        g.lineWidth = 1 + r() * 2.4;
        const x = a + r() * w,
          y = r() * high;
        g.stroke(curve([Q(x, y), Q(x + 0.008, y + 0.24), Q(x - 0.006, y + 0.5)], false).path);
      }
    },
  });
  for (const [x0, x1] of [[a + 0.1, a + w / 2 - 0.045], [a + w / 2 + 0.045, b - 0.1]])
    for (const [y0, y1] of [[0.18, 0.86], [1.02, 1.92]]) {
      part(g, box(x0, y0, x1, y1), css(shade(WOOD, 0.8)), { line: 2.5, dark: 0.5, soft: 10, lit: 0.2 });
      part(g, box(x0 + 0.045, y0 + 0.045, x1 - 0.045, y1 - 0.045), css(shade(WOOD, 1.12)), { line: 2, dark: 0.34, soft: 12, lit: 0.4 });
    }
  // brass: a long bolt and a ring
  part(g, box(b - 0.075, 0.96, b - 0.04, 1.3), '#c9963a', { line: 2, dark: 0.4, soft: 6, lit: 0.7 });
  part(g, oval(...Q(b - 0.058, 1.05), 0.03 * S, 0.03 * S), '#e6c06a', { line: 2, dark: 0.4, soft: 6, lit: 0.8 });
  // mango leaves on a string
  for (let i = 0; i < 15; i++) {
    const [x, y] = Q(lerp(a - 0.14, b + 0.14, i / 14), high + 0.1 - 0.03 * Math.sin((i / 14) * Math.PI));
    g.save();
    g.translate(x, y);
    g.rotate((rnd(i) - 0.5) * 0.3);
    part(g, curve([[0, 0], [0.026 * S, 0.055 * S], [0, 0.17 * S], [-0.026 * S, 0.055 * S]], true, 0.9), ['#3f7a3a', '#55913f', '#336b3a'][i % 3], { line: 1.6, dark: 0.4, soft: 6, lit: 0.4 });
    g.restore();
  }
  garland(g, hanging(Q(a - 0.16, high + 0.13), Q(b + 0.16, high + 0.13), 0.03 * S), 0.066 * S, 3, true);
}

/** Yellow hands of turmeric on the wall beside the door: the women of the house leave them on the day of the wedding. */
function hands(g: Ctx, Q: QF, r: Chance) {
  for (const [x, y, turn, q, a] of [[-2.86, 1.62, -0.12, 1, 0.8], [-2.92, 1.34, 0.1, 0.86, 0.66], [-1.28, 1.86, 0.08, 0.95, 0.74]] as const) {
    g.save();
    g.translate(...Q(x, y));
    g.rotate(turn);
    g.scale(q * S, q * S);
    g.globalAlpha = a;
    g.fillStyle = '#eab63a';
    g.beginPath();
    g.ellipse(0, 0.02, 0.042, 0.048, 0, 0, TAU);
    g.fill();
    for (const [fx, fy, l, t] of [[-0.032, -0.05, 0.036, -0.16], [-0.011, -0.066, 0.042, -0.05], [0.012, -0.064, 0.04, 0.06], [0.033, -0.048, 0.032, 0.18], [-0.056, 0.008, 0.032, -0.95]]) {
      g.beginPath();
      g.ellipse(fx, fy, 0.0095, l, t, 0, TAU);
      g.fill();
    }
    g.globalCompositeOperation = 'destination-out';
    g.restore();
    // the paint did not reach every line of the palm
    for (let i = 0; i < 14; i++) {
      g.fillStyle = css(SALMON, 0.5);
      g.beginPath();
      g.arc(...Q(x + (r() - 0.5) * 0.08, y + (r() - 0.5) * 0.1), 1.5 + r() * 2.5, 0, TAU);
      g.fill();
    }
  }
}

/** Two photos of the family in frames. The upper one is the grandmother, who lives. */
function pictures(g: Ctx, Q: QF, box: BoxF) {
  const face = (x: number, y: number, q: number, skin: string, hair: string, cloth: string, bun = false) => {
    if (bun) part(g, oval(...Q(x + 0.045 * q, y + 0.02 * q), 0.03 * q * S, 0.03 * q * S), hair, { line: 1.2, dark: 0.3, soft: 4, lit: 0 });
    part(g, curve([Q(x - 0.1 * q, y - 0.17 * q), Q(x - 0.07 * q, y - 0.075 * q), Q(x, y - 0.06 * q), Q(x + 0.07 * q, y - 0.075 * q), Q(x + 0.1 * q, y - 0.17 * q)], true, 0.5), cloth, { line: 1.4, dark: 0.35, soft: 5, lit: 0.2 });
    part(g, oval(...Q(x, y), 0.043 * q * S, 0.054 * q * S), skin, { line: 1.4, dark: 0.35, soft: 5, lit: 0.2 });
    part(g, curve([Q(x - 0.046 * q, y - 0.004 * q), Q(x - 0.047 * q, y + 0.04 * q), Q(x, y + 0.064 * q), Q(x + 0.047 * q, y + 0.04 * q), Q(x + 0.046 * q, y - 0.004 * q), Q(x + 0.02 * q, y + 0.03 * q), Q(x - 0.02 * q, y + 0.032 * q)], true, 0.6), hair, { line: 1.2, dark: 0.3, soft: 4, lit: 0.1 });
    // eyes, brows and a small smile: enough for a photo on a wall
    for (const s of [-1, 1]) {
      g.fillStyle = '#241612';
      g.fill(oval(...Q(x + s * 0.0165 * q, y - 0.001 * q), 0.0036 * q * S, 0.0044 * q * S).path);
      g.strokeStyle = css(shade(hair, 0.6));
      g.lineWidth = 0.0032 * q * S;
      g.stroke(curve([Q(x + s * 0.008 * q, y + 0.0105 * q), Q(x + s * 0.017 * q, y + 0.0135 * q), Q(x + s * 0.026 * q, y + 0.01 * q)], false).path);
    }
    g.strokeStyle = '#7a3026';
    g.lineWidth = 0.0035 * q * S;
    g.stroke(curve([Q(x - 0.013 * q, y - 0.025 * q), Q(x, y - 0.0305 * q), Q(x + 0.013 * q, y - 0.025 * q)], false).path);
    g.strokeStyle = 'rgba(70,26,20,.7)';
    g.lineWidth = 0.0024 * q * S;
    g.stroke(curve([Q(x + 0.001 * q, y - 0.002 * q), Q(x + 0.005 * q, y - 0.0145 * q), Q(x - 0.001 * q, y - 0.016 * q)], false).path);
  };
  const frame = (x: number, y: number, w: number, h: number, back: string, turn: number, inside: () => void) => {
    g.save();
    g.translate(...Q(x, y));
    g.rotate(turn);
    g.translate(-Q(x, y)[0], -Q(x, y)[1]);
    part(g, box(x - w / 2, y - h / 2, x + w / 2, y + h / 2), '#a8742c', { line: 3, dark: 0.45, soft: 9, lit: 0.7 });
    part(g, box(x - w / 2 + 0.03, y - h / 2 + 0.03, x + w / 2 - 0.03, y + h / 2 - 0.03), back, { line: 2, dark: 0.3, soft: 8, lit: 0.1, inside });
    g.restore();
  };
  frame(0.44, 1.78, 0.34, 0.42, '#c9b48c', -0.012, () => face(0.44, 1.81, 1.35, '#b57f54', '#d8d2ca', '#8a3540', true));
  frame(0.44, 1.3, 0.4, 0.28, '#9fb0a0', 0.02, () => {
    face(0.35, 1.31, 0.72, '#c98d5e', '#3a2a26', '#7a3f8a', true);
    face(0.52, 1.315, 0.74, '#b8794c', '#2a201e', '#e6dcc4');
    face(0.44, 1.265, 0.58, '#d09868', '#2a1d1a', '#d8a62a');
  });
  // no flowers on the grandmother: a garland on a photo says that somebody is dead
}

function calendar(g: Ctx, Q: QF, box: BoxF) {
  const x = -3.5,
    y = 1.75;
  part(g, box(x - 0.17, y - 0.28, x + 0.17, y + 0.26), '#fbf6ea', { line: 2.2, dark: 0.2, soft: 8 });
  part(g, box(x - 0.15, y + 0.02, x + 0.15, y + 0.24), '#d9863a', { line: 1.4, dark: 0.3, soft: 8 });
  part(g, oval(...Q(x, y + 0.13), 0.06 * S, 0.06 * S), '#f7d06a', { line: 1.2, dark: 0.2, soft: 6 });
  text(g, 'दिसंबर', Q(x, y - 0.035), 0.055, '#8f2a2a');
  for (let i = 0; i < 31; i++) {
    const c: P2 = Q(x - 0.125 + (i % 7) * 0.042, y - 0.09 - Math.floor(i / 7) * 0.038);
    text(g, String(i + 1), c, 0.022, i % 7 === 6 ? '#c0281e' : '#4a3a36', 'StudioLatin');
    if (i === 7) {
      // the day of the wedding has a red ring
      g.strokeStyle = '#c0281e';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(c[0], c[1], 0.022 * S, 0.019 * S, 0.2, 0, TAU);
      g.stroke();
    }
  }
}

// ------------------------------------------------------------------ furniture
/** The green steel cupboard. Every Indian home has it: two doors, a mirror in one, a handle that turns. */
function cupboard(): Painting {
  const { a, b, high } = CUPBOARD,
    w = sheetFor(a - 0.1, b + 0.1, high + 0.5),
    { g, Q, box } = w,
    m = (a + b) / 2,
    look = { line: 3, dark: 0.4, soft: 20, lit: 0.45 };
  part(g, box(a + 0.05, 0, a + 0.15, 0.1), css(shade(TEAL, 0.5)), look);
  part(g, box(b - 0.15, 0, b - 0.05, 0.1), css(shade(TEAL, 0.5)), look);
  part(g, box(a, 0.08, b, high), css(shade(TEAL, 0.84)), look);
  for (const [x0, x1] of [[a + 0.03, m - 0.008], [m + 0.008, b - 0.03]])
    part(g, box(x0, 0.13, x1, high - 0.06), TEAL, {
      ...look,
      inside: () => {
        const e = g.createLinearGradient(Q(x0, 0)[0], 0, Q(x1, 0)[0], 0);
        e.addColorStop(0, 'rgba(220,255,245,.0)');
        e.addColorStop(0.3, 'rgba(220,255,245,.22)');
        e.addColorStop(0.5, 'rgba(220,255,245,.02)');
        g.fillStyle = e;
        g.fillRect(0, 0, w.c.width, w.c.height);
      },
    });
  // the mirror in the right door: it shows the warm wall opposite
  part(g, box(m + 0.07, 0.95, b - 0.09, 1.82), '#c9b8a4', {
    line: 3,
    dark: 0.3,
    soft: 14,
    lit: 0.6,
    inside: () => {
      const [x0, y0] = Q(m + 0.07, 1.82),
        e = g.createLinearGradient(x0, y0, x0 + 0.3 * S, y0 + 0.9 * S);
      e.addColorStop(0, '#a46a58');
      e.addColorStop(0.5, '#7d4842');
      e.addColorStop(1, '#4d2a30');
      g.fillStyle = e;
      g.fillRect(x0, y0, S, S);
      g.fillStyle = 'rgba(255,236,214,.2)';
      g.fill(poly([Q(m + 0.1, 1.82), Q(m + 0.24, 1.82), Q(m + 0.08, 1.2), Q(m - 0.06, 1.2)]).path);
      g.fill(poly([Q(m + 0.29, 1.82), Q(m + 0.33, 1.82), Q(m + 0.17, 1.2), Q(m + 0.13, 1.2)]).path);
    },
  });
  part(g, box(m + 0.02, 1.0, m + 0.055, 1.2), '#d9dedb', { line: 2, dark: 0.35, soft: 5, lit: 0.9 });
  part(g, box(m - 0.055, 1.02, m - 0.025, 1.1), '#d9dedb', { line: 1.8, dark: 0.35, soft: 5, lit: 0.9 });
  // suitcases and a box on top
  part(g, curve([Q(a + 0.06, high), Q(a + 0.06, high + 0.2), Q(a + 0.66, high + 0.2), Q(a + 0.66, high)], true, 0.12), '#7a3a34', { ...look, soft: 12 });
  for (const x of [a + 0.16, a + 0.54]) part(g, box(x, high, x + 0.03, high + 0.205), '#d6a95a', { line: 1.6, dark: 0.3, soft: 4 });
  part(g, box(b - 0.38, high, b - 0.05, high + 0.15), '#c59a62', { ...look, soft: 10 });
  text(g, 'साड़ियाँ', Q(b - 0.215, high + 0.075), 0.058, '#5a3420');
  // a sticker that a child left on the door
  g.save();
  g.translate(...Q(a + 0.16, 0.72));
  g.rotate(-0.2);
  part(g, oval(0, 0, 0.035 * S, 0.035 * S), '#f0c14b', { line: 1.4, dark: 0.2, soft: 4 });
  g.restore();
  return w.out();
}

/** The old red dress of the grandmother on its hanger: heavy cloth, gold work that got dark with the years. */
function dress(): Painting {
  const w = sheetFor(-1.3, -0.45, 1.98),
    { g } = w,
    Q: QF = (a, b) => w.Q(a, b + 0.1),
    x = -0.86,
    red = '#8e1c2a',
    old = '#b98a3a';
  g.strokeStyle = '#a8a29a';
  g.lineWidth = 0.011 * S;
  g.lineCap = 'round';
  g.stroke(curve([Q(x - 0.015, 1.8), Q(x - 0.012, 1.845), Q(x + 0.022, 1.845), Q(x + 0.03, 1.8), Q(x + 0.005, 1.77), Q(x, 1.74)], false).path);
  part(g, tube([Q(x - 0.2, 1.645), Q(x, 1.735), Q(x + 0.2, 1.645)], [0.011 * S, 0.014 * S, 0.011 * S], 3), '#7a4a2c', { line: 2, dark: 0.3, soft: 4 });
  // the skirt under the blouse
  part(g, curve([Q(x - 0.14, 1.28), Q(x + 0.14, 1.28), Q(x + 0.24, 0.9), Q(x + 0.31, 0.36), Q(x + 0.14, 0.33), Q(x, 0.35), Q(x - 0.14, 0.33), Q(x - 0.31, 0.36), Q(x - 0.24, 0.9)], true, 0.35), red, {
    line: 3,
    dark: 0.5,
    soft: 24,
    inside: () => {
      for (let i = -5; i <= 5; i++) {
        g.strokeStyle = i % 2 ? 'rgba(44,2,14,.55)' : 'rgba(255,150,120,.14)';
        g.lineWidth = 5;
        g.stroke(curve([Q(x + i * 0.024, 1.28), Q(x + i * 0.042, 0.9), Q(x + i * 0.058, 0.33)], false).path);
      }
      g.fillStyle = old;
      for (let j = 0; j < 6; j++) for (let i = -4; i <= 4; i++) g.fill(oval(...Q(x + (i + (j % 2) * 0.5) * (0.034 + j * 0.005), 1.18 - j * 0.12), 0.006 * S, 0.009 * S).path);
      for (const [y, h] of [[0.52, 0.02], [0.46, 0.085]]) g.fillRect(Q(x - 0.4, y)[0], Q(0, y)[1], 0.8 * S, h * S);
      g.fillStyle = red;
      for (let i = -7; i <= 7; i++) g.fill(oval(...Q(x + i * 0.042, 0.418), 0.012 * S, 0.02 * S).path);
    },
  });
  part(g, curve([Q(x - 0.09, 1.7), Q(x, 1.655), Q(x + 0.09, 1.7), Q(x + 0.2, 1.635), Q(x + 0.25, 1.42), Q(x + 0.155, 1.4), Q(x + 0.15, 1.24), Q(x - 0.15, 1.24), Q(x - 0.155, 1.4), Q(x - 0.25, 1.42), Q(x - 0.2, 1.635)], true, 0.5), css(shade(red, 1.12)), {
    line: 3,
    dark: 0.45,
    soft: 16,
    inside: () => {
      g.strokeStyle = old;
      g.lineWidth = 0.02 * S;
      g.stroke(curve([Q(x - 0.1, 1.72), Q(x - 0.05, 1.62), Q(x, 1.6), Q(x + 0.05, 1.62), Q(x + 0.1, 1.72)], false).path);
      g.fillStyle = old;
      g.fillRect(Q(x - 0.2, 1.268)[0], Q(0, 1.268)[1], 0.4 * S, 0.03 * S);
      for (const s of [-1, 1]) g.fill(poly([Q(x + s * 0.16, 1.465), Q(x + s * 0.27, 1.485), Q(x + s * 0.27, 1.43), Q(x + s * 0.16, 1.42)]).path);
    },
  });
  // the veil lies over the hanger
  part(g, curve([Q(x + 0.02, 1.755), Q(x + 0.16, 1.68), Q(x + 0.24, 1.3), Q(x + 0.3, 0.74), Q(x + 0.17, 0.7), Q(x + 0.13, 1.2), Q(x + 0.08, 1.62)], true, 0.6), css(shade(red, 1.3)), {
    line: 2.6,
    dark: 0.42,
    soft: 14,
    inside: () => {
      g.fillStyle = old;
      g.fillRect(Q(x, 0.79)[0], Q(0, 0.79)[1], 0.4 * S, 0.05 * S);
      for (let i = 0; i < 20; i++) g.fill(oval(...Q(x + 0.13 + 0.1 * rnd(i), 1.5 - 0.7 * rnd(i + 40)), 0.005 * S, 0.005 * S).path);
    },
  });
  return w.out();
}

/** The white table with the big mirror. Its glass stays empty: the room in it is drawn live. */
function dresser(): Painting {
  const { a, b, high } = TABLE,
    w = sheetFor(a - 0.2, b + 0.2, 2.3),
    { g, Q, box } = w,
    white = '#efe6d8',
    look = { line: 3, dark: 0.34, soft: 18, lit: 0.45 },
    q = GLASS;
  // the frame of the mirror with a hole for the glass
  const out = curve([Q(q.a - 0.12, high), Q(q.a - 0.12, q.high - 0.02), Q(q.a - 0.02, q.high + 0.12), Q((q.a + q.b) / 2, q.high + 0.22), Q(q.b + 0.02, q.high + 0.12), Q(q.b + 0.12, q.high - 0.02), Q(q.b + 0.12, high)], true, 0.35);
  part(g, out, white, look);
  part(g, curve([Q(1.5, q.high + 0.1), Q(1.66, q.high + 0.175), Q(1.82, q.high + 0.1)], true, 0.8), '#d8a8a0', { line: 2, dark: 0.3, soft: 6 });
  g.globalCompositeOperation = 'destination-out';
  g.fill(box(q.a, q.low, q.b, q.high).path);
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = '#140c12';
  g.lineWidth = 4;
  g.stroke(box(q.a, q.low, q.b, q.high).path);
  for (const [x, y] of BULBS) part(g, oval(...Q(x, y), 0.03 * S, 0.03 * S), '#c9a468', { line: 1.6, dark: 0.3, soft: 4 });
  // body and drawers
  for (const x of [a + 0.03, b - 0.11]) part(g, poly([Q(x, 0), Q(x + 0.07, 0), Q(x + 0.08, 0.3), Q(x - 0.01, 0.3)]), css(shade(white, 0.86)), look);
  part(g, box(a, 0.24, a + 0.5, high - 0.04), white, look);
  part(g, box(b - 0.5, 0.24, b, high - 0.04), white, look);
  part(g, box(a + 0.5, 0.56, b - 0.5, high - 0.04), css(shade(white, 0.92)), look);
  for (const x of [a + 0.05, b - 0.45])
    for (const y of [0.28, 0.51]) {
      part(g, box(x, y, x + 0.4, y + 0.19), css(shade(white, 1.04)), { line: 2, dark: 0.26, soft: 8, lit: 0.4 });
      part(g, oval(...Q(x + 0.2, y + 0.095), 0.02 * S, 0.02 * S), '#d9a33c', { line: 1.6, dark: 0.35, soft: 4, lit: 0.8 });
    }
  part(g, curve([Q(a - 0.07, high - 0.045), Q(b + 0.07, high - 0.045), Q(b + 0.03, high + 0.05), Q(a - 0.03, high + 0.05)], true, 0.08), css(shade(white, 1.05)), { ...look, soft: 8 });
  return w.out();
}
/** Bulbs round the glass, in metres of the table. */
const BULBS: P2[] = [0.1, 0.34, 0.58, 0.82].flatMap(u => [GLASS.a - 0.062, GLASS.b + 0.062].map((x): P2 => [x, lerp(GLASS.low, GLASS.high, u)])).concat([0.2, 0.5, 0.8].map((u): P2 => [lerp(GLASS.a, GLASS.b, u), GLASS.high + 0.062]));

/** What stands on the table: bottles, powder, kohl, a small box for red colour, combs, pins, a photo in the frame of the mirror. */
function onTable(): Painting {
  const w = sheetFor(TABLE.a - 0.1, TABLE.b + 0.1, 1.3),
    { g, Q, box } = w,
    y = TABLE.high + 0.012,
    look = { line: 2, dark: 0.4, soft: 6, lit: 0.7 };
  const bottle = (x: number, bw: number, h: number, col: string, cap: string) => {
    part(g, curve([Q(x - bw, y), Q(x + bw, y), Q(x + bw, y + h * 0.7), Q(x + bw * 0.4, y + h * 0.84), Q(x - bw * 0.4, y + h * 0.84), Q(x - bw, y + h * 0.7)], true, 0.3), col, look);
    part(g, box(x - bw * 0.45, y + h * 0.82, x + bw * 0.45, y + h), cap, look);
  };
  bottle(0.99, 0.032, 0.17, '#e7b6c0', '#d9a33c');
  bottle(1.075, 0.026, 0.12, '#9fc7d6', '#f2f0ea');
  bottle(1.14, 0.022, 0.2, '#c98a3a', '#3a2a26');
  // a steel cup with brushes
  for (const [x, top, c] of [[2.19, 0.24, '#b5432f'], [2.22, 0.27, '#3a2a26'], [2.25, 0.23, '#d9a33c']] as const) part(g, tube([Q(2.22, y + 0.05), Q(x, y + top)], [3.4, 2.6], 2), c, { line: 1.3, dark: 0.3, soft: 3 });
  part(g, box(2.17, y, 2.27, y + 0.11), '#b9c0c0', look);
  // the small round box for red colour, open
  part(g, oval(...Q(1.42, y + 0.02), 0.045 * S, 0.026 * S), '#c9963a', look);
  part(g, oval(...Q(1.42, y + 0.032), 0.034 * S, 0.014 * S), '#c0182a', { line: 1, dark: 0.3, soft: 3, lit: 0.3 });
  // flowers for the hair that were left over
  for (let i = 0; i < 9; i++) flower(g, ...Q(2.36 + 0.09 * rnd(i), y + 0.02 + 0.03 * rnd(i + 9)), 0.045 * S, i % 4 === 3 ? 4 : 3, i);
  return w.out();
}

/** The box with the red glass bangles, open. */
function bangleBox(): Painting {
  const w = sheetFor(1.36, 1.92, 1.12),
    { g } = w,
    Q: QF = (x, y) => w.Q(x + 0.05, y),
    y = TABLE.high + 0.012,
    look = { line: 2, dark: 0.4, soft: 6, lit: 0.6 };
  part(g, poly([Q(1.43, y + 0.075), Q(1.79, y + 0.075), Q(1.81, y + 0.2), Q(1.41, y + 0.2)]), '#7d1b32', look);
  text(g, 'चूड़ियाँ', Q(1.61, y + 0.14), 0.062, '#f0c76a');
  for (let i = 0; i < 13; i++) {
    const c = Q(1.46 + i * 0.025, y + 0.09);
    for (const [col, lw] of [['#3a0610', 7], [i % 4 === 3 ? '#e9b64a' : i % 2 ? '#d11f35' : '#f0485a', 4]] as const) {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      g.ellipse(c[0], c[1], 0.018 * S, 0.04 * S, 0.1, 0, TAU);
      g.stroke();
    }
  }
  part(g, poly([Q(1.4, y), Q(1.82, y), Q(1.8, y + 0.078), Q(1.42, y + 0.078)]), '#a8243c', { ...look, inside: () => { g.fillStyle = GOLD; g.fillRect(...Q(1.38, y + 0.05), 0.5 * S, 0.012 * S); } });
  return w.out();
}

/** A steel plate with sweets. */
function sweets(): Painting {
  const w = sheetFor(1.8, 2.2, 1.05),
    { g } = w,
    Q: QF = (x, y) => w.Q(x + 0.81, y),
    y = TABLE.high + 0.012;
  part(g, oval(...Q(1.2, y + 0.012), 0.14 * S, 0.03 * S), '#c8cfce', { line: 2, dark: 0.35, soft: 6, lit: 0.9 });
  for (const [x, h, c] of [[1.1, 0.03, 0], [1.17, 0.03, 0], [1.24, 0.03, 1], [1.305, 0.03, 0], [1.135, 0.078, 0], [1.2, 0.08, 1], [1.27, 0.076, 0], [1.2, 0.125, 0]] as const)
    part(g, oval(...Q(x, y + h), 0.034 * S, 0.031 * S), c ? '#f3e3bd' : '#e8952a', { line: 1.8, dark: 0.35, soft: 5, lit: 0.5, inside: () => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(120,50,10,.35)' : 'rgba(255,226,150,.55)'; g.beginPath(); g.arc(...Q(x + (rnd(i) - 0.5) * 0.06, y + h + (rnd(i + 30) - 0.5) * 0.055), 1.8, 0, TAU); g.fill(); } } });
  return w.out();
}

/** The round stool before the mirror. */
function stool(): Painting {
  const w = sheetFor(1.25, 1.95, 0.6),
    { g, Q } = w,
    look = { line: 3, dark: 0.42, soft: 12, lit: 0.45 };
  for (const [x, t] of [[1.44, 1.4], [1.76, 1.8], [1.6, 1.6]]) part(g, tube([Q(x, 0.38), Q(t, 0)], [0.022 * S, 0.016 * S], 3), '#8a5230', look);
  part(g, curve([Q(1.35, 0.36), Q(1.85, 0.36), Q(1.87, 0.43), Q(1.8, 0.475), Q(1.6, 0.49), Q(1.4, 0.475), Q(1.33, 0.43)], true, 0.7), '#c8606f', { ...look, inside: () => { g.fillStyle = GOLD; g.fillRect(...Q(1.3, 0.385), 0.6 * S, 0.016 * S); } });
  return w.out();
}

/** The bed: red cover with gold points, pillows, folded saris and gifts on it. */
function bed(): Painting {
  const { a, b, high } = BED,
    w = sheetFor(a - 0.25, b + 0.3, 1.42),
    { g, Q, box } = w,
    look = { line: 3, dark: 0.42, soft: 18, lit: 0.4 },
    r = rng(8);
  // head board on the right, low foot board on the left, turned posts
  part(g, curve([Q(b - 0.02, 0.1), Q(b + 0.11, 0.1), Q(b + 0.11, 1.16), Q(b + 0.045, 1.24), Q(b - 0.02, 1.16)], true, 0.25), WOOD, look);
  part(g, curve([Q(b - 0.05, 0.62), Q(b - 0.02, 0.62), Q(b - 0.02, 1.1), Q(b - 0.05, 1.04)], true, 0.3), css(shade(WOOD, 1.25)), look);
  // what one sees of the top: it is a little wider at the front
  part(g, poly([Q(a + 0.06, high), Q(b, high), Q(b - 0.12, high + 0.105), Q(a + 0.2, high + 0.105)]), css(shade(RED, 1.1)), {
    ...look,
    inside: () => {
      g.fillStyle = css(GOLD, 0.8);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 19; i++) g.fill(oval(...Q(a + 0.12 + (i + (j % 2) * 0.5) * 0.115, high + 0.014 + j * 0.026), 0.009 * S, 0.0045 * S).path);
    },
  });
  // two pillows
  for (const [x, t, col] of [[4.9, 0.05, '#f0dcc0'], [4.72, -0.06, '#d9a33c']] as const) {
    g.save();
    g.translate(...Q(x, high + 0.17));
    g.rotate(t);
    part(g, curve([[-0.21 * S, 0.08 * S], [-0.2 * S, -0.05 * S], [-0.1 * S, -0.1 * S], [0.1 * S, -0.1 * S], [0.2 * S, -0.05 * S], [0.21 * S, 0.08 * S], [0, 0.1 * S]], true, 0.7), col, { ...look, soft: 12 });
    g.restore();
  }
  // folded saris, one over the other
  ['#2f7a6a', '#d9a33c', '#7a3f8a', '#c8606f', '#efe0c4'].forEach((c, i) => {
    const y = high + 0.04 + i * 0.045,
      o = (rnd(i + 3) - 0.5) * 0.04;
    part(g, curve([Q(3.62 + o, y), Q(4.02 + o, y), Q(4.03 + o, y + 0.022), Q(4.02 + o, y + 0.045), Q(3.62 + o, y + 0.045), Q(3.605 + o, y + 0.022)], true, 0.3), c, { line: 2, dark: 0.34, soft: 7, lit: 0.4, inside: () => { g.fillStyle = 'rgba(255,226,140,.75)'; g.fillRect(...Q(3.9 + o, y + 0.045), 0.05 * S, 0.05 * S); } });
  });
  // gifts with bands
  const gift = (x: number, y: number, gw: number, h: number, col: string, band: string) => {
    part(g, box(x, y, x + gw, y + h), col, { line: 2.4, dark: 0.4, soft: 10, lit: 0.5, inside: () => { g.fillStyle = band; g.fillRect(...Q(x + gw / 2 - 0.018, y + h), 0.036 * S, h * S); g.fillRect(...Q(x, y + h * 0.62), gw * S, 0.03 * S); } });
    for (const s of [-1, 1]) part(g, curve([Q(x + gw / 2, y + h), Q(x + gw / 2 + s * 0.07, y + h + 0.055), Q(x + gw / 2 + s * 0.085, y + h + 0.005)], true, 0.8), band, { line: 1.8, dark: 0.3, soft: 4 });
  };
  gift(4.14, high + 0.05, 0.36, 0.2, '#3a6f9a', '#f2dca0');
  gift(4.2, high + 0.25, 0.24, 0.14, '#b5432f', '#f6e7c4');
  gift(3.28, high + 0.05, 0.24, 0.13, '#d9a33c', '#a8243c');
  // the cover hangs down at the front
  part(g, curve([Q(a + 0.04, high + 0.01), Q(b + 0.01, high + 0.01), Q(b + 0.02, 0.13), ...Array.from({ length: 11 }, (_, i): P2 => Q(lerp(b - 0.1, a + 0.12, i / 10), 0.13 + (i % 2) * 0.016)), Q(a + 0.02, 0.13)], true, 0.3), RED, {
    line: 3,
    dark: 0.5,
    soft: 26,
    lit: 0.3,
    inside: () => {
      for (let i = 0; i < 26; i++) {
        const x = a + 0.05 + i * 0.086 + (r() - 0.5) * 0.03;
        g.strokeStyle = i % 2 ? 'rgba(56,2,18,.5)' : 'rgba(255,140,120,.15)';
        g.lineWidth = 6;
        g.stroke(curve([Q(x, high), Q(x + 0.01, 0.3), Q(x - 0.008, 0.12)], false).path);
      }
      g.fillStyle = css(GOLD, 0.85);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 22; i++) g.fill(oval(...Q(a + 0.07 + (i + (j % 2) * 0.5) * 0.1, high - 0.06 - j * 0.06), 0.008 * S, 0.008 * S).path);
      g.fillRect(...Q(a, 0.205), 2.4 * S, 0.04 * S);
      g.fillStyle = '#7d1420';
      for (let i = 0; i < 50; i++) g.fill(oval(...Q(a + i * 0.046, 0.185), 0.007 * S, 0.012 * S).path);
    },
  });
  part(g, curve([Q(a - 0.06, 0), Q(a + 0.05, 0), Q(a + 0.05, 0.66), Q(a - 0.005, 0.72), Q(a - 0.06, 0.66)], true, 0.25), WOOD, look);
  part(g, oval(...Q(a - 0.005, 0.745), 0.045 * S, 0.045 * S), css(shade(WOOD, 1.2)), look);
  part(g, box(b - 0.02, 0, b + 0.11, 0.14), WOOD, look);
  return w.out();
}

/** The old trunk on the left, a brass pot with flowers on the floor. */
function trunk(): Painting {
  const w = sheetFor(-4.75, -2.85, 1.1),
    { g, Q, box } = w,
    look = { line: 3, dark: 0.42, soft: 16, lit: 0.4 };
  part(g, box(-4.6, 0.04, -3.45, 0.42), '#6a3a24', look);
  part(g, curve([Q(-4.63, 0.42), Q(-3.42, 0.42), Q(-3.44, 0.55), Q(-3.6, 0.61), Q(-4.45, 0.61), Q(-4.61, 0.55)], true, 0.4), '#7d4630', look);
  for (const x of [-4.4, -3.75]) part(g, box(x, 0.04, x + 0.09, 0.6), '#b98a3a', { line: 2, dark: 0.35, soft: 5, lit: 0.7 });
  part(g, box(-4.09, 0.34, -3.96, 0.47), '#c9963a', { line: 2, dark: 0.35, soft: 5, lit: 0.8 });
  part(g, curve([Q(-3.2, 0), Q(-3.02, 0), Q(-2.95, 0.14), Q(-3.03, 0.27), Q(-3.19, 0.27), Q(-3.27, 0.14)], true, 0.9), '#c9963a', { ...look, lit: 0.9 });
  for (let i = 0; i < 26; i++) flower(g, ...Q(-3.11 + (rnd(i) - 0.5) * 0.26, 0.31 + rnd(i + 30) * 0.17), 0.08 * S, [0, 1, 2, 4, 3][i % 5], i);
  return w.out();
}

// ------------------------------------------------------------------ floor, garden behind the door, what is near the camera
const GROUND = 300,
  DEEP = 1000;
function floor(): Painting {
  const w = (RIGHT - LEFT) * GROUND,
    { c, g } = sheet(w, DEEP),
    at = floorPoint(LEFT, GROUND, DEEP),
    r = rng(12),
    quad = (x0: number, z0: number, x1: number, z1: number) => poly([at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)]).path,
    flat = (x: number, z: number, rx: number, rz: number, n = 20, turn = 0) => poly(Array.from({ length: n }, (_, i) => at(x + Math.cos((i / n) * TAU + turn) * rx, z + Math.sin((i / n) * TAU + turn) * rz))).path;
  g.fillStyle = '#7a5444';
  g.fillRect(0, 0, w, DEEP);
  // cement tiles with a red flower, as on the map
  const T = 0.4;
  for (let j = 0; j < 13; j++)
    for (let i = 0; i * T < RIGHT - LEFT; i++) {
      const x = LEFT + i * T,
        z = -1.3 + j * T,
        cx = x + T / 2,
        cz = z + T / 2;
      // light and terracotta tiles in turn, each with a diamond: in true perspective only simple shapes stay readable
      const red = (i + j) % 2 === 0;
      g.fillStyle = css(shade(red ? '#b5654c' : '#ecdcbe', 0.9 + r() * 0.16));
      g.fill(quad(x + 0.006, z + 0.008, x + T - 0.006, z + T - 0.008));
      const star = (q: number) => poly([at(cx - q, cz), at(cx, cz - q), at(cx + q, cz), at(cx, cz + q)]).path;
      g.fillStyle = css(red ? '#ecd3a8' : '#b5654c', 0.9);
      g.fill(star(0.125));
      g.fillStyle = css(red ? '#8f3f38' : '#4f7f78', 0.95);
      g.fill(star(0.07));
    }
  strokes(g, [0, 0, w, DEEP], 260, 420, 30, () => '#fff2da', { seed: 9, a: 0.1, spread: 0.1 });
  // the carpet: red, dark blue and gold
  const [x0, x1, z0, z1] = [-1.25, 2.75, -0.62, 1.5];
  g.save();
  g.filter = 'blur(6px)';
  g.fillStyle = 'rgba(40,10,14,.5)';
  g.fill(quad(x0 - 0.02, z0 - 0.02, x1 + 0.03, z1 + 0.05));
  g.restore();
  for (const [m, col] of [[0, '#7d1c2c'], [0.05, '#d3a24a'], [0.07, '#22345c'], [0.25, '#d3a24a'], [0.27, '#9c2434']] as const) {
    g.fillStyle = col;
    g.fill(quad(x0 + m, z0 + m, x1 - m, z1 - m));
  }
  g.fillStyle = '#d3a24a';
  for (let x = x0 + 0.16; x < x1 - 0.1; x += 0.2) for (const z of [z0 + 0.16, z1 - 0.16]) g.fill(poly([at(x - 0.05, z), at(x, z - 0.05), at(x + 0.05, z), at(x, z + 0.05)]).path);
  for (let z = z0 + 0.36; z < z1 - 0.3; z += 0.2) for (const x of [x0 + 0.16, x1 - 0.16]) g.fill(poly([at(x - 0.05, z), at(x, z - 0.05), at(x + 0.05, z), at(x, z + 0.05)]).path);
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  for (const [q, col] of [[1, '#22345c'], [0.9, '#d3a24a'], [0.84, '#b8323e'], [0.56, '#22345c'], [0.48, '#e6c680'], [0.26, '#7d1c2c']] as const) {
    g.fillStyle = col;
    g.fill(poly(Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * TAU, k = q * (1 + 0.09 * Math.cos(a * 8)); return at(mx + Math.cos(a) * 1.2 * k, mz + Math.sin(a) * 0.66 * k); })).path);
  }
  g.fillStyle = css('#e6c680', 0.9);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let n = 0; n < 5; n++) g.fill(flat(mx + sx * (1.42 - 0.09 * n), mz + sz * (0.6 - 0.05 * Math.abs(n - 2)), 0.035, 0.035, 8));
  // wool: fine threads across
  g.save();
  g.clip(quad(x0, z0, x1, z1));
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = r() > 0.5 ? 'rgba(255,220,180,.1)' : 'rgba(20,4,10,.16)';
    g.fillRect(r() * w, r() * DEEP, 3 + r() * 12, 1.4);
  }
  g.restore();
  for (let x = x0; x < x1; x += 0.045)
    for (const [z, d] of [[z1, 0.06]]) {
      g.strokeStyle = '#e6d2a4';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(...at(x, z));
      g.lineTo(...at(x + (r() - 0.5) * 0.02, z + d));
      g.stroke();
    }
  // petals that fell from baskets and hair
  for (let i = 0; i < 80; i++) {
    const [x, y] = at(lerp(LEFT + 1, RIGHT - 0.6, r()), -1.1 + r() * 2.7);
    g.fillStyle = ['#e8741a', '#f7b733', '#c0283a', '#f6ead2'][i % 4];
    g.beginPath();
    g.ellipse(x, y, 5 + r() * 4, 2.4 + r() * 2, r() * 3, 0, TAU);
    g.fill();
  }
  return { c, S: GROUND, x: LEFT, top: 0 };
}

/** The garden of the party behind the door, out of focus: strings of lights, tent, people far away. */
const YARD = 200,
  YARD_D = 0.55;
function yard(): Painting {
  const [x0, x1, top] = [-5.2, 0.6, 3.6],
    { c, g } = sheet((x1 - x0) * YARD, top * YARD),
    Q: QF = (x, y) => [(x - x0) * YARD, (top - y) * YARD],
    r = rng(77),
    e = g.createLinearGradient(0, 0, 0, c.height);
  e.addColorStop(0, '#0d1536');
  e.addColorStop(0.5, '#3a2f58');
  e.addColorStop(0.72, '#7a4a44');
  e.addColorStop(1, '#3a3a2c');
  g.fillStyle = e;
  g.fillRect(0, 0, c.width, c.height);
  g.filter = 'blur(5px)';
  for (let i = 0; i < 16; i++) {
    g.fillStyle = css(mixc('#0a1224', '#1c2c30', r()));
    g.beginPath();
    g.arc(...Q(lerp(x0, x1, r()), 1.5 + r() * 0.8), (0.25 + r() * 0.3) * YARD, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? '#d9a33c' : '#a82a34';
    g.fill(poly([Q(-4.4 + i * 0.26, 1.7), Q(-4.14 + i * 0.26, 1.7), Q(-4.12 + i * 0.26, 0.5), Q(-4.42 + i * 0.26, 0.5)]).path);
  }
  for (let i = 0; i < 12; i++) {
    // guests: a coloured shape with a head
    const x = lerp(-4.6, 0.2, r()),
      y = 0.35 + r() * 0.2,
      col = ['#7a3f8a', '#2f7a6a', '#c8606f', '#e0c080', '#3a5f9a'][i % 5];
    g.fillStyle = col;
    g.fill(curve([Q(x - 0.13, y), Q(x - 0.11, y + 0.6), Q(x, y + 0.7), Q(x + 0.11, y + 0.6), Q(x + 0.13, y)], true, 0.5).path);
    g.fillStyle = '#8a5a3c';
    g.beginPath();
    g.arc(...Q(x, y + 0.8), 0.085 * YARD, 0, TAU);
    g.fill();
  }
  g.filter = 'none';
  for (let i = 0; i < 90; i++) {
    const [x, y] = Q(lerp(x0, x1, r()), 1.1 + r() * 1.7);
    glowAt(g, x, y, (0.04 + r() * 0.09) * YARD, ['#ffc36a', '#ffe2a0', '#ff9a5a', '#a8d4ff'][i % 4], 0.7, 0.85);
  }
  return { c, S: YARD, x: x0, top };
}

/** Very near and soft: the edge of a red curtain with gold, and a brass lamp stand with flowers. */
function near(): Canvas {
  const { c, g } = sheet(3600, 1160);
  g.filter = 'blur(9px)';
  const look = { line: 0, dark: 0.6, soft: 30, rim: 9, lit: 0.45, shine: '#ffd0a0' };
  part(g, curve([[300, -40], [700, -40], [668, 260], [706, 620], [660, 940], [690, 1200], [300, 1200]], true, 0.6), '#8a1f2e', {
    ...look,
    inside: () => {
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = i % 2 ? 'rgba(40,0,12,.6)' : 'rgba(255,150,120,.2)';
        g.lineWidth = 20;
        g.stroke(curve([[420 + i * 48, -40], [405 + i * 46, 300], [430 + i * 47, 700], [410 + i * 46, 1200]], false).path);
      }
      g.strokeStyle = '#d9a33c';
      g.lineWidth = 26;
      g.stroke(curve([[684, -40], [652, 260], [690, 620], [644, 940], [674, 1200]], false).path);
    },
  });
  for (let i = 0; i < 46; i++) flower(g, 2960 + (rnd(i) - 0.5) * 330, 1060 + (rnd(i + 50) - 0.35) * 190, 92, [0, 1, 2, 0, 4][i % 5], i);
  return c;
}

// ------------------------------------------------------------------ live
function ceiling(s: Stage) {
  const { g, W } = s,
    y = (d: number) => s.y(HIGH, d),
    a = y(WALL);
  if (a < 0) return;
  const b = y(1.5),
    e = g.createLinearGradient(0, b, 0, a);
  e.addColorStop(0, '#5a3a38');
  e.addColorStop(1, '#b08a76');
  g.fillStyle = e;
  g.fillRect(0, Math.min(0, b), W, a - Math.min(0, b) + 2);
  // wooden beams run towards us
  for (let x = -5.2; x <= RIGHT; x += 1.3) {
    g.fillStyle = '#5c3320';
    g.fill(poly([[s.x(x - 0.07, WALL), a + 1], [s.x(x + 0.07, WALL), a + 1], [s.x(x + 0.07, 1.5), b], [s.x(x - 0.07, 1.5), b]]).path);
    g.fillStyle = 'rgba(255,190,130,.18)';
    g.fill(poly([[s.x(x + 0.05, WALL), a + 1], [s.x(x + 0.07, WALL), a + 1], [s.x(x + 0.07, 1.5), b], [s.x(x + 0.05, 1.5), b]]).path);
  }
}

/** Flowers and small bulbs hang along the top of the wall. */
function swags(s: Stage, on: number) {
  const { g } = s,
    d = 0.82,
    k = s.v.k * d,
    step = 1.02;
  for (let x = -5.3, i = 0; x < RIGHT - 0.4; x += step, i++) {
    const move = 0.012 * Math.sin(s.T * 0.7 + i),
      pts = hanging([x, 2.84], [x + step, 2.84], -0.2, 12).map(([a, b]): P2 => [a + move * Math.sin(((a - x) / step) * Math.PI), b]);
    if (s.x(x + step, d) < -20 || s.x(x, d) > s.W + 20) continue;
    garland(g, pts.map(([a, b]): P2 => [s.x(a, d), s.y(b, d)]), 0.07 * k, i * 9 + 2, true);
    bulbs(s, pts.map(([a, b]): P2 => [a, b - 0.085]), d, 0.1, ['#ffd27a', '#ffb45a', '#ffe6b0'], on, 0.011, i * 20);
    for (let n = 0; n < 4; n++) garland(g, [[s.x(x, d), s.y(2.84, d)], [s.x(x + move * 2, d), s.y(2.42, d)]], 0.06 * k, i + 70, false);
  }
}

/** The room in the mirror: the wall behind us, dim, and the people who stand before it, soft. */
function inMirror(s: Stage, on: number) {
  const { g } = s,
    d = TABLE.d,
    [x0, y0, x1, y1] = [s.x(GLASS.a, d), s.y(GLASS.high, d), s.x(GLASS.b, d), s.y(GLASS.low, d)],
    w = x1 - x0,
    h = y1 - y0;
  if (x1 < 0 || x0 > s.W || y1 < 0) return;
  g.save();
  g.beginPath();
  g.rect(x0, y0, w, h);
  g.clip();
  const e = g.createLinearGradient(0, y0, 0, y1);
  e.addColorStop(0, css(mixc('#2a1a20', '#a8685a', on)));
  e.addColorStop(0.72, css(mixc('#1e1218', '#8a4e46', on)));
  e.addColorStop(1, css(mixc('#160c12', '#5c2c30', on)));
  g.fillStyle = e;
  g.fillRect(x0, y0, w, h);
  // a shelf and a lamp on the wall behind us
  g.fillStyle = css('#4a2624', 0.5);
  g.fillRect(x0 + w * 0.1, y0 + h * 0.34, w * 0.28, h * 0.03);
  for (const [u, hh, c] of [[0.13, 0.12, '#7a3f4a'], [0.19, 0.16, '#4a6a68'], [0.25, 0.1, '#a87a3a'], [0.31, 0.14, '#7a4a3a']] as const) {
    g.fillStyle = css(c, 0.55);
    g.fillRect(x0 + w * u, y0 + h * (0.34 - hh), w * 0.045, h * hh);
  }
  // who stands before it is seen in it: as far behind the glass as they stand before it. Who looks at us shows the back of the head, who looks into it the face
  g.save();
  g.filter = `blur(${0.0025 * s.v.k}px) brightness(.8) saturate(.88)`;
  g.globalAlpha = 0.9;
  s.reflected(0.806, a => a.x > GLASS.a - 2 && a.x < GLASS.b + 2); // the glass stands at the back of the table, near the wall
  g.restore();
  g.fillStyle = 'rgba(255,240,224,.12)';
  g.fill(poly([[x0 + w * 0.12, y0], [x0 + w * 0.34, y0], [x0 + w * 0.02, y1], [x0 - w * 0.2, y1]]).path);
  g.fill(poly([[x0 + w * 0.42, y0], [x0 + w * 0.47, y0], [x0 + w * 0.15, y1], [x0 + w * 0.1, y1]]).path);
  g.restore();
}

function mirrorBulbs(s: Stage, on: number) {
  const { g } = s,
    d = TABLE.d,
    k = s.v.k * d;
  for (const [i, [x, y]] of BULBS.entries()) {
    const X = s.x(x, d),
      Y = s.y(y, d),
      // one of them is loose
      v = on * (i === 3 && noise1(s.T * 1.1, 4) > 0.25 ? 0.25 + 0.6 * rnd(Math.floor(s.T * 11)) : 1);
    g.fillStyle = css(mixc('#8a7a68', '#fff8e2', v));
    g.beginPath();
    g.arc(X, Y, 0.024 * k, 0, TAU);
    g.fill();
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, X, Y, 0.2 * k, '#ffd69a', 0.7 * v);
    g.restore();
  }
}

/** The phone on the table. It shakes and lights up while it rings. */
const PHONE = { x: 1.27, y: TABLE.high + 0.03 };
function phoneLies(s: Stage) {
  if (s.is('phone') > 0.5) return;
  const { g } = s,
    d = TABLE.d + 0.005,
    k = s.v.k * d,
    ring = s.is('ghanti') * (Math.sin(s.T * 1.9) > -0.2 ? 1 : 0),
    X = s.x(PHONE.x, d) + ring * Math.sin(s.T * 70) * 0.004 * k,
    Y = s.y(PHONE.y, d);
  g.save();
  g.translate(X, Y);
  g.scale(1, 0.42); // it lies flat
  g.rotate(1.25);
  drawPhone({ g, line: 0.006 * k }, [0, 0], 0.16 * k, 0, s.is('ghanti') > 0.5);
  g.restore();
  if (s.is('ghanti') > 0.5) {
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, X, Y, 0.34 * k, '#a8d4ff', 0.55);
    g.restore();
  }
}

function under(s: Stage, x: number, half: number, d: number, strong = 0.5) {
  const { g } = s,
    k = s.v.k * d;
  g.save();
  g.filter = `blur(${0.03 * k}px)`;
  g.fillStyle = `rgba(36,8,14,${strong})`;
  g.beginPath();
  g.ellipse(s.x(x, d), s.y(0.005, d), half * k, 0.06 * k, 0, 0, TAU);
  g.fill();
  g.restore();
}

/** What one sees through the open door: the party far away, and the stone path before the room. */
function outside(s: Stage) {
  const { g } = s,
    [x0, x1] = [s.x(DOOR.a, WALL), s.x(DOOR.b, WALL)],
    far = s.y(0, YARD_D),
    near = s.y(0, WALL),
    e = g.createLinearGradient(0, far, 0, near);
  s.painting(g, 'yard', YARD_D);
  e.addColorStop(0, '#4a4034');
  e.addColorStop(1, '#a88262');
  g.fillStyle = e;
  g.fillRect(x0, far, x1 - x0, near - far + 2);
  g.strokeStyle = 'rgba(40,24,20,.5)';
  g.lineWidth = 1.5 * s.u;
  for (const z of [-1.55, -2.0, -2.7]) {
    const y = s.y(0, depthOf(z));
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x1, y);
    g.stroke();
  }
}

/** Light of the party falls through the open door on the floor. */
function doorLight(s: Stage, open: number) {
  if (open < 0.02) return;
  const { g } = s,
    m = (DOOR.a + DOOR.b) / 2,
    w = ((DOOR.b - DOOR.a) / 2) * smooth(open),
    e = g.createLinearGradient(0, onFloor(s, 0, -1.25)[1], 0, onFloor(s, 0, 0.5)[1]);
  e.addColorStop(0, `rgba(255,206,140,${0.5 * open})`);
  e.addColorStop(1, 'rgba(255,206,140,0)');
  g.save();
  g.globalCompositeOperation = 'screen';
  g.filter = `blur(${0.03 * s.v.k}px)`;
  g.fillStyle = e;
  g.fill(poly([onFloor(s, m - w, -1.25), onFloor(s, m + w, -1.25), onFloor(s, m + w * 1.6, 0.5), onFloor(s, m - w * 1.6, 0.5)]).path);
  g.restore();
}

/** The power is gone: the moon shines through the window, so faces can still be seen. */
function moonlight(s: Stage, dark: number) {
  if (dark <= 0) return;
  const { g, W, H } = s,
    e = g.createRadialGradient(s.x(4.1, WALL), s.y(1.9, WALL), 0, s.x(4.1, WALL), s.y(1.9, WALL), 5.5 * s.v.k);
  e.addColorStop(0, css(mixc('#ffffff', '#a3b4ea', dark)));
  e.addColorStop(0.35, css(mixc('#ffffff', '#6c7cb8', dark)));
  e.addColorStop(1, css(mixc('#ffffff', '#3c4678', dark)));
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = e;
  g.fillRect(0, 0, W, H);
  g.restore();
}

const kamra: PaintPlace = {
  name: 'दुल्हन का कमरा',
  note: 'the room of the bride in the evening: mirror with bulbs, green cupboard with the old red dress, bed with gifts, window to the lights of the party, a door that opens to the garden',
  indoor: true,
  camera: { x: 0.45 },
  reach: [-4.4, 5.0],
  gloom: 0.4,
  seats: true,
  seat: 0.47,
  floor: 'stone',
  sounds: ['room', { name: 'dhol', gain: -15, outside: true }, { name: 'crowd', gain: -14, outside: true }],
  noises: [{ name: 'tick', every: 1, gain: -22, at: 0.44 }],
  spots: {
    stool: { x: 1.62, z: -0.5, face: 'viewer', note: 'the round stool before the mirror, the back to the glass. Act: sit' },
    mirror: { x: 0.72, z: -0.45, face: 'right', note: 'beside the table with the mirror: from here a hand reaches phone and bangles' },
    'in-mirror': { x: 1.25, z: -0.2, face: 'away', note: 'looks into the mirror, and we see the face in it. Camera: "look": [2.3, 0], size full' },
    'mirror-right': { x: 2.62, z: -0.4, face: 'left', note: 'on the other side of the table' },
    middle: { x: 0.2, z: 0.1, face: 'viewer', note: 'in the middle, on the carpet' },
    'at-door': { x: -1.28, z: -0.72, face: 'left', note: 'inside, next to the door: from here a hand opens it (touch darwaza)' },
    door: { x: -1.95, z: -0.2, face: 'right', note: 'just came in' },
    outside: { x: -2.05, z: -2.0, face: 'viewer', note: 'behind the door in the garden, seen only while it is open' },
    cupboard: { x: -0.5, z: -0.35, face: 'away', note: 'before the green cupboard with the old dress' },
    bed: { x: 3.55, z: -0.3, face: 'viewer', note: 'on the edge of the bed. Act: sit' },
    'bed-side': { x: 2.95, z: 0.1, face: 'left', note: 'next to the bed' },
    window: { x: 4.1, z: 0.05, face: 'away', note: 'looks at the window over the bed' },
    'out-left': { x: -6.4, face: 'right', note: 'outside of the picture on the left' },
    'out-right': { x: 6.8, face: 'left', note: 'outside of the picture on the right' },
  },
  things: {
    darwaza: 'the door to the garden swings open (door or move, value 0 to 1)',
    phone: '1 = the phone does not lie on the table (take and put do this; "move" with "dur": 0 at the start of a shot)',
    ghanti: 'the phone on the table rings: it shakes and lights up (move, value 1, then 0; take the sound "phone" too)',
    joda: '1 = the old red dress does not hang on the cupboard (move or show)',
    mithai: '1 = the plate with the sweets is gone (move or show)',
    chudi: '1 = the box with the red bangles is gone (move or show)',
    andhera: 'the power is gone, only the moon shines through the window (move, value 0 to 1)',
    ghadi: 'the time on the clock (move, value in hours: 20.5 = half past eight in the evening)',
  },
  touch: {
    darwaza: { at: [-1.6, 1.1, -1.2], note: 'the ring of the door: it opens, the next touch shuts it. Stand at "at-door"', hand: 'hold', then: { name: 'darwaza', value: 1, dur: 0.8, other: 0 }, sound: ['door-open', -8] },
    phone: { at: [1.24, 0.84, -0.66], note: 'the phone on the table: "take" and "put". Stand at "mirror"', hand: 'hold', gives: 'phone', sound: ['cloth', -12] },
  },
  tones: {
    night: {
      wall: ['#b4948c', '#8c7074'],
      things: ['#c4a69c', '#a0868a'],
      ground: ['#b2948a', '#8a7074'],
      people: ['#f3e3d8', '#cbb1ac'],
      moon: ['#ffd9b4', '#ffd9b4'],
      rim: ['#ffcf96', '#ffcf96'],
    },
  },
  lamps: [
    { id: 'mirror-lamp', at: [1.66, 1.75, -0.75], color: WARM, power: 1.3, flicker: 0.03 },
    { id: 'left-lamp', at: [-2.9, 2.35, -0.3], color: WARM, power: 0.85, flicker: 0.05 },
    { id: 'bed-lamp', at: [4.6, 2.3, -0.4], color: '#ffb877', power: 0.75, flicker: 0.05 },
  ],
  paint(): Record<string, Painting> {
    return {
      wall: wall(),
      cupboard: cupboard(),
      dress: dress(),
      dresser: dresser(),
      'on-table': onTable(),
      'bangle-box': bangleBox(),
      sweets: sweets(),
      stool: stool(),
      bed: bed(),
      trunk: trunk(),
      ground: floor(),
      yard: yard(),
      front: { c: near(), S: 1, x: 0, top: 0 },
    };
  },
  draw(s) {
    const on = 1 - s.is('andhera'),
      open = s.is('darwaza');
    s.lit('wall', WALL, g => s.painting(g, 'wall', WALL));
    ceiling(s);
    clockHands(s, ...CLOCK, 20.5);
    if (open > 0.004) swingDoor(s, DOOR, open, 'wall', () => outside(s));
    // the lights of the party behind the glass blink
    bulbs(s, hanging([WINDOW.a + 0.03, 2.3], [WINDOW.b - 0.03, 2.3], -0.14), WALL, 0.085, ['#ff6a5a', '#ffd27a', '#7ae0a0', '#8ab8ff'], on, 0.012, 300);
    bulbs(s, hanging([WINDOW.a + 0.03, 1.95], [WINDOW.b - 0.03, 2.02], -0.1), WALL, 0.1, ['#ffd27a', '#ffe6b0'], on, 0.009, 400);
    swags(s, on);
    s.ground('ground', { from: WALL });
    doorLight(s, open);
    under(s, -4.02, 0.72, 0.85);
    under(s, (CUPBOARD.a + CUPBOARD.b) / 2, 0.66, CUPBOARD.d);
    under(s, (TABLE.a + TABLE.b) / 2, 0.86, TABLE.d);
    under(s, (BED.a + BED.b) / 2, 1.28, BED.d);
    under(s, 1.6, 0.3, 0.915);
    inMirror(s, on);
    s.lit('things', 0.86, g => {
      s.painting(g, 'trunk', 0.85);
      s.painting(g, 'cupboard', CUPBOARD.d);
      if (s.is('joda') < 0.5) s.painting(g, 'dress', CUPBOARD.d + 0.01); // its hook goes over the edge of the door
      s.painting(g, 'dresser', TABLE.d);
      s.painting(g, 'on-table', TABLE.d);
      if (s.is('mithai') < 0.5) s.painting(g, 'sweets', TABLE.d + 0.003);
      if (s.is('chudi') < 0.5) s.painting(g, 'bangle-box', TABLE.d + 0.003);
      s.painting(g, 'stool', 0.915);
      s.painting(g, 'bed', BED.d);
    });
    mirrorBulbs(s, on);
    phoneLies(s);
    s.people(q => q.z >= -1.3, true); // who is behind the wall is seen only through the open door
    s.glow(0.3);
    s.dust(22);
    const aside = smooth(clamp(2.4 - Math.abs(s.v.x - 0.45) * 2));
    if (s.v.k < 340 * s.u && aside > 0.01) {
      s.g.globalAlpha = aside;
      s.curtain('front', 1.75, 0.45);
      s.g.globalAlpha = 1;
    }
    moonlight(s, 1 - on);
  },
};

export const places = { kamra };
