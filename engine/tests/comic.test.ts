// The comic people of the near scenes (library/paint/comic): bodies that hold together, hands at possible places, calm heads, hair that stays. Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadChannel, paintedLooks } from '../src/channel.ts';
import { checkFilm } from '../src/checks.ts';
import { newCanvas } from '../src/draw.ts';
import { loadFilm } from '../src/film.ts';
import { partOf } from '../src/near.ts';
import { captionPages } from '../src/text.ts';
import { buildTimeline } from '../src/timeline.ts';
import type { TimedLine } from '../src/types.ts';
import { NOT_CALM, calmOf, sameOnMap } from '../library/map/comic.ts';
import { ACTS as MAP_ACTS, OUTFITS as MAP_CLOTHES } from '../library/map/dolls.ts';
import { hasNearClothes } from '../library/map/near-look.ts';
import { MapRenderer } from '../library/map/index.ts';
import { ACTS } from '../library/paint/acts.ts';
import { paintGuests } from '../library/paint/comic/crowd.ts';
import { MOST, POSES, comicBody, comicOf, drawComic, footfalls, hasPose, mixPose, phaseAt, poseName, strideFor, wholeSteps } from '../library/paint/comic/index.ts';
import { limb } from '../library/paint/comic/tools.ts';
import { sheet, type V3 } from '../library/paint/kit.ts';
import type { Look, Pen } from '../library/paint/pen.ts';
import { Scenes, type PaintBox } from '../library/paint/scene.ts';

const CHANNEL = 'raaz-ka-naksha',
  FILM = 'raaz-ka-naksha/bhola-ka-jhooth';
const box = loadChannel(CHANNEL).box,
  people = paintedLooks(Object.fromEntries(['guard', 'pihu', 'master', 'maa', 'dulhan'].map(id => [id, box.people[id]])), 'comic'),
  looks = Object.entries(people).map(([id, q]) => [id, q.look as unknown as Look] as const);
const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const at = (look: Look, act: string, turn: number, more = {}) =>
  comicBody(POSES[act], { look, size: 1, turn, T: 2.2, seed: 3, talk: 0, ...more });

test('only the channel that asks for them has the comic people', () => {
  assert.equal(loadChannel(CHANNEL).people, 'comic');
  assert.ok(looks.every(([, l]) => l.comic));
  assert.ok(Object.values(loadChannel('mitti-ke-putle').box.people).every(q => !(q.look as unknown as Look).comic));
});

test('every act of the painted look has a calm pose or is known to have none', () => {
  for (const n of Object.keys(ACTS)) assert.ok(POSES[poseName(n)], n);
  for (const n of ['tell', 'argue', 'pray', 'sit', 'cry', 'point', 'fold', 'salute']) assert.ok(hasPose(n), n);
});

test('arms keep their length, and hands stay at places a hand can reach', () => {
  for (const [id, l] of looks)
    for (const act of Object.keys(POSES))
      for (const turn of [-90, -34, 0, 20, 62, 172]) {
        const b = at(l, act, turn),
          c = comicOf(b),
          w = `${id} ${act} ${turn}`;
        for (const s of ['Left', 'Right'] as const) {
          assert.ok(Math.abs(far(b[`${s}Arm`], b[`${s}ForeArm`]) - c.frame.upper) < 0.012, `${w}: upper arm`);
          assert.ok(Math.abs(far(b[`${s}ForeArm`], b[`${s}Hand`]) - c.frame.lower) < 0.012, `${w}: lower arm`);
          const own = s === c.near ? c.pose.near : c.pose.far;
          // before the chest the hand lies on the body and not in it; only "behind" goes behind the back
          assert.ok(own.behind ? own.to[2] < 0 : own.to[2] > 0.02, `${w}: the hand is before the body`);
          assert.ok(own.over || b[`${s}Hand`][1] < b.Head[1] - 0.04, `${w}: a hand at the face must be drawn over it`);
        }
        assert.ok(b.Head[1] > b.Neck[1] + 0.05 && far(b.Head, b.Neck) < 0.2, `${w}: the head sits on the neck`);
        assert.ok(c.back || Math.abs((c.yaw * 180) / Math.PI) <= MOST + 0.01, `${w}: nobody is drawn fully from the side`);
      }
});

