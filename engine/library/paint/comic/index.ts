// The comic people: real proportions, faces drawn like in a comic, calm poses with one working hand.
// Used by map channels for their near scenes ("people": "comic" in box/channel.json). The horror channel keeps ../people.ts.
import { clamp, lerp } from '../../../src/util.ts';
import type { P2 } from '../kit.ts';
import type { Side } from '../moves.ts';
import type { Pen } from '../pen.ts';
import type { Doing, Drawn, Held } from '../people.ts';
import { THINGS, drawPhone, drawReceiver, drawSandal } from '../things.ts';
import { armHidden, armOf, armUnder, bodyShape, belowHole, drawArm, dressOf, formOf, overFrom, palluBehind, bagBehind, sideLine, wornOver, wornUnder, type ArmLook } from './clothes.ts';
import { HEAD, TURN, behind, geo, head, neck, skinCol } from './face.ts';
import { HAND, drawJoined, handPoint, type HandAt } from './hands.ts';
import { comicOf } from './poses.ts';
import { BEHIND, SIDE } from './side.ts';
import { thin } from './tools.ts';

export { comicBody, mixPose, passing, poseName, hasPose, changing, CHANGE, MOST, mostOf, POSES, comicOf, type Pose, type Reaching } from './poses.ts';
export { accentAt, blinkAt, glanceAt, hearingAt, speechOf, weightAt } from './life.ts';
export { TURN } from './face.ts';
export { FASTEST_WALK, footfalls, phaseAt, strideFor, wholeSteps, type Manner, type Steps } from './gait.ts';

/** Draws one person. The order is always the same: what is far, legs, body, neck, face, what is near. */
export function drawComic(pen0: Pen, doing: Doing): Drawn {
  const p = { ...pen0 },
    c = comicOf(p.b),
    size = c.size;
  p.size = size;
  thin(p);
  const e = p.b.Head,
    mid = p.P([e[0], e[1] + 0.045 * size, e[2]]),
    // while somebody turns round the head shows its true angle, else it stays within what face.ts can draw
    full = c.round !== undefined ? c.dir * ((c.yaw * 180) / Math.PI + p.face.yaw) : undefined,
    angle = full === undefined ? undefined : full > 180 ? 360 - full : Math.abs(full),
    yaw = angle !== undefined ? c.dir * Math.sign(full!) * Math.min(TURN, angle) : clamp((c.back ? 0 : (c.yaw * 180) / Math.PI) + p.face.yaw, -TURN, TURN),
    h = { ...geo(p, mid, yaw || c.dir * 0.01), back: angle !== undefined ? angle >= BEHIND : c.back, round: angle },
    dress = dressOf(p),
    holds = c.pose.holds ?? 'near',
    held: Held | null = doing.held.Right ?? doing.held.Left,
    // both hands lie on each other: they are drawn as one thing. On the way there each arm still has its own hand
    joined = !c.back && c.pose.near.hand === 'join' && c.pose.far.hand === 'join' && Math.abs(c.pose.near.to[0]) + Math.abs(c.pose.far.to[0]) < 0.13;
  let cord: P2 | undefined;
  const look = (s: Side): ArmLook => ({
    sleeve: dress.sleeve,
    bangles: dress.bangles,
    noHand: joined,
    thing: held && s === c[holds] ? at => (cord = thing(p, held, at, s) ?? cord) : undefined,
  });
  const far = c.pose.far,
    near = c.pose.near,
    back = c.back;
  // which arms lie behind the body: the far one when it hangs, and hands on the back
  const round = c.round !== undefined,
    hidden = (s: Side) => armHidden(p, s),
    arms = [[c.far, far], [c.near, near]] as [Side, typeof far][],
    on = back ? undefined : bodyShape(p);
  if (!back && !(angle !== undefined && angle > SIDE)) behind(p, h);
  palluBehind(p);
  bagBehind(p);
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
  wornUnder(p);
  dress.front();
  wornOver(p);
  // scarf, sari and waistcoat lie on the shoulder, but the lower arm is before them
  const [one, two] = [armOf(p, c.near), armOf(p, c.far)];
  if (joined) drawJoined(p, one.e, two.e, c.dir, HAND * p.k * size * (c.frame.woman ? 0.93 : 1), skinCol(p));
  const last: Side[] = [],
    before = (s: Side, a: typeof far) => {
      // a shawl lies over the upper arm, everything else ends before it
      if (!p.look.wears?.includes('shawl') && (round ? !hidden(s) : s === c.near ? !back : !hidden(s))) belowHole(p, s, overFrom(p, s, dress.cover ?? 0.78), () => drawArm(p, s, { ...look(s), on, part: a.behind ? 'upper' : undefined }), look(s));
      if (!hidden(s)) drawArm(p, s, { ...look(s), on, part: 'lower' });
    };
  for (const [s, a] of arms)
    if (a.over) last.push(s);
    else before(s, a);
  const out = head(p, h);
  for (const s of last) before(s, s === c.far ? far : near);
  const hands = { Left: armOf(p, 'Left').e, Right: armOf(p, 'Right').e } as Record<Side, P2>;
  return { mouth: out.mouth, head: mid, R: HEAD * p.k * size * 0.5, sweat: out.sweat, hands, cord };
}

/** The thing lies between thumb and fingers. Says where the cord of a receiver begins. */
function thing(p: Pen, held: Held, at: HandAt, side: Side): P2 | undefined {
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
  if (held.name === 'phone' || held.name === 'receiver') {
    const c = comicOf(p.b),
      k = p.k * p.size,
      ear = p.P(p.b.Head),
      up = Math.atan2(at.way[0], -at.way[1]),
      // at the ear it goes from the ear to the mouth; else it stands in the hand as the fingers do
      call = clamp(1.6 - Math.hypot(x - ear[0], y - ear[1]) / (0.14 * k)),
      // the face is on the other side of a hand at the far ear
      to = side === c.near ? c.dir : -c.dir,
      turn = call > 0 ? lerp(up, -to * 0.32, call) : up,
      pen = { g: p.g, flat: p.flat, line: p.line * 0.8 };
    if (held.name === 'phone') {
      // at the ear the fingers hold its lower half
      const out = 0.016 * k * call;
      drawPhone(pen, [x + Math.sin(turn) * out, y - Math.cos(turn) * out], 0.15 * k, turn, call === 0 && Math.abs(at.way[1]) < 0.8, lerp(1, 0.66, call));
      return;
    }
    const long = 0.215 * k;
    drawReceiver(pen, [x, y], long, turn, lerp(up >= 0 ? 1 : -1, to, call) || 0.1); // in a low hand ear and mouth piece hang down
    return [x - Math.sin(turn) * long * 0.5, y + Math.cos(turn) * long * 0.5];
  }
  const t = THINGS[held.name];
  t?.draw({ ...p, P: () => [x, y] }, held, [0, 0, 0], side);
}
