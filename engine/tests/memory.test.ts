// The drawing processes must not fill the memory of the computer (31 December 2026: three of them took 17 GB and Linux closed the browser, VS Code and the website).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import type { Painter } from '../src/drawing.ts';
import { ShortMemory, forgetful } from '../src/forget.ts';
import { memoryFor, myTurn } from '../src/render.ts';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'turn-')), file = path.join(dir, 'drawing.json');
after(() => fs.rmSync(dir, { recursive: true, force: true }));

test('cut-outs that nobody uses any more are forgotten, used ones stay', () => {
  const m = new ShortMemory<string | null>(); let most = 0;
  for (let i = 0; i < 200; i++) { m.set(`size ${i}`, 'x'); m.get('always') ?? m.set('always', 'y'); most = Math.max(most, m.size); m.next(); }
  assert.ok(most <= 4, `${most} things were kept`); assert.equal(m.get('always'), 'y');
  m.set('nothing to see', null); assert.equal(m.get('nothing to see'), null); m.clear(); assert.equal(m.size, 0); m.next(); assert.equal(m.size, 0);
});
test('the map gets the short memory, alone and beside near scenes; other drawings are left alone', () => {
  const alone = { stage: { masks: new Map() } }, beside = { map: { stage: { masks: new Map() } } };
  forgetful(alone as unknown as Painter)(); forgetful(beside as unknown as Painter)(); forgetful({} as Painter)();
  assert.ok(alone.stage.masks instanceof ShortMemory); assert.ok(beside.map.stage.masks instanceof ShortMemory);
});
test('the stage of the map still has the store that is replaced', () => {
  assert.match(fs.readFileSync(path.join(import.meta.dirname, '..', 'library', 'map', 'stage.ts'), 'utf8'), /private masks = new Map/, 'Stage.masks has a new name: change src/forget.ts too, or the memory grows again');
});
test('all processes together stay below the free memory', () => {
  for (const free of [6e9, 10e9, 16e9]) for (const n of [1, 2, 3]) assert.ok(memoryFor(n, free) * n <= free, `${n} processes with ${free / 1e9} GB`);
  assert.ok(memoryFor(1, 64e9) <= 2e9);
});
test('only one film is drawn at a time, and a program that was closed does not block the next', async () => {
  const first = await myTurn('one', file, 10); let second = false; const wait = myTurn('two', file, 10).then(done => { second = true; return done; });
  await new Promise(ok => setTimeout(ok, 80)); assert.equal(second, false); first(); (await wait)(); assert.equal(fs.existsSync(file), false);
  fs.writeFileSync(file, JSON.stringify({ pid: 2 ** 22 + 7, film: 'closed in the middle' })); (await myTurn('three', file, 10))(); assert.equal(fs.existsSync(file), false);
});
