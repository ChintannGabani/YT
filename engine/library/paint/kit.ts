// The drawing tools of the painted look: smooth lines, ink outlines, light and shadow inside a shape, and brush strokes.
// Nothing here knows a story. People, places and things are made with these tools.
import { Path2D, PathOp } from '@napi-rs/canvas';
import { newCanvas, type Canvas, type Ctx } from '../../src/draw.ts';
import { TAU, clamp, css, hex, lerp, rng, rnd, shade, smooth, type RGB } from '../../src/util.ts';

export { Path2D };
export type P2 = [number, number];
export type V3 = [number, number, number];
export type Color = string | RGB;

/** A closed shape: its path and the box around it. */
export interface Shape {
  path: Path2D;
  box: [number, number, number, number];
}

/** A painted sheet with its brush. */
export interface Sheet {
  c: Canvas;
  g: Ctx;
  w: number;
  h: number;
}

export const sheet = (w: number, h: number): Sheet => {
  const c = newCanvas(Math.ceil(w), Math.ceil(h));
  return { c, g: c.getContext('2d'), w: Math.ceil(w), h: Math.ceil(h) };
};

// ------------------------------------------------------------------ points in space
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mid = (a: V3, b: V3, k = 0.5): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** Turns v round an axis. */
export function about(v: V3, axis: V3, angle: number): V3 {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    d = dot(v, axis) * (1 - c),
    x = cross(axis, v);
  return [v[0] * c + x[0] * s + axis[0] * d, v[1] * c + x[1] * s + axis[1] * d, v[2] * c + x[2] * s + axis[2] * d];
}

// ------------------------------------------------------------------ small helpers for moments and chance
/** 0 before a, 1 after b, soft in between. */
export const ease = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const noise2 = (x: number, y: number, s = 0) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j);
  const h = (a: number, b: number) => rnd(a * 1.13 + b * 41.7 + s * 13.1);
  return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v) * 2 - 1;
};

/** Clouds, stains, old plaster: noise in several sizes. */
export const fbm2 = (x: number, y: number, s = 0, rounds = 4) => {
  let v = 0,
    a = 0.5;
  for (let i = 0; i < rounds; i++) {
    v += a * noise2(x, y, s + i);
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return v;
};

// ------------------------------------------------------------------ shapes
const boxOf = (pts: P2[]): Shape['box'] => {
  let a = 1e9,
    b = 1e9,
    c = -1e9,
    d = -1e9;
  for (const [x, y] of pts) {
    a = Math.min(a, x);
    b = Math.min(b, y);
    c = Math.max(c, x);
    d = Math.max(d, y);
  }
  return [a, b, c, d];
};

/** A smooth line through points. The handles stay shorter than their own piece, so thin things do not split at the ends. */
export function curve(pts: P2[], closed = true, k = 1): Shape {
  const p = new Path2D(),
    n = pts.length,
    at = (i: number) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  const hold = (x: number, y: number, most: number): P2 => {
    const l = Math.hypot(x, y);
    return l > most && l > 0 ? [(x * most) / l, (y * most) / l] : [x, y];
  };
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2),
      q = k / 6,
      most = 0.4 * Math.hypot(c[0] - b[0], c[1] - b[1]);
    const u = hold((c[0] - a[0]) * q, (c[1] - a[1]) * q, most),
      v = hold((d[0] - b[0]) * q, (d[1] - b[1]) * q, most);
    p.bezierCurveTo(b[0] + u[0], b[1] + u[1], c[0] - v[0], c[1] - v[1], c[0], c[1]);
  }
  if (closed) p.closePath();
  return { path: p, box: boxOf(pts) };
}

export function poly(pts: P2[]): Shape {
  const p = new Path2D();
  pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
  p.closePath();
  return { path: p, box: boxOf(pts) };
}

export function oval(x: number, y: number, rx: number, ry: number, turn = 0): Shape {
  const p = new Path2D(),
    m = Math.max(rx, ry);
  p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), turn, 0, TAU);
  return { path: p, box: [x - m, y - m, x + m, y + m] };
}

/** A soft tube along points, with its own thickness at every point: arms, legs, sleeves, noses. */
export function tube(pts: P2[], r: number[], round = 5): Shape {
  const L: P2[] = [],
    R: P2[] = [],
    n = pts.length;
  const way = (i: number): P2 => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  for (let i = 0; i < n; i++) {
    const [x, y] = way(i);
    L.push([pts[i][0] - y * r[i], pts[i][1] + x * r[i]]);
    R.push([pts[i][0] + y * r[i], pts[i][1] - x * r[i]]);
  }
  const cap = (i: number, side: number): P2[] => {
    const [x, y] = way(i),
      out: P2[] = [];
    for (let k = 1; k < round; k++) {
      const a = (Math.PI * k) / round - Math.PI / 2,
        c = Math.cos(a) * r[i] * side,
        q = -Math.sin(a) * r[i];
      out.push([pts[i][0] + x * c - y * q, pts[i][1] + y * c + x * q]);
    }
    return out;
  };
  return curve([...L, ...cap(n - 1, 1), ...R.reverse(), ...cap(0, -1).reverse()]);
}

