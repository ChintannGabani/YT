// अस्पताल, painted: the corridor before the operation theatre, at night. Two-coloured oil paint, cold tube lights, a floor that shines,
// steel chairs, the door with the red lamp, and the long empty corridor behind. Somebody waits here.
// Films can put out the red lamp ("lal-batti"), let the light of the corridor fail ("andhera").
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, clamp, css, lerp, mixc, noise1, rnd, rng, shade, smooth } from '../../../../../engine/src/util.ts';
import { POSES, comicBody, drawComic } from '../../../../../engine/library/paint/comic/index.ts';
import { type P2, curve, glowAt, oval, part, poly, sheet, strokes, tube } from '../../../../../engine/library/paint/kit.ts';
import type { Look, Pen } from '../../../../../engine/library/paint/pen.ts';
import { drawReceiver } from '../../../../../engine/library/paint/things.ts';
import { crack, leaf } from '../../../../../engine/library/paint/walls.ts';
import { depthOf } from '../../../../../engine/library/paint/view.ts';
import type { PaintPlace, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';

const S = 400, // points for a metre
  LEFT = -6.4,
  RIGHT = 7.8,
  /** Height of the room. */ HIGH = 3.1,
  /** How far behind the people the wall is, and where the chairs stand. */ WALL = 0.8,
  CHAIRS = 0.95;
const MINT = '#86b3a4',
  CREAM = '#dfe2d3',
  STEEL = '#aab4b8',
  COLD = '#e6f4ff',
  RED = '#ff3b2c';
/** The opening of the long corridor, and the door of the operation theatre. */
const HALL = { a: -3.35, b: -0.95, high: 2.62, eye: 1.28, mid: -2.05 },
  DOOR = { a: 2.2, b: 4.3, high: 2.22 };
const px = (x: number) => (x - LEFT) * S,
  py = (y: number) => (HIGH - y) * S;
const P = (x: number, y: number): P2 => [px(x), py(y)];
type Chance = () => number;
const box = (x0: number, y0: number, x1: number, y1: number) => poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]);
const plain = { line: 3, dark: 0.3, soft: 20, lit: 0.25, rim: 5 };

