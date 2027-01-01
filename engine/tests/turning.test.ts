// People who turn round, who phone, and clothes that keep their side. Run with: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { POSES, comicBody, comicOf, drawComic, type Pose } from '../library/paint/comic/index.ts';
import { sheet, type P2, type V3 } from '../library/paint/kit.ts';
import type { Side } from '../library/paint/moves.ts';
import type { Look, Pen } from '../library/paint/pen.ts';
import { Scenes, type PaintBox } from '../library/paint/scene.ts';
import { loadChannel, paintedLooks } from '../src/channel.ts';
import { filmDir, loadFilm } from '../src/film.ts';
import { partOf } from '../src/near.ts';
import { buildTimeline } from '../src/timeline.ts';
import { writeJson } from '../src/util.ts';
import { cleanFilm } from './clean.ts';

const people = paintedLooks(loadChannel('raaz-ka-naksha').box.people as never, 'comic') as unknown as Record<string, { look: Look }>,
  K = 260,
  W = 300,
  H = 520;

/** One person on an empty sheet. */
function drawn(id: string, turn: number, o: { round?: number; pose?: Pose; flat?: string } = {}) {
  const look = people[id].look,
    { g } = sheet(W, H),
    P = ([x, y]: V3): P2 => [W / 2 + x * K, H - 20 - y * K],
    dir = (o.round ?? turn) >= 0 ? 1 : -1,
    b = comicBody(o.pose ?? POSES.stand, { look, size: 1, turn, round: o.round, T: 1, seed: 3, talk: 0 });
  drawComic({ g, P, k: K, line: 1, light: [W * 3, -H], b, look, flat: o.flat, face: { mood: 'calm', yaw: 0, pitch: 0, tilt: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, t: 1, dir, size: 1 } as unknown as Pen, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 } as never);
  return { b, P, px: g.getImageData(0, 0, W, H).data };
}
/** Points of a row that belong to the person. */
const wide = (px: Uint8ClampedArray, y: number) => {
  const on: number[] = [];
  for (let x = 0; x < W; x++) if (px[(Math.round(y) * W + x) * 4 + 3] > 128) on.push(x);
  return on.length ? on[on.length - 1] - on[0] : 0;
};

const NAME = '_turningtest';
function open() {
  const shots = [
    { id: 'round', seconds: 6, camera: { look: 'guard', size: 'full' }, actors: [{ who: 'guard', at: [0.1, 0.1], face: 'right' }, { who: 'waiter', at: [1.2, 0.1], face: 'left' }], actions: [{ at: 1, do: 'turn', who: 'guard', to: 'away' }, { at: 1, do: 'turn', who: 'waiter', to: 'away' }, { at: 3.5, do: 'turn', who: 'guard', to: 'viewer' }, { at: 3.5, do: 'turn', who: 'waiter', to: 'right' }] },
    { id: 'aside', seconds: 6, camera: { look: ['guard', 'waiter'], size: 'half' }, actors: [{ who: 'guard', at: [0, 0.1], face: 'right', hold: 'phone' }, { who: 'waiter', at: [0.95, 0.1], face: 'left' }], actions: [{ at: 0.6, do: 'give', who: 'guard', to: 'waiter' }, { at: 2, do: 'act', who: 'waiter', value: 'call' }, { at: 4.5, do: 'act', who: 'waiter', value: 'stand' }] },
    { id: 'own', seconds: 4, camera: { look: ['guard', 'waiter'], size: 'half' }, actors: [{ who: 'guard', at: [0, 0.1], face: 'right', hold: 'phone' }, { who: 'waiter', at: [0.95, 0.1], face: 'left' }], actions: [{ at: 0.6, do: 'give', who: 'guard', to: 'waiter' }, { at: 2, do: 'act', who: 'waiter', value: 'call' }, { at: 2.1, do: 'turn', who: 'waiter', to: 'left' }] },
  ];
  writeJson(path.join(filmDir(NAME), 'film.json'), { schema: 1, title: 'परीक्षा', logline: 'A test.', channel: 'raaz-ka-naksha', language: 'hi', format: 'wide', titleCard: false, cast: { guard: { person: 'guard' }, waiter: { person: 'waiter' } }, scenes: [{ id: 'hall', place: { type: 'aspatal', time: 'night' }, actors: [{ who: 'guard', at: [0.1, 0.1] }, { who: 'waiter', at: [1.2, 0.1] }], shots }] });
  const f = loadFilm(NAME, {}),
    near = partOf(f, buildTimeline(f, null, false), true),
    s = new Scenes(near.film.channel!.box as unknown as PaintBox, near.film.spec.scenes, near.tl, near.film.people as never),
    plan = (id: string) => s.plans.find(p => p.shot.id === id)!;
  return { plan, at: (id: string, name: string, t: number) => s.person(plan(id), plan(id).tracks.find(q => q.id === name)!, t, null) };
}
before(() => fs.mkdirSync(filmDir(NAME), { recursive: true }));
after(() => cleanFilm(NAME));

