// माधो काका का चाक, painted: the room of the old potter at night. Every story begins and ends here.
// Mud walls with white drawings, a shelf where every person of the town stands as a clay doll, a kiln, the wheel, bowls of paint.
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { TAU, clamp, css, lerp, mixc, noise1, rng, shade } from '../../../../../engine/src/util.ts';
import { drawDoll } from '../../../../../engine/library/paint/doll.ts';
import {
  type P2,
  type V3,
  curve,
  dab,
  fbm2,
  glowAt,
  inner,
  oval,
  part,
  poly,
  sheet,
  strokes,
  tube,
} from '../../../../../engine/library/paint/kit.ts';
import type { Look } from '../../../../../engine/library/paint/pen.ts';
import type { PaintPlace, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Actor } from '../../../../../engine/library/paint/scene.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { drawLantern } from '../../../../../engine/library/paint/things.ts';
import { depthOf } from '../../../../../engine/library/paint/view.ts';
import { boards, crack, farTree, grass, paintGround, plaster, pot, windowFrame } from '../../../../../engine/library/paint/walls.ts';
import { paintShelf, taak } from './taak.ts';

const S = 400,
  LEFT = -4.4,
  RIGHT = 4.6,
  TOP = 3.5,
  LOW = -0.25,
  WALL = 0.86;
const WINDOW = { x: -2.5, y: 1.18, w: 0.86, h: 0.92 },
  DOOR = { x: 2.12, w: 0.98, h: 1.94 };
/** The hanging lantern: where its rope begins and where the flame is. */
const LANTERN: V3 = [0.74, 1.5, 0.45],
  ROPE = 2.72;
const BHATTI = { x: -1.98, mouth: 0.21 },
  DIYA: V3 = [1.72, 1.36, -0.78];
const CHALK = 'rgba(244,236,214,',
  px = (x: number) => (x - LEFT) * S,
  py = (y: number) => (TOP - y) * S;
type Chance = () => number;

// ------------------------------------------------------------------ painted once
/** The night behind the window: moon haze, a palm, roofs. */
function outside(): Canvas {
  const { c, g } = sheet(760, 760),
    r = rng(5),
    e = g.createLinearGradient(0, 0, 0, 760);
  e.addColorStop(0, '#0c1e30');
  e.addColorStop(0.55, '#2c586c');
  e.addColorStop(1, '#5d8a90');
  g.fillStyle = e;
  g.fillRect(0, 0, 760, 760);
  const m = g.createRadialGradient(500, 210, 20, 500, 210, 330);
  m.addColorStop(0, 'rgba(225,232,205,.95)');
  m.addColorStop(0.17, 'rgba(210,224,205,.85)');
  m.addColorStop(0.2, 'rgba(170,200,196,.35)');
  m.addColorStop(1, 'rgba(150,190,196,0)');
  g.fillStyle = m;
  g.fillRect(0, 0, 760, 760);
  for (let i = 0; i < 9; i++)
    farTree(g, 40 + i * 92, 560 - 30 * r(), 70 + 50 * r(), (y, k) => mixc('#16303c', '#35606a', clamp((y - 440) / 240) + k), r);
  g.strokeStyle = '#122630';
  g.lineCap = 'round';
  g.lineWidth = 17;
  g.beginPath();
  g.moveTo(230, 760);
  g.quadraticCurveTo(214, 500, 262, 300);
  g.stroke();
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI * (0.02 + 0.08 * i),
      l = 120 + 34 * r(),
      x = Math.cos(a),
      y = Math.sin(a);
    g.fillStyle = '#122630';
    g.fill(
      tube(
        [
          [262, 300],
          [262 + x * l * 0.55, 296 + y * l * 0.62],
          [262 + x * l * 1.05, 300 + y * l * 0.36 + 22],
          [262 + x * l * 1.2, 300 + y * l * 0.1 + 66],
        ],
        [3, 7, 5, 1],
      ).path,
    );
  }
  return c;
}