function text(g: Ctx, t: string, x: number, y: number, size: number, col: string, font = 'StudioLabel') {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${size * S}px ${font}`;
  g.fillStyle = col;
  g.fillText(t, px(x), py(y));
  g.restore();
}

// ------------------------------------------------------------------ painted once: the wall with everything on it
function wall(): Canvas {
  const { c, g } = sheet((RIGHT - LEFT) * S, (HIGH + 0.14) * S),
    r = rng(23),
    w = c.width;
  // oil paint: cream above, mint below, a dark line between them
  const up = g.createLinearGradient(0, 0, 0, py(1.32));
  up.addColorStop(0, css(shade(CREAM, 0.84)));
  up.addColorStop(0.25, CREAM);
  up.addColorStop(1, css(shade(CREAM, 0.95)));
  g.fillStyle = up;
  g.fillRect(0, 0, w, py(1.32));
  const low = g.createLinearGradient(0, py(1.32), 0, py(0));
  low.addColorStop(0, css(shade(MINT, 1.08)));
  low.addColorStop(0.55, MINT);
  low.addColorStop(1, css(shade(MINT, 0.7)));
  g.fillStyle = low;
  g.fillRect(0, py(1.32), w, 1.5 * S);
  strokes(g, [0, 0, w, py(1.32)], 900, 260, 60, (_x, _y, q) => shade(CREAM, 0.93 + q() * 0.1), { seed: 4, a: 0.28, spread: 0.5 });
  strokes(g, [0, py(1.3), w, py(0)], 800, 240, 46, (_x, _y, q) => shade(MINT, 0.86 + q() * 0.24), { seed: 5, a: 0.3, spread: 0.3 });
  // oil paint shines in soft upright bands
  g.save();
  g.globalCompositeOperation = 'screen';
  for (const [x, wide, a] of [[-4.2, 0.9, 0.12], [0.55, 1.1, 0.16], [6.9, 0.8, 0.12]] as const) {
    const e = g.createLinearGradient(px(x - wide), 0, px(x + wide), 0);
    e.addColorStop(0, 'rgba(220,255,245,0)');
    e.addColorStop(0.5, `rgba(220,255,245,${a})`);
    e.addColorStop(1, 'rgba(220,255,245,0)');
    g.fillStyle = e;
    g.fillRect(px(x - wide), py(1.3), wide * 2 * S, 1.3 * S);
  }
  g.restore();
  // what years of trolleys, hands and wet floors leave behind
  for (let i = 0; i < 70; i++) {
    const x = lerp(LEFT, RIGHT, r()),
      y = 0.66 + r() * 0.32,
      l = 0.05 + r() * 0.42;
    g.strokeStyle = `rgba(38,58,56,${0.1 + r() * 0.2})`;
    g.lineWidth = 1.5 + r() * 4;
    g.beginPath();
    g.moveTo(px(x), py(y));
    g.lineTo(px(x + l), py(y + (r() - 0.5) * 0.015));
    g.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const x = px(lerp(LEFT, RIGHT, r())),
      y = py(lerp(1.5, 2.9, r())),
      e = g.createRadialGradient(x, y, 0, x, y, (0.1 + r() * 0.24) * S);
    e.addColorStop(0, 'rgba(120,112,80,.12)');
    e.addColorStop(1, 'rgba(120,112,80,0)');
    g.fillStyle = e;
    g.fillRect(x - S, y - S, 2 * S, 2 * S);
  }
  g.globalAlpha = 0.5;
  crack(g, px(1.95), py(3.0), 0.5 * S, 1.2, r, 1.6);
  crack(g, px(-4.05), py(2.95), 0.42 * S, 1.9, r, 1.5);
  g.globalAlpha = 1;
  g.fillStyle = '#3f6c63';
  g.fillRect(0, py(1.345), w, 0.05 * S);
  g.fillStyle = 'rgba(255,255,255,.3)';
  g.fillRect(0, py(1.345), w, 0.008 * S);
  // dark tiles along the floor
  for (let x = LEFT; x < RIGHT; x += 0.3) {
    g.fillStyle = css(shade('#54635f', 0.86 + r() * 0.26));
    g.fillRect(px(x), py(0.15), 0.3 * S - 2, 0.3 * S);
  }
  g.fillStyle = 'rgba(255,255,255,.28)';
  g.fillRect(0, py(0.152), w, 3);
  // the ceiling throws a soft shadow on the wall
  const edge = g.createLinearGradient(0, 0, 0, 0.3 * S);
  edge.addColorStop(0, 'rgba(20,40,48,.42)');
  edge.addColorStop(1, 'rgba(20,40,48,0)');
  g.fillStyle = edge;
  g.fillRect(0, 0, w, 0.3 * S);
  cables(g);
  nightWindow(g, r);
  longHall(g);
  theatre(g, r);
  quiet(g, 0.18, 1.93);
  clockFace(g, 0.98, 2.36);
  board(g, 1.12, 1.82, r);
  extinguisher(g, 4.6);
  cleaner(g, 1.92, 1.22);
  calendar(g, 6.86, 1.9);
  counterWall(g, r);
  return c;
}

/** White pipes with cables, a switch board: in an old building they run on the wall. */
function cables(g: Ctx) {
  for (const [x0, x1, y] of [[LEFT, HALL.a - 0.1, 2.86], [HALL.b + 0.1, RIGHT, 2.86]]) {
    part(g, box(x0, y, x1, y + 0.035), '#e9ebe2', { line: 1.6, dark: 0.3, soft: 5, lit: 0 });
  }
  part(g, box(-0.34, 1.5, -0.315, 2.86), '#e9ebe2', { line: 1.6, dark: 0.3, soft: 5, lit: 0 });
  part(g, box(-0.45, 1.36, -0.2, 1.53), '#f1f0e6', { line: 2.4, dark: 0.25, soft: 8 });
  for (let i = 0; i < 4; i++) part(g, box(-0.43 + i * 0.056, 1.4, -0.39 + i * 0.056, 1.49), i === 2 ? '#d9d6c6' : '#fffdf2', { line: 1.4, dark: 0.2, soft: 4 });
}

/** The night outside: a neem tree, rain on the glass, bars before it. */
function nightWindow(g: Ctx, r: Chance) {
  const [x0, x1, y0, y1] = [-5.75, -4.35, 1.05, 2.5];
  part(g, box(x0 - 0.09, y0 - 0.09, x1 + 0.09, y1 + 0.09), '#cfd6cb', { line: 4, dark: 0.35, soft: 16 });
  const glass = box(x0, y0, x1, y1);
  part(g, glass, '#16254a', {
    line: 4,
    dark: 0.3,
    lit: 0,
    inside: () => {
      const e = g.createLinearGradient(0, py(y1), 0, py(y0));
      e.addColorStop(0, '#0e1a3a');
      e.addColorStop(1, '#36507a');
      g.fillStyle = e;
      g.fillRect(px(x0), py(y1), (x1 - x0) * S, (y1 - y0) * S);
      glowAt(g, ...P(x0 + 0.5, y0 + 0.2), 0.5 * S, '#ffce86', 0.7); // a lamp in the yard
      for (let i = 0; i < 150; i++) {
        const a = r() * TAU,
          q = Math.sqrt(r()) * 0.62;
        leaf(g, px(x1 - 0.3 + Math.cos(a) * q), py(y1 - 0.3 + Math.sin(a) * q * 0.7), 22 + r() * 22, r() * TAU, css(mixc('#0d1f22', '#2b4a3a', r())), 0.4);
      }
      for (let i = 0; i < 60; i++) {
        const x = px(lerp(x0, x1, r())),
          y = py(lerp(y0, y1, r()));
        g.fillStyle = 'rgba(200,225,255,.35)';
        g.beginPath();
        g.ellipse(x, y, 2, 3 + r() * 5, 0, 0, TAU);
        g.fill();
      }
    },
  });
  for (let i = 1; i < 7; i++) part(g, box(x0 + i * 0.2 - 0.008, y0, x0 + i * 0.2 + 0.008, y1), '#7d8a86', { line: 1.4, dark: 0.3, soft: 4, lit: 0.3 });
  part(g, box(x0, (y0 + y1) / 2 - 0.02, x1, (y0 + y1) / 2 + 0.02), '#cfd6cb', { line: 2, dark: 0.3, soft: 6 });
  part(g, box(x0 - 0.14, y0 - 0.16, x1 + 0.14, y0 - 0.08), '#dfe3d8', { line: 3, dark: 0.35, soft: 10 });
  // a green curtain, pushed to the side
  part(g, curve([P(x0 - 0.16, y1 + 0.14), P(x0 + 0.34, y1 + 0.14), P(x0 + 0.3, 1.7), P(x0 + 0.14, 1.34), P(x0 + 0.26, 0.9), P(x0 - 0.14, 0.9)], true, 0.5), '#4f8f7f', {
    line: 3,
    dark: 0.4,
    soft: 20,
    inside: () => {
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = 'rgba(14,44,40,.45)';
        g.lineWidth = 5;
        g.stroke(curve([P(x0 - 0.1 + i * 0.075, y1 + 0.14), P(x0 - 0.08 + i * 0.06, 1.75), P(x0 - 0.04 + i * 0.026, 1.36), P(x0 - 0.1 + i * 0.06, 0.9)], false).path);
      }
    },
  });
  part(g, box(x0 - 0.24, y1 + 0.13, x1 + 0.24, y1 + 0.165), '#8a9490', { line: 2, dark: 0.3, soft: 5 });
}

// ---- the long corridor: everything runs to one point
const far = (t: number) => 1 / (1 + 4.4 * t);
/** A point of the long corridor: u = -1 left wall, 1 right wall; y in metres; t = 0 at its opening, 1 at its end. */
function inHall(u: number, y: number, t: number): [x: number, y: number] {
  const q = far(t),
    x = u < 0 ? HALL.a : HALL.b;
  return [lerp(HALL.mid, lerp(HALL.mid, x, Math.abs(u)), q), HALL.eye + (y - HALL.eye) * q];
}
const H = (u: number, y: number, t: number): P2 => P(...inHall(u, y, t));
const slab = (g: Ctx, pts: P2[], col: string) => {
  g.fillStyle = col;
  g.fill(poly(pts).path);
};

function longHall(g: Ctx) {
  const hi = HALL.high,
    top = 3.05;
  const open = box(HALL.a, 0, HALL.b, hi);
  g.save();
  g.clip(open.path);
  slab(g, [H(-1, top, 0), H(1, top, 0), H(1, top, 1), H(-1, top, 1)], '#a9b6b4');
  // walls and floor in pieces, so that the light can change from lamp to lamp
  const n = 220,
    light = (t: number) => 0.5 + 0.5 * Math.max(...[0.06, 0.3, 0.56, 0.84].map((q, i) => Math.exp(-(((t - q) / 0.09) ** 2)) * (i === 2 ? 0.25 : 1)));
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1.1) / n,
      k = light(a) * lerp(1, 0.84, a),
      c = (col: string, m = 1) => css(shade(mixc(col, '#5f8290', 0.34 * a), k * m));
    for (const s of [-1, 1]) {
      slab(g, [H(s, 1.32, a), H(s, top, a), H(s, top, b), H(s, 1.32, b)], c(CREAM, s < 0 ? 0.9 : 0.98));
      slab(g, [H(s, 0, a), H(s, 1.32, a), H(s, 1.32, b), H(s, 0, b)], c(MINT, s < 0 ? 0.84 : 0.92));
      slab(g, [H(s, 0, a), H(s, 0.15, a), H(s, 0.15, b), H(s, 0, b)], c('#54635f'));
      slab(g, [H(s, 1.3, a), H(s, 1.35, a), H(s, 1.35, b), H(s, 1.3, b)], c('#3f6c63'));
    }
    slab(g, [H(-1, 0, a), H(1, 0, a), H(1, 0, b), H(-1, 0, b)], c('#a8b5b0', 0.9));
    slab(g, [H(-1, top, a), H(1, top, a), H(1, top, b), H(-1, top, b)], c('#c3ccc6', 0.72));
  }
  // joints of the floor
  g.strokeStyle = 'rgba(40,62,62,.3)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) g.stroke(poly([H(-1, 0, i / 26), H(1, 0, i / 26)]).path);
  for (const u of [-0.6, -0.2, 0.2, 0.6]) g.stroke(poly([H(u, 0, 0), H(u, 0, 1)]).path);
  // the end: a door with two windows, a green sign over it
  slab(g, [H(-1, 0, 1), H(1, 0, 1), H(1, top, 1), H(-1, top, 1)], '#7f9a9a');
  slab(g, [H(-0.6, 0, 1), H(0.6, 0, 1), H(0.6, 2.2, 1), H(-0.6, 2.2, 1)], '#4f6a70');
  for (const s of [-1, 1]) slab(g, [H(s * 0.14, 1.2, 1), H(s * 0.44, 1.2, 1), H(s * 0.44, 1.8, 1), H(s * 0.14, 1.8, 1)], '#cfe6ea');
  slab(g, [H(-0.5, 2.36, 1), H(0.5, 2.36, 1), H(0.5, 2.72, 1), H(-0.5, 2.72, 1)], '#2fbf74');
  // doors of the wards on both sides, each with a board that stands out
  for (const [s, a, b, lit, ward] of [[-1, 0.07, 0.17, 0, 'वार्ड 1'], [1, 0.15, 0.27, 1, 'वार्ड 2'], [-1, 0.33, 0.47, 1, 'वार्ड 3'], [1, 0.45, 0.62, 0, '4'], [-1, 0.66, 0.84, 0, '5']] as const) {
    const k = light((a + b) / 2);
    slab(g, [H(s, 0, a - 0.012), H(s, 2.18, a - 0.012), H(s, 2.18, b + 0.014), H(s, 0, b + 0.014)], css(shade('#d3d8cc', k * 0.86)));
    slab(g, [H(s, 0.02, a), H(s, 2.1, a), H(s, 2.1, b), H(s, 0.02, b)], css(shade('#7f6a54', k)));
    const m = (q: number) => lerp(a, b, q);
    slab(g, [H(s, 1.3, m(0.25)), H(s, 1.85, m(0.25)), H(s, 1.85, m(0.75)), H(s, 1.3, m(0.75))], lit ? '#ffe3ac' : '#43585c');
    slab(g, [H(s, 2.3, m(0.2)), H(s, 2.56, m(0.2)), H(s * 0.72, 2.56, m(0.2)), H(s * 0.72, 2.3, m(0.2))], css(shade('#2f6fb0', k)));
    text(g, ward, ...inHall(s * 0.86, 2.42, m(0.2)), 0.115 * far(m(0.2)), '#eef6ff');
  }
  // chairs and a trolley along the wall
  for (const t of [0.2, 0.235, 0.27]) slab(g, [H(-1, 0.46, t), H(-0.72, 0.46, t), H(-0.72, 0.42, t + 0.03), H(-1, 0.42, t + 0.03)], '#6d7c80');
  slab(g, [H(0.96, 0.78, 0.31), H(0.5, 0.78, 0.31), H(0.5, 0.78, 0.42), H(0.96, 0.78, 0.42)], '#dfe9ea');
  slab(g, [H(0.5, 0.64, 0.31), H(0.5, 0.78, 0.31), H(0.5, 0.78, 0.42), H(0.5, 0.64, 0.42)], '#9fb0b4');
  for (const [u, t] of [[0.52, 0.315], [0.94, 0.315], [0.52, 0.415]]) slab(g, [H(u, 0.06, t), H(u + 0.03, 0.06, t), H(u + 0.03, 0.66, t), H(u, 0.66, t)], '#7c8c90');
  // depth: the far end lies in haze
  const [hx, hy] = P(HALL.mid, HALL.eye);
  glowAt(g, hx, hy, 0.95 * S, '#bfe0e6', 0.32);
  // shadow of the opening on walls and ceiling of the corridor
  const e = g.createLinearGradient(px(HALL.a), 0, px(HALL.a + 0.5), 0);
  e.addColorStop(0, 'rgba(12,30,36,.5)');
  e.addColorStop(1, 'rgba(12,30,36,0)');
  g.fillStyle = e;
  g.fillRect(px(HALL.a), py(hi), 0.5 * S, hi * S);
  g.restore();
  // the frame: a thick edge of painted wood
  for (const [x0, x1] of [[HALL.a - 0.12, HALL.a + 0.02], [HALL.b - 0.02, HALL.b + 0.12]]) part(g, box(x0, 0, x1, hi + 0.1), '#c9d0c4', { line: 3.5, dark: 0.42, soft: 16 });
  part(g, box(HALL.a - 0.12, hi, HALL.b + 0.12, hi + 0.12), '#c9d0c4', { line: 3.5, dark: 0.4, soft: 14 });
  // the boards over the opening
  sign(g, HALL.mid - 0.1, 2.79, 1.72, 0.2, '#1f5fa8', '#ffffff', 'आई.सी.यू.   वार्ड 1 – 6   ↑');
}

function sign(g: Ctx, x: number, y: number, w: number, h: number, back: string, col: string, t: string, size = h * 0.56) {
  part(g, box(x - w / 2, y - h / 2, x + w / 2, y + h / 2), back, { line: 3, dark: 0.25, soft: 10, lit: 0.3, rim: 4 });
  text(g, t, x, y - 0.1 * size, size, col);
}

/** The door of the operation theatre: two leaves with round windows, steel where the trolleys hit it. */
function theatre(g: Ctx, r: Chance) {
  const { a, b, high } = DOOR,
    m = (a + b) / 2;
  part(g, box(a - 0.13, 0, b + 0.13, high + 0.13), '#8d9a9c', { line: 4, dark: 0.4, soft: 18 });
  for (const [x0, x1, s] of [[a, m - 0.006, 1], [m + 0.006, b, -1]]) {
    part(g, box(x0, 0.015, x1, high), '#6f9aa0', {
      line: 4,
      dark: 0.36,
      soft: 26,
      inside: () => {
        const e = g.createLinearGradient(px(x0), 0, px(x1), 0);
        e.addColorStop(0, 'rgba(255,255,255,.02)');
        e.addColorStop(0.4, 'rgba(235,255,255,.2)');
        e.addColorStop(1, 'rgba(0,20,26,.2)');
        g.fillStyle = e;
        g.fillRect(px(x0), py(high), (x1 - x0) * S, high * S);
        // steel plates, with the marks of many trolleys
        for (const [y0, y1] of [[0.02, 0.36], [0.78, 0.96]]) {
          const q = g.createLinearGradient(0, py(y1), 0, py(y0));
          q.addColorStop(0, '#e2eaec');
          q.addColorStop(0.5, '#98a6ab');
          q.addColorStop(1, '#bccacd');
          g.fillStyle = q;
          g.fillRect(px(x0 + 0.03), py(y1), (x1 - x0 - 0.06) * S, (y1 - y0) * S);
          for (let i = 0; i < 26; i++) {
            g.strokeStyle = `rgba(50,66,72,${0.12 + r() * 0.25})`;
            g.lineWidth = 1 + r() * 2;
            const x = lerp(x0 + 0.05, x1 - 0.25, r()),
              y = lerp(y0, y1, r());
            g.beginPath();
            g.moveTo(px(x), py(y));
            g.lineTo(px(x + 0.05 + r() * 0.18), py(y + (r() - 0.5) * 0.02));
            g.stroke();
          }
        }
      },
    });
    const x = (x0 + x1) / 2;
    // the round window: frosted glass with the white light of the theatre behind it (the glow is drawn live)
    part(g, oval(...P(x, 1.56), 0.235 * S, 0.235 * S), '#c9d4d6', { line: 3.5, dark: 0.45, soft: 10 });
    part(g, oval(...P(x, 1.56), 0.19 * S, 0.19 * S), '#eefaf6', { line: 3, dark: 0.16, soft: 14, lit: 0 });
    // push plate
    part(g, box(m - s * 0.1 - 0.035, 1.02, m - s * 0.1 + 0.035, 1.3), '#dde6e8', { line: 2.2, dark: 0.35, soft: 7 });
  }
  g.fillStyle = 'rgba(14,26,30,.85)';
  g.fillRect(px(m) - 2.5, py(high), 5, high * S);
  text(g, 'केवल', a + 0.52, 1.17, 0.085, '#f4f8f6');
  text(g, 'स्टाफ़', b - 0.52, 1.17, 0.085, '#f4f8f6');
  sign(g, m, 2.62, 1.66, 0.25, '#f5f6ef', '#1d4f8f', 'ऑपरेशन थिएटर', 0.155);
  sign(g, a - 0.42, 1.74, 0.4, 0.28, '#f5f6ef', '#a52a24', 'जूते बाहर', 0.072);
}

/** The picture that hangs in every hospital: a nurse with a finger on her lips. */
function quiet(g: Ctx, x: number, y: number) {
  const c = (a: number, b: number): P2 => P(x + a, y + b),
    skin = { line: 2, dark: 0.26, soft: 9, lit: 0 };
  part(g, box(x - 0.28, y - 0.42, x + 0.28, y + 0.42), '#f6f3e6', { line: 3.5, dark: 0.2, soft: 14, ink: '#3a3a3a' });
  part(g, box(x - 0.25, y - 0.14, x + 0.25, y + 0.39), '#bfe0e2', {
    line: 1.6,
    dark: 0.14,
    soft: 14,
    lit: 0,
    inside: () => {
      part(g, curve([c(-0.15, 0.12), c(-0.15, 0.25), c(0, 0.33), c(0.15, 0.25), c(0.15, 0.12), c(0.12, -0.01), c(-0.12, -0.01)], true, 0.9), '#2a1d1b', { line: 2, dark: 0.2, soft: 6, lit: 0 });
      part(g, box(x - 0.045, y - 0.1, x + 0.045, y + 0.04), '#c58c63', skin);
      part(g, curve([c(-0.25, -0.16), c(-0.22, -0.075), c(-0.07, -0.035), c(0, -0.075), c(0.07, -0.035), c(0.22, -0.075), c(0.25, -0.16)], true, 0.6), '#ffffff', { line: 2.2, dark: 0.22, soft: 8, lit: 0 });
      part(g, curve([c(-0.108, 0.15), c(-0.06, 0.235), c(0.06, 0.235), c(0.108, 0.15), c(0.085, 0.045), c(0, -0.012), c(-0.085, 0.045)], true, 0.9), '#d9a077', skin);
      part(g, curve([c(-0.14, 0.235), c(-0.12, 0.335), c(0, 0.36), c(0.12, 0.335), c(0.14, 0.235), c(0, 0.258)], true, 0.5), '#ffffff', { line: 2.2, dark: 0.16, soft: 6, lit: 0 });
      g.strokeStyle = '#2f6fb0';
      g.lineWidth = 7;
      g.stroke(curve([c(-0.13, 0.262), c(0, 0.285), c(0.13, 0.262)], false).path);
      g.lineCap = 'round';
      g.strokeStyle = '#2a1d1b';
      for (const q of [-1, 1]) {
        g.lineWidth = 4;
        g.stroke(curve([c(q * 0.078, 0.176), c(q * 0.05, 0.188), c(q * 0.026, 0.178)], false).path);
        g.fillStyle = '#1d1414';
        g.fill(oval(...c(q * 0.05, 0.142), 7, 5.5).path);
      }
      g.lineWidth = 2.2;
      g.strokeStyle = '#8c5636';
      g.stroke(curve([c(0.006, 0.13), c(0.014, 0.092), c(-0.006, 0.088)], false).path);
      part(g, curve([c(-0.036, 0.05), c(-0.012, 0.062), c(0, 0.057), c(0.012, 0.062), c(0.036, 0.05), c(0, 0.034)], true, 0.7), '#b8433c', { line: 1.4, dark: 0.15, soft: 3, lit: 0 });
      // the hand: a fist under the chin, one finger over the lips
      part(g, tube([c(0.17, -0.2), c(0.09, -0.11), c(0.035, -0.045)], [21, 16, 14], 5), '#d9a077', skin);
      part(g, curve([c(-0.018, -0.005), c(0.045, 0.004), c(0.066, -0.035), c(0.04, -0.075), c(-0.014, -0.066), c(-0.03, -0.035)], true, 0.8), '#d9a077', skin);
      for (const q of [0.0, 0.02, 0.04]) {
        g.lineWidth = 1.8;
        g.stroke(curve([c(q - 0.006, -0.012), c(q - 0.01, -0.036), c(q - 0.002, -0.056)], false).path);
      }
      part(g, tube([c(0.0, -0.02), c(0.0, 0.03), c(0.001, 0.07)], [6.5, 6, 5], 5), '#e2ab83', { ...skin, dark: 0.12 });
    },
  });
  text(g, 'कृपया शांति', x, y - 0.235, 0.092, '#a52a24');
  text(g, 'बनाए रखें', x, y - 0.34, 0.078, '#33413f');
}

function clockFace(g: Ctx, x: number, y: number) {
  part(g, oval(...P(x, y), 0.185 * S, 0.185 * S), '#2f3b3d', { line: 3.5, dark: 0.35, soft: 8 });
  part(g, oval(...P(x, y), 0.158 * S, 0.158 * S), '#f8f7ee', { line: 1.5, dark: 0.18, soft: 12 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      q = i % 3 ? 0.125 : 0.116;
    g.strokeStyle = '#22292b';
    g.lineWidth = i % 3 ? 2.4 : 5;
    g.beginPath();
    g.moveTo(px(x) + Math.sin(a) * q * S, py(y) - Math.cos(a) * q * S);
    g.lineTo(px(x) + Math.sin(a) * 0.14 * S, py(y) - Math.cos(a) * 0.14 * S);
    g.stroke();
  }
}
/** The hands: the time that the film says with "ghadi" (hours, 22.75 = quarter to eleven), else ten minutes to one. */
function clockHands(s: Stage, x: number, y: number) {
  const { g } = s,
    k = s.v.k * WALL,
    hours = (s.is('ghadi') || 12 + 50 / 60) + s.T / 3600,
    hand = (turn: number, long: number, w: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = w * k;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(s.x(x, WALL), s.y(y, WALL));
      g.lineTo(s.x(x, WALL) + Math.sin(turn * TAU) * long * k, s.y(y, WALL) - Math.cos(turn * TAU) * long * k);
      g.stroke();
    };
  hand((hours % 12) / 12, 0.075, 0.012, '#1d2426');
  hand(hours % 1, 0.115, 0.008, '#1d2426');
  hand(Math.floor(s.T) / 60, 0.125, 0.004, '#c0281e');
}

/** Notices behind each other, held by pins. */
function board(g: Ctx, x: number, y: number, r: Chance) {
  part(g, box(x - 0.34, y - 0.3, x + 0.34, y + 0.3), '#7a5a3c', { line: 3.5, dark: 0.35, soft: 10 });
  part(g, box(x - 0.31, y - 0.27, x + 0.31, y + 0.27), '#2f6f5c', { line: 2, dark: 0.3, soft: 16 });
  for (const [a, b, w, h, col, turn] of [
    [-0.18, 0.1, 0.2, 0.27, '#f7f4e6', -0.03], [0.07, 0.12, 0.22, 0.2, '#fbe9a8', 0.04], [-0.17, -0.16, 0.22, 0.17, '#d9ecf4', 0.03], [0.14, -0.1, 0.23, 0.29, '#fffdf4', -0.02],
  ] as [number, number, number, number, string, number][]) {
    g.save();
    g.translate(...P(x + a, y + b));
    g.rotate(turn);
    part(g, poly([[(-w / 2) * S, (-h / 2) * S], [(w / 2) * S, (-h / 2) * S], [(w / 2) * S, (h / 2) * S], [(-w / 2) * S, (h / 2) * S]]), col, { line: 1.8, dark: 0.16, soft: 8 });
    for (let i = 0; i < h * 30; i++) {
      g.fillStyle = i === 0 ? 'rgba(165,42,36,.9)' : 'rgba(40,52,60,.55)';
      g.fillRect((-w / 2 + 0.02) * S, (-h / 2 + 0.03 + i * 0.03) * S, (w - 0.04) * S * (i === 0 ? 0.8 : 0.5 + 0.5 * r()), i === 0 ? 5 : 2.6);
    }
    g.fillStyle = '#d23b2c';
    g.fill(oval(0, (-h / 2 + 0.012) * S, 5, 5).path);
    g.restore();
  }
}

function extinguisher(g: Ctx, x: number) {
  part(g, curve([P(x - 0.075, 0.42), P(x - 0.08, 0.86), P(x - 0.045, 0.95), P(x + 0.045, 0.95), P(x + 0.08, 0.86), P(x + 0.075, 0.42)], true, 0.4), '#c62a22', { line: 3, dark: 0.45, soft: 16, rim: 8, lit: 0.6 });
  part(g, box(x - 0.055, 0.6, x + 0.055, 0.76), '#f3efe2', { line: 1.4, dark: 0.15, soft: 5 });
  part(g, box(x - 0.022, 0.95, x + 0.022, 1.0), '#2a2c2e', { line: 2, dark: 0.3, soft: 4 });
  part(g, curve([P(x - 0.02, 1.0), P(x + 0.09, 1.04), P(x + 0.09, 1.02), P(x - 0.02, 0.98)], true, 0.5), '#2a2c2e', { line: 2, dark: 0.3, soft: 4 });
  part(g, tube([P(x + 0.02, 0.98), P(x + 0.12, 0.9), P(x + 0.105, 0.62)], [5, 5, 8], 5), '#232526', { line: 1.5, dark: 0.2, soft: 4 });
}

/** The bottle for clean hands. */
function cleaner(g: Ctx, x: number, y: number) {
  part(g, box(x - 0.055, y - 0.12, x + 0.055, y + 0.14), '#f4f6f2', { line: 2.4, dark: 0.3, soft: 10 });
  part(g, box(x - 0.035, y - 0.06, x + 0.035, y + 0.07), '#6fc0dc', { line: 1.4, dark: 0.2, soft: 6 });
  part(g, box(x - 0.02, y - 0.16, x + 0.02, y - 0.12), '#9aa6a8', { line: 1.6, dark: 0.3, soft: 4 });
}

/** A calendar with a picture of hills, as every office has one. */
function calendar(g: Ctx, x: number, y: number) {
  part(g, box(x - 0.24, y - 0.34, x + 0.24, y + 0.34), '#fbf8ec', { line: 3, dark: 0.2, soft: 10 });
  part(g, box(x - 0.21, y + 0.02, x + 0.21, y + 0.31), '#8fc3dc', {
    line: 1.6,
    dark: 0.2,
    soft: 8,
    inside: () => {
      part(g, curve([P(x - 0.24, y), P(x - 0.1, y + 0.2), P(x + 0.02, y + 0.08), P(x + 0.12, y + 0.17), P(x + 0.26, y)], true, 0.5), '#5f8f5a', { line: 1.4, dark: 0.25, soft: 6 });
      glowAt(g, ...P(x + 0.1, y + 0.25), 0.08 * S, '#fff0b0', 0.9);
    },
  });
  text(g, 'पंचांग', x, y - 0.04, 0.06, '#a52a24');
  for (let i = 0; i < 28; i++) {
    g.fillStyle = i % 7 === 6 ? '#c0281e' : '#4a555a';
    g.fillRect(px(x - 0.19 + (i % 7) * 0.057), py(y - 0.1 - Math.floor(i / 7) * 0.055), 9, 11);
  }
}

/** Behind the counter on the right: shelves with files. */
function counterWall(g: Ctx, r: Chance) {
  part(g, box(4.75, 1.02, 6.3, 2.42), '#8a6a48', { line: 4, dark: 0.4, soft: 18 });
  for (let j = 0; j < 4; j++) {
    const y = 1.07 + j * 0.34;
    g.fillStyle = '#3b2c20';
    g.fillRect(px(4.8), py(y + 0.3), 1.45 * S, 0.3 * S);
    for (let x = 4.81; x < 6.2; ) {
      const w = 0.03 + r() * 0.045,
        h = 0.2 + r() * 0.07;
      if (r() < 0.9) {
        part(g, box(x, y, x + w, y + h), ['#d8cfae', '#b5563a', '#4f7f9a', '#c9a24a', '#6f8f5f', '#e6e2d2'][Math.floor(r() * 6)], { line: 1.5, dark: 0.3, soft: 5 });
        g.fillStyle = 'rgba(255,255,255,.75)';
        g.fillRect(px(x + w * 0.2), py(y + h * 0.75), w * 0.6 * S, h * 0.25 * S);
      }
      x += w + 0.004;
    }
  }
  sign(g, 5.5, 2.6, 1.3, 0.22, '#1f5fa8', '#ffffff', 'पूछताछ');
}

// ------------------------------------------------------------------ painted once: chairs, counter, things on wheels
const sheetFor = (x0: number, x1: number, top: number) => {
  const s = sheet((x1 - x0) * S, (top + 0.06) * S);
  return { ...s, Q: (x: number, y: number): P2 => [(x - x0) * S, (top - y) * S], out: (): Painting => ({ c: s.c, S, x: x0, top }) };
};

/** Four steel seats on one bar, with holes in them. */
function chairs(): Painting {
  const a = -0.58,
    one = 0.55,
    { g, Q, out } = sheetFor(a - 0.15, a + 4 * one + 0.15, 1.0),
    b = (x0: number, y0: number, x1: number, y1: number) => poly([Q(x0, y0), Q(x1, y0), Q(x1, y1), Q(x0, y1)]),
    steel = { line: 3, dark: 0.45, soft: 12, rim: 6, lit: 0.55, shine: '#f4ffff' };
  for (const x of [a + 0.24, a + 4 * one - 0.24]) {
    part(g, b(x - 0.022, 0.05, x + 0.022, 0.36), STEEL, steel);
    part(g, curve([Q(x - 0.2, 0.0), Q(x - 0.18, 0.035), Q(x, 0.06), Q(x + 0.18, 0.035), Q(x + 0.2, 0.0)], true, 0.5), STEEL, steel);
  }
  part(g, b(a + 0.02, 0.33, a + 4 * one - 0.02, 0.375), '#87959a', steel);
  for (let i = 0; i < 4; i++) {
    const x0 = a + i * one + 0.025,
      x1 = x0 + one - 0.05;
    const holes = (y0: number, y1: number, flat: number) => () => {
      const e = g.createLinearGradient(Q(x0, 0)[0], 0, Q(x1, 0)[0], 0);
      e.addColorStop(0, 'rgba(40,58,66,.25)');
      e.addColorStop(0.35, 'rgba(255,255,255,.35)');
      e.addColorStop(1, 'rgba(40,58,66,.3)');
      g.fillStyle = e;
      g.fillRect(Q(x0, 0)[0], Q(0, y1)[1], (x1 - x0) * S, (y1 - y0) * S);
      g.fillStyle = 'rgba(34,48,56,.62)';
      for (let n = 0, y = y0 + 0.035; y < y1 - 0.02; y += 0.026 * flat, n++) for (let x = x0 + 0.045 + (n % 2) * 0.015; x < x1 - 0.035; x += 0.03) g.fill(oval(...Q(x, y), 3.1, 3.1 * flat).path);
    };
    part(g, curve([Q(x0 + 0.02, 0.5), Q(x0, 0.86), Q(x0 + 0.05, 0.93), Q(x1 - 0.05, 0.93), Q(x1, 0.86), Q(x1 - 0.02, 0.5)], true, 0.45), STEEL, { ...steel, inside: holes(0.5, 0.93, 1) });
    part(g, curve([Q(x0 + 0.02, 0.5), Q(x1 - 0.02, 0.5), Q(x1 + 0.005, 0.4), Q(x1 - 0.03, 0.375), Q(x0 + 0.03, 0.375), Q(x0 - 0.005, 0.4)], true, 0.45), '#bcc7cb', { ...steel, inside: holes(0.37, 0.5, 0.62) });
  }
  for (const x of [a - 0.005, a + 4 * one + 0.005]) part(g, tube([Q(x, 0.38), Q(x, 0.64), Q(x + (x < 0 ? 0.05 : -0.05), 0.68)], [8, 8, 11], 5), '#3d484c', { line: 2.5, dark: 0.3, soft: 6 });
  return out();
}

/** A wheelchair that somebody left by the wall, and a stand with a bottle. */
function wheels(): Painting {
  const { g, Q, out } = sheetFor(-4.75, -3.3, 2.0),
    steel = { line: 2.6, dark: 0.4, soft: 8, rim: 4, lit: 0.6, shine: '#f4ffff' },
    x = -4.15;
  // the stand
  part(g, tube([Q(-3.52, 0.1), Q(-3.52, 1.9)], [5, 4.5], 3), STEEL, steel);
  for (const s of [-0.2, 0, 0.2]) part(g, tube([Q(-3.52, 0.14), Q(-3.52 + s, 0.05)], [5, 4], 3), STEEL, steel);
  for (const s of [-0.2, 0.01, 0.2]) part(g, oval(...Q(-3.52 + s, 0.028), 10, 10), '#2a2f31', { line: 2, dark: 0.2, soft: 4 });
  part(g, tube([Q(-3.63, 1.84), Q(-3.6, 1.9), Q(-3.52, 1.9), Q(-3.44, 1.9), Q(-3.41, 1.84)], [3.5, 3.5, 3.5, 3.5, 3.5], 4), STEEL, { ...steel, line: 2 });
  part(g, curve([Q(-3.69, 1.82), Q(-3.57, 1.82), Q(-3.56, 1.6), Q(-3.6, 1.52), Q(-3.66, 1.52), Q(-3.7, 1.6)], true, 0.6), '#dcebf0', {
    line: 2.4, dark: 0.25, soft: 8,
    inside: () => {
      g.fillStyle = 'rgba(120,190,214,.55)';
      g.fillRect(...Q(-3.72, 1.73), 0.2 * S, 0.3 * S);
      g.fillStyle = 'rgba(40,80,110,.7)';
      for (let i = 0; i < 4; i++) g.fillRect(...Q(-3.665, 1.72 - i * 0.03), 0.07 * S, 2.4);
    },
  });
  // the chair
  for (const [cx, R, r2] of [[x + 0.08, 0.3, 0.26], [x - 0.3, 0.09, 0.065]] as const) {
    g.lineWidth = (R - r2) * S;
    g.strokeStyle = '#1d2224';
    g.stroke(oval(...Q(cx, R), ((R + r2) / 2) * S, ((R + r2) / 2) * S).path);
    g.strokeStyle = 'rgba(190,206,212,.8)';
    g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU,
        [u, v] = Q(cx, R);
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(u + Math.cos(a) * r2 * S, v + Math.sin(a) * r2 * S);
      g.stroke();
    }
    part(g, oval(...Q(cx, R), 8, 8), STEEL, steel);
  }
  const pipe = (pts: P2[]) => part(g, tube(pts, pts.map(() => 5.5), 4), STEEL, steel);
  part(g, curve([Q(x + 0.2, 0.52), Q(x + 0.26, 0.96), Q(x + 0.3, 0.96), Q(x + 0.27, 0.5)], true, 0.4), '#22405c', { line: 3, dark: 0.35, soft: 8 });
  part(g, curve([Q(x - 0.24, 0.54), Q(x + 0.24, 0.54), Q(x + 0.25, 0.46), Q(x - 0.24, 0.47)], true, 0.4), '#2b4f70', { line: 3, dark: 0.35, soft: 8 });
  pipe([Q(x + 0.27, 0.46), Q(x + 0.32, 1.0), Q(x + 0.42, 1.02)]);
  pipe([Q(x + 0.28, 0.74), Q(x - 0.12, 0.74), Q(x - 0.2, 0.68), Q(x - 0.22, 0.46), Q(x - 0.36, 0.16), Q(x - 0.5, 0.12)]);
  part(g, curve([Q(x - 0.14, 0.79), Q(x + 0.2, 0.79), Q(x + 0.2, 0.75), Q(x - 0.14, 0.75)], true, 0.5), '#1f2628', { line: 2.4, dark: 0.3, soft: 5 });
  return out();
}

/** The counter of the nurses on the right: telephone, register, a small warm lamp. */
function counter(): Painting {
  const { g, Q, out } = sheetFor(4.55, 7.8, 1.75),
    b = (x0: number, y0: number, x1: number, y1: number) => poly([Q(x0, y0), Q(x1, y0), Q(x1, y1), Q(x0, y1)]);
  part(g, b(4.7, 0, 7.8, 0.98), '#e6e2d0', { line: 4, dark: 0.4, soft: 26 });
  part(g, b(4.78, 0.12, 7.8, 0.84), '#5f9a92', { line: 3, dark: 0.35, soft: 20 });
  part(g, b(4.62, 0.97, 7.8, 1.05), '#8b6b4a', { line: 3.5, dark: 0.35, soft: 9 });
  // the one telephone
  part(g, curve([Q(4.92, 1.05), Q(4.96, 1.15), Q(5.14, 1.15), Q(5.2, 1.05)], true, 0.5), '#a8281f', { line: 3, dark: 0.35, soft: 9 });
  for (const x of [4.955, 5.15]) part(g, b(x - 0.018, 1.13, x + 0.018, 1.175), '#8c1f18', { line: 2, dark: 0.3, soft: 4 });
  part(g, oval(...Q(5.055, 1.1), 0.032 * S, 0.026 * S), '#e9e2d2', { line: 2, dark: 0.25, soft: 4 });
  // register with a pen
  part(g, poly([Q(5.34, 1.05), Q(5.8, 1.05), Q(5.76, 1.1), Q(5.38, 1.1)]), '#f4efdc', { line: 2.6, dark: 0.25, soft: 6 });
  part(g, tube([Q(5.62, 1.11), Q(5.74, 1.16)], [3, 3], 2), '#1d3f8f', { line: 1.4, dark: 0.2, soft: 3 });
  // the lamp
  part(g, tube([Q(6.06, 1.05), Q(6.08, 1.34), Q(5.96, 1.48)], [6, 5, 5], 5), '#3a4a4c', { line: 2.4, dark: 0.3, soft: 5 });
  part(g, curve([Q(5.82, 1.38), Q(5.9, 1.53), Q(6.0, 1.53), Q(6.05, 1.44)], true, 0.5), '#2f7f6a', { line: 2.8, dark: 0.35, soft: 8 });
  return out();
}

// ------------------------------------------------------------------ painted once: what one sees when the door of the theatre is open
const ROOM = 200,
  /** How deep the far wall of this room is, and how far the leaves of the door go back. */ ROOM_END = 0.6;
function theatreRoom(): Painting {
  const [x0, x1, top] = [0.6, 5.9, 3.3],
    { c, g } = sheet((x1 - x0) * ROOM, top * ROOM),
    Q = (x: number, y: number): P2 => [(x - x0) * ROOM, (top - y) * ROOM],
    b = (a: number, y0: number, z: number, y1: number) => poly([Q(a, y0), Q(z, y0), Q(z, y1), Q(a, y1)]),
    o = (line = 2, dark = 0.3, soft = 8) => ({ line, dark, soft });
  // far away things are a little soft
  g.filter = 'blur(1.6px)';
  const e = g.createLinearGradient(0, 0, 0, c.height);
  e.addColorStop(0, '#cfe6e2');
  e.addColorStop(0.5, '#e6f5f0');
  e.addColorStop(1, '#9cc4bd');
  g.fillStyle = e;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(70,120,116,.28)';
  g.lineWidth = 1.5;
  for (let x = x0; x < x1; x += 0.22) g.strokeRect(...Q(x, top), 0.22 * ROOM, top * ROOM);
  for (let y = 0; y < top; y += 0.22) g.strokeRect(0, Q(0, y)[1], c.width, 0.22 * ROOM);
  // the big round lamp on its arm
  part(g, tube([Q(3.9, 3.3), Q(3.86, 2.55), Q(3.4, 2.38)], [7, 6, 5], 5), '#8fa0a4', o());
  part(g, oval(...Q(3.3, 2.22), 0.42 * ROOM, 0.17 * ROOM), '#b9c8cb', o(3, 0.4, 12));
  part(g, oval(...Q(3.3, 2.18), 0.37 * ROOM, 0.125 * ROOM), '#ffffff', o(2, 0.05, 6));
  for (const [x, y] of [[-0.2, 0], [0, 0.035], [0.2, 0], [0, -0.04]]) glowAt(g, ...Q(3.3 + x, 2.18 + y), 0.15 * ROOM, '#fffbe8', 0.9);
  // the table with the green sheet, somebody lies there
  part(g, b(2.5, 0.1, 2.62, 0.7), '#8d9ba0', o());
  part(g, b(4.0, 0.1, 4.12, 0.7), '#8d9ba0', o());
  part(g, curve([Q(2.25, 0.78), Q(2.35, 1.0), Q(2.8, 1.12), Q(3.5, 1.16), Q(4.1, 1.05), Q(4.3, 0.98), Q(4.32, 0.5), Q(2.24, 0.48)], true, 0.5), '#3f8f80', {
    ...o(3, 0.45, 20),
    inside: () => {
      g.strokeStyle = 'rgba(16,60,54,.4)';
      g.lineWidth = 4;
      for (let i = 0; i < 8; i++) g.stroke(curve([Q(2.45 + i * 0.25, 1.06), Q(2.4 + i * 0.255, 0.8), Q(2.46 + i * 0.255, 0.5)], false).path);
    },
  });
  // the monitor with its green line, the stand with a bottle
  part(g, tube([Q(4.72, 0.05), Q(4.72, 1.2)], [5, 5], 3), '#7f8d92', o());
  part(g, b(4.46, 1.2, 4.98, 1.58), '#27343a', o(3, 0.3, 8));
  g.strokeStyle = '#5dffa6';
  g.lineWidth = 3;
  g.stroke(curve([Q(4.5, 1.38), Q(4.62, 1.38), Q(4.66, 1.5), Q(4.71, 1.28), Q(4.75, 1.38), Q(4.94, 1.38)], false, 0.1).path);
  part(g, tube([Q(2.0, 0.05), Q(2.0, 1.95)], [5, 4], 3), '#8d9ba0', o());
  part(g, curve([Q(1.93, 1.9), Q(2.07, 1.9), Q(2.06, 1.66), Q(1.94, 1.66)], true, 0.4), '#d4ecf0', o(2, 0.2, 5));
  return { c, S: ROOM, x: x0, top };
}

// ------------------------------------------------------------------ painted once: the floor, and what stands near the camera
const GROUND = 300;
const DEEP = 700;
/** Polished stone with small chips. The squares and the red line are drawn live: their edges stay sharp. */
function floor(): Canvas {
  const w = (RIGHT - LEFT) * GROUND,
    { c, g } = sheet(w, DEEP),
    r = rng(41);
  const e = g.createLinearGradient(0, 0, 0, DEEP);
  e.addColorStop(0, '#8fa09b');
  e.addColorStop(0.5, '#a9b8b2');
  e.addColorStop(1, '#84948f');
  g.fillStyle = e;
  g.fillRect(0, 0, w, DEEP);
  for (let i = 0; i < 15000; i++) {
    const y = r() * DEEP,
      q = 0.7 + r() * 1.9;
    g.fillStyle = ['rgba(52,70,70,.42)', 'rgba(240,248,244,.5)', 'rgba(126,96,78,.34)'][Math.floor(r() * 3)];
    g.fillRect(r() * w, y, q * 1.6, q * 0.8);
  }
  // it was mopped this evening: streaks
  strokes(g, [0, 0, w, DEEP], 260, 420, 26, () => '#dff0ec', { seed: 9, a: 0.1, spread: 0.12 });
  return c;
}

/** The end of a bed on wheels with a white sheet, and a stand with a bottle: very near and a little out of focus. */
function near(): Canvas {
  const { c, g } = sheet(3600, 1160);
  g.filter = 'blur(7px)';
  const steel = { line: 0, dark: 0.55, soft: 16, rim: 9, lit: 0.5, shine: '#eefaff' },
    dark = '#54646a';
  // right: the bed
  part(g, tube([[2792, 1200], [2792, 860], [2812, 838], [3640, 838]], [13, 13, 13, 13], 5), dark, steel);
  for (let i = 0; i < 7; i++) part(g, tube([[2900 + i * 110, 840], [2900 + i * 110, 1010]], [8, 8], 3), dark, steel);
  part(g, curve([[2822, 1010], [2850, 955], [3060, 930], [3640, 925], [3640, 1060], [2826, 1060]], true, 0.5), '#dfe9ea', { ...steel, dark: 0.35 });
  part(g, curve([[2812, 1050], [3640, 1040], [3640, 1200], [2850, 1200]], true, 0.3), '#7fa9ad', {
    ...steel,
    inside: () => {
      for (let i = 0; i < 9; i++) {
        g.strokeStyle = 'rgba(30,66,72,.4)';
        g.lineWidth = 9;
        g.stroke(curve([[2880 + i * 90, 1050], [2872 + i * 92, 1130], [2890 + i * 92, 1200]], false).path);
      }
    },
  });
  // left: the stand
  part(g, tube([[742, 1200], [742, 50]], [9, 8], 3), dark, steel);
  part(g, tube([[668, 84], [680, 52], [742, 48], [804, 52], [816, 84]], [6, 6, 6, 6, 6], 4), dark, steel);
  part(g, curve([[636, 92], [706, 92], [712, 262], [692, 306], [650, 306], [630, 262]], true, 0.6), '#cfe6ec', {
    ...steel,
    dark: 0.3,
    inside: () => {
      g.fillStyle = 'rgba(110,186,212,.6)';
      g.fillRect(620, 158, 110, 160);
    },
  });
  part(g, tube([[671, 306], [668, 520], [700, 820], [694, 1200]], [3, 3, 3, 3], 3), '#bcd6dc', { line: 0, dark: 0, lit: 0 });
  return c;
}

// ------------------------------------------------------------------ drawn for every picture
const TUBES = [-3.55, 0.35, 3.75];
/** How bright a tube is now. The middle one of the far corridor and the left one here are old: they flicker now and then. */
const tubeOn = (T: number, i: number) => (i === 0 ? (noise1(T * 0.7, 3) > 0.32 ? 0.35 + 0.65 * (rnd(Math.floor(T * 14)) > 0.45 ? 1 : 0) : 1) : 1);

function ceiling(s: Stage) {
  const { g, T, W } = s,
    y = (d: number) => s.y(HIGH, d),
    a = y(WALL);
  if (a < 0) return;
  const b = y(1.5),
    e = g.createLinearGradient(0, b, 0, a);
  e.addColorStop(0, '#6f8084');
  e.addColorStop(1, '#a9b7b4');
  g.fillStyle = e;
  g.fillRect(0, Math.min(0, b), W, a - Math.min(0, b) + 2);
  g.strokeStyle = 'rgba(46,64,68,.45)';
  g.lineWidth = 1.5 * s.u;
  for (let x = LEFT; x <= RIGHT; x += 0.6) {
    g.beginPath();
    g.moveTo(s.x(x, WALL), a);
    g.lineTo(s.x(x, 1.5), b);
    g.stroke();
  }
  for (const z of [-0.65, -0.05, 0.55, 1.15]) {
    const q = y(depthOf(z));
    g.beginPath();
    g.moveTo(0, q);
    g.lineTo(W, q);
    g.stroke();
  }
  TUBES.forEach((x, i) => {
    const d = depthOf(-0.35),
      k = s.v.k * d,
      on = tubeOn(T, i) * (1 - s.is('andhera')),
      [x0, x1, t] = [s.x(x - 0.62, d), s.x(x + 0.62, d), s.y(HIGH - 0.07, d)];
    g.fillStyle = '#d9dfda';
    g.fillRect(x0 - 0.03 * k, t - 0.075 * k, x1 - x0 + 0.06 * k, 0.06 * k);
    g.fillStyle = css(mixc('#8d9a9c', '#ffffff', on));
    g.beginPath();
    g.roundRect(x0, t - 0.022 * k, x1 - x0, 0.045 * k, 0.02 * k);
    g.fill();
    g.save();
    g.globalCompositeOperation = 'screen';
    for (const q of [-0.45, -0.15, 0.15, 0.45]) glowAt(g, s.x(x + q, d), t, 0.55 * k, COLD, 0.34 * on);
    g.restore();
  });
}

/** A fan that turns slowly: in these corridors it always turns. */
function fan(s: Stage, x: number) {
  const { g, T } = s,
    d = depthOf(-0.15),
    k = s.v.k * d,
    X = s.x(x, d),
    Y = s.y(2.72, d);
  if (Y < -0.2 * k) return;
  g.strokeStyle = '#59686b';
  g.lineWidth = 0.022 * k;
  g.beginPath();
  g.moveTo(X, s.y(HIGH, d));
  g.lineTo(X, Y);
  g.stroke();
  for (let n = 0; n < 3; n++)
    for (let j = 0; j < 3; j++) {
      // three pictures of each wing: it is too fast for the eye
      const a = T * 7 + (n * TAU) / 3 - j * 0.13;
      g.save();
      g.globalAlpha = 0.5 - j * 0.15;
      g.translate(X, Y);
      g.scale(1, 0.13);
      g.rotate(a);
      g.fillStyle = '#6c7c7f';
      g.fillRect(0.08 * k, -0.055 * k, 0.52 * k, 0.11 * k);
      g.restore();
    }
  part(g, oval(X, Y, 0.1 * k, 0.05 * k), '#8b9a9c', { line: 1.6 * s.u, dark: 0.4, soft: 5 * s.u, rim: 2 * s.u });
}

/** The lamps of the long corridor, and the nurse who goes through it. */
function hallLife(s: Stage) {
  const { g, T } = s,
    at = (u: number, y: number, t: number): P2 => {
      const [x, v] = inHall(u, y, t);
      return [s.x(x, WALL), s.y(v, WALL)];
    },
    k = s.v.k * WALL,
    dark = 1 - s.is('andhera');
  g.save();
  g.beginPath();
  g.rect(s.x(HALL.a, WALL), s.y(HALL.high, WALL), (HALL.b - HALL.a) * k, HALL.high * k);
  g.clip();
  // she comes out of a ward, goes away from us and is gone
  const way = ((T + 3) % 15) / 12;
  if (way < 1) nurse(s, at, lerp(0.16, 0.74, way), way);
  [0.06, 0.3, 0.56, 0.84].forEach((t, i) => {
    const on = (i === 2 ? (noise1(T * 1.3, 8) > 0.1 ? 0.15 : 0.9) : 1) * dark,
      q = far(t);
    g.fillStyle = css(mixc('#8d9a9c', '#ffffff', on));
    g.fill(poly([at(-0.16, 3.0, t), at(0.16, 3.0, t), at(0.16, 3.0, t + 0.07), at(-0.16, 3.0, t + 0.07)]).path);
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, ...at(0, 2.95, t + 0.03), 0.9 * q * k, COLD, 0.5 * on);
    // the floor is a dim mirror
    g.globalAlpha = 0.5 * on;
    const [mx, my] = at(0, 0, t + 0.04);
    g.translate(mx, my);
    g.scale(1, 1.7);
    glowAt(g, 0, 0, 0.42 * q * k, COLD, 0.55);
    g.restore();
  });
  g.save();
  g.globalCompositeOperation = 'screen';
  glowAt(g, ...at(0, 2.54, 1), 0.22 * k, '#4dff9c', 0.5);
  g.restore();
  g.restore();
}

const NURSE = { name: 'nurse', sex: 'f', age: 'young', build: 'thin', skin: '#c98d5e', hair: 'bun', outfit: 'kameez', colors: ['#f2f5f3', '#2f8c86', '#2f8c86'], wears: ['stethoscope'], comic: true } as unknown as Look;
function nurse(s: Stage, at: (u: number, y: number, t: number) => P2, t: number, way: number) {
  const { g } = s,
    q = far(t),
    k = s.v.k * WALL * q,
    [x, y] = at(0.18, 0, t),
    show = smooth(clamp(way * 9)) * smooth(clamp((1 - way) * 9));
  const b = comicBody(POSES.stand, { look: NURSE, size: 0.95, turn: 176, T: s.T, seed: 5, talk: 0, steps: { phase: (s.T * 0.95) % 1, stride: 1.2, run: false, way: 180, much: 1 } });
  g.save();
  g.globalAlpha = show;
  g.fillStyle = 'rgba(20,40,44,.35)';
  g.beginPath();
  g.ellipse(x, y, 0.26 * k, 0.04 * k, 0, 0, TAU);
  g.fill();
  const pen: Pen = {
    g, P: p => [x + p[0] * k, y - p[1] * k], k, line: 0.8 * s.u, light: [x, y - 4 * k], b, look: NURSE,
    face: { mood: 'calm', yaw: 0, pitch: 0, tilt: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, t: s.T, dir: 1, size: 0.95,
  } as Pen;
  drawComic(pen, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 });
  g.restore();
}

/** Light and shadows behind the round windows, and the red lamp over the door: as long as it burns, they operate. */
/** Opens a leaf of the door: 0 = shut, 1 = it stands far back in the room. Both leaves are the painted ones of the wall, in narrow strips that get smaller. */
function openDoor(s: Stage, open: number) {
  const { a, b, high } = DOOR,
    m = (a + b) / 2,
    k = s.v.k * WALL,
    [X0, X1, Y0, Y1] = [s.x(a, WALL), s.x(b, WALL), s.y(high, WALL), s.y(0.012, WALL)],
    on = 0.25 + 0.75 * s.is('lal-batti'),
    wallPic = s.sheet('wall');
  s.g.save();
  s.g.beginPath();
  s.g.rect(X0, Y0, X1 - X0, Y1 - Y0);
  s.g.clip();
  const g = s.g;
  g.fillStyle = '#a9cbc5';
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  // the floor of the room comes to us
  const back = s.y(0, ROOM_END),
    e = g.createLinearGradient(0, back, 0, Y1);
  e.addColorStop(0, '#8db8b0');
  e.addColorStop(1, '#cfe5df');
  g.fillStyle = e;
  g.fillRect(X0, back, X1 - X0, Y1 - back);
  s.painting(g, 'theatre-room', ROOM_END);
  g.fillStyle = `rgba(40,70,74,${0.5 * (1 - on)})`;
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  g.globalCompositeOperation = 'screen';
  glowAt(g, s.x(3.3, ROOM_END), s.y(2.3, ROOM_END), 1.9 * k, '#f2fff8', 0.55 * on);
  g.restore();
  // who is in the room is seen only through the opening
  const turn = open * 1.32,
    zw = -1.25,
    half = m - 0.006 - a,
    N = 48;
  const leafs = (front: boolean) =>
    s.lit(front ? 'leaf' : 'leaf-back', WALL, q => {
      q.imageSmoothingQuality = 'medium';
      for (const [from, dir] of [[a, 1], [b, -1]] as const) {
        const at = (u: number): [number, number] => [s.x(from + dir * half * u * Math.cos(turn), depthOf(zw - half * u * Math.sin(turn))), depthOf(zw - half * u * Math.sin(turn))],
          [p0, p1] = [at(0), at(1)];
        // the true shape of the leaf cuts the strips, so its upper edge has no steps
        q.save();
        q.beginPath();
        for (const [x, y] of [[p0[0], s.y(high, p0[1])], [p1[0], s.y(high, p1[1])], [p1[0], s.y(0, p1[1])], [p0[0], s.y(0, p0[1])]]) q.lineTo(x, y);
        q.clip();
        for (let i = N - 1; i >= 0; i--) {
          const [xa, da] = at(i / N),
            [xb, db] = at((i + 1) / N),
            u0 = from + dir * half * (dir > 0 ? i / N : (i + 1) / N),
            [l, w] = [Math.min(xa, xb), Math.abs(xb - xa)],
            y0 = Math.min(s.y(high, da), s.y(high, db)),
            y1 = Math.max(s.y(0, da), s.y(0, db));
          q.drawImage(wallPic.c, (u0 - wallPic.x) * wallPic.S, (wallPic.top - high) * wallPic.S, (half / N) * wallPic.S, high * wallPic.S, l - 0.4, y0, w + 0.8, y1 - y0);
        }
        // a leaf that stands across the light is darker
        q.fillStyle = `rgba(10,34,40,${0.34 * Math.sin(turn)})`;
        q.fillRect(Math.min(p0[0], p1[0]) - 2, 0, Math.abs(p1[0] - p0[0]) + 4, s.H);
        q.restore();
      }
    }, { tone: 'wall' });
  leafs(false);
  g.save();
  g.beginPath();
  g.rect(X0, Y0, X1 - X0, s.H - Y0);
  g.clip();
  s.people(q => q.z < -1.2);
  g.restore();
  // the white light falls out on the floor of the corridor
  g.save();
  g.globalCompositeOperation = 'screen';
  glowAt(g, s.x(m, WALL), s.y(1.2, WALL), 2.1 * k, '#eafff6', 0.1 * on * open);
  g.restore();
}
/** The light of the open theatre on the floor before it. */
function doorLight(s: Stage) {
  const open = s.is('darwaza') * (0.25 + 0.75 * s.is('lal-batti'));
  if (open < 0.01) return;
  const { g } = s,
    w = ((DOOR.b - DOOR.a) / 2) * (0.25 + 0.75 * smooth(open)),
    m = (DOOR.a + DOOR.b) / 2,
    at = (x: number, z: number): P2 => [s.x(x, depthOf(z)), s.y(0, depthOf(z))],
    e = g.createLinearGradient(0, at(0, -1.25)[1], 0, at(0, 0.7)[1]);
  e.addColorStop(0, `rgba(240,255,248,${0.6 * open})`);
  e.addColorStop(1, 'rgba(240,255,248,0)');
  g.save();
  g.globalCompositeOperation = 'screen';
  g.filter = `blur(${0.03 * s.v.k}px)`;
  g.fillStyle = e;
  g.fill(poly([at(m - w, -1.25), at(m + w, -1.25), at(m + w * 1.55, 0.7), at(m - w * 1.55, 0.7)]).path);
  g.restore();
}

/** The telephone: its receiver lies there, shakes while it rings, or is in the hand of somebody; then the cord goes up to it. */
const PHONE = { x: 5.055, y: 1.185, d: 0.9 };
function receiverLies(s: Stage, g: Ctx) {
  if (s.is('telephone') > 0.5) return;
  const k = s.v.k * PHONE.d,
    ring = s.is('ghanti') * (Math.sin(s.T * 1.9) > -0.2 ? 1 : 0),
    shake = ring * Math.sin(s.T * 70) * 0.05;
  drawReceiver({ g, line: 0.0075 * k }, [s.x(PHONE.x, PHONE.d), s.y(PHONE.y + 0.012 * Math.abs(shake) * 8, PHONE.d)], 0.27 * k, Math.PI / 2 + shake);
}
function cord(s: Stage) {
  if (s.is('telephone') <= 0.5) return;
  const who = s.now.actors.find(q => q.shown > 0.5 && (q.doing.held.Right?.name === 'receiver' || q.doing.held.Left?.name === 'receiver'));
  if (!who) return;
  const b = s.cordOf(who);
  if (!b) return;
  const a: P2 = [s.x(4.93, PHONE.d), s.y(1.07, PHONE.d)],
    { g } = s,
    k = s.v.k,
    low = Math.max(a[1], b[1]) + 0.1 * k,
    curls = Math.round((Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.2 * k) / (0.016 * k)),
    N = curls * 12;
  // a rubber cord in curls: first its dark edge, then the red
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      q = u * curls * TAU,
      r = 0.0085 * k * smooth(Math.min(u, 1 - u) * 14);
    g.lineTo(lerp(a[0], b[0], u) + Math.cos(q) * r, lerp(a[1], b[1], u) + (low - lerp(a[1], b[1], 0.5)) * 1.92 * u * (1 - u) + Math.sin(q) * r);
  }
  for (const [color, wide] of [['#3a0d0b', 0.0075], ['#a8281f', 0.0038]] as const) {
    g.strokeStyle = color;
    g.lineWidth = Math.max(1, wide * k);
    g.stroke();
  }
  g.restore();
}

function theatreLight(s: Stage) {
  const { g, T } = s,
    k = s.v.k * WALL,
    on = s.is('lal-batti'),
    dark = s.is('andhera'),
    m = (DOOR.a + DOOR.b) / 2;
  const open = s.is('darwaza'),
    turn = open * 1.32;
  for (const [from, dir] of [[DOOR.a, 1], [DOOR.b, -1]]) {
    const half = m - DOOR.a,
      d = depthOf(-1.25 - (half / 2) * Math.sin(turn)),
      x = from + dir * (half / 2) * Math.cos(turn),
      X = s.x(x, d),
      Y = s.y(1.56, d);
    if (open > 0.8) continue;
    g.save();
    g.beginPath();
    g.ellipse(X, Y, 0.185 * k * Math.cos(turn), 0.185 * k * (d / WALL), 0, 0, TAU);
    g.clip();
    g.fillStyle = css(mixc('#4b6468', '#f3fff8', on * (1 - 0.6 * dark) * 0.9 + 0.1));
    g.fillRect(X - k, Y - k, 2 * k, 2 * k);
    // somebody moves behind the frosted glass
    if (on > 0.05 && open < 0.05) {
      g.filter = `blur(${0.022 * k}px)`;
      g.fillStyle = `rgba(46,110,104,${0.5 * on})`;
      const q = x + 0.16 * Math.sin(T * 0.5 + x) + 0.05 * noise1(T * 0.8, x);
      g.beginPath();
      g.arc(s.x(q, WALL), Y - 0.0 * k, 0.062 * k, 0, TAU);
      g.fill();
      g.beginPath();
      g.ellipse(s.x(q, WALL), Y + 0.19 * k, 0.15 * k, 0.13 * k, 0, 0, TAU);
      g.fill();
    }
    g.restore();
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, X, Y, 0.55 * k, '#e9fff6', 0.3 * on * (1 - open));
    g.restore();
  }
  // the red lamp
  const [x0, x1, y0, y1] = [m - 0.62, m + 0.62, 2.79, 3.0],
    X = s.x(x0, WALL),
    Y = s.y(y1, WALL),
    w = (x1 - x0) * k,
    h = (y1 - y0) * k,
    beat = on * (0.9 + 0.1 * Math.sin(T * 2.4));
  g.fillStyle = '#20282a';
  g.fillRect(X - 0.02 * k, Y - 0.02 * k, w + 0.04 * k, h + 0.04 * k);
  g.fillStyle = css(mixc('#4a1a18', '#e8231a', beat));
  g.fillRect(X, Y, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${0.125 * k}px StudioLabel`;
  g.fillStyle = css(mixc('#7d4a46', '#fff3e6', beat));
  g.fillText('ऑपरेशन जारी है', s.x(m, WALL), Y + h * 0.58);
  g.save();
  g.globalCompositeOperation = 'screen';
  for (const q of [-0.45, 0, 0.45]) glowAt(g, s.x(m + q, WALL), Y + h / 2, 0.75 * k, RED, 0.42 * beat);
  g.restore();
}