test('from one pose to the next nothing jumps', () => {
  const names = Object.keys(POSES),
    l = people.pihu.look as unknown as Look;
  for (let i = 1; i < names.length; i++) {
    let was: ReturnType<typeof at> | null = null;
    for (let k = 0; k <= 12; k++) {
      const b = comicBody(mixPose(POSES[names[i - 1]], POSES[names[i]], k / 12), { look: l, size: 1, turn: 30, T: 1, seed: 3, talk: 0 });
      if (was) for (const j of ['Hips', 'Head', 'LeftHand', 'RightHand'] as const) assert.ok(far(b[j], was[j]) < 0.16, `${names[i - 1]} to ${names[i]}: ${j} jumps ${far(b[j], was[j]).toFixed(2)} m`);
      was = b;
    }
  }
});

test('an arm is always one whole shape, also in a very narrow bend', () => {
  const g = newCanvas(400, 400).getContext('2d');
  for (let a = 0; a < 360; a += 7)
    for (const low of [4, 14, 18, 24, 30, 90]) {
      const m: [number, number] = [200, 200],
        e: [number, number] = [200 + Math.cos(a / 57.3) * low, 200 + Math.sin(a / 57.3) * low],
        s = limb([200, 90], m, e, [18, 18, 15, 14, 10]);
      g.clearRect(0, 0, 400, 400);
      g.fillStyle = '#000';
      g.fill(s.path);
      for (const [x, y] of [[200, 95], [200, 150], [200, 198], [(m[0] + e[0]) / 2, (m[1] + e[1]) / 2]]) assert.ok(g.getImageData(Math.round(x), Math.round(y), 1, 1).data[3] > 200, `${a} degrees, ${low}: a hole at ${x}, ${y}`);
    }
});

/** A person on an empty sheet. */
function drawn(look: Look, turn: number, yaw = 0) {
  const k = 260,
    c = newCanvas(300, 520),
    g = c.getContext('2d'),
    b = at(look, 'stand', turn),
    P = (q: V3): [number, number] => [150 + q[0] * k, 490 - q[1] * k];
  const pen = { g, P, k, line: 1, light: [900, -300], b, look, face: { mood: 'calm', yaw, pitch: 0, tilt: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, t: 1, dir: 1, size: 1 } as unknown as Pen,
    out = drawComic(pen, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 } as never);
  return { g, out };
}

test('hair never disappears, whichever way the head turns', () => {
  const l = { ...(people.pihu.look as unknown as Look), hairColor: '#241a18' };
  for (let turn = -60; turn <= 180; turn += 12)
    for (const yaw of [-30, 0, 30]) {
      const { g, out } = drawn(l, turn, yaw),
        d = g.getImageData(Math.round(out.head[0] - 8), Math.round(out.head[1] - out.R * 0.95), 16, 4).data;
      let dark = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] < 110 && d[i + 1] < 90) dark++;
      assert.ok(dark > 40, `turn ${turn}, head ${yaw}: only ${dark} of 64 points on top of the head are hair`);
    }
});

test('the veil hides the face of the bride fully', () => {
  const a = drawn(people.dulhan.look as unknown as Look, 0),
    b = drawn({ ...(people.dulhan.look as unknown as Look), skin: '#00ff00' }, 0),
    box = [Math.round(a.out.head[0] - 25), Math.round(a.out.head[1] - 25), 50, 55] as const;
  assert.deepEqual([...a.g.getImageData(...box).data], [...b.g.getImageData(...box).data], 'the skin of the face shines through');
});

