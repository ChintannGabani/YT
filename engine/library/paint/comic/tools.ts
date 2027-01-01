// Tools for the comic people: thin even lines, flat colour, one soft shadow. (The horror channel has its own people: ../people.ts)
import type { Ctx } from '../../../src/draw.ts';
import { clamp, css, lerp } from '../../../src/util.ts';
import { newCanvas, type Canvas } from '../../../src/draw.ts';
import { Path2D, poly, tube, type Color, type P2, type Shape } from '../kit.ts';
import { toLight, type Pen } from '../pen.ts';

export const LINE = '#1a1013';
/** Colour of every shadow: it is multiplied, so skin stays warm and cloth stays its colour. */
const SHADOW = '#3a2338';

/** Width of a line on the paper. It grows slowly, so a face near the camera is not framed in thick black. */
export const thin = (p: Pen) => (p.line = Math.max(1.15, p.k * 0.0017 + 0.55));

export interface CelLook {
  /** Width of the outline: 1 = usual, 0 = none. */ line?: number;
  /** How dark the side away from the lamp is, and how broad. */ dark?: number;
  soft?: number;
  ink?: string;
  inside?: (g: Ctx) => void;
}

/** One part: outline, flat colour, a soft shadow on the side away from the lamp. */
export function cel(p: Pen, s: Shape, col: Color, o: CelLook = {}) {
  const g = p.g;
  if (p.flat) {
    g.fillStyle = p.flat;
    g.fill(s.path);
    return;
  }
  const { line = 1, dark = 0.34, soft = p.k * 0.02, ink = LINE } = o;
  if (line) outline(p, s, line, ink);
  g.fillStyle = css(col);
  g.fill(s.path);
  if (!dark && !o.inside) return;
  g.save();
  g.clip(s.path);
  o.inside?.(g);
  if (dark) {
    const [x, y] = toLight(p, [(s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2]);
    inner(g, s, css(SHADOW, dark), soft, x * soft * 1.15, y * soft * 0.9);
  }
  g.restore();
}

/** Only the line round a shape. It lies outside of the shape, so the colour that comes after it hides the inner half. */
export function outline(p: Pen, s: Shape, w = 1, ink = LINE) {
  if (p.flat) return;
  const g = p.g;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = ink;
  g.lineWidth = p.line * 2 * w;
  g.stroke(s.path);
}

/** Runs something only outside of some boxes [x0, y0, x1, y1]: the body has no line where a sleeve is sewn on. */
export function except(p: Pen, boxes: [number, number, number, number][], run: () => void) {
  const g = p.g;
  g.save();
  for (const [a, b, c, d] of boxes) {
    const q = new Path2D();
    q.rect(-90000, -90000, 180000, 180000);
    q.rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b));
    g.clip(q, 'evenodd');
  }
  run();
  g.restore();
}

/** One side of an arm or of the body as a line of the pen. Its first part (from .. to, in points of the paper) grows out of nothing:
 *  so a sleeve goes into the shoulder without a seam, as in a printed comic. "both" = it also ends in nothing. */
