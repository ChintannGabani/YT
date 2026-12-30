// मरे हुए: the dead of this town. Bare grey clay with cracks, black holes for eyes, a far light in them.
// Near (deadFace, deadFingers) and far away in the fog (deadRow).
import type { Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, clamp, css, lerp, mixc, noise1, rnd, rng, smooth } from '../../../../../engine/src/util.ts';
import { type P2, curve, ease, glowAt, oval, part, tube } from '../../../../../engine/library/paint/kit.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';

const CLAY = '#b9bdb0',
  COLD = '#0a1424';

// ------------------------------------------------------------------ a face from very near
export interface DeadFace {
  /** Leaning of the head, in radians. */ tilt?: number;
  /** Where she looks: -1 to 1 to the right, -1 to 1 down. */ look?: P2;
  /** How much of the light in the eyes is there, and how far the mouth is open. */ eyes?: number;
  mouth?: number;
  /** Direction to the lamp. */ light?: P2;
  t?: number;
}

/** (x, y) = middle of the face, R = half of its height. */
export function deadFace(g: Ctx, x: number, y: number, R: number, o: DeadFace = {}) {
  const { tilt = 0, look = [0, 0], eyes = 1, light = [-0.8, 0.5], t = 0 } = o,
    r = rng(17),
    line = R * 0.014,
    sh = look[0] * R * 0.1,
    at = (pts: [number, number, number?][]): P2[] => pts.map(([a, b, s = 0]) => [a * R + sh * s, b * R]);
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  // the white cloth over the head, and the black hair under it
  part(
    g,
    curve(
      at([
        [-0.98, -0.2],
        [-0.8, -0.98],
        [0, -1.34],
        [0.8, -0.98],
        [0.98, -0.2],
        [1.18, 1.3],
        [1.6, 2.7],
        [-1.6, 2.7],
        [-1.18, 1.3],
      ]),
    ),
    '#c9ccc2',
    {
      line,
      light,
      soft: R * 0.4,
      dark: 0.75,
      tone: '#0c1626',
      rim: R * 0.05,
      inside: c => {
        for (let i = 0; i < 12; i++) {
          const u = (i / 11) * 2 - 1;
          c.strokeStyle = `rgba(30,40,56,${0.25 + 0.3 * r()})`;
          c.lineWidth = R * (0.012 + 0.02 * r());
          c.beginPath();
          c.moveTo(u * R * 0.75, -R * 1.2);
          c.bezierCurveTo(u * R * 1.2, -R * 0.2, u * R * 1.1, R, u * R * 1.5, R * 2.7);
          c.stroke();
        }
      },
    },
  );
  part(
    g,
    curve(
      at([
        [-0.8, -0.35],
        [-0.55, -1.02],
        [0, -1.16],
        [0.55, -1.02],
        [0.8, -0.35],
        [0.86, 1],
        [0.95, 2.4],
        [-0.95, 2.4],
        [-0.86, 1],
      ]),
    ),
    '#0b0a10',
    { line: 0, light, soft: R * 0.2, dark: 0.3, rim: R * 0.03, lit: 0.12 },
  );
  part(
    g,
    tube(
      at([
        [0, 0.6, 0.4],
        [0, 1.5, 0.3],
      ]),
      [0.27 * R, 0.34 * R],
    ),
    '#7f857d',
    { line, light, soft: R * 0.3, dark: 0.8, tone: '#070b14' },
  );
  // the face with stains and cracks
  part(
    g,
    curve(
      at([
        [0, -0.98, 0.2],
        [0.46, -0.8, 0.2],
        [0.63, -0.24, 0.1],
        [0.55, 0.34],
        [0.24, 0.86, 0.3],
        [0, 0.97, 0.4],
        [-0.24, 0.86, 0.3],
        [-0.55, 0.34],
        [-0.63, -0.24, 0.1],
        [-0.46, -0.8, 0.2],
      ]),
    ),
    CLAY,
    {
      line,
      light,
      soft: R * 0.42,
      dark: 0.72,
      tone: COLD,
      rim: R * 0.05,
      lit: 0.5,
      shine: '#ffcf90',
      inside: c => {
        for (let i = 0; i < 420; i++) {
          c.fillStyle = r() < 0.5 ? 'rgba(70,74,66,.16)' : 'rgba(240,244,226,.13)';
          c.beginPath();
          c.ellipse((r() - 0.5) * 1.3 * R, (r() - 0.5) * 2 * R, R * (0.01 + 0.035 * r()), R * (0.008 + 0.018 * r()), r() * 3, 0, TAU);
          c.fill();
        }
        c.lineCap = 'round';
        for (const [X, Y, long, turn, w] of [
          [0.4, -0.95, 1.25, 1.9, 0.03],
          [-0.6, 0.05, 0.7, 0.4, 0.022],
          [0.55, 0.3, 0.62, 2.7, 0.022],
          [-0.1, 0.95, 0.42, -1.4, 0.016],
        ])
          clayCrack(c, X * R, Y * R, long * R, turn, w * R, R, r);
      },
    },
  );
  for (const s of [-1, 1]) eyeHole(g, R, s, sh, look, eyes);
  part(
    g,
    tube(
      [
        [sh * 1.1, -0.06 * R],
        [sh * 1.45, 0.16 * R],
        [sh * 1.6, 0.27 * R],
      ],
      [0.035 * R, 0.055 * R, 0.085 * R],
    ),
    '#b4b8ab',
    { line: 0, light, soft: R * 0.09, dark: 0.65, tone: COLD, rim: R * 0.03, lit: 0.45 },
  );
  g.fillStyle = '#15110f';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(sh * 1.6 + s * R * 0.045, 0.315 * R, R * 0.022, R * 0.013, 0, 0, TAU);
    g.fill();
  }
  const open = o.mouth ?? 0.2,
    lips = curve([
      [-0.21 * R + sh, 0.545 * R],
      [sh * 1.2, 0.515 * R - open * R * 0.05],
      [0.21 * R + sh, 0.545 * R],
      [0.09 * R + sh * 1.2, 0.565 * R + open * R * 0.3],
      [-0.09 * R + sh * 1.2, 0.565 * R + open * R * 0.3],
    ]);
  g.fillStyle = '#0b0608';
  g.fill(lips.path);
  g.strokeStyle = 'rgba(70,66,60,.9)';
  g.lineWidth = R * 0.018;
  g.stroke(lips.path);
  // single hairs over the face
  const hair = (x0: number, y0: number, x1: number, y1: number, w: number, col: string, b: number) => {
    g.fillStyle = col;
    g.fill(
      tube(
        [
          [x0, y0],
          [lerp(x0, x1, 0.35) + b, lerp(y0, y1, 0.35)],
          [lerp(x0, x1, 0.7) + b * 0.6 + R * 0.02 * noise1(t * 1.4, x0), lerp(y0, y1, 0.7)],
          [x1 + R * 0.03 * noise1(t * 1.1, x1), y1],
        ],
        [w, w * 1.1, w * 0.8, w * 0.15],
      ).path,
    );
  };
  for (let i = 0; i < 30; i++) {
    const s = i % 2 ? 1 : -1,
      u = r();
    hair(
      s * R * (0.04 + 0.42 * u),
      -1.1 * R,
      s * R * (0.52 + 0.34 * u + 0.06 * r()),
      R * (0.9 + 1.3 * r()),
      R * (0.014 + 0.035 * r()),
      css(mixc('#07060b', '#2a2c3a', r() * 0.7)),
      s * R * (0.26 + 0.2 * u),
    );
  }
  for (let i = 0; i < 5; i++)
    hair(R * (0.12 + 0.05 * i), -1.08 * R, R * (0.1 + 0.09 * i), R * (0.55 + 0.4 * r()), R * 0.014, '#0b0a10', R * 0.12);
  g.restore();
}