/** The squares of the floor, and the red line that leads to the operation theatre. */
function tiles(s: Stage) {
  const { g, u } = s,
    at = (x: number, z: number): P2 => [s.x(x, depthOf(z)), s.y(0, depthOf(z))],
    zs = [-1.25, -0.85, -0.35, 0.15, 0.65, 1.15, 1.65, 2.15, 2.65, 3.15];
  if (s.y(0, WALL) >= s.H) return;
  g.save();
  for (let j = 0; j + 1 < zs.length; j++)
    for (let x = LEFT, i = 0; x < RIGHT; x += 0.5, i++) {
      const h = rnd(i * 31 + j * 7),
        light = (i + j) % 2 ? 0.05 + 0.05 * h : 0;
      if (!light || at(x + 0.5, zs[j])[0] < 0 || at(x, zs[j])[0] > s.W) continue;
      g.fillStyle = `rgba(226,246,240,${light})`;
      g.fill(poly([at(x, zs[j]), at(x + 0.5, zs[j]), at(x + 0.5, zs[j + 1]), at(x, zs[j + 1])]).path);
    }
  g.fillStyle = 'rgba(176,44,34,.62)';
  g.fill(poly([at(LEFT, -0.6), at(3.05, -0.6), at(3.05, -0.72), at(3.5, -0.545), at(3.05, -0.37), at(3.05, -0.49), at(LEFT, -0.49)]).path);
  g.strokeStyle = 'rgba(30,48,50,.42)';
  g.lineWidth = 1.5 * u;
  g.beginPath();
  for (let x = LEFT; x <= RIGHT; x += 0.5) {
    g.moveTo(...at(x, -1.25));
    g.lineTo(...at(x, 3.15));
  }
  for (const z of zs) {
    g.moveTo(...at(LEFT, z));
    g.lineTo(...at(RIGHT, z));
  }
  g.stroke();
  g.restore();
}

