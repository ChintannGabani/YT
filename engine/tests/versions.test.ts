// The versions of a film: every finished video stays, we see what changed, and the film can go back without losing anything.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import type { Film } from '../src/film.ts';
import type { Timeline } from '../src/types.ts';

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'versions-')); process.env.STUDIO_VIDEOS = path.join(HOME, 'videos');
const V = await import('../src/versions.ts'), M = await import('../src/version-marks.ts'), T = await import('../src/takes.ts');
const dir = path.join(HOME, 'videos', 'cases', 'night'), skills = path.join(HOME, 'skills'), at = (f: string) => path.join(dir, f), put = (f: string, s: string) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), s); }, read = (f: string) => fs.readFileSync(at(f), 'utf8'), there = (f: string) => fs.existsSync(at(f));
interface S { id: string; say?: string; wav?: string; look?: string; drawn?: string; dur?: number }
const script = (shots: S[]) => `# Night\n\n## one · Dark\n\n${shots.filter(s => s.say).map(s => `**कथावाचक:** ${s.say}`).join('\n')}\n`;
/** Makes a "video": a small text, put in place of the old one like the engine does it. */
function make(shots: S[], o: { what?: 'preview' | 'final'; why?: string; work?: string; draft?: boolean; music?: string; script?: string } = {}) {
  const what = o.what ?? 'preview', scenes = [{ id: 's', shots: shots.map(s => ({ id: s.id, camera: s.look ?? 'wide', lines: s.say ? [{ id: `l-${s.id}`, who: 'narrator', text: s.say }] : [] })) }], spec = { title: 'Night', scenes, ...(o.music ? { music: o.music } : {}) }; put('film.json', JSON.stringify(spec)); put('story/script.md', o.script ?? script(shots));
  let t = 0; const list = shots.map((s, index) => { const start = t, dur = s.dur ?? 4; t += dur; return { id: s.id, index, scene: 0, spec: scenes[0].shots[index], start, dur, hash: `${s.look ?? 'wide'}${s.say ?? ''}${s.drawn ?? ''}`, lines: s.say ? [{ id: `l-${s.id}`, who: 'narrator', text: s.say, start: start + 0.5, end: start + 2, wav: o.draft ? undefined : `/c/${s.wav ?? 'a'}-${s.id}.wav` }] : [] }; });
  const file = at(`renders/night-wide-${what}.mp4`); put(`renders/new.tmp`, `${what} ${JSON.stringify(shots)}`); fs.renameSync(at('renders/new.tmp'), file);
  return V.keepVersion({ dir, tag: 'wide', spec, settings: { musicVolume: 1 } } as unknown as Film, { duration: t, draft: !!o.draft, shots: list, lines: [] } as unknown as Timeline, file, skills, { what, passed: true, why: o.why, work: o.work });
}
const A: S[] = [{ id: 'a', say: 'रात थी।' }, { id: 'b', say: 'सब सो गए।' }, { id: 'c', say: 'बत्ती गई।' }, { id: 'd' }, { id: 'e', say: 'कुर्सी ख़ाली है।' }], but = (id: string, x: Partial<S>) => A.map(s => (s.id === id ? { ...s, ...x } : s)), ns = () => V.readVersions(dir).map(v => v.n);

beforeEach(() => fs.rmSync(dir, { recursive: true, force: true })); after(() => fs.rmSync(HOME, { recursive: true, force: true }));

