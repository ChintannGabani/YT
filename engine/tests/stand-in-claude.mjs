// Stands in for the claude program in the tests: same way of talking, no internet, no cost. What it is asked is written into STAND_IN_LOG.
import fs from 'node:fs'; import readline from 'node:readline';
const a = process.argv.slice(2), system = a[a.indexOf('--system-prompt') + 1] ?? '', mode = process.env.STAND_IN ?? '', out = o => process.stdout.write(JSON.stringify(o) + '\n'); let n = 0, broken = mode === 'broken-once';
const note = x => { if (process.env.STAND_IN_LOG) fs.appendFileSync(process.env.STAND_IN_LOG, JSON.stringify(x) + '\n'); };
note({ start: system.slice(0, 40), args: a.filter(x => x.startsWith('--')), secret: Object.keys(process.env).filter(k => /^(CLAUDE|ANTHROPIC)/i.test(k)) });
const list = (t, k) => { const m = new RegExp(`${k} times`).exec(t); return m; };
function answer(t) {
  if (/"happy"/.test(t)) return { happy: 'yes', told: 'जवाब', fair: 'yes', missed: '', share: 'yes', best: 'अंत', worst: '' };
  if (/"stay":"yes\|maybe\|no","want"/.test(t)) { n++; const no = mode === 'bored' && n === 3; return { stay: no ? 'no' : 'yes', want: 'आगे क्या?', suspect: 'हरि', sure: 40, feel: 'चिंता', surprise: n % 2 ? 'ओह' : '', unclear: '', dull: no ? 'यह लाइन' : '' }; }
  if (/"guessed"/.test(t)) return { guessed: [true, false, false, false], understood: [true, true, true, true] };
  if (/"holes"/.test(t)) return { holes: [{ part: 'hari', level: 'soft', text: 'Why did nobody call?', repair: 'One line about the phone.' }], simpler: [{ answer: 'wind', closed: 'no wind' }], real: '', ads: '', respect: '' };
  if (/"known"/.test(t)) return { known: [{ work: 'A story', same: 'a bell', risk: 'low' }], own: [], note: 'new' };
  if (/"pick"/.test(t)) return { pick: t.indexOf('NEWLINE') < t.indexOf('VERSION B') ? 'A' : 'B', why: 'x' };
  if (/"best":\[numbers\]/.test(t)) return { best: [1], why: 'x' };
  if (/"wantLong"/.test(t)) return { stay: 'yes', wantLong: 'yes', think: 'पता नहीं', why: 'x' };
  if (/"tells"/.test(t)) return { tells: Array(+/(\d+) times/.exec(t)[1]).fill(false) };
  return {};
}
if (mode === 'limit') { out({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', resetsAt: 1798736400, unifiedWindows: { five_hour: { utilization: 1, resetsAt: 1798736400 } } } }); setInterval(() => {}, 1000); }
else readline.createInterface({ input: process.stdin }).on('line', l => { const t = JSON.parse(l).message.content[0].text; note({ ask: t }); let r = JSON.stringify(answer(/could not be used/.test(t) ? '"happy"' : t)); if (broken) { broken = false; r = 'Sure! Here it is.'; } out({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', unifiedWindows: { five_hour: { utilization: 0.2, resetsAt: 1 }, seven_day: { utilization: 0.5, resetsAt: 2 } } } }); out({ type: 'result', subtype: 'success', is_error: false, result: '```json\n' + r + '\n```', usage: { output_tokens: 10 }, total_cost_usd: 0.001 }); });
