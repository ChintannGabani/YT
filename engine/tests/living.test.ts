// People of the near scenes live: they stand on one leg, listen, press a strong word, change a pose in the right order, and use their hands. Run with: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { accentAt, blinkAt, comicOf, hearingAt, speechOf, weightAt } from '../library/paint/comic/index.ts';
import { HAND_ACTIONS } from '../library/paint/check.ts';
import { Scenes, type PaintBox } from '../library/paint/scene.ts';
import { paintStaging } from '../library/paint/sound.ts';
import { loadChannel } from '../src/channel.ts';
import { checkFilm } from '../src/checks.ts';
import { filmDir, loadFilm } from '../src/film.ts';
import { partOf } from '../src/near.ts';
import { buildTimeline } from '../src/timeline.ts';
import type { TimedLine } from '../src/types.ts';
import { readJson, writeJson } from '../src/util.ts';
import { cleanFilm } from './clean.ts';

const NAME = '_livingtest';
type Shot = Record<string, unknown>;
const shots: Shot[] = [
  {
    id: 'talk',
    camera: { look: ['guard', 'waiter'], size: 'half' },
    lines: [
      { id: 't1', who: 'guard', text: 'मैं यहीं था। मैंने कुछ नहीं देखा।' },
      { id: 't2', who: 'waiter', text: 'फिर दरवाज़ा किसने खोला?' },
    ],
    actions: [{ at: 't2.end', do: 'act', who: 'guard', value: 'pray' }],
  },
  { id: 'seat', seconds: 4, camera: { look: 'waiter', size: 'full' }, actions: [{ at: 1, do: 'act', who: 'waiter', value: 'sit' }, { at: 2.6, do: 'act', who: 'waiter', value: 'stand' }] },
  {
    id: 'phone',
    seconds: 6,
    camera: { look: 'guard', size: 'half' },
    actors: [{ who: 'guard', at: 'counter', face: 'right' }],
    actions: [
      { at: 0.5, do: 'take', who: 'guard', to: 'telephone' },
      { at: 1.3, do: 'act', who: 'guard', value: 'call' },
      { at: 1.8, do: 'turn', who: 'guard', to: 'left' },
      { at: 3.6, do: 'turn', who: 'guard', to: 'right' },
      { at: 4.2, do: 'put', who: 'guard', to: 'telephone' },
      { at: 4.8, do: 'act', who: 'guard', value: 'stand' },
    ],
  },
  { id: 'gift', seconds: 4, camera: { look: ['guard', 'waiter'], size: 'half' }, actors: [{ who: 'guard', at: [0, 0.1], face: 'right', hold: 'phone' }, { who: 'waiter', at: [0.95, 0.1], face: 'left' }], actions: [{ at: 1, do: 'give', who: 'guard', to: 'waiter' }] },
  { id: 'door', seconds: 3, camera: { look: [3, 0], size: 'full' }, actors: [{ who: 'guard', at: 'at-door' }], actions: [{ at: 0.5, do: 'touch', who: 'guard', to: 'darwaza' }] },
  { id: 'light', seconds: 3, camera: { look: 'guard', size: 'half' }, actors: [{ who: 'guard', at: 'switch' }], actions: [{ at: 0.4, do: 'touch', who: 'guard', to: 'bijli' }, { at: 1.8, do: 'touch', who: 'guard', to: 'bijli' }] },
];
const film = (own: Shot[] = shots) => ({
  schema: 1,
  title: 'परीक्षा',
  logline: 'A test.',
  channel: 'raaz-ka-naksha',
  language: 'hi',
  format: 'wide',
  titleCard: false,
  cast: { guard: { person: 'guard' }, waiter: { person: 'waiter' } },
  scenes: [{ id: 'hall', place: { type: 'aspatal', time: 'night' }, actors: [{ who: 'guard', at: [0.1, 0.1], face: 'right' }, { who: 'waiter', at: [1.2, 0.1], face: 'left' }], shots: own }],
});
const write = (own?: Shot[]) => {
  writeJson(path.join(filmDir(NAME), 'film.json'), film(own));
  return loadFilm(NAME, {});
};
function open() {
  const f = write(),
    near = partOf(f, buildTimeline(f, null, false), true),
    s = new Scenes(near.film.channel!.box as unknown as PaintBox, near.film.spec.scenes, near.tl, near.film.people as never),
    plan = (id: string) => s.plans.find(p => p.shot.id === id)!,
    who = (id: string, name: string) => plan(id).tracks.find(t => t.id === name)!;
  return { s, near, plan, who, at: (id: string, name: string, t: number) => s.person(plan(id), who(id, name), t, null) };
}
before(() => fs.mkdirSync(filmDir(NAME), { recursive: true }));
after(() => cleanFilm(NAME));

