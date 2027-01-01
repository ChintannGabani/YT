// Guests in the background: real people with a face, clothes, arms and legs, the same drawing as the people in front.
// Every guest is drawn once in some steps of a small movement (paintGuests, when a place is painted), and then only shown (showGuests).
// Everybody has an own beat, stands on the own feet and does one thing: talk, listen, clap or dance. Nobody hops, and no sheet of people moves as a whole.
import { newCanvas, type Canvas } from '../../../src/draw.ts';
import { TAU, clamp, noise1, rng } from '../../../src/util.ts';
import type { P2 } from '../kit.ts';
import type { Look, Pen } from '../pen.ts';
import type { Stage } from '../stage.ts';
import { FACE_NAMES } from './faces.ts';
import { drawComic } from './index.ts';
import { POSES, comicBody, mixPose, type Arm, type Pose } from './poses.ts';

type Does = 'talk' | 'listen' | 'dance' | 'clap';

/** One guest on the paper: feet at x (0 = middle of the sheet) and y (points under the edge of the ground), tall = height in points. */
export interface Guest {
  x: number;
  y: number;
  tall: number;
  steps: Canvas[];
  /** Looks to the other side: so one painted person can stand in two places. */ turned: boolean;
  does: Does;
  /** Seconds for one round of the movement, and where it begins. */ round: number;
  from: number;
}

export interface GuestLook {
  /** Colour of the evening on them, and how strong. */ tone?: string;
  strong?: number;
  /** From where the light comes: -1 left, 1 right. */ light?: number;
}

const SKIN = ['#a06c45', '#b98158', '#c8936a', '#8f5f3d', '#d0a07a'],
  MEN: Partial<Look>[] = [
    { outfit: 'kurta', colors: ['#d9b25a', '#f1e8d6'] },
    { outfit: 'sherwani', colors: ['#5a2c4a', '#efe4cc', '#d8892a'], wears: ['safa'] },
    { outfit: 'bandi', colors: ['#efe6d4', '#efe6d4', '#2f4668'] },
    { outfit: 'shirt', colors: ['#7fa0b8', '#33384a'] },
    { outfit: 'bandi', colors: ['#e9d9b0', '#f4ecd8', '#7a2430'], wears: ['safa'] },
    { outfit: 'kurta', colors: ['#4f7f6a', '#efe6d4'] },
  ],
  WOMEN: Partial<Look>[] = [
    { outfit: 'saree', colors: ['#c2384a', '#e6b64c', '#7a1c30'] },
    { outfit: 'lehenga', colors: ['#2f7a6a', '#e6b64c', '#1f5a50'] },
    { outfit: 'saree', colors: ['#d07a2a', '#f0d080', '#8a3a24'] },
    { outfit: 'kameez', colors: ['#7a4a9a', '#e8d6b0', '#d9a54a'] },
    { outfit: 'saree', colors: ['#3a5fa0', '#e2b04a', '#26406f'] },
  ];

const arm = (to: Arm['to'], hand: Arm['hand'], aim: Arm['aim'], thumb: Arm['thumb'], pole: Arm['pole']): Arm => ({ to, hand, aim, thumb, pole });
/** Dancing as people do it before a wedding band: one arm up, the other at the side of the chest, and the weight goes from foot to foot. */
const UP = arm([0.27, 0.72, 0.1], 'palm', [0.1, 1, 0.1], [-1, 0.2, 0], [1, 0.1, -0.2]),
  HALF = arm([0.33, 0.42, 0.16], 'palm', [0.35, 1, 0.1], [-1, 0.3, 0], [0.7, -1, -0.2]),
  DANCE: [Pose, Pose] = [
    { near: UP, far: HALF, side: -5, tilt: -5, mood: 'laugh' },
    { near: HALF, far: UP, side: 5, tilt: 5, mood: 'laugh' },
  ],
  CLAP: [Pose, Pose] = [
    { near: arm([0.045, 0.3, 0.24], 'join', [-0.1, 1, 0.2], [0, 0.2, -1], [0.8, -1, -0.1]), far: arm([0.045, 0.3, 0.24], 'join', [-0.1, 1, 0.2], [0, 0.2, -1], [0.8, -1, -0.1]), mood: 'happy' },
    { near: arm([0.16, 0.29, 0.24], 'palm', [0.1, 1, 0.2], [0, 0.2, -1], [0.8, -1, -0.1]), far: arm([0.16, 0.29, 0.24], 'palm', [0.1, 1, 0.2], [0, 0.2, -1], [0.8, -1, -0.1]), mood: 'happy' },
  ];

