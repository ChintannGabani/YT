// Measures real ways in the model of a place, so that a story never guesses how long somebody needs (story rule 13).
import type { Solid } from '../../library/map/kit.ts';
import { Walk, World, pathLength } from '../../library/map/world.ts';
import { loadChannel } from '../channel.ts';
import { StudioError, didYouMean } from '../util.ts';
import type { Trouble } from './follow.ts';
import type { Route } from './format.ts';

/** Metres in one second. "runs" is as fast as anybody can be in a house in the dark: what needs longer than this is impossible. */
export const SPEEDS = { walks: 1.3, hurries: 2.2, runs: 3.5 } as const;
export interface Way { from: string; to: string; metres: number; walks: number; hurries: number; runs: number }

/** A stage or a step: people walk over it. In the film the figures go around it, which is right for a picture and wrong for a time. */
const walkable = (s: Solid) => s.z0 < 0.15 && ((s.z1 <= 0.3 && s.hx * s.hy > 0.05) || (s.z1 <= 0.45 && Math.min(s.hx, s.hy) >= 0.6));

/** The names that a place knows: spots, rooms, doors. */
export function placesOf(channel: string): Record<string, string[]> {
  return Object.fromEntries(Object.entries(loadChannel(channel).box.places).map(([id, p]) => [id, [...Object.keys(p.spots ?? {}), ...p.rooms.map(r => r.id), ...(p.openings ?? []).map(d => d.id ?? '').filter(Boolean)]]));
}

/** The way through all the named places, one after the other. "shut": doors that are locked at this time. */
export function measureWays(channel: string, place: string, stops: string[], shut: string[] = []): Way[] {
  const { box } = loadChannel(channel), def = box.places[place], all = Object.keys(box.places);
  if (!def) throw new StudioError(all.length ? `Place "${place}" does not exist.${didYouMean(place, all)} Places: ${all.join(', ')}` : `The channel ${channel} has no model of a place, so there is nothing to measure.`);
  if (stops.length < 2) throw new StudioError(`Name at least two places, for example: ${(placesOf(channel)[place] ?? []).slice(0, 2).join(' ')}`);
  const world = new World(def, box.pieces, box.walls, 'check'), ids = world.doors.map(d => d.id), wrong = shut.find(d => !ids.includes(d));
  if (wrong) throw new StudioError(`There is no door "${wrong}".${didYouMean(wrong, ids)} Doors: ${ids.join(', ')}`);
  const walk = new Walk(def.board, world.parts.flatMap(p => p.solids).filter(s => !walkable(s)), world.doors.filter(d => shut.includes(d.id) && d.kind !== 'arch')), sec = (m: number, v: number) => Math.round(m / v * 10) / 10;
  return stops.slice(1).map((to, i) => {
    const from = stops[i], p = walk.path(world.spot(from).at, world.spot(to).at); if (!p) throw new StudioError(`There is no way from "${from}" to "${to}"${shut.length ? ` when ${shut.join(', ')} is locked` : ''}.`);
    const metres = Math.round(pathLength(p) * 10) / 10; return { from, to, metres, walks: sec(metres, SPEEDS.walks), hurries: sec(metres, SPEEDS.hurries), runs: sec(metres, SPEEDS.runs) };
  });
}

/** Are the seconds on the card real? Costs nothing. Without a model they stay a guess, and the report says so. */
export function wayTroubles(channel: string, r: Route): Trouble[] {
  const out: Trouble[] = [], put = (id: string, level: Trouble['level'], text: string, repair: string, part = '') => { out.push({ id: `13-${id}`, rule: '13', level, text, repair, part }); };
  if (!r.model) { put('guess', 'tip', 'The seconds of the ways are a guess: the card names no model of the place.', 'When the place is drawn, write "model" and its own names under "route", and check again.'); return out; }
  const real = new Map<string, Way>();
  for (const w of r.ways ?? []) try {
    const [m] = measureWays(channel, r.model, [w.from, w.to], w.shut ?? []); real.set(w.id, m);
    if (w.seconds < m.runs - 1 || w.seconds > m.walks + 3) put(`real-${w.id}`, 'stop', `The way "${w.id}" is ${m.metres} m in the model: ${m.runs} seconds for a runner, ${m.walks} for a walker. The card says ${w.seconds}.`, 'Write the measured time, also into the lines.');
  } catch (e) { put(`model-${w.id}`, 'weak', `The way "${w.id}" cannot be measured: ${(e as Error).message}`, 'Use the names of the model: studio write ways <video>.'); }
  for (const p of r.proofs ?? []) {
    const m = real.get(p.way); if (!m) continue;
    if (p.says === 'impossible' && p.between >= m.runs) put(`fast-${p.way}`, 'stop', `The map does not prove this: from "${m.from}" to "${m.to}" a runner needs only ${m.runs} seconds, and there were ${p.between}.`, 'A conclusion "nobody can do this" needs less time than running. Look for another proof.', p.part);
    if (p.says === 'possible' && p.between < m.runs) put(`slow-${p.way}`, 'stop', `From "${m.from}" to "${m.to}" even a runner needs ${m.runs} seconds, and there were only ${p.between}.`, 'Repair the times or the way.', p.part);
  }
  return out;
}
