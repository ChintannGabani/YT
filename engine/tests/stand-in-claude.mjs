// Stands in for the claude program in the tests: same way of talking, no internet, no cost. What it is asked is written into STAND_IN_LOG.
import fs from 'node:fs'; import readline from 'node:readline';
const a = process.argv.slice(2), system = a[a.indexOf('--system-prompt') + 1] ?? '', mode = process.env.STAND_IN ?? '', out = o => process.stdout.write(JSON.stringify(o) + '\n'); let n = 0, broken = mode === 'broken-once';
const note = x => { if (process.env.STAND_IN_LOG) fs.appendFileSync(process.env.STAND_IN_LOG, JSON.stringify(x) + '\n'); };
note({ start: system.slice(0, 40), args: a.filter(x => x.startsWith('--')), secret: Object.keys(process.env).filter(k => /^(CLAUDE|ANTHROPIC)/i.test(k)) });
const list = (t, k) => { const m = new RegExp(`${k} times`).exec(t); return m; };
function answer(t) {
  // feelings: the first answer forgets number 2 and invents a feeling for number 3, so it is asked again
  if (/with the id of one feeling/.test(t)) { const left = /does not exist: ([\d, ]+)\./.exec(t)?.[1].split(', '); return Object.fromEntries((left ?? [...t.matchAll(/^(\d+)\. /gm)].map(m => m[1])).filter(n => left || n !== '2').map(n => [n, left ? 'whisper' : n === '3' ? 'dancing' : n === '1' ? 'suspense' : 'sad'])); }
  if (/"happy"/.test(t)) return { happy: 'yes', told: 'जवाब', fair: 'yes', missed: '', share: 'yes', best: 'अंत', worst: '', felt: 'गला भर आया', cut: 2 };
  // the reader without notes: first the script with numbers, then the wishes of the writer
  if (/^Now you see what the writer wanted/.test(t)) { const f = mode === 'lost' ? 'no' : 'yes', ids = (a, b) => [...t.slice(t.indexOf(a), t.indexOf(b)).matchAll(/^- ([\w-]+): /gm)].map(m => m[1]); return { big: f, stake: 'yes', reason: 'yes', ...(/"idea":/.test(t) ? { idea: f } : {}), title: { shown: 2, answered: 26 }, turns: ids('\nTurns:', '\nClues').map(part => ({ part, felt: f })), clues: ids('\nClues', '\n\nAnswer only').map((id, i) => ({ id, at: mode === 'lost' && !i ? 0 : 6 + i })), lost: mode === 'lost' ? 'the promise of the grandfather' : '' }; }
  if (/"big":\{"q"/.test(t)) { const KIND = ['question', 'clue', 'danger', 'turn', 'breath', 'answer', 'heart'], rows = [...t.matchAll(/^(\d+)\. /gm)].length, ids = /"part":"([\w|-]+) \(every/.exec(t)[1].split('|'), at = k => Math.max(1, Math.round(rows * k)); return { big: { q: 'घंटी कौन बजाता है?', from: 2, to: at(0.8) }, questions: [{ q: 'क्यों?', from: at(0.3), to: at(0.95) }], stake: { who: 'गाँव', loses: 'घंटाघर', until: 'कल', at: 5 }, parts: ids.map((part, i) => ({ part, kind: KIND[i % 7], new: 'x', at: at((i + 0.5) / ids.length) })), turns: [0.4, 0.6, 0.8].map(k => ({ at: at(k), was: 'a', is: 'b' })), reason: { why: 'वादा', at: at(0.9) }, names: ['हरि', 'गुड़िया'], twice: [[3, 4]] }; }
  if (/"kind":"written\|grammar/.test(t)) { const asked = [...t.matchAll(/^(\d+)\. /gm)].map(m => +m[1]); return { lines: mode === 'ear' ? [{ n: asked[0], kind: 'written', why: 'nobody says it', better: 'अच्छी लाइन' }] : [], note: 'good' }; }
  if (/"claims":\[/.test(t)) return { claims: [{ n: 1, says: 'x', state: mode === 'wrong' ? 'wrong' : 'right', source: 's1', why: 'the page says it', repair: '' }, { n: 2, says: 'y', state: 'ours', source: '', why: 'small', repair: '' }], note: 'ok' };
  if (/"stay":"yes\|maybe\|no","want"/.test(t)) { n++; const no = mode === 'bored' && n === 3; return { stay: no ? 'no' : 'yes', want: 'आगे क्या?', suspect: 'हरि', sure: 40, feel: 'चिंता', hit: n % 3 ? '' : 'ओह', unclear: '', dull: no ? 'यह लाइन' : '' }; }
  if (/"guessed"/.test(t)) return { guessed: [true, false, false, false], understood: [true, true, true, true], felt: [true, true, true, false] };
  if (/"holes"/.test(t)) return { holes: [{ part: 'hari', level: 'soft', text: 'Why did nobody call?', repair: 'One line about the phone.' }], simpler: [{ answer: 'wind', closed: 'no wind' }], real: '', ads: '', respect: '', kind: Array.from({ length: +/"ask":1 to (\d+)/.exec(t)[1] }, (_, i) => ({ ask: i + 1, ok: !(mode === 'weak-kind' && !i), part: '', why: 'x' })) };
  if (/"known"/.test(t)) return { known: [{ work: 'A story', same: 'a bell', risk: 'low' }], own: [], note: 'new' };
  if (/"pick"/.test(t)) return { pick: t.indexOf('NEWLINE') < t.indexOf('VERSION B') ? 'A' : 'B', why: 'x' };
  if (/"best":\[numbers\]/.test(t)) return { best: [1], why: 'x' };
  if (/"wantLong"/.test(t)) return { stay: 'yes', wantLong: 'yes', think: 'पता नहीं', why: 'x' };
  if (/"tells"/.test(t)) return { tells: Array(+/(\d+) times/.exec(t)[1]).fill(false) };
  return {};
}
if (mode === 'limit') { out({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', resetsAt: 1798736400, unifiedWindows: { five_hour: { utilization: 1, resetsAt: 1798736400 } } } }); setInterval(() => {}, 1000); }
else readline.createInterface({ input: process.stdin }).on('line', l => { const t = JSON.parse(l).message.content[0].text; note({ ask: t }); let r = JSON.stringify(answer(/could not be used/.test(t) ? '"happy"' : t)); if (broken) { broken = false; r = 'Sure! Here it is.'; } out({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', unifiedWindows: { five_hour: { utilization: 0.2, resetsAt: 1 }, seven_day: { utilization: 0.5, resetsAt: 2 } } } }); out({ type: 'result', subtype: 'success', is_error: false, result: '```json\n' + r + '\n```', usage: { output_tokens: 10 }, total_cost_usd: 0.001 }); });
