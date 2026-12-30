// Near scenes: one film with the map and with painted places (src/near.ts). Run with: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { isNear, loadChannel } from '../src/channel.ts';
import { checkFilm } from '../src/checks.ts';
import { makeRenderer } from '../src/drawing.ts';
import { filmDir, loadFilm } from '../src/film.ts';
import { hasNear, partOf } from '../src/near.ts';
import { loadFonts } from '../src/text.ts';
import { buildTimeline } from '../src/timeline.ts';
import { writeJson } from '../src/util.ts';
import { cleanFilm } from './clean.ts';

const NAME = '_neartest';
const CHANNEL = 'raaz-ka-naksha';
const quiet = () => ({ open: 0.4, wide: 0.3, round: 0.2 }) as never;

/** Map, then the gate near, then the map again. */
const spec = {
  schema: 1,
  title: 'परीक्षा',
  logline: 'A test.',
  channel: CHANNEL,
  language: 'hi',
  format: 'wide',
  titleCard: false,
  endCard: { text: 'कब?', sub: 'लिखिए', seconds: 1 },
  cast: { guard: { person: 'guard' }, waiter: { person: 'waiter' } },
  scenes: [
    {
      id: 'above',
      place: { type: 'shaadi', time: 'night' },
      actors: [{ who: 'waiter', at: 'gate-in' }],
      shots: [{ id: 'map', seconds: 1, camera: { at: 'gate', size: 'room' } }],
    },
    {
      id: 'near',
      place: { type: 'gate', time: 'night' },
      actors: [{ who: 'guard', at: 'gate-guard' }],
      shots: [{ id: 'talk', camera: { look: 'guard', size: 'half' }, lines: [{ who: 'guard', text: 'मैं यहीं था।' }] }],
    },
    { id: 'again', place: { type: 'shaadi', time: 'night' }, shots: [{ id: 'end', seconds: 3, camera: { at: 'gate', size: 'room' } }] },
  ],
};
const open = () => loadFilm(NAME, {});

before(() => {
  loadFonts();
  fs.mkdirSync(filmDir(NAME), { recursive: true });
  writeJson(path.join(filmDir(NAME), 'film.json'), spec);
});
after(() => cleanFilm(NAME));

test('a scene is near when its place is a painted place of the box', () => {
  const film = open();
  assert.equal(film.drawing, 'map');
  assert.equal(hasNear(film), true);
  assert.deepEqual(
    film.spec.scenes.map(s => isNear(film.channel, film.drawing, s.place.type)),
    [false, true, false],
  );
});

test('every painted place of the channel has a name, spots and a note', () => {
  const near = loadChannel(CHANNEL).box.paint;
  for (const id of ['gate', 'manch']) assert.ok(near[id]?.name && near[id].note && Object.keys(near[id].spots).length > 3, id);
});

test('the film is cut into two smaller films, and people who are only on the map need no painted look', () => {
  const film = open(),
    tl = buildTimeline(film, null, false),
    near = partOf(film, tl, true),
    above = partOf(film, tl, false);
  assert.deepEqual(
    near.tl.shots.map(s => s.id),
    ['talk'],
  );
  assert.deepEqual(
    above.tl.shots.map(s => s.id),
    ['map', 'end'],
  );
  assert.equal(near.film.drawing, 'paint');
  assert.ok(near.film.people.guard && !near.film.people.waiter);
  assert.deepEqual(
    checkFilm(film).filter(i => i.level === 'error'),
    [],
  );
});

test('the camera dives when the picture changes from the map to a near scene and back', () => {
  const tl = buildTimeline(open(), null, false);
  assert.deepEqual(
    tl.shots.map(s => !!s.dive),
    [false, true, true],
  );
});

test('both kinds of pictures are drawn, also in the middle of the dive', () => {
  const film = open(),
    tl = buildTimeline(film, null, false),
    r = makeRenderer(film, tl, 'preview', quiet),
    seen = new Set<string>();
  for (const s of tl.shots)
    for (const late of [0, 5, s.frames - 2]) {
      const c = r.render(s.startFrame + late),
        d = c.getContext('2d').getImageData(c.width / 2 - 60, c.height / 2 - 60, 120, 120).data;
      seen.add([...d].reduce((a, b) => a + b, 0).toString());
    }
  assert.ok(seen.size >= 8, 'every moment has its own picture');
});
