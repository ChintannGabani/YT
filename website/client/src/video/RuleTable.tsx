// The story rules, every rule one time: what was found about it, where, and what the repair is (engine/library/stories/rules).
import { Check, CircleAlert, Minus, OctagonX } from 'lucide-react';
import { followed, type RuleRow, type TaleReport, type TraceRow } from '../../../shared/types.ts';
import { clock, plural } from '../app/lib.ts';

const LOOKED = { counted: 'the engine counted', listener: 'a listener heard it one time', editor: 'an editor read it', tracer: 'somebody followed it through the lines' } as const;
export function RuleTable({ r, onGo, partName }: { r: TaleReport; onGo: (part: string) => void; partName: (r: TaleReport, id: string) => string }) {
  const all = r.table ?? []; if (!all.length) return null; const bad = all.filter(x => x.state === 'stop' || x.state === 'weak'), open = all.filter(x => x.state === 'open').length, rest = all.filter(x => !bad.includes(x)), kept = all.filter(x => x.state === 'ok').length;
  return <div><h3>The {all.length} story rules</h3><p className="small soft">{kept} of {all.length} are kept{open ? `, ${plural(open, 'rule')} not checked yet` : ''}. Every new story and every change is checked with them{r.set ? ` (${r.set})` : ''}.{r.read === null && r.set ? ' The writer did not open them for this story.' : r.read && !r.read.fits ? ` The writer read an older version (${r.read.set}).` : ''}{r.rounds ? ` Repairs: ${r.rounds.used} of ${r.rounds.of} rounds.` : ''}</p>
    {bad.length ? <ul className="asks small">{bad.map(x => <Row key={x.id} x={x} r={r} onGo={onGo} partName={partName} />)}</ul> : null}
    {rest.length ? <details className="small"><summary>{bad.length ? `Show the other ${rest.length}` : 'Show all of them'}</summary><ul className="asks small">{rest.map(x => <Row key={x.id} x={x} r={r} onGo={onGo} partName={partName} />)}</ul></details> : null}</div>;
}
function Row({ x, r, onGo, partName }: { x: RuleRow; r: TaleReport; onGo: (part: string) => void; partName: (r: TaleReport, id: string) => string }) {
  return <li className={x.state === 'ok' ? 'ok' : x.state === 'stop' ? 'no' : ''}>{x.state === 'ok' ? <Check size={16} /> : x.state === 'stop' ? <OctagonX size={16} /> : x.state === 'weak' ? <CircleAlert size={16} /> : <Minus size={16} />}<span><b>{x.name}</b>{x.state === 'none' ? ' (not needed in this story)' : x.state === 'open' ? ' (nobody looked yet)' : ''}{x.part ? <>, <button type="button" className="as-link" lang="hi" onClick={() => onGo(x.part)}>{partName(r, x.part)}</button></> : null}
    {x.line ? <small lang="hi">“{x.line}”</small> : null}{x.why ? <small lang="hi">{x.why}</small> : null}{x.repair ? <small lang="hi">Repair: {x.repair}</small> : null}{x.also.map((a, i) => <small key={i} lang="hi">Also: {a}</small>)}{x.by.length ? <small className="faint">Who looked: {x.by.map(b => LOOKED[b as keyof typeof LOOKED] ?? b).join(', ')}</small> : null}</span></li>;
}

const WRONG = { contradiction: 'Two things do not fit', gap: 'Never answered', taste: 'In order, could be nicer', '': '' } as const;
/** Phones, promises, fears, ways and leads, followed through the whole story by somebody who gets only the spoken lines. */
export function Followed({ r, onGo, partName }: { r: TaleReport; onGo: (part: string) => void; partName: (r: TaleReport, id: string) => string }) {
  const { all, open, fine } = followed(r), wrong = open.filter(x => x.how !== 'taste').length; if (!all.length) return null; const row = (x: TraceRow, i: number) => <Thread key={i} x={x} name={partName(r, x.part)} onGo={onGo} />;
  return <div><h3>Followed from the beginning to the end</h3><p className="small soft">A second reader, who does not know the plan, followed {plural(all.length, 'thing')} through the lines. {wrong ? `${wrong} ${wrong === 1 ? 'is' : 'are'} still open.` : 'Nothing is open.'}</p>
    {open.length ? <ul className="asks small">{open.map(row)}</ul> : null}{fine.length ? <details className="small"><summary>Show the {fine.length} that are in order</summary><ul className="asks small">{fine.map(row)}</ul></details> : null}</div>;
}
function Thread({ x, name, onGo }: { x: TraceRow; name: string; onGo: (part: string) => void }) {
  return <li className={x.ok ? 'ok' : x.how === 'contradiction' ? 'no' : ''}>{x.ok ? <Check size={16} /> : x.how === 'contradiction' ? <OctagonX size={16} /> : x.how === 'gap' ? <CircleAlert size={16} /> : <Minus size={16} />}<span><b lang="hi">{x.who ? `${x.who}: ` : ''}{x.what}</b>, {clock(x.at)} <button type="button" className="as-link" lang="hi" onClick={() => onGo(x.part)}>{name}</button>
    {x.ok ? null : <small>{WRONG[x.how]}</small>}{x.line ? <small lang="hi">“{x.line}”</small> : null}{x.then ? <small lang="hi">Answered by: “{x.then}”</small> : null}{x.why ? <small lang="hi">{x.why}</small> : null}{!x.ok && x.repair ? <small lang="hi">Repair: {x.repair}</small> : null}</span></li>;
}
