// The comic people: real proportions, faces drawn like in a comic, calm poses with one working hand.
// Used by map channels for their near scenes ("people": "comic" in box/channel.json). The horror channel keeps ../people.ts.
import { clamp } from '../../../src/util.ts';
import type { P2 } from '../kit.ts';
import type { Side } from '../moves.ts';
import type { Pen } from '../pen.ts';
import type { Doing, Drawn, Held } from '../people.ts';
import { THINGS, drawSandal } from '../things.ts';
import { armOf, armUnder, bodyShape, belowHole, drawArm, dressOf, formOf, overFrom, palluBehind, sideLine, type ArmLook } from './clothes.ts';
import { HEAD, TURN, behind, geo, head, neck, skinCol } from './face.ts';
import { HAND, drawJoined, handPoint, type HandAt } from './hands.ts';
import { comicOf } from './poses.ts';
import { thin } from './tools.ts';

export { comicBody, mixPose, poseName, hasPose, changing, CHANGE, MOST, POSES, comicOf, type Pose } from './poses.ts';
export { TURN } from './face.ts';

/** Draws one person. The order is always the same: what is far, legs, body, neck, face, what is near. */
export function drawComic(pen0: Pen, doing: Doing): Drawn {
  const p = { ...pen0 },
    c = comicOf(p.b),
    size = c.size;
  p.size = size;
  thin(p);
  const e = p.b.Head,
    mid = p.P([e[0], e[1] + 0.045 * size, e[2]]),
    yaw = clamp((c.back ? 0 : (c.yaw * 180) / Math.PI) + p.face.yaw, -TURN, TURN),
    h = { ...geo(p, mid, yaw), back: c.back },
    dress = dressOf(p),
    holds = c.pose.holds ?? 'near',
    held: Held | null = doing.held.Right ?? doing.held.Left,
    // both hands lie on each other: they are drawn as one thing. On the way there each arm still has its own hand
    joined = !c.back && c.pose.near.hand === 'join' && c.pose.far.hand === 'join' && Math.abs(c.pose.near.to[0]) + Math.abs(c.pose.far.to[0]) < 0.13;
  const look = (s: Side): ArmLook => ({
    sleeve: dress.sleeve,
    bangles: dress.bangles,
    noHand: joined,
    thing: held && s === c[holds] ? at => thing(p, held, at, s) : undefined,
  });
  const far = c.pose.far,
    near = c.pose.near,
    back = c.back;
  // which arms lie behind the body: the far one when it hangs, and hands on the back
  const farFirst = far.to[2] < 0.12 || back,
    arms = [[c.far, far], [c.near, near]] as [Side, typeof far][],
    hidden = (s: Side) => (s === c.far ? farFirst || !!far.behind : !!near.behind),
    on = back ? undefined : bodyShape(p);
  if (!back) behind(p, h);
  palluBehind(p);
  for (const [s] of arms) if (hidden(s)) drawArm(p, s, look(s), false);
  if (!doing.bust) dress.lower();
  // one line round body and sleeves: first the line of both shoulders, then the body, then the arms without a seam
  for (const [s] of arms) if (!hidden(s)) armUnder(p, s, look(s));
  dress.upper();
  for (const [s, a] of arms)
    if (hidden(s)) sideLine(p, s);
    else drawArm(p, s, { ...look(s), on });
  if (near.behind && !back) drawArm(p, c.near, { ...look(c.near), part: 'upper' });
  dress.behind?.();
  neck(p, h, p.P(p.b.Neck), !!dress.open, formOf(p).on(0, 0.462), dress.hole);
  dress.front();
  // scarf, sari and waistcoat lie on the shoulder, but the lower arm is before them
  const [one, two] = [armOf(p, c.near), armOf(p, c.far)];
  if (joined) drawJoined(p, one.e, two.e, c.dir, HAND * p.k * size * (c.frame.woman ? 0.93 : 1), skinCol(p));
  const last: Side[] = [],
    before = (s: Side, a: typeof far) => {
      if (s === c.near ? !back : !hidden(s)) belowHole(p, s, overFrom(p, s, dress.cover ?? 0.78), () => drawArm(p, s, { ...look(s), on, part: a.behind ? 'upper' : undefined }));
      if (!hidden(s)) drawArm(p, s, { ...look(s), on, part: 'lower' });
    };
  for (const [s, a] of arms)
    if (a.over) last.push(s);
    else before(s, a);
  const out = head(p, h);
  for (const s of last) before(s, s === c.far ? far : near);
  const hands = { Left: armOf(p, 'Left').e, Right: armOf(p, 'Right').e } as Record<Side, P2>;
  return { mouth: out.mouth, head: mid, R: HEAD * p.k * size * 0.5, sweat: out.sweat, hands };
}

/** The thing lies between thumb and fingers. */
function thing(p: Pen, held: Held, at: HandAt, side: Side) {
  const [x, y] = handPoint(at, 0.72, 0.22);
  if (held.name === 'sandal') {
    // it lies across the hand and points to where the person looks
    const long = 0.235 * p.k * p.size,
      d = comicOf(p.b).dir;
    p.g.save();
    p.g.translate(x, y);
    p.g.scale(d, 1);
    drawSandal({ g: p.g, flat: p.flat, line: p.line * 0.8 }, [-0.12 * long, 0.44 * long], long, -0.12);
    p.g.restore();
    return;
  }
  const t = THINGS[held.name];
  t?.draw({ ...p, P: () => [x, y] }, held, [0, 0, 0], side);
}