export function edge(p: Pen, pts: P2[], from: number, to: number, w = 1, ink = LINE, both = 0) {
  if (p.flat || pts.length < 2) return;
  const n = pts.length,
    way = [0];
  for (let i = 1; i < n; i++) way.push(way[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  // more points where the line grows, so that it is really pointed
  const at = (d: number): P2 => {
    let i = 1;
    while (i < n - 1 && way[i] < d) i++;
    const u = clamp((d - way[i - 1]) / (way[i] - way[i - 1] || 1));
    return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)];
  };
  const all = [...Array.from({ length: 7 }, (_, i) => lerp(from, to, i / 6)), ...way.filter(d => d > to), ...(both ? [way[n - 1] - both] : [])].filter(d => d >= from && d <= way[n - 1]).sort((a, b) => a - b);
  if (all.length < 2) return;
  const c = all.map(at),
    L: P2[] = [],
    R: P2[] = [];
  c.forEach((q, i) => {
    const a = c[Math.max(0, i - 1)],
      b = c[Math.min(c.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      r = p.line * w * Math.min(clamp((all[i] - from) / (to - from || 1)) ** 0.7, both ? clamp((way[n - 1] - all[i]) / both) ** 0.7 : 1);
    L.push([q[0] - ((b[1] - a[1]) / l) * r, q[1] + ((b[0] - a[0]) / l) * r]);
    R.push([q[0] + ((b[1] - a[1]) / l) * r, q[1] - ((b[0] - a[0]) / l) * r]);
  });
  p.g.fillStyle = ink;
  p.g.fill(poly([...L, ...R.reverse()]).path);
}

let spare: Canvas | null = null;
/** Draws something on a sheet of its own that is empty round the shoulder and gets full further out. For light and shadow of a sleeve:
 *  at the shoulder it has the same colour as the body, so nobody sees where it begins. */
export function fading(p: Pen, s: Shape, a: P2, from: number, to: number, run: (g: Ctx) => void, pad = 0) {
  const g = p.g,
    m = g.getTransform(),
    pts = [[s.box[0] - pad, s.box[1] - pad], [s.box[2] + pad, s.box[1] - pad], [s.box[0] - pad, s.box[3] + pad], [s.box[2] + pad, s.box[3] + pad]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]),
    cw = g.canvas.width,
    ch = g.canvas.height,
    x0 = Math.max(0, Math.floor(Math.min(...pts.map(q => q[0])))),
    y0 = Math.max(0, Math.floor(Math.min(...pts.map(q => q[1])))),
    w = Math.min(cw, Math.ceil(Math.max(...pts.map(q => q[0])))) - x0,
    h = Math.min(ch, Math.ceil(Math.max(...pts.map(q => q[1])))) - y0;
  if (w < 2 || h < 2) return;
  if (!spare || spare.width < w || spare.height < h) spare = newCanvas(Math.max(w, spare?.width ?? 0), Math.max(h, spare?.height ?? 0));
  const q = spare.getContext('2d');
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.globalCompositeOperation = 'source-over';
  q.clearRect(0, 0, spare.width, spare.height);
  q.save();
  q.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0);
  run(q);
  const f = q.createRadialGradient(a[0], a[1], from, a[0], a[1], to);
  f.addColorStop(0, 'rgba(0,0,0,0)');
  f.addColorStop(1, 'rgba(0,0,0,1)');
  q.globalCompositeOperation = 'destination-in';
  q.fillStyle = f;
  q.fillRect(s.box[0] - pad - 9, s.box[1] - pad - 9, s.box[2] - s.box[0] + pad * 2 + 18, s.box[3] - s.box[1] + pad * 2 + 18);
  q.restore();
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(spare, 0, 0, w, h, x0, y0, w, h);
  g.restore();
}

