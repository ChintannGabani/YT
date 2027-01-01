// Things that people carry. Every thing is drawn at the hand that holds it.
import type { Ctx } from '../../src/draw.ts';
import { TAU, clamp, css, lerp, shade } from '../../src/util.ts';
import { add, curve, oval, part, poly, sub, tube, unit, type P2, type V3 } from './kit.ts';
import type { Side } from './moves.ts';
import { ink, stroke, type Pen } from './pen.ts';
import { handAxes, type Held } from './people.ts';
import { drawDoll } from './doll.ts';

export interface HandThing {
  note: string;
  /** Drawn over the fingers, not under them. */ front?: boolean;
  /** It gives light: colour, power, and where the flame is, in metres from the hand. */ light?: {
    color: string;
    power: number;
    down: number;
  };
  /** It hangs from the hand and swings. */ swings?: boolean;
  /** How the hand holds it. */ hand: 'fist' | 'pinch' | 'flat';
  /** Metres from the hand down to its lower end: so far over the ground is the hand when the falling thing touches it. */ long?: number;
  draw(p: Pen, h: Held, at: V3, side: Side): void;
}

/** The oil lamp. (x, y) = the hand, k = points for a metre, a = angle of the swinging. */
export function drawLantern(p: Pick<Pen, 'g' | 'flat'>, [x, y]: P2, k: number, a: number, on: number, t: number) {
  const { g, flat } = p,
    s = k * 0.3,
    q = (u: number, v: number): P2 => [u * s, v * s],
    bar = (u: number, v: number, w: number, h: number, c: string) => {
      g.fillStyle = flat ?? c;
      g.fillRect(u * s, v * s, w * s, h * s);
    };
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.strokeStyle = flat ?? '#2a2024';
  g.lineWidth = s * 0.03;
  g.beginPath();
  g.moveTo(...q(-0.2, 0.42));
  g.quadraticCurveTo(...q(-0.22, 0.02), ...q(0, 0));
  g.quadraticCurveTo(...q(0.22, 0.02), ...q(0.2, 0.42));
  g.stroke();
  if (!flat) {
    const glass = curve([q(-0.13, 0.42), q(-0.19, 0.6), q(-0.13, 0.8), q(0.13, 0.8), q(0.19, 0.6), q(0.13, 0.42)]),
      f = g.createRadialGradient(0, 0.64 * s, 1, 0, 0.64 * s, 0.3 * s);
    f.addColorStop(0, `rgba(255,252,225,${clamp(on)})`);
    f.addColorStop(0.45, `rgba(255,206,110,${clamp(0.95 * on)})`);
    f.addColorStop(1, `rgba(226,120,40,${clamp(0.75 * on)})`);
    g.fillStyle = 'rgba(60,70,80,.6)';
    g.fill(glass.path);
    g.fillStyle = f;
    g.fill(glass.path);
    g.strokeStyle = '#2a1a16';
    g.lineWidth = s * 0.018;
    g.stroke(glass.path);
    const w = 0.012 * Math.sin(t * 21),
      flame = curve([q(-0.045, 0.74), q(-0.055, 0.64), q(w, 0.5), q(0.055, 0.64), q(0.045, 0.74)]);
    g.fillStyle = `rgba(255,255,245,${clamp(on)})`;
    g.fill(flame.path);
  }

  bar(-0.215, 0.38, 0.03, 0.52, '#33262a');
  bar(0.185, 0.38, 0.03, 0.52, '#33262a');
  const tin = (pts: P2[], c: string) =>
    part(
      g,
      curve(
        pts.map(v => q(...v)),
        true,
        0.5,
      ),
      c,
      { flat, line: s * 0.012, soft: 5, lit: 0.5, light: [0, 0.6] },
    );
  tin(
    [
      [-0.07, 0.26],
      [0.07, 0.26],
      [0.1, 0.33],
      [0.17, 0.42],
      [-0.17, 0.42],
      [-0.1, 0.33],
    ],
    '#7a4a30',
  );
  tin(
    [
      [-0.18, 0.8],
      [0.18, 0.8],
      [0.23, 0.9],
      [0.23, 1.02],
      [-0.23, 1.02],
      [-0.23, 0.9],
    ],
    '#8a4f30',
  );
  g.restore();
}