function clayCrack(c: Ctx, X: number, Y: number, long: number, turn: number, w: number, R: number, r: () => number) {
  let a = turn;
  for (let i = 0; i < 9; i++) {
    a += (r() - 0.5) * 1.2;
    const nx = X + (Math.cos(a) * long) / 9,
      ny = Y + (Math.sin(a) * long) / 9;
    c.strokeStyle = 'rgba(24,22,22,.92)';
    c.lineWidth = w * (1 - i / 10);
    c.beginPath();
    c.moveTo(X, Y);
    c.lineTo(nx, ny);
    c.stroke();
    c.strokeStyle = 'rgba(245,240,215,.32)';
    c.lineWidth = w * 0.4;
    c.beginPath();
    c.moveTo(X + w * 0.6, Y + w * 0.6);
    c.lineTo(nx + w * 0.6, ny + w * 0.6);
    c.stroke();
    if (r() < 0.42 && long > R * 0.25) clayCrack(c, nx, ny, long * 0.5, a + (r() < 0.5 ? 1 : -1), w * 0.6, R, r);
    X = nx;
    Y = ny;
  }
}

function eyeHole(g: Ctx, R: number, s: number, sh: number, look: P2, eyes: number) {
  const ex = 0.265 * s * R + sh,
    ey = -0.13 * R + look[1] * R * 0.05,
    hole = curve([
      [ex - 0.205 * R, ey + 0.02 * R],
      [ex - 0.1 * R, ey - 0.155 * R],
      [ex + 0.1 * R, ey - 0.155 * R],
      [ex + 0.205 * R, ey + 0.02 * R],
      [ex + 0.1 * R, ey + 0.155 * R],
      [ex - 0.1 * R, ey + 0.165 * R],
    ]);
  g.save();
  g.shadowColor = 'rgba(20,22,26,.9)';
  g.shadowBlur = R * 0.16;
  g.fillStyle = '#050407';
  g.fill(hole.path);
  g.fill(hole.path);
  g.restore();
  if (eyes > 0) {
    const px = ex + look[0] * R * 0.075,
      py = ey + look[1] * R * 0.05,
      q = g.createRadialGradient(px, py, 0, px, py, R * 0.1);
    q.addColorStop(0, `rgba(255,250,225,${eyes})`);
    q.addColorStop(0.28, `rgba(255,236,190,${0.95 * eyes})`);
    q.addColorStop(0.42, `rgba(255,190,110,${0.35 * eyes})`);
    q.addColorStop(1, 'rgba(255,170,90,0)');
    g.fillStyle = q;
    g.fillRect(px - R * 0.12, py - R * 0.12, R * 0.24, R * 0.24);
  }
  g.strokeStyle = 'rgba(30,28,28,.85)';
  g.lineWidth = R * 0.018;
  g.beginPath();
  g.moveTo(ex - 0.2 * R * s, ey - 0.3 * R);
  g.quadraticCurveTo(ex, ey - 0.33 * R, ex + 0.2 * R * s, ey - 0.23 * R);
  g.stroke();
}

