// How the lit model sounds. Near things are louder than far things, a wall makes the party outside dull, and when the lamps of a group go out, the music that needs their power stops.
import type { Film } from '../../src/film.ts';
import type { Timeline } from '../../src/types.ts';
import type { Background, Cue, Staging } from '../../src/audio/staging.ts';
import { AMBIENCE } from '../../src/audio/sfx.ts';
import { clamp, hashStr, lerp } from '../../src/util.ts';
import { C, S } from './iso.ts';
import { HUD_TIME, Scenes, type Act, type ShotPlan } from './scene.ts';

const log20 = (x: number) => 20 * Math.log10(Math.max(1e-3, x));
/** Sounds of marks and cards: [sound, gain, seconds after the start]. */
const PAPER: Record<string, [string, number, number][]> = {
  rise: [['model-rise', -4, 0]], trail: [['pencil', -13, 0]], thread: [['pencil', -14, 0]], arrow: [['pencil', -12, 0]], circle: [['pencil', -9, 0]], cross: [['pencil', -9, 0], ['pencil', -10, 0.22]], pin: [['pin', -7, 0.16]], marker: [['pin', -7, 0.16]], flag: [['pin', -9, 0.16]], spot: [['switch', -12, 0]], question: [['pop', -9, 0]], tag: [['pop', -15, 0]], bubble: [['pop', -13, 0]], steps: [['pencil', -17, 0]],
  clue: [['slide', -9, 0], ['clue', -6, 0.3]], suspect: [['slide', -9, 0], ['stamp', -5, 0.7]], word: [['pop', -9, 0]], list: [['slide', -10, 0]], timeline: [['slide', -10, 0]], lineup: [['slide', -9, 0], ['stamp', -9, 0.5]], photo: [['shutter', -9, 0], ['slide', -10, 0.1]], file: [['slide', -9, 0], ['stamp', -4, 0.7]], rewind: [['rewind', -5, 0]], freeze: [['shutter', -7, 0]], flash: [['shutter', -6, 0]],
};

export function mapStaging(film: Film, tl: Timeline): Staging {
  const { spec } = film, box = film.channel!.box, scenes = new Scenes(box, spec.scenes, tl, film.people), planAt = (t: number) => { let i = 0; while (i < tl.shots.length - 1 && tl.shots[i + 1].start <= t) i++; return scenes.plans[i]; };
  /** The room the camera looks into, when it is close. */
  const inside = (p: ShotPlan, t: number) => { const c = scenes.camera(p, t); if (c.w > 12.5) return null; const u = c.x / C, v = (c.y + 0.4) / S; return p.world.roomAt((u + v) / 2, (v - u) / 2); };
  const power = (p: ShotPlan, group: string, t: number) => { let v = 1; for (const k of p.lights) { if (t < k.t) break; const to = k.power[group] ?? 1; v = lerp(v, to, k.dur > 0 ? clamp((t - k.t) / k.dur) : 1); } return v; };
  const defOf = (i: number) => box.places[spec.scenes[i].place.type];
  return {
    indoor: i => !!defOf(i).indoor,
    voice(s, l) {
      const p = scenes.plans[s.index], who = p.people.find(q => q.id === l.who), t = l.start - s.start; if (!who) return { pan: 0, gain: 1, send: l.who === 'narrator' ? 0.03 : 0.045 };
      const q = scenes.at(who, t), wide = scenes.camera(p, t).w > 13; return { pan: scenes.panOf(p, q.x, q.y, t) * 0.35, gain: wide ? 0.85 : 1, send: (p.world.roomAt(q.x, q.y) ? 0.14 : 0.05) * (wide ? 1.4 : 1) };
    },
    cues(s) {
      const p = scenes.plans[s.index], out: Cue[] = [];
      for (const e of p.sounds) { if (e.t > s.dur || e.t < 0) continue; const step = e.name.startsWith('step-'), pan = e.flat ? 0 : scenes.panOf(p, e.x, e.y, e.t) * 0.6, near = e.flat ? 1 : scenes.nearOf(p, e.x, e.y, e.t), room = !e.flat && p.world.roomAt(e.x, e.y); out.push({ t: e.t, name: e.name, gain: (step ? -13 + (hashStr(`${e.t}`) % 5) * 0.6 : -6) + e.gain + log20(near), pan, send: room ? 0.24 : 0.09 }); }
      for (const a of s.actions as unknown as Act[]) {
        const here = a.who ? p.people.find(q => q.id === a.who) : undefined, at = here ? scenes.at(here, a.t) : null, pan = at ? scenes.panOf(p, at.x, at.y, a.t) * 0.5 : 0, near = at ? log20(scenes.nearOf(p, at.x, at.y, a.t)) : 0;
        if (a.do === 'sfx') out.push({ name: String(a.name), t: a.t, gain: (a.gain ?? 0) - 4, pan: typeof a.to === 'number' ? a.to * 2 - 1 : pan, send: 0.12 });
        else if (a.do === 'lightning') out.push({ name: 'thunder', t: a.t + 0.55, gain: -4 + (a.gain ?? 0), send: 0.2 });
        else if (a.do === 'clock') { const T = a.dur ?? HUD_TIME.clock; for (let t = 0.1; t < T - 0.2; t += 0.5) out.push({ name: 'tick', t: a.t + t, gain: -11, pan: 0.3, send: 0.12 }); }
        else if (a.do === 'sit' || a.do === 'stand' || a.do === 'hold') out.push({ name: 'cloth', t: a.t, gain: -13 + near, pan, send: 0.1 });
        else if (a.do === 'crowd' && ['shock', 'gasp'].includes(String(a.value))) out.push({ name: 'crowd-gasp', t: a.t, gain: -7, send: 0.3 });
        else if ((a.do === 'act' && a.value === 'clap') || a.do === 'clap') out.push({ name: 'clap', t: a.t + 0.1, gain: -11 + near, pan, send: 0.12 });
        for (const [name, gain, late] of a.do === 'word' && a.style === 'stamp' ? [['stamp', -4, 0] as [string, number, number]] : PAPER[a.do] ?? []) out.push({ name, t: a.t + late, gain: gain + (a.gain ?? 0), pan: a.side === 'left' ? -0.25 : a.side === 'right' ? 0.25 : 0, send: 0.1 });
      }
      if (s.title && spec.episode) out.push({ name: 'stamp', t: 1.0, gain: -3, pan: 0.2, send: 0.2 }); return out;
    },
    background(i) {
      const sc = spec.scenes[i], def = defOf(i); if (sc.ambience === false) return []; const list = (sc.ambience ?? def.ambience ?? []).map(q => (typeof q === 'string' ? { name: q } : q) as { name: string; group?: string; at?: [number, number]; gain?: number }).filter(q => AMBIENCE[q.name]);
      return list.map((q): Background => ({ name: q.name, level: T => {
        const p = planAt(T), t = T - p.shot.start, room = inside(p, t), home = q.at ? p.world.roomAt(...q.at) : null, wall = !!room && room !== home, w = scenes.camera(p, t).w; let g = q.gain ?? 0;
        if (q.name === 'crowd') g += log20(clamp(p.crowd.length / 45, 0.15, 1.25)); if (q.at) g += log20(scenes.nearOf(p, q.at[0], q.at[1], t)); else g -= clamp((w - 14) / 10) * 2; if (wall) g -= 6;
        return { gain: Math.pow(10, g / 20) * (q.group ? power(p, q.group, t) : 1), muffle: wall ? 0.9 : 0 };
      } }));
    },
    life: i => (spec.scenes[i].ambience === false ? [] : defOf(i).life ?? []),
  };
}