test('who turns from us to the back is seen from the side for a moment, over the side to which they look, and nothing jumps', () => {
  const { at } = open();
  for (const [who, side] of [['guard', 1], ['waiter', -1]] as const)
    for (const from of [0.9, 3.4]) {
      let was: ReturnType<typeof at> | null = null,
        aside = 0;
      for (let t = from; t < from + 1.3; t += 1 / 24) {
        const a = at('round', who, t),
          c = comicOf(a.body);
        if (c.round !== undefined && c.round > 60 && c.round < 120) {
          aside++;
          assert.equal(c.dir, side, `${who} ${t.toFixed(2)}: turns over the wrong side`);
        }
        if (was)
          for (const j of ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Head'] as const) {
            const d = Math.hypot(...a.body[j].map((v, i) => v - was!.body[j][i]));
            assert.ok(d < 0.13, `${who} ${t.toFixed(2)}: ${j} jumps ${d.toFixed(2)} m`);
          }
        was = a;
      }
      assert.ok(aside >= 3, `${who} from ${from}: only ${aside} pictures from the side`);
    }
});

test('a body from the side is as thick as a body, never a squeezed one, and the head keeps its size', () => {
  for (const id of ['maa', 'guard', 'pihu', 'master', 'mama', 'dulhan']) {
    const front = drawn(id, 20, { flat: '#000000' }),
      head = (q: typeof front) => wide(q.px, q.P(q.b.Head)[1] - 0.05 * K);
    for (const s of [1, -1])
      for (const a of [40, 70, 90, 110, 140, 165]) {
        const q = drawn(id, 20 * s, { round: a * s, flat: '#000000' }),
          chest = q.P(q.b.Spine1)[1];
        assert.ok(wide(q.px, chest) > 0.45 * wide(front.px, chest), `${id} ${a * s}: the chest is only ${wide(q.px, chest)} of ${wide(front.px, chest)} points wide`);
        assert.ok(head(q) > 0.72 * head(front), `${id} ${a * s}: the head is only ${head(q)} of ${head(front)} points wide`);
      }
  }
});

test('sari end, pocket, name plate, bag and ponytail keep their side when the person looks the other way', () => {
  for (const id of ['maa', 'riya', 'guard', 'photographer', 'pihu', 'master', 'dulhan']) {
    // squares of 8 points: a thin line may move a little, a whole piece of cloth may not
    const [a, b] = [drawn(id, -0.9).px, drawn(id, 0.9).px],
      N = 8;
    let other = 0,
      all = 0;
    for (let y = 0; y + N <= H; y += N)
      for (let x = 0; x + N <= W; x += N) {
        const sum = [0, 0, 0, 0];
        let on = 0;
        for (let j = 0; j < N * N; j++) {
          const i = ((y + Math.floor(j / N)) * W + x + (j % N)) * 4;
          if (a[i + 3] > 128 || b[i + 3] > 128) on++;
          for (let c = 0; c < 4; c++) sum[c] += (a[i + c] * (c < 3 ? a[i + 3] / 255 : 1) - b[i + c] * (c < 3 ? b[i + 3] / 255 : 1)) / (N * N);
        }
        if (on < N) continue;
        all++;
        if (sum.reduce((q, v) => q + Math.abs(v), 0) > 90) other++;
      }
    assert.ok(other / all < 0.08, `${id}: ${((other / all) * 100).toFixed(1)} % of the person changes at once`);
  }
});

test('the phone: the elbow hangs clearly under the shoulder, and the hand is at the ear', () => {
  for (const id of Object.keys(people))
    for (const turn of [-26, 26]) {
      const look = people[id].look,
        b = comicBody(POSES.call, { look, size: 1, turn, T: 1, seed: 3, talk: 0 }),
        s: Side = turn > 0 ? 'Right' : 'Left',
        [A, E, h, head] = [b[`${s}Arm`], b[`${s}ForeArm`], b[`${s}Hand`], b.Head];
      assert.ok(A[1] - E[1] > 0.17, `${id}: the elbow is only ${(A[1] - E[1]).toFixed(2)} m under the shoulder`);
      assert.ok(h[1] - E[1] > 0.17, `${id}: the lower arm does not come up`);
      assert.ok(Math.abs(h[0] - head[0]) < 0.14 && head[1] - h[1] < 0.24 && head[1] > h[1], `${id}: the hand is not at the ear`);
    }
});

