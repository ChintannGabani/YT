// "Explain this page": one big window for every page. What is it for, step by step, everything you can do, good to know.
// The words are in words.ts, the small pictures in pictures.tsx, the look in styles/help.css. The map on the left is measured from the real page.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Lightbulb, LocateFixed, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { useStatusQuery, useVideoQuery } from '../app/api.ts';
import { cx, plural } from '../app/lib.ts';
import { close, useApp, useSend, walk } from '../app/store.ts';
import { Btn, IconBtn, Named } from '../ui/parts.tsx';
import { Icon, Picture } from './pictures.tsx';
import { place, sketch, type Sketch } from './places.ts';
import { HELP, helpId, helpUrl, type Sort } from './words.ts';

/** Four colours with a meaning, the same on every page. */
const SORT: Record<Sort, [tone: string, word: string]> = { see: ['t-blue', 'look'], make: ['t-orange', 'make'], change: ['t-violet', 'change'], safe: ['t-green', 'keep safe'] };

/** The page behind the window, small, with the number of every step at its real place. The numbers hang on strings from the picture of the page, like puppets from the hand of the Sutradhar. */
function PageMap({ m, hot, onHot }: { m: Sketch; hot: number; onHot: (i: number) => void }) {
  const pen = useRef<SVGSVGElement>(null), [hand, setHand] = useState<{ x: number; y: number; turn: number; px: number } | null>(null), r = m.w * 0.037, put: { i: number; x: number; y: number; more: boolean }[] = [];
  for (const [i, p] of m.at.entries()) { if (!p) continue; let x = Math.max(r * 1.1, p.x + r * 0.35), y = Math.min(m.h - r * 1.7, Math.max(r * 1.1, p.y + r * 0.35)); while (put.some(o => Math.hypot(o.x - x, o.y - y) < r * 2.05)) x += r * 0.5; if (x > m.w - r) { x = m.w - r * 1.1; y += r * 2.1; } put.push({ i, x, y, more: p.more }); }
  useLayoutEffect(() => {      // where the strings begin: under the picture of the page. They turn only below the sentence, so they never cross a word.
    const s = pen.current!, side = s.closest('.ex-side')!, look = () => { const c = s.getScreenCTM(), t = side.querySelector('.ex-mark')!.getBoundingClientRect(), p = side.querySelector('p')!.getBoundingClientRect(); if (!c?.a) return; setHand({ x: (t.left + t.width / 2 - c.e) / c.a, y: (t.bottom - c.f) / c.a, turn: (p.bottom - c.f) / c.a, px: 1 / c.a }); }, o = new ResizeObserver(look); look(); o.observe(side); return () => o.disconnect();
  }, [m]);
  const order = [...put].sort((a, b) => a.x - b.x || a.y - b.y), string = (p: { i: number; x: number; y: number }) => { const h = hand!, x = h.x + (order.findIndex(o => o.i === p.i) - (put.length - 1) / 2) * 6 * h.px, d = p.y - r - h.turn; return `M${x} ${h.y}V${h.turn}C${x} ${h.turn + d * 0.62} ${p.x} ${h.turn + d * 0.3} ${p.x} ${p.y - r}`; };
  return <figure className="ex-map"><svg ref={pen} viewBox={`0 0 ${m.w} ${m.h}`} aria-hidden="true"><clipPath id="ex-sheet"><rect width={m.w} height={m.h} rx={m.w * 0.038} /></clipPath><g clipPath="url(#ex-sheet)"><rect className="m-sheet" width={m.w} height={m.h} />{m.blocks.map((b, i) => (b.k === 'word' ? <rect key={i} className="m-word" x={b.x} y={b.y + b.h * 0.24} width={b.w} height={b.h * 0.5} rx={b.h * 0.2} /> : <rect key={i} className={`m-${b.k}`} x={b.x} y={b.y} width={b.w} height={b.h} rx={b.k === 'side' ? 0 : Math.min(b.h / 3, b.k === 'card' ? 20 : 12)} />))}</g>
    {hand ? put.map(p => <path key={p.i} className={cx('m-string', hot === p.i && 'hot')} d={string(p)} pathLength={1} style={{ '--i': p.i } as React.CSSProperties} />) : null}
    {put.map(p => <g key={p.i} className={cx('m-at', hot === p.i && 'hot')} style={{ transformOrigin: `${p.x}px ${p.y}px`, '--i': p.i } as React.CSSProperties} onPointerEnter={() => onHot(p.i)} onPointerLeave={() => onHot(-1)}><circle cx={p.x} cy={p.y} r={r} /><text x={p.x} y={p.y} dy=".36em" fontSize={r * 1.22}>{p.i + 1}</text>{p.more ? <path d={`M${p.x - r * 0.45} ${p.y + r * 1.22}l${r * 0.45} ${r * 0.4}l${r * 0.45} ${-r * 0.4}`} /> : null}</g>)}</svg>
    <figcaption>{put.length ? 'Your page, small. The numbers are the steps.' : 'Your page, small.'}</figcaption></figure>;
}

