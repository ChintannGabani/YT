// What a mirror on the back wall shows of a person. Who looks at us is seen from behind in it; who looks into it shows the face.
import { clamp } from '../../../src/util.ts';
import type { V3 } from '../kit.ts';
import { JOINTS, type Body, type Side } from '../moves.ts';
import type { Actor } from '../scene.ts';
import { comicOf, type Comic } from './poses.ts';

const through = ([x, y, z]: V3): V3 => [x, y, -z],
  other = (s: Side): Side => (s === 'Left' ? 'Right' : 'Left');

/** The person behind the glass. glass = where the mirror stands (z). */
export function mirrored(a: Actor, glass: number): Actor | null {
  const c = comicOf(a.body);
  if (!c) return null;
  const deg = Math.abs((((c.yaw * 180) / Math.PI + 540) % 360) - 180), // 0 = to us, 180 = away
    now = 180 - deg,
    yaw = (c.dir * now * Math.PI) / 180,
    // left and right change their names, else somebody would be inside out
    b = { ...a.body, fwd: [Math.sin(yaw), 0, Math.cos(yaw)], side: [Math.cos(yaw), 0, -Math.sin(yaw)] } as Body & { comic: Comic };
  for (const j of JOINTS) {
    const from = (j.startsWith('Left') ? j.replace('Left', 'Right') : j.replace('Right', 'Left')) as typeof j;
    b[j] = through(a.body[from]);
  }
  const foot = (s: Side) => ({ heel: through(c.feet[s].heel), ball: through(c.feet[s].ball), toe: through(c.feet[s].toe) });
  b.comic = {
    ...c,
    yaw,
    back: now > 110,
    round: now > 50 && now < 166 ? c.dir * now : undefined,
    near: other(c.near),
    far: other(c.far),
    at: (l, u, f) => through(c.at(-l, u, f)),
    feet: { Left: foot('Right'), Right: foot('Left') },
  };
  return { ...a, id: `${a.id}~`, z: 2 * glass - a.z, body: b, lamp: null, face: { ...a.face, yaw: clamp(c.back ? a.face.yaw : -a.face.yaw, -30, 30) } };
}
