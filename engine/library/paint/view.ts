// The camera in front of a painted place. Everything is measured in metres. People walk on one line (z = 0);
// what stands farther away is drawn smaller: depth 0.5 = half the size. So the picture gets real depth when the camera moves.
import type { P2, V3 } from './kit.ts';

export interface View {
  /** The picture in points. */ W: number;
  H: number;
  /** Points of this picture for one point of a big picture (1080 lines). A preview has 0.5. */ u: number;
  /** The camera stands before this metre of the walking line. */ x: number;
  /** Points on the picture for one metre at the walking line. */ k: number;
  /** Height of the horizon on the picture, and the height of the eye over the ground in metres. */ horizon: number;
  eye: number;
}

/** The camera stands so many metres before the walking line. */
const FAR = 5;
export const EYE = 1.2;

/** Size of things at z metres (z grows to the viewer). */
export const depthOf = (z: number) => FAR / (FAR - Math.min(z, FAR - 1));
export const zOf = (depth: number) => FAR - FAR / depth;
export const sx = (v: View, x: number, depth = 1) => v.W / 2 + (x - v.x) * v.k * depth;
export const sy = (v: View, y: number, depth = 1) => v.horizon + (v.eye - y) * v.k * depth;

/** A point in the room on the picture. */
export function onPicture(v: View, [x, y, z]: V3): P2 {
  const d = depthOf(z);
  return [sx(v, x, d), sy(v, y, d)];
}

/** Sizes of a shot: how many metres of the world fit into the height of the picture. */
export const SIZES: Record<string, { metres: number; note: string }> = {
  far: { metres: 4.6, note: 'the whole place, people are small' },
  wide: { metres: 3.6, note: 'the usual picture: the place and the whole person' },
  full: { metres: 2.3, note: 'one or two persons from head to foot' },
  half: { metres: 1.7, note: 'a person down to the hips: talking, holding something' },
  face: { metres: 0.7, note: 'the face, the place behind is soft' },
  eyes: { metres: 0.48, note: 'only the eyes: for the biggest fright' },
  hand: { metres: 0.75, note: 'the hand and what it holds' },
  feet: { metres: 0.95, note: 'the feet: steps, mud, somebody who stands there' },
};

/** The comic people have a head of the right size, so a face needs a nearer camera. */
export const COMIC_SIZES: Record<string, number> = { full: 2.15, half: 1.04, face: 0.52, eyes: 0.3, hand: 0.5 };
/** Up to this size the place behind a comic person is out of focus, like in a film. */
export const COMIC_NEAR = 1.4;

/** What the camera does during a shot. */
export const CAMERA_MOVES: Record<string, string> = {
  static: 'stands still',
  'push-in': 'goes nearer',
  creep: 'goes nearer very slowly',
  'pull-out': 'goes away',
  left: 'slides to the left',
  right: 'slides to the right',
  up: 'goes up',
  down: 'goes down',
  handheld: 'a nervous hand holds the camera',
  drift: 'floats a little',
  follow: 'goes along with the person',
};