const line = (text: string): TimedLine => {
  let t = 0;
  const words = text.split(' ').map(w => {
    const start = t;
    t += 0.1 + 0.07 * w.length;
    return { w, start, end: (t += /[।,?!]$/.test(w) ? 0 : 0) };
  });
  return { id: 'x', who: 'guard', text, start: 10, end: 10 + t, words } as unknown as TimedLine;
};

test('every part of a line has one strong word, and it is not a small one', () => {
  const s = speechOf(line('मैंने किसी को नहीं देखा। वो ताला मैंने लगाया था।'));
  assert.equal(s.phrases.length, 2);
  assert.equal(s.strong[0].word, 'नहीं');
  assert.ok(s.strong.every(w => !['को', 'था', 'वो'].includes(w.word)));
  for (let i = 1; i < s.strong.length; i++) assert.ok(s.strong[i].t - s.strong[i - 1].t >= 0.95, 'strong words need time between them');
});

test('hand, head and brows go with the strong word, and they stay small', () => {
  const l = line('मैंने किसी को नहीं देखा। वो ताला मैंने लगाया था।'),
    strong = speechOf(l).strong[0].t + l.start;
  assert.ok(accentAt(l, strong + 0.1, 3).nod > 1.5, 'the head goes down with it');
  assert.ok(accentAt(l, strong + 0.1, 3).brows > 0.4, 'the brows go up');
  let hand = 0,
    nod = 0;
  for (let t = l.start - 1; t < l.end + 1; t += 1 / 24) {
    const a = accentAt(l, t, 3);
    hand = Math.max(hand, Math.hypot(...a.hand));
    nod = Math.max(nod, Math.abs(a.nod), hearingAt(l, t, 3).nod);
  }
  assert.ok(hand < 0.13 && nod < 7, `hand ${hand.toFixed(2)} m, head ${nod.toFixed(1)} degrees`);
  assert.deepEqual(accentAt(null, 3, 1).hand, [0, 0, 0]);
});

test('who stands rests on one leg and then on the other, with the feet on their place; two people never do it together', () => {
  const { at } = open(),
    hips: number[] = [],
    feet: number[] = [];
  for (let t = 0; t < 16; t += 0.1) {
    const a = at('phone', 'waiter', t);
    hips.push(a.x + a.body.Hips[0]);
    feet.push(a.x + a.body.LeftFoot[0], a.body.LeftFoot[1]);
  }
  const way = Math.max(...hips) - Math.min(...hips);
  assert.ok(way > 0.012 && way < 0.1, `the hips move ${(way * 100).toFixed(1)} cm`);
  const x = feet.filter((_, i) => i % 2 === 0);
  assert.ok(Math.max(...x) - Math.min(...x) < 0.012, 'the foot slides');
  let same = 0;
  for (let t = 0; t < 60; t += 0.25) same += Math.abs(weightAt(t, 3) - weightAt(t, 8)) < 0.1 ? 1 : 0;
  assert.ok(same < 100);
  let shut = 0;
  for (let t = 0; t < 60; t += 1 / 24) shut += blinkAt(t, 5) < 0.5 ? 1 : 0;
  assert.ok(shut / (60 * 24) > 0.01 && shut / (60 * 24) < 0.05, 'people blink, but not all the time');
});

test('who listens looks at the person who speaks; what the script says is stronger', () => {
  const { s, near, at, plan } = open(),
    l = near.tl.lines.find(q => q.id === 't2')!,
    t = l.start + 0.9 - plan('talk').shot.start;
  assert.ok(at('talk', 'guard', t).face.eye[0] > 0.1, 'the guard looks to the right, to the waiter');
  assert.ok(at('talk', 'waiter', t - 2).face.eye[0] < -0.1, 'the waiter looks to the left, to the guard');
  const own = write([{ ...shots[0], actions: [{ at: 0, do: 'look', who: 'guard', to: 'left' }] }]),
    part = partOf(own, buildTimeline(own, null, false), true),
    z = new Scenes(part.film.channel!.box as unknown as PaintBox, part.film.spec.scenes, part.tl, part.film.people as never);
  assert.ok(z.person(z.plans[0], z.plans[0].tracks[0], t, null).face.eye[0] < 0, 'the script says: to the left');
  assert.ok(s);
});

