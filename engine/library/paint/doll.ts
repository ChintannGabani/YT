// The clay dolls of the potter: every person of the channel as a small figure, raw and grey, or painted, or half painted.
import type { Ctx } from '../../src/draw.ts';
import { clamp, hashStr, lerp, noise1 } from '../../src/util.ts';
import { bendOf, sizeOf } from './acts.ts';
import { curve, oval, part, type P2 } from './kit.ts';
import { bodyAt, loadMove } from './moves.ts';
import { drawPerson } from './people.ts';
import type { Look } from './pen.ts';

export interface DollLook {
  /** Where the lamp is on the paper. */ light: P2;
  /** 0 = raw clay, 1 = painted from head to foot. */ painted?: number;
  /** Where the doll looks, in degrees, and how far its head turns away from that. */ turn?: number;
  head?: number;
  /** Light in the eye holes of a raw doll: 0 = it is only a doll. */ eyes?: number;
  t?: number;
  stand?: boolean;
  line?: number;
}

/** Draws a doll. (x, y) = the middle of its foot, k = points for one metre of the real person. */
export function drawDoll(g: Ctx, look: Look, x: number, y: number, k: number, o: DollLook) {
  const size = sizeOf(look),
    turn = o.turn ?? 20,
    t = o.t ?? 1,
    painted = o.painted ?? 1;
  const b = bodyAt(loadMove('stand'), 1.2 + (hashStr(look.name ?? '') % 5), {
    turn,
    tall: 0.93 * size,
    wide: 1.06 * size,
    bend: bendOf(look, 'stand') * 0.6,
  });
  // a doll is no small person: short legs and a big head
  const hips = b.Hips[1],
    P = (p: number[]): P2 => [x + p[0] * k, y - (p[1] < hips ? p[1] * 0.7 : p[1] - hips * 0.3) * k];
  const pen = {
      g,
      P,
      k,
      line: o.line ?? Math.max(1, k * 0.0066),
      light: o.light,
      b,
      t,
      dir: (turn >= 0 ? 1 : -1) as 1 | -1,
      size,
      head: 1.42,
    },
    rest = { hands: { Left: 'rest' as const, Right: 'rest' as const }, held: { Left: null, Right: null }, lag: 0 };
  if (o.stand !== false)
    part(g, oval(x, y + 0.02 * k, 0.24 * k * size, 0.075 * k * size), look.ghost || painted < 0.98 ? '#8b918b' : '#6b4a34', {
      line: pen.line,
      soft: 0.08 * k,
      light: [0.4, -0.8],
    });
  const face = { mood: 'calm' as const, yaw: o.head ?? 0, pitch: 0, eye: [0.2 * pen.dir, 0] as P2, lids: 1, open: 0, round: 0 };
  if (painted < 0.98 || look.ghost)
    drawPerson({ ...pen, look: { ...look, ghost: true }, face: { ...face, mood: 'stare', lids: o.eyes ?? 0 } }, rest);
  if (look.ghost || painted < 0.02) return;
  if (painted < 0.98) {
    // colour comes from above, with a wet and wavy edge
    const top = y - 1.8 * k * size,
      low = lerp(top, y + 0.1 * k, clamp(painted)),
      w = 0.8 * k,
      edge: P2[] = Array.from({ length: 13 }, (_, i) => [
        x - w + (i / 12) * 2 * w,
        low + 0.045 * k * noise1(i * 1.7, 3) + 0.02 * k * noise1(t * 0.7 + i, 5),
      ]);
    g.save();
    g.clip(curve([[x - w, top - 0.3 * k], ...edge, [x + w, top - 0.3 * k]], true, 0.6).path);
    drawPerson({ ...pen, look, face }, rest);
    g.restore();
  } else drawPerson({ ...pen, look, face }, rest);
}