/** Where the flame of a hanging lamp is. */
export const flameAt = ([x, y]: P2, k: number, a: number, down = 0.192): P2 => [x - Math.sin(a) * down * k, y + Math.cos(a) * down * k];

const small = (p: Pen) => p.k * p.size;

/** The receiver of an old telephone. (x, y) = its middle, turn = how far its upper end leans, flip = to which side ear and mouth piece point. */
export function drawReceiver(p: Pick<Pen, 'g' | 'flat'> & { line: number }, [x, y]: P2, long: number, turn: number, flip = 1) {
  const { g, flat } = p,
    q = (u: number, v: number): P2 => [u * long * flip, v * long],
    look = { flat, line: p.line, soft: long * 0.05, rim: long * 0.02, lit: 0.7 },
    red = '#a8281f';
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  part(g, tube([q(0, -0.45), q(-0.085, -0.25), q(-0.1, 0), q(-0.085, 0.25), q(0, 0.45)], [0.065, 0.06, 0.058, 0.06, 0.065].map(r => r * long), 6), red, look);
  for (const s of [-1, 1]) part(g, curve([q(-0.07, s * 0.33), q(-0.06, s * 0.5), q(0.07, s * 0.53), q(0.13, s * 0.49), q(0.13, s * 0.36), q(0.06, s * 0.33)], true, 0.6), shade(red, 0.88), look);
  g.restore();
}

/** A mobile phone. (x, y) = its middle, turn = how far its upper end leans. "lit": we see the screen. */
export function drawPhone(p: Pick<Pen, 'g' | 'flat'> & { line: number }, [x, y]: P2, long: number, turn: number, lit = false, /** At the ear we see it more from its edge. */ slim = 1) {
  const { g, flat } = p,
    w = long * 0.24 * slim;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  const body = curve([[-w, -long * 0.46], [-w * 0.86, -long * 0.5], [w * 0.86, -long * 0.5], [w, -long * 0.46], [w, long * 0.46], [w * 0.86, long * 0.5], [-w * 0.86, long * 0.5], [-w, long * 0.46]], true, 0.3);
  part(g, body, '#23262c', { flat, line: p.line, soft: long * 0.05, rim: long * 0.02, lit: 0.8 });
  if (lit && !flat) {
    g.fillStyle = '#cfe8ff';
    g.fillRect(-w * 0.82, -long * 0.42, w * 1.64, long * 0.84);
  }
  g.restore();
}

/** A gold sandal of a bride, seen from the side: heel on the left, toes on the right. (x, y) = the ground under its heel, long = its length on the paper.
 *  cotton: 0 = one sees a little white inside, 1 = the cotton is pulled out. */
