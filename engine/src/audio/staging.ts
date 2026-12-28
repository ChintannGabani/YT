// What the sound mixer has to know about a picture: where a voice comes from, which things make a noise and when, how the place sounds. Every drawing style answers these questions in its own way.
import type { Film } from '../film.ts';
import type { TimedLine, TimedShot, Timeline } from '../types.ts';
import { planAll } from '../frame.ts';
import { cameraAt } from '../camera.ts';
import { placeAt, stepEvents, type Plan } from '../motion.ts';
import { GESTURES } from '../../library/characters/acting.ts';
import { makePlace } from '../../library/places/index.ts';
import { clamp, hashStr } from '../util.ts';
import { AMBIENCE, lifeSounds } from './sfx.ts';
import { db } from './synth.ts';

export interface Cue { t: number; name: string; gain: number; pan?: number; send?: number }                      // t = seconds from the start of the shot
export interface Background { name: string; level?: (t: number) => { gain: number; muffle: number } }             // t = seconds of the film; muffle 0..1 = heard through a wall
export interface Staging { indoor(scene: number): boolean; voice(s: TimedShot, l: TimedLine): { pan: number; gain: number; send: number }; cues(s: TimedShot): Cue[]; background(scene: number): Background[]; life(scene: number): string[] }

/** People on a stage: the soft and the ink drawing. */
export function softStaging(film: Film, tl: Timeline): Staging {
  const { spec, settings } = film, plans = planAll(film, tl), places = spec.scenes.map(sc => makePlace(sc.place)), hand = settings.handheld;
  const where = (p: Plan, s: TimedShot, t: number) => { const g = places[s.scene].ground, v = cameraAt(s, plans[s.index], g, t, tl.format, hand); return clamp((placeAt(p, g, t).x - v.cx) / (v.vw * 0.5), -1, 1); };
  return {
    indoor: i => !!places[i].indoor,
    voice(s, l) { const p = plans[s.index].find(q => q.id === l.who), pan = p ? where(p, s, l.start - s.start) * 0.35 : 0, wide = !!p && (s.spec.camera?.framing ?? 'wide') === 'wide'; return { pan, gain: wide ? db(-1.5) : 1, send: p ? (places[s.scene].indoor ? 0.16 : 0.05) * (wide ? 1.5 : 1) : 0.035 }; },
    cues(s) {
      const out: Cue[] = [], ps = plans[s.index], place = places[s.scene], surf = place.ground.surface;
      for (const e of stepEvents(ps)) { if (e.t > s.dur) continue; const v = cameraAt(s, ps, place.ground, e.t, tl.format, hand), pan = clamp((e.x - v.cx) / (v.vw * 0.5), -1.3, 1.3), off = Math.max(0, Math.abs(pan) - 1); out.push({ name: `step-${surf}`, t: e.t, gain: -11 - 5 * e.z - 14 * off + (e.run ? 3 : 0) + (hashStr(String(e.t)) % 5) * 0.6 - 1.2 + 20 * Math.log10(clamp(e.heavy, 0.3, 1.5)), pan: pan * 0.6, send: place.indoor ? 0.25 : 0.06 }); }
      for (const a of s.actions) {
        const p = ps.find(q => q.id === a.who), pan = p ? where(p, s, a.t) * 0.5 : 0, send = place.indoor ? 0.25 : 0.1, name = GESTURES[a.do]?.sfx;
        if (a.do === 'sfx') out.push({ name: String(a.name), t: a.t, gain: (a.gain ?? 0) - 4, pan: typeof a.to === 'number' ? a.to * 2 - 1 : pan, send });
        else if (name) out.push({ name, t: a.t + (name === 'clap' ? 0.25 : 0), gain: -8, pan, send });
        else if (a.do === 'lightning') out.push({ name: 'thunder', t: a.t + 0.55, gain: (place.indoor ? -9 : -3) + (a.gain ?? 0), send: 0.2 });
        else if (a.do === 'lights' && a.value !== 'flicker') out.push({ name: 'switch', t: a.t, gain: -6, send });
        else if (['sit', 'stand', 'kneel', 'turn', 'give', 'hold'].includes(a.do)) out.push({ name: 'cloth', t: a.t, gain: -10, pan, send });
        if (a.do === 'hold' && a.prop === 'umbrella') out.push({ name: 'umbrella-open', t: a.t, gain: -6, pan, send });
        if ((a.do === 'hold' || a.do === 'give') && ['letter', 'book'].includes(String(a.prop))) out.push({ name: 'paper', t: a.t, gain: -8, pan, send });
      }
      return out;
    },
    background: i => { const sc = spec.scenes[i]; return sc.ambience === false ? [] : (sc.ambience ?? places[i].ambience).filter(n => AMBIENCE[n]).map(name => ({ name })); },
    life: i => { const sc = spec.scenes[i]; return sc.ambience !== false && !places[i].indoor ? lifeSounds(sc.place, sc.mood ?? (spec.music ? spec.music.mood : undefined)) : []; },
  };
}
