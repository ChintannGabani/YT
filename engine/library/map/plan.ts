// The plan of a place on paper, seen from straight above: blue pencil lines, walls in ink, room names by hand.
// The detective draws it first; then the walls rise from it. The same drawing lies as a small sheet on the table.
import type { Ctx } from '../../src/draw.ts';
import { rng } from '../../src/util.ts';
import type { Brush, Part } from './kit.ts';
import type { PlaceDef } from './world.ts';

const PEN = '#27325e', INKY = '#2a1c1a', RED = '#b8262a';
/** Draws the plan in model metres: x to the right, y downwards. */
export function drawPlan(c: Ctx, D: Brush, def: PlaceDef, o: { parts?: Part[]; wallT?: number; paper?: string; names?: boolean; sure?: number } = {}) {
  const [x0, y0, x1, y1] = def.board, w = x1 - x0, h = y1 - y0, t = o.wallT ?? def.wall?.t ?? 0.2, r = rng(def.id), j = (k = 0.04) => (r() - 0.5) * 2 * k;
  D.surface(c, 'paper', o.paper ?? '#ead9b5', w, h, x0, y0);
  // folds of a sheet that was in a pocket
  for (const [a, b, c2, d] of [[x0 + w / 3, y0, x0 + w / 3, y1], [x0 + w * 2 / 3, y0, x0 + w * 2 / 3, y1], [x0, y0 + h / 2, x1, y0 + h / 2]]) { c.strokeStyle = 'rgba(90,60,30,0.28)'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(a, b); c.lineTo(c2, d); c.stroke(); c.strokeStyle = 'rgba(255,250,230,0.5)'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(a + 0.07, b + 0.07); c.lineTo(c2 + 0.07, d + 0.07); c.stroke(); }
  c.strokeStyle = 'rgba(70,110,160,0.24)'; c.lineWidth = D.lw(0.018, 0.5); c.beginPath(); for (let x = x0 + 1; x < x1; x++) { c.moveTo(x, y0); c.lineTo(x, y1); } for (let y = y0 + 1; y < y1; y++) { c.moveTo(x0, y); c.lineTo(x1, y); } c.stroke();
  /** A line drawn by hand: twice, never fully straight. */
  const hand = (a: number, b: number, e: number, f: number, lw: number, col: string, over = 0.16) => { const l = Math.hypot(e - a, f - b) || 1, ux = (e - a) / l, uy = (f - b) / l; c.strokeStyle = col; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { c.lineWidth = D.lw(lw * (i ? 0.55 : 1)); c.beginPath(); c.moveTo(a - ux * over * r() + j(), b - uy * over * r() + j()); c.quadraticCurveTo((a + e) / 2 + j(0.07), (b + f) / 2 + j(0.07), e + ux * over * r() + j(), f + uy * over * r() + j()); c.stroke(); } };
  for (const a of def.areas ?? []) { const [ax, ay, bx, by] = a.rect; c.fillStyle = 'rgba(120,90,50,0.1)'; c.fillRect(ax, ay, bx - ax, by - ay); c.save(); c.setLineDash([0.3, 0.22]); c.strokeStyle = 'rgba(39,50,94,0.45)'; c.lineWidth = D.lw(0.035); c.strokeRect(ax, ay, bx - ax, by - ay); c.restore(); }
  // furniture as light outlines
  if (o.parts) { const seen = new Set<string>(); for (const p of o.parts) { const b = p.b, a = (b[3] - b[0]) * (b[4] - b[1]); if (p.name === 'wall' || p.name === 'opening' || p.name === 'window' || p.name === 'lights' || p.name === 'desk-lamp' || b[2] < -0.1 || b[2] > 1.2 || a < 0.05 || a > 40 || b[0] < x0 || b[1] < y0 || b[3] > x1 || b[4] > y1) continue; const key = [b[0], b[1], b[3], b[4]].map(v => v.toFixed(1)).join(); if (seen.has(key)) continue; seen.add(key); c.strokeStyle = 'rgba(39,50,94,0.42)'; c.lineWidth = D.lw(0.03, 0.6); c.strokeRect(b[0], b[1], b[3] - b[0], b[4] - b[1]); } }
  // walls: two ink lines, filled with strokes; doors as a gap with a quarter circle
  const open = def.openings ?? [], line = (a: number, b: number, e: number, f: number) => {
    const across = Math.abs(b - f) < 0.01, from = across ? Math.min(a, e) : Math.min(b, f), to = across ? Math.max(a, e) : Math.max(b, f), at = across ? b : a, holes = open.filter(q => Math.abs((across ? q.at[1] : q.at[0]) - at) < 0.35 && (across ? q.at[0] : q.at[1]) > from && (across ? q.at[0] : q.at[1]) < to).map(q => { const m = across ? q.at[0] : q.at[1], ww = q.w ?? (q.kind === 'double' || q.kind === 'gate' ? 1.9 : 1.1); return [m - ww / 2, m + ww / 2, q.kind === 'window' ? 1 : 0] as const; }).sort((p, q) => p[0] - q[0]);
    const piece = (p: number, q: number, win: boolean) => { c.fillStyle = win ? 'rgba(80,130,190,0.35)' : 'rgba(42,28,26,0.5)'; if (across) c.fillRect(p, at - t / 2, q - p, t); else c.fillRect(at - t / 2, p, t, q - p); for (const s of [-1, 1]) if (across) hand(p, at + s * t / 2, q, at + s * t / 2, 0.055, INKY, 0.1); else hand(at + s * t / 2, p, at + s * t / 2, q, 0.055, INKY, 0.1); };
    let p = from; for (const [a1, b1, win] of holes) { piece(p, a1, false); if (win) piece(a1, b1, true); else { c.strokeStyle = PEN; c.lineWidth = D.lw(0.045); c.beginPath(); const l = b1 - a1; if (across) { c.moveTo(a1, at); c.lineTo(a1, at + l); c.arc(a1, at, l, Math.PI / 2, 0, true); } else { c.moveTo(at, a1); c.lineTo(at + l, a1); c.arc(at, a1, l, 0, Math.PI / 2); } c.stroke(); } p = b1; } piece(p, to, false);
  };
  for (const q of def.rooms) { const [a, b, e, f] = q.rect, s = q.sides ?? 'nesw'; if (s.includes('n')) line(a, b, e, b); if (s.includes('s')) line(a, f, e, f); if (s.includes('w')) line(a, b, a, f); if (s.includes('e')) line(e, b, e, f); }
  for (const q of def.walls ?? []) line(...q);
  if (o.names !== false) for (const q of def.rooms) if (q.name) { const [a, b, e, f] = q.rect; D.text(c, q.name, (a + e) / 2, (b + f) / 2, Math.min(1.05, (f - b) * 0.24), { color: PEN, font: 'StudioHand', fit: (e - a) * 0.84 }); }
  // name of the place, north
  D.text(c, def.name, x0 + w * 0.5, y1 - h * 0.09, h * 0.075, { color: RED, font: 'StudioHand' }); hand(x0 + w * 0.36, y1 - h * 0.045, x0 + w * 0.64, y1 - h * 0.05, 0.07, RED);
  const nx = x1 - w * 0.07, ny = y1 - h * 0.14, nr = h * 0.055; c.strokeStyle = PEN; c.lineWidth = D.lw(0.05); c.beginPath(); c.arc(nx, ny, nr, 0, 7); c.stroke(); c.fillStyle = PEN; c.beginPath(); c.moveTo(nx, ny - nr * 1.5); c.lineTo(nx + nr * 0.35, ny); c.lineTo(nx - nr * 0.35, ny); c.fill(); c.beginPath(); c.moveTo(nx, ny + nr * 1.2); c.lineTo(nx + nr * 0.3, ny); c.lineTo(nx - nr * 0.3, ny); c.stroke();
}