/** Four fingers that close round an iron bar. side: 1 = from the left. u = how far they are closed. */
export function deadFingers(g: Ctx, x: number, y: number, R: number, side: number, light: P2, u = 1) {
  for (let i = 0; i < 4; i++) {
    const a = smooth(clamp(u * 2.2 - i * 0.3));
    if (a <= 0.02) continue;
    const tip = lerp(-0.3, 0.16, a),
      end: P2 = [x + side * R * tip, y + i * R * 0.165 + R * 0.05];
    part(
      g,
      tube(
        [[x - side * R * 0.42, y + i * R * 0.17 - R * 0.02], [x + side * R * lerp(-0.36, -0.05, a), y + i * R * 0.165 - R * 0.02], end],
        [R * 0.075, R * 0.082, R * 0.058],
      ),
      '#aeb3a6',
      {
        line: R * 0.012,
        light,
        soft: R * 0.08,
        dark: 0.7,
        tone: COLD,
        rim: R * 0.02,
        inside: c => {
          c.fillStyle = 'rgba(40,38,34,.75)';
          c.beginPath();
          c.ellipse(end[0], end[1], R * 0.035, R * 0.028, 0, 0, TAU);
          c.fill();
        },
      },
    );
  }
}

// ------------------------------------------------------------------ far away in the fog
export interface FarWoman {
  /** -1 to 1: where she looks. */ turn: number;
  /** Light in the eyes. */ glow: number;
  sway: number;
  /** Which one of the row: every one is a little different. */ n: number;
  t: number;
}

