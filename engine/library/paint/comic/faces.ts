// Faces of different people. The lines of a head are drawn once (face.ts, side.ts); what is here makes them wide or narrow, strong or soft,
// so that two people are told apart by the face alone and not only by clothes and hair.
// Every name of a film gets one of the faces (giveFaces). "face" in the look of a person fixes it: for regular people of a channel.
import { clamp, hex } from '../../../src/util.ts';
import type { Look } from '../pen.ts';

/** 1 or 0 = as drawn in face.ts. */
export interface Traits {
  /** Width of the whole head, of the jaw, of the chin. */ wide: number;
  jaw: number;
  chin: number;
  /** Length from the eyes to the chin. */ long: number;
  /** Size of the eyes; how far the lids open; outer corner up (+) or down (-); how far apart. */ eye: number;
  lid: number;
  tilt: number;
  apart: number;
  nose: number;
  /** How full the lips are, and how wide the mouth is. */ lips: number;
  mouth: number;
  /** Brows: how thick, and flat (-) or arched (+). */ brow: number;
  arch: number;
  /** Where a woman parts her hair: -1 and 1 = at the sides, 0 = nearly in the middle. For a man: how high the forehead is. */ part: number;
  high: number;
  /** A small mark on the cheek. */ mole?: boolean;
  /** Lines of a grown face: 0 = none, 1 = about fifty years. */ lines: number;
}

const PLAIN: Traits = { wide: 1, jaw: 1, chin: 1, long: 1, eye: 1, lid: 1, tilt: 0, apart: 0, nose: 1, lips: 1, mouth: 1, brow: 1, arch: 0, part: 0, high: 0, lines: 0 };
const face = (t: Partial<Traits>): Traits => ({ ...PLAIN, ...t });

export const FACES: Record<string, Traits> = {
  oval: face({}),
  round: face({ wide: 1.08, jaw: 1.1, chin: 1.2, long: 0.89, eye: 1.1, lid: 1.06, apart: 0.5, nose: 0.86, lips: 1.25, mouth: 0.9, brow: 0.9, arch: 0.5, part: 0.9 }),
  long: face({ wide: 0.92, jaw: 0.95, chin: 0.95, long: 1.12, eye: 0.93, lid: 0.9, tilt: -0.3, apart: -0.5, nose: 1.24, lips: 0.72, mouth: 1.02, brow: 1.1, arch: -0.7, part: -0.9, high: 0.7 }),
  square: face({ wide: 1.03, jaw: 1.2, chin: 1.32, long: 1.02, eye: 0.93, lid: 0.9, tilt: 0.1, nose: 1.12, lips: 0.92, mouth: 1.16, brow: 1.55, arch: -1, part: 0.9, high: 0.2 }),
  heart: face({ wide: 1.05, jaw: 0.82, chin: 0.74, long: 0.98, eye: 1.12, lid: 1.04, tilt: 1, apart: 0.3, nose: 0.8, lips: 1.1, mouth: 0.88, brow: 0.85, arch: 1, high: 0.5 }),
  soft: face({ wide: 1.07, jaw: 1.19, chin: 1.12, long: 1.0, eye: 0.92, lid: 0.84, tilt: -1, apart: 0.2, nose: 1.24, lips: 0.95, mouth: 1.04, brow: 1.2, arch: 0.3, part: -0.9 }),
  sharp: face({ wide: 0.95, jaw: 0.88, chin: 0.84, long: 1.07, eye: 0.98, lid: 0.86, tilt: 0.9, apart: -0.2, nose: 1.06, lips: 0.82, mouth: 1.08, brow: 1.3, arch: 0.8, part: 0.5, high: 0.6, mole: true }),
  broad: face({ wide: 1.11, jaw: 1.06, chin: 1.05, long: 0.95, eye: 1.0, lid: 0.96, apart: 1, nose: 1.4, lips: 1.4, mouth: 1.16, brow: 1.35, arch: 0, part: 0, high: 0.3 }),
  narrow: face({ wide: 0.93, jaw: 0.9, chin: 0.9, long: 0.95, eye: 1.08, lid: 1.05, tilt: -0.5, apart: -0.6, nose: 0.92, lips: 1.12, mouth: 0.86, brow: 0.75, arch: 0.6, part: -0.5 }),
};
export const FACE_NAMES = Object.keys(FACES);

const numberOf = (name: string) => {
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return h;
};
const known = (n?: string) => (n && FACES[n] ? n : undefined);

/** Grey in the hair of a grown person means about fifty years. */
function grownLines(l: Look): number {
  if (l.age === 'old' || l.age === 'child' || l.age === 'young' || !l.hairColor) return 0;
  const [r, g, b] = hex(l.hairColor);
  return clamp(((r + g + b) / 765 - 0.17) / 0.08);
}

const made = new WeakMap<Look, Traits>();
export function traitsOf(l: Look): Traits {
  const had = made.get(l);
  if (had) return had;
  const base = FACES[known(l.face) ?? 'oval'],
    n = l.name && l.face ? numberOf(l.name) : 0,
    // two people with the same face in a very large cast are still not twins
    a = (shift: number) => (n ? (((n >>> shift) % 17) - 8) / 8 : 0),
    out = { ...base, wide: base.wide * (1 + 0.012 * a(0)), long: base.long * (1 + 0.015 * a(5)), nose: base.nose * (1 + 0.05 * a(10)), mouth: base.mouth * (1 + 0.03 * a(15)), lines: Math.max(base.lines, grownLines(l)) };
  made.set(l, out);
  return out;
}

type Somebody = { name?: string; look: { sex?: string; name?: string; face?: string } };
/** Gives everybody of a cast a face of their own. The same name has always the same face, also in other clothes.
 *  The first choice comes from the name; when somebody of the same sex has it already, the next free one is taken.
 *  regular = people of the channel: who has the name of one of them gets their face too. */
export function giveFaces(people: Somebody[], regular: Somebody[] = []): void {
  const nameOf = (q: Somebody) => q.look.name ?? q.name ?? '',
    has = new Map<string, string>(),
    used: Record<string, Set<string>> = { m: new Set(), f: new Set() },
    sexOf = (q: Somebody) => (q.look.sex === 'f' ? 'f' : 'm');
  const cast = new Set(people.map(nameOf));
  for (const q of [...people, ...regular.filter(r => cast.has(nameOf(r)))])
    if (known(q.look.face) && !has.has(nameOf(q))) {
      has.set(nameOf(q), q.look.face!);
      used[sexOf(q)].add(q.look.face!);
    }
  for (const q of people) {
    const name = nameOf(q);
    if (!name || known(q.look.face)) continue;
    if (!has.has(name)) {
      const first = numberOf(name) % FACE_NAMES.length,
        order = FACE_NAMES.map((_, i) => FACE_NAMES[(first + i * 2) % FACE_NAMES.length]), // 9 faces, steps of 2: every face comes once
        pick = order.find(f => !used[sexOf(q)].has(f)) ?? order[0];
      has.set(name, pick);
      used[sexOf(q)].add(pick);
    }
    q.look.face = has.get(name);
  }
}
