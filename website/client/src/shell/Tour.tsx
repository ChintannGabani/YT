// The short tour: eight stops with a light on the real place. It starts once by itself on Home; Settings and the guide start it again.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { useSaveSettingsMutation, useStatusQuery } from '../app/api.ts';
import { cx } from '../app/lib.ts';
import { tour, useApp, useSend } from '../app/store.ts';
import { Btn, IconBtn, Logo } from '../ui/parts.tsx';

/** "at" is the place on the page. On a small screen the menu is closed, then the light goes to the menu button. */
const STOPS: { title: string; text: string; at?: string }[] = [
  { title: 'Welcome', text: 'From here you manage all your channels: ideas, stories, videos, texts for YouTube and files. This tour takes about one minute.' },
  { title: 'Choose a channel', text: 'Each channel has its own colour. Choose one, and every page shows only that channel. "All channels" shows everything.', at: '.switcher' },
  { title: 'The pages', text: 'Ideas, stories, videos, calendar and files are on top. The engine, your notes and the channels are below. The number shows how many wait there.', at: '.side nav' },
  { title: 'Start here every day', text: 'This list shows which video needs you now. Each line has the button for the next step.', at: '.needs' },
  { title: 'Make something new', text: 'A story with Claude, a video, an idea, a channel, or files from Windows. You can also drop files on any page.', at: 'header.top .btn.sun' },
  { title: 'Find anything', text: 'Press Ctrl K on any page. It finds videos, ideas, files and also words inside a story.', at: '.find' },
  { title: 'The engine', text: 'It draws, speaks and renders your videos. Here you see if it is free, or how far it is.', at: 'header.top .pill' },
  { title: 'The guide', text: 'Every feature is explained there, with examples. You can start this tour again in the guide and in Settings.', at: '.side footer .to-guide' },
];
const PAD = 7, GAP = 16;
type Spot = { x: number; y: number; w: number; h: number } | null;
const seen = (s?: string) => { const e = s ? document.querySelector<HTMLElement>(s) : null, b = e?.getBoundingClientRect(); return e && b && b.width > 0 && b.right > 1 && b.left < innerWidth - 1 && getComputedStyle(e).visibility !== 'hidden' ? e : null; };

function Stop({ n }: { n: number }) {
  const send = useSend(), go = useNavigate(), box = useRef<HTMLDialogElement>(null), card = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null), [save] = useSaveSettingsMutation(), s = STOPS[n], last = n === STOPS.length - 1, [spot, setSpot] = useState<Spot>(null), [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const end = (to?: string) => { send(tour(null)); void save({ toured: true }); if (to) void go(to); }, move = (d: number) => { if (n + d >= STOPS.length) end(); else if (n + d >= 0) send(tour(n + d)); };
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); return () => d.close(); }, []); useEffect(() => { next.current?.focus({ preventScroll: true }); }, [n]);
  useLayoutEffect(() => {
    const look = () => {
      const e = s.at ? seen(s.at) ?? (s.at.startsWith('.side') || s.at === '.switcher' ? seen('header.top .burger') : null) : null, c = card.current!, W = innerWidth, H = innerHeight, w = c.offsetWidth, h = c.offsetHeight; if (e && s.at === '.needs') e.scrollIntoView({ block: 'nearest' });
      if (!e) { setSpot(null); setPlace({ left: (W - w) / 2, top: Math.max(12, (H - h) / 2) }); return; }
      const b = e.getBoundingClientRect(), x = Math.max(4, b.left - PAD), y = Math.max(4, b.top - PAD), r = { x, y, w: Math.min(W - 4, b.right + PAD) - x, h: Math.min(H - 4, b.bottom + PAD) - y }, keep = (v: number, size: number, all: number) => Math.min(Math.max(12, v), Math.max(12, all - size - 12)); setSpot(r);
      const right = r.x + r.w + GAP, under = r.y + r.h + GAP, left = r.x - GAP - w, over = r.y - GAP - h;      // beside it if there is room, else below, above, or over its lower part
      if (r.x < 40 && right + w < W) setPlace({ left: right, top: keep(r.y, h, H) }); else if (under + h < H) setPlace({ left: keep(r.x + r.w / 2 - w / 2, w, W), top: under }); else if (right + w < W) setPlace({ left: right, top: keep(r.y, h, H) }); else if (left > 12) setPlace({ left, top: keep(r.y, h, H) }); else setPlace({ left: keep(r.x + r.w / 2 - w / 2, w, W), top: over > 12 ? over : H - h - 12 });
    };
    look(); const t = setInterval(look, 400); window.addEventListener('resize', look); return () => { clearInterval(t); window.removeEventListener('resize', look); };      // the page under it may still be loading
  }, [s]);
  return <dialog ref={box} className="tour" aria-label="Tour of the website" onCancel={e => { e.preventDefault(); end(); }} onKeyDown={e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
    <i className={cx('tour-light', !spot && 'none')} style={spot ? { left: spot.x, top: spot.y, width: spot.w, height: spot.h } : undefined} aria-hidden="true" />
    <div ref={card} className={cx('tour-card', !s.at && 'first')} style={place ? { left: place.left, top: place.top } : { visibility: 'hidden' }}><header>{s.at ? null : <Logo size={46} />}<h2 className="grow" aria-live="polite">{s.title}</h2><IconBtn label="Close the tour (Esc)" className="s" onClick={() => end()}><X size={17} /></IconBtn></header><p>{s.text}</p>
      <div className="tour-dots" role="img" aria-label={`Stop ${n + 1} of ${STOPS.length}`}>{STOPS.map((x, i) => <i key={x.title} className={i === n ? 'at' : i < n ? 'done' : ''} />)}</div>
      <footer>{n ? <Btn kind="plain" icon={<ArrowLeft size={16} />} onClick={() => move(-1)}>Back</Btn> : <Btn kind="plain" onClick={() => end()}>Not now</Btn>}<span className="grow" />{last ? <Btn onClick={() => end('/guide')}>Open the guide</Btn> : null}<button ref={next} type="button" className="btn sun" onClick={() => move(1)}>{last ? 'Done' : n ? 'Next' : 'Start'}{last ? null : <ArrowRight size={16} />}</button></footer></div></dialog>;
}
export function Tour() {
  const n = useApp(s => s.ui.tour), send = useSend(), { pathname } = useLocation(), go = useNavigate(), { data: st } = useStatusQuery(), asked = useRef(false);
  useEffect(() => { if (asked.current || !st?.db || pathname !== '/') return; asked.current = true; if (!st.settings.toured && !st.phone && !document.querySelector('dialog[open]')) send(tour(0)); }, [st, pathname, send]);
  useEffect(() => { if (n !== null && pathname !== '/') void go('/'); }, [n]);      // eslint-disable-line
  return n === null ? null : <Stop n={n} />;
}
