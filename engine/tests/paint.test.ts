// The painted look (library/paint) and the box of the horror channel. Run with: npm test
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { ACTS, WALKS, poseOf, sizeOf } from '../library/paint/acts.ts';
import { PERSON_ACTIONS, PLACE_ACTIONS } from '../library/paint/check.ts';
import { JOINTS, bodyAt, contacts, facing, listMoves, loadMove, openBody, stepAt } from '../library/paint/moves.ts';
import { BEARDS, HAIR, OUTFITS, PRINTS, WEARS, cloth } from '../library/paint/people.ts';
import { MOODS, type Look } from '../library/paint/pen.ts';
import { paintingsOf, timesOf } from '../library/paint/place.ts';
import type { PaintBox } from '../library/paint/scene.ts';
import { paintStaging } from '../library/paint/sound.ts';
import { THINGS } from '../library/paint/things.ts';
import { AMBIENCE, SFX } from '../src/audio/sfx.ts';
import { listChannels, loadChannel } from '../src/channel.ts';
import { checkFilm } from '../src/checks.ts';
import { makeRenderer } from '../src/drawing.ts';
import { filmDir, loadFilm } from '../src/film.ts';
import { movement } from '../src/moving.ts';
import { loadFonts } from '../src/text.ts';
import { buildTimeline } from '../src/timeline.ts';
import { findTool } from '../src/tools.ts';
import { ROOT, readJson, writeJson } from '../src/util.ts';
import type { FilmSpec } from '../src/types.ts';
import { cleanFilm } from './clean.ts';

const NAME = '_painttest';
const CHANNEL = 'mitti-ke-putle';
const EXAMPLE = path.join(ROOT, '..', '.claude', 'skills', CHANNEL, 'references', 'every-move.json');

type Spec = FilmSpec & Record<string, any>;
const quiet = () => ({ open: 0.4, wide: 0.3, round: 0.2 }) as never;
const box = () => loadChannel(CHANNEL).box as unknown as PaintBox;
const looks = () =>
  Object.fromEntries(Object.entries(box().people).map(([id, p]) => [id, { ...p.look, name: id }])) as Record<string, Look>;

/** A small film in two shots: the potter paints while he speaks, then the watchman walks. */
const base = (): Spec =>
  ({
    schema: 1,
    title: 'परीक्षा',
    language: 'hi',
    channel: CHANNEL,
    titleCard: false,
    cast: { kumhar: { person: 'kumhar' }, chowkidar: { person: 'chowkidar' } },
    scenes: [
      {
        id: 's',
        place: { type: 'chaak', time: 'night' },
        mood: 'scary',
        actors: [{ who: 'kumhar', at: 'gaddi', act: 'paint', hold: 'kuchi', left: 'putla:meera' }],
        shots: [
          {
            id: 'a',
            camera: { look: 'kumhar', size: 1.4 },
            lines: [{ id: 'n1', who: 'kumhar', text: 'रात को रंग उतर गया।' }],
            actions: [
              { at: 'n1:रंग', do: 'lights', to: 'lalten', value: 'off' },
              { at: 'n1:रंग', do: 'lights', to: 'bhatti', value: 'off' },
            ],
          },
        ],
      },
      {
        id: 'g',
        place: { type: 'gali', time: 'night', weather: 'fog' },
        mood: 'scary',
        actors: [{ who: 'chowkidar', at: [-1.45, 0], face: 'right', hold: 'lathi', left: 'lalten' }],
        shots: [
          {
            id: 'b',
            seconds: 4,
            camera: { look: 'chowkidar', size: 'wide' },
            actions: [{ at: 0, who: 'chowkidar', do: 'walk', to: 'khidki-ke-pehle', speed: 0.9 }],
          },
          { id: 'c', seconds: 2, camera: { look: [1, 0], size: 'full' }, actions: [{ at: 0.1, who: 'chowkidar', do: 'drop' }] },
        ],
      },
    ],
  }) as unknown as Spec;

const load = (change: (s: Spec) => void = () => {}) => {
  const s = base();
  change(s);
  writeJson(path.join(filmDir(NAME), 'film.json'), s);
  return loadFilm(NAME);
};

const issues = (level: 'error' | 'warn', change: (s: Spec) => void = () => {}) =>
  checkFilm(load(change))
    .filter(i => i.level === level)
    .map(i => `${i.where} ${i.text}`)
    .join('\n');
const errors = (change?: (s: Spec) => void) => issues('error', change);
const warnings = (change?: (s: Spec) => void) => issues('warn', change);

const clean = () => cleanFilm(NAME);
before(() => {
  clean();
  loadFonts();
});
after(clean);

