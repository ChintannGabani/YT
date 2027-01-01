// Reads a film in the painted look before anything is drawn. It finds wrong names, people who speak outside of the picture,
// lines during which nobody does anything, and moments in which the picture stands still.
import type { Film } from '../../src/film.ts';
import type { ActionSpec, Timeline } from '../../src/types.ts';
import { AMBIENCE, SFX } from '../../src/audio/sfx.ts';
import { didYouMean } from '../../src/util.ts';
import { ACTS, NOT_YET, WALKS } from './acts.ts';
import { POSES, hasPose } from './comic/index.ts';
import { BEARDS, COMIC, HAIR, OUTFITS, PRINTS, WEARS } from './people.ts';
import { MOODS, type Look } from './pen.ts';
import { timesOf, type Touch } from './place.ts';
import { Scenes, type PaintActor, type PaintBox, type PaintCamera, type Person, type ShotPlan, type Track } from './scene.ts';
import { THINGS } from './things.ts';
import { CAMERA_MOVES, SIZES, depthOf, sx, sy } from './view.ts';

type Say = (where: string, text: string) => void;
type Act = ActionSpec & Record<string, unknown> & { t: number };

/** What people can do in the painted look. All of them need "who". */
export const PERSON_ACTIONS: Record<string, string> = {
  walk: 'goes to a spot, a person or [x, z] in metres: "to"; "speed" (metres in a second) or "dur" (seconds); "style": a way of walking',
  run: 'the same, fast',
  turn: 'turns: "to": left, right, viewer, away, a spot, a person or degrees',
  look: 'first the eyes, then the head: "to": a spot, a person, viewer, up, down, left, right, or ahead',
  act: '"value": one of the acts',
  mood: '"value": one of the moods',
  sit: 'sits on a chair or a bench',
  stand: 'stands up',
  hold: '"value": a thing for the hand, or "none". "hand": "left" for the left hand. A doll shows a person: "putla:meera"',
  drop: 'lets go what is in the hands; it falls and lies there in the next shots too. "hand": only this hand, "dur": seconds until its flame is dead (2), "value": "burns" = the flame stays',
};

/** Hands and things. Only the comic people of a map channel can do this. All of them need "who" and "to". */
export const HAND_ACTIONS: Record<string, string> = {
  touch: 'a hand goes to something of the place and comes back: "to": a name of its list "touch" (door, switch). Eyes first, after 0.6 seconds it happens. "dur": so long the hand stays there.',
  take: 'the same, and the thing stays in the hand: "to": a name of "touch" that gives something, or "pocket" with "value": a thing',
  put: 'the same, back again: "to": a name of "touch", or "pocket"',
  give: 'gives what is in the hand to another person: "to": a person who stands 0.7 to 1.3 metres away; both hands meet after 0.6 seconds',
};

/** The place, the camera, the words, the sounds. */
export const PLACE_ACTIONS: Record<string, string> = {
  show: 'a person ("who") or something of the place ("name") is there, "dur"',
  hide: 'the same: is gone',
  move: 'something of the place changes: "name", "value": 0 to 1, "dur"',
  door: 'the same, with the sound of a door',
  lights: '"to": a lamp of the place, or a person who holds one; "value": on, off, low, flicker or a number; "dur"',
  time: 'card with the clock time: "text": "रात 2:13", "sub": the place',
  word: 'big chalk words: "text", "sub", "side": left or right, so that they do not cover a face',
  letter: 'old paper with writing: "text" (new line = \\n), "sub", "side": left, right, center',
  camera: 'another picture inside the shot: "look", "size", "move"',
  shake: 'the picture shakes, "dur"',
  lightning: 'lightning, thunder follows',
  flash: 'only the light of it',
  dim: 'the picture gets darker: "value": 0 to 1, "dur"',
  black: 'black picture for "dur" seconds',
  sfx: '"name": a sound, "to": the spot it comes from, "gain": louder (+) or lower (-)',
  music: '"value": on or off',
};

/** Actions that only the old clay look has. */
const ONLY_CLAY: Record<string, string> = {
  bare: ' Paint that comes off a hand or a face is not built yet in the painted look.',
  become: ' Not built yet in the painted look. Take a second person of the cast with "ghost": true, and change them behind a cut.',
};