/** The wall and the chairs stand upside down in the polished floor, soft and dim. */
function mirror(s: Stage) {
  const { g, W, H } = s,
    top = s.y(0, WALL),
    small = 1 / 5; // a small sheet is soft by itself, and quick
  if (top >= H) return;
  const b = s.blank('mirror', Math.ceil(W * small), Math.ceil(H * small)),
    flip = (d: number, draw: () => void) => {
      b.g.save();
      b.g.scale(small, small);
      b.g.translate(0, 2 * s.y(0, d));
      b.g.scale(1, -1);
      draw();
      b.g.restore();
    };
  flip(WALL, () => s.painting(b.g, 'wall', WALL));
  flip(0.9, () => s.painting(b.g, 'counter', 0.9));
  flip(CHAIRS, () => s.painting(b.g, 'chairs', CHAIRS));
  const e = b.g.createLinearGradient(0, top, 0, top + 1.25 * s.v.k);
  e.addColorStop(0, 'rgba(0,0,0,1)');
  e.addColorStop(1, 'rgba(0,0,0,0)');
  b.g.save();
  b.g.scale(small, small);
  b.g.globalCompositeOperation = 'destination-in';
  b.g.fillStyle = e;
  b.g.fillRect(0, 0, W, H);
  b.g.restore();
  g.save();
  g.beginPath();
  g.rect(0, top, W, H - top);
  g.clip();
  g.globalAlpha = 0.34 * (1 - 0.7 * s.is('andhera'));
  g.drawImage(b.c, 0, 0, W * small, H * small, 0, 0, W, H);
  g.restore();
}

