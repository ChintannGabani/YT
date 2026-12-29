// The hours of the clay world: the colour of the sky, the moon, the haze, and how every kind of lamp burns.
// Night is never black: cold light from above, warm light from one lamp, and dark corners that still show a shape.
import { clamp, fbm, lerp } from '../../src/util.ts';
import { col, unit, type V3 } from './shape.ts';
import type { Air, Grade, Lamp, Sky } from './film.ts';
import type { LampDef, LampKind } from './kit.ts';

export interface Hour { note: string; sky: Sky; air: Air; moon: { dir: V3; color: V3; power: number; soft: number } | null; grade: Grade; inside: number }
const G = (exposure: number, o: Partial<Grade> = {}): Grade => ({ exposure, cold: [0.88, 1.0, 1.16], warm: [1.05, 1.0, 0.93], contrast: 0.34, color: 0.9, glow: 0.12, vignette: 0.55, ...o });
const hour = (note: string, top: V3, low: V3, amb: V3, ground: V3, fog: V3, dense: number, lowFog: number, moon: Hour['moon'], grade: Grade, o: Partial<Sky> & { inside?: number } = {}): Hour => ({ note, sky: { top, low, stars: o.stars ?? 0, glow: o.glow, clouds: o.clouds, moon: o.moon }, air: { sky: amb, ground, fog, dense, low: lowFog, back: low }, moon, grade, inside: o.inside ?? 0.42 });
const M: V3 = [0.36, -0.78, 0.52];
export const HOURS: Record<string, Hour> = {
  night: hour('moon night, blue and teal: the usual hour of this channel', [0.0022, 0.0062, 0.0165], [0.0095, 0.029, 0.047], [0.03, 0.066, 0.1], [0.012, 0.022, 0.029], [0.0115, 0.034, 0.052], 0.018, 0.012, { dir: M, color: [0.27, 0.58, 1], power: 0.62, soft: 0.02 }, G(1.45), { stars: 0.5, clouds: 0.35, moon: { dir: [-0.42, 0.36, -0.83], size: 0.032, color: [1.5, 1.7, 1.75] } }),
  dark: hour('no moon: only lamps', [0.0008, 0.0018, 0.0045], [0.0026, 0.0062, 0.011], [0.0068, 0.0118, 0.018], [0.0036, 0.005, 0.0062], [0.004, 0.0095, 0.0155], 0.025, 0.012, { dir: M, color: [0.3, 0.55, 1], power: 0.03, soft: 0.05 }, G(1.45, { vignette: 0.7 }), { stars: 0.8, inside: 0.6 }),
  fog: hour('thick winter fog, the lamp makes a ball of light', [0.009, 0.018, 0.027], [0.019, 0.04, 0.055], [0.034, 0.058, 0.077], [0.015, 0.023, 0.027], [0.025, 0.052, 0.07], 0.085, 0.04, { dir: M, color: [0.4, 0.66, 1], power: 0.15, soft: 0.12 }, G(1.42, { contrast: 0.24 }), {}),
  evening: hour('just after sunset: blue sky, a last orange line', [0.012, 0.024, 0.06], [0.1, 0.085, 0.09], [0.044, 0.056, 0.085], [0.022, 0.02, 0.022], [0.05, 0.053, 0.072], 0.014, 0.008, { dir: [0.75, -0.24, 0.5], color: [1, 0.5, 0.3], power: 0.2, soft: 0.1 }, G(1.12), { glow: [0.42, 0.15, 0.045], clouds: 0.5 }),
  dawn: hour('grey pink morning after the bad night', [0.055, 0.075, 0.12], [0.24, 0.19, 0.18], [0.105, 0.11, 0.135], [0.05, 0.044, 0.042], [0.16, 0.15, 0.155], 0.026, 0.03, { dir: [-0.8, -0.32, 0.4], color: [1, 0.72, 0.52], power: 0.5, soft: 0.1 }, G(1.0, { contrast: 0.26, vignette: 0.4 }), { glow: [0.3, 0.15, 0.08], clouds: 0.5 }),
  day: hour('pale sun: a day that feels safe, and is not', [0.16, 0.24, 0.36], [0.5, 0.52, 0.5], [0.23, 0.26, 0.3], [0.13, 0.11, 0.09], [0.36, 0.37, 0.36], 0.01, 0.004, { dir: [0.5, -0.78, -0.42], color: [1, 0.87, 0.68], power: 1.55, soft: 0.02 }, G(0.82, { cold: [0.95, 1, 1.06], contrast: 0.24, color: 0.82, vignette: 0.4 }), { clouds: 0.55, inside: 0.3 }),
  storm: hour('rain night, clouds, wet ground', [0.004, 0.0075, 0.0125], [0.013, 0.023, 0.032], [0.018, 0.029, 0.039], [0.0085, 0.012, 0.0145], [0.0145, 0.026, 0.035], 0.042, 0.02, { dir: M, color: [0.4, 0.62, 0.95], power: 0.07, soft: 0.14 }, G(1.4), { clouds: 1.2 }),
};
/** How lamps burn: colour, strength, size of the flame, reach, haze, how they move. */
const KIND: Record<LampKind, { color: V3; power: number; soft: number; reach: number; haze: number; shake: number; cone?: [number, number] }> = {
  flame: { color: [1, 0.53, 0.2], power: 0.92, soft: 0.035, reach: 7, haze: 0.045, shake: 0.3 }, fire: { color: [1, 0.42, 0.12], power: 1.45, soft: 0.2, reach: 8, haze: 0.045, shake: 0.45 }, bulb: { color: [1, 0.66, 0.32], power: 1.5, soft: 0.035, reach: 9, haze: 0.05, shake: 0.02 }, tube: { color: [0.72, 0.95, 0.9], power: 1.7, soft: 0.3, reach: 10, haze: 0.03, shake: 0.02 }, sodium: { color: [1, 0.6, 0.27], power: 9, soft: 0.09, reach: 11, haze: 0.05, shake: 0.015, cone: [36, 66] }, tv: { color: [0.45, 0.68, 1], power: 0.85, soft: 0.25, reach: 5, haze: 0.05, shake: 0.7 }, torch: { color: [1, 0.86, 0.62], power: 7, soft: 0.03, reach: 14, haze: 0.05, shake: 0.03, cone: [9, 21] }, window: { color: [1, 0.55, 0.2], power: 2, soft: 0.3, reach: 5.5, haze: 0.05, shake: 0.08, cone: [38, 74] },
};
export const LAMP_KINDS = Object.keys(KIND) as LampKind[];
/** One lamp at one moment. k: 0 = out, 1 = burns. A flame is never quiet: it grows and shrinks and dances a little. */
export function burn(l: LampDef & { id: string }, k: number, t: number, seed: number): Lamp {
  const q = KIND[l.kind], tv = l.kind === 'tv', s = q.shake, f = tv ? 0.75 + 0.25 * Math.sign(fbm(t * 5, seed)) * Math.abs(fbm(t * 2.3, seed + 4)) : 1 + s * (0.5 * fbm(t * 3.1, seed) + 0.32 * fbm(t * 9, seed + 3)), low = l.kind === 'flame' || l.kind === 'fire' ? 1 + (1 - clamp(k)) * 1.6 : 1, c = l.color ? col(l.color) : q.color, d = 0.012 * s * 3, step = Math.floor(t * 6 + seed) % 4, dance: V3 = [[0, 0, 0], [0.7, 0.35, -0.5], [-0.6, -0.2, 0.6], [0.2, 0.5, 0.75]][step] as V3;
  return { id: l.id, kind: l.dir && (q.cone || l.cone) ? 'spot' : 'lamp', at: s > 0.1 && !tv ? [l.at[0] + dance[0] * d, l.at[1] + dance[1] * d, l.at[2] + dance[2] * d] : l.at, dir: l.dir ? unit(l.dir) : undefined, cone: l.dir ? l.cone ?? q.cone : undefined, color: [c[0], c[1] / Math.sqrt(low), c[2] / low], power: q.power * (l.power ?? 1) * clamp(k, 0, 1.6) * Math.max(0.1, f), soft: l.soft ?? q.soft, reach: l.reach ?? q.reach, haze: (l.haze ?? 1) * q.haze, shafts: l.shafts };
}
/** Light for the inside of a house: less sky comes in. */
export const indoorAir = (h: Hour, room?: [number, number, number, number], k = h.inside): Air => ({ ...h.air, room, sky: h.air.sky.map(v => v * k) as V3, ground: h.air.ground.map(v => v * k * 1.1) as V3, dense: h.air.dense * 0.5, low: 0, fog: h.air.fog.map(v => v * 0.55) as V3 });
export const mixAir = (a: Air, b: Air, t: number): Air => ({ sky: a.sky.map((v, i) => lerp(v, b.sky[i], t)) as V3, ground: a.ground.map((v, i) => lerp(v, b.ground[i], t)) as V3, fog: a.fog.map((v, i) => lerp(v, b.fog[i], t)) as V3, dense: lerp(a.dense, b.dense, t), low: lerp(a.low ?? 0, b.low ?? 0, t), back: a.back });