export function drawSandal(p: Pick<Pen, 'g' | 'flat'> & { line: number }, [x, y]: P2, long: number, turn = 0, cotton = 0) {
  const { g, flat } = p,
    q = (u: number, v: number): P2 => [u * long, -v * long],
    look = { flat, line: p.line, soft: long * 0.05, rim: long * 0.012, lit: 0.8, light: [0.4, -0.8] as P2 },
    gold = '#d9a33c';
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  // the strap on the far side
  part(g, tube([q(0.6, 0.12), q(0.72, 0.29), q(0.86, 0.12)], [0.035 * long, 0.04 * long, 0.035 * long]), shade(gold, 0.62), look);
  // the white cotton in the front part
  if (!flat) cottonWool(g, q(0.77 - cotton * 0.1, 0.13 + cotton * 0.33), long * (0.085 + 0.07 * cotton), cotton > 0.05 ? q(0.78, 0.12) : null);
  // heel, sole and the soft bed for the foot
  part(g, poly([q(0.01, 0.24), q(0.17, 0.2), q(0.13, 0), q(0.04, 0)]), shade(gold, 0.8), look);
  part(g, curve([q(0, 0.27), q(0.2, 0.235), q(0.45, 0.1), q(0.7, 0.06), q(0.95, 0.075), q(1.0, 0.035), q(0.9, 0), q(0.62, 0), q(0.4, 0.035), q(0.16, 0.185), q(0, 0.215)], true, 0.7), '#8c2430', look);
  g.strokeStyle = flat ?? '#f2cf7a';
  g.lineWidth = long * 0.014;
  g.beginPath();
  g.moveTo(...q(0.02, 0.24));
  g.quadraticCurveTo(...q(0.32, 0.18), ...q(0.45, 0.07));
  g.quadraticCurveTo(...q(0.7, 0.02), ...q(0.97, 0.045));
  g.stroke();
  // the straps before the foot, with stones
  part(g, tube([q(0.66, 0.05), q(0.76, 0.265), q(0.93, 0.06)], [0.05 * long, 0.058 * long, 0.045 * long]), gold, look);
  part(g, tube([q(0.04, 0.24), q(0.06, 0.44), q(0.2, 0.5), q(0.3, 0.36), q(0.24, 0.22)], [0.03 * long, 0.028 * long, 0.028 * long, 0.028 * long, 0.03 * long]), gold, look);
  if (!flat)
    for (const [u, v, r, col] of [
      [0.76, 0.265, 0.036, '#d8283c'],
      [0.7, 0.16, 0.02, '#f7efd8'],
      [0.85, 0.17, 0.02, '#f7efd8'],
      [0.2, 0.5, 0.026, '#d8283c'],
    ] as [number, number, number, string][])
      part(g, oval(...q(u, v), r * long, r * long), col, { ...look, line: p.line * 0.5, soft: 3 });
  g.restore();
}

/** A piece of cotton wool: many soft white spots, and thin threads down to the place it came from. */
function cottonWool(g: Ctx, [x, y]: P2, size: number, from: P2 | null) {
  g.save();
  if (from) {
    g.strokeStyle = 'rgba(250,246,236,.7)';
    g.lineWidth = size * 0.05;
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(x + i * size * 0.22, y + size * 0.4);
      g.quadraticCurveTo(x + i * size * 0.3, (y + from[1]) / 2, from[0] + i * size * 0.05, from[1]);
      g.stroke();
    }
  }
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      d = size * Math.sqrt(i / 90),
      X = x + Math.cos(a) * d * 1.25,
      Y = y + Math.sin(a) * d * 0.85,
      r = size * (0.34 + 0.16 * Math.sin(i * 5.1)),
      e = g.createRadialGradient(X - r * 0.2, Y - r * 0.3, 0, X, Y, r),
      c = i % 3 ? '255,252,244' : '222,214,212';
    e.addColorStop(0, `rgba(${c},.85)`);
    e.addColorStop(0.6, `rgba(${c},.42)`);
    e.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = e;
    g.fillRect(X - r, Y - r, r * 2, r * 2);
  }
  g.restore();
}