export function Help() {
  const { pathname, search } = useLocation(), video = /^\/videos\/([^/]+\/[^/]+)/.exec(pathname)?.[1] ?? '', { data } = useVideoQuery(video, { skip: !video }), id = helpId(pathname, search, data?._id === video ? data : undefined), h = HELP[id], { data: st } = useStatusQuery(), phone = !!st?.phone, send = useSend(), go = useNavigate(), drawer = useApp(s => s.ui.narrow);
  const box = useRef<HTMLDialogElement>(null), text = useRef<HTMLDivElement>(null), [map, setMap] = useState<Sketch | null>(null), [found, setFound] = useState(0), [hot, setHot] = useState(-1), steps = useMemo(() => h.steps.filter(s => !phone || !s.pc), [h, phone]), can = h.can.filter(c => !phone || !c.pc), shut = () => { send(close()); };
  useLayoutEffect(() => { const d = box.current!; if (!d.open) d.showModal(); text.current?.focus({ preventScroll: true }); return () => d.close(); }, []);      // "layout": it closes while it is still in the page, so the keyboard goes back to the button
  useEffect(() => {      // the page behind may still be loading, so the map is measured a few times
    text.current?.scrollTo(0, 0); setHot(-1); let last = ''; const look = () => { setFound(steps.filter(s => place(s.at)).length); const m = sketch(steps.map(s => s.at)), now = JSON.stringify(m); if (now !== last) { last = now; setMap(m); } }, ts = [0, 300, 800, 1600, 3000].map(t => setTimeout(look, t));
    window.addEventListener('resize', look); return () => { ts.forEach(clearTimeout); window.removeEventListener('resize', look); };
  }, [steps, drawer]);
  const show = () => { const stops = steps.map((s, i) => ({ title: s.do, text: s.how, at: s.at, no: i + 1 })).filter(s => place(s.at)); if (stops.length) send(walk(stops)); else shut(); };
  return <dialog ref={box} className={cx('explain', `t-${h.tone}`)} aria-labelledby="ex-name" onCancel={e => { e.preventDefault(); shut(); }} onPointerDown={e => { if (e.target === e.currentTarget) { const b = e.currentTarget.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) shut(); } }}>
    <aside className="ex-side" key={`side ${id}`}><header><h2 id="ex-name">{h.name}</h2><span className="ex-mark"><Icon n={h.icon} size={29} /></span></header><p>{h.line}</p>{map ? <PageMap m={map} hot={hot} onHot={setHot} /> : null}</aside>
    <div className="ex-main"><IconBtn label="Close (Esc)" className="ex-x" onClick={shut}><X size={20} /></IconBtn><div ref={text} className="ex-text" tabIndex={-1} key={`text ${id}`}>
      <section className="ex-band"><h3>Step by step</h3><ol className="ex-steps">{steps.map((s, i) => <li key={s.do} className={cx(hot === i && 'hot')} style={{ '--i': i } as React.CSSProperties} onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(-1)}><b className="ex-no num">{i + 1}</b><div><h4><Icon n={s.icon} size={18} /><span><Named>{s.do}</Named></span></h4><p><Named>{s.how}</Named></p></div><Picture p={s.pic} /></li>)}</ol></section>
      <section className="ex-band ex-can"><header><h3>All you can do here</h3><p>{(['see', 'make', 'change', 'safe'] as const).filter(k => can.some(c => c.sort === k)).map(k => <span key={k} className={SORT[k][0]}><i />{SORT[k][1]}</span>)}</p></header><ul>{can.map(c => <li key={c.name} className={SORT[c.sort][0]}><i><Icon n={c.icon} size={19} /></i><div><h4><Named>{c.name}</Named></h4><p><Named>{c.text}</Named></p></div></li>)}</ul></section>
      <section className="ex-band ex-know"><span className="ex-lamp"><Lightbulb size={25} /></span><div><h3>Good to know</h3><ul>{h.tips.map(t => <li key={t}><Named>{t}</Named></li>)}</ul>{h.keys && !phone ? <dl>{h.keys.map(([k, t]) => <div key={k}><dt>{k.split(' ').map(x => <kbd key={x}>{x}</kbd>)}</dt><dd>{t}</dd></div>)}</dl> : null}</div></section>
    </div><footer className="ex-foot">{h.next ? <button type="button" className="ex-next" onClick={() => void go(helpUrl(h.next!, video))}><small>Next page</small><b>{HELP[h.next].name}</b><ArrowRight size={17} /></button> : null}<span className="grow" />{id === 'guide' ? null : <Btn kind="plain" icon={<BookOpen size={17} />} onClick={() => { shut(); void go('/guide'); }}>Whole guide</Btn>}{found ? <Btn kind="sun" icon={<LocateFixed size={18} />} title={`A light goes to ${plural(found, 'place')} on this page`} onClick={show}>Show me on the page</Btn> : null}</footer></div></dialog>;
}
