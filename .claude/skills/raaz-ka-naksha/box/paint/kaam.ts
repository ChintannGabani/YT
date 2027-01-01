// काम की चीज़ें: what several painted places of this channel need. A sheet for a piece of furniture, letters, a wall clock that shows the time of the film,
// a door that swings open away from us, and lines on the floor in true perspective.
import { TAU, css, lerp, rnd, smooth } from '../../../../../engine/src/util.ts';
import type { Ctx } from '../../../../../engine/src/draw.ts';
import { type P2, glowAt, oval, part, poly, sheet } from '../../../../../engine/library/paint/kit.ts';
import type { Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { depthOf } from '../../../../../engine/library/paint/view.ts';

/** Points for a metre on every painted sheet. */
export const S = 400;
/** Depth of the back wall, and its place in metres behind the people. */
export const WALL = 0.8,
  WALL_Z = -1.25;

/** A sheet for the part of a room from x0 to x1, up to "top". Q = a point in metres, box = a rectangle. */
export function sheetFor(x0: number, x1: number, top: number, low = 0.06) {
  const s = sheet((x1 - x0) * S, (top + low) * S),
    Q = (x: number, y: number): P2 => [(x - x0) * S, (top - y) * S];
  return { ...s, Q, box: (a: number, y0: number, b: number, y1: number) => poly([Q(a, y0), Q(b, y0), Q(b, y1), Q(a, y1)]), out: (): Painting => ({ c: s.c, S, x: x0, top }) };
}

/** Letters in the middle of a point. size in metres. */
export function text(g: Ctx, t: string, [x, y]: P2, size: number, col: string, font = 'StudioLabel') {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${size * S}px ${font}`;
  g.fillStyle = col;
  g.fillText(t, x, y);
  g.restore();
}

export function clockFace(g: Ctx, [x, y]: P2, frame = '#7a4a2c', face = '#fbf4e2') {
  part(g, oval(x, y, 0.175 * S, 0.175 * S), frame, { line: 3.5, dark: 0.4, soft: 10 });
  part(g, oval(x, y, 0.148 * S, 0.148 * S), face, { line: 1.5, dark: 0.18, soft: 12 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      q = i % 3 ? 0.117 : 0.108;
    g.strokeStyle = '#3a2620';
    g.lineWidth = i % 3 ? 2.4 : 5;
    g.beginPath();
    g.moveTo(x + Math.sin(a) * q * S, y - Math.cos(a) * q * S);
    g.lineTo(x + Math.sin(a) * 0.131 * S, y - Math.cos(a) * 0.131 * S);
    g.stroke();
  }
}
/** The hands show what the film says with "ghadi" (hours: 20.5 = half past eight in the evening), else "usual". */
export function clockHands(s: Stage, x: number, y: number, usual: number, d = WALL) {
  const { g } = s,
    k = s.v.k * d,
    hours = (s.is('ghadi') || usual) + s.T / 3600,
    hand = (turn: number, long: number, w: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = w * k;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(s.x(x, d), s.y(y, d));
      g.lineTo(s.x(x, d) + Math.sin(turn * TAU) * long * k, s.y(y, d) - Math.cos(turn * TAU) * long * k);
      g.stroke();
    };
  hand((hours % 12) / 12, 0.07, 0.012, '#2a1a16');
  hand(hours % 1, 0.108, 0.008, '#2a1a16');
  hand(Math.floor(s.T) / 60, 0.116, 0.004, '#c0281e');
}

/** A point of the floor on the picture. */
export const onFloor = (s: Stage, x: number, z: number): P2 => [s.x(x, depthOf(z)), s.y(0, depthOf(z))];
/** The same point on the painted sheet of the floor, so that tiles and carpets lie in true perspective. left: where the sheet begins, scale: its points for a metre, high: its height. */
export const floorPoint = (left: number, scale: number, high: number) => (x: number, z: number): P2 => [(x - left) * scale, ((depthOf(z) - WALL + 0.02) / 1.1) * (high - 2)];

export interface Door {
  a: number;
  b: number;
  high: number;
  /** On which side the hinges are. */ hinge: 'a' | 'b';
}
/** One wing that swings away from us into the dark behind the wall. "sheetName" = the sheet of the wall, on which the shut door is painted.
 *  "behind" draws what is seen through the opening. People behind the wall (z under -1.3) are seen only there. */
export function swingDoor(s: Stage, door: Door, open: number, sheetName: string, behind: () => void) {
  const { a, b, high } = door,
    [X0, X1, Y0, Y1] = [s.x(a, WALL), s.x(b, WALL), s.y(high, WALL), s.y(0, WALL)],
    g = s.g,
    pic = s.sheet(sheetName),
    turn = smooth(open) * 1.34,
    [from, dir] = door.hinge === 'a' ? [a, 1] : [b, -1],
    wide = b - a,
    N = 48,
    at = (u: number): [number, number] => {
      const d = depthOf(WALL_Z - wide * u * Math.sin(turn));
      return [s.x(from + dir * wide * u * Math.cos(turn), d), d];
    };
  g.save();
  g.beginPath();
  g.rect(X0, Y0, X1 - X0, Y1 - Y0);
  g.clip();
  behind();
  s.people(q => q.z < WALL_Z - 0.05);
  g.restore();
  s.lit('door', WALL, q => {
    q.imageSmoothingQuality = 'medium';
    const [p0, p1] = [at(0), at(1)];
    q.save();
    q.beginPath();
    q.rect(X0, Y0 - 1, X1 - X0, s.H);
    q.clip();
    q.beginPath();
    for (const [x, y] of [[p0[0], s.y(high, p0[1])], [p1[0], s.y(high, p1[1])], [p1[0], s.y(0, p1[1])], [p0[0], s.y(0, p0[1])]]) q.lineTo(x, y);
    q.clip();
    for (let i = N - 1; i >= 0; i--) {
      const [xa, da] = at(i / N),
        [xb, db] = at((i + 1) / N),
        u0 = from + dir * wide * (dir > 0 ? i / N : (i + 1) / N),
        [l, w] = [Math.min(xa, xb), Math.abs(xb - xa)],
        y0 = Math.min(s.y(high, da), s.y(high, db)),
        y1 = Math.max(s.y(0, da), s.y(0, db));
      q.drawImage(pic.c, (u0 - pic.x) * pic.S, (pic.top - high) * pic.S, (wide / N) * pic.S, high * pic.S, l - 0.4, y0, w + 0.8, y1 - y0);
    }
    q.fillStyle = `rgba(24,8,12,${0.42 * Math.sin(turn)})`;
    q.fillRect(Math.min(p0[0], p1[0]) - 2, 0, Math.abs(p1[0] - p0[0]) + 4, s.H);
    q.restore();
  }, { tone: 'wall' });
}

/** A chain of small bulbs along points in metres. Each one has its own beat. on: 0 to 1. */
export function bulbs(s: Stage, pts: P2[], d: number, step: number, cols: string[], on: number, size = 0.016, seed = 0) {
  const { g, T } = s,
    k = s.v.k * d;
  let rest = 0,
    n = seed;
  const at: [number, number, number][] = [];
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]],
      long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (; rest < long; rest += step) at.push([s.x(lerp(p[0], q[0], rest / long), d), s.y(lerp(p[1], q[1], rest / long), d), n++]);
    rest -= long;
  }
  for (const [x, y, i] of at) {
    if (x < -40 || x > s.W + 40 || y < -40) continue;
    const beat = on * (0.72 + 0.28 * Math.sin(T * (1.3 + rnd(i) * 1.6) + rnd(i + 5) * TAU)),
      col = cols[i % cols.length];
    g.fillStyle = css(beat > 0.1 ? '#fff6dc' : '#6a5a50');
    g.beginPath();
    g.ellipse(x, y, size * 0.7 * k, size * k, 0, 0, TAU);
    g.fill();
    if (beat < 0.05) continue;
    g.save();
    g.globalCompositeOperation = 'screen';
    glowAt(g, x, y, size * 7 * k, col, 0.75 * beat);
    g.restore();
  }
}