/** Height of a clay doll in metres. */
export const DOLL = 0.38;
export const THINGS: Record<string, HandThing> = {
  lalten: {
    note: 'oil lantern with a flame, swings while walking',
    light: { color: '#ffb266', power: 1, down: 0.192 },
    swings: true,
    long: 0.31,
    hand: 'fist',
    draw: (p, h, at) => drawLantern(p, p.P(at), p.k, h.swing ?? 0, h.on ?? 1, p.t),
  },
  lathi: {
    note: 'long stick of a watchman; its foot stands on the ground',
    long: 0.08,
    hand: 'fist',
    draw: (p, h, at) => {
      const foot = h.foot ?? add(at, [0, -at[1], 0]),
        d = unit(sub(at, foot)),
        top = add(foot, d, 1.13 * p.size + 0.1);
      ink(
        p,
        tube(
          [p.P(foot), p.P(add(foot, d, 0.7)), p.P(top)],
          [0.012, 0.015, 0.019].map(x => x * p.k),
        ),
        '#a9794a',
        at,
        { soft: 5 },
      );
      if (!p.flat)
        for (const u of [0.97, 1.02, 1.07]) {
          const q = p.P(add(foot, d, u));
          stroke(
            p,
            [
              [q[0] - p.k * 0.022, q[1]],
              [q[0] + p.k * 0.022, q[1]],
            ],
            '#c9a24a',
            (0.012 * p.k) / p.line,
          );
        }
    },
  },
  torch: {
    note: 'steel torch',
    light: { color: '#ffe9bd', power: 0.9, down: 0 },
    hand: 'fist',
    draw: (p, _h, at) => {
      const [x, y] = p.P(at),
        k = small(p),
        d = p.dir;
      ink(
        p,
        tube(
          [
            [x - d * 0.05 * k, y],
            [x + d * 0.09 * k, y - 0.005 * k],
          ],
          [0.019 * k, 0.021 * k],
        ),
        '#8d949a',
        at,
        { soft: 6 },
      );
      ink(
        p,
        poly([
          [x + d * 0.09 * k, y - 0.024 * k],
          [x + d * 0.135 * k, y - 0.04 * k],
          [x + d * 0.135 * k, y + 0.03 * k],
          [x + d * 0.09 * k, y + 0.016 * k],
        ]),
        '#b9bfc4',
        at,
        { soft: 6 },
      );
    },
  },
  kulhad: {
    note: 'small clay cup with hot tea',
    hand: 'fist',
    front: false,
    draw: (p, _h, at) => {
      const [x, y] = p.P(at),
        k = small(p);
      ink(
        p,
        poly([
          [x - 0.042 * k, y - 0.075 * k],
          [x + 0.042 * k, y - 0.075 * k],
          [x + 0.03 * k, y + 0.03 * k],
          [x - 0.03 * k, y + 0.03 * k],
        ]),
        '#b5643c',
        at,
        { soft: 8 },
      );
      if (!p.flat) {
        ink(p, oval(x, y - 0.075 * k, 0.041 * k, 0.011 * k), '#5a3420', at, { line: p.line * 0.7, soft: 3 });
        steam(p, x, y - 0.09 * k, k);
      }
    },
  },
  chitthi: {
    note: 'an old letter',
    hand: 'pinch',
    front: false,
    draw: (p, _h, at, side) => {
      // the fingers hold its lower edge. From the side it is only a narrow strip that leans away from the reader
      const k = small(p),
        [x, y] = p.P(add(at, unit(sub(at, p.b[`${side}ForeArm`])), 0.105 * p.size)),
        front = Math.abs(p.b.fwd[2]),
        w = 0.082 * k * (0.34 + 0.66 * front),
        lean = 0.05 * k * p.b.fwd[0],
        on = (u: number, v: number): P2 => [x + u * w + v * lean, y + (0.02 - 0.2 * v - 0.008 * u) * k];
      ink(p, poly([on(-1, 1), on(1, 1), on(1, 0), on(-1, 0)]), '#e6d6ae', at, {
        soft: 12,
        inside: () => {
          for (let i = 0; i < 6; i++)
            stroke(p, [on(-0.7, 0.86 - i * 0.12), on(i % 2 ? 0.35 : 0.7, 0.86 - i * 0.12)], 'rgba(60,40,60,.6)', 0.7);
        },
      });
    },
  },
  diya: {
    note: 'small clay lamp',
    light: { color: '#ffb050', power: 0.6, down: -0.05 },
    hand: 'flat',
    front: true,
    draw: (p, h, at) => {
      const [x, y] = p.P(at),
        k = small(p);
      ink(
        p,
        curve([
          [x - 0.045 * k, y - 0.02 * k],
          [x + 0.055 * k, y - 0.024 * k],
          [x + 0.022 * k, y + 0.014 * k],
          [x - 0.024 * k, y + 0.014 * k],
        ]),
        '#a9563a',
        at,
        { soft: 6 },
      );
      if (!p.flat) flame(p, x + 0.045 * k, y - 0.024 * k, 0.045 * k, h.on ?? 1);
    },
  },
  mombatti: {
    note: 'candle',
    light: { color: '#ffb968', power: 0.7, down: -0.13 },
    hand: 'fist',
    draw: (p, h, at) => {
      const [x, y] = p.P(at),
        k = small(p);
      ink(
        p,
        tube(
          [
            [x, y + 0.03 * k],
            [x, y - 0.1 * k],
          ],
          [0.013 * k, 0.012 * k],
        ),
        '#efe4c6',
        at,
        { soft: 5 },
      );
      if (!p.flat) flame(p, x, y - 0.108 * k, 0.05 * k, h.on ?? 1);
    },
  },
  kuchi: {
    note: 'thin brush of the potter',
    hand: 'pinch',
    draw: (p, _h, at, side) => {
      // held like a pencil: the fingers cover the middle, the tip is in front of them, the other end stands up behind the hand
      const [tip, end] = brushIn(p, side),
        k = small(p),
        on = (u: number): P2 => [lerp(tip[0], end[0], u), lerp(tip[1], end[1], u)];
      ink(p, tube([on(0.16), on(0.5), on(1)], [0.0085 * k, 0.0095 * k, 0.0055 * k]), '#9a6438', at, { soft: 3 });
      ink(p, tube([on(0.13), on(0.2)], [0.0105 * k, 0.0105 * k]), '#b4b8bc', at, { soft: 3 });
      ink(p, tube([tip, on(0.07), on(0.14)], [0.001 * k, 0.012 * k, 0.0095 * k]), '#c2352b', at, { soft: 3 });
    },
  },
  putla: {
    note: 'a clay doll of a person, write who it shows: "putla:meera". With the act "paint" its colour grows under the brush',
    hand: 'fist',
    draw: (p, h, at) => {
      if (!h.who) return;
      const [x, y] = p.P(at),
        k = (p.k * DOLL) / 1.49; // the hand holds it at its foot
      if (p.flat) {
        ink(p, oval(x, y - 0.7 * k, 0.24 * k, 0.8 * k), p.flat, at);
        return;
      }
      drawDoll(p.g, h.who, x, y + 0.1 * k, k, {
        light: p.light,
        painted: h.paint ?? 1,
        turn: p.dir * -16,
        t: p.t,
        stand: true,
        line: Math.max(0.8, p.line * 0.6),
      });
    },
  },
  sandal: {
    note: 'gold sandal of a bride',
    hand: 'pinch',
    front: true,
    draw: (p, _h, at) => {
      const [x, y] = p.P(at),
        k = small(p);
      const long = 0.3 * k;
      drawSandal({ g: p.g, flat: p.flat, line: p.line * 0.8 }, [x - 0.54 * long, y - 0.03 * long], long, 1.25); // it hangs from the hand by its strap
    },
  },
  phone: {
    note: 'mobile phone',
    hand: 'fist',
    front: false,
    draw: (p, _h, at) => {
      const [x, y] = p.P(at),
        k = small(p);
      ink(
        p,
        poly([
          [x - 0.022 * k, y - 0.1 * k],
          [x + 0.03 * k, y - 0.1 * k],
          [x + 0.026 * k, y + 0.03 * k],
          [x - 0.026 * k, y + 0.03 * k],
        ]),
        '#23262c',
        at,
        { soft: 5 },
      );
    },
  },
  receiver: {
    note: 'receiver of an old telephone. It is taken from a telephone of the place: "take"',
    hand: 'fist',
    draw: (p, _h, at) => drawReceiver(p, p.P(at), 0.2 * p.k, 0.25),
  },
  jholi: {
    note: 'cloth bag that hangs from the hand',
    swings: true,
    hand: 'fist',
    draw: (p, h, at) => {
      const [x, y] = p.P(at),
        k = small(p),
        a = h.swing ?? 0,
        q = (u: number, v: number): P2 => [x + (u * Math.cos(a) - v * Math.sin(a)) * k, y + (u * Math.sin(a) + v * Math.cos(a)) * k];
      for (const s of [-1, 1]) stroke(p, [q(0, 0), q(0.04 * s, 0.07), q(0.07 * s, 0.14)], p.flat ?? '#5a4030', 3);
      ink(p, curve([q(-0.1, 0.13), q(0.1, 0.13), q(0.13, 0.32), q(0.08, 0.38), q(-0.08, 0.38), q(-0.13, 0.32)]), '#8a6a3f', at, {
        soft: 14,
      });
    },
  },
};

