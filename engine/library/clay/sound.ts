// How the clay world sounds: a step, a door, the stick of the watchman come from the side where they are, a house makes the night outside dull, and the dead speak as if they stand in a well.
import type { Film } from '../../src/film.ts';
import type { Timeline } from '../../src/types.ts';
import type { Background, Cue, Staging } from '../../src/audio/staging.ts';
import { AMBIENCE } from '../../src/audio/sfx.ts';
import { clamp, hashStr } from '../../src/util.ts';
import { Scenes, keyAt, type Act, type ClayBox, type ShotPlan } from './scene.ts';
import type { V3 } from './shape.ts';

const log20 = (x: number) => 20 * Math.log10(Math.max(1e-3, x)), CARDS: Record<string, [string, number, number]> = { time: ['tick', -9, 0.1], word: ['scratch', -9, 0], letter: ['paper', -8, 0] }, BRIGHT: Record<string, [string, number, number]> = { time: ['tick', -8, 0.1], word: ['pop', -7, 0], letter: ['paper', -8, 0], rule: ['chime', -6, 0.05], vote: ['pop', -5, 0.1], magic: ['chime', -7, 0] };
/** Sounds that lie under a place without being written: a clock ticks, a fire crackles. */
const THINGS: Record<string, { bed?: string; tick?: boolean; gain: number }> = { ghadi: { tick: true, gain: -17 }, chulha: { bed: 'fire', gain: -5 }, alaav: { bed: 'fire', gain: 0 }, bhatti: { bed: 'fire', gain: -4 }, 'badi-ghadi': { tick: true, gain: -12 }, alarm: { tick: true, gain: -15 } };

