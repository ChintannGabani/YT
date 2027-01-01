// Hands of the comic people. Every hand is built finger by finger in its own small frame, so it always has five fingers and always hangs on its wrist.
// Measures: 1 = from the wrist to the tip of the middle finger. x + = to the finger tips, y + = to the thumb.
import { shade } from '../../../src/util.ts';
import { curve, oval, tube, type P2 } from '../kit.ts';
import type { Pen } from '../pen.ts';
import { cel, outline, pen } from './tools.ts';

export type HandKind = 'rest' | 'palm' | 'stop' | 'join' | 'point' | 'fist' | 'flat' | 'hold' | 'none';

/** Length of a hand in metres for a person of size 1. */
export const HAND = 0.178;

/** x, y of the knuckle, direction in degrees (to the thumb +), first length, bend, second length, thickness. */
type Finger = [number, number, number, number, number, number, number];

const FINGERS: Record<Exclude<HandKind, 'none'>, { fingers: Finger[]; thumb: Finger; fold?: boolean }> = {
  rest: {
    fingers: [[0.46, -0.135, -7, 0.15, -16, 0.14, 0.043], [0.49, -0.045, -3, 0.19, -14, 0.17, 0.047], [0.5, 0.05, 0, 0.2, -12, 0.18, 0.048], [0.48, 0.14, 3, 0.18, -10, 0.16, 0.047]],
    thumb: [0.12, 0.15, 24, 0.2, -14, 0.17, 0.052],
  },
  flat: {
    fingers: [[0.46, -0.135, -7, 0.17, -4, 0.15, 0.043], [0.49, -0.045, -2, 0.22, -3, 0.2, 0.047], [0.5, 0.05, 0, 0.24, -2, 0.22, 0.048], [0.48, 0.14, 3, 0.21, -2, 0.2, 0.047]],
    thumb: [0.12, 0.15, 36, 0.2, -18, 0.18, 0.054],
  },
  palm: {
    fingers: [[0.45, -0.14, -17, 0.17, 6, 0.15, 0.043], [0.49, -0.045, -6, 0.22, 5, 0.2, 0.047], [0.5, 0.05, 3, 0.24, 4, 0.22, 0.048], [0.48, 0.14, 12, 0.21, 4, 0.2, 0.047]],
    thumb: [0.1, 0.14, 58, 0.22, -20, 0.19, 0.055],
  },
  stop: {
    fingers: [[0.46, -0.135, -8, 0.18, 2, 0.16, 0.043], [0.49, -0.045, -3, 0.23, 1, 0.21, 0.047], [0.5, 0.05, 1, 0.25, 0, 0.23, 0.048], [0.48, 0.14, 5, 0.22, 0, 0.21, 0.047]],
    thumb: [0.12, 0.15, 42, 0.21, -20, 0.18, 0.054],
  },
  join: {
    fingers: [[0.46, -0.11, -2, 0.18, 3, 0.16, 0.04], [0.49, -0.035, -1, 0.23, 1, 0.21, 0.044], [0.5, 0.045, 0, 0.25, 0, 0.23, 0.045], [0.48, 0.12, 0, 0.22, -1, 0.21, 0.044]],
    thumb: [0.12, 0.13, 20, 0.2, -16, 0.18, 0.05],
  },
  point: { fingers: [[0.48, 0.135, 2, 0.26, 0, 0.24, 0.048]], thumb: [0.12, 0.15, 12, 0.21, -28, 0.15, 0.053], fold: true },
  fist: { fingers: [], thumb: [0.14, 0.16, 2, 0.2, -52, 0.15, 0.054], fold: true },
  hold: {
    fingers: [[0.42, -0.12, 14, 0.15, 42, 0.12, 0.043], [0.46, -0.03, 16, 0.18, 44, 0.14, 0.047], [0.48, 0.06, 18, 0.19, 42, 0.15, 0.048], [0.46, 0.14, 20, 0.18, 38, 0.14, 0.047]],
    thumb: [0.12, 0.15, 48, 0.22, -34, 0.18, 0.054],
  },
};

const PALM: P2[] = [[-0.08, 0.135], [0.1, 0.17], [0.3, 0.195], [0.5, 0.19], [0.54, 0.03], [0.49, -0.17], [0.3, -0.185], [0.1, -0.155], [-0.08, -0.135], [-0.1, 0]];