test('the horror channel opens in the painted look, and its old clay look still opens too', () => {
  assert.ok(listChannels().includes(CHANNEL));
  assert.equal(loadChannel(CHANNEL).drawing, 'paint');
  assert.equal(loadChannel(CHANNEL, 'clay').drawing, 'clay');
});

test('every person of the town can be drawn: clothes, hair, beard and what they wear are known', () => {
  const { voices, host, narrator } = loadChannel(CHANNEL) as unknown as { voices: Record<string, unknown>; host: string; narrator: string };
  assert.ok(box().people[host]);
  assert.ok(voices[narrator]);
  for (const [id, { look: l, name, note, voice }] of Object.entries(box().people) as [string, any][]) {
    assert.ok(name && note && voices[voice], id);
    if (l.outfit) assert.ok(OUTFITS.includes(l.outfit), `${id}: ${l.outfit}`);
    if (l.hair) assert.ok(HAIR.includes(l.hair), `${id}: ${l.hair}`);
    if (l.beard) assert.ok(BEARDS.includes(l.beard), `${id}: ${l.beard}`);
    if (l.print) assert.ok(PRINTS.includes(l.print), `${id}: ${l.print}`);
    for (const w of l.wears ?? []) assert.ok(WEARS.includes(w), `${id}: ${w}`);
  }
});

test('the dead have no colour: all their clothes are grey', () => {
  for (const look of Object.values(looks()))
    for (let i = 0; i < 6; i++) {
      const n = parseInt(cloth({ ...look, ghost: true }, i).slice(1), 16),
        rgb = [n >> 16, (n >> 8) & 255, n & 255];
      assert.ok(Math.max(...rgb) - Math.min(...rgb) < 20, `${look.name}, cloth ${i}`);
    }
});

test('every recording is a person of a real size, and it goes round without a jump', () => {
  for (const name of listMoves()) {
    const m = loadMove(name),
      first = bodyAt(m, 0, { tall: 1, wide: 1 }),
      last = bodyAt(m, m.seconds - 1 / m.fps, { tall: 1, wide: 1 });
    for (const j of JOINTS) assert.ok(first[j].every(Number.isFinite), `${name}: ${j}`);
    if (!m.once)
      for (const j of ['Head', 'LeftHand', 'RightFoot'] as const)
        assert.ok(Math.hypot(...first[j].map((v, i) => v - last[j][i])) < 0.17, `${name}: ${j} jumps`);
    if (/^(stand|walk|talk|wait)/.test(name) && !name.endsWith('-old'))
      assert.ok(first.HeadEnd[1] > 1.35 && first.HeadEnd[1] < 2, `${name}: ${first.HeadEnd[1].toFixed(2)} m tall`);
  }
});

test('who walks does not slide: one foot always stands still on the ground', () => {
  for (const name of ['walk', 'walk-careful', 'walk-old']) {
    const m = loadMove(name),
      step = 0.02;
    assert.ok(contacts(m).length >= 2, `${name}: steps`);
    for (let d = 0; d < m.travel; d += step) {
      const a = bodyAt(m, stepAt(m, d), { tall: 1, wide: 1 }),
        b = bodyAt(m, stepAt(m, d + step), { tall: 1, wide: 1 });
      const slides = (['LeftToeBase', 'RightToeBase'] as const).map(j => Math.abs(b[j][2] - a[j][2] + step));
      assert.ok(Math.min(...slides) < step * 0.75, `${name} at ${d.toFixed(2)} m: ${slides.map(v => v.toFixed(3)).join(' ')}`);
    }
  }
});

test('people turn their open side to us', () => {
  const away = listMoves().filter(n => Math.abs(facing(loadMove(n))) > 25);
  assert.ok(away.includes('creep'));
  for (const name of away)
    for (const turn of [60, -60]) {
      const m = loadMove(name),
        toUs = (b: { fwd: number[] }) => b.fwd[2];
      let open = 0,
        plain = 0;
      for (let i = 0; i < 12; i++) {
        open += toUs(openBody(m, (i / 12) * m.seconds, { turn }));
        plain += toUs(bodyAt(m, (i / 12) * m.seconds, { turn: Math.abs(turn) * Math.sign(facing(m)) }));
      }
      assert.ok(open > plain - 0.01, `${name}, ${turn}: ${(open / 12).toFixed(2)} against ${(plain / 12).toFixed(2)}`);
    }
});

