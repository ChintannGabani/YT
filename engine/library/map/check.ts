// Checks a film in the "map" drawing before anything is made: names, ways, what the camera can see, and if the case is honest (every clue before the answer, nobody at two places at once).
import type { Film } from '../../src/film.ts';
import type { ActionSpec, Timeline } from '../../src/types.ts';
import { didYouMean } from '../../src/util.ts';
import { COMIC } from '../paint/people.ts';
import type { Look as Near } from '../paint/pen.ts';
import { ACTS, type Look } from './dolls.ts';
import { FACE_NAMES } from '../paint/comic/faces.ts';
import { nearLook } from './near-look.ts';
import { flat } from './iso.ts';
import { minutes } from './hud.ts';
import { CAMERA_MOVES, SIZES, Scenes, type Act } from './scene.ts';
import { World, pathLength } from './world.ts';

type Say = (where: string, text: string) => void;
export const MOODS = ['calm', 'happy', 'laugh', 'sad', 'worried', 'angry', 'shock', 'sly', 'cry', 'sleep'];
/** Every action of the map drawing with one line of help. The first list needs "who". */
export const PERSON_ACTIONS: Record<string, string> = {
  walk: 'goes to a spot, room, person or [x, y]: "to", "via": [..], "speed" (without it a quiet walk: 1.18 to 1.45 metres in a second), "face". Doors on the way open by themselves', run: 'the same, fast', jump: 'is at another place at once (only with a cut or in the dark)', turn: 'turns to a spot, person, n e s w or "viewer"', look: 'turns only the head', act: '"value": one of the acts, "dur" seconds, "name": thing in the hand', mood: '"value": one of the moods', hold: '"value": thing in the hand, or "none"', sit: 'on the nearest seat, or "value": "floor"', stand: 'stands up',
};
export const MAP_ACTIONS: Record<string, string> = {
  show: 'a person ("who") or the crowd comes into the picture', hide: 'a person ("who") or the crowd ("in": area) goes away', door: '"to": door, "value": open or closed', lights: '"to": lamp group or "all", "value": on, off, low, flicker or 0 to 1', crowd: '"value": act of the crowd (clap, dance, shock ...), "in": area, "mood"', rise: 'the paper plan becomes the model',
  trail: 'dotted way: "who" (their walk) or "from" and "to"; "color"', thread: 'red thread between two points: "from", "to"', arrow: 'arrow: "from", "to"', pin: 'pin with "text"', marker: 'yellow number card: "value": number', circle: 'red pencil ring', cross: 'red cross', flag: 'flag with "text"; on a room it takes the name of the room', spot: 'round light on a place', steps: 'foot marks', ripple: 'rings that run out (a sound)', question: 'a big question mark', tag: 'name of a person', bubble: 'speech bubble with a few words', clear: 'takes marks away: "value": kind, id or "all"',
  clue: 'card with a big picture: "icon", "text", "sub", "side"', suspect: 'card of a person: "who", "text", "sub"', clock: 'clock: "from", "to" ("21:40")', word: 'big words: "text", "sub", "style": strip or stamp', timeline: 'line of times: "items": [["21:40","text"], ..]', list: 'list on paper: "text", "items"', lineup: 'row of people: "items": [person, ..]', photo: 'photo: "icon" or "who", "text"', file: 'title of a chapter: "text", "sub", "value": stamp',
  camera: 'moves the camera inside the shot: "to", "size", "dur"', rewind: 'time runs back', freeze: 'everything stands still', shake: 'the table shakes', flash: 'camera flash', dim: 'the picture gets darker', grade: 'other colours: "value": memory, cold, red', lightning: 'lightning and thunder', sfx: '"name": a sound', music: '"value": on or off',
};
const NEEDS_TO = new Set(['walk', 'run', 'jump', 'door', 'thread', 'arrow']), KEYS = {
  scene: ['id', 'title', 'place', 'mood', 'look', 'ambience', 'music', 'shots', 'actors', 'crowd', 'lights', 'doors', 'locked'], shot: ['id', 'seconds', 'lead', 'hold', 'camera', 'actors', 'lines', 'actions', 'transition', 'captions', 'note', 'beat', 'crowd'], camera: ['at', 'size', 'move', 'amount', 'roll'], actor: ['who', 'at', 'face', 'sit', 'z', 'act', 'mood', 'hold', 'hidden', 'ghost'],
  action: ['at', 'who', 'do', 'to', 'from', 'via', 'dur', 'speed', 'face', 'value', 'name', 'text', 'sub', 'icon', 'side', 'style', 'color', 'items', 'keep', 'act', 'mood', 'in', 'size', 'roll', 'gain', 'id', 'kind', 'prop', 'places'], place: ['type', 'time', 'air', 'weather'],
};