test('every new video is a new version, and the older video stays as it was', () => {
  assert.deepEqual(V.readVersions(dir), []); assert.equal(V.versionNow(dir, skills), null); assert.deepEqual(make(A), { n: 1, state: 'new', words: 'The first version' }); const first = fs.readFileSync(M.versionDir(dir, 1) + '/video.mp4', 'utf8');
  assert.equal(make(but('b', { look: 'near' }), { why: 'The door is  seen\nbetter' }).words, 'Other pictures in 1 shot'); assert.deepEqual(ns(), [1, 2]); assert.equal(fs.readFileSync(M.versionDir(dir, 1) + '/video.mp4', 'utf8'), first); assert.notEqual(fs.readFileSync(M.versionDir(dir, 2) + '/video.mp4', 'utf8'), first); assert.equal(V.readVersions(dir)[1].why, 'The door is seen better');
  assert.equal(make(but('b', { look: 'near' })).state, 'same', 'the same video again is no version'); assert.deepEqual(ns(), [1, 2]);
});
test('what changed, shot by shot, every shot only once', () => {
  make(A); make([...but('a', { say: 'रात बहुत काली थी।', look: 'near' }).filter(s => s.id !== 'd'), { id: 'f', say: 'नया।' }].map(s => (s.id === 'b' ? { ...s, wav: 'z' } : s.id === 'c' ? { ...s, look: 'close' } : s.id === 'e' ? { ...s, drawn: 'better' } : s)), { music: 'sad' });
  const [x, y] = V.readVersions(dir); assert.deepEqual(V.changesOf(x, y), { added: ['f'], gone: ['d'], words: ['a'], voice: ['b'], script: ['c'], drawing: ['e'], air: true }); assert.equal(V.changesInWords(x, y), '1 new shot, 1 shot taken out, new words in 1 shot, another voice in 1 shot, other pictures in 1 shot, 1 shot drawn in a better way, other music');
  assert.equal(make(A.map(s => ({ id: `n-${s.id}`, say: s.say }))).words, 'A new film: all scenes are new'); assert.equal(make(A.map(s => ({ id: `n-${s.id}`, say: s.say, drawn: 'x' }))).words, 'All pictures are drawn in a better way');
});
test('silent first, then with voices, then the final', () => { assert.equal(make(A, { draft: true }).words, 'The first version'); assert.match(make(A).words, /now with voices/); assert.equal(make(A, { what: 'final' }).words, 'Full quality'); assert.deepEqual(V.readVersions(dir).map(v => [v.what, v.silent]), [['preview', true], ['preview', false], ['final', false]]); });
test('several previews of one work of Claude are one version', () => {
  make(A, { work: 'w1' }); assert.deepEqual([make(but('b', { look: 'x' }), { work: 'w1', why: 'first try' }), make(but('b', { look: 'y' }), { work: 'w1' })].map(r => [r.n, r.state]), [[1, 'again'], [1, 'again']]); assert.equal(V.readVersions(dir)[0].why, 'first try', 'the sentence stays when the next preview has none'); assert.match(read('versions/v1/film.json'), /"camera":"y"/);
  assert.equal(make(but('b', { look: 'z' }), { work: 'w2' }).n, 2); make(but('b', { look: 'q' }), { work: 'w2', what: 'final' }); assert.deepEqual(ns(), [1, 2, 3], 'a final never takes the place of a preview'); assert.equal(make(but('b', { look: 'r' })).n, 4); assert.equal(make(but('b', { look: 's' })).n, 5, 'without a work every preview counts');
});
test('five previews stay, finals always, and two when the disk is nearly full', () => {
  make(A, { what: 'final' }); for (let i = 0; i < 7; i++) make(but('b', { look: `l${i}` })); assert.deepEqual(ns(), [1, 4, 5, 6, 7, 8]); assert.equal(make(but('b', { look: 'end' })).n, 9, 'a number is never used twice'); assert.deepEqual(ns(), [1, 5, 6, 7, 8, 9]); assert.deepEqual(V.tidy(dir, 1e9), [7, 6, 5]); assert.deepEqual(ns(), [1, 8, 9]);
});
test('what is newer than the last version: the script, the film or the voices', () => {
  const now = () => { const n = V.versionNow(dir, skills)!; return [n.script, n.film, n.voices]; }; make(A); assert.deepEqual(now(), [false, false, false]); put('story/script.md', `${script(A)}\n  \n`); assert.deepEqual(now(), [false, false, false], 'spaces are no change');
  put('story/script.md', script(but('a', { say: 'सुबह थी।' }))); assert.deepEqual(now(), [true, false, false]); assert.equal(M.scriptIsNewer(dir), true); const s = T.linesOf(dir, skills); assert.equal(s.from, 'script', 'the new line can get its voice before the film has it'); assert.ok(T.allLines(s).some(l => l.text === 'सुबह थी।'));
  const f = JSON.parse(read('film.json')); f.scenes[0].shots[0].lines[0].text = 'सुबह थी।'; put('film.json', JSON.stringify(f)); assert.deepEqual(now(), [true, true, false]); assert.equal(M.scriptIsNewer(dir), false); assert.equal(T.linesOf(dir, skills).from, 'film'); make(but('a', { say: 'सुबह थी।' })); assert.deepEqual(now(), [false, false, false]); put('voice/recorded/l-a.mp3', 'sound'); assert.deepEqual(now(), [false, false, true]);
});
test('going back: film, script and video of then, as a new version, and nothing is lost', () => {
  make(A); make(but('b', { look: 'near', say: 'सब जागे।' })); make(but('b', { look: 'near', say: 'सब जागे।' }), { what: 'final' }); const newer = read('film.json'); put('story/script.md', 'never in a version'); const b = V.goBack(dir, 1);
  assert.equal(b.version.n, 4); assert.equal(b.version.like, 1); assert.match(read('film.json'), /सब सो गए/); assert.match(read('story/script.md'), /सब सो गए/); assert.equal(read('renders/night-wide-preview.mp4'), read('versions/v1/video.mp4')); assert.ok(!there('renders/night-wide-final.mp4'), 'the newer final does not hide the older video'); assert.ok(there('versions/v3/video.mp4')); assert.equal(fs.readFileSync(path.join(b.aside, 'story', '..', 'script.md'), 'utf8'), 'never in a version');
  assert.deepEqual(V.versionNow(dir, skills), { n: 4, script: false, film: false, voices: false }); assert.equal(V.changesInWords(V.readVersions(dir)[2], V.readVersions(dir)[3]), 'The same video as version 1'); assert.equal(make(A).state, 'same');
  const c = V.goBack(dir, 2); assert.equal(read('film.json'), newer); assert.equal(c.aside, '', 'known texts are not put aside'); assert.equal(V.goBack(dir, 4).version.like, 1, 'it names the first one'); assert.throws(() => V.goBack(dir, 99), /There is no version 99/); assert.throws(() => V.goBack(dir, 6), /newest one already/); const old = read('versions/v1/video.mp4'); make(but('c', { look: 'x' })); assert.equal(read('versions/v1/video.mp4'), old, 'a new video never changes an old one');
});
test('a broken or half deleted version is left out', () => { make(A); make(but('b', { look: '1' })); make(but('b', { look: '2' })); put('versions/v2/version.json', '{ broken'); fs.rmSync(at('versions/v1/video.mp4')); assert.deepEqual(ns(), [3]); assert.equal(make(but('b', { look: '3' })).n, 4); });