/** Only the soft shadow on the side of a shape that is away from the lamp. */
export function shaded(p: Pen, g: Ctx, s: Shape, dark: number, soft: number, at: P2 = [(s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2]) {
  const [x, y] = toLight(p, at);
  g.save();
  g.clip(s.path);
  inner(g, s, css(SHADOW, dark), soft, x * soft * 1.15, y * soft * 0.9);
  g.restore();
}

/** Like `inner` of ../kit.ts, but only the shadow falls into the picture. An arm that is folded back lies over itself: there the other one leaves a black hole. */
function inner(g: Ctx, s: Shape, col: string, blur: number, dx: number, dy: number) {
  const [a, b, c, d] = s.box,
    m = blur * 2 + 60,
    out = new Path2D(),
    t = g.getTransform();
  out.rect(a - m, b - m, c - a + 2 * m, d - b + 2 * m);
  out.addPath(s.path);
  g.save();
  g.shadowColor = col;
  g.shadowBlur = blur;
  g.shadowOffsetX = dx + 60000 * (t.a || 1);
  g.shadowOffsetY = dy;
  g.translate(-60000, 0);
  g.fillStyle = '#000';
  g.fill(out, 'evenodd');
  g.restore();
}

/** The shadow that a shape throws on what lies behind it. The shape itself is not drawn. */
export function thrown(p: Pen, g: Ctx, s: Shape, dark: number, soft: number, far: number) {
  const [x, y] = toLight(p, [(s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2]),
    m = g.getTransform();
  g.save();
  g.shadowColor = css(SHADOW, dark);
  g.shadowBlur = soft;
  // the shape is drawn far outside of the sheet, only its shadow falls into it
  g.shadowOffsetX = 60000 * (m.a || 1) - x * far;
  g.shadowOffsetY = far * 0.8 - y * far * 0.4;
  g.translate(-60000, 0);
  g.fillStyle = '#000';
  g.fill(s.path);
  g.restore();
}

/** Runs something only inside of a shape. */
export function within(p: Pen, s: Shape, run: () => void) {
  p.g.save();
  p.g.clip(s.path);
  run();
  p.g.restore();
}

/** A line of the pen that is thick in the middle and thin at its ends. */
export function pen(p: Pen, pts: P2[], w = 1, col: string = LINE) {
  if (p.flat) return;
  const n = 12,
    c: P2[] = [];
  for (let i = 0; i <= n; i++) c.push(along(pts, i / n));
  const r = c.map((_, i) => Math.max(0.35, p.line * 0.55 * w * (0.35 + 0.65 * Math.sin((Math.PI * (i + 0.6)) / (n + 1.2)))));
  p.g.fillStyle = col;
  p.g.fill(tube(c, r, 3).path);
}

/** A point on a smooth line through points, 0 to 1. */
export function along(pts: P2[], u: number): P2 {
  const n = pts.length - 1,
    i = Math.min(n - 1, Math.floor(u * n)),
    t = u * n - i,
    q = (k: number) => pts[clamp(k, 0, n)],
    [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)],
    f = (j: 0 | 1) =>
      0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
  return [f(0), f(1)];
}

/** An arm or a leg from three joints, as one line all round: a round outer side at the elbow and a real corner on its inner side.
 *  (Melting two shapes with the drawing library sometimes gave an empty shape, and then a sleeve was gone for one picture.) */
export const limb = (a: P2, m: P2, e: P2, r: [number, number, number, number, number], flatEnd = false): Shape => limbOf(a, m, e, r, flatEnd).shape;

export interface Limb {
  shape: Shape;
  /** Its two sides from the shoulder to the end, without the round caps. */ sides: [P2[], P2[]];
}

/** One straight piece of an arm, with a round beginning at the elbow. */
export function cone(a: P2, b: P2, [x, y, z]: [number, number, number]): Limb {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    d: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    row = (s: number): P2[] =>
      Array.from({ length: 11 }, (_, i) => {
        const u = i / 10,
          w = (x * (1 - u) * (1 - 2 * u) + 4 * y * u * (1 - u) + z * u * (2 * u - 1)) * s;
        return [lerp(a[0], b[0], u) - d[1] * w, lerp(a[1], b[1], u) + d[0] * w];
      }),
    L = row(1),
    R = row(-1),
    f = Math.atan2(-d[0], d[1]),
    cap = Array.from({ length: 9 }, (_, i): P2 => [a[0] + Math.cos(f - ((i + 1) / 10) * Math.PI) * x, a[1] + Math.sin(f - ((i + 1) / 10) * Math.PI) * x]);
  return { shape: poly([...L, ...R.slice().reverse(), ...cap]), sides: [L, R] };
}

export function limbOf(a: P2, m: P2, e: P2, r: [number, number, number, number, number], flatEnd = false): Limb {
  // a lower half that is shorter than the arm is wide cannot show a bend: it only makes the upper half a little longer
  const l0 = Math.hypot(m[0] - a[0], m[1] - a[1]) || 1,
    l1 = Math.hypot(e[0] - m[0], e[1] - m[1]);
  if (l1 < r[2] * 1.15) e = [m[0] + ((m[0] - a[0]) / l0) * l1, m[1] + ((m[1] - a[1]) / l0) * l1];
  const n = 9,
    way = (p: P2, q: P2): P2 => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    },
    d1 = way(a, m),
    d2 = way(m, e),
    // the width runs softly through its three measures
    wide = (u: number, x: number, y: number, z: number) => x * (1 - u) * (1 - 2 * u) + 4 * y * u * (1 - u) + z * u * (2 * u - 1),
    row = (p: P2, q: P2, d: P2, s: number, x: number, y: number, z: number): P2[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n,
          w = wide(u, x, y, z) * s;
        return [lerp(p[0], q[0], u) - d[1] * w, lerp(p[1], q[1], u) + d[0] * w];
      }),
    arc = (c: P2, from: number, to: number, w: number, k: number, point = 0): P2[] => Array.from({ length: k - 1 }, (_, i) => {
      const u = (i + 1) / k,
        q = w * (1 + point * Math.sin(u * Math.PI) ** 2);
      return [c[0] + Math.cos(lerp(from, to, u)) * q, c[1] + Math.sin(lerp(from, to, u)) * q];
    }),
    outer = d1[0] * d2[1] - d1[1] * d2[0] > 0 ? -1 : 1;
  const side = (s: 1 | -1): P2[] => {
    const A = row(a, m, d1, s, r[0], r[1], r[2]),
      B = row(m, e, d2, s, r[2], r[3], r[4]);
    if (s === outer) {
      const f = Math.atan2(s * d1[0], -s * d1[1]);
      let t = Math.atan2(s * d2[0], -s * d2[1]);
      while (t - f > Math.PI) t -= Math.PI * 2;
      while (t - f < -Math.PI) t += Math.PI * 2;
      return [...A, ...arc(m, f, t, r[2], 10, 0.13 * clamp(Math.abs(t - f) - 0.5)), ...B];
    }
    for (let i = n - 1; i >= 0; i--)
      for (let j = 0; j < n; j++) {
        const x = cross(A[i], A[i + 1], B[j], B[j + 1]);
        if (x) return [...A.slice(0, i + 1), x, ...B.slice(j + 1)];
      }
    // a short sleeve in a narrow bend: what lies inside of the other half is left out, so that the line never crosses itself
    const rest = [...A.filter(q => !inside(q, m, e, r[2], r[4])), ...B.filter(q => !inside(q, a, m, r[0], r[2]))];
    // in a very narrow bend nothing is left: then only the way from the armpit to the end counts
    return rest.length > 2 ? rest : [A[0], [(A[0][0] + B[n][0]) / 2, (A[0][1] + B[n][1]) / 2], B[n]];
  };
  const L = side(1),
    S = side(-1),
    R = S.slice().reverse(),
    end = Math.atan2(d2[1], d2[0]),
    top = Math.atan2(-d1[1], -d1[0]);
  const shape = poly([...L, ...(flatEnd ? [] : arc(e, end + Math.PI / 2, end - Math.PI / 2, r[4], 7).filter(q => !inside(q, a, m, r[0], r[2]))), ...R, ...arc(a, top + Math.PI / 2, top - Math.PI / 2, r[0], 9)]);
  return { shape, sides: [L, S] };
}

/** Is a point inside of a tube from a to b? */
function inside([x, y]: P2, a: P2, b: P2, r0: number, r1: number): boolean {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) < lerp(r0, r1, u) * 0.985;
}

function cross(a: P2, b: P2, c: P2, d: P2): P2 | null {
  const x = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  if (Math.abs(x) < 1e-9) return null;
  const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / x,
    v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / x;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])] : null;
}