test('every act and every way of walking gives a whole body, for the living and the dead', () => {
  const all = Object.values(looks());
  assert.ok(Object.keys(ACTS).length > 50);
  Object.keys(ACTS).forEach((name, i) => {
    for (const t of [0, 0.5, 2.2])
      for (const turn of [-50, 30]) {
        const look = all[i % all.length],
          { b } = poseOf(name, { t, T: 3 + t, seed: i, size: sizeOf(look), turn, look });
        for (const j of JOINTS) assert.ok(b[j].every(Number.isFinite), `${name}: ${j}`);
        for (const j of ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot'] as const)
          assert.ok(b[j][1] > -0.06, `${name}: ${j} is under the ground`);
        for (const s of ['Left', 'Right'] as const)
          assert.ok(Math.hypot(...b[`${s}Hand`].map((v, k) => v - b[`${s}Arm`][k])) < 0.72, `${name}: the arm is too long`);
      }
  });
  for (const w of Object.values(WALKS)) assert.ok(loadMove(w.move).travel > 0.3 && w.speed > 0, w.move);
  assert.ok(MOODS.includes('scared') && THINGS.lalten.light);
});

test('every painted place is complete: spots, sounds, lamps, light of the hour, and its sheets can be painted', () => {
  for (const [id, p] of Object.entries(box().paint)) {
    assert.ok(timesOf(p).includes('night'), id);
    assert.ok(Object.keys(p.spots).length >= 4, id);
    for (const [name, s] of Object.entries(p.spots))
      assert.ok(s.note && (name.startsWith('bahar') || (s.x >= p.reach[0] - 0.5 && s.x <= p.reach[1] + 0.5)), `${id}: ${name}`);
    for (const s of [...(p.sounds ?? []), ...(p.noises ?? [])]) {
      const n = typeof s === 'string' ? s : s.name;
      assert.ok(AMBIENCE[n] || SFX[n], `${id}: sound ${n}`);
    }
    for (const s of p.life ?? []) assert.ok(SFX[s], `${id}: sound ${s}`);
    const sheets = paintingsOf(id, p, box().marks[id], looks(), true);
    assert.ok(Object.keys(sheets).length >= 4, id);
    for (const [name, s] of Object.entries(sheets)) assert.ok(s.c.width > 20 && s.S > 0, `${id}: ${name}`);
  }
});

test('the check explains mistakes', () => {
  assert.equal(errors(), '');
  assert.match(
    errors(x => {
      x.scenes[0].actors![0].at = 'gadi';
    }),
    /gaddi/,
  );
  assert.match(
    errors(x => {
      x.scenes[0].shots[0].actions![0].do = 'lightz';
    }),
    /lights/,
  );
  assert.match(
    errors(x => {
      (x.scenes[0].shots[0].actions![0] as any).to = 'laltenn';
    }),
    /lalten/,
  );
  assert.match(
    errors(x => {
      (x.scenes[0].actors![0] as any).act = 'pant';
    }),
    /paint/,
  );
  assert.match(
    errors(x => {
      (x.scenes[0].actors![0] as any).left = 'putla';
    }),
    /putla:meera/,
  );
  assert.match(
    errors(x => {
      (x.scenes[0].place as any).type = 'kuan';
    }),
    /no painted place "kuan"[^]*Painted until now/,
  );
  assert.match(
    errors(x => {
      (x.scenes[0].place as any).time = 'morning';
    }),
    /not painted for "morning"/,
  );
});

test('the check warns when the picture stands still, or when somebody speaks and nobody does anything', () => {
  assert.doesNotMatch(warnings(), /stands still|Nobody does anything/);
  const still = (x: Spec) => {
    x.scenes[0].actors![0] = { who: 'kumhar', at: 'gaddi', act: 'floor' } as never;
    x.scenes[0].shots[0].actions = [];
  };
  assert.match(warnings(still), /Nobody does anything while we hear/);
  assert.match(
    warnings(x => {
      x.scenes[1].shots[0].actions = [];
    }),
    /stands still from 0\.0 s to 4\.0 s/,
  );
  assert.match(
    warnings(x => {
      (x.scenes[1].shots[0].camera as any).look = [6, 0];
      (x.scenes[1].shots[0].camera as any).size = 'half';
      x.scenes[1].shots[0].actions = [{ at: 0.5, who: 'chowkidar', do: 'mood', value: 'scared' }] as never;
    }),
    /does not show "chowkidar"/,
  );
});

test('the example shows every action and every painted place, and it is a valid script', () => {
  const spec = readJson<Spec>(EXAMPLE),
    used = new Set(spec.scenes.flatMap(s => (s.shots ?? []).flatMap(x => (x.actions ?? []).map(a => a.do))));
  writeJson(path.join(filmDir(NAME), 'film.json'), spec);
  assert.deepEqual(
    checkFilm(loadFilm(NAME)).filter(i => i.level === 'error'),
    [],
  );
  assert.deepEqual(
    [...Object.keys(PERSON_ACTIONS), ...Object.keys(PLACE_ACTIONS)].filter(a => !used.has(a)),
    [],
  );
  assert.deepEqual(
    Object.keys(box().paint).filter(p => !spec.scenes.some(s => (s.place as { type: string }).type === p)),
    [],
  );
});

test('a step is heard when the foot comes down, a lamp that falls breaks, and the title is silent', () => {
  const f = load(),
    tl = buildTimeline(f, null, false),
    st = paintStaging(f, tl),
    names = (id: string) => st.cues(tl.shots.find(s => s.id === id)!);
  const steps = names('b').filter(c => c.name === 'step-mud');
  assert.ok(steps.length >= 4 && steps.length <= 8, `${steps.length} steps in 4 seconds`);
  for (let i = 1; i < steps.length - 1; i++) assert.ok(steps[i].t - steps[i - 1].t > 0.35, 'steps come one after the other');
  const broken = names('c').find(c => c.name === 'glass-break');
  assert.ok(broken && broken.t > 0.3 && broken.t < 0.9, 'the lamp needs a moment to fall');
  const t = load(x => {
      x.titleCard = { shot: 'c', seconds: 2 };
      x.scenes[1].shots[1].actions = [];
    }),
    tt = buildTimeline(t, null, false);
  assert.deepEqual(
    paintStaging(t, tt)
      .cues(tt.shots[2])
      .map(c => c.name)
      .filter(n => !['match', 'blow'].includes(n)),
    [],
  );
});

/** How light the picture is, without the line of the captions. */
const brightness = (r: ReturnType<typeof makeRenderer>, frame: number) => {
  const d = r
    .render(frame)
    .getContext('2d')
    .getImageData(0, 0, r.W, Math.round(r.H * 0.75)).data;
  let sum = 0,
    n = 0;
  for (let i = 0; i < d.length; i += 40) {
    sum += d[i] + d[i + 1] + d[i + 2];
    n += 3;
  }
  return sum / n;
};
test('when lamp and fire go out the picture gets darker, but it is never only black', () => {
  const f = load(),
    tl = buildTimeline(f, null, false),
    r = makeRenderer(f, tl, 'preview', quiet),
    s = tl.shots[0],
    off = s.actions.find(a => a.do === 'lights')!.t;
  const before = brightness(r, s.startFrame + Math.round((off - 0.2) * tl.fps)),
    dark = brightness(r, s.startFrame + Math.round(Math.min(s.dur - 0.1, off + 0.8) * tl.fps));
  assert.ok(dark < before * 0.85, `${before} and ${dark}`);
  assert.ok(dark > 2, `${dark}`);
});

test('the same second always gives the same picture, so several programs can draw one film', () => {
  const f = load(),
    tl = buildTimeline(f, null, false),
    at = tl.shots[1].startFrame + 30,
    picture = (warm: number[]) => {
      const r = makeRenderer(f, tl, 'preview', quiet);
      for (const n of warm) r.render(n);
      return Buffer.from(r.render(at).getContext('2d').getImageData(0, 0, r.W, r.H).data.buffer);
    };
  const a = picture([]),
    b = picture([tl.shots[1].startFrame, tl.shots[2].startFrame + 5]);
  let far = 0;
  for (let i = 0; i < a.length; i++) far = Math.max(far, Math.abs(a[i] - b[i]));
  assert.ok(far <= 3, `the largest difference is ${far} of 255`);
});

test('the inspector sees if a picture lives: a camera that slides over a still picture does not count', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moving-')),
    file = (n: string) => path.join(dir, `${n}.mp4`);
  const make = (n: string, source: string, filter: string) =>
    execFileSync(findTool('ffmpeg'), [
      '-v',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      source,
      '-vf',
      filter,
      '-t',
      '3',
      '-pix_fmt',
      'yuv420p',
      file(n),
    ]);
  try {
    make('slides', 'testsrc2=s=1200x540:r=24', "trim=end_frame=1,loop=-1:1,setpts=N/24/TB,crop=960:540:x='t*32':y=0");
    make('lives', 'life=s=240x136:mold=10:r=24:ratio=0.35:life_color=white', 'scale=960:544:flags=neighbor');
    const slides = await movement(file('slides')),
      lives = await movement(file('lives'));
    assert.ok(slides.still > 0.9 && slides.pauses.length === 1, `slides: ${JSON.stringify(slides)}`);
    assert.ok(lives.still < 0.1 && lives.pauses.length === 0, `lives: ${JSON.stringify(lives)}`);
  } finally {
    for (const n of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, n));
    fs.rmdirSync(dir);
  }
});
