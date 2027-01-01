// Sample sheets of a painted box: every person, act, mood, thing and place as a picture with its name.
// Look here before a shot is written or something new is made. They are drawn with the same code as the films.
import fs from 'node:fs';
import path from 'node:path';
import { paintedLooks, type Channel } from '../../src/channel.ts';
import type { Ctx } from '../../src/draw.ts';
import { loadFonts } from '../../src/text.ts';
import { ensureDir, hashStr } from '../../src/util.ts';
import { ACTS, WALKS, bendOf, poseOf, sizeOf, type Pose } from './acts.ts';
import { FACE_NAMES } from './comic/faces.ts';
import { POSES, comicBody, drawComic } from './comic/index.ts';
import { sheet, type P2, type V3 } from './kit.ts';
import { loadMove, openBody, stepAt, type Side } from './moves.ts';
import { drawPerson, type Held } from './people.ts';
import { MOODS, type Look, type Mood, type Pen } from './pen.ts';
import { paintingsOf, type PaintPlace } from './place.ts';
import type { PaintBox } from './scene.ts';
import { Stage, type LampNow, type Scene } from './stage.ts';
import { THINGS, drawStool } from './things.ts';
import { EYE, sx, sy, type View } from './view.ts';

const WALL = '#8f8a7d',
  NAME = '#ffb54a';
function label(
  g: Ctx,
  text: string,
  x: number,
  y: number,
  size = 19,
  col = NAME,
  font = 'StudioLatin',
  align: 'center' | 'left' = 'center',
) {
  g.font = `${size}px ${font}, StudioLatin`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.fillText(text, x, y);
}

const STRIP = 30;

/** A sheet with cells. "paint" draws cell i; it cannot leave its cell. The names stand on a dark strip under the pictures. */
function cells(
  file: string,
  title: string,
  names: string[],
  cols: number,
  w: number,
  h: number,
  paint: (g: Ctx, i: number, x: number, y: number) => void,
): string {
  const n = names.length,
    { c, g } = sheet(cols * w, Math.ceil(n / cols) * h + 56);
  g.fillStyle = '#1c1626';
  g.fillRect(0, 0, c.width, c.height);
  label(g, title, c.width / 2, 30, 24);
  for (let i = 0; i < n; i++) {
    const x = (i % cols) * w,
      y = 56 + Math.floor(i / cols) * h;
    g.save();
    g.beginPath();
    g.rect(x + 2, y + 2, w - 4, h - 4);
    g.clip();
    g.fillStyle = WALL;
    g.fillRect(x, y, w, h);
    paint(g, i, x, y);
    g.fillStyle = '#1c1626';
    g.fillRect(x, y + h - STRIP, w, STRIP);
    label(g, names[i], x + w / 2, y + h - STRIP / 2 - 1, 18, '#f6ecd6', 'StudioSans');
    g.restore();
  }

  ensureDir(path.dirname(file));
  fs.writeFileSync(file, c.toBuffer('image/png'));
  return file;
}

interface Show {
  turn?: number;
  mood?: Mood;
  held?: Partial<Record<Side, Held>>;
  /** The middle of the picture is this joint and not the ground. */ near?: 'Head' | Side;
  pose?: Pose;
}

