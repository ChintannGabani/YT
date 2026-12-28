// Where a point of the model lands on the picture. The model is a small world in metres: x goes right-down, y goes left-down, z goes up.
// "Sheet metres" are the flat units after this step: the camera only moves and scales the sheet.
import type { Ctx } from '../../src/draw.ts';

const TILT = 47 * Math.PI / 180;                       // how steep we look down: 90 = plan from above, 30 = nearly from the side
export const SIN = Math.sin(TILT), COS = Math.cos(TILT);
export const C = Math.SQRT1_2, S = Math.SQRT1_2 * SIN, V = COS;

export type P2 = [number, number];
export type P3 = [number, number, number];

/** Model point to sheet point. */
export const flat = (x: number, y: number, z = 0): P2 => [(x - y) * C, (x + y) * S - z * V];
/** Sheet point back to the floor (or to another height z). */
export function floorAt(sx: number, sy: number, z = 0): P2 { const a = sx / C, b = (sy + z * V) / S; return [(a + b) / 2, (b - a) / 2]; }
/** How near a point is to the viewer. Larger is nearer. */
export const near = (x: number, y: number, z = 0) => (x + y) * Math.SQRT1_2 * COS + z * SIN;

/** Makes 1 unit = 1 metre on a plane of the model: origin o, direction u to the right, direction v downwards. */
export function onPlane(c: Ctx, o: P3, u: P3, v: P3) {
  const [ox, oy] = flat(...o), [ux, uy] = flat(...u), [vx, vy] = flat(...v);
  c.transform(ux, uy, vx, vy, ox, oy);
}
/** Draw on the floor (or a table top) as on a sheet of paper seen from above. */
export const onFloor = (c: Ctx, x: number, y: number, z = 0) => onPlane(c, [x, y, z], [1, 0, 0], [0, 1, 0]);
/** Draw on a wall that faces left-down (its outside looks to +y). */
export const onLeft = (c: Ctx, x: number, y: number, z: number) => onPlane(c, [x, y, z], [1, 0, 0], [0, 0, -1]);
/** Draw on a wall that faces right-down (its outside looks to +x). */
export const onRight = (c: Ctx, x: number, y: number, z: number) => onPlane(c, [x, y, z], [0, -1, 0], [0, 0, -1]);

/** Rectangle on the sheet that contains a box of the model. */
export function sheetBox(b: readonly number[]): [number, number, number, number] {
  const [x0, y0, z0, x1, y1, z1] = b;
  return [(x0 - y1) * C, (x0 + y0) * S - z1 * V, (x1 - y0) * C, (x1 + y1) * S - z0 * V];
}
