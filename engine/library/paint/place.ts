// A painted place. In the box of the channel every place is one file (box/paint/<name>.ts) that says: what is painted,
// in which order it is put together from far to near, where people can stand, and which light it has at which time.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Canvas } from '../../src/draw.ts';
import { ROOT, StudioError, didYouMean, ensureDir } from '../../src/util.ts';
import { sheet, type V3 } from './kit.ts';
import type { Look } from './pen.ts';
import type { Stage } from './stage.ts';

/** A place where somebody can stand or sit: x to the right, z to the viewer, in metres. */
export interface Spot {
  x: number;
  z?: number;
  /** Where one looks there: "left", "right", "viewer", "away", degrees or another spot. */ face?: string | number;
  note?: string;
}

/** The light of the hour on a layer: a colour for the upper part and one for the lower part. White = as painted. */
export type Tone = [top: string, low: string];

/** A lamp that belongs to the place. */
export interface PlaceLamp {
  id: string;
  at: V3;
  color?: string;
  /** 1 = the lantern of the watchman. */ power?: number;
  /** How restless it burns, 0 to 1. */ flicker?: number;
  /** 0 = it is out at the start. */ on?: number;
}

/** Something that was painted once: the sheet, how many points it has for a metre, and where its left upper corner is. */
export interface Painting {
  c: Canvas;
  S: number;
  x: number;
  top: number;
  more?: Record<string, unknown>;
}

/** A drawing from very near: a window, a shelf. The camera looks at it by its name. */
export interface Detail {
  note: string;
  draw(s: Stage): void;
}

/** Something that a hand can touch: a door, a switch, a telephone. Stand near it: an arm is 0.6 metres long. */
export interface Touch {
  /** Where the fingers go: x, height, z. */ at: V3;
  note: string;
  /** How the hand looks there. */ hand?: 'stop' | 'flat' | 'point' | 'hold' | 'fist';
  /** What changes when the hand is there: a thing of the place. "other": the next touch turns it back. */ then?: { name: string; value: number; dur?: number; other?: number };
  /** One can take this thing here, and put it back. */ gives?: string;
  /** [sound, loudness] at that moment. */ sound?: [string, number];
}

export interface PaintPlace {
  name: string;
  note: string;
  indoor?: boolean;
  /** The usual picture: before which metre the camera stands. */ camera: { x: number; size?: number };
  /** From which to which metre the camera can see. */ reach: [number, number];
  spots: Record<string, Spot>;
  /** Tones for every time of the day. "night" is needed; other times can follow later. Names: wall, ground, people, rim (the cold edge), moon (soft light for people without a lamp) and what the place itself uses. */
  tones: Record<string, Record<string, Tone>>;
  lamps?: PlaceLamp[];
  /** Names that a film can use with show, hide, turn and move, and what they do. */ things?: Record<string, string>;
  /** What hands can touch here. */ touch?: Record<string, Touch>;
  /** The bowl with colour on the ground, in metres: there the brush of the act "paint" dips in. */ bowl?: V3;
  /** People sit on painted furniture of the place, so no stool is drawn under them. */ seats?: boolean;
  /** How high this furniture is, in metres. */ seat?: number;
  /** How dark the edges of the picture are and the place behind a near face: 1 = horror (the usual), 0.4 = a bright, friendly place. */ gloom?: number;
  /** Cold air: one sees the breath of people. */ breath?: boolean;
  /** The painted sheets show people of the box, for example as dolls: then they are painted again when a person gets another look. */ dolls?: boolean;
  /** Paints everything once. The result is kept on the disk. */ paint(people: Record<string, Look>): Record<string, Painting>;
  /** Puts the picture together, from far to near. */ draw(s: Stage): void;
  details?: Record<string, Detail>;
  /** Sound of the steps: mud, stone, wood, grass, leaves, wet. */ floor?: string;
  /** Sounds that lie under everything. "outside": it comes through the walls of a room, low and dull. */ sounds?: (
    | string
    | { name: string; gain?: number; outside?: boolean }
  )[];
  /** Far sounds, one now and then. */ life?: string[];
  /** Small noises that come again and again, at a metre of the place: a swing, a rope. */ noises?: {
    name: string;
    every: number;
    gain: number;
    at?: number;
  }[];
}

// ------------------------------------------------------------------ painted sheets are kept, so every film paints a place only one time
export const STORE = path.join(ROOT, 'tmp', 'paint');