/** The rubber band round many points. */
export function hull(pts: P2[]): P2[] {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    turn = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P2[]) => {
    const h: P2[] = [];
    for (const q of list) {
      while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half(p.reverse())];
}

/** The rubber band round discs [x, y, radius]: a cloth that goes round two legs, a head with its jaw. */
export const wrap = (discs: [number, number, number, number?][], steps = 18): P2[] =>
  hull(
    discs.flatMap(([x, y, rx, ry = rx]) =>
      Array.from({ length: steps }, (_, i): P2 => [x + Math.cos((i / steps) * TAU) * rx, y + Math.sin((i / steps) * TAU) * ry]),
    ),
  );
/** Several shapes melted into one: they get one ink line round all of them and one light. */
export function join(shapes: Shape[]): Shape {
  const p = new Path2D(),
    b: Shape['box'] = [1e9, 1e9, -1e9, -1e9];
  for (const s of shapes) {
    p.op(s.path, PathOp.Union);
    b[0] = Math.min(b[0], s.box[0]);
    b[1] = Math.min(b[1], s.box[1]);
    b[2] = Math.max(b[2], s.box[2]);
    b[3] = Math.max(b[3], s.box[3]);
  }
  return { path: p, box: b };
}

/** What is left of a when b is cut out of it. */
export function without(a: Shape, b: Shape): Shape {
  const p = new Path2D(a.path);
  p.op(b.path, PathOp.Difference);
  return { path: p, box: a.box };
}

// ------------------------------------------------------------------ ink, colour, light
/** The shadow or the shine that runs along the inside of an edge. dx, dy: from which side it comes. */
export function inner(g: Ctx, s: Shape, col: string, blur: number, dx: number, dy: number) {
  const [a, b, c, d] = s.box,
    m = blur * 2 + 60,
    p = new Path2D();
  p.rect(a - m, b - m, c - a + 2 * m, d - b + 2 * m);
  p.addPath(s.path);
  g.save();
  g.shadowColor = col;
  g.shadowBlur = blur;
  g.shadowOffsetX = dx;
  g.shadowOffsetY = dy;
  g.fillStyle = '#000';
  g.fill(p, 'evenodd');
  g.restore();
}

export interface PartLook {
  /** Only a dark shape in this colour: for shadows. */ flat?: string;
  ink?: string;
  line?: number;
  /** Direction to the light on the paper. */ light?: P2;
  /** How soft and how dark the side away from the light is. */ soft?: number;
  dark?: number;
  tone?: string;
  /** Width and strength of the lit edge. */ rim?: number;
  lit?: number;
  shine?: string;
  /** Draws folds, stripes, wrinkles inside the shape. */ inside?: (g: Ctx) => void;
}

export const INK = '#140c12';

/** One drawn part: ink line, colour, dark side, lit edge. */
export function part(g: Ctx, s: Shape, col: Color, o: PartLook = {}) {
  if (o.flat) {
    g.fillStyle = o.flat;
    g.fill(s.path);
    return;
  }
  const { ink = INK, line = 3, light = [0.7, -0.4], soft = 26, dark = 0.62, rim = 7, lit = 0.5, tone = '#1a1028', shine = '#ffd9a0' } = o;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (line) {
    g.strokeStyle = ink;
    g.lineWidth = line * 2;
    g.stroke(s.path);
  }
  g.fillStyle = css(col);
  g.fill(s.path);
  if (!o.inside && !dark && !lit) return;
  g.save();
  g.clip(s.path);
  if (o.inside) o.inside(g);
  if (dark) inner(g, s, css(tone, dark), soft, light[0] * soft * 0.8, light[1] * soft * 0.8);
  if (lit) {
    g.globalCompositeOperation = 'screen';
    inner(g, s, css(shine, lit), rim, -light[0] * rim * 0.9, -light[1] * rim * 0.9);
  }
  g.restore();
}

// ------------------------------------------------------------------ the brush
const KINDS = 7,
  BW = 160,
  BH = 56;
let brushes: Canvas[] | null = null;
const inkOf = new Map<number, Canvas>();

