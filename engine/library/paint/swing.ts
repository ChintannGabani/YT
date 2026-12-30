// Things that move by themselves: a lamp that hangs from the hand, loose cloth, the two ends of a scarf.
// Nobody writes these movements. They are worked out in small steps from the first picture of a shot on, from what the body does.
import { clamp, lerp, noise1 } from '../../src/util.ts';
import type { V3 } from './kit.ts';

/** What the body does at a moment: where the person stands, the hand with the lamp, the neck, the direction. */
export interface Pull {
  x: number;
  hand: number;
  neck: [number, number];
  /** So deep may loose cloth hang: to the ground, or to the lap of somebody who sits. */ low: number;
  dir: number;
  fear: number;
}

/** What follows from it. The tails are measured from the place where the person stands. */
export interface Follow {
  swing: number;
  lag: number;
  tails: V3[][];
}

const STEP = 1 / 48,
  KNOTS = 7,
  KNOT = 0.085;
/** All moments of a shot, one for every picture. "of" tells what the body does at a second. */
export function followAll(of: (t: number) => Pull, seconds: number, fps: number, T0: number, scarf: boolean, size: number): Follow[] {
  const out: Follow[] = [],
    per = Math.max(1, Math.round(1 / fps / STEP)),
    dt = 1 / fps / per;
  let swing = 0,
    speed = 0,
    lag = 0,
    last: number | null = null,
    v = 0;
  const tails = scarf
    ? [0, 1].map(j => Array.from({ length: KNOTS }, (_, i) => ({ x: -0.12 - i * 0.05, y: 1.2 - i * 0.03 - j * 0.05, vx: 0, vy: 0 })))
    : [];
  const step = (t: number) => {
    const p = of(Math.max(0, t)),
      T = T0 + t,
      now = last === null ? 0 : (p.x + p.hand - last) / dt,
      push = clamp((now - v) / dt, -9, 9);
    v = lerp(v, now, 0.2);
    last = p.x + p.hand;
    lag = lerp(lag, clamp(Math.abs(v) * 0.05, 0, 0.16), 0.06);
    // the lamp: a pendulum that is pushed by the hand, by a little wind, and by fear
    const pull = -push * 0.5 - 14 * Math.sin(swing) - 0.9 * speed + 1.2 * noise1(T * 2.1, 5) + p.fear * 16 * noise1(T * 13, 6);
    speed += pull * dt;
    swing += speed * dt;
    const knot = Math.min(KNOT * size, Math.max(0.02, (p.neck[1] - p.low) / (KNOTS - 1)));
    tails.forEach((knots, j) => {
      knots[0].x = p.x + p.neck[0] - p.dir * 0.1 * size;
      knots[0].y = p.neck[1] + (0.02 - j * 0.03) * size;
      for (let i = 1; i < knots.length; i++) {
        const q = knots[i],
          a = knots[i - 1],
          wind = -0.8 * p.dir - 1.4 * noise1(T * 1.7 + i * 0.35, 20 + j) - v * 1.2;
        q.vx += (wind - q.vx * 2.4) * dt * 2.2;
        q.vy += (-4.6 + 2 * noise1(T * 2.6 + i * 0.5, 30 + j) - q.vy * 2.2) * dt * 1.6;
        q.x += q.vx * dt * 2;
        q.y += q.vy * dt * 2;
        const l = Math.hypot(q.x - a.x, q.y - a.y) || 1,
          X = a.x + ((q.x - a.x) / l) * knot,
          Y = a.y + ((q.y - a.y) / l) * knot;
        q.vx += ((X - q.x) / dt) * 0.1;
        q.vy += ((Y - q.y) / dt) * 0.1;
        q.x = X;
        q.y = Y;
      }
    });
    return p;
  };
  for (let i = 0; i < 50; i++) step(0); // everything comes to rest before the first picture
  for (let f = 0; f <= Math.ceil(seconds * fps) + 1; f++) {
    let p = of(f / fps);
    if (f) for (let i = 1; i <= per; i++) p = step((f - 1) / fps + i * dt);
    out.push({ swing, lag, tails: tails.map(k => k.map((q): V3 => [q.x - p.x, q.y, 0])) });
  }
  return out;
}