export function checkMap(film: Film, tl: Timeline | null, err: Say, warn: Say) {
  const { spec } = film, ch = film.channel; if (!ch) { err('film', 'The "map" drawing needs a channel: write "channel" in film.json.'); return; } const box = ch.box;
  const known = (w: string, what: string, v: unknown, list: string[]) => { if (v !== undefined && v !== null && !list.includes(String(v))) err(w, `${what} "${v}" does not exist.${didYouMean(String(v), list)} Choices: ${list.join(', ')}`); }, keys = (w: string, o: object, kind: keyof typeof KEYS) => { for (const k of Object.keys(o)) if (!KEYS[kind].includes(k) && !k.startsWith('_')) err(w, `"${k}" is not a known setting here.${didYouMean(k, KEYS[kind])}`); };
  if (ch.people === 'comic')
    for (const [id, q] of Object.entries(film.people)) {
      const l = { ...nearLook(q.look as unknown as Look), ...(q as unknown as { paint?: { look?: Partial<Near> } }).paint?.look }, gold = ['saree', 'lehenga'].includes(l.outfit ?? ''); // their chain is always drawn
      known(`cast "${id}"`, 'Face', l.face, FACE_NAMES);
      const lost = (l.wears ?? []).filter(x => !COMIC.drawn.includes(x) && !(gold && ['jewels', 'necklace'].includes(x)));
      if (lost.length) warn(`cast "${id}"`, `Nobody will see "${lost.join('", "')}": it is not drawn for these people yet. Draw it in library/paint/comic/clothes.ts first, or leave it out. The story must not need it.`);
    }
  const cast = Object.keys(film.people), all = [...Object.keys(PERSON_ACTIONS), ...Object.keys(MAP_ACTIONS)];
  for (const sc of spec.scenes) {
    const sw = `scene "${sc.id}"`; keys(sw, sc, 'scene'); keys(`${sw} › place`, sc.place, 'place'); known(sw, 'Place', sc.place.type, Object.keys(box.places)); known(sw, 'Time', sc.place.time, ['night', 'evening', 'dusk', 'day', 'morning', 'dawn']);
    for (const a of sc.actors ?? []) { const w = `${sw} › actor "${a.who}"`; keys(w, a, 'actor'); known(w, 'Person', a.who, cast); known(w, 'Act', a.act, Object.keys(ACTS)); known(w, 'Mood', a.mood, MOODS); }
    for (const sh of sc.shots) {
      const w = `${sw} › shot "${sh.id}"`; keys(w, sh, 'shot'); const cam = (sh.camera ?? {}) as Record<string, unknown>; keys(`${w} › camera`, cam, 'camera'); known(w, 'Camera move', cam.move, CAMERA_MOVES); if (typeof cam.size === 'string') known(w, 'Camera size', cam.size, SIZES);
      for (const a of (sh.actors ?? []) as unknown as { who: string; act?: string; mood?: string }[]) { keys(`${w} › actor "${a.who}"`, a, 'actor'); known(w, 'Person', a.who, cast); known(w, 'Act', a.act, Object.keys(ACTS)); known(w, 'Mood', a.mood, MOODS); }
      for (const l of sh.lines ?? []) { if (l.mood) known(`${w} › line "${l.id}"`, 'Mood', l.mood, MOODS); if (l.gesture) known(`${w} › line "${l.id}"`, 'Gesture', l.gesture, Object.keys(ACTS)); }
      (sh.actions ?? []).forEach((q: ActionSpec, i) => {
        const a = q as unknown as Act, aw = `${w} › action ${i + 1} (${a.do})`; keys(aw, a, 'action'); if (!all.includes(a.do)) { err(aw, `Unknown action.${didYouMean(a.do, all)} See: studio show actions --channel ${ch.id}`); return; } if (q.at === undefined) err(aw, 'The action needs "at" (when it happens).');
        if (PERSON_ACTIONS[a.do] && !a.who) err(aw, 'Say who does it: "who".'); if (a.who) known(aw, 'Person', a.who, cast); if (NEEDS_TO.has(a.do) && a.to === undefined) err(aw, 'The action needs "to".'); if (a.do === 'act') known(aw, 'Act', a.value, Object.keys(ACTS)); if (a.do === 'mood') known(aw, 'Mood', a.value ?? a.name, MOODS);
        if ((a.do === 'clue' || a.do === 'photo') && a.icon) known(aw, 'Clue picture', a.icon, [...Object.keys(box.clues), ...Object.keys(box.pieces)]); if (a.do === 'clue' && !a.text) err(aw, 'A clue card needs a "text".'); if (a.do === 'clock' && !a.to && !a.from) err(aw, 'The clock needs "to": "21:42" (and "from").'); if (['word', 'list', 'file'].includes(a.do) && !a.text) err(aw, 'This needs a "text".');
        if (typeof a.text === 'string' && a.text.length > 46 && ['clue', 'word', 'tag', 'pin', 'flag', 'bubble'].includes(a.do)) err(aw, 'The text is too long to read. Use at most 46 letters.');
      });
    }
  }
  if (tl) { const bad = new Set<string>(); try { const s = new Scenes(box, spec.scenes, tl, film.people, (shot, text) => { if (!bad.has(text)) { bad.add(text); err(`shot "${shot}"`, text.replace(/^Shot "[^"]*": /, '')); } }); if (!bad.size) seen(film, tl, s, warn); } catch (e) { err('map', (e as Error).message); } }
  caseLogic(film, err, warn);
}

/** Does the viewer see what the shot is about? */
function seen(film: Film, tl: Timeline, s: Scenes, warn: Say) {
  let same = 0, last = '';
  for (const p of s.plans) {
    const w = `shot "${p.shot.id}"`, D = p.shot.dur, H = tl.format === 'short' ? 16 / 9 : 9 / 16, inside = (x: number, y: number, z: number, t: number, edge = 0.46) => { const c = s.camera(p, t), [u, v] = flat(x, y, z); return Math.abs(u - c.x) < c.w * edge && v - c.y < c.w * H * (edge - 0.02) && v - c.y > -c.w * H * edge; };
    for (const l of p.shot.lines) { const q = p.people.find(z => z.id === l.who); if (!q) continue; const t = (l.start + l.end) / 2 - p.shot.start, a = s.at(q, t), c = s.camera(p, t); if (!inside(a.x, a.y, a.z + 1, t)) warn(w, `${q.name} speaks but is outside of the picture. Point the camera at "${l.who}".`); else if (c.w > (tl.format === 'short' ? 7 : 11.5)) warn(w, `${q.name} speaks but is very small. Use the size "group" or "person".`); }
    for (const m of p.marks) if (m.t0 >= 0 && m.t0 < D && m.at) { const t = Math.min(D - 0.05, m.t0 + 0.6); if (!inside(m.at[0], m.at[1], m.z ?? 0, t)) warn(w, `The ${m.kind} at ${m.t0.toFixed(1)} s is outside of the picture.`); }
    for (const q of p.people) for (const m of q.moves) if (m.len > 0.5 && m.t0 >= 0 && m.t0 < D) { if (m.t1 > D + 0.4) warn(w, `${q.name} still walks when the shot ends (${(m.t1 - D).toFixed(1)} s too long). Make the shot longer, the way shorter, or "speed" higher.`); const t = Math.min(D, (m.t0 + m.t1) / 2), a = s.at(q, t); if ((q.start.vis || q.vis.length) && !inside(a.x, a.y, a.z, t, 0.5)) warn(w, `${q.name} walks outside of the picture.`); }
    for (const h of p.huds) { if (h.t1 > D + 0.15) warn(w, `The ${h.kind} card is cut off: it needs ${(h.t1 - h.t0).toFixed(1)} s, the shot ends ${(h.t1 - D).toFixed(1)} s too early.`); if (p.huds.some(g => g !== h && g.t0 < h.t1 - 0.3 && h.t0 < g.t1 - 0.3 && g.t0 >= h.t0 && (g.a.side ?? 'right') === (h.a.side ?? 'right') && g.kind !== 'clock' && h.kind !== 'clock')) warn(w, `Two cards lie on each other (${h.kind}). Give one "side": "left", or show them one after the other.`); }
    if (D > 11 && !p.people.some(q => q.moves.length) && p.marks.filter(m => m.t0 > 0).length + p.huds.length + p.cams.length < 3) warn(w, `${D.toFixed(0)} seconds with little to see. Add a mark, a card, a camera move or a cut.`);
    const spec = JSON.stringify([p.shot.spec.camera?.['at' as never], p.shot.spec.camera?.['size' as never]]); same = spec === last ? same + 1 : 0; last = spec; if (same === 2) warn(w, 'Three shots with the same camera one after the other. Go nearer, go away, or look at another place.');
  }
}

/** The case must be fair: the way a person takes needs time, and the viewer gets every clue before the answer. */
function caseLogic(film: Film, err: Say, warn: Say) {
  const q = film.spec.case; if (!q) { if (film.spec.scenes.flatMap(s => s.shots).length > 14) warn('case', 'Write the "case" block (question, answer, solution, people with times, clues). Then the check can prove that the story is possible.'); return; }
  const shots = film.spec.scenes.flatMap(s => s.shots.map(x => x.id)), end = shots.indexOf(q.solution); if (end < 0) err('case', `"solution" must be the id of the shot where the answer is told.${didYouMean(q.solution, shots)}`);
  if ((q.clues ?? []).length < 3) warn('case', 'A fair case needs at least three clues before the answer.');
  for (const c of q.clues ?? []) { const i = shots.indexOf(c.shot); if (i < 0) err('case', `Clue "${c.id}": shot "${c.shot}" does not exist.${didYouMean(c.shot, shots)}`); else if (end >= 0 && i >= end) err('case', `Clue "${c.id}" is shown after the answer. The viewer cannot solve it.`); }
  const id = q.place ?? film.spec.scenes[0].place.type, def = film.channel!.box.places[id]; if (!def) { err('case', `Place "${id}" does not exist.`); return; }
  const world = new World(def, film.channel!.box.pieces, film.channel!.box.walls, 'check'), way = world.walk(Object.fromEntries(world.doors.map(d => [d.id, 1]))), scale = q.scale ?? 1, speed = q.speed ?? 1.3;
  for (const [who, list] of Object.entries(q.people ?? {})) {
    const rows = list.map(([t, spot, note]) => ({ t: minutes(t), clock: t, spot, note })); const name = film.people[who]?.name ?? who;
    rows.forEach((b, i) => {
      if (!i) return; const a = rows[i - 1]; if (b.t < a.t) { err('case', `${name}: ${b.clock} stands after ${a.clock}. Write the times in order.`); return; } if (JSON.stringify(a.spot) === JSON.stringify(b.spot)) return; let len: number;
      try { const p = way.path(world.spot(a.spot as string).at, world.spot(b.spot as string).at); if (!p) { warn('case', `${name}: there is no way from "${a.spot}" to "${b.spot}" on the model.`); return; } len = pathLength(p) * scale; } catch (e) { err('case', `${name}: ${(e as Error).message}`); return; }
      const need = len / speed, have = (b.t - a.t) * 60 + 45; if (need > have) err('case', `${name} cannot be at "${a.spot}" at ${a.clock} and at "${b.spot}" at ${b.clock}: the way is ${Math.round(len)} m and needs ${Math.round(need)} seconds.`);
    });
  }
}
