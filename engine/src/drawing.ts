// The drawing styles of the engine. Every style takes the same film and the same timeline and gives pictures.
//   soft  painted people on a stage (src/frame.ts)      ink  the same stage as a comic (library/ink)      map  a lit model of the place on the table of a detective (library/map)
//   clay  a small handmade world at eye level, filmed like a stop-motion film (library/clay)
//   toon  cartoon people with ink lines in lit 3D rooms and lanes: the same stage as clay, other people and other light (library/clay/toon.ts)
//   paint a hand-drawn film: people in ink and flat colour with the movements of real people, painted places, real light (library/paint)
import type { Canvas } from './draw.ts';
import type { Film } from './film.ts';
import { in3D, type Drawing, type Quality, type Timeline } from './types.ts';
import type { MouthSource } from './motion.ts';
import { Renderer } from './frame.ts';
import { MapRenderer } from '../library/map/index.ts';
import { ClayRenderer } from '../library/clay/index.ts';
import { PaintRenderer } from '../library/paint/index.ts';
import { NearAndMap, hasNear } from './near.ts';

export interface Painter { readonly W: number; readonly H: number; render(frame: number): Canvas }
export const DRAWINGS: Record<Drawing, string> = { soft: 'soft painted people on a stage', ink: 'comic drawing with ink lines', map: 'a small lit model of the place, seen from above, with walking people (needs a channel box)', clay: 'a handmade clay world at eye level with real light, like a stop-motion film (needs a channel box)', toon: 'cartoon people with ink lines in a lit 3D world, bright and friendly (needs a channel box)', paint: 'a hand-drawn film: people with the movements of real people, painted places, real light (needs a channel box)' };
export const makeRenderer = (film: Film, tl: Timeline, quality: Quality, mouth: MouthSource): Painter => (film.drawing === 'map' ? (hasNear(film) ? new NearAndMap(film, tl, quality, mouth) : new MapRenderer(film, tl, quality, mouth)) : in3D(film.drawing) ? new ClayRenderer(film, tl, quality, mouth) : film.drawing === 'paint' ? new PaintRenderer(film, tl, quality, mouth) : new Renderer(film, tl, quality, mouth));
