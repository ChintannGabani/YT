// From the look of a person on the map to the look of the comic people. So everybody of a channel with "people": "comic" has the new look
// without extra work, on the map and near. "paint": { "look": { ... } } in box/people changes single things of it.
import type { Look as Near } from '../paint/pen.ts';
import { OUTFITS, type Look } from './dolls.ts';

/** Which clothes the comic people wear instead, and in which order their three colours come. */
const CLOTHES: Record<string, [string, (c: string[]) => (string | undefined)[]]> = {
  kurta: ['kurta', c => c],
  sherwani: ['sherwani', c => c],
  shirt: ['shirt', c => c],
  suit: ['sherwani', c => [c[0], '#e9dfc8', c[2]]],
  saree: ['saree', c => c],
  lehenga: ['lehenga', c => c],
  salwar: ['kameez', c => c],
  waiter: ['shirt', c => [c[1], c[0]]],
  cook: ['kurta', c => [c[0], c[0], c[1]]],
  guard: ['uniform', c => c],
  band: ['uniform', c => c],
  master: ['bandi', c => [c[0], c[3] ?? c[0], c[1]]],
  dhoti: ['kurta', c => c],
  frock: ['frock', c => c],
  tshirt: ['shirt', c => c],
};
/** Hair of the map that has another name here. */
const HAIR: Record<string, string> = { curly: 'messy', long: 'loose', pigtails: 'braids', high: 'short' };
const BEARDS: Record<string, string> = { moustache: 'mustache', 'big-moustache': 'mustache', full: 'beard' };

export const hasNearClothes = (outfit: string) => !!CLOTHES[outfit];

export function nearLook(l: Look): Near {
  const [kind, order] = CLOTHES[l.outfit] ?? [l.outfit, (c: string[]) => c],
    colors = order(l.colors ?? OUTFITS[l.outfit]?.colors ?? []),
    woman = l.sex === 'f',
    has = (w: string) => !!l.wear?.includes(w),
    wears = [...(l.wear ?? [])];
  // a kurta with a third colour has a waistcoat on the map
  const outfit = kind === 'kurta' && l.outfit === 'kurta' && colors[2] ? 'bandi' : kind;
  if (l.glasses) wears.push('glasses');
  if (woman && (has('jewels') || has('necklace')) && !has('earrings')) wears.push('earrings');
  if (woman && l.age !== 'child' && l.bindi !== false) wears.push('bindi');
  if (woman && ['saree', 'lehenga'].includes(outfit)) wears.push('bangles');
  return {
    name: l.name,
    sex: l.sex,
    age: l.age === 'teen' ? 'young' : l.age,
    build: (l.build ?? 1) >= 1.2 ? 'big' : (l.build ?? 1) <= 0.9 ? 'thin' : 'normal',
    skin: l.skin,
    hair: l.hair ? (HAIR[l.hair] ?? l.hair) : woman ? 'bun' : 'short',
    hairColor: l.hairColor,
    beard: l.beard ? (BEARDS[l.beard] ?? l.beard) : undefined,
    outfit,
    colors: colors.filter((c): c is string => !!c),
    wears,
  };
}
