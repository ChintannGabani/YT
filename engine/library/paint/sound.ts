// How the painted world sounds: every step comes when the foot of the recording touches the ground, a lamp that falls breaks,
// a rope creaks. A sound comes from the side where we see it, and the dead speak as if they stand in a well.
import type { Background, Cue, Staging } from '../../src/audio/staging.ts';
import { AMBIENCE } from '../../src/audio/sfx.ts';
import type { Film } from '../../src/film.ts';
import type { ActionSpec, Timeline } from '../../src/types.ts';
import { clamp, hashStr } from '../../src/util.ts';
import { dips } from './acts.ts';
import { Scenes, type PaintBox, type ShotPlan } from './scene.ts';

const log20 = (x: number) => 20 * Math.log10(Math.max(1e-3, x));

/** Points for a metre in the usual picture: there a sound is as loud as it is written. */
const USUAL = 300;

/** Sounds of things that hit the ground: [name, loudness, seconds later]. */
const FALLS: Record<string, [string, number, number][]> = {
  lalten: [
    ['glass-break', -7, 0],
    ['cup-clink', -12, 0.24],
  ],
  lathi: [
    ['step-wood', -6, 0],
    ['step-wood', -11, 0.2],
  ],
  kulhad: [['glass-break', -13, 0]],
  diya: [['cup-clink', -9, 0]],
  putla: [['glass-break', -11, 0]],
  chitthi: [['paper', -12, 0]],
};

/** Sounds of what people do: [name, loudness, seconds after the act begins …]. */
const DEEDS: Record<string, [string, number, ...number[]]> = {
  knock: ['door-knock', -3, 0.35],
  bang: ['door-knock', 0, 0.2],
  push: ['creak', -8, 0.5],
  pull: ['creak', -8, 0.5],
  press: ['clay', -2, 0.42, 1.07],
  gasp: ['gasp', -8, 0.05],
  cheer: ['cloth', -9, 0],
  drink: ['cup-clink', -12, 0.7],
  read: ['paper', -10, 0.1],
};

const CARDS: Record<string, [string, number, number]> = { time: ['tick', -9, 0.1], word: ['scratch', -9, 0], letter: ['paper', -8, 0] };
type Act = ActionSpec & { t: number; side?: string };