test('people who speak stay calm: the head turns and nods only a little from picture to picture', () => {
  const film = loadFilm(FILM, {}),
    near = partOf(film, buildTimeline(film, null, false), true),
    s = new Scenes(near.film.channel!.box as unknown as PaintBox, near.film.spec.scenes, near.tl, near.film.people as never);
  for (const p of s.plans)
    for (const l of p.shot.lines) {
      const tr = p.tracks.find(q => q.id === l.who);
      if (!tr) continue;
      const talk = (who: string, t: number) => (who === l.who && t >= l.start - p.shot.start && t < l.end - p.shot.start ? { line: l, open: 0.4 } : null);
      let most = 0,
        was: { yaw: number; pitch: number } | null = null;
      for (let t = l.start - p.shot.start + 0.6; t < l.end - p.shot.start; t += 1 / 12) {
        const f = s.person(p, tr, t, talk as never).face;
        if (was && !p.shot.actions.some(a => Math.abs((a as unknown as { t: number }).t - t) < 0.7)) most = Math.max(most, Math.abs(f.pitch - was.pitch) + Math.abs(f.yaw - was.yaw));
        was = f;
      }
      assert.ok(most < 2.6, `${p.shot.id}: the head of ${l.who} moves ${most.toFixed(1)} degrees in one picture`);
    }
  assert.deepEqual(checkFilm(film).filter(i => i.level === 'error'), []);
});

test('no page of the captions has one lonely word at the end of a sentence', () => {
  const film = loadFilm(FILM, {});
  for (const l of buildTimeline(film, null, false).lines as TimedLine[])
    for (const f of ['wide', 'short'] as const) {
      const pages = captionPages(l, f, 62);
      assert.equal(pages.flatMap(q => q.lines.flat().map(w => w.w)).join(' '), l.text);
      if (pages.length > 1) for (const p of pages) assert.ok(p.lines.flat().length > 1, `${l.id} ${f}: "${p.lines.flat()[0].w}" stands alone`);
    }
});

test('an arm grows out of the body: no line and no dark edge between shoulder and chest', () => {
  const plain = { ...(people.guard.look as unknown as Look), outfit: 'kurta', print: undefined, colors: ['#7d90ad', '#26324a', '#c79a3e'] },
    k = 420;
  for (const act of ['stand', 'talk', 'stop', 'swear', 'shrug', 'afraid'])
    for (const turn of [-34, 34]) {
      const c = newCanvas(620, 900),
        g = c.getContext('2d'),
        b = at(plain, act, turn),
        P = (q: V3): [number, number] => [310 + q[0] * k, 860 - q[1] * k];
      const pen = { g, P, k, line: 2.6, light: [310, -400], b, look: plain, face: { mood: 'calm', yaw: 0, pitch: 0, tilt: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, t: 1, dir: 1, size: 1 } as unknown as Pen;
      drawComic(pen, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 } as never);
      // from the middle of the shoulder to the chest at three heights: there the old drawing had the edge of a tube (0.72 and less), now it is one cloth (0.97 and more)
      const ends = comicOf(b);
      for (const side of [ends.near, ...(['talk', 'stop', 'shrug', 'afraid'].includes(act) ? [ends.far] : [])]) {
        const s = P(b[`${side}Arm`]),
          x = s[0] > 310 ? -1 : 1;
        for (const up of [-0.02, 0, 0.02]) {
          const light: number[] = [];
          for (let d = 0; d <= 0.08; d += 0.0025) {
            const q = g.getImageData(Math.round(s[0] + x * d * k), Math.round(s[1] + up * k), 1, 1).data;
            light.push(0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]);
          }
          const same = Math.min(...light) / Math.max(...light);
          assert.ok(same > 0.9, `${act} ${turn} ${side}: an edge between shoulder and chest (${same.toFixed(2)})`);
        }
      }
    }
});

test('a person is the same on the map and in the near scenes', () => {
  const film = loadFilm(FILM, {}),
    tl = buildTimeline(film, null, false),
    above = partOf(film, tl, false),
    map = new MapRenderer(above.film, above.tl, 'preview', () => ({ open: 0 }) as never),
    near = partOf(film, tl, true).film.people as unknown as Record<string, { look: Look }>;
  let seen = 0;
  for (const p of map.scenes.plans)
    for (const q of p.people) {
      if (!near[q.id]) continue;
      seen++;
      const l = q.look.near as unknown as Look;
      assert.ok(l?.comic, `${q.id} is a small doll on the map`);
      for (const w of ['skin', 'hair', 'hairColor', 'beard', 'outfit', 'build', 'age', 'sex'] as const) assert.equal(l[w], near[q.id].look[w], `${q.id}: ${w}`);
      assert.deepEqual(l.colors, near[q.id].look.colors, `${q.id}: colours`);
    }
  assert.ok(seen >= 2, 'the film shows nobody on the map');
  // other channels keep their people
  assert.ok(Object.values(sameOnMap(loadChannel(CHANNEL).box.people, undefined)).every(q => !(q.look as { near?: unknown }).near));
});