/** Every movement goes there and back, so only the way there is painted. */
const STEPS: Record<Does, number> = { talk: 6, listen: 1, dance: 8, clap: 5 },
  /** So many different people of each kind are painted; in a big crowd the same one stands again somewhere else. */ MOST: Record<Does, number> = { talk: 5, listen: 6, dance: 5, clap: 3 };

function poseAt(does: Does, u: number, still: Pose): Pose {
  const wave = 0.5 - 0.5 * Math.cos(u * Math.PI);
  if (does === 'dance') return mixPose(DANCE[0], DANCE[1], wave);
  if (does === 'clap') return mixPose(CLAP[0], CLAP[1], Math.sqrt(wave));
  if (does === 'talk') return mixPose(still, POSES.talk, wave);
  return still;
}

/** One guest in all steps of the movement. k = points for a metre. */
function paint(look: Look, does: Does, turn: number, k: number, still: Pose, seed: number, o: GuestLook): Canvas[] {
  const W = Math.round(1.24 * k),
    H = Math.round(2.16 * k),
    size = look.sex === 'f' ? 0.94 : 1,
    n = STEPS[does];
  return Array.from({ length: n }, (_, i) => {
    const c = newCanvas(W, H),
      g = c.getContext('2d'),
      u = n > 1 ? i / (n - 1) : 0,
      pose = poseAt(does, u, still),
      b = comicBody(pose, { look, size, turn, T: 0, seed, talk: 0 }),
      dir: 1 | -1 = turn >= 0 ? 1 : -1;
    // the knees give way a little with the beat, but the feet stay where they are
    const sink = does === 'dance' ? 0.035 * Math.abs(Math.cos(u * Math.PI)) : 0;
    const pen: Pen = {
      g,
      P: (p): P2 => [W / 2 + p[0] * k, H - 0.05 * k - p[1] * (1 - sink) * k],
      k,
      line: 1,
      light: [W / 2 + (o.light ?? -1) * 4 * k, -k],
      b,
      look,
      face: { mood: pose.mood ?? (seed % 3 ? 'happy' : 'calm'), yaw: 16 * dir + (does === 'talk' ? 4 * u : 0), pitch: does === 'talk' ? 3 * Math.sin(u * Math.PI * 2) : 0, tilt: pose.tilt ?? 0, eye: [0.2 * dir, 0], lids: 1, open: does === 'talk' && i % 2 ? 0.5 : 0, round: 0 },
      t: 0,
      dir,
      size,
    };
    drawComic(pen, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 } as never);
    // the colour of the evening lies on them, so they stay behind the people in front
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = o.strong ?? 0.38;
    g.fillStyle = o.tone ?? '#2a1a34';
    g.fillRect(0, 0, W, H);
    return c;
  });
}

export interface GuestPlan extends GuestLook {
  seed?: number;
  /** Little groups: where, how many people, and what most of them do. x, y and tall as in Guest. */
  groups: { x: number; y: number; n: number; tall: number; does?: 'dance' | 'talk' }[];
  /** How much sharper than "tall" they are painted (for a camera that comes near). */ sharp?: number;
}