export function paintStaging(film: Film, tl: Timeline): Staging {
  const { spec } = film,
    box = film.channel!.box as unknown as PaintBox,
    scenes = new Scenes(box, spec.scenes, tl, film.people as never),
    [W, H] = tl.format === 'short' ? [1080, 1920] : [1920, 1080];
  /** Where we hear a metre of the room: -1 left to 1 right, and how near it is. */
  const hear = (p: ShotPlan, x: number, t: number) => {
    if (scenes.kind(p, t) === 'detail') return { pan: 0, near: 0 };
    const v = scenes.view(p, t, W, H, 0),
      side = ((x - v.x) * v.k) / (W / 2);
    return { pan: clamp(side, -1.2, 1.2) * 0.7, near: clamp(log20(v.k / USUAL), -4, 3) - 9 * clamp(Math.abs(side) - 1) };
  };
  const placeOf = (i: number) => scenes.plans.find(p => p.scene === i)!.place;

  return {
    indoor: i => !!placeOf(i).indoor,
    voice(s, l) {
      const p = scenes.plans[s.index],
        who = p.tracks.find(q => q.id === l.who),
        dead = !!(film.people[l.who]?.look as { ghost?: boolean } | undefined)?.ghost,
        t = clamp(l.start - s.start, 0, s.dur),
        room = p.place.indoor ? 0.13 : 0.05;
      if (!who) return { pan: 0, gain: dead ? 0.8 : 1, send: dead ? 0.42 : l.who === 'narrator' ? 0.03 : 0.2 };
      const h = hear(p, scenes.stands(who, t)[0], t);
      return { pan: h.pan * 0.5, gain: (h.near < -3 ? 0.85 : 1) * (l.spec.whisper ? 0.95 : 1), send: dead ? 0.4 : room };
    },
    cues(s) {
      const p = scenes.plans[s.index],
        out: Cue[] = [],
        send = p.place.indoor ? 0.22 : 0.08,
        floor = p.place.floor ?? 'mud',
        black = s.title?.seconds ?? 0; // while the title is there we hear nothing of the place
      const put = (name: string, t: number, gain: number, x?: number) => {
        if (t < black || t > s.dur) return;
        const h = x === undefined ? { pan: 0, near: 0 } : hear(p, x, t);
        out.push({ name, t, gain: gain + h.near, pan: h.pan, send });
      };
      const seen = (who: string | undefined, t: number) => {
        const tr = p.tracks.find(q => q.id === who);
        return tr && scenes.person(p, tr, t, null).shown > 0.5 ? tr : undefined;
      };
      // ---- feet, the stick, and what falls
      for (const tr of p.tracks)
        for (const q of scenes.steps(p, tr)) {
          if (!seen(tr.id, q.t)) continue;
          const little = tr.look.age === 'child' ? -4 : tr.look.ghost ? -2 : 0,
            uneven = (hashStr(`${tr.id}${q.t.toFixed(2)}`) % 5) * 0.6;
          if (q.what === 'foot') put(`step-${floor}`, q.t, -9 + little + uneven + (q.run ? 2.5 : 0), q.x);
          else {
            put('step-wood', q.t, -10, q.x);
            put('ghungroo', q.t + 0.01, -21, q.x);
          }
        }
      for (const f of scenes.landings(p))
        for (const [name, gain, later] of FALLS[f.name] ?? [['cloth', -9, 0]]) put(name, f.t + later, gain, f.x);
      // ---- a hand that touches, takes or gives something
      for (const tr of p.tracks) for (const r of tr.reaches) if (r.sound && seen(tr.id, r.on)) put(r.sound[0], r.on, r.sound[1], scenes.stands(tr, r.on)[0]);
      // ---- the work of the potter: strokes of the brush, the bowl with paint, the wheel
      for (const tr of p.tracks) {
        const beat = 0.05,
          x = scenes.stands(tr, 0)[0],
          often = (every: number, since: number) => Math.floor(since / every) > Math.floor((since - beat) / every);
        for (let t = beat; t < s.dur; t += beat) {
          const { act, since } = scenes.doing(tr, t);
          if (since < beat) continue;
          if (act === 'shape' && often(4.2, since)) put('wheel', t, -8, x);
          if (act === 'paint' && often(1.21, since) && dips(since) < 0.1) put('pencil', t, -24, x);
          if (act === 'paint' && dips(since) >= 0.9 && dips(since - beat) < 0.9) put('cup-clink', t, -20, x - 0.3);
        }
      }
      // ---- what is written in the script
      for (const a of s.actions as Act[]) {
        const tr = p.tracks.find(q => q.id === a.who),
          x = tr ? scenes.stands(tr, a.t)[0] : undefined,
          more = a.gain ?? 0,
          deed = a.do === 'act' ? DEEDS[String(a.value ?? a.name)] : undefined,
          card = CARDS[a.do];
        if (deed) for (const later of deed.slice(2) as number[]) put(deed[0], a.t + later, deed[1] + more, x);
        else if (a.do === 'sfx') {
          const spot = typeof a.to === 'string' ? p.place.spots[a.to]?.x : undefined;
          put(String(a.name), a.t, more - 4, spot ?? x);
        } else if (a.do === 'lightning') put('thunder', a.t + 0.55, (p.place.indoor ? -8 : -3) + more);
        else if (a.do === 'run') put('whoosh', a.t, -14 + more, x);
        else if (['sit', 'stand', 'hold'].includes(a.do)) put('cloth', a.t, -9 + more, x);
        else if (a.do === 'lights' && a.value === 'off') put('blow', a.t, -10 + more, x);
        else if (a.do === 'lights' && a.value === 'on') put('match', a.t, -10 + more, x);
        else if (a.do === 'door') put(Number(a.value ?? 1) > 0.5 ? 'door-open' : 'door-close', a.t, -6 + more);
        if (card)
          out.push({
            name: card[0],
            t: a.t + card[2],
            gain: card[1] + more,
            pan: a.side === 'left' ? -0.25 : a.side === 'right' ? 0.25 : 0,
            send: 0.12,
          });
      }
      // ---- fear can be heard: short breath in a near picture while nobody speaks
      if (scenes.kind(p, 0) === 'face') {
        const tr = p.tracks.find(q => q.id === p.cams[0].spec.look),
          speaks = (t: number) => s.lines.some(l => s.start + t > l.start - 0.9 && s.start + t < l.end);
        if (tr && !tr.look.ghost)
          for (let t = 0.35; t < s.dur - 0.5; t += 1.15)
            if (!speaks(t) && ['scared', 'shock'].includes(scenes.person(p, tr, t, null).face.mood)) put('breath', t, -9);
      }
      // ---- things of the place that make a small noise again and again
      if (spec.scenes[s.scene].ambience !== false)
        for (const n of p.place.noises ?? [])
          for (let T = Math.ceil(s.start / n.every) * n.every; T < s.start + s.dur; T += n.every) put(n.name, T - s.start, n.gain, n.at);
      if (s.title)
        for (const [name, t, gain, pan] of [
          ['match', 0.02, -6, -0.45],
          ['blow', Math.max(0.4, black - 0.55), -7, 0.25],
        ] as [string, number, number, number][])
          out.push({ name, t, gain, pan, send: 0.2 });
      return out;
    },
    background(i) {
      const sc = spec.scenes[i],
        place = placeOf(i);
      if (sc.ambience === false) return [];
      type Bed = { name: string; gain?: number; outside?: boolean };
      const list: Bed[] = (sc.ambience ?? place.sounds ?? []).map(q => (typeof q === 'string' ? { name: q } : (q as Bed))),
        w = sc.place.weather,
        wet = w === 'storm' ? 'rain-heavy' : w === 'rain' ? 'rain' : null;
      if (!sc.ambience) {
        if (wet) list.push({ name: wet, outside: true });
        if (place.indoor) list.push({ name: 'room' });
      }
      // what is outside of a house comes in low and dull
      return list
        .filter(q => AMBIENCE[q.name])
        .map((q): Background => {
          const far = !!place.indoor && !!q.outside,
            level = { gain: Math.pow(10, ((q.gain ?? 0) - (far ? 7 : 0)) / 20), muffle: far ? 0.8 : 0 };
          return { name: q.name, level: () => level };
        });
    },
    life: i => (spec.scenes[i].ambience === false ? [] : (placeOf(i).life ?? [])),
  };
}