/** A round stool of cane, as one finds it in every village. "at" = the ground under its middle, "high" = its height in metres. */
export function drawStool(p: Pen, at: V3, high: number) {
  const [x, y] = p.P(at),
    k = p.k,
    h = high * k,
    q = (u: number, v: number): P2 => [x + u * k, y - v * h];
  const body = curve(
    [q(-0.2, 0.04), q(-0.135, 0.5), q(-0.19, 0.95), q(0, 0.99), q(0.19, 0.95), q(0.135, 0.5), q(0.2, 0.04), q(0, -0.03)],
    true,
    0.9,
  );
  ink(p, body, '#a87a45', at, {
    soft: 0.07 * k,
    dark: 0.6,
    inside: () => {
      // the canes cross each other
      for (let i = -5; i <= 5; i++)
        for (const s of [-1, 1])
          stroke(p, [q(i * 0.045 - s * 0.05, 0), q(i * 0.03, 0.5), q(i * 0.045 + s * 0.05, 1)], 'rgba(60,32,18,.5)', 0.9);
      stroke(p, [q(-0.17, 0.47), q(0, 0.43), q(0.17, 0.47)], '#9c3327', (0.045 * k) / p.line);
    },
  });
  ink(p, oval(x, y - h, 0.195 * k, 0.05 * k), '#9c3327', at, { soft: 0.05 * k });
}