/** One person. (x, y) = the ground under the feet, or the middle of the head in a near picture. k = points for a metre. */
function person(g: Ctx, look: Look, act: string, x: number, y: number, k: number, o: Show = {}) {
  const turn = o.turn ?? 30,
    size = sizeOf(look),
    t = 1.3,
    q = o.pose ?? poseOf(act, { t, T: 5, seed: hashStr(look.name ?? act) % 17, size, turn, look }),
    at = o.near === 'Head' ? q.b.Head : o.near ? q.b[`${o.near}Hand`] : ([0, 0, 0] as V3),
    dir: 1 | -1 = turn >= 0 ? 1 : -1;
  if (!o.near) {
    g.fillStyle = 'rgba(24,20,30,.35)';
    g.beginPath();
    g.ellipse(x, y, 0.32 * k, 0.05 * k, 0, 0, 7);
    g.fill();
  }
  const P = (p: V3): P2 => [x + (p[0] - at[0]) * k, y - (p[1] - at[1]) * k],
    mood = o.mood ?? q.mood ?? (look.ghost ? 'stare' : 'calm');
  const pen: Pen = {
    g,
    P,
    k,
    line: Math.max(1.1, k * 0.0066),
    light: [x + 260, y - (o.near ? 60 : 1.2 * k)],
    b: q.b,
    look,
    face: {
      mood,
      yaw: q.head.yaw ?? 0,
      pitch: q.head.pitch ?? 0,
      tilt: q.head.tilt ?? 0,
      eye: q.eyes ? [q.eyes[0] * dir, q.eyes[1]] : [0.2 * dir, 0],
      lids: 1,
      open: 0,
      round: 0,
    },
    t,
    dir,
    size,
  };
  if (ACTS[act]?.seat && !o.near) drawStool(pen, [0, 0, 0], Math.min(q.b.LeftUpLeg[1], q.b.RightUpLeg[1]) - 0.075 * size);
  drawPerson(pen, {
    hands: { ...q.hands, ...Object.fromEntries(Object.entries(o.held ?? {}).map(([s, h]) => [s, THINGS[h!.name].hand])) },
    held: { Left: o.held?.Left ?? null, Right: o.held?.Right ?? null },
    lag: 0,
  });
}

/** From the front round to the back, over both sides, and with a phone at the ear: [name, pose, angle, angle of the turn]. */
const ROUND: [string, string, number, number?][] = [
  ['front', 'stand', 5],
  ['side', 'stand', 90, 90],
  ['half back', 'stand', 132, 132],
  ['back', 'stand', 180],
  ['left', 'stand', -70, -70],
  ['phone', 'call', 22],
  ['talks', 'explain', -34],
];

/** Everybody of a channel from all sides. Look at it after every new person, dress, hat or hair: does something disappear, stick out or change its side? */
export function drawTurnSamples(ch: Channel): string[] {
  loadFonts();
  const people = Object.entries(paintedLooks(ch.box.people, 'comic')).map(([id, p]) => ({ id, look: p.look as unknown as Look })),
    k = 165;
  return [
    cells(path.join(ch.dir, 'samples', 'near-turns.png'), 'the same people from all sides', people.flatMap(p => ROUND.map(r => `${p.id}: ${r[0]}`)), ROUND.length * 2, 200, 350, (g, i, x, y) => {
      const { look } = people[Math.floor(i / ROUND.length)],
        [, act, turn, round] = ROUND[i % ROUND.length],
        pose = POSES[act],
        size = sizeOf(look),
        dir = turn < 0 ? -1 : 1,
        P = (q: V3): P2 => [x + 100 + q[0] * k, y + 312 - q[1] * k],
        b = comicBody(pose, { look, size, turn, round, T: 1.3, seed: 3, talk: 0 }),
        face = { mood: 'calm' as Mood, yaw: 0, pitch: pose.pitch ?? 0, tilt: pose.tilt ?? 0, eye: [0.2 * dir, 0] as [number, number], lids: 1, open: 0, round: 0 };
      drawComic({ g, P, k, line: 1.1, light: [x + 700, y - 300], b, look, face, t: 1.3, dir, size }, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: act === 'call' ? { name: 'phone' } : null }, lag: 0 });
    }),
  ];
}

