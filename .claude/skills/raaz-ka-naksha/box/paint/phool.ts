// फूल: the flowers of the wedding. All painted places of this channel use them.
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, css, lerp, rnd, shade } from '../../../../../engine/src/util.ts';
import { type P2, sheet } from '../../../../../engine/library/paint/kit.ts';

const MARIGOLD = ['#f29a1f', '#f7b733', '#e8741a'];

/** One marigold: rings of small petals, dark in the middle. */
function marigold(col: string, size: number): Canvas {
  const { c, g } = sheet(size, size),
    m = size / 2;
  for (const [ring, n, tone] of [
    [0.36, 13, 0.62],
    [0.3, 12, 0.9],
    [0.2, 9, 1.12],
    [0.09, 5, 1.3],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 9;
      g.fillStyle = css(shade(col, tone * (0.92 + 0.16 * rnd(i + n))));
      g.beginPath();
      g.arc(m + Math.cos(a) * ring * size, m + Math.sin(a) * ring * size, size * 0.12, 0, TAU);
      g.fill();
    }
  return c;
}

let stamps: Canvas[] | null = null;
/** Five painted flowers: three marigolds, a white one, a red rose. */
export const flowers = () => (stamps ??= [...MARIGOLD, '#f6ead2', '#b8283a'].map(c => marigold(c, 64)));

/** Flowers in a row along some points. "white": every fifth one is a white one. */
export function garland(g: Ctx, pts: P2[], size: number, seed: number, white = false) {
  const all = flowers();
  let rest = 0,
    n = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; rest < long; rest += size * 0.62) {
      const u = rest / long,
        f = white && n % 5 === 4 ? all[3] : all[Math.floor(rnd(n + seed) * 3)];
      g.save();
      g.translate(lerp(a[0], b[0], u), lerp(a[1], b[1], u));
      g.rotate(rnd(n * 3 + seed) * TAU);
      g.drawImage(f, -size / 2, -size / 2, size, size);
      g.restore();
      n++;
    }
    rest -= long;
  }
}

/** A line that hangs between two points. */
export const hanging = (a: P2, b: P2, deep: number, n = 14): P2[] =>
  Array.from({ length: n + 1 }, (_, i): P2 => {
    const u = i / n;
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + deep * 4 * u * (1 - u)];
  });

/** A soft dark spot that lies under a flower, so that a heap of flowers gets depth. */
let under: Canvas | null = null;
export function shadowSpot(): Canvas {
  if (under) return under;
  const { c, g } = sheet(64, 64),
    e = g.createRadialGradient(32, 32, 14, 32, 32, 32);
  e.addColorStop(0, 'rgba(30,8,10,.8)');
  e.addColorStop(1, 'rgba(30,8,10,0)');
  g.fillStyle = e;
  g.fillRect(0, 0, 64, 64);
  return (under = c);
}

/** One flower of a heap, with its shadow. kind: 0 to 2 marigold, 3 white, 4 rose. */
export function flower(g: Ctx, x: number, y: number, size: number, kind: number, turn = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.drawImage(shadowSpot(), -size * 0.66, -size * 0.6, size * 1.32, size * 1.32);
  g.drawImage(flowers()[kind], -size / 2, -size / 2, size, size);
  g.restore();
}