test('on the map nobody jumps from one pose into the next, and every act has a pose', () => {
  for (const n of Object.keys(MAP_ACTS)) assert.ok(POSES[calmOf(n)], n);
  for (const n of Object.keys(MAP_ACTS)) assert.ok(calmOf(n) !== 'stand' || n === 'stand' || NOT_CALM.includes(n), `"${n}" on the map only stands`);
});

// ------------------------------------------------------------------ neck, collar, folded hands, guests (the user on 31 December 2026: "coller of the shirt look weird", "fix for next all character")
const everybody = Object.entries(paintedLooks(box.people, 'comic')).map(([id, q]) => [id, q.look as unknown as Look] as const);
/** Draws somebody large, with the middle of the neck in the middle of the sheet. up = height over the hips, x = to the right, both in metres. */
function large(look: Look, act: string, turn: number, k = 420) {
  const c = newCanvas(620, 900),
    g = c.getContext('2d'),
    b = at(look, act, turn),
    P = (q: V3): [number, number] => [310 + q[0] * k, 860 - q[1] * k];
  const pen = { g, P, k, line: 1, light: [310, -400], b, look, face: { mood: 'calm', yaw: Math.abs(turn) > 110 ? 0 : turn / 4, pitch: 0, tilt: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, t: 1, dir: turn < 0 ? -1 : 1, size: 1 } as unknown as Pen;
  drawComic(pen, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 } as never);
  const n = P(b.Neck),
    colour = (x: number, up: number) => g.getImageData(Math.round(n[0] + x * k), Math.round(n[1] + (0.53 - up) * k), 1, 1).data;
  return { b, P, colour };
}

test('a collar lies round the neck: no skin beside it, below it or on the back', () => {
  let seen = 0;
  for (const [id, l] of everybody) {
    if (!['uniform', 'shirt', 'kurta', 'sherwani', 'bandi'].includes(l.outfit ?? '')) continue;
    seen++;
    const green = { ...l, skin: '#00ff00' },
      shirt = l.outfit === 'uniform' || l.outfit === 'shirt';
    for (const turn of [-26, 0, 26, 170]) {
      const { colour } = large(green, 'stand', turn),
        back = turn > 110,
        skin = (x: number, up: number) => {
          const [r, g, b] = colour(x, up);
          return g > 90 && g > 1.5 * Math.max(r, b);
        };
      for (let x = -0.12; x <= 0.12; x += 0.004)
        for (let up = 0.36; up <= (back ? 0.5 : shirt ? 0.4 : 0.44); up += 0.004) assert.ok(!skin(x, up), `${id}, turn ${turn}: skin under the collar at ${x.toFixed(3)}, ${up.toFixed(3)}`);
      if (!back) for (const s of [-1, 1]) for (let x = 0.095; x <= 0.13; x += 0.004) assert.ok(!skin(s * x, 0.51), `${id}, turn ${turn}: skin beside the collar`);
      if (!back) assert.ok(skin(0.01 * Math.sign(turn), 0.512), `${id}, turn ${turn}: the neck is hidden`);
    }
  }
  assert.ok(seen >= 8, 'nobody wears a collar');
});