/** The polished floor gives the lamps back: long soft lines that come towards us. */
function shine(s: Stage) {
  const { g, T, H } = s,
    on = s.is('lal-batti'),
    dark = 1 - s.is('andhera'),
    k = s.v.k,
    top = s.y(0, WALL);
  if (top >= H) return;
  const streak = (x: number, y: number, wide: number, long: number, col: string, a: number) => {
    const X = s.x(x, 0.92);
    g.save();
    g.translate(X, top + y * k);
    g.scale(wide, long);
    glowAt(g, 0, 0, k, col, a);
    g.restore();
  };
  g.save();
  g.beginPath();
  g.rect(0, top, s.W, H - top);
  g.clip();
  g.globalCompositeOperation = 'screen';
  TUBES.forEach((x, i) => {
    streak(x, 0.2, 0.75, 0.3, COLD, 0.26 * tubeOn(T, i) * dark);
    streak(x, 0.42, 0.34, 0.5, '#ffffff', 0.2 * tubeOn(T, i) * dark);
  });
  streak(HALL.mid, 0.02, 0.5, 0.42, '#d8f6ff', 0.34 * dark);
  const m = (DOOR.a + DOOR.b) / 2;
  streak(m, 0.06, 0.95, 0.42, RED, 0.42 * on);
  for (const x of [(DOOR.a + m) / 2, (DOOR.b + m) / 2]) streak(x, 0.05, 0.16, 0.34, '#e9fff6', 0.3 * on);
  g.restore();
  // the wall stands in the floor too: a dark green band near the skirting
  const e = g.createLinearGradient(0, top, 0, top + 0.28 * k);
  e.addColorStop(0, 'rgba(38,74,70,.42)');
  e.addColorStop(1, 'rgba(38,74,70,0)');
  g.fillStyle = e;
  g.fillRect(0, top, s.W, 0.28 * k);
}