/** Faces, large: everybody of the channel, then every face that a new person can get, as a woman and as a man with the same hair and skin. Only the face tells them apart. */
export function drawFaceSamples(ch: Channel): string[] {
  loadFonts();
  const own = Object.entries(paintedLooks(ch.box.people, 'comic')).map(([id, p]) => ({ id: `${id}: ${(p.look as unknown as Look).face ?? '?'}`, look: p.look as unknown as Look })),
    plain = (sex: 'f' | 'm') =>
      FACE_NAMES.map(face => ({
        id: `"face": "${face}"`,
        look: { face, sex, age: 'adult', skin: '#c98d5e', comic: true, outfit: sex === 'f' ? 'saree' : 'kurta', hair: sex === 'f' ? 'bun' : 'short', wears: sex === 'f' ? ['bindi', 'earrings'] : [], colors: sex === 'f' ? ['#2f7a8a', '#f0c14b', '#235f6d'] : ['#d9b25a', '#f1e8d6'] } as Look,
      })),
    gap = (n: number) => Array.from({ length: (FACE_NAMES.length - (n % FACE_NAMES.length)) % FACE_NAMES.length }, () => null),
    all = [...own, ...gap(own.length), ...plain('f'), ...plain('m')],
    k = 480;
  return [
    cells(path.join(ch.dir, 'samples', 'near-faces.png'), 'faces: our people, then all faces', all.map(q => q?.id ?? ''), FACE_NAMES.length, 200, 240, (g, i, x, y) => {
      const q = all[i];
      if (!q) return;
      const size = sizeOf(q.look),
        b = comicBody(POSES.stand, { look: q.look, size, turn: 20, T: 1.3, seed: 3, talk: 0 }),
        high = b.Head[1],
        P = (v: V3): P2 => [x + 96 + v[0] * k, y + 108 - (v[1] - high) * k];
      g.save();
      g.beginPath();
      g.rect(x, y, 200, 214);
      g.clip();
      drawComic({ g, P, k, line: 1.9, light: [x + 700, y - 900], b, look: q.look, face: { mood: 'calm', yaw: 0, pitch: 0, tilt: 0, eye: [0.1, 0], lids: 1, open: 0, round: 0 }, t: 1.3, dir: 1, size }, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 });
      g.restore();
    }),
  ];
}

/** The comic people of a channel (near scenes): every pose, each time another person. */
export function drawComicSamples(ch: Channel): string[] {
  loadFonts();
  const people = Object.entries(paintedLooks(Object.fromEntries(Object.entries(ch.box.people).filter(([, p]) => (p as { paint?: unknown }).paint)), 'comic')).map(
      ([id, p]) => ({ id, look: p.look as unknown as Look }),
    ),
    open = people.filter(p => !p.look.wears?.includes('ghunghat')),
    bride = people.find(p => p.look.wears?.includes('ghunghat')),
    names = Object.keys(POSES),
    k = 215;
  if (!open.length) return [];
  return [
    cells(path.join(ch.dir, 'samples', 'near-poses.png'), 'near scenes: poses  ("act") of the comic people', names, 7, 300, 440, (g, i, x, y) => {
      const act = names[i],
        { look } = act === 'sit' && bride ? bride : act === 'salute' ? (open.find(p => p.look.outfit === 'uniform') ?? open[0]) : open[i % open.length],
        pose = POSES[act],
        size = look.sex === 'f' ? 0.94 : 1,
        t = 1.3,
        P = (q: V3): P2 => [x + 140 + q[0] * k, y + 398 - q[1] * k],
        b = comicBody(pose, { look, size, turn: 34, T: t, seed: 3, talk: 0, seat: 0.46 });
      g.fillStyle = 'rgba(24,20,30,.35)';
      g.beginPath();
      g.ellipse(x + 140, y + 398, 0.32 * k, 0.05 * k, 0, 0, 7);
      g.fill();
      const face = { mood: pose.mood ?? 'calm', yaw: 0, pitch: pose.pitch ?? 0, tilt: pose.tilt ?? 0, eye: [0.2, 0] as [number, number], lids: 1, open: 0, round: 0 };
      drawComic({ g, P, k, line: 1.3, light: [x + 900, y - 300], b, look, face, t, dir: 1, size }, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 });
    }),
  ];
}