/** A woman far away: white saree with a red border, long open black hair, the arms hang. (x, y) = her feet, k = points for one metre. */
export function farWoman(g: Ctx, x: number, y: number, k: number, { turn, glow, sway, n, t }: FarWoman) {
  const p = (a: number, b: number): P2 => [x + (a + sway * b * 0.1) * k, y - b * k],
    wide = (list: number[]) => list.map(v => v * k),
    loose = (i: number) => 0.018 * noise1(t * 1.3 + i * 1.7, n),
    skin = '#8e9a95',
    night = '#070a11';
  const look = {
    line: k * 0.005,
    ink: '#0b1820',
    light: [0.5, -0.7] as P2,
    soft: k * 0.1,
    dark: 0.8,
    tone: '#1d3a47',
    rim: k * 0.012,
    lit: 0.26,
    shine: '#d3e8dd',
  };
  for (const s of [-1, 1]) {
    part(g, tube([p(0.165 * s, 1.18), p(0.215 * s, 0.94), p(0.205 * s, 0.7)], wide([0.044, 0.034, 0.024])), skin, look);
    for (let i = 0; i < 4; i++)
      part(
        g,
        tube(
          [p((0.19 + i * 0.012) * s, 0.7), p((0.185 + i * 0.016) * s, 0.63), p((0.18 + i * 0.017) * s, 0.565)],
          wide([0.01, 0.008, 0.004]),
        ),
        skin,
        { ...look, line: k * 0.003, soft: 3 },
      );
  }
  const line = (c: Ctx, colour: string, w: number, a: P2, b: P2, d: P2) => {
    c.strokeStyle = colour;
    c.lineWidth = w * k;
    c.beginPath();
    c.moveTo(...a);
    c.quadraticCurveTo(...b, ...d);
    c.stroke();
  };
  part(
    g,
    curve([
      p(-0.06, 1.3),
      p(-0.175, 1.22),
      p(-0.15, 0.98),
      p(-0.115, 0.82),
      p(-0.165, 0.62),
      p(-0.2, 0.3),
      p(-0.215 + loose(1), 0.015),
      p(-0.08, -0.02),
      p(0.09, 0),
      p(0.235 + loose(2), 0.02),
      p(0.19, 0.35),
      p(0.165, 0.62),
      p(0.115, 0.82),
      p(0.15, 0.98),
      p(0.175, 1.22),
      p(0.06, 1.3),
    ]),
    '#a3b2b0',
    {
      ...look,
      inside: c => {
        for (let i = 0; i < 6; i++)
          line(c, 'rgba(16,40,52,.5)', 0.008, p(-0.09 + i * 0.036, 0.8), p(-0.13 + i * 0.055, 0.4), p(-0.18 + i * 0.075, 0));
        line(c, 'rgba(150,40,40,.6)', 0.022, p(-0.22, 0.045), p(0, 0.01), p(0.24, 0.05));
        line(c, 'rgba(150,40,40,.6)', 0.022, p(-0.16, 1.2), p(0.03, 1.02), p(0.12, 0.8));
        for (const [a, b] of [
          [0.02, 0.02],
          [0.05, 0.05],
        ])
          line(c, 'rgba(16,40,52,.4)', 0.006, p(-0.16 + a, 1.17 - b), p(0.01, 0.98 - b), p(0.1, 0.8));
      },
    },
  );
  // hair, then the face in it, then single locks over the face
  const hx = turn * 0.045,
    nod = 0.03 * noise1(n * 3.1, 4),
    fx = hx * 1.5,
    fy = 1.455 + nod,
    s = n % 2 ? 1 : -1;
  const lock = (x0: number, x1: number, x2: number, low: number, r: number) => {
    g.fillStyle = night;
    g.fill(
      tube(
        [p(x0 + hx, 1.55 + nod), p(x1 + hx * 0.8, 1.38), p((x1 + x2) / 2, 1.16), p(x2 + loose(x2 * 40), low)],
        wide([r, r * 1.15, r * 0.95, r * 0.12]),
      ).path,
    );
  };
  lock(-0.03, -0.085, -0.11, 0.7 + 0.05 * noise1(n, 1), 0.052);
  lock(0.03, 0.085, 0.115, 0.74 + 0.05 * noise1(n, 2), 0.052);
  g.fillStyle = night;
  const top = p(hx, 1.505 + nod);
  g.fill(oval(top[0], top[1], 0.096 * k, 0.108 * k).path);
  part(
    g,
    curve([
      p(fx, fy + 0.075),
      p(fx + 0.05, fy + 0.045),
      p(fx + 0.053, fy - 0.02),
      p(fx + 0.024, fy - 0.095),
      p(fx - 0.024, fy - 0.095),
      p(fx - 0.053, fy - 0.02),
      p(fx - 0.05, fy + 0.045),
    ]),
    '#a7b0a4',
    { ...look, line: 0, soft: k * 0.045, dark: 0.85, lit: 0.12 },
  );
  const eyes = [-1, 1].map(q => p(fx + q * 0.022 + turn * 0.008, fy + 0.006)),
    mouth = p(fx + turn * 0.008, fy - 0.056);
  g.fillStyle = '#04060a';
  for (const [ex, ey, rx, ry] of [
    [...eyes[0], 0.0155, 0.0165],
    [...eyes[1], 0.0155, 0.0165],
    [...mouth, 0.012, 0.01],
  ]) {
    g.beginPath();
    g.ellipse(ex, ey, rx * k, ry * k, 0, 0, TAU);
    g.fill();
  }

  lock(0.035 * s, 0.046 * s, 0.055 * s, 0.92, 0.019);
  lock(0.02 * s, 0.026 * s, 0.035 * s, 1.02, 0.01);
  lock(-0.05 * s, -0.066 * s, -0.07 * s, 0.9, 0.016);
  if (glow > 0)
    for (const [ex, ey] of eyes) {
      const z = 0.055 * k,
        e = g.createRadialGradient(ex, ey, 0, ex, ey, z);
      e.addColorStop(0, `rgba(255,250,225,${glow})`);
      e.addColorStop(0.13, `rgba(255,222,150,${0.9 * glow})`);
      e.addColorStop(0.32, `rgba(255,170,80,${0.3 * glow})`);
      e.addColorStop(1, 'rgba(255,150,70,0)');
      g.fillStyle = e;
      g.fillRect(ex - z, ey - z, z * 2, z * 2);
    }
}

