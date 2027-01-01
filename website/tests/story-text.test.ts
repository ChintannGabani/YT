// "Copy full story": every name, line, scene and picture must be in the copied text, and nothing of the signs of the file.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { filmStory, fullStory } from '../client/src/video/story-text.ts';

test('a story is copied whole and clean', () => {
  const c = fullStory({ title: 'x', script: '# रात\n\n## hook · शुरू\n> एक घंटी।\n**कथावाचक:** घंटी किसने बजाई?\n<!-- clue: bell -->\n**माँ:** मैंने नहीं।\n\n## end · जवाब\n**माँ:** हवा ने।\n', shorts: '# रात: Shorts\n\n## short-1 · घंटी\n**माँ:** सुनो!\n', people: [{ name: 'माँ', role: 'घर में अकेली' }, { role: 'no name' }] });
  assert.equal(c.text, 'रात\n\nपात्र\nमाँ: घर में अकेली\nकथावाचक\n\n1. शुरू\n\n(दृश्य: एक घंटी।)\nकथावाचक: घंटी किसने बजाई?\nमाँ: मैंने नहीं।\n\n2. जवाब\n\nमाँ: हवा ने।\n\nShorts\n\nShort 1: घंटी\n\nमाँ: सुनो!\n'); assert.deepEqual([c.people, c.scenes, c.lines, c.shorts], [2, 2, 3, 1]); assert.equal(fullStory({ title: 'Only this', script: '**माँ:** हाँ।' }).text, 'Only this\n\nपात्र\nमाँ\n\nमाँ: हाँ।\n');
});
test('a film without a story file is copied from its script', () => {
  const l = (name: string, text: string) => ({ id: text, who: name, name, text, at: [], start: null, end: null }); assert.equal(filmStory({ path: '', hash: '', title: 'रात', subtitle: 'एक घंटी', logline: '', people: [], error: null, scenes: [{ id: 'a', title: 'शुरू', shots: [{ id: '1', beat: '', start: null, dur: null, lines: [l('माँ', 'कौन?')] }, { id: '2', beat: '', start: null, dur: null, lines: [] }] }, { id: 'b', title: '', shots: [] }] }).text, 'रात\nएक घंटी\n\n1. शुरू\n\nमाँ: कौन?\n\n2. b\n');
});
test('every real script of this computer: no line and no name is lost', () => {
  const V = path.resolve(import.meta.dirname, '../../videos'), files = fs.globSync('*/*/story/script.md', { cwd: V }); for (const f of files) { const raw = fs.readFileSync(path.join(V, f), 'utf8'), c = fullStory({ title: '', script: raw }), left = raw.split(/\r?\n/).map(x => x.trim()).filter(x => x && !x.startsWith('<!--')); let at = 0; for (const x of left) { const want = x.replace(/^#\s+/, '').replace(/^##\s+\S+\s*·\s*/, '').replace(/^>\s*/, '').replace(/^\*\*([^*:]+):?\*\*\s*:?\s*/, '$1: '), i = c.text.indexOf(want, at); assert.ok(i >= 0, `${f}: ${x}`); at = i + want.length; } assert.doesNotMatch(c.text, /\*\*|<!--|^[#>]/m, f); }
});