export interface HandAt {
  /** The wrist on the paper, the way of the fingers (length 1), to which side the thumb lies. */ at: P2;
  way: P2;
  thumb: 1 | -1;
  /** Length of the hand on the paper, and how much shorter it looks because it points to us. */ long: number;
  short?: number;
}

export function handPoint(h: HandAt, x: number, y: number): P2 {
  const s = h.short ?? 1,
    n: P2 = [-h.way[1] * h.thumb, h.way[0] * h.thumb];
  return [h.at[0] + (h.way[0] * x * s + n[0] * y) * h.long, h.at[1] + (h.way[1] * x * s + n[1] * y) * h.long];
}

/** Two hands pressed together before the chest, seen from the front and a little from the side: the back of the near hand with four fingers,
 *  behind it the edge of the far one, the thumb lies at the chest. near, far = both wrists, dir = the side to which the person looks. */
export function drawJoined(p: Pen, near: P2, far: P2, dir: 1 | -1, L: number, skin: string) {
  const at: P2 = [(near[0] + far[0]) / 2, (near[1] + far[1]) / 2],
    lean = 0.13,
    way: P2 = [dir * Math.sin(lean), -Math.cos(lean)],
    out: P2 = [dir * Math.cos(lean), Math.sin(lean)],
    q = (x: number, y: number): P2 => [at[0] + (out[0] * x + way[0] * y) * L, at[1] + (out[1] * x + way[1] * y) * L],
    look = { dark: 0.2, soft: L * 0.06, line: 0.85 },
    finger = (a: P2, b: P2, c: P2, r: number) => tube([q(...a), q((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), q(...b), q((b[0] + c[0]) / 2 + 0.004, (b[1] + c[1]) / 2), q(...c)], [r * L, r * L, r * 0.98 * L, r * 0.93 * L, r * 0.74 * L], 6),
    wrist = (from: P2, x: number) => tube([from, [(from[0] + q(x, 0.1)[0]) / 2, (from[1] + q(x, 0.1)[1]) / 2], q(x, 0.14)], [0.135 * L, 0.135 * L, 0.125 * L], 4),
    line = 'rgba(70,26,22,.6)';
  // the far hand: only its edge looks out
  const back = shade(skin, 0.9);
  cel(p, wrist(far, 0.08), back, look);
  cel(p, finger([0.1, 0.42], [0.118, 0.7], [0.082, 0.925], 0.044), back, look);
  cel(p, finger([0.165, 0.38], [0.172, 0.6], [0.135, 0.8], 0.043), back, look);
  cel(p, curve([q(0, 0.02), q(0.12, 0.03), q(0.195, 0.16), q(0.215, 0.32), q(0.206, 0.44), q(0.12, 0.47), q(0, 0.4)], true, 0.8), back, look);
  cel(p, finger([0.165, 0.4], [0.172, 0.6], [0.135, 0.8], 0.041), back, { ...look, line: 0 });
  // the near hand
  const palm = curve([q(-0.13, -0.02), q(-0.205, 0.12), q(-0.22, 0.28), q(-0.21, 0.46), q(-0.07, 0.5), q(0.085, 0.44), q(0.112, 0.28), q(0.09, 0.1), q(0.03, -0.02)], true, 0.85);
  cel(p, wrist(near, -0.05), skin, look);
  outline(p, palm, 0.85);
  for (const [a, b, c, r] of [
    [[-0.168, 0.42], [-0.16, 0.7], [-0.105, 0.92], 0.046],
    [[-0.092, 0.44], [-0.086, 0.75], [-0.05, 0.99], 0.047],
    [[-0.012, 0.43], [-0.008, 0.71], [0.008, 0.945], 0.045],
    [[0.062, 0.4], [0.068, 0.61], [0.058, 0.82], 0.041],
  ] as [P2, P2, P2, number][])
    cel(p, finger(a, b, c, r), skin, look);
  cel(p, palm, skin, { ...look, line: 0 });
  cel(p, wrist(near, -0.05), skin, { line: 0, dark: 0 });
  // knuckles, and the thumb along the edge of the hand at the chest
  for (const [x, y] of [[-0.165, 0.47], [-0.088, 0.495], [-0.01, 0.485], [0.06, 0.445]]) pen(p, [q(x - 0.022, y), q(x, y + 0.012), q(x + 0.022, y)], 0.6, line);
  cel(p, finger([-0.15, 0.14], [-0.235, 0.34], [-0.215, 0.56], 0.05), skin, look);
  cel(p, curve([q(-0.19, 0.1), q(-0.2, 0.2), q(-0.14, 0.26), q(-0.06, 0.18), q(-0.1, 0.04)]), skin, { line: 0, dark: 0 });
}

export function drawHand(p: Pen, kind: HandKind, h: HandAt, skin: string, narrow = 1) {
  if (kind === 'none') return;
  const { fingers, thumb, fold } = FINGERS[kind],
    q = (x: number, y: number) => handPoint(h, x, y * narrow),
    L = h.long,
    look = { dark: 0.2, soft: L * 0.06, line: 0.85 };
  const palm = curve(PALM.map(([x, y]) => q(x, y)));
  const one = ([x, y, a, l1, bend, l2, r]: Finger) => {
    const A = (a * Math.PI) / 180,
      B = ((a + bend) * Math.PI) / 180,
      m: P2 = [x + Math.cos(A) * l1, y + Math.sin(A) * l1],
      e: P2 = [m[0] + Math.cos(B) * l2, m[1] + Math.sin(B) * l2];
    return tube([q(x - 0.12, y * 0.85), q(x, y), q((x + m[0]) / 2, (y + m[1]) / 2), q(...m), q(...e)], [r * 0.9 * L, r * L, r * L, r * 0.98 * L, r * 0.8 * L], 6);
  };
  outline(p, palm, 0.85);
  for (const f of fingers) cel(p, one(f), skin, look);
  if (fold)
    for (const [x, y] of [[0.45, -0.145], [0.49, -0.055], [0.5, 0.04], ...(kind === 'fist' ? [[0.48, 0.135]] : [])]) cel(p, oval(...q(x, y), 0.1 * L, 0.052 * L * narrow, Math.atan2(h.way[1], h.way[0])), skin, look);
  cel(p, palm, skin, { ...look, line: 0 });
  if (fold) for (const y of [-0.1, -0.005, ...(kind === 'fist' ? [0.09] : [])]) pen(p, [q(0.42, y), q(0.52, y), q(0.59, y)], 0.7, 'rgba(70,26,22,.75)');
  cel(p, one(thumb), skin, look);
  cel(p, curve([q(0.05, 0.12), q(0.16, 0.17), q(0.24, 0.13), q(0.2, 0.02), q(0.06, 0.02)]), skin, { line: 0, dark: 0 }); // no line where the thumb grows out of the hand
  if (kind === 'palm' || kind === 'stop') {
    pen(p, [q(0.42, 0.13), q(0.33, 0.02), q(0.36, -0.13)], 0.7, 'rgba(110,44,34,.55)');
    pen(p, [q(0.32, 0.15), q(0.2, 0.05), q(0.06, 0.03)], 0.7, 'rgba(110,44,34,.55)');
  }
  if (p.look.wears?.includes('mehndi') && !p.flat) {
    // henna: dark finger tips, a flower in the middle of the hand
    for (const f of [...fingers, thumb]) {
      const [x, y, a, l1, bend, l2, r] = f,
        A = (a * Math.PI) / 180,
        B = ((a + bend) * Math.PI) / 180,
        at = (u: number): P2 => q(x + Math.cos(A) * l1 + Math.cos(B) * l2 * u, y + Math.sin(A) * l1 + Math.sin(B) * l2 * u);
      cel(p, tube([at(0.35), at(0.7), at(1)], [r * 0.86 * L, r * 0.88 * L, r * 0.7 * L], 4), HENNA, { line: 0, dark: 0 });
    }
    const [cx, cy] = kind === 'fist' ? [0.3, -0.02] : [0.27, -0.02];
    p.g.fillStyle = HENNA;
    p.g.fill(oval(...q(cx, cy), 0.045 * L, 0.045 * L).path);
    for (let i = 0; i < 8; i++) p.g.fill(oval(...q(cx + Math.cos((i / 8) * 6.283) * 0.095, cy + Math.sin((i / 8) * 6.283) * 0.095), 0.024 * L, 0.024 * L).path);
  }
  void shade;
}
/** The colour of henna on the skin after one night. */
export const HENNA = 'rgba(112,32,18,.86)';