/** The brush, measured from the wrist: metres along the hand and metres to the side of the thumb. */
export const BRUSH = { tip: [0.205, -0.015], end: [-0.035, 0.08] } as const;

/** Tip and end of the brush in the picture. */
function brushIn(p: Pen, side: Side): [P2, P2] {
  const { u, v, at } = handAxes(p, side),
    k = small(p),
    q = ([a, b]: readonly [number, number]): P2 => [at[0] + (u[0] * a + v[0] * b) * k, at[1] + (u[1] * a + v[1] * b) * k];
  return [q(BRUSH.tip), q(BRUSH.end)];
}

export function flame(p: Pen, x: number, y: number, h: number, on: number) {
  if (on <= 0.02) return;
  const g = p.g,
    w = h * 0.1 * Math.sin(p.t * 19),
    q = g.createLinearGradient(0, y - h, 0, y);
  q.addColorStop(0, `rgba(255,170,60,${0.85 * clamp(on)})`);
  q.addColorStop(0.5, `rgba(255,236,170,${clamp(on)})`);
  q.addColorStop(1, `rgba(255,250,235,${clamp(on)})`);
  g.fillStyle = q;
  g.fill(
    curve([
      [x, y],
      [x - h * 0.2, y - h * 0.28],
      [x + w, y - h],
      [x + h * 0.2, y - h * 0.28],
    ]).path,
  );
}

function steam(p: Pen, x: number, y: number, k: number) {
  for (let i = 0; i < 2; i++) {
    const u = (p.t * 0.5 + i * 0.5) % 1;
    stroke(
      p,
      [
        [x + (i - 0.5) * 0.02 * k, y - u * 0.05 * k],
        [x + (i - 0.5) * 0.05 * k, y - (0.04 + u * 0.05) * k],
        [x + (i - 0.5) * 0.01 * k, y - (0.08 + u * 0.06) * k],
      ],
      `rgba(235,235,225,${0.34 * Math.sin(u * Math.PI)})`,
      2.2,
    );
  }
}