const KEYS = {
  scene: ['id', 'title', 'place', 'mood', 'look', 'ambience', 'music', 'shots', 'actors'],
  place: ['type', 'time', 'weather'],
  shot: ['id', 'seconds', 'lead', 'hold', 'camera', 'actors', 'lines', 'actions', 'transition', 'captions', 'note', 'beat'],
  camera: ['look', 'size', 'move', 'amount', 'side', 'profile'],
  actor: ['who', 'at', 'face', 'act', 'mood', 'hold', 'left', 'hidden', 'style'],
  action: [
    'at',
    'who',
    'do',
    'to',
    'dur',
    'speed',
    'value',
    'name',
    'text',
    'sub',
    'side',
    'style',
    'hand',
    'gain',
    'look',
    'size',
    'move',
    'amount',
    'profile',
  ],
};

const WEATHER = ['clear', 'cloudy', 'fog', 'rain', 'storm'],
  LOOKS_AT = ['viewer', 'up', 'down', 'left', 'right', 'ahead'],
  FACES = ['viewer', 'front', 'right', 'left', 'away', 'back', 'front-right', 'front-left', 's', 'n', 'e', 'w'];
/** Acts that go on and on: as long as somebody does this, the picture lives. */
export const BUSY = [
  'talk',
  'tell',
  'argue',
  'look',
  'afraid',
  'cry',
  'comfort',
  'sit-talk',
  'floor-talk',
  'wave',
  'come',
  'bang',
  'shiver',
  'eat',
  'drink',
  'stir',
  'write',
  'belly',
  'cheer',
  'shape',
  'press',
  'paint',
  'wait',
];

