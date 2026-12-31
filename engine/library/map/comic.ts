// The same person on the map and in the near scenes. In a channel with comic people ("people": "comic" in box/channel.json)
// everybody of the cast is drawn on the map with the drawing of the near scenes: same face, same clothes, same colours (near-look.ts and
// "paint": { "look": ... } in box/people). The crowd stays small dolls.
import type { Ctx } from '../../src/draw.ts';
import { clamp, noise1, smooth } from '../../src/util.ts';
import { sizeOf } from '../paint/acts.ts';
import { CHANGE, POSES, changing, comicBody, drawComic, mixPose, poseName, type Pose as Calm } from '../paint/comic/index.ts';
import type { P2 } from '../paint/kit.ts';
import type { Look as Near } from '../paint/pen.ts';
import { THINGS } from '../paint/things.ts';
import type { Look, Pose } from './dolls.ts';
import { nearLook } from './near-look.ts';
import { COMIC_TALL } from './tall.ts';

/** The calm pose for an act of the map. The other names are the same in both. */
const CALM: Record<string, string> = { phone: 'think', text: 'read', carry: 'show', tray: 'show', namaste: 'pray', cheer: 'stop', clap: 'pray', shock: 'gasp', search: 'read', cook: 'read', photo: 'read', bless: 'stop' };
export const calmOf = (act = 'stand') => poseName(CALM[act] ?? act);
/** Acts of the map that a comic person cannot do: they only stand. */
export const NOT_CALM = ['dance', 'garba', 'drum'];


interface Person {
  look: Look;
  paint?: { look?: Partial<Near> };
}
/** The cast of a film for the map: everybody gets the look of the near scenes as "near". */
export function sameOnMap<T extends object>(people: Record<string, T>, style?: string): Record<string, T> {
  if (style !== 'comic') return people;
  return Object.fromEntries(
    Object.entries(people).map(([id, one]) => {
      const q = one as unknown as Person;
      return [id, q.look ? { ...one, look: { ...q.look, near: { ...(q.look as unknown as Near), ...nearLook(q.look), ...q.paint?.look, comic: true } } } : one];
    }),
  );
}

const deg = (r: number) => {
  const d = (r * 180) / Math.PI;
  return d - 360 * Math.round(d / 360);
};

/** Draws a person with the feet at x, y. k = points of the paper for one metre. */
export function drawComicOnMap(g: Ctx, look: Look, pose: Pose, x: number, y: number, k: number, o: { line?: number; bust?: boolean } = {}) {
  const near = look.near!,
    size = sizeOf(near),
    t = pose.t ?? 0,
    seed = pose.seed ?? 1,
    walks = pose.step != null ? (pose.walks ?? 1) : 0,
    say = pose.say ?? 0,
    calm = (act?: string): Calm => {
      const n = calmOf(act),
        own = POSES[n];
      return say > 0.01 && ['stand', 'wait', 'behind'].includes(n) ? mixPose(own, POSES[n === 'behind' ? 'explain' : 'talk'], say) : own;
    };
  let q = calm(pose.base ?? pose.act);
  if (pose.was !== undefined && pose.since !== undefined && pose.since < CHANGE) q = mixPose(calm(pose.was), q, changing(pose.since));
  if (pose.sits) q = mixPose(q, POSES.sit, pose.sits);
  if (walks > 0.001) q = mixPose(q, { ...POSES.stand, holds: q.holds }, walks);
  const thing = pose.hold && THINGS[pose.hold] ? pose.hold : null;
  if (thing && !q.holds) q = { ...q, holds: 'near', near: { ...q.near, hand: 'hold' } };
  const turn = deg(pose.yaw),
    chest = Math.abs(turn) > 110 ? turn : turn * 0.75,
    b = comicBody(q, { look: near, size, turn: chest, T: t, seed, talk: say, metres: (pose.step ?? 0) * 1.18 * size, walks, seat: pose.seat !== undefined && pose.sits ? pose.seat / COMIC_TALL : 0.46 });
  // we look down on the map: feet that stand out in front are lower on the paper
  if (pose.sits)
    for (const s of ['Left', 'Right'] as const)
      for (const j of ['Leg', 'Foot', 'ToeBase'] as const) {
        const v = b[`${s}${j}`];
        b[`${s}${j}`] = [v[0], v[1] - 0.22 * Math.max(0, v[2]) * pose.sits, v[2]];
      }
  const dir: 1 | -1 = turn >= -1 ? 1 : -1,
    own = chest / 57.3,
    seen = Math.abs(turn) > 110 ? 0 : clamp(turn - deg(Math.min(0.454, Math.max(-0.454, own))) + deg(pose.head ?? 0) * 0.9, -44, 44);
  drawComic(
    {
      g,
      P: (p): P2 => [x + p[0] * k, y - p[1] * k],
      k,
      line: Math.max(o.line ?? 0.7, k * 0.0066),
      light: [x - 1.5 * k, y - 3 * k],
      b,
      look: near,
      face: {
        mood: q.mood ?? pose.mood ?? 'calm',
        yaw: seen + noise1(t * 0.35, seed),
        pitch: (q.pitch ?? 0) + (pose.nod ?? 0) * 20 + 0.7 * noise1(t * 0.4, seed + 3),
        tilt: (q.tilt ?? 0) + noise1(t * 0.3, seed + 5),
        eye: [clamp((pose.head ?? 0) * 0.5 + clamp(turn / 90, -1, 1) * 0.35, -0.7, 0.7), 0],
        lids: 1 - clamp(pose.blink ?? 0),
        open: pose.mouth ?? 0,
        round: 0,
      },
      t,
      dir,
      size,
    },
    { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: thing ? { name: thing, swing: 0, on: 1 } : null }, lag: 0, bust: o.bust } as never,
  );
}

/** How much a person speaks with the hands: softly in and out at both ends of a line. */
export const sayAt = (since: number, left: number) => smooth(clamp(Math.min(since, left) / 0.4));
