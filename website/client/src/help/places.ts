// Finds the real places on the page: for the light of the tour and for the small map in "Explain this page".

/** Can the user see it? The window itself does not count: it only explains the page behind it. */
const shown = (e: HTMLElement) => { if (e.closest('dialog')) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.right > 1 && b.left < innerWidth - 1 && getComputedStyle(e).visibility !== 'hidden'; };
/** "at" is a CSS selector, or "=Words" for a button or a heading that begins with these words, also "area =Words". With " | " the first one counts that is there. A heading stands for its whole box. */
export function place(at = ''): HTMLElement | null {
  for (const one of at.split(' | ').filter(Boolean)) {
    const [area, words] = one.split('=').map(s => s.trim()), e = [...document.querySelectorAll<HTMLElement>(words ? `${area || '#main'} :is(button, a, h2, h3, summary, label)` : area)].find(x => shown(x) && (!words || x.textContent!.trim().startsWith(words)));
    if (e) return words && /^H[23]$/.test(e.tagName) ? e.closest<HTMLElement>('.card') ?? e : e;
  }
  return null;
}

/** One block of the small map. "k" is what it stands for, and the class that colours it. */
export interface Block { k: 'side' | 'card' | 'pic' | 'part' | 'word' | 'sun'; x: number; y: number; w: number; h: number }
export interface Sketch { w: number; h: number; blocks: Block[]; /** the place of every step; "more": further down than the map reaches */ at: ({ x: number; y: number; more: boolean } | null)[] }
const IN = '#main ', PARTS: [Block['k'], string][] = [['side', 'aside.side'], ['word', '.side nav a, .brand b'], ['part', '.side nav a.active, .switcher, .find'],
  ['card', ['.card', '.column', '.folder-card', '.file-card', '.g-card', '.empty'].map(s => IN + s).join()], ['pic', ['.cover', '.screen', '.file-pic', '.tile-pic', '.sheet img', '.banner', '.thumbs img'].map(s => IN + s).join()],
  ['part', ['.btn:not(.sun)', '.segment', '.input', '.chip', '.search', '.cal-day', '.cal-chip', '.works button', '.do-row button', '.picks button', '.story-row', '.need', '.thread-row', '.set-row', '.s-line', '.v-line', '.f-row', '.titles li', '.g-line'].map(s => IN + s).join()], ['word', ['h1', 'h2', 'h3', '.tabs a', '.tabs button'].map(s => IN + s).join()], ['sun', `${IN}.btn.sun, .top .btn.sun`]];
/** Measures the page that lies behind the window and makes a small map of it. Nothing is drawn by hand, so the map is always right. */
export function sketch(steps: (string | undefined)[]): Sketch | null {
  const main = document.querySelector<HTMLElement>('#main'), w = innerWidth; if (!main || w < 900) return null; const top = main.getBoundingClientRect().top, blocks: Block[] = [];
  const at = (e: Element, words = false) => { const r = document.createRange(); if (words) r.selectNodeContents(e); const b = (words ? r : e).getBoundingClientRect(); return { x: b.left, y: b.top + (main.contains(e) ? main.scrollTop : 0), w: b.width, h: b.height }; };
  const all = steps.map(s => { const e = place(s); return e ? at(e) : null; }), far = Math.max(0, ...all.map(b => (b ? b.y + Math.min(b.h, 160) : 0))), h = Math.round(Math.min(Math.max(innerHeight, Math.min(top + main.scrollHeight, far + 60)), w * 1.04));
  for (const [k, sel] of PARTS) for (const e of document.querySelectorAll<HTMLElement>(sel)) { if (blocks.length > 420) break; if (!shown(e)) continue; const b = at(e, k === 'word'), box = e.parentElement?.closest('.card, .column'), o = box && at(box); if (b.w < 7 || b.h < 5 || b.y > h || (o && (b.x + b.w > o.x + o.w + 3 || b.y + b.h > o.y + o.h + 3))) continue; blocks.push({ k, ...b, ...(k === 'side' && { h }) }); }
  return { w, h, blocks, at: all.map(b => (b ? { x: b.x, y: Math.min(b.y, h), more: b.y > h - 20 } : null)) };
}