export function checkPaint(film: Film, tl: Timeline | null, err: Say, warn: Say) {
  const { spec } = film,
    ch = film.channel;
  if (!ch) {
    err('film', 'This drawing needs a channel: write "channel" in film.json.');
    return;
  }
  const box = ch.box as unknown as PaintBox,
    cast = Object.keys(film.people),
    comic = Object.values(film.people as unknown as Record<string, Person>).some(q => q.look.comic);
  const known = (w: string, what: string, v: unknown, list: readonly string[]) => {
    if (v !== undefined && v !== null && !list.includes(String(v)))
      err(w, `${what} "${v}" does not exist.${didYouMean(String(v), [...list])} Choices: ${list.join(', ')}`);
  };
  const keys = (w: string, o: object, kind: keyof typeof KEYS) => {
    for (const k of Object.keys(o))
      if (!KEYS[kind].includes(k) && !k.startsWith('_')) err(w, `"${k}" is not a known setting here.${didYouMean(k, KEYS[kind])}`);
  };
  const act = (w: string, v: unknown) => {
    if (v !== undefined && !ACTS[String(v)] && !(comic && POSES[String(v)]))
      err(
        w,
        `Act "${v}" does not exist in the painted look.${NOT_YET[String(v)] ? ` Take "${NOT_YET[String(v)]}".` : didYouMean(String(v), Object.keys(ACTS))} Choices: ${Object.keys(ACTS).join(', ')}`,
      );
    else if (comic && v !== undefined && !hasPose(String(v)))
      warn(w, `The people of this channel have no pose for the act "${v}": they only stand. Take one of: ${Object.keys(POSES).join(', ')}.`);
  };
  const thing = (w: string, v: unknown) => {
    if (v === undefined || v === null || v === 'none' || v === false) return;
    const [name, doll] = String(v).split(':');
    known(w, 'Thing for a hand', name, Object.keys(THINGS));
    if (name === 'putla') {
      if (!doll) err(w, 'Say who the doll shows, for example "putla:meera".');
      else known(w, 'Person of the doll', doll, Object.keys(box.people));
    }
  };
  const actor = (w: string, a: PaintActor, spots: string[]) => {
    keys(w, a, 'actor');
    known(w, 'Person', a.who, cast);
    act(w, a.act);
    known(w, 'Mood', a.mood, MOODS);
    known(w, 'Way of walking', a.style, Object.keys(WALKS));
    thing(w, a.hold);
    thing(w, a.left);
    if (typeof a.at === 'string') known(w, 'Spot', a.at, [...spots, ...cast]);
    if (typeof a.face === 'string') known(w, 'Direction', a.face, [...FACES, ...spots, ...cast]);
  };
  for (const [id, p] of Object.entries(film.people as unknown as Record<string, Person>)) {
    const l: Look = p.look,
      w = `cast "${id}"`;
    known(w, 'Outfit', l.outfit, l.comic ? COMIC.outfits : OUTFITS);
    known(w, 'Build', l.build, ['thin', 'normal', 'big']);
    known(w, 'Age', l.age, ['child', 'young', 'adult', 'old']);
    known(w, 'Hair', l.hair, l.comic ? COMIC.hair : HAIR);
    known(w, 'Beard', l.beard, BEARDS);
    known(w, 'Print', l.print, PRINTS);
    for (const x of l.wears ?? []) known(w, 'Worn thing', x, l.comic ? COMIC.wears : WEARS);
    for (const c of [l.skin, l.hairColor, ...(l.colors ?? [])])
      if (c !== undefined && !/^#[0-9a-f]{6}$/i.test(c)) err(w, `Colour "${c}" must look like #c0504d.`);
  }
  for (const sc of spec.scenes) {
    const sw = `scene "${sc.id}"`;
    keys(sw, sc, 'scene');
    keys(`${sw} › place`, sc.place, 'place');
    const place = box.paint[sc.place.type];
    if (!place) {
      err(
        sw,
        `There is no painted place "${sc.place.type}".${didYouMean(sc.place.type, Object.keys(box.paint))} Painted until now: ${Object.keys(box.paint).join(', ')}. A new place must be painted first: see references/look-and-drawing.md of the channel.`,
      );
      continue;
    }
    const spots = Object.keys(place.spots),
      names = [...Object.keys(place.things ?? {}), ...(place.lamps ?? []).map(l => l.id)],
      looks = [...cast, ...spots, ...Object.keys(place.details ?? {})];
    if (sc.place.time !== undefined && !timesOf(place).includes(String(sc.place.time)))
      err(sw, `"${sc.place.type}" is not painted for "${sc.place.time}" yet. It has: ${timesOf(place).join(', ')}.`);
    known(sw, 'Weather', sc.place.weather, WEATHER);
    for (const q of [...(place.sounds ?? []), ...(place.noises ?? [])]) {
      const n = typeof q === 'string' ? q : q.name;
      if (!AMBIENCE[n] && !SFX[n]) err(`place "${sc.place.type}"`, `There is no sound "${n}".`);
    }
    for (const a of (sc.actors ?? []) as unknown as PaintActor[]) actor(`${sw} › actor "${a.who}"`, a, spots);
    const camera = (w: string, c: PaintCamera) => {
      known(w, 'Camera move', c.move, Object.keys(CAMERA_MOVES));
      if (typeof c.size === 'string') known(w, 'Camera size', c.size, Object.keys(SIZES));
      known(w, 'Camera side', c.side, ['left', 'right']);
      for (const q of typeof c.look === 'string' ? [c.look] : Array.isArray(c.look) ? c.look.filter(x => typeof x === 'string') : [])
        known(w, 'Camera look', q, looks);
    };
    for (const sh of sc.shots ?? []) {
      const w = `${sw} › shot "${sh.id}"`,
        c = (sh.camera ?? {}) as unknown as PaintCamera;
      keys(w, sh, 'shot');
      keys(`${w} › camera`, c, 'camera');
      camera(w, c);
      for (const a of (sh.actors ?? []) as unknown as PaintActor[]) actor(`${w} › actor "${a.who}"`, a, spots);
      for (const l of sh.lines ?? []) {
        known(`${w} › line "${l.id}"`, 'Mood', l.mood, MOODS);
        act(`${w} › line "${l.id}"`, l.gesture);
      }
      (sh.actions ?? []).forEach((q, i) => action(`${w} › action ${i + 1} (${q.do})`, q as Act, { spots, names, camera, touch: place.touch ?? {} }));
    }
  }
  function action(w: string, a: Act, o: { spots: string[]; names: string[]; touch: Record<string, Touch>; camera(w: string, c: PaintCamera): void }) {
    keys(w, a, 'action');
    const all = [...Object.keys(PERSON_ACTIONS), ...Object.keys(HAND_ACTIONS), ...Object.keys(PLACE_ACTIONS)],
      to = a.to as unknown;
    if (!all.includes(a.do)) {
      err(w, `Unknown action.${ONLY_CLAY[a.do] ?? didYouMean(a.do, all)} See: studio show actions --channel ${ch!.id}`);
      return;
    }
    if (a.at === undefined) err(w, 'The action needs "at" (when it happens).');
    if (a.who) known(w, 'Person', a.who, cast);
    const ofPlace = !a.who && ['turn', 'show', 'hide', 'move', 'door'].includes(a.do);
    if ((PERSON_ACTIONS[a.do] || HAND_ACTIONS[a.do]) && !a.who && !ofPlace) err(w, 'Say who does it: "who".');
    if (ofPlace) {
      if (!a.name) err(w, `Say what: "name". This place has: ${o.names.join(', ') || 'nothing that changes'}.`);
      else known(w, 'Thing of the place', a.name, o.names);
    }
    if (a.do === 'walk' || a.do === 'run') {
      if (to === undefined) err(w, 'The action needs "to".');
      if (typeof to === 'string') known(w, 'Spot', to, [...o.spots, ...cast]);
      known(w, 'Way of walking', a.style, Object.keys(WALKS));
    }
    if (a.do === 'turn' && a.who && typeof to === 'string') known(w, 'Direction', to, [...FACES, ...o.spots, ...cast]);
    if (a.do === 'look' && typeof to === 'string') known(w, 'Look', to, [...LOOKS_AT, ...o.spots, ...cast]);
    if (a.do === 'act') {
      if (a.value === undefined && a.name === undefined) err(w, 'Say what: "value": one of the acts.');
      act(w, a.value ?? a.name);
    }
    if (a.do === 'mood') known(w, 'Mood', a.value ?? a.name ?? '(none)', MOODS);
    if (a.do === 'hold') {
      if (a.value === undefined) err(w, 'Say what: "value": a thing for the hand, or "none".');
      thing(w, a.value);
    }
    if (['hold', 'drop'].includes(a.do)) known(w, 'Hand', a.hand, ['left', 'right']);
    if (a.do === 'lights') {
      const lamp = to ?? a.name ?? a.who;
      if (lamp === undefined) err(w, 'Say which lamp: "to".');
      else known(w, 'Lamp', lamp, [...o.names, ...cast, ...Object.keys(THINGS).filter(n => THINGS[n].light)]);
    }
    if (HAND_ACTIONS[a.do]) {
      if (!comic) err(w, `Only the comic people of a map channel can do "${a.do}" until now.`);
      else if (to === undefined) err(w, 'The action needs "to".');
      else if (a.do === 'give') known(w, 'Person', to, cast);
      else known(w, 'Thing to touch', to, [...Object.keys(o.touch), ...(a.do === 'touch' ? [] : ['pocket'])]);
      if (a.do === 'take') thing(w, a.value);
      if (a.do === 'take' && to !== 'pocket' && o.touch[String(to)] && !o.touch[String(to)].gives) err(w, `One cannot take "${to}" away. Write "touch".`);
    }
    if (a.do === 'camera') o.camera(w, a as unknown as PaintCamera);
    if (['time', 'word', 'letter'].includes(a.do)) {
      const most = a.do === 'letter' ? 190 : a.do === 'word' ? 34 : 24,
        text = String(a.text ?? '');
      if (!text) err(w, 'This needs a "text".');
      else if (text.length > most) err(w, `The text is too long to read (${text.length} letters). Use at most ${most}.`);
    }
  }
  if (!tl) return;
  let scenes: Scenes;
  try {
    scenes = new Scenes(box, spec.scenes, tl, film.people as never);
  } catch (e) {
    err('painted look', (e as Error).message);
    return;
  }

  inPicture(scenes, tl, warn);
  alive(scenes, warn);
  fright(scenes, tl, warn);
}

/** Does the viewer see what the shot is about? */
function inPicture(s: Scenes, tl: Timeline, warn: Say) {
  const [W, H] = tl.format === 'short' ? [1080, 1920] : [1920, 1080];
  let last = '';
  for (const p of s.plans) {
    const w = `shot "${p.shot.id}"`,
      D = p.shot.dur,
      visible = (tr: Track, t: number) => s.person(p, tr, t, null).shown > 0.5;
    /** Where a head is: 0 to 1 from left to right and from above to below. */
    const head = (tr: Track, t: number) => {
      const a = s.person(p, tr, t, null),
        v = s.view(p, t, W, H, 0),
        d = depthOf(a.z);
      return { x: sx(v, a.x + a.body.Head[0], d) / W, y: sy(v, a.body.Head[1], d) / H };
    };
    const outside = (tr: Track, t: number) => {
      if (s.kind(p, t) !== 'stage') return false;
      const h = head(tr, t);
      return h.x < 0.01 || h.x > 0.99 || h.y < -0.02 || h.y > 1;
    };
    for (const l of p.shot.lines) {
      const tr = p.tracks.find(q => q.id === l.who),
        t = Math.min(D, Math.max(0, (l.start + l.end) / 2 - p.shot.start));
      if (tr && visible(tr, t) && outside(tr, t))
        warn(w, `"${l.who}" speaks, but the face is outside of the picture. Look at "${l.who}", or take a wider size.`);
    }
    const told = new Set<string>();
    for (const a of p.shot.actions as unknown as Act[]) {
      const tr = p.tracks.find(q => q.id === a.who),
        t = Math.min(D, a.t + 0.4);
      if (!tr || !['act', 'mood', 'look', 'hold', 'turn', 'touch', 'take', 'put', 'give'].includes(a.do) || told.has(tr.id) || a.t > D || !visible(tr, t)) continue;
      const { spec } = s.camera(p, t),
        kind = s.kind(p, t),
        hidden = kind === 'stage' ? outside(tr, t) : kind === 'face' ? !(tr.look.comic && s.metres(spec, p.place) > 1) && ![spec.look].flat().includes(tr.id) : !tr.look.ghost;
      if (hidden) {
        told.add(tr.id);
        warn(
          w,
          `"${tr.id}" does "${a.do}" at ${a.t.toFixed(1)} s, but this picture does not show "${tr.id}". Change the camera, or do it in another shot.`,
        );
      }
    }
    for (const c of p.cams) {
      const tr = typeof c.spec.look === 'string' ? p.tracks.find(q => q.id === c.spec.look) : undefined,
        t = Math.min(D, c.t + 0.6);
      if (tr && !visible(tr, t) && !visible(tr, D * 0.9)) warn(w, `The camera looks at "${tr.id}", who is not there.`);
    }
    // a hand must get there, and a thing of the wall must be next to the person
    for (const tr of p.tracks)
      for (const r of tr.reaches) {
        if (r.on > D) {
          warn(w, `"${tr.id}" does "${r.what}" too late: the hand is there only at ${r.on.toFixed(1)} s, after the shot.`);
          continue;
        }
        const far = s.misses(p, tr, r);
        if (far > 0.05) warn(w, `The hand of "${tr.id}" does not reach ${r.what === 'give' || r.what === 'get' ? 'the other hand' : `"${r.name}"`}: ${Math.round(far * 100)} cm are missing. Stand nearer${r.what === 'give' || r.what === 'get' ? ' together' : ' (the places have spots for it)'}.`);
      }
    const there = p.tracks.filter(q => visible(q, D / 2));
    for (let i = 0; i < there.length; i++)
      for (let j = 0; j < i; j++) {
        const [x, z] = s.stands(there[i], D / 2),
          [X, Z] = s.stands(there[j], D / 2);
        if (Math.abs(x - X) < 0.28 && Math.abs(z - Z) < 0.28) warn(w, `"${there[i].id}" and "${there[j].id}" stand inside each other.`);
      }
    for (const c of p.cards)
      if (c.t1 > D + 0.15)
        warn(
          w,
          `The ${c.kind} card is cut off: it needs ${(c.t1 - c.t0).toFixed(1)} s, but the shot ends ${(c.t1 - D).toFixed(1)} s too early.`,
        );
    const c = p.cams[0].spec,
      now = JSON.stringify([p.scene, c.look, c.size, c.side]);
    if (now === last) warn(w, 'The same camera as in the shot before: the cut jumps. Change the size or look at something else.');
    last = JSON.stringify([
      p.scene,
      p.cams[p.cams.length - 1].spec.look,
      p.cams[p.cams.length - 1].spec.size,
      p.cams[p.cams.length - 1].spec.side,
    ]);
  }
}

/** From when to when something moves in a shot. "deed" = a person does something or the place changes; words and the camera alone are no deed. */
interface Life {
  from: number;
  to: number;
  deed: boolean;
}

export function lifeOf(s: Scenes, p: ShotPlan): Life[] {
  const D = p.shot.dur,
    out: Life[] = [],
    put = (from: number, long: number, deed = true) => {
      if (from < D && from + long > 0) out.push({ from: Math.max(0, from), to: Math.min(D, from + long), deed });
    };
  for (const tr of p.tracks) {
    for (const w of tr.walks) put(w.t0, w.t1 - w.t0);
    tr.acts.forEach((k, i) => {
      const end = tr.acts[i + 1]?.t ?? D;
      if (BUSY.includes(k.v)) put(Math.max(0, k.t), end - Math.max(0, k.t));
      else if (k.t >= 0) put(k.t, 1.4);
    });
    for (const [keys, long] of [
      [tr.turns, 0.7],
      [tr.moods, 1],
      [tr.looks, 0.9],
      [tr.right, 1],
      [tr.left, 1],
      [tr.shown, 1],
      [tr.lamp, 0.9],
    ] as [{ t: number; dur?: number }[], number][])
      for (const k of keys) if (k.t >= 0) put(k.t, (k.dur ?? 0) + long);
  }
  for (const tr of p.tracks) for (const r of tr.reaches) put(r.t0, r.off - r.t0 + 0.5);
  for (const f of p.fallen) if (f.t >= 0) put(f.t, 2);
  for (const keys of Object.values(p.states)) for (const k of keys) if (k.t >= 0) put(k.t, (k.dur ?? 0) + 0.8);
  p.cams.forEach((c, i) => {
    const end = p.cams[i + 1]?.t ?? D,
      near = typeof c.spec.look === 'string' && !!p.place.details?.[c.spec.look];
    if (near) put(c.t, end - c.t);
    else if (['left', 'right', 'follow', 'up', 'down'].includes(c.spec.move ?? '')) put(c.t, end - c.t, false);
    if (i) put(c.t, 1, false);
  });
  for (const c of p.cards) put(c.t0, 1.4, false);
  for (const a of p.fx) if (['shake', 'lightning', 'flash', 'dim', 'black'].includes(a.do)) put(a.t, (a.dur ?? 0) + 0.8, false);
  for (const l of p.shot.lines) if (p.tracks.some(q => q.id === l.who)) put(l.start - p.shot.start, l.end - l.start, false);
  if (p.shot.title) put(0, p.shot.title.seconds);
  if (p.shot.endCard) put(D - p.shot.endCard, p.shot.endCard);
  return out.sort((a, b) => a.from - b.from);
}

/** The longest time of a shot in which nothing new begins. */
export function quietest(life: Life[], dur: number): [number, number] {
  let at = 0,
    best: [number, number] = [0, 0];
  for (const q of [...life, { from: dur, to: dur }]) {
    if (q.from - at > best[1] - best[0]) best = [at, q.from];
    at = Math.max(at, q.to);
  }
  return best;
}

const QUIET = 2;

/** The rule of the painted look: every line has an action, and no picture stands still. */
function alive(s: Scenes, warn: Say) {
  for (const p of s.plans) {
    const w = `shot "${p.shot.id}"`,
      life = lifeOf(s, p),
      [a, b] = quietest(life, p.shot.dur);
    for (const l of p.shot.lines) {
      const from = l.start - p.shot.start - 0.5,
        to = l.end - p.shot.start + 0.5;
      if (!life.some(q => q.deed && q.to > from && q.from < to))
        warn(
          `${w} › line "${l.id}"`,
          `Nobody does anything while we hear "${l.text.slice(0, 40)}${l.text.length > 40 ? '…' : ''}". Write what happens in the picture: a hand, a look, a step, a lamp.`,
        );
    }
    if (b - a > QUIET)
      warn(
        w,
        `The picture stands still from ${a.toFixed(1)} s to ${b.toFixed(1)} s. Let somebody do something there, or make the shot shorter.`,
      );
  }
}

/** Rules of the fright that can be counted. */
function fright(s: Scenes, tl: Timeline, warn: Say) {
  if (s.plans.length < 12) return;
  const sizes = s.plans.map(p => s.metres(p.cams[0].spec, p.place)),
    wide = sizes.filter(m => m > 2.8).length / sizes.length,
    near = s.plans.filter((p, i) => sizes[i] <= 1 || s.kind(p, 0) === 'detail').length / sizes.length;
  if (wide < 0.12) warn('film', 'Almost no wide pictures. Fear needs empty space round a small person: about one shot in five.');
  if (near < 0.2) warn('film', 'Few near pictures. Show faces, hands, feet, a window: about one shot in three.');
  const loud = s.plans.flatMap(p =>
      (p.shot.actions as unknown as Act[]).filter(a => a.do === 'sfx' && ['boom', 'door-slam', 'glass-break'].includes(String(a.name))),
    ).length,
    min = tl.duration / 60;
  if (min > 2 && loud / min > 1.2)
    warn('film', `${loud} loud hits in ${min.toFixed(1)} minutes. A loud sound works once or twice in a film; silence works every time.`);
}