test('in an open dress the skin goes on: no line where the neck ends', () => {
  for (const [id, l] of everybody) {
    if (!['saree', 'lehenga', 'kameez'].includes(l.outfit ?? '') || l.wears?.includes('ghunghat')) continue;
    for (const turn of [-26, 26]) {
      const { colour } = large(l, 'stand', turn),
        rows: number[] = [];
      // the middle one of nine points of every row: thin lines and the gold chain do not count
      for (let up = 0.49; up >= 0.44; up -= 0.0025) rows.push(Array.from({ length: 9 }, (_, i) => colour(Math.sign(turn) * 0.022 + (i - 4) * 0.005, up)).map(q => 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]).sort((x, y) => x - y)[4]);
      for (let i = 2; i < rows.length; i++) assert.ok(rows[i] / rows[i - 2] < 1.15 && rows[i] / rows[i - 2] > 0.87, `${id}, turn ${turn}: an edge across the neck (${(rows[i] / rows[i - 2]).toFixed(2)})`);
    }
  }
});

test('folded hands: each wrist stays on its own side, so the sleeves do not cross', () => {
  for (const [id, l] of everybody)
    for (const turn of [-34, 0, 34]) {
      const { b, P } = large(l, 'pray', turn, 300),
        c = comicOf(b),
        near = P(b[`${c.near}Hand`]),
        far = P(b[`${c.far}Hand`]),
        apart = ((far[0] - near[0]) * c.dir) / 300;
      assert.ok(apart > 0.03 && apart < 0.1, `${id}, turn ${turn}: the wrists are ${apart.toFixed(3)} m apart`);
    }
});

test('everybody of the box can be drawn in every pose, and every dress of the map has a dress near', () => {
  for (const name of Object.keys(MAP_CLOTHES)) assert.ok(hasNearClothes(name), `"${name}" of the map has no clothes for near scenes`);
  for (const [id, l] of everybody) {
    assert.ok(l.comic, `${id} has no comic look`);
    for (const act of Object.keys(POSES)) for (const turn of [-34, 8, 170]) assert.doesNotThrow(() => large(l, act, turn, 60), `${id}, ${act}, turn ${turn}`);
  }
});

test('guests in the background stand on their feet and have their own beat', () => {
  const all = paintGuests({ seed: 4, groups: [{ x: -100, y: 0, n: 5, tall: 90, does: 'dance' }, { x: 100, y: 4, n: 4, tall: 80 }] });
  assert.equal(all.length, 9);
  assert.ok(all.some(q => q.does === 'dance'));
  const foot = (c: (typeof all)[number]['steps'][number]) => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let y = c.height - 1; y >= 0; y--) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 150) return y;
    return 0;
  };
  for (const q of all) {
    const low = q.steps.map(foot);
    assert.ok(Math.max(...low) - Math.min(...low) <= 1, `a ${q.does} guest hops: ${low.join(' ')}`);
  }
  const beats = all.filter(q => q.does === 'dance').map(q => q.round.toFixed(3));
  assert.equal(new Set(beats).size, beats.length, 'two dancers have the same beat');
});

// ------------------------------------------------------------------ walking and running
const going = (look: Look, metres: number, o: { stride: number; run?: boolean; way?: number }) =>
  comicBody(POSES.stand, {
    look, size: 1, turn: o.way ?? 90, T: 1, seed: 3, talk: 0,
    steps: { phase: phaseAt(metres, o.stride, !!o.run), stride: o.stride, run: !!o.run, way: o.way ?? 90, much: 1 },
  });

test('a foot on the ground stays where it is, in a walk and in a run', () => {
  for (const [, l] of looks)
    for (const [run, stride, way] of [[false, 1.35, 90], [false, 1.1, -90], [false, 1.3, 40], [true, 2.2, 90]] as const)
      for (const side of ['Left', 'Right'] as const) {
        let was: number | null = null,
          stood = 0;
        for (let i = 0; i <= 200; i++) {
          const m = (i / 200) * stride * 1.5,
            b = going(l, m, { stride, run, way }),
            ball = comicOf(b).feet[side].ball,
            u = (phaseAt(m, stride, run) + (side === 'Left' ? 0 : 0.5)) % 1,
            flat = u > 0.11 && u < (run ? 0.18 : 0.35);
          // the room moves with the person: where the foot is in the room
          const x = ball[0] + m * Math.sin((way * Math.PI) / 180);
          if (flat && was !== null) {
            assert.ok(Math.abs(x - was) < 0.02, `${l.name} ${run ? 'run' : 'walk'} ${way}: the ${side} foot slides ${(x - was).toFixed(3)} m`);
            stood++;
          }
          was = flat ? (was ?? x) : null;
        }
        assert.ok(stood > 5);
      }
});

