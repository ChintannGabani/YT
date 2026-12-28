// A small menu that opens at its button or at the mouse, and closes by itself.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface Item { name?: string; icon?: ReactNode; bad?: boolean; off?: boolean; line?: boolean; head?: string; row?: Item[]; on?: boolean; do?: () => void }
type Spot = { x: number; y: number; right?: boolean; up?: number };
export function MenuAt({ spot, items, onClose, label }: { spot: Spot; items: Item[]; onClose: () => void; label: string }) {
  const box = useRef<HTMLDivElement>(null), [pos, setPos] = useState<{ left: number; top: number } | null>(null), back = useRef(document.activeElement as HTMLElement | null);
  useLayoutEffect(() => { const b = box.current!.getBoundingClientRect(), left = Math.max(8, Math.min(spot.right ? spot.x - b.width : spot.x, innerWidth - b.width - 8)); let top = spot.y; if (top + b.height > innerHeight - 8) top = Math.max(8, (spot.up ?? spot.y) - b.height - 4); setPos({ left, top }); }, [spot]);
  useEffect(() => { if (pos) box.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true }); }, [pos]);
  useEffect(() => {
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) onClose(); }, key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onClose(); back.current?.focus(); return; } if (e.key === 'Tab') { onClose(); return; } if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return; e.preventDefault();
      const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = all.indexOf(document.activeElement as HTMLElement); all[e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
    };
    document.addEventListener('pointerdown', away, true); document.addEventListener('keydown', key, true); window.addEventListener('blur', onClose); window.addEventListener('resize', onClose); return () => { document.removeEventListener('pointerdown', away, true); document.removeEventListener('keydown', key, true); window.removeEventListener('blur', onClose); window.removeEventListener('resize', onClose); };
  }, [onClose]);
  return createPortal(<div ref={box} className="menu" role="menu" aria-label={label} style={pos ?? { left: 0, top: 0, visibility: 'hidden' }} onClick={e => e.stopPropagation()}>{items.map((i, k) => i.line ? <hr key={k} /> : i.row ? <div key={k} className="menu-row">{i.row.map(r => <button key={r.name} type="button" role="menuitem" className={r.on ? 'at' : ''} disabled={r.off} onClick={() => { onClose(); r.do?.(); }}>{r.icon}<span className="cut" lang="hi">{r.name}</span></button>)}</div> : i.head ? <h4 key={k}>{i.head}</h4> : <button key={k} type="button" role="menuitem" className={i.bad ? 'bad' : i.on ? 'at' : ''} disabled={i.off} onClick={() => { onClose(); i.do?.(); }}>{i.icon}<span className="cut">{i.name}</span></button>)}</div>, document.fullscreenElement ?? document.body);
}
/** Gives a menu to any button: const m = useMenu(items, 'More'); <button {...m.button}>…</button>{m.menu} */
export function useMenu(items: () => Item[], label: string, right = true) {
  const [spot, setSpot] = useState<Spot | null>(null), close = useRef(() => setSpot(null)).current;
  const at = (e: { currentTarget: Element }) => { const b = e.currentTarget.getBoundingClientRect(); setSpot(s => (s ? null : { x: right ? b.right : b.left, y: b.bottom + 6, right, up: b.top })); };
  return { button: { onClick: (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); at(e); }, 'aria-haspopup': 'menu' as const, 'aria-expanded': !!spot }, onContext: (e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); setSpot({ x: e.clientX, y: e.clientY }); }, menu: spot ? <MenuAt spot={spot} items={items()} onClose={close} label={label} /> : null, open: !!spot };
}