function brush(i: number): Canvas {
  if (!brushes) {
    const r = rng(5);
    brushes = [];
    for (let n = 0; n < KINDS; n++) {
      const s = sheet(BW, BH);
      for (let k = 0; k < 46; k++) {
        const y = 4 + r() * 48,
          e = Math.abs(y - 28) / 28;
        s.g.strokeStyle = `rgba(255,255,255,${(0.25 + 0.7 * r()) * (1 - e * e * 0.7)})`;
        s.g.lineWidth = 0.8 + r() * 2.6;
        const x0 = 2 + r() * 22 + e * 14,
          x1 = 158 - r() * 30 - e * 26;
        s.g.beginPath();
        s.g.moveTo(x0, y + (r() - 0.5) * 3);
        s.g.quadraticCurveTo(80, y + (r() - 0.5) * 5, x1, y + (r() - 0.5) * 3);
        s.g.stroke();
      }
      brushes.push(s.c);
    }
  }
  return brushes[i % KINDS];
}

/** The brush with colour on it. Near colours share one brush, so painting stays fast. */
function dipped(i: number, col: Color): Canvas {
  const q = hex(col as string).map(x => clamp(Math.round(x / 6) * 6, 0, 255)),
    key = (i % KINDS) * 16777216 + q[0] * 65536 + q[1] * 256 + q[2];
  let c = inkOf.get(key);
  if (!c) {
    const s = sheet(BW, BH);
    s.g.drawImage(brush(i), 0, 0);
    s.g.globalCompositeOperation = 'source-in';
    s.g.fillStyle = css(q as RGB);
    s.g.fillRect(0, 0, BW, BH);
    c = s.c;
    if (inkOf.size > 6000) inkOf.clear();
    inkOf.set(key, c);
  }
  return c;
}

/** One stroke of the brush. */
export function dab(g: Ctx, x: number, y: number, long: number, wide: number, turn: number, col: Color, a = 1, kind = 0) {
  g.save();
  g.globalAlpha = clamp(a);
  g.translate(x, y);
  g.rotate(turn);
  g.drawImage(dipped(kind, col), -long / 2, -wide / 2, long, wide);
  g.restore();
}

export interface Strokes {
  seed?: number;
  a?: number;
  spread?: number;
  turn?: (x: number, y: number) => number;
}

/** Fills an area with many strokes. col gives the colour of one stroke, or null for none. */
export function strokes(
  g: Ctx,
  [x0, y0, x1, y1]: [number, number, number, number],
  n: number,
  long: number,
  wide: number,
  col: (x: number, y: number, r: () => number) => Color | null,
  o: Strokes = {},
) {
  const r = rng(o.seed ?? 3);
  for (let k = 0; k < n; k++) {
    const x = lerp(x0, x1, r()),
      y = lerp(y0, y1, r()),
      c = col(x, y, r);
    if (!c) continue;
    const s = 0.6 + r() * 0.8;
    dab(
      g,
      x,
      y,
      long * s,
      wide * s,
      (o.turn ? o.turn(x, y) : 0) + (r() - 0.5) * (o.spread ?? 0.5),
      c,
      (o.a ?? 0.8) * (0.6 + 0.4 * r()),
      Math.floor(r() * KINDS),
    );
  }
}

/** A soft cloud of fog. The tile repeats sideways without a seam. */
export function fogTile(w: number, h: number, seed: number, col: Color, sharp = 1.6, k = 1): Canvas {
  const f = sheet(w, h),
    d = f.g.createImageData(f.w, f.h),
    q = hex(col as string);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x / w) * 4,
        v = (y / h) * 2.2,
        n = lerp(fbm2(u, v, seed, 5), fbm2(u - 4, v, seed, 5), smooth(x / w)),
        e = Math.sin(Math.PI * clamp(y / h)),
        i = (y * f.w + x) * 4;
      d.data[i] = q[0];
      d.data[i + 1] = q[1];
      d.data[i + 2] = q[2];
      d.data[i + 3] = 255 * k * clamp(Math.pow(clamp(n * 0.9 + 0.5), sharp) * e);
    }
  f.g.putImageData(d, 0, 0);
  return f.c;
}

/** A round light that gets weaker to the outside, for "screen" or "lighter". */
export function glowAt(g: Ctx, x: number, y: number, r: number, col: Color, a: number, core = 0.42) {
  if (a <= 0.004 || r < 0.5) return;
  const e = g.createRadialGradient(x, y, 0, x, y, r);
  e.addColorStop(0, css(col, clamp(a)));
  e.addColorStop(0.4, css(shade(col as string, 0.82), clamp(a * core)));
  e.addColorStop(1, css(shade(col as string, 0.7), 0));
  g.fillStyle = e;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