function under(s: Stage, x: number, half: number, d: number, strong = 0.45) {
  const { g } = s,
    k = s.v.k * d;
  g.save();
  g.filter = `blur(${0.028 * k}px)`;
  g.fillStyle = `rgba(14,30,34,${strong})`;
  g.beginPath();
  g.ellipse(s.x(x, d), s.y(0.005, d), half * k, 0.055 * k, 0, 0, TAU);
  g.fill();
  g.restore();
}

/** Drops in the bottle of the stand by the wall. */
function drip(s: Stage) {
  const { g, T } = s,
    d = 0.86,
    k = s.v.k * d,
    u = (T * 1.1) % 1;
  g.strokeStyle = 'rgba(210,232,238,.8)';
  g.lineWidth = 0.008 * k;
  g.beginPath();
  g.moveTo(s.x(-3.63, d), s.y(1.52, d));
  g.bezierCurveTo(s.x(-3.63, d), s.y(1.1, d), s.x(-3.75, d), s.y(0.9, d), s.x(-3.7, d), s.y(0.72, d));
  g.stroke();
  g.fillStyle = 'rgba(190,236,250,.95)';
  g.beginPath();
  g.ellipse(s.x(-3.63, d), s.y(1.5 - 0.1 * u * u, d), 0.006 * k, 0.011 * k, 0, 0, TAU);
  g.fill();
}