test('nothing jumps: talking, sitting down, a phone at the ear while turning, giving, opening a door', () => {
  const { s } = open(),
    joints = ['Head', 'Hips', 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm', 'LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg'] as const;
  for (const p of s.plans)
    for (const tr of p.tracks) {
      let a: number[][] | null = null,
        b: number[][] | null = null;
      for (let t = 0; t < p.shot.dur; t += 1 / 24) {
        const q = s.person(p, tr, t, null),
          now = joints.map(j => [q.x + q.body[j][0], q.body[j][1]]);
        assert.ok(now.flat().every(Number.isFinite) && [q.face.yaw, q.face.pitch, q.face.tilt].every(Number.isFinite), `${p.shot.id}: ${tr.id} has no place at ${t.toFixed(2)}`);
        if (a && b)
          joints.forEach((j, i) => {
            const jump = Math.hypot(now[i][0] - 2 * b![i][0] + a![i][0], now[i][1] - 2 * b![i][1] + a![i][1]);
            assert.ok(jump < 0.085, `${p.shot.id}: ${j} of ${tr.id} jumps ${(jump * 100).toFixed(0)} cm at ${t.toFixed(2)} s`);
          });
        a = b;
        b = now;
      }
    }
});

test('a hand reaches the thing first, and only then something happens', () => {
  const { s, plan, who, at } = open();
  for (const p of s.plans) for (const tr of p.tracks) for (const r of tr.reaches) assert.ok(s.misses(p, tr, r) < 0.05, `${p.shot.id}: the hand of ${tr.id} misses ${r.name} by ${(s.misses(p, tr, r) * 100).toFixed(0)} cm`);
  const door = plan('door'),
    on = who('door', 'guard').reaches[0].on;
  assert.equal(s.state(door, 'darwaza', on - 0.05), 0);
  assert.equal(s.state(door, 'darwaza', on + 1), 1);
  const light = plan('light');
  assert.equal(s.state(light, 'andhera', 1.4), 1, 'the first touch puts out the light');
  assert.equal(s.state(light, 'andhera', 2.9), 0, 'the next one brings it back');
  const held = (id: string, name: string, t: number) => at(id, name, t).doing.held.Right?.name ?? null;
  assert.deepEqual([held('gift', 'guard', 1.5), held('gift', 'waiter', 1.5)], ['phone', null]);
  assert.deepEqual([held('gift', 'guard', 1.8), held('gift', 'waiter', 1.8)], [null, 'phone']);
  assert.deepEqual([held('phone', 'guard', 0.9), held('phone', 'guard', 2), held('phone', 'guard', 5.5)], [null, 'receiver', null]);
});

test('a thing stays in the hand that took it, also when the person turns round', () => {
  const { at } = open(),
    hand = (t: number) => {
      const c = comicOf(at('phone', 'guard', t).body);
      return c[c.pose.holds ?? 'near'];
    };
  for (const t of [1.6, 2.1, 2.6, 3.4, 3.9, 4.5]) assert.equal(hand(t), 'Left', `at ${t} s`);
});

test('touch, take and give are heard, and wrong ones are found before anything is drawn', () => {
  const f = write(),
    near = partOf(f, buildTimeline(f, null, false), true),
    st = paintStaging(near.film, near.tl),
    names = (id: string) => st.cues(near.tl.shots.find(q => q.id === id)!).map(c => c.name);
  assert.ok(names('door').includes('creak'));
  assert.equal(names('light').filter(n => n === 'switch').length, 2);
  assert.deepEqual(checkFilm(f).filter(i => i.level === 'error'), []);
  const told = (actions: object[], actors: object[] = []) => checkFilm(write([{ id: 'a', seconds: 3, camera: { look: 'guard', size: 'half' }, actors, actions }])).map(i => i.text).join('\n');
  assert.match(told([{ at: 0.5, do: 'touch', who: 'guard', to: 'darwaaza' }]), /darwaza/);
  assert.match(told([{ at: 0.5, do: 'touch', who: 'guard', to: 'darwaza' }]), /cm are missing/);
  assert.match(told([{ at: 0.5, do: 'give', who: 'guard', to: 'waiter' }]), /nothing in the hand/);
  assert.match(told([{ at: 0.5, do: 'give', who: 'guard', to: 'waiter' }], [{ who: 'guard', at: [-2, 0], hold: 'phone' }]), /cm are missing/);
});

test('the example of the skill uses every thing that hands can touch, and every hand arrives', () => {
  const dir = path.join(import.meta.dirname, '..', '..', '.claude', 'skills', 'raaz-ka-naksha'),
    spec = readJson<{ scenes: { place: { type: string }; shots: { id: string; actions?: { do: string; to?: unknown }[] }[] }[] }>(path.join(dir, 'references', 'every-move.json'));
  writeJson(path.join(filmDir(NAME), 'film.json'), spec);
  const f = loadFilm(NAME, {}),
    told = checkFilm(f).filter(i => /near|haath|door|phone|switch|give/.test(i.where)),
    done = spec.scenes.flatMap(s => s.shots.flatMap(h => (h.actions ?? []).map(a => `${a.do} ${typeof a.to === 'string' ? a.to : ''}`)));
  assert.deepEqual(told.filter(i => i.level === 'error' || /missing|reach/.test(i.text)), []);
  for (const a of Object.keys(HAND_ACTIONS)) assert.ok(done.some(d => d.startsWith(`${a} `)), `nobody shows "${a}"`);
  const box = loadChannel('raaz-ka-naksha').box as unknown as PaintBox;
  for (const [id, p] of Object.entries(box.paint)) for (const name of Object.keys(p.touch ?? {})) assert.ok(done.some(d => d.endsWith(` ${name}`)), `${id}: nobody touches "${name}"`);
});