/** Paints all guests of a place. Call it once, in paint() of the place. */
export function paintGuests(plan: GuestPlan): Guest[] {
  const r = rng(plan.seed ?? 11),
    pool: Record<Does, Guest[]> = { talk: [], listen: [], dance: [], clap: [] },
    out: Guest[] = [];
  let m = Math.floor(r() * 6),
    f = Math.floor(r() * 5);
  for (const q of plan.groups) {
    const dancing = q.does === 'dance',
      wide = q.tall * (dancing ? 0.56 : 0.42);
    for (let i = 0; i < q.n; i++) {
      const woman = r() < 0.48,
        base = woman ? WOMEN[f++ % WOMEN.length] : MEN[m++ % MEN.length],
        old = r() < 0.16,
        side = q.n > 1 ? i / (q.n - 1) - 0.5 : 0,
        does: Does = dancing ? (r() < 0.68 ? 'dance' : 'clap') : i % 3 === 0 ? 'talk' : 'listen',
        look = { ...base, face: FACE_NAMES[(f * 4 + m * 2) % FACE_NAMES.length], sex: woman ? 'f' : 'm', age: old ? 'old' : 'adult', skin: SKIN[Math.floor(r() * SKIN.length)], hair: woman ? ['bun', 'loose', 'braid'][Math.floor(r() * 3)] : 'short', beard: woman ? undefined : ['none', 'mustache', 'beard', 'none'][Math.floor(r() * 4)], comic: true } as Look,
        still = [POSES.wait, POSES.stand, POSES.behind][Math.floor(r() * (woman ? 2 : 3))],
        // people of a group look at each other
        turn = (side <= 0 ? 1 : -1) * (10 + r() * 24);
      const known = pool[does],
        again = known.length < MOST[does] ? undefined : known[Math.floor(r() * known.length)];
      const guest: Guest = {
        x: q.x + side * wide * q.n + (r() - 0.5) * wide * 0.3,
        y: q.y + (r() - 0.3) * q.tall * 0.1,
        tall: q.tall * (0.94 + r() * 0.1),
        turned: !!again && r() < 0.6,
        steps: again?.steps ?? paint(look, does, turn, ((plan.sharp ?? 1.6) * q.tall) / 1.75, still, Math.floor(r() * 90), { ...plan, light: q.x < 0 ? 1 : -1 }),
        does,
        round: does === 'dance' ? 1.25 + r() * 0.35 : does === 'clap' ? 0.7 + r() * 0.12 : 3.4 + r() * 2.6,
        from: r() * 9,
      };
      if (!again) known.push(guest);
      out.push(guest);
    }
  }
  return out.sort((a, b) => a.y - b.y);
}

/** Shows the guests on far land. slide and drop are the same numbers as for the land behind them (Stage.land). */
export function showGuests(s: Stage, all: Guest[], o: { slide: number; drop: number }) {
  const { g, u } = s,
    q = u * ((s.v.k / (300 * u) - 1) * 0.25 + 1),
    X = s.W / 2 - s.v.x * o.slide * u,
    Y = s.v.horizon + o.drop * u;
  g.save();
  g.imageSmoothingQuality = 'high';
  for (const e of all) {
    const c = e.steps[0],
      h = (e.tall * 2.16) / 1.75 * q,
      w = (h * c.width) / c.height,
      x = X + e.x * q,
      y = Y + e.y * q,
      n = e.steps.length;
    if (x < -w || x > s.W + w) continue;
    // a soft shadow under the feet: so they stand on the ground
    g.fillStyle = 'rgba(12,6,18,.34)';
    g.beginPath();
    g.ellipse(x, y - 0.012 * h, 0.17 * h, 0.024 * h, 0, 0, TAU);
    g.fill();
    // who listens moves hardly at all: only the weight goes from one foot to the other
    const at = ((s.T + e.from) / e.round) % 1,
      // who talks lifts the hand in half a second, keeps it there for some words and rests again; the others go there and back all the time
      way = e.does === 'talk' ? clamp((at < 0.5 ? at : 0.62 - at) / 0.12) : 1 - Math.abs(at * 2 - 1),
      i = Math.round(way * (n - 1)),
      lean = e.does === 'dance' ? 0 : 0.012 * noise1(s.T * 0.35, e.from * 7);
    g.save();
    g.translate(x, y);
    g.transform(e.turned ? -1 : 1, 0, lean, 1, 0, 0);
    g.drawImage(e.steps[i], -w / 2, -h + (0.05 / 2.16) * h, w, h);
    g.restore();
  }
  g.restore();
}