export function clayStaging(film: Film, tl: Timeline): Staging {
  const { spec } = film, box = film.channel!.box as unknown as ClayBox, toon = box.drawing === 'toon', scenes = new Scenes(box, spec.scenes, tl, film.people as never), planAt = (t: number) => { let i = 0; while (i < tl.shots.length - 1 && tl.shots[i + 1].start <= t) i++; return scenes.plans[i]; };
  /** The room where the camera looks. */
  const room = (p: ShotPlan, t: number) => { const e = scenes.eye(p, t); return p.place.roomAt(e.subject[0], e.subject[2]) ?? p.place.roomAt(e.lens.at[0], e.lens.at[2]); }, outside = (p: ShotPlan, t: number) => { let v = 0; for (const d of p.place.doors) v = Math.max(v, (d.kind === 'arch' ? 0 : keyAt(p.doors[d.id], t)) * (d.kind === 'window' ? 0.45 : 0.8)); return v; };
  return {
    indoor: i => !!box.places[spec.scenes[i].place.type]?.indoor,
    voice(s, l) {
      const p = scenes.plans[s.index], who = p.people.find(q => q.id === l.who), t = clamp(l.start - s.start, 0, s.dur); if (!who) { const dead = (film.people[l.who]?.look as { ghost?: boolean } | undefined)?.ghost; return { pan: 0, gain: dead ? 0.8 : 1, send: dead ? 0.42 : l.who === 'narrator' ? 0.03 : 0.2 }; }
      const q = scenes.person(p, who, t, null, false), h = scenes.hear(p, [q.j.head[3], q.j.head[7], q.j.head[11]], t), here = room(p, t), his = p.place.roomAt(q.x, q.z), wall = here?.id !== his?.id; return { pan: h.pan * 0.35, gain: (h.near < 0.4 ? 0.82 : 1) * (wall ? 0.72 : 1) * (l.spec.whisper ? 0.95 : 1), send: q.dead ? 0.4 : wall ? 0.3 : (his ? 0.13 : 0.05) * (h.near < 0.4 ? 1.6 : 1) };
    },
    cues(s) {
      const p = scenes.plans[s.index], out: Cue[] = [], put = (name: string, t: number, gain: number, at?: V3, send = 0.09) => { if (t < 0 || t > s.dur) return; const h = at ? scenes.hear(p, at, t) : null; out.push({ t, name, gain: gain + (h ? clamp(log20(h.near), -13, 2) : 0), pan: (h?.pan ?? 0) * 0.7, send: at && p.place.roomAt(at[0], at[2]) ? 0.24 : send }); }, home = (a: Act): V3 | undefined => { const w = p.people.find(q => q.id === a.who); if (!w) return undefined; const q = scenes.where(w, a.t); return [q.x, 1, q.z]; };
      for (const e of p.sounds) put(e.name, e.t, (e.name.startsWith('step-') ? -9 + (hashStr(`${e.t}`) % 5) * 0.6 : e.name === 'stick' ? -5 : -4) + e.gain, e.at);
      for (const a of s.actions as unknown as Act[]) {
        const at = home(a); if (a.do === 'sfx') { const spot = typeof a.to === 'string' ? (() => { try { const q = p.place.spot(a.to); return [q.at[0], 1, q.at[1]] as V3; } catch { return undefined; } })() : undefined; if (spot) put(String(a.name), a.t, (a.gain ?? 0) - 2, spot, 0.16); else out.push({ name: String(a.name), t: a.t, gain: (a.gain ?? 0) - 4, pan: at ? scenes.hear(p, at, a.t).pan * 0.5 : 0, send: 0.12 }); }
        else if (a.do === 'lightning') out.push({ name: 'thunder', t: a.t + 0.55, gain: (room(p, a.t) ? -8 : -3) + (a.gain ?? 0), send: 0.2 }); else if (['sit', 'stand', 'hold'].includes(a.do)) put('cloth', a.t, -9, at); else if (a.do === 'act' && a.value === 'knock') put('door-knock', a.t + 0.35, -3, at, 0.2); else if (a.do === 'act' && a.value === 'bang') put('door-knock', a.t + 0.2, 0, at, 0.2); else if (a.do === 'act' && a.value === 'press') for (const d of [0.42, 1.07]) put('clay', a.t + d, -2, at, 0.12); else if (a.do === 'act' && ['gasp', 'wake'].includes(String(a.value))) put('gasp', a.t + 0.05, -8, at); else if (a.do === 'swing') put('creak', a.t + 0.1, -9 + (a.gain ?? 0), at); else if (a.do === 'move' && a.name && (p.place.def.things ?? []).some(q => (q.id ?? q.do) === a.name && q.do === 'chaak')) for (let q = 0; q < Math.max(1, (a.dur ?? 4) - 1); q += 4.2) put('wheel', a.t + q, -6 + (a.gain ?? 0), at, 0.14);
        const c = (toon ? BRIGHT : CARDS)[a.do]; if (c) out.push({ name: c[0], t: a.t + c[2], gain: c[1] + (a.gain ?? 0), pan: a.side === 'left' ? -0.25 : a.side === 'right' ? 0.25 : 0, send: 0.12 });
      }
      for (const T of p.place.def.things ?? []) { const q = THINGS[T.do]; if (q?.tick && spec.scenes[s.scene].ambience !== false) for (let t = Math.ceil(s.start) - s.start; t < s.dur; t += 1) put('tick', t, q.gain, [T.at[0], T.y ?? 1.5, T.at[1]]); }
      if (s.title && toon) { out.push({ name: 'whoosh', t: 0.55, gain: -12, send: 0.1 }); out.push({ name: 'cycle-bell', t: 1.0, gain: -3, send: 0.16 }); out.push({ name: 'pop', t: 1.12, gain: -9, send: 0.1 }); } else if (s.title) { out.push({ name: 'match', t: 0.02, gain: -6, pan: -0.45, send: 0.2 }); out.push({ name: 'blow', t: Math.max(0.4, s.title.seconds - 0.55), gain: -7, pan: 0.25, send: 0.2 }); } return out;
    },
    background(i) {
      const sc = spec.scenes[i], place = scenes.place(sc.place as never), def = place.def; if (sc.ambience === false) return []; const w = sc.place.weather, list: { name: string; at?: [number, number]; gain?: number; in?: boolean }[] = (sc.ambience ?? def.sounds ?? []).map(q => (typeof q === 'string' ? { name: q } : q) as { name: string }); if (!sc.ambience) { if (w === 'rain' || w === 'storm') list.push({ name: w === 'storm' ? 'rain-heavy' : 'rain' }); if (def.indoor) list.push({ name: 'room', in: true }); for (const t of def.things ?? []) { const q = THINGS[t.do]; if (q?.bed && t.on !== false) list.push({ name: q.bed, at: t.at, gain: q.gain, in: true }); } }
      return list.filter(q => AMBIENCE[q.name]).map((q): Background => ({ name: q.name, level: T => { const p = planAt(T), t = clamp(T - p.shot.start, 0, p.shot.dur), r = room(p, t), wall = !!r && !q.in && !['room', 'rain-indoor', 'crickets-far'].includes(q.name) ? 1 - outside(p, t) : 0; let g = q.gain ?? 0; if (q.at) g += clamp(log20(scenes.hear(p, [q.at[0], 1, q.at[1]], t).near), -14, 2); if (q.in && !r) g -= 14; return { gain: Math.pow(10, (g - wall * 7) / 20), muffle: wall * 0.85 }; } }));
    },
    life: i => (spec.scenes[i].ambience === false ? [] : box.places[spec.scenes[i].place.type]?.life ?? []),
  };
}