/** The yard behind the door at night: far trees, a hut with one small light, a low wall with a gap, and the path that comes to our door. */
function yard(): Canvas {
  const w = 1.5 * S,
    h = 2.25 * S,
    far = 1.05 * S,
    { c, g } = sheet(w, h),
    r = rng(31);
  const sky = g.createLinearGradient(0, 0, 0, far);
  sky.addColorStop(0, '#0a1826');
  sky.addColorStop(0.55, '#1f4658');
  sky.addColorStop(1, '#6b9a9c');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(222,234,228,${0.12 + 0.5 * r()})`;
    g.beginPath();
    g.arc(r() * w, r() * far * 0.62, 0.8 + 1.4 * r(), 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 8; i++)
    farTree(g, (i * w) / 7, far - 18 - 30 * r(), 50 + 40 * r(), (y, k) => mixc('#1b3a47', '#4a7c84', clamp((y - far + 120) / 150) + k), r);
  // the hut of a neighbour. Somebody is awake there
  const hx = w * 0.36,
    hy = far + 14;
  g.fillStyle = '#1c3640';
  g.fill(
    poly([
      [hx - 62, hy],
      [hx - 62, hy - 52],
      [hx + 52, hy - 52],
      [hx + 52, hy],
    ]).path,
  );
  g.fillStyle = '#122730';
  g.fill(
    poly([
      [hx - 82, hy - 46],
      [hx - 40, hy - 92],
      [hx + 32, hy - 92],
      [hx + 72, hy - 46],
    ]).path,
  );
  g.fillStyle = '#ffc06a';
  g.fillRect(hx - 14, hy - 36, 13, 15);
  glowAt(g, hx - 7, hy - 28, 46, '#ffb258', 0.5);
  const ground = g.createLinearGradient(0, far, 0, h);
  ground.addColorStop(0, '#54838a');
  ground.addColorStop(0.25, '#2d4d55');
  ground.addColorStop(1, '#14242b');
  g.fillStyle = ground;
  g.fillRect(0, far + 10, w, h);
  // everything near is painted in the colours of the day first, then the night is laid over it
  const day = sheet(w, h),
    q = day.g,
    side = (y: number, k: number) =>
      w * (0.5 + 0.1 * Math.sin((y - far) / 120)) + k * lerp(16, w * 0.3, Math.pow((y - far) / (h - far), 1.25)),
    way = curve(
      [
        ...[40, 110, 190, 300, 420, 520].map((d): P2 => [side(far + d, -1) + 9 * (r() - 0.5), far + d]),
        ...[520, 420, 300, 190, 110, 40].map((d): P2 => [side(far + d, 1) + 9 * (r() - 0.5), far + d]),
      ],
      true,
      0.7,
    );
  part(q, way, '#b9a27c', {
    line: 0,
    soft: 40,
    inside: t => strokes(t, way.box, 240, 74, 9, (_x, _y, z) => shade('#c4ad86', 0.7 + z() * 0.55), { seed: 5, spread: 0.3, a: 0.55 }),
  });
  for (const [x0, x1] of [
    [-20, w * 0.36],
    [w * 0.68, w + 20],
  ]) {
    const y = far + 74,
      wall = curve(
        [
          [x0, y],
          [x0, y - 66],
          [lerp(x0, x1, 0.4), y - 74],
          [x1 - 6, y - 62],
          [x1 + (x0 < 0 ? 10 : 0), y],
        ],
        true,
        0.25,
      );
    part(q, wall, '#a08162', {
      line: 2.6,
      soft: 26,
      inside: t => strokes(t, wall.box, 90, 60, 8, (_x, _y, z) => shade('#ab8c6b', 0.68 + z() * 0.5), { seed: 8, spread: 0.4, a: 0.5 }),
    });
  }
  for (const x of [w * 0.38, w * 0.66])
    part(
      q,
      tube(
        [
          [x, far + 86],
          [x + 4 * (r() - 0.5), far - 34],
        ],
        [6, 5],
      ),
      '#8d6b45',
      { line: 2.4, soft: 5 },
    );
  for (const d of [90, 170, 270, 390]) {
    grass(q, -10, side(far + d, -1) - 6, far + d, 5 + d / 40, r, 26 + d * 0.13);
    grass(q, side(far + d, 1) + 6, w + 10, far + d, 5 + d / 40, r, 26 + d * 0.13);
  }
  q.globalCompositeOperation = 'source-atop';
  const night = q.createLinearGradient(0, far, 0, h);
  night.addColorStop(0, 'rgba(58,104,116,.72)');
  night.addColorStop(1, 'rgba(12,32,44,.72)');
  q.fillStyle = night;
  q.fillRect(0, 0, w, h);
  g.drawImage(day.c, 0, 0);
  for (let i = 0; i < 22; i++) dab(g, r() * w, far + (r() - 0.25) * 110, 240 + 160 * r(), 40 + 40 * r(), 0, '#b4d0cd', 0.1, i);
  return c;
}

/** White drawings with a finger and rice paste: a sun, birds, a round dance, hands. */
function drawings(g: Ctx, r: Chance) {
  const pen = (a: number, w: number) => {
    g.strokeStyle = `${CHALK}${a})`;
    g.fillStyle = `${CHALK}${a})`;
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
  };
  const dots = (pts: P2[], d: number) => {
    for (const [x, y] of pts) {
      g.beginPath();
      g.arc(x + (r() - 0.5) * 3, y + (r() - 0.5) * 3, d * (0.75 + 0.5 * r()), 0, TAU);
      g.fill();
    }
  };
  const round = (x: number, y: number, R: number, n: number): P2[] =>
    Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * R, y + Math.sin((i / n) * TAU) * R]);
  // the sun over the window
  const sx = px(-3.35),
    sy = py(1.95);
  pen(0.82, 7);
  for (const R of [30, 62]) {
    g.beginPath();
    g.arc(sx, sy, R, 0, TAU);
    g.stroke();
  }

  dots(round(sx, sy, 46, 12), 5.5);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    g.beginPath();
    g.moveTo(sx + Math.cos(a) * 74, sy + Math.sin(a) * 74);
    g.lineTo(sx + Math.cos(a) * (i % 2 ? 98 : 116), sy + Math.sin(a) * (i % 2 ? 98 : 116));
    g.stroke();
  }
  // people in a round dance: two triangles, a head, thin legs. One of them has no head
  const dancer = (x: number, y: number, k: number, turn: number, head: boolean) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    pen(0.8, 4.4 * k);
    g.fill(
      poly([
        [-16 * k, -44 * k],
        [16 * k, -44 * k],
        [0, -18 * k],
      ]).path,
    );
    g.fill(
      poly([
        [0, -20 * k],
        [14 * k, 4 * k],
        [-14 * k, 4 * k],
      ]).path,
    );
    if (head) {
      g.beginPath();
      g.arc(0, -56 * k, 8.5 * k, 0, TAU);
      g.fill();
    }
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 7 * k, 4 * k);
      g.lineTo(s * 12 * k, 22 * k);
      g.lineTo(s * 9 * k, 40 * k);
      g.stroke();
      g.beginPath();
      g.moveTo(s * 15 * k, -43 * k);
      g.lineTo(s * 31 * k, -30 * k);
      g.stroke();
    }
    g.restore();
  };
  const dx = px(3.72),
    dy = py(1.72);
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU;
    dancer(dx + Math.cos(a) * 128, dy + Math.sin(a) * 128, 0.92, a + Math.PI / 2, i !== 8);
  }

  pen(0.75, 5);
  g.beginPath();
  for (let i = 0; i < 70; i++) {
    const a = i * 0.32,
      R = 4 + i * 0.72;
    g.lineTo(dx + Math.cos(a) * R, dy + Math.sin(a) * R);
  }
  g.stroke();
  // half flowers over the door
  for (let n = 0; n < 5; n++) {
    const x = px(DOOR.x + DOOR.w / 2) + (n - 2) * 104,
      y = py(2.3),
      big = n === 2 ? 1.25 : 1;
    pen(0.8, 5);
    for (const R of [16, 30]) {
      g.beginPath();
      g.arc(x, y, R * big, Math.PI, TAU);
      g.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1 + (i + 0.5) / 7),
        p = (q: number, d: number): P2 => [x + Math.cos(a + d) * q * big, y + Math.sin(a + d) * q * big];
      g.stroke(curve([p(33, -0.18), p(50, -0.12), p(62, 0), p(50, 0.12), p(33, 0.18)], false).path);
    }
    dots([[x, y - 5]], 6);
    if (n < 4)
      dots(
        [
          [x + 52, y - 4],
          [x + 52, y - 22],
        ],
        5,
      );
  }
  // hands at the door, pressed on with white paste
  for (const [x, y, turn, a] of [
    [1.86, 1.22, -0.2, 0.55],
    [1.9, 0.94, 0.12, 0.4],
    [3.34, 1.3, 0.25, 0.5],
  ]) {
    g.save();
    g.translate(px(x), py(y));
    g.rotate(turn);
    pen(a, 1);
    g.beginPath();
    g.ellipse(0, 0, 21, 24, 0, 0, TAU);
    g.fill();
    for (let i = 0; i < 4; i++)
      g.fill(
        tube(
          [
            [-16 + i * 11, -18],
            [-21 + i * 14, -52 - (i === 1 || i === 2 ? 9 : 0)],
          ],
          [6, 4.6],
        ).path,
      );
    g.fill(
      tube(
        [
          [18, 4],
          [40, -16],
        ],
        [6.4, 4.8],
      ).path,
    );
    g.restore();
  }
  // the border over the red band: triangles and dots all along the wall
  const y0 = py(0.62);
  pen(0.72, 5);
  g.beginPath();
  g.moveTo(0, y0 + 8);
  g.lineTo(px(RIGHT), y0 + 10);
  g.stroke();
  for (let x = 20, i = 0; x < px(RIGHT); x += 62, i++) {
    g.beginPath();
    g.moveTo(x, y0 + 20);
    g.lineTo(x + 27, y0 + 62 + (r() - 0.5) * 5);
    g.lineTo(x + 54, y0 + 20);
    g.stroke();
  }

  dots(
    Array.from({ length: 58 }, (_, i): P2 => [47 + i * 62, y0 + 78]),
    6,
  );
}

/** Clay dolls on two boards. Where the watchman belongs there is only a ring in the dust: the potter is just painting him. */
function shelf(g: Ctx, people: Record<string, Look>, r: Chance) {
  const x0 = -1.42,
    x1 = 1.36,
    light: P2 = [px(1.2), py(1.5)],
    order: (string | null)[][] = [
      ['dadi', 'golu', 'chutki', 'meera', 'suresh', null, 'kiran', 'vikas', 'babu'],
      ['lala', 'madam', 'raghu', 'purana', 'koi', 'koi', 'koi'],
    ];
  [1.4, 1.98].forEach((h, row) => {
    const y = py(h);
    g.fillStyle = 'rgba(20,10,14,.34)';
    g.fillRect(px(x0), y + 16, px(x1) - px(x0), 46);
    for (const x of [x0 + 0.16, x1 - 0.16])
      part(
        g,
        poly([
          [px(x) - 11, y + 12],
          [px(x) + 11, y + 12],
          [px(x) + 11, y + 34],
          [px(x) - 9, y + 88],
        ]),
        '#5a3a28',
        { line: 3, soft: 8 },
      );
    boards(g, px(x0), y - 2, px(x1) - px(x0), 22, 1, '#8a5f3e', r);
    g.fillStyle = 'rgba(16,8,10,.8)';
    g.fillRect(px(x0), y + 19, px(x1) - px(x0), 4);
    order[row].forEach((id, i, all) => {
      const x = px(lerp(x0 + 0.17, x1 - 0.17, i / (all.length - 1))),
        q = row ? 0.186 * S : 0.2 * S;
      if (id === null) {
        g.strokeStyle = 'rgba(226,206,170,.5)';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(x, y - 3, 19, 5, 0, 0, TAU);
        g.stroke();
        return;
      }
      const raw = id === 'koi' || id === 'purana',
        look: Look = raw
          ? {
              name: `raw-${i}`,
              sex: i % 2 ? 'm' : 'f',
              age: 'young',
              hair: i % 2 ? 'short' : 'bun',
              outfit: i % 2 ? 'kurta' : 'saree',
              ghost: true,
            }
          : (people[id] ?? people.meera);
      g.fillStyle = 'rgba(16,8,12,.4)';
      g.beginPath();
      g.ellipse(x - 20, y - 4, 42, 8, 0, 0, TAU);
      g.fill();
      drawDoll(g, look, x, y - 3, q, { light, painted: raw ? 0 : 1, turn: ((i % 3) - 1) * 24 + 8, t: 1 + i, line: 1.5 });
    });
  });
  // small pots between the dolls of the upper board
  for (const [x, R, col] of [
    [-1.33, 15, '#a5573a'],
    [1.3, 14, '#8f4a33'],
  ] as [number, number, string][])
    pot(g, px(x), py(1.98) - 2, R, col, r, { line: 2 });
}

/** A hole in the wall for the small lamp. */
function niche(g: Ctx) {
  const x = px(DIYA[0]),
    y = py(1.28),
    arch = curve(
      [
        [x - 50, y],
        [x - 52, y - 88],
        [x, y - 138],
        [x + 52, y - 88],
        [x + 50, y],
      ],
      true,
      0.55,
    );
  g.fillStyle = '#4b3123';
  g.fill(arch.path);
  g.save();
  g.clip(arch.path);
  inner(g, arch, 'rgba(12,6,8,.9)', 22, 10, 12);
  g.restore();
  g.strokeStyle = `${CHALK}.7)`;
  g.lineWidth = 5;
  g.stroke(
    curve(
      [
        [x - 66, y + 4],
        [x - 68, y - 94],
        [x, y - 158],
        [x + 68, y - 94],
        [x + 66, y + 4],
      ],
      false,
      0.55,
    ).path,
  );
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1 + i / 8);
    g.fillStyle = `${CHALK}.7)`;
    g.beginPath();
    g.arc(x + Math.cos(a) * 84, y - 80 + Math.sin(a) * 96, 5, 0, TAU);
    g.fill();
  }

  part(
    g,
    curve([
      [x - 24, y - 12],
      [x + 30, y - 14],
      [x + 14, y + 1],
      [x - 12, y + 1],
    ]),
    '#a9563a',
    { line: 2.4, soft: 6 },
  );
  g.fillStyle = 'rgba(14,8,8,.55)';
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.ellipse(x + 20 + (i - 2) * 4, y - 60 - i * 26, 16 + i * 5, 24, 0, 0, TAU);
    g.globalAlpha = 0.25;
    g.fill();
    g.globalAlpha = 1;
  }
}

function doorway(g: Ctx, r: Chance) {
  const x = px(DOOR.x),
    y = py(0),
    w = DOOR.w * S,
    h = DOOR.h * S,
    frame = '#6a4630';
  g.fillStyle = '#1d110e';
  g.fillRect(x - 32, y - h - 32, w + 64, h + 32);
  boards(g, x - 30, y - h - 30, w + 60, 30, 1, frame, r);
  boards(g, x - 30, y - h, 30, h, 1, frame, r);
  boards(g, x + w, y - h, 30, h, 1, frame, r);
  doorBoards(g, x, y);
  mangoLeaves(g, x, y - h);
}

/** The two wings of the door, closed. (x, y) = the lower left corner. */
function doorBoards(g: Ctx, x: number, y: number) {
  const w = DOOR.w * S,
    h = DOOR.h * S,
    blue = '#4c7078',
    r = rng(71);
  boards(g, x, y - h, w / 2 - 4, h, 3, blue, r);
  boards(g, x + w / 2 + 4, y - h, w / 2 - 4, h, 3, blue, r);
  g.fillStyle = '#090708';
  g.fillRect(x + w / 2 - 5, y - h, 10, h);
  for (const v of [0.2, 0.52, 0.84])
    for (const s of [0, 1]) {
      const X = x + s * (w / 2 + 4) + 5;
      g.fillStyle = '#2a292c';
      g.fillRect(X, y - h * v, w / 2 - 14, 15);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = '#75757a';
        g.beginPath();
        g.arc(X + 18 + (i * (w / 2 - 50)) / 4, y - h * v + 7, 4, 0, TAU);
        g.fill();
      }
    }
  g.strokeStyle = '#8d8e94';
  g.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.ellipse(x + w / 2 - 6 + 4 * (i % 2), y - h * 0.62 + i * 15, 5, 9, 0, 0, TAU);
    g.stroke();
  }
}

/** Dry mango leaves on a string over the door. (x, y) = the upper left corner of the door. They stay when the door opens. */
function mangoLeaves(g: Ctx, x: number, y: number) {
  const w = DOOR.w * S,
    r = rng(73),
    on = (u: number): P2 => [lerp(x - 20, x + w + 20, u), y - 26 + 24 * Math.sin(u * Math.PI)];
  g.strokeStyle = '#2a1c14';
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i <= 20; i++) g.lineTo(...on(i / 20));
  g.stroke();
  for (let i = 0; i < 15; i++) {
    g.save();
    g.translate(...on(i / 14));
    g.rotate((r() - 0.5) * 0.6);
    part(
      g,
      curve([
        [0, -4],
        [10, 16],
        [0, 50 + r() * 12],
        [-10, 16],
      ]),
      i % 4 === 2 ? '#c9762f' : mixc('#6f6a34', '#47411f', r()),
      { line: 1.6, soft: 8, lit: 0.25 },
    );
    g.restore();
  }
}

function doorSheet(): Canvas {
  const { c, g } = sheet(DOOR.w * S, DOOR.h * S);
  doorBoards(g, 0, c.height);
  return c;
}

function leafSheet(): Canvas {
  const { c, g } = sheet((DOOR.w + 0.2) * S, 0.34 * S);
  mangoLeaves(g, 0.1 * S, 0.1 * S);
  return c;
}

/** The kiln: a round oven of mud under the window. Its mouth stays empty, the fire is drawn for every picture. */
function kiln(g: Ctx, r: Chance) {
  const x = px(BHATTI.x),
    y = py(-0.02),
    body = curve(
      [
        [x - 215, y],
        [x - 210, y - 150],
        [x - 150, y - 262],
        [x, y - 292],
        [x + 150, y - 258],
        [x + 205, y - 145],
        [x + 212, y],
      ],
      true,
      0.6,
    );
  part(g, body, '#8d6243', {
    line: 4.5,
    soft: 90,
    dark: 0.62,
    lit: 0.3,
    light: [0.6, -0.6],
    inside: c => {
      strokes(
        c,
        body.box,
        420,
        90,
        24,
        (a, b, q) => shade(mixc('#a4714b', '#5b3c2c', clamp(0.45 + fbm2(a / 90, b / 60, 4))), 0.8 + q() * 0.4),
        { seed: 6, spread: 2, a: 0.6 },
      );
      crack(c, x - 120, y - 210, 130, 1.2, r);
      crack(c, x + 130, y - 190, 120, 2.2, r);
    },
  });
  part(g, oval(x, y - 286, 92, 20), '#3a2620', { line: 4, soft: 10, lit: 0 });
  const mouth = curve(
    [
      [x - 74, y - 34],
      [x - 70, y - 112],
      [x, y - 156],
      [x + 70, y - 112],
      [x + 74, y - 34],
    ],
    true,
    0.6,
  );
  g.strokeStyle = '#5b3a29';
  g.lineWidth = 26;
  g.stroke(mouth.path);
  g.fillStyle = '#160806';
  g.fill(mouth.path);
  g.fillStyle = 'rgba(12,8,8,.5)';
  for (let i = 0; i < 16; i++) {
    g.globalAlpha = 0.16;
    g.beginPath();
    g.ellipse(x + (r() - 0.5) * 90, y - 170 - r() * 90, 40, 26, 0, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
}

/** Rafters, straw and what hangs from them. */
function roof(g: Ctx, r: Chance) {
  const e = g.createLinearGradient(0, 0, 0, py(2.62));
  e.addColorStop(0, '#1b1212');
  e.addColorStop(1, '#4a3526');
  g.fillStyle = e;
  g.fillRect(0, 0, px(RIGHT), py(2.72));
  for (let i = 0; i < 900; i++)
    dab(
      g,
      r() * px(RIGHT),
      r() * py(2.72),
      120 + 90 * r(),
      5 + 6 * r(),
      Math.PI / 2 + (r() - 0.5) * 0.5,
      mixc('#8a6a3c', '#2c1e18', r()),
      0.5,
      i,
    );
  for (let x = 60; x < px(RIGHT); x += 230) {
    g.save();
    g.translate(x, 0);
    g.transform(1, 0, -0.08, 1, 0, 0);
    boards(g, 0, 0, 34, py(2.72), 1, '#5d4229', r);
    g.restore();
  }
  const y = py(2.86);
  part(
    g,
    tube(
      [
        [-20, y],
        [px(-1), y + 8],
        [px(1.6), y - 4],
        [px(RIGHT) + 20, y + 6],
      ],
      [31, 33, 30, 33],
    ),
    '#6d4a2f',
    {
      line: 4.5,
      soft: 26,
      inside: c =>
        strokes(c, [0, y - 40, px(RIGHT), y + 40], 500, 170, 9, (_a, _b, q) => shade('#7d5737', 0.6 + q() * 0.7), {
          seed: 9,
          spread: 0.06,
          a: 0.6,
        }),
    },
  );
  // a bundle of brushes, a net with onions, an old basket
  const string = (x: number, l: number) => {
    g.strokeStyle = '#2a1c16';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(px(x), y + 20);
    g.lineTo(px(x), y + 20 + l);
    g.stroke();
    return [px(x), y + 20 + l] as P2;
  };
  const [bx, by] = string(-3.05, 60);
  for (let i = 0; i < 7; i++)
    g.fill(
      tube(
        [
          [bx, by],
          [bx + (i - 3) * 9, by + 60],
          [bx + (i - 3) * 13, by + 112],
        ],
        [3, 3.6, 7],
      ).path,
    );
  part(
    g,
    curve([
      [bx - 18, by - 6],
      [bx + 18, by - 6],
      [bx + 12, by + 14],
      [bx - 12, by + 14],
    ]),
    '#b0432f',
    { line: 2.4, soft: 6 },
  );
  const [nx, ny] = string(1.75, 34);
  for (const [a, b, q] of [
    [-14, 30, 19],
    [16, 34, 20],
    [0, 62, 21],
    [-22, 66, 16],
    [22, 70, 17],
  ])
    part(g, oval(nx + a, ny + b, q, q * 1.04), '#a4493f', { line: 2.4, soft: 9, light: [-0.5, -0.5] });
}

function walls(people: Record<string, Look>): Canvas {
  const { c, g } = sheet((RIGHT - LEFT) * S, (TOP - LOW) * S),
    r = rng(17);
  plaster(g, [0, 0, c.width, py(0) + 60], '#c08d58', '#93422e', 0.62 * S, 33);
  for (const [x, y, l, a] of [
    [-0.3, 2.5, 190, 1.4],
    [2.05, 2.4, 160, 1.9],
    [-1.5, 1.05, 120, 0.4],
    [4.1, 1, 170, 2.6],
  ])
    crack(g, px(x), py(y), l, a, r);
  drawings(g, r);
  roof(g, r);
  doorway(g, r);
  niche(g);
  kiln(g, r);
  shelf(g, people, r);
  windowFrame(g, px(WINDOW.x), py(WINDOW.y + WINDOW.h), WINDOW.w * S, WINDOW.h * S, 28, '#4a7a8c', r);
  const wx = px(WINDOW.x),
    wy = py(WINDOW.y + WINDOW.h);
  for (let i = 1; i < 6; i++) {
    const X = wx + (i * WINDOW.w * S) / 6;
    g.fillStyle = '#23242a';
    g.fillRect(X - 6, wy, 12, WINDOW.h * S);
    g.fillStyle = 'rgba(200,220,230,.35)';
    g.fillRect(X + 2, wy, 3, WINDOW.h * S);
  }
  // where the wall meets the floor it is dark and wet
  const e = g.createLinearGradient(0, py(0.22), 0, py(-0.02));
  e.addColorStop(0, 'rgba(30,14,14,0)');
  e.addColorStop(1, 'rgba(24,10,12,.65)');
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = e;
  g.fillRect(0, py(0.22), c.width, 200);
  g.globalCompositeOperation = 'source-over';
  return c;
}

/** Behind the potter on the floor: water pots, a sack of clay, a stool. S = 400 points for a metre, the foot of everything lies on the lower line. */
function behind(): Canvas {
  const { c, g } = sheet(5.6 * S, 1.15 * S),
    r = rng(41),
    y = 1.05 * S,
    at = (x: number) => (x + 2.1) * S;
  pot(g, at(-0.86), y, 86, '#a65a3a', r, { band: '#efe2c0', line: 3.6 });
  pot(g, at(-1.13), y + 10, 64, '#8e4a34', r, { line: 3.4 });
  pot(g, at(-0.86), y - 168, 50, '#b4693f', r, { line: 3.2, band: '#efe2c0' });
  const sack = curve(
    [
      [at(1.5), y],
      [at(1.44), y - 90],
      [at(1.55), y - 170],
      [at(1.7), y - 178],
      [at(1.88), y - 150],
      [at(1.96), y - 60],
      [at(1.92), y + 4],
    ],
    true,
    0.8,
  );
  part(g, sack, '#8f7a58', {
    line: 3.6,
    soft: 40,
    inside: q => strokes(q, sack.box, 160, 60, 5, (_a, _b, z) => shade('#a48d66', 0.65 + z() * 0.6), { seed: 3, spread: 0.5, a: 0.6 }),
  });
  part(
    g,
    curve(
      [
        [at(1.5), y - 160],
        [at(1.6), y - 214],
        [at(1.76), y - 220],
        [at(1.86), y - 158],
        [at(1.68), y - 140],
      ],
      true,
      0.8,
    ),
    '#6d6f68',
    { line: 3.4, soft: 26 },
  );
  pot(g, at(2.62), y + 6, 74, '#9b5236', r, { line: 3.4 });
  pot(g, at(2.94), y + 12, 50, '#b4693f', r, { line: 3.2, band: '#2c1c18' });
  return c;
}

const SHINE: { line: number; light: P2 } = { line: 3.6, light: [0.4, -0.8] };

/** The wheel with a half made pot. Its middle is the middle of the sheet, the ground lies 0.25 metres over the lower edge. */
const WHEEL = 1;

function wheel(): Canvas {
  const { c, g } = sheet(S, 0.72 * S),
    y = 0.47 * S,
    o = SHINE;
  // the stone wheel lies on a short foot
  const wx = 0.5 * S,
    wy = y - 26;
  g.fillStyle = 'rgba(10,6,8,.5)';
  g.beginPath();
  g.ellipse(wx, y + 42, 172, 28, 0, 0, TAU);
  g.fill();
  part(
    g,
    curve(
      [
        [wx - 92, wy + 16],
        [wx + 92, wy + 16],
        [wx + 104, y + 24],
        [wx + 66, y + 38],
        [wx, y + 44],
        [wx - 66, y + 38],
        [wx - 104, y + 24],
      ],
      true,
      0.5,
    ),
    '#6b5343',
    { ...o, soft: 30 },
  );
  part(
    g,
    curve(
      [
        [wx - 158, wy - 4],
        [wx, wy - 36],
        [wx + 158, wy - 4],
        [wx + 156, wy + 18],
        [wx, wy + 52],
        [wx - 156, wy + 18],
      ],
      true,
      0.9,
    ),
    '#7a6452',
    { ...o, soft: 26, lit: 0.2 },
  );
  const top = oval(wx, wy - 4, 156, 32);
  part(g, top, '#a58a70', {
    ...o,
    soft: 20,
    lit: 0.35,
    inside: q => {
      q.strokeStyle = 'rgba(70,56,46,.5)';
      q.lineWidth = 3;
      for (const k of [0.4, 0.62, 0.84]) {
        q.beginPath();
        q.ellipse(wx, wy - 4, 156 * k, 32 * k, 0, 0, TAU);
        q.stroke();
      }
      dab(q, wx - 40, wy + 6, 130, 16, 0.1, '#8d6a4c', 0.7, 2);
    },
  });
  part(
    g,
    curve(
      [
        [wx - 48, wy - 8],
        [wx - 66, wy - 58],
        [wx - 44, wy - 104],
        [wx - 52, wy - 122],
        [wx + 52, wy - 122],
        [wx + 44, wy - 104],
        [wx + 66, wy - 58],
        [wx + 48, wy - 8],
      ],
      true,
      0.8,
    ),
    '#9a7f66',
    {
      ...o,
      soft: 34,
      rim: 9,
      lit: 0.45,
      inside: q => {
        q.strokeStyle = 'rgba(60,46,40,.4)';
        q.lineWidth = 2.4;
        for (let i = 0; i < 7; i++) {
          q.beginPath();
          q.moveTo(wx - 70, wy - 24 - i * 13);
          q.quadraticCurveTo(wx, wy - 12 - i * 13, wx + 70, wy - 24 - i * 13);
          q.stroke();
        }
      },
    },
  );
  part(g, oval(wx, wy - 122, 51, 11), '#2b2422', { line: 2.8, dark: 0, lit: 0 });
  return c;
}

/** Bowls of paint and brushes in a broken cup, on the ground before him. */
function bowls(): Canvas {
  const { c, g } = sheet(1.1 * S, 0.62 * S),
    y = 0.4 * S,
    at = (x: number) => (x + 1.1) * S,
    o = SHINE;
  // bowls with colours
  for (const [x, dy, R, col] of [
    [-0.5, 26, 33, '#e0a23a'],
    [-0.29, 40, 30, '#c2352b'],
    [-0.68, 46, 28, '#3f7f8f'],
    [-0.44, 62, 26, '#efe6cf'],
  ] as [number, number, number, string][]) {
    const X = at(x),
      Y = y + dy;
    part(
      g,
      curve(
        [
          [X - R, Y - R * 0.5],
          [X + R, Y - R * 0.5],
          [X + R * 0.66, Y + R * 0.12],
          [X - R * 0.66, Y + R * 0.12],
        ],
        true,
        0.6,
      ),
      '#a55f3e',
      { ...o, line: 3, soft: 10 },
    );
    part(g, oval(X, Y - R * 0.5, R, R * 0.26), col, { line: 2.6, soft: 6, lit: 0.3, light: [0.4, -0.8] });
  }
  // brushes in a broken cup
  const jx = at(-0.86),
    jy = y + 30;
  g.lineCap = 'round';
  for (const [dx, h, col] of [
    [-14, 118, '#c2352b'],
    [2, 138, '#2f6b7a'],
    [15, 112, '#e8dcc0'],
  ] as [number, number, string][]) {
    g.strokeStyle = '#1a1012';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(jx + dx * 0.4, jy - 30);
    g.lineTo(jx + dx * 1.7, jy - h);
    g.stroke();
    g.strokeStyle = '#9a6a3e';
    g.lineWidth = 4.6;
    g.stroke();
    part(
      g,
      tube(
        [
          [jx + dx * 1.62, jy - h + 8],
          [jx + dx * 1.86, jy - h - 18],
        ],
        [6, 1.4],
      ),
      col,
      { line: 2 },
    );
  }

  part(
    g,
    curve(
      [
        [jx - 32, jy - 56],
        [jx + 32, jy - 58],
        [jx + 27, jy + 2],
        [jx - 27, jy + 2],
      ],
      true,
      0.4,
    ),
    '#8e4a34',
    { ...o, soft: 18 },
  );
  return c;
}

/** Out of focus, before everything: pots on both sides, a hanging cloth. */
function nearThings(): Canvas {
  const H = 1080,
    { c, g } = sheet(3400, H + 80),
    r = rng(9),
    black = '#0b0709';
  g.fillStyle = black;
  const jar = (x: number, y: number, R: number) => {
    const n = 0.5;
    g.fill(
      curve(
        (
          [
            [-0.5, 0.2],
            [-0.98, -0.6],
            [-0.9, -1.2],
            [-n, -1.66],
            [-n * 1.3, -1.95],
            [n * 1.3, -1.95],
            [n, -1.66],
            [0.9, -1.2],
            [0.98, -0.6],
            [0.5, 0.2],
          ] as P2[]
        ).map(([a, b]): P2 => [x + a * R, y + b * R]),
        true,
        0.8,
      ).path,
    );
  };
  jar(330, H + 150, 210);
  jar(700, H + 170, 130);
  jar(2920, H + 160, 190);
  jar(2560, H + 175, 110);
  g.fillRect(0, H + 60, 3400, 40);
  g.fill(
    curve(
      [
        [-20, -20],
        [560, -20],
        [520, 120],
        [390, 210],
        [250, 320],
        [120, 470],
        [-20, 520],
      ],
      true,
      0.6,
    ).path,
  );
  g.strokeStyle = black;
  g.lineWidth = 9;
  for (let i = 0; i < 6; i++) {
    const x = 2400 + i * 130,
      l = 90 + 150 * r();
    g.beginPath();
    g.moveTo(x, -20);
    g.lineTo(x + 6, l);
    g.stroke();
    g.beginPath();
    g.ellipse(x + 6, l + 26, 20, 32, 0, 0, TAU);
    g.fill();
  }
  const soft = sheet(1700, 580);
  soft.g.filter = 'blur(6px)';
  soft.g.drawImage(c, 0, 0, 1700, 580);
  return soft.c;
}

// ------------------------------------------------------------------ drawn for every picture
/** The fire in the mouth of the kiln: glowing coals, and three layers of flames that never look the same twice. */
function fire(s: Stage) {
  const on = s.is('bhatti');
  if (on < 0.05) return;
  const { g, T } = s,
    k = s.v.k * WALL,
    x = s.x(BHATTI.x, WALL),
    y = s.y(0.065, WALL),
    a = 0.176 * k,
    b = 0.31 * k;
  g.save();
  g.beginPath();
  g.moveTo(x - a, y);
  g.quadraticCurveTo(x - a, y - b, x, y - b * 1.02);
  g.quadraticCurveTo(x + a, y - b, x + a, y);
  g.closePath();
  g.clip();
  const e = g.createRadialGradient(x, y, 0, x, y, 0.33 * k);
  e.addColorStop(0, `rgba(255,120,30,${0.95 * on})`);
  e.addColorStop(0.5, `rgba(170,44,14,${0.8 * on})`);
  e.addColorStop(1, 'rgba(60,10,6,0)');
  g.fillStyle = e;
  g.fillRect(x - a, y - b * 1.1, a * 2, b * 1.2);
  g.globalCompositeOperation = 'lighter';
  g.filter = `blur(${Math.max(0.6, 0.006 * k)}px)`;
  for (const [col, high, n, w] of [
    ['rgba(190,52,12,.75)', 0.25, 5, 0.075],
    ['rgba(230,120,28,.7)', 0.19, 5, 0.052],
    ['rgba(255,214,120,.75)', 0.115, 4, 0.034],
  ] as [string, number, number, number][])
    for (let i = 0; i < n; i++) {
      const seed = i * 3.7 + high * 90,
        u = (((i + 0.5) / n) * 2 - 1) * 0.78 + 0.1 * noise1(seed, 2),
        h = k * high * on * (0.62 + 0.38 * (1 - u * u)) * (0.75 + 0.45 * noise1(T * 5.2 + seed, 5)),
        X = x + u * a,
        q = w * k * (0.85 + 0.3 * noise1(T * 3 + seed, 9)),
        sway = 0.045 * k * noise1(T * 2.7 + seed, 31);
      g.fillStyle = col;
      g.fill(
        curve([
          [X - q, y + 2],
          [X - q * 0.95, y - h * 0.3],
          [X - q * 0.35 + sway * 0.4, y - h * 0.66],
          [X + sway, y - h],
          [X + q * 0.45 + sway * 0.4, y - h * 0.6],
          [X + q, y - h * 0.26],
          [X + q, y + 2],
        ]).path,
      );
    }
  g.filter = 'none';
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 13; i++) {
    const hot = 0.5 + 0.5 * noise1(T * 1.6 + i * 2.2, 12);
    g.fillStyle = css(mixc('#4a1208', '#ffb04a', hot), on);
    g.beginPath();
    g.ellipse(x + ((i / 12) * 2 - 1) * a * 0.92, y - 0.006 * k * (i % 3), 0.022 * k, 0.014 * k, 0, 0, TAU);
    g.fill();
  }
  g.restore();
  // sparks that fly out
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const u = (T * (0.32 + 0.05 * i) + i * 0.37) % 1;
    g.fillStyle = `rgba(255,170,80,${0.8 * on * (1 - u) * (u > 0.05 ? 1 : 0)})`;
    g.beginPath();
    g.arc(x + (0.1 * noise1(T * 0.9 + i, i) + 0.12 * u) * k, y - (0.12 + 0.62 * u) * k, 0.0052 * k, 0, TAU);
    g.fill();
  }
  g.restore();
}

/** Moonlight that falls through the window to the floor. */
function moonlight(s: Stage) {
  const { g } = s,
    y1 = WINDOW.y + WINDOW.h,
    a: P2 = [s.x(WINDOW.x, WALL), s.y(y1, WALL)],
    b: P2 = [s.x(WINDOW.x + WINDOW.w, WALL), s.y(WINDOW.y, WALL)],
    c: P2 = [s.x(WINDOW.x + 2.35, 1.04), s.y(0, 1.04)],
    d: P2 = [s.x(WINDOW.x + 1.15, 1.04), s.y(0, 1.04)],
    e = g.createLinearGradient(a[0], a[1], c[0], c[1]);
  e.addColorStop(0, 'rgba(130,176,205,.2)');
  e.addColorStop(1, 'rgba(120,160,200,.03)');
  g.save();
  g.globalCompositeOperation = 'screen';
  g.filter = `blur(${11 * s.u}px)`;
  g.fillStyle = e;
  g.fill(poly([a, [b[0], a[1]], c, d, [a[0], b[1]]]).path);
  g.restore();
}

/** The lantern on its rope. It swings a little, all the shadows go with it. */
function lantern(s: Stage) {
  const d = 1.1,
    k = s.v.k * d,
    [x, y, z] = LANTERN,
    X = s.x(x, d),
    Y = s.y(y + 0.192, d),
    top = s.y(ROPE, d),
    a = 0.05 * Math.sin(s.T * 1.35) + 0.02 * noise1(s.T * 0.8, 4),
    g = s.g,
    L = Y - top;
  void z;
  g.save();
  g.translate(X, top);
  g.rotate(a);
  g.strokeStyle = '#1b1210';
  g.lineWidth = 0.014 * k;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, L);
  g.stroke();
  g.restore();
  drawLantern({ g }, [X - Math.sin(a) * L, top + Math.cos(a) * L], k, a * 1.3, s.is('lalten') * (0.94 + 0.06 * noise1(s.T * 9, 2)), s.T);
}

const chaak: PaintPlace = {
  name: 'माधो काका का चाक',
  note: 'the room of the old potter at night: shelf with dolls of the townspeople, kiln, window, door, wheel. Every story begins and ends here',
  indoor: true,
  dolls: true,
  camera: { x: 0.15, size: 2.9 },
  reach: [-3.9, 4.1],
  bowl: [-0.3, -0.135, 0.2],
  floor: 'mud',
  sounds: [
    { name: 'wind-soft', outside: true },
    { name: 'crickets-far', outside: true },
    { name: 'fire', gain: -9 },
  ],
  life: ['dog', 'owl'],
  noises: [{ name: 'creak', every: 4.65, gain: -24, at: LANTERN[0] }],
  spots: {
    gaddi: { x: 0, face: 24, note: 'his seat on the low board, bowls of paint before him. Acts: "paint", "floor", "floor-talk"' },
    'chaak-par': { x: 0.5, face: 62, note: 'at the wheel. Acts: "shape", "press"' },
    saamne: { x: 1.75, z: 0.35, face: 'left', note: 'a visitor stands before him' },
    'taak-ke-paas': { x: -0.7, z: -0.35, face: 'away', note: 'at the shelf' },
    'darwaze-par': { x: 2.6, z: -0.3, face: 'left', note: 'inside, at the door' },
    'darwaze-ke-bahar': {
      x: 2.62,
      z: -1.35,
      face: 'viewer',
      note: 'in the yard, seen only while the door is open',
    },
    bahar: { x: 5.4, face: 'left', note: 'outside of the picture on the right' },
    'khidki-ke-paas': { x: -2.1, z: 0, face: 'away', note: 'at the window and the kiln' },
    'kone-mein': { x: -3.4, z: -0.2, face: 'right', note: 'dark corner on the left' },
    'bahar-baayein': { x: -5.2, face: 'right', note: 'outside of the picture on the left' },
  },
  tones: {
    night: {
      wall: ['#74839b', '#4b5168'],
      ground: ['#626c82', '#4c5268'],
      people: ['#c0c7d0', '#9096a6'],
      before: ['#7d8ba1', '#4d546a'],
      rim: ['#8fb7d6', '#8fb7d6'],
      shelf: ['#66768e', '#3b4359'],
    },
  },
  lamps: [
    { id: 'lalten', at: LANTERN, power: 1.25, flicker: 0.3 },
    { id: 'bhatti', at: [BHATTI.x, BHATTI.mouth, -0.45], color: '#ff7a35', power: 0.55, flicker: 0.8 },
    { id: 'diya', at: DIYA, color: '#ffb050', power: 0.25, flicker: 0.6 },
  ],
  things: {
    darwaza: 'the door: value 0 = closed, 1 = open (door or move, with "dur"). Behind it is the dark yard',
    lalten: 'the hanging lantern (lights: on, off, low, flicker)',
    bhatti: 'fire of the kiln (lights)',
    diya: 'small lamp in the wall (lights)',
  },
  paint(people): Record<string, Painting> {
    return {
      yard: { c: yard(), S, x: DOOR.x - 0.26, top: 2.1 },
      outside: { c: outside(), S: 480, x: WINDOW.x - 0.36, top: 2.42 },
      wall: { c: walls(people), S, x: LEFT, top: TOP },
      wings: { c: doorSheet(), S, x: DOOR.x, top: DOOR.h },
      leaves: { c: leafSheet(), S, x: DOOR.x - 0.1, top: DOOR.h + 0.1 },
      behind: { c: behind(), S, x: -2.1, top: 1.05 },
      wheel: { c: wheel(), S, x: WHEEL - 0.5, top: 0.47 },
      bowls: { c: bowls(), S, x: -1.1, top: 0.4 },
      ground: {
        c: paintGround(3000, 460, { base: '#8a694a', light: '#a98660', dark: '#63493a', stones: 0, seed: 23 }),
        S: 3000 / 14,
        x: -7,
        top: 0,
      },
      front: { c: nearThings(), S: 1, x: 0, top: 0 },
      taak: paintShelf(people),
    };
  },
  draw(s) {
    const open = s.is('darwaza'),
      inYard = (a: Actor) => a.z < -0.95;
    s.painting(s.g, 'outside', 0.8);
    if (open > 0.02) {
      s.painting(s.g, 'yard', 0.82);
      standing(s, inYard);
      s.people(inYard);
      s.fog(2, -40, 330, 20, 0.4);
    }
    s.lit(
      'wall',
      WALL,
      g => {
        s.painting(g, 'wall', WALL);
        if (open > 0.02) {
          wings(s, g, open);
          s.painting(g, 'leaves', WALL);
        }
      },
      { shadow: true },
    );
    fire(s);
    const [dx, dy] = [s.x(DIYA[0] + 0.045, WALL), s.y(1.32, WALL)];
    if (s.is('diya') > 0.05) {
      s.g.save();
      s.g.globalCompositeOperation = 'lighter';
      glowAt(s.g, dx, dy - 0.03 * s.v.k, 0.06 * s.v.k, '#ffd28a', s.is('diya'), 0.6);
      s.g.restore();
    }
    s.ground('ground');
    moonlight(s);
    s.lit(
      'behind',
      0.93,
      g => {
        s.painting(g, 'behind', 0.93);
        seat(s, g);
      },
      { tone: 'before', reach: 'people' },
    );
    // when he works at the wheel, his hands lie before it
    const works = s.now.actors.some(a => ['shape', 'press'].includes(a.act));
    if (works) turning(s);
    s.people(a => !inYard(a), true);
    if (!works) turning(s, false);
    s.lit('bowls', 1.05, g => s.painting(g, 'bowls', 1.05), { tone: 'before', reach: 'people' });
    if (s.is('lalten') >= 0) lantern(s);
    s.glow();
    s.dust(60);
    if (s.v.k < 430 * s.u) s.curtain('front', 1.6, 0.15);
  },
  details: { taak },
};

/** Who stands in the yard stands on the ground: a soft dark place under the feet. */
function standing(s: Stage, who: (a: Actor) => boolean) {
  for (const a of s.now.actors.filter(who)) {
    const d = depthOf(a.z),
      k = s.v.k * d;
    s.g.fillStyle = `rgba(4,12,18,${0.45 * a.shown})`;
    for (const r of [1, 0.66]) {
      s.g.beginPath();
      s.g.ellipse(s.x(a.x, d), s.y(0, d), 0.3 * r * k, 0.055 * r * k, 0, 0, TAU);
      s.g.fill();
    }
  }
}

/** The two wings of the door turn out into the yard. The far edge of a wing is a little smaller, so one sees that it turns. */
function wings(s: Stage, g: Ctx, open: number) {
  const { c } = s.sheet('wings'),
    turn = 1.36 * clamp(open),
    left = s.x(DOOR.x, WALL),
    right = s.x(DOOR.x + DOOR.w, WALL),
    top = s.y(DOOR.h, WALL),
    foot = s.y(0, WALL);
  const seen = ((right - left) / 2) * Math.cos(turn),
    smaller = 0.17 * Math.sin(turn),
    at = (y: number, u: number) => s.v.horizon + (y - s.v.horizon) * (1 - smaller * u),
    n = 24;
  g.clearRect(left, top, right - left, foot - top);
  for (const side of [1, -1]) {
    const hinge = side > 0 ? left : right,
      x = (u: number) => hinge + side * u * seen,
      wing = poly([
        [hinge, top],
        [x(1), at(top, 1)],
        [x(1), at(foot, 1)],
        [hinge, foot],
      ]);
    g.save();
    g.clip(wing.path);
    for (let i = 0; i < n; i++) {
      const a = i / n,
        w = c.width / 2 / n,
        from = side > 0 ? i * w : c.width - (i + 1) * w;
      g.drawImage(c, from, 0, w, c.height, Math.min(x(a), x(a + 1 / n)) - 0.5, at(top, a), seen / n + 1, at(foot, a) - at(top, a));
    }
    g.fillStyle = `rgba(6,10,18,${0.62 * Math.sin(turn)})`;
    g.fillRect(left, top, right - left, foot - top);
    g.restore();
    g.strokeStyle = '#0c080b';
    g.lineWidth = Math.max(1, 0.009 * s.v.k);
    g.stroke(wing.path);
  }
}

/** The wheel. When it turns, light marks run round on it. */
function turning(s: Stage, runs = true) {
  const d = 1.05,
    k = s.v.k * d;
  s.lit(
    'wheel',
    d,
    g => {
      s.painting(g, 'wheel', d);
      if (!runs) return;
      const x = s.x(WHEEL, d),
        y = s.y(0.078, d);
      g.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const a = s.T * 11 + (i * TAU) / 5,
          R = 0.2 + 0.035 * i;
        g.strokeStyle = `rgba(236,226,206,${0.34 - 0.04 * i})`;
        g.lineWidth = 0.012 * k;
        g.beginPath();
        g.ellipse(x, y, R * k, R * 0.2 * k, 0, a, a + 0.7);
        g.stroke();
      }
    },
    { tone: 'before', reach: 'people' },
  );
}

/** The low wooden board that he sits on. */
function seat(s: Stage, g: Ctx) {
  const k = s.v.k,
    x = s.x(0.05),
    y = s.y(0),
    w = 0.42 * k;
  part(
    g,
    poly([
      [x - w, y - 0.055 * k],
      [x + w, y - 0.055 * k],
      [x + w * 0.94, y - 0.012 * k],
      [x - w * 0.94, y - 0.012 * k],
    ]),
    css(shade('#7a5132', 1)),
    { line: Math.max(1, 0.007 * k), soft: 0.03 * k, light: [0.5, -0.8] },
  );
  part(
    g,
    curve(
      [
        [x - w, y - 0.055 * k],
        [x - w * 0.9, y - 0.1 * k],
        [x + w * 0.9, y - 0.1 * k],
        [x + w, y - 0.055 * k],
      ],
      true,
      0.2,
    ),
    '#93653f',
    { line: Math.max(1, 0.007 * k), soft: 0.03 * k, light: [0.5, -0.8] },
  );
}

export const places = { chaak };