/** Where they stand: metres from the middle of the picture, depth, and who comes first. */
const ROW: [number, number, number][] = [
  [-1.9, 0.6, 0.3],
  [-1.05, 0.52, 0],
  [-0.35, 0.66, 0.5],
  [0.45, 0.55, 0.2],
  [1.15, 0.62, 0.7],
  [0.05, 0.44, 0.35],
  [1.75, 0.48, 0.1],
];

/** Women in the fog. "shown" lets them come out of it one after the other, "turned" makes them look at the viewer. */
export function deadRow(s: Stage, shown: number, turned: number) {
  if (shown <= 0.01) return;
  ROW.forEach(([X, d, when], n) => {
    const on = ease(shown, when * 0.6, when * 0.6 + 0.4);
    if (on <= 0) return;
    const { g, T } = s;
    g.save();
    g.globalAlpha = on * lerp(0.62, 0.95, (d - 0.44) / 0.22);
    farWoman(g, s.x(X + s.v.x, d), s.y(0, d) + 8 * s.u, s.v.k * d * 1.05, {
      turn: lerp(-0.9 + 0.4 * rnd(n), 0.05, ease(turned, when * 0.4, when * 0.4 + 0.5)),
      glow: ease(turned, 0.4 + when * 0.3, 0.7 + when * 0.3),
      sway: 0.2 * noise1(T * 0.7, n),
      n,
      t: T,
    });
    g.restore();
  });
}

/** When everything is dark, only their eyes are left. They blink one by one. "free" says if nothing stands before a point of the picture: no eyes shine through a wall. */
export function deadEyes(s: Stage, strong: number, free: (x: number) => boolean) {
  if (strong <= 0.01) return;
  s.g.save();
  s.g.globalCompositeOperation = 'lighter';
  ROW.forEach(([X, d], n) => {
    if (rnd(n + Math.floor(s.T * 4)) > 0.93) return;
    const q = s.v.k * d * 1.05,
      x = s.x(X + s.v.x, d) + (0.004 + 0.029 * noise1(s.T * 0.7, n)) * q,
      y = s.y(0, d) + 8 * s.u - (1.461 + 0.03 * noise1(n * 3.1, 4)) * q;
    if (!free(x)) return;
    for (const e of [-1, 1]) {
      glowAt(s.g, x + e * 0.022 * q, y, 13 * s.u, '#ffb765', 0.9 * strong);
      glowAt(s.g, x + e * 0.022 * q, y, 3.6 * s.u, '#fff6d7', strong, 0.8);
    }
  });
  s.g.restore();
}