/** Draws the sheets that were asked for (or all of them) into box/samples. */
export function drawPaintSamples(ch: Channel, only?: string[]): string[] {
  loadFonts();
  const box = ch.box as unknown as PaintBox,
    dir = path.join(ch.dir, 'samples'),
    out: string[] = [],
    want = (n: string) => !only || only.includes(n);
  const looks = Object.fromEntries(Object.entries(box.people).map(([id, p]) => [id, { ...p.look, name: id }])) as Record<string, Look>,
    all = Object.values(looks),
    living = all.filter(l => !l.ghost),
    grown = living.filter(l => !['child', 'old'].includes(l.age ?? 'adult'));
  const man = grown.find(l => l.sex !== 'f') ?? living[0] ?? all[0],
    woman = grown.find(l => l.sex === 'f') ?? man,
    dead = all.find(l => l.ghost) ?? { ...woman, ghost: true },
    host = looks[ch.host ?? ''] ?? man;
  if (want('people'))
    out.push(
      cells(
        path.join(dir, 'people.png'),
        'people  ("person" in the cast)',
        all.map(l => `${l.name}    ${box.people[l.name!].name}`),
        4,
        420,
        440,
        (g, i, x, y) => {
          const l = all[i];
          person(g, l, l.ghost ? 'hang' : 'stand', x + 110, y + 384, 200, {});
          person(g, l, 'stand', x + 305, y + 180, l.age === 'child' ? 560 : 500, { near: 'Head', turn: 24 });
        },
      ),
    );
  if (want('acts')) {
    const acts = Object.keys(ACTS),
      ways = Object.keys(WALKS),
      forDead = (n: string) => ACTS[n]?.note.startsWith('for the dead') || n === 'drag',
      potter = (n: string) => ACTS[n]?.note.startsWith('the potter');
    out.push(
      cells(
        path.join(dir, 'acts.png'),
        'acts  ("act"): what people do, and ways of walking ("style")',
        [...acts, ...ways.map(w => `style: ${w}`)],
        10,
        190,
        280,
        (g, i, x, y) => {
          const walk = i >= acts.length,
            name = walk ? ways[i - acts.length] : acts[i],
            look = forDead(name) ? dead : potter(name) ? host : i % 2 ? woman : man,
            held: Show['held'] =
              name === 'paint'
                ? { Left: { name: 'putla', who: man, paint: 0.6 }, Right: { name: 'kuchi' } }
                : name === 'lift'
                  ? { Right: { name: 'lalten', on: 1 } }
                  : undefined;
          let pose: Pose | undefined;
          if (walk) {
            const m = loadMove(WALKS[name].move),
              size = sizeOf(look);
            pose = {
              b: openBody(m, stepAt(m, m.travel * 0.3), { turn: 60, tall: 0.93 * size, wide: 0.95 * size, bend: bendOf(look, m.name) }),
              hands: { Left: 'rest', Right: 'rest' },
              head: {},
            };
            pose.head.yaw = Math.min(58, 60 - Math.atan2(pose.b.fwd[0], pose.b.fwd[2]) * 57.3);
          }
          person(g, look, walk ? 'stand' : name, x + 95, y + 234, 128, { turn: walk ? 60 : 34, pose, held });
        },
      ),
    );
  }
  if (want('moods')) {
    const two = [host, woman];
    out.push(
      cells(
        path.join(dir, 'moods.png'),
        'moods  ("mood")',
        MOODS.flatMap(m => [m, m]),
        8,
        230,
        270,
        (g, i, x, y) => {
          person(g, two[i % 2], 'stand', x + 115, y + 118, 430, { near: 'Head', mood: MOODS[i >> 1], turn: i % 2 ? -22 : 22 });
        },
      ),
    );
  }
  if (want('things')) {
    const names = Object.keys(THINGS);
    out.push(
      cells(
        path.join(dir, 'things.png'),
        'things  ("hold" in the right hand, "left" in the left hand)',
        names,
        6,
        260,
        350,
        (g, i, x, y) => {
          const name = names[i],
            held: Held = { name, on: 1, foot: name === 'lathi' ? [0.3, 0, -0.1] : undefined, ...(name === 'putla' ? { who: woman } : {}) };
          person(g, man, 'wonder', x + 130, y + 170, 330, { near: 'Right', turn: 20, held: { Right: held } });
        },
      ),
    );
  }
  for (const [id, place] of Object.entries(box.paint))
    if (want('places') || want(id)) out.push(placeSheet(path.join(dir, `place-${id}.png`), id, place, box, looks));
  return out;
}