/** What the painted sheets depend on: a change in these files paints them again. */
const CODE = ['kit.ts', 'walls.ts', 'place.ts'],
  DOLLS = ['doll.ts', 'people.ts', 'head.ts', 'pen.ts', 'things.ts'];
const read = (files: string[]) => files.map(f => fs.readFileSync(path.join(import.meta.dirname, f), 'utf8')).join('');
const known = new Map<string, Record<string, Painting>>();
interface Kept {
  name: string;
  w: number;
  h: number;
  S: number;
  x: number;
  top: number;
  more?: Record<string, unknown>;
  bytes: number;
}

const marks = new Map<string, string>();

/** The sheets of a place: from the memory, from the disk, or painted now. "version" = mark of its own code in the box, "half" gives them half as large, for a preview. */
export function paintingsOf(
  id: string,
  place: PaintPlace,
  version: string,
  people: Record<string, Look>,
  half = false,
): Record<string, Painting> {
  let mark = marks.get(id + version);
  if (!mark)
    marks.set(
      id + version,
      (mark = crypto
        .createHash('sha1')
        .update(read(CODE))
        .update(version)
        .update(place.dolls ? read(DOLLS) + JSON.stringify(people) : '')
        .digest('hex')
        .slice(0, 14)),
    );
  const key = `${id}-${mark}`,
    near = `${key}${half ? '-half' : ''}`,
    had = known.get(near);
  if (had) return had;
  const file = path.join(ensureDir(STORE), `${key}.sheets`);
  let all: Record<string, Painting> | null = null;
  if (fs.existsSync(file))
    try {
      all = readSheets(file);
      const now = new Date();
      fs.utimesSync(file, now, now);
    } catch {
      all = null;
    } // a broken file is only painted again
  if (!all) {
    all = place.paint(people);
    writeSheets(file, all);
  }
  if (half) for (const [name, p] of Object.entries(all)) all[name] = smaller(p);
  known.set(near, all);
  return all;
}

function smaller(p: Painting): Painting {
  const s = sheet(p.c.width / 2, p.c.height / 2);
  s.g.imageSmoothingEnabled = true;
  s.g.imageSmoothingQuality = 'high';
  s.g.drawImage(p.c, 0, 0, s.w, s.h);
  return { ...p, c: s.c, S: p.S / 2 };
}

function writeSheets(file: string, all: Record<string, Painting>) {
  const list: Kept[] = [],
    parts: Buffer[] = [];
  for (const [name, { c, S, x, top, more }] of Object.entries(all)) {
    const raw = zlib.deflateSync(Buffer.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer), { level: 1 });
    list.push({ name, w: c.width, h: c.height, S, x, top, more, bytes: raw.length });
    parts.push(raw);
  }
  const head = Buffer.from(JSON.stringify(list)),
    size = Buffer.alloc(4),
    part = `${file}.${process.pid}`;
  size.writeUInt32LE(head.length);
  fs.writeFileSync(part, Buffer.concat([size, head, ...parts]));
  fs.renameSync(part, file);
}

function readSheets(file: string): Record<string, Painting> {
  const b = fs.readFileSync(file),
    n = b.readUInt32LE(0),
    list = JSON.parse(b.subarray(4, 4 + n).toString('utf8')) as Kept[],
    out: Record<string, Painting> = {};
  let at = 4 + n;
  for (const q of list) {
    const raw = zlib.inflateSync(b.subarray(at, at + q.bytes)),
      s = sheet(q.w, q.h),
      d = s.g.createImageData(q.w, q.h);
    at += q.bytes;
    d.data.set(raw);
    s.g.putImageData(d, 0, 0);
    out[q.name] = { c: s.c, S: q.S, x: q.x, top: q.top, more: q.more };
  }
  return out;
}

/** Throws away sheets that nobody used for some weeks. */
export function cleanStore(days = 30) {
  if (!fs.existsSync(STORE)) return 0;
  let n = 0;
  const old = Date.now() - days * 864e5;
  for (const f of fs.readdirSync(STORE))
    if (f.endsWith('.sheets') && fs.statSync(path.join(STORE, f)).mtimeMs < old) {
      fs.unlinkSync(path.join(STORE, f));
      n++;
    }
  return n;
}

/** A place of the box by its name. */
export function placeOf(places: Record<string, PaintPlace>, id: string): PaintPlace {
  const p = places[id];
  if (!p)
    throw new StudioError(
      `There is no painted place "${id}".${didYouMean(id, Object.keys(places))} Places: ${Object.keys(places).join(', ')}`,
    );
  return p;
}

export const timesOf = (p: PaintPlace) => Object.keys(p.tones);