test('an arm swings against the leg of its side, and the knees bend to the front', () => {
  const l = looks[0][1];
  for (const run of [false, true]) {
    const stride = run ? 2.2 : 1.35,
      b = going(l, (0 - PASSING_AT(run)) * stride + stride, { stride, run }); // the left heel comes down
    assert.ok(b.LeftFoot[0] > b.RightFoot[0] + 0.3, 'the left foot is before the right one');
    assert.ok(b.LeftHand[0] - b.LeftArm[0] < b.RightHand[0] - b.RightArm[0] - 0.25, 'the left hand is behind the right one');
    for (let i = 0; i < 20; i++) {
      const q = going(l, (i / 20) * stride, { stride, run });
      for (const s of ['Left', 'Right'] as const) {
        const [h, k, f] = [q[`${s}UpLeg`], q[`${s}Leg`], q[`${s}Foot`]],
          u = (h[1] - k[1]) / (h[1] - f[1] || 1);
        if (u > 0 && u < 1) assert.ok(k[0] > h[0] + (f[0] - h[0]) * u - 0.01, 'the knee bends to the front');
        assert.ok(Math.min(...Object.values(comicOf(q).feet[s]).map(p => p[1])) > -0.006, 'no foot goes through the floor');
      }
    }
  }
});
const PASSING_AT = (run: boolean) => phaseAt(0, 1, run);

test('everybody makes whole steps at a human pace, and each step has one sound', () => {
  for (const len of [0.8, 2.1, 5, 9.7]) {
    const s = wholeSteps(len, strideFor(1.3, 1)),
      end = phaseAt(len, s.stride, false),
      begin = phaseAt(0, s.stride, false);
    assert.ok(Math.abs(((end - begin) * 2) % 1) < 1e-6 || Math.abs((((end - begin) * 2) % 1) - 1) < 1e-6 || Math.abs((((end - begin) * 2) % 1) + 1) < 1e-6, 'the walk ends with both feet next to each other');
    assert.equal(footfalls(len, s.stride, false).length, s.steps);
  }
  const beat = (v: number, run = false) => (2 * v) / strideFor(v, 1, { run });
  assert.ok(beat(1.3) > 1.7 && beat(1.3) < 2.2, `${beat(1.3).toFixed(2)} steps a second`);
  assert.ok(beat(3.3, true) > 2.4 && beat(3.3, true) < 3.2, `${beat(3.3, true).toFixed(2)} steps a second`);
  // an old person makes shorter steps
  assert.ok(strideFor(1.1, 1, { manner: 'old' }) < strideFor(1.1, 1) * 0.8);
});

test('a small face on the map still has open eyes', () => {
  for (const [id, l] of looks.filter(([, q]) => q.sex === 'f' && !q.wears?.includes('ghunghat'))) {
    const k = 250,
      { c, g } = sheet(160, 160),
      b = comicBody(POSES.stand, { look: l, size: 1, turn: 24, T: 1.3, seed: 3, talk: 0 }),
      h = b.Head;
    drawComic({ g, P: q => [80 + (q[0] - h[0]) * k, 80 - (q[1] - h[1]) * k], k, line: 1, light: [-900, -900], b, look: l, face: { mood: 'calm', yaw: 0, pitch: 0, tilt: 0, eye: [0, 0], lids: 1, open: 0, round: 0 }, t: 1.3, dir: 1, size: 1 }, { hands: { Left: 'rest', Right: 'rest' }, held: { Left: null, Right: null }, lag: 0 });
    const d = g.getImageData(40, 30, 80, 70).data;
    let white = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.min(d[i], d[i + 1], d[i + 2]) > 150) white++;
    assert.ok(white > 4, `${id}: only ${white} light points in the eyes`);
  }
});
