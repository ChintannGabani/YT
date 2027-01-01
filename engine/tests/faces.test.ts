// Different people have different faces, and a mirror shows what a mirror shows.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POSES, comicBody, comicOf, drawComic } from '../library/paint/comic/index.ts';
import { FACES, FACE_NAMES, giveFaces, traitsOf } from '../library/paint/comic/faces.ts';
import { armHidden } from '../library/paint/comic/clothes.ts';
import { mirrored } from '../library/paint/comic/mirror.ts';
import { sheet, type P2, type V3 } from '../library/paint/kit.ts';
import type { Look, Pen } from '../library/paint/pen.ts';
import type { Actor } from '../library/paint/scene.ts';
import { loadChannel } from '../src/channel.ts';
import { loadFilm } from '../src/film.ts';

const K = 420;
/** Head and neck of somebody with plain hair and skin. */
function headOf(look: Partial<Look>, turn: number, round?: number) {
  const { c, g } = sheet(200, 200),
    l = { sex: 'f', age: 'adult', skin: '#c98d5e', outfit: 'saree', hair: 'bun', comic: true, ...look } as Look,
    b = comicBody(POSES.stand, { look: l, size: 1, turn, round, T: 1, seed: 3, talk: 0 }),
    P = (q: V3): P2 => [100 + q[0] * K, 95 - (q[1] - b.Head[1]) * K];
  drawComic({ g, P, k: K, line: 1.8, light: [900, -900], b, look: l, face: { mood: 'calm', yaw: 0, pitch: 0, tilt: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, t: 1, dir: 1, size: 1 } as Pen, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 });
  return c.getContext('2d').getImageData(0, 0, 200, 160).data;
}
const differs = (a: Uint8ClampedArray, b: Uint8ClampedArray) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 60) n++;
  return n;
};

test('no two faces look the same, for women and men, from the front, half from the side and from the side', () => {
  for (const sex of ['f', 'm'] as const)
    for (const [turn, round, least] of [[0, undefined, 900], [35, undefined, 900], [90, 90, 120]] as const) {
      const all = FACE_NAMES.map(face => headOf({ sex, face, hair: sex === 'f' ? 'bun' : 'short' }, turn, round));
      for (let i = 0; i < all.length; i++)
        for (let j = 0; j < i; j++) {
          const n = differs(all[i], all[j]);
          assert.ok(n > least, `${sex}, ${turn} degrees: "${FACE_NAMES[i]}" and "${FACE_NAMES[j]}" differ only in ${n} points`);
        }
    }
});

test('everybody in a film gets a face of their own, and the same name keeps it in other clothes', () => {
  const who = (name: string, sex: string, face?: string) => ({ look: { name, sex, face } as { name: string; sex: string; face?: string } }),
    women = ['सीमा', 'रेखा', 'नर्स', 'नानी', 'काव्या', 'पड़ोसन', 'बुआ', 'मीना', 'गीता'].map(n => who(n, 'f')),
    again = who('काव्या', 'f'),
    fixed = who('पीहू', 'm', 'heart');
  giveFaces([...women, again, fixed], [{ name: 'नानी', look: { sex: 'f', face: 'long' } }]);
  assert.equal(new Set(women.map(q => q.look.face)).size, FACE_NAMES.length, 'nine women, nine faces');
  assert.equal(again.look.face, women[4].look.face, 'the same person in another dress');
  assert.equal(women[3].look.face, 'long', 'a name of the channel has the face of the channel');
  assert.equal(fixed.look.face, 'heart');
  const before = women.map(q => q.look.face),
    once = ['सीमा', 'रेखा'].map(n => who(n, 'f'));
  giveFaces(once);
  const twice = ['सीमा', 'रेखा', 'एक और'].map(n => who(n, 'f'));
  giveFaces(twice);
  assert.deepEqual(twice.slice(0, 2).map(q => q.look.face), once.map(q => q.look.face), 'a new person at the end changes nobody');
  assert.ok(before.every(f => f && FACES[f]));
});

test('the regular people of the channel have a face that exists, and no two women of the bride film look alike', () => {
  const ch = loadChannel('raaz-ka-naksha');
  for (const [id, q] of Object.entries(ch.box.people)) assert.ok(FACES[(q.look as unknown as Look).face ?? ''], `${id}: write "face" in box/people (one of ${FACE_NAMES.join(', ')})`);
  const film = loadFilm('case-01-dulhan', {}),
    faces = new Map<string, string>();
  for (const q of Object.values(film.people)) {
    const l = q.look as unknown as Look;
    // Under the closed veil nobody sees a face: a girl who sits there in place of the bride must look like her.
    if (l.sex !== 'f' || JSON.stringify((q as { paint?: unknown }).paint ?? '').includes('"ghunghat"')) continue;
    const other = [...faces].find(([name, f]) => name !== l.name && f === l.face);
    assert.ok(!other, `${l.name} has the face of ${other?.[0]}`);
    faces.set(l.name!, l.face!);
  }
  assert.ok(faces.size >= 6);
});

test('a mother with grey in her hair has the lines of her age, a bride has none', () => {
  assert.ok(traitsOf({ sex: 'f', age: 'adult', hairColor: '#4a403a' }).lines > 0.6);
  assert.equal(traitsOf({ sex: 'f', age: 'adult', hairColor: '#241a18' }).lines, 0);
  assert.equal(traitsOf({ sex: 'f', age: 'young', hairColor: '#4a403a' }).lines, 0);
});

const actor = (turn: number, pose = 'stand'): Actor => ({ id: 'a', look: { sex: 'f', comic: true }, size: 1, x: 1, z: -0.2, body: comicBody(POSES[pose], { look: { sex: 'f' }, size: 1, turn, T: 1, seed: 3, talk: 0, seat: 0.45 }), face: { mood: 'calm', yaw: 0, pitch: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, dir: 1, shown: 1, lamp: null }) as unknown as Actor;

test('a mirror on the wall: who looks at us is seen from behind, who looks into it shows the face, as far behind the glass as before it', () => {
  const front = mirrored(actor(0), -1.2)!,
    away = mirrored(actor(180), -1.2)!;
  assert.equal(comicOf(front.body).back, true, 'she looks at us, so the mirror shows the back of her head');
  assert.equal(comicOf(away.body).back, false, 'she looks into the mirror, so it shows her face');
  assert.ok(Math.abs(front.z - -2.2) < 1e-9);
  const a = actor(0);
  // what is on the left of the paper stays on the left
  const xs = (b: Actor['body']) => [b.LeftHand[0], b.RightHand[0]].sort((p, q) => p - q);
  xs(a.body).forEach((x, i) => assert.ok(Math.abs(x - xs(mirrored(a, -1.2)!.body)[i]) < 1e-9));
});

test('who sits with the back to us has the hands in the lap, not on the back', () => {
  const b = actor(180, 'sit').body;
  for (const s of ['Left', 'Right'] as const) assert.ok(armHidden({ b } as Pen, s), `${s} arm is drawn on the back`);
});