function darkness(s: Stage) {
  const dark = s.is('andhera');
  if (dark <= 0) return;
  const { g, W, H } = s;
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = css(mixc('#ffffff', '#1f2f4a', dark));
  g.fillRect(0, 0, W, H);
  g.restore();
}

const aspatal: PaintPlace = {
  name: 'अस्पताल',
  note: 'the corridor before the operation theatre at night: cold tube lights, steel chairs, the door with the red lamp, a long empty corridor behind',
  indoor: true,
  camera: { x: 0.3 },
  reach: [-5.4, 6.6],
  gloom: 0.42,
  seats: true,
  seat: 0.44,
  floor: 'stone',
  sounds: ['room', 'tubes'],
  noises: [
    { name: 'monitor', every: 1.9, gain: -13, at: -2.1 },
    { name: 'tick', every: 1, gain: -17, at: 0.98 },
  ],
  spots: {
    'chair-1': { x: -0.3, z: 0, face: 'viewer', note: 'first steel chair, next to the long corridor. Act: sit' },
    'chair-2': { x: 0.25, z: 0, face: 'viewer', note: 'second steel chair. Act: sit' },
    'chair-3': { x: 0.8, z: 0, face: 'viewer', note: 'third steel chair. Act: sit' },
    'chair-4': { x: 1.35, z: 0, face: 'viewer', note: 'last steel chair, next to the door. Act: sit' },
    door: { x: 1.95, z: 0.1, face: 'right', note: 'before the door of the operation theatre' },
    'door-out': { x: 3.25, z: -0.1, face: 'viewer', note: 'somebody who comes out of the theatre' },
    hall: { x: -2.1, z: 0, face: 'right', note: 'before the long corridor' },
    'at-door': { x: 2.72, z: -0.75, face: 'right', note: 'close to the door: from here a hand reaches it (touch darwaza)' },
    inside: { x: 3.25, z: -2.1, face: 'viewer', note: 'in the theatre, seen through the open door' },
    switch: { x: -0.86, z: -0.75, face: 'right', note: 'next to the switch board (touch bijli)' },
    counter: { x: 4.5, z: 0.05, face: 'right', note: 'at the counter: from here a hand reaches the telephone (take telephone)' },
    window: { x: -4.6, z: 0, face: 'left', note: 'at the window, next to the wheelchair' },
    'out-left': { x: -7.2, face: 'right', note: 'outside of the picture on the left' },
    'out-right': { x: 7.2, face: 'left', note: 'outside of the picture on the right' },
  },
  things: {
    'lal-batti': 'the red lamp over the door: it burns from the beginning, hide = the operation is over (show, hide)',
    andhera: 'the light of the corridor fails (move, value 0 to 1)',
    darwaza: 'the door of the theatre swings open into the bright room (door or move, value 0 to 1)',
    telephone: 'the receiver is gone from the telephone (take and put do this)',
    ghanti: 'the telephone rings: the receiver shakes (move, value 1, then 0; take the sound "phone" too)',
    ghadi: 'the time on the clock (move, value in hours: 22.75 = quarter to eleven at night)',
  },
  touch: {
    darwaza: { at: [3.13, 1.17, -1.25], note: 'the steel plate of the theatre door: a push and it swings open. Stand at "at-door"', hand: 'stop', then: { name: 'darwaza', value: 1, dur: 0.9, other: 0 }, sound: ['creak', -9] },
    bijli: { at: [-0.35, 1.45, -1.25], note: 'the switch board: the light of the corridor goes out, the next touch brings it back. Stand at "switch"', hand: 'point', then: { name: 'andhera', value: 1, dur: 0.12, other: 0 }, sound: ['switch', -3] },
    telephone: { at: [4.97, 1.2, -0.55], note: 'the red telephone: "take" and "put" its receiver. Stand at "counter"', hand: 'hold', gives: 'receiver', sound: ['switch', -8] },
  },
  tones: {
    night: {
      wall: ['#e9f1ee', '#c9d8d6'],
      things: ['#e6eeee', '#bccccc'],
      ground: ['#d3dfdd', '#a9bab9'],
      people: ['#eef3f1', '#c3cfcf'],
      moon: ['#dcefff', '#dcefff'],
      rim: ['#dff4ff', '#dff4ff'],
    },
  },
  lamps: [
    { id: 'tube-left', at: [-3.5, 2.95, 0.1], color: COLD, power: 0.95, flicker: 0.05 },
    { id: 'tube-middle', at: [0.35, 2.95, 0.1], color: COLD, power: 1.25, flicker: 0.02 },
    { id: 'lal-batti', at: [3.25, 2.85, -0.9], color: RED, power: 0.55, flicker: 0.04 },
    { id: 'desk-lamp', at: [5.9, 1.4, -0.5], color: '#ffc27a', power: 0.6, flicker: 0.02 },
  ],
  paint(): Record<string, Painting> {
    return {
      wall: { c: wall(), S, x: LEFT, top: HIGH },
      chairs: chairs(),
      wheels: wheels(),
      counter: counter(),
      'theatre-room': theatreRoom(),
      ground: { c: floor(), S: GROUND, x: LEFT, top: 0 },
      front: { c: near(), S: 1, x: 0, top: 0 },
    };
  },
  draw(s) {
    s.lit('wall', WALL, g => s.painting(g, 'wall', WALL));
    ceiling(s);
    hallLife(s);
    const open = s.is('darwaza');
    if (open > 0.004) openDoor(s, open);
    theatreLight(s);
    clockHands(s, 0.98, 2.36);
    s.ground('ground', { from: WALL });
    mirror(s);
    tiles(s);
    shine(s);
    doorLight(s);
    fan(s, 1.95);
    under(s, -4.0, 0.62, 0.86);
    under(s, 0.52, 1.2, CHAIRS);
    under(s, 6.2, 1.7, 0.9);
    s.lit('things', CHAIRS, g => {
      s.painting(g, 'wheels', 0.86);
      s.painting(g, 'counter', 0.9);
      receiverLies(s, g);
      s.painting(g, 'chairs', CHAIRS);
    });
    drip(s);
    s.people(q => q.z >= -1.2, true); // who is in the theatre is seen only through the open door
    cord(s);
    s.glow(0.3);
    s.dust(14);
    // bed and stand lie at the edges of the usual picture; a camera that goes to the side loses them
    const aside = smooth(clamp(2.2 - Math.abs(s.v.x - 0.4) * 2));
    if (s.v.k < 340 * s.u && aside > 0.01) {
      s.g.globalAlpha = aside;
      s.curtain('front', 1.75, 0.3);
      s.g.globalAlpha = 1;
    }
    darkness(s);
  },
};

export const places = { aspatal };