/** A place: the whole of it with metres, spots and lamps, and below it every near picture. This is what is needed to write "at", "to" and "look". */
function placeSheet(file: string, id: string, place: PaintPlace, box: PaintBox, looks: Record<string, Look>): string {
  const [x0, x1] = place.reach,
    H = 600,
    k = H / 4,
    W = Math.round((x1 - x0) * k),
    sheets = paintingsOf(id, place, box.marks[id], looks, true),
    near = Object.entries(place.details ?? {}),
    h2 = near.length ? 420 : 0,
    w2 = Math.round((h2 * 16) / 9),
    names = Object.entries(place.spots),
    things = Object.entries(place.things ?? {});
  const view: View = { W, H, u: H / 1080, x: (x0 + x1) / 2, k, horizon: H * 0.53, eye: EYE },
    own: LampNow[] = (place.lamps ?? []).map(l => ({
      id: l.id,
      at: l.at,
      color: l.color ?? '#ffb266',
      power: l.power ?? 1,
      carried: false,
    }));
  // where a place has no lamp of its own, a few lanterns show what there is
  const guests: LampNow[] = own.length
    ? []
    : [0.2, 0.42, 0.64, 0.86].map((q, i) => ({
        id: `guest-${i}`,
        at: [x0 + (x1 - x0) * q, 1, 0.4],
        color: '#ffb266',
        power: 0.8,
        carried: true,
      }));
  const scene = (v: View, kind: Scene['kind'], look: string, t: number): Scene => ({
    place,
    id,
    sheets,
    time: Object.keys(place.tones)[0],
    view: v,
    actors: [],
    lamps: [...own, ...guests],
    fallen: [],
    stools: [],
    T: 2 + t,
    t,
    dur: 4,
    pose: `${kind}${look}`,
    state: n => (own.some(l => l.id === n) ? 1 : 0),
    kind,
    look,
    shot: 0,
    viewAt: () => v,
    people: looks,
  });
  const rows = Math.ceil((names.length + things.length) / 2),
    total = 60 + H + 60 + (h2 ? h2 + 50 : 0) + rows * 24 + 30,
    width = Math.max(W, near.length * (w2 + 20), 1500),
    { c, g } = sheet(width, total);
  g.fillStyle = '#e6dcc6';
  g.fillRect(0, 0, width, total);
  label(g, `${id}   ${place.name}`, width / 2, 30, 26, '#33261f', 'StudioSans');
  g.drawImage(new Stage(W, H).frame(scene(view, 'stage', '', 1.5)), 0, 60);
  const y = 60 + H;
  for (let m = Math.ceil(x0); m <= x1; m++) {
    const x = sx(view, m);
    g.fillStyle = '#7a4a30';
    g.fillRect(x - 1, y, 2, 10);
    label(g, `${m}`, x, y + 20, 15, '#6a4a30');
  }

  label(g, 'metres: x goes to the right, z to the viewer', 12, y + 42, 15, '#6a4a30', 'StudioLatin', 'left');
  names.forEach(([name, s], i) => {
    if (s.x < x0 || s.x > x1) return;
    const x = sx(view, s.x),
      Y = 60 + sy(view, 0);
    g.fillStyle = '#3fd07a';
    g.beginPath();
    g.arc(x, Y + (s.z ?? 0) * 30, 6, 0, 7);
    g.fill();
    label(g, name, x, Y + 24 + (i % 3) * 20, 16, '#b8ffd0');
  });
  for (const l of own) {
    const x = sx(view, l.at[0]),
      Y = 60 + sy(view, l.at[1]);
    label(g, l.id, x, Y - 26, 15, '#ffd08a');
  }
  near.forEach(([name], i) => {
    const v: View = { W: w2, H: h2, u: h2 / 1080, x: place.camera.x, k: h2 / 3.6, horizon: h2 * 0.515, eye: EYE },
      X = i * (w2 + 20);
    g.drawImage(new Stage(w2, h2).frame(scene(v, 'detail', name, 3.2)), X, y + 60);
    label(g, `camera "look": "${name}"`, X + w2 / 2, y + 60 + h2 + 18, 18, '#33261f');
  });
  const text = [
      ...names.map(([n, s]) => `${n}: x ${s.x}${s.z ? `, z ${s.z}` : ''}. ${s.note ?? ''}`),
      ...things.map(([n, s]) => `[${n}] ${s}`),
    ],
    top = y + 76 + (h2 ? h2 + 34 : 0);
  text.forEach((q, i) =>
    label(
      g,
      q,
      14 + ((i % 2) * width) / 2,
      top + Math.floor(i / 2) * 24,
      15,
      i < names.length ? '#14502a' : '#8a3a20',
      'StudioLatin',
      'left',
    ),
  );
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, c.toBuffer('image/png'));
  return file;
}