test('who phones turns so that the phone is at the ear that we see, and back after it; a "turn" of the script is stronger', () => {
  const { at } = open(),
    nearer = (q: ReturnType<typeof at>) => comicOf(q.body).near;
  const has = (q: ReturnType<typeof at>) => (['Left', 'Right'] as Side[]).find(s => q.doing.held[s]);
  const hand = has(at('aside', 'waiter', 1.8));
  assert.ok(hand);
  assert.notEqual(nearer(at('aside', 'waiter', 1.8)), hand, 'the phone was given into the hand that is further away');
  assert.equal(nearer(at('aside', 'waiter', 3.5)), hand);
  assert.notEqual(nearer(at('aside', 'waiter', 5.8)), hand);
  assert.notEqual(nearer(at('own', 'waiter', 3.5)), hand);
  let was: V3 | null = null;
  for (let t = 1.5; t < 5.8; t += 1 / 24) {
    const q = at('aside', 'waiter', t),
      h = q.body[`${hand}Hand`];
    assert.equal(has(q), hand, `${t.toFixed(2)}: the phone is in the other hand`);
    if (was) assert.ok(Math.hypot(h[0] - was[0], h[1] - was[1]) < 0.14, `${t.toFixed(2)}: the hand with the phone jumps`);
    was = h;
  }
});

test('the waistcoat reaches to the shoulder on both sides', () => {
  const near = (px: Uint8ClampedArray, x: number, y: number, c: number[]) => [0, 1, 2].reduce((s, j) => s + Math.abs(px[(Math.round(y) * W + Math.round(x)) * 4 + j] - c[j]), 0);
  for (const turn of [-26, 26]) {
    const { b, P, px } = drawn('master', turn),
      far: Side = turn > 0 ? 'Left' : 'Right',
      S = P(b[`${far}Arm`]),
      N = P(b.Neck),
      vest = [...px.slice((Math.round(P(b.Spine)[1]) * W + Math.round(P(b.Spine)[0] + Math.sign(S[0] - N[0]) * 0.07 * K)) * 4)].slice(0, 3);
    for (const up of [0.05, 0.1, 0.15]) {
      const x = N[0] + (S[0] - N[0]) * 0.72;
      assert.ok(near(px, x, S[1] + up * K, vest) < 110, `turn ${turn}: no waistcoat ${up} m under the shoulder`);
    }
  }
});

/** Somebody who is in no film: how much of the picture changes when one thing of the look is different? */
function other(look: Partial<Look>, change: Partial<Look>, angle: number) {
  const one = (l: Partial<Look>) => {
    people._new = { look: { sex: 'f', age: 'adult', skin: '#c98d5e', outfit: 'saree', comic: true, ...l } as Look };
    return drawn('_new', angle > 158 ? 180 : Math.min(angle, 30), { round: angle > 40 && angle < 158 ? angle : undefined }).px;
  };
  const [a, b] = [one(look), one({ ...look, ...change })];
  delete people._new;
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 60) n++;
  return n;
}

test('a new person: what somebody wears does not disappear when they turn round', () => {
  // small things in the face are not seen from behind
  for (const [thing, least] of [['veil', 1500], ['ghunghat', 2500], ['garland', 250], ['bag', 500], ['cap', 1200], ['safa', 1500], ['shawl', 2500], ['mehndi', 60]] as const)
    for (const outfit of ['saree', 'kameez', 'shirt', 'sherwani'])
      for (const angle of [5, 90, 130, 180]) {
        const n = other({ outfit, hair: 'bun' }, { wears: [thing] }, angle);
        assert.ok(n > least, `${thing} with ${outfit}, ${angle} degrees: only ${n} points of the picture show it`);
      }
  for (const angle of [90, 130, 180]) for (const wears of [['veil'], ['ghunghat']]) assert.equal(other({ wears, hair: 'bun' }, { hair: 'braid' }, angle), 0, `${angle} degrees: hair looks out of the ${wears[0]}`);
});

test('a new person: open hair is long from every side, and a bob is shorter', () => {
  for (const angle of [5, 90, 130, 180]) {
    const [long, bob] = ['long', 'bob'].map(hair => other({ hair: 'short' }, { hair }, angle));
    assert.ok(long > 900, `${angle} degrees: long hair changes only ${long} points`);
    assert.ok(bob < long, `${angle} degrees: a bob is not shorter than long hair`);
  }
});
