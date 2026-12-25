// Scripture and text cards: "as the Purana says" (added 2026-12-22). The verse, the page, the source and the diagrams
// that explain a teaching, drawn our own way: old paper (patra) and leather plaques with lamp light, never a copy of
// another channel's cards. All exported through St (stage.js).
//
// Every card is fixed to the SCREEN (it never moves with the camera) and lays itself out for the frame: a Short
// (1080x1920: centred at o.x, o.y, scale o.s) or a long video (1920x1080: centred at o.lx, o.ly, scale o.ls). It is drawn
// AFTER the stage light (main.js), so it is never dimmed and a dissolve fades it with its shot. o.now: draw at once.
// o.k (0..1) is the entrance (pass seg(lt, a, a + 0.5)): the card pops and fades in. o.show (0..1) reveals a list's
// rows / a diagram's parts in turn (default 1: all shown).
//
//   shloka(text, o)            a verse on old paper: o.src (the source line on top), text (Sanskrit, '\n' between
//                              lines), o.mean (the meaning under it), o.u (0..1: the verse writes itself in ink), o.mu
//                              (0..1: the meaning fades in), o.w
//   shlokaWords(words, o)      word by word: words = [['धर्मः', 'righteousness'], ...]; o.u (0..1) walks through the words:
//                              the current word glows and its meaning appears under it; o.src, o.mean (shown at the end)
//   page(o)                    a book page in our own type: o.title, o.ref ('3.16'), o.lines (the text, one string per
//                              line), o.hl (a line index or [from, to]: the highlighted lines), o.hk (0..1: the highlight
//                              sweeps across), o.fill (faint lines of script above and below), o.num (page number)
//   scan(file, o)              a PUBLIC-DOMAIN page scan (a book printed before 1929, e.g. archive.org) on a mount:
//                              list the file in script.json "images"; o.hl [x, y, w, h] (fractions) + o.hk, o.cap,
//                              o.zoom (0..1: moves in on the highlight)
//   sourceTag(text, o)         a small leather tag in the top corner: "गरुड़ पुराण · 3.16" (automatic from a line's "src")
//   readTag(kind, o)           'text' = "the text says" · 'ours' = "our reading" (automatic from a line's "read")
//   steps(items, o)            a numbered board of steps; o.cur (the lit step; earlier ones ticked), o.title
//   bigNumber(text, o)         a huge number on a plaque ("84,00,000", "3,000 वर्ष"): o.label, o.u (0..1 counts up), o.sub
//   question(text, o)          the question of the video / of a part: o.kicker ('प्रश्न')
//   nameBar(text, o)           a name strip at the top left: o.sub (a second line: Devanagari, a title)
//   wordWheel(items, o)        words round a centre (witnesses, elements, avatars): o.centre, o.show (0..1: they appear in turn),
//                              o.lit (an index or list of indexes that glow)
//   contrast(left, right, o)   two columns face to face (fool / wise, poor / rich): o.titles [l, r], o.foot, o.show (rows)
//   compass(o)                 the four directions round a walled city with four gates: o.lit 'N' | 'E' | 'S' | 'W' | [..],
//                              o.label
//   yugaLine(o)                the four ages on one line: o.at (0..4, the marker), o.prop (widths 4:3:2:1), o.legs
//                              (dharma's legs under each age), o.label
//   ageClock(o)                a dial whose hand moves to midnight: o.frac (0..1 of the turn, 1 = midnight), o.label
//   skyLine(o)                 signs on a line with sun, moon and planets on it: o.signs [names], o.bodies [{ at, kind:
//                              'sun' | 'moon' | 'planet' | 'star', label }], o.label
//   rankList(items, o)         a list that writes itself one by one: o.title, o.hl (the red one), o.num (numbered), o.show (0..1: row by row)
//   sourceTree(top, items, o)  one book made from several: o.show, o.hl
//   lineage(nodes, o)          a family tree: nodes [{ name, parent (index), hl }]; o.show (generation by generation)
//   mapCard(o)                 old Bharatavarsha (land, Himalaya, rivers; no modern borders): o.places ['कुरुक्षेत्र',
//                              'द्वारका', ...] (see PLACES), o.route (dotted line through them, o.u 0..1), o.hl, o.label
//   pagesFan(o)                a stack of manuscript leaves fanning out: o.show, o.label
//   mythText(myth, text, o)    "people say" (struck out at o.u > 0.4) vs "the text says" (ticked)
//   quote(text, o)             a character's line in big quotes: o.who
//   chapter(num, title, o)     a part title for long videos: o.kicker ('भाग')
//   subChip(o)                 a small Subscribe chip with a bell (once in a long video)
// Language: labels are Hindi, or English when the voice is English (set from script.json at boot: setLang()).
import { ctx, W, H, TAU, clamp, lerp, rnd, noise, rgba, shade, mixc, softEll, eob, eo, eio, CAM, VIEW } from './lib.js';
import { leather, inkLine, band, holes, ellPts, holeRosette, INK } from './leather.js';
import { flame } from './puppet.js';
import { SND } from './sound.js';

const HEAD = (px) => `${px}px Yatra, Poppins, sans-serif`;
const BODY = (px, w = 600) => `${w} ${px}px Poppins, Yatra, sans-serif`;
const PAPER = '#E9D7A6', INKC = '#2A1208', RED = '#9A2414', CREAM = '#FFE7A8', GOLD = '#F3C66A', MAROON = '#5A1A12';
const pop = (k) => Math.max(0.001, eob(clamp(k)));

// ───────────── language ─────────────
export const LANG = { en: false };
export function setLang(script) {
  const v = String(script?.voice || ''); LANG.en = script?.lang ? script.lang === 'en' : /^(a|b)[mf]_/.test(v);
}
const L = (hi, en) => (LANG.en ? en : hi);

// ───────────── drawn after the stage light ─────────────
/** main.js sets OVER.defer in a film: cards queue here and are drawn after the stage light, with their shot's alpha */
export const OVER = { defer: false, shot: 0, q: [] };
export function over(fn, o = {}) {
  if (OVER.defer && !o.now) { OVER.q.push({ fn, shot: OVER.shot }); return; }
  fn();
}
/** draw the queue: alphaOf(shotIndex) gives each card's alpha (a dissolve fades the old shot's cards out) */
export function flushOver(alphaOf = () => 1) {
  const q = OVER.q; OVER.q = [];
  for (const it of q) { const a = alphaOf(it.shot); if (a <= 0.003) continue; SND.tag = it.shot; ctx.save(); ctx.globalAlpha *= a; it.fn(); ctx.restore(); }
}

/** the card's place on the screen: a Short at (o.x, o.y) × o.s; a long video at (o.lx, o.ly) × o.ls */
function place(o, dy, fn) {
  ctx.save();
  if (o.raw) ctx.translate(o.x ?? 0, o.y ?? 0);
  else {
    ctx.setTransform(CAM.base || new DOMMatrix());
    if (VIEW.long) { const s = o.ls ?? 0.86; ctx.translate(o.lx ?? W / 2, o.ly ?? H / 2 + 40); ctx.scale(s, s); }
    else { const s = o.s ?? 1; ctx.translate(o.x ?? 540, o.y ?? dy); ctx.scale(s, s); }
  }
  const k = o.k ?? 1; if (k <= 0) { ctx.restore(); return; }
  ctx.globalAlpha *= clamp(k * 3); const p = pop(k); ctx.scale(p, p);
  fn(); ctx.restore();
}
/** a card function with n leading arguments, then its options o */
// ls: a tall card's default scale in a long video (the 16:9 frame is only 1080 high)
const card = (n, dy, draw, ls) => (...args) => { let o = args[n] || {}; if (ls && o.ls == null) o = { ...o, ls }; const a = args.slice(0, n); over(() => place(o, o.y ?? dy, () => draw(...a, o)), o); };

// ───────────── text tools ─────────────
export function wrap(text, maxW, font) {
  ctx.font = font; const out = [];
  for (const para of String(text ?? '').split('\n')) {
    let cur = '';
    for (const w of para.split(' ')) { const nx = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(nx).width > maxW) { out.push(cur); cur = w; } else cur = nx; }
    out.push(cur);
  }
  return out;
}
/** the biggest size (≤ px) at which text fits maxW in at most maxLines lines */
function fit(text, px, maxW, maxLines, F = HEAD) {
  for (let s = px; s > 18; s -= 2) { const ls = wrap(text, maxW, F(s)); if (ls.length <= maxLines && ls.every((l) => ctx.measureText(l).width <= maxW)) return [s, ls]; }
  return [18, wrap(text, maxW, F(18))];
}
/** text that writes itself in ink from the left (u 0..1), with a warm nib of light at its edge */
const SEG = new Intl.Segmenter('hi', { granularity: 'grapheme' });
function inkText(s, x, y, u = 1, col = INKC, align = 'center') {
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = col;
  if (u >= 1) { ctx.fillText(s, x, y); return; }
  if (u <= 0) return;
  const w = ctx.measureText(s).width, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, px = parseFloat(ctx.font.match(/(\d+)px/)?.[1] || 40);
  // reveal whole letters only (a Hindi "ि" is drawn before its letter: a pixel clip would show it alone)
  const edges = [0]; let pre = '';
  for (const g of SEG.segment(s)) { pre += g.segment; edges.push(ctx.measureText(pre).width); }
  let cut = 0; for (const e of edges) if (e <= w * u + 0.5) cut = e;
  ctx.save(); ctx.beginPath(); ctx.rect(x0 - 4, y - px * 1.2, cut + 4, px * 2.4); ctx.clip(); ctx.fillText(s, x, y); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(x0 + cut, y, px * 0.5, px * 0.7, '#FFC870', 0.5); ctx.restore();
}
/** several lines writing in one after another, u over all of them (by width) */
function inkLines(lines, x, y0, lh, u, col, font) {
  ctx.font = font; const ws = lines.map((l) => Math.max(1, ctx.measureText(l).width)), tot = ws.reduce((a, b) => a + b, 0);
  let acc = 0; lines.forEach((l, i) => { const a = acc / tot, b = (acc + ws[i]) / tot; acc += ws[i]; inkText(l, x, y0 + i * lh, clamp((u - a) / (b - a || 1)), col); });
}
function lotusRule(y, w, col = RED) {   // a little lotus between two lines: the divider of our verse cards
  ctx.save(); ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 2;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 34, y); ctx.lineTo(s * w / 2, y); ctx.stroke(); }
  ctx.fillStyle = rgba(col, 0.85);
  for (const [a, l] of [[-0.9, 16], [0, 22], [0.9, 16]]) { ctx.save(); ctx.translate(0, y + 6); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(7, -l * 0.5, 0, -l); ctx.quadraticCurveTo(-7, -l * 0.5, 0, 0); ctx.fill(); ctx.restore(); }
  ctx.restore();
}

// ───────────── the two surfaces ─────────────
/** old paper with a deckled edge, a double red rule, punched rosettes in the corners (centred on 0, 0) */
export function patra(w, h, o = {}) {
  const pts = [], st = 46, wob = (i) => (rnd(i * 7.3 + (o.seed ?? 1)) - 0.5) * 7;
  let i = 0;
  for (let x = -w / 2; x < w / 2; x += st) pts.push([x, -h / 2 + wob(i++)]);
  for (let y = -h / 2; y < h / 2; y += st) pts.push([w / 2 + wob(i++), y]);
  for (let x = w / 2; x > -w / 2; x -= st) pts.push([x, h / 2 + wob(i++)]);
  for (let y = h / 2; y > -h / 2; y -= st) pts.push([-w / 2 + wob(i++), y]);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, w * 0.75, h * 0.75, '#FFC870', 0.28); ctx.restore();
  leather(pts, { col: o.col || PAPER, poly: true, edge: 5, holes: 0, glow: 0.9, deco: (I, B) => {
    for (let k = 0; k < 9; k++) softEll(B.x0 + rnd(k * 3.1 + 2) * B.w, B.y0 + rnd(k * 5.7) * B.h, 40 + rnd(k) * 90, 30 + rnd(k * 2) * 60, '#A07A40', 0.1);
    ctx.strokeStyle = rgba(RED, 0.55); ctx.lineWidth = 2.6; ctx.strokeRect(-w / 2 + 26, -h / 2 + 26, w - 52, h - 52);
    ctx.lineWidth = 1.2; ctx.strokeRect(-w / 2 + 35, -h / 2 + 35, w - 70, h - 70);
  } });
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) holeRosette(sx * (w / 2 - 17), sy * (h / 2 - 17), 6, 6, 1.6);
}
/** a dark leather plaque with gold bands (questions, numbers, lists) */
export function plaque(w, h, o = {}) {
  const r = 22, pts = [[-w / 2 + r, -h / 2], [w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r]];
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, w * 0.8, h * 0.8, '#FFB050', 0.3); ctx.restore();
  leather(pts, { col: o.col || MAROON, poly: true, edge: 7, holes: 20, glow: 1, deco: (I, B) => {
    band(B, B.y0 + 6, 16, { fillIn: '#C9862E', dots: '#6E2A1A', zig: false });
    band(B, B.y1 - 22, 16, { fillIn: '#C9862E', dots: '#6E2A1A', zig: false });
    for (let k = 0; k < 6; k++) inkLine([[B.x0, B.y0 + 40 + k * (B.h - 80) / 5 + rnd(k) * 6], [B.x1, B.y0 + 38 + k * (B.h - 80) / 5]], 1.2, rgba(INK, 0.2));
  } });
}
function medal(x, y, r, text, col = '#A8281C') {
  leather(ellPts(x, y, r, r, 20), { col, edge: 4, holes: 10, glow: 0.8 });
  ctx.font = HEAD(r * 1.25); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(text), x, y + r * 0.08);
}
function tick(x, y, s = 1, col = '#5FA046') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); inkLine([[-14, 0], [-4, 10], [16, -12]], 6, col); ctx.restore(); }
function smallPothi(x, y, s = 1) {   // a tiny manuscript glyph for tags
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  leather([[-22, -10], [22, -10], [24, -4], [22, 2], [-22, 2], [-24, -4]], { col: '#5A3018', poly: true, edge: 2, holes: 0, glow: 0 });
  leather([[-20, 0], [20, 0], [21, 4], [20, 8], [-20, 8], [-21, 4]], { col: '#E3CC92', poly: true, edge: 2, holes: 0, glow: 0 });
  inkLine([[8, -10], [10, 14]], 2.4, '#A8281C');
  ctx.restore();
}

// ───────────── verse cards ─────────────
export const shloka = card(1, 820, (text, o) => {
  const w = o.w ?? 940, lines = Array.isArray(text) ? text : String(text).split('\n');
  const [vs] = fit(lines.reduce((a, b) => (a.length > b.length ? a : b), ''), o.size ?? 54, w - 130, 1);
  const vl = lines.flatMap((l) => wrap(l, w - 130, HEAD(vs)));
  const mean = o.mean ? wrap(o.mean, w - 150, BODY(o.msize ?? 36)) : [];
  const vlh = vs * 1.42, mlh = (o.msize ?? 36) * 1.4;
  const h = 70 + (o.src ? 56 : 0) + vl.length * vlh + (mean.length ? 50 + mean.length * mlh : 0) + 60;
  patra(w, h, o);
  let y = -h / 2 + 70;
  if (o.src) { ctx.font = BODY(28); ctx.fillStyle = RED; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.src, 0, y); y += 56; }
  inkLines(vl, 0, y + vlh * 0.35, vlh, o.u ?? 1, INKC, HEAD(vs)); y += vl.length * vlh;
  if (mean.length) {
    lotusRule(y + 8, w * 0.5); y += 50;
    ctx.save(); ctx.globalAlpha *= clamp(o.mu ?? 1); ctx.font = BODY(o.msize ?? 36); ctx.fillStyle = '#4A2410'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    mean.forEach((l, i) => ctx.fillText(l, 0, y + mlh * 0.4 + i * mlh)); ctx.restore();
  }
  if (o.sound !== false) SND.hit('paper');
});
export const shlokaWords = card(1, 820, (words, o) => {
  const w = o.w ?? 960, n = words.length, cur = Math.min(n - 1, Math.floor(clamp(o.u ?? 1) * n - 1e-6)), done = (o.u ?? 1) >= 1;
  const ws = 50, ms = 28, gap = 26, maxW = w - 110;
  ctx.font = HEAD(ws);
  const cw = words.map(([sa, m]) => { ctx.font = HEAD(ws); const a = ctx.measureText(sa).width; ctx.font = BODY(ms); const b = ctx.measureText(m || '').width; return Math.max(a, Math.min(b, 260)) + 34; });
  const rows = []; let row = [], rw = 0;
  cw.forEach((c, i) => { if (row.length && rw + c + gap > maxW) { rows.push(row); row = []; rw = 0; } row.push(i); rw += c + gap; });
  if (row.length) rows.push(row);
  const rh = 150, mean = o.mean && done ? wrap(o.mean, w - 150, BODY(34)) : [];
  const h = 70 + (o.src ? 56 : 0) + rows.length * rh + (mean.length ? 40 + mean.length * 48 : 0) + 40;
  patra(w, h, o);
  let y = -h / 2 + 70;
  if (o.src) { ctx.font = BODY(28); ctx.fillStyle = RED; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.src, 0, y); y += 56; }
  rows.forEach((r) => {
    const tot = r.reduce((a, i) => a + cw[i], 0) + gap * (r.length - 1); let x = -tot / 2;
    r.forEach((i) => {
      const cx = x + cw[i] / 2, on = i === cur && !done, seen = i <= cur || done;
      if (on) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(cx, y + 34, cw[i] * 0.7, 60, '#FFB040', 0.55); ctx.restore(); leather([[cx - cw[i] / 2, y + 2], [cx + cw[i] / 2, y + 2], [cx + cw[i] / 2, y + 66], [cx - cw[i] / 2, y + 66]], { col: '#F3D27A', poly: true, edge: 3, holes: 0, glow: 0.8 }); }
      ctx.font = HEAD(ws); ctx.fillStyle = seen ? INKC : rgba(INKC, 0.35); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(words[i][0], cx, y + 36);
      if (seen && words[i][1]) {
        ctx.save(); ctx.globalAlpha *= on ? 1 : 0.75; ctx.font = BODY(ms); ctx.fillStyle = on ? RED : '#5A3418';
        const ml = wrap(words[i][1], Math.max(cw[i], 200), BODY(ms)); ml.slice(0, 2).forEach((l, j) => ctx.fillText(l, cx, y + 96 + j * 32)); ctx.restore();
        if (on) inkLine([[cx, y + 70], [cx, y + 78]], 2, rgba(RED, 0.8));
      }
      x += cw[i] + gap;
    });
    y += rh;
  });
  if (mean.length) { lotusRule(y + 4, w * 0.5); y += 40; ctx.font = BODY(34); ctx.fillStyle = '#4A2410'; mean.forEach((l, i) => ctx.fillText(l, 0, y + 20 + i * 48)); }
  if (o.sound !== false) SND.hit('paper');
});

/** a book page in our own type, its line(s) highlighted */
export const page = card(0, 840, (o) => {
  const w = o.w ?? 860, h = o.h ?? 1060, size = o.size ?? 38, lh = size * 1.55, lines = (o.lines || []).flatMap((l) => wrap(l, w - 150, HEAD(size)));
  // the pages under it (the book's thickness)
  for (let k = 3; k >= 1; k--) leather([[-w / 2 + k * 8, -h / 2 + k * 6], [w / 2 + k * 8, -h / 2 + k * 6], [w / 2 + k * 8, h / 2 + k * 6], [-w / 2 + k * 8, h / 2 + k * 6]], { col: shade(PAPER, -0.08 * k), poly: true, edge: 3, holes: 0, glow: k === 3 ? 0.8 : 0 });
  leather([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], { col: PAPER, poly: true, edge: 4, holes: 0, glow: 0, deco: (I, B) => {
    for (let k = 0; k < 8; k++) softEll(B.x0 + rnd(k * 3.3 + 9) * B.w, B.y0 + rnd(k * 5.1 + 4) * B.h, 60 + rnd(k) * 120, 40 + rnd(k * 2) * 80, '#A07A40', 0.09);
    const gr = ctx.createLinearGradient(B.x0, 0, B.x0 + 70, 0); gr.addColorStop(0, 'rgba(60,30,10,0.35)'); gr.addColorStop(1, 'rgba(60,30,10,0)'); ctx.fillStyle = gr; ctx.fillRect(B.x0, B.y0, 70, B.h);   // the spine's shade
  } });
  let y = -h / 2 + 64;
  ctx.textBaseline = 'middle';
  if (o.title || o.ref) {
    ctx.font = BODY(26); ctx.fillStyle = '#5A3418';
    if (o.title) { ctx.textAlign = 'left'; ctx.fillText(o.title, -w / 2 + 70, y); }
    if (o.ref) { ctx.textAlign = 'right'; ctx.fillText(o.ref, w / 2 - 70, y); }
    inkLine([[-w / 2 + 66, y + 28], [w / 2 - 66, y + 28]], 1.6, rgba(INKC, 0.55)); y += 70;
  }
  const fill = o.fill ?? 3, scrib = (yy, seed) => { for (let x = -w / 2 + 75, c = 0; x < w / 2 - 90; c++) { const l = 30 + rnd(seed * 13 + c) * 80; inkLine([[x, yy], [Math.min(w / 2 - 75, x + l), yy]], 7, rgba(INKC, 0.16)); x += l + 16; } };
  for (let k = 0; k < fill; k++) { scrib(y, k + 1); y += lh * 0.8; }
  const [h0, h1] = Array.isArray(o.hl) ? o.hl : o.hl != null ? [o.hl, o.hl] : [-1, -2];
  lines.forEach((l, i) => {
    ctx.font = HEAD(size); const tw = ctx.measureText(l).width;
    if (i >= h0 && i <= h1) {   // the marker: saffron, laid down from left to right
      const hk = clamp(o.hk ?? 1), x0 = -w / 2 + 70;
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#F2B24A';
      ctx.beginPath(); ctx.roundRect(x0 - 10, y - size * 0.72, (tw + 20) * hk, size * 1.44, 8); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = INKC; ctx.textAlign = 'left'; ctx.fillText(l, -w / 2 + 70, y); y += lh;
  });
  for (let k = 0; k < fill + 1 && y < h / 2 - 110; k++) { scrib(y, k + 9); y += lh * 0.8; }
  if (o.num != null) { ctx.font = BODY(26); ctx.fillStyle = '#5A3418'; ctx.textAlign = 'center'; ctx.fillText(String(o.num), 0, h / 2 - 50); }
  if (o.sound !== false) SND.hit('paper');
}, 0.7);

// ───────────── public-domain page scans ─────────────
export const IMG = {};
/** main.js loads script.json "images" before the film starts (a frame must never draw a half-loaded picture) */
export async function loadImages(list = [], base = '') {
  await Promise.all(list.map((f) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { IMG[f] = im; res(); }; im.onerror = () => rej(new Error(`image "${f}" not found (script.json "images")`)); im.src = base + f; })));
}
export const scan = card(1, 860, (file, o) => {
  const im = IMG[file]; if (!im) throw new Error(`scan("${file}"): add it to script.json "images" (a public-domain page in the project folder)`);
  const maxW = o.w ?? 860, maxH = o.h ?? 1040, z = 1 + 0.9 * eio(clamp(o.zoom ?? 0));
  const s = Math.min(maxW / im.width, maxH / im.height), iw = im.width * s, ih = im.height * s;
  patra(iw + 60, ih + 60 + (o.cap ? 60 : 0), o);
  const hl = o.hl, cy = o.cap ? -30 : 0;
  ctx.save(); ctx.beginPath(); ctx.rect(-iw / 2, cy - ih / 2, iw, ih); ctx.clip();
  const [fx, fy] = hl ? [hl[0] + hl[2] / 2, hl[1] + hl[3] / 2] : [0.5, 0.5];
  ctx.translate(-(fx - 0.5) * iw * (z - 1), cy - (fy - 0.5) * ih * (z - 1)); ctx.scale(z, z);
  ctx.filter = 'sepia(0.35) contrast(1.05)'; ctx.drawImage(im, -iw / 2, -ih / 2, iw, ih); ctx.filter = 'none';
  if (hl) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#F2B24A'; ctx.fillRect(-iw / 2 + hl[0] * iw, -ih / 2 + hl[1] * ih, hl[2] * iw * clamp(o.hk ?? 1), hl[3] * ih); }
  ctx.restore();
  if (o.cap) { ctx.font = BODY(24); ctx.fillStyle = '#5A3418'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.cap, 0, ih / 2 + 10); }
  if (o.sound !== false) SND.hit('paper');
}, 0.66);

// ───────────── corner tags ─────────────
function cornerTag(text, o, right, icon) {
  over(() => {
    const k = o.k ?? 1; if (k <= 0) return;
    ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix());
    const s = VIEW.long ? 0.8 : 1, y = VIEW.long ? (o.ly ?? 152) : (o.y ?? 318), x = right ? W - (VIEW.long ? 56 : 34) : (VIEW.long ? 56 : 34);
    ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha *= clamp(k * 2);
    ctx.font = BODY(o.size ?? 30); const tw = ctx.measureText(text).width, w = tw + (icon ? 96 : 56), h = 58, x0 = right ? -w : 0;
    ctx.translate((1 - eo(clamp(k))) * (right ? 60 : -60), 0);
    leather([[x0, -h / 2], [x0 + w, -h / 2], [x0 + w + (right ? 0 : 16), 0], [x0 + w, h / 2], [x0, h / 2], [x0 - (right ? 16 : 0), 0]], { col: o.col || (right ? '#3A2A4A' : '#6E3A1A'), poly: true, edge: 4, holes: 10, glow: 0.8 });
    if (icon) smallPothi(x0 + 40, 2, 0.9);
    ctx.fillStyle = CREAM; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x0 + (icon ? 74 : 28), 2);
    ctx.restore();
  }, o);
}
export function sourceTag(text, o = {}) { cornerTag(text, o, false, true); }
export function readTag(kind, o = {}) {
  const text = kind === 'ours' ? L('हमारी समझ', 'OUR READING') : kind === 'text' ? L('ग्रंथ में लिखा है', 'THE TEXT SAYS') : String(kind);
  cornerTag(text, { col: kind === 'ours' ? '#2E3A5A' : '#3A4A2A', ...o }, true, false);
}

// ───────────── plaques: steps, numbers, questions, names ─────────────
export const steps = card(1, 800, (items, o) => {
  const n = items.length, cur = o.cur ?? -1, w = o.w ?? 860, rh = 96, h = 120 + (o.title ? 60 : 0) + n * rh;
  plaque(w, h, o);
  let y = -h / 2 + 76;
  if (o.title) { ctx.font = BODY(28); ctx.fillStyle = GOLD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.title, 0, y); y += 60; }
  items.forEach((it, i) => {
    const on = i === cur, past = i < cur, yy = y + i * rh + 20;
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, yy, w * 0.5, 54, '#FFA040', 0.4); ctx.restore(); }
    ctx.save(); ctx.globalAlpha *= on ? 1 : past ? 0.7 : 0.38;
    medal(-w / 2 + 92, yy, 32, i + 1, on ? '#C23A1E' : '#6E3A1A');
    ctx.font = HEAD(on ? 52 : 46); ctx.fillStyle = on ? CREAM : '#E9C98A'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const [s] = fit(it, on ? 52 : 46, w - 240, 1); ctx.font = HEAD(s); ctx.fillText(it, -w / 2 + 150, yy + 2);
    if (past) tick(w / 2 - 70, yy, 1.1);
    ctx.restore();
  });
});
function countText(text, u) {   // "84,00,000" counting up from 0, keeping its grouping and words
  const m = String(text).match(/[\d,]+(\.\d+)?/); if (!m || u >= 1) return String(text);
  const raw = m[0], v = parseFloat(raw.replace(/,/g, '')), cur = Math.round(v * eo(clamp(u)));
  const indian = /\d,\d\d,\d{3}/.test(raw) || /^\d{1,2},\d\d,/.test(raw);
  const s = raw.includes(',') ? cur.toLocaleString(indian ? 'en-IN' : 'en-US') : String(cur);
  return String(text).replace(raw, s);
}
export const bigNumber = card(1, 760, (text, o) => {
  const t = countText(text, o.u ?? 1), w = o.w ?? 880;
  const [s] = fit(String(text), o.size ?? 190, w - 120, 1);
  const lab = o.label ? wrap(o.label, w - 120, HEAD(48)) : [], h = s * 1.3 + lab.length * 64 + (o.sub ? 50 : 0) + 110;
  plaque(w, h, o);
  let y = -h / 2 + 60 + s * 0.62;
  ctx.save(); ctx.font = HEAD(s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,170,60,0.8)'; ctx.shadowBlur = 30; ctx.fillStyle = GOLD; ctx.fillText(t, 0, y); ctx.shadowBlur = 0;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(60,20,5,0.6)'; ctx.strokeText(t, 0, y); ctx.restore();
  y += s * 0.68;
  ctx.font = HEAD(48); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lab.forEach((l, i) => ctx.fillText(l, 0, y + i * 64));
  if (o.sub) { ctx.font = BODY(26); ctx.fillStyle = '#E2A85A'; ctx.fillText(o.sub, 0, h / 2 - 54); }
});
export const question = card(1, 760, (text, o) => {
  const w = o.w ?? 900, [s, ls] = fit(text, o.size ?? 72, w - 200, 4), h = 150 + ls.length * s * 1.35;
  plaque(w, h, { col: o.col || '#2A1A3A', ...o });
  medal(-w / 2 + 6, -h / 2 + 6, 46, '?', '#B3261E');
  ctx.font = BODY(28); ctx.fillStyle = GOLD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(o.kicker ?? L('प्रश्न', 'THE QUESTION'), 0, -h / 2 + 62);
  ctx.font = HEAD(s); ctx.fillStyle = CREAM;
  ls.forEach((l, i) => ctx.fillText(l, 0, -h / 2 + 116 + s * 0.55 + i * s * 1.35));
});
/** a name strip at the top left of the screen (o.sub: a second line) */
export function nameBar(text, o = {}) {
  over(() => {
    const k = o.k ?? 1; if (k <= 0) return;
    ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix());
    const s = VIEW.long ? 0.85 : 1; ctx.translate(VIEW.long ? (o.lx ?? 70) : (o.x ?? 40), VIEW.long ? (o.ly ?? 190) : (o.y ?? 360)); ctx.scale(s, s);
    ctx.globalAlpha *= clamp(k * 2.5); ctx.translate((1 - eo(clamp(k))) * -80, 0);
    ctx.font = HEAD(o.size ?? 60); const tw = ctx.measureText(text).width; let sw = 0;
    if (o.sub) { ctx.font = BODY(28); sw = ctx.measureText(o.sub).width; }
    const w = Math.max(tw, sw) + 90, h = o.sub ? 132 : 92;
    leather([[0, 0], [w, 0], [w + 30, h / 2], [w, h], [0, h]], { col: o.col || '#6E1E14', poly: true, edge: 6, holes: 14, glow: 1, deco: (I, B) => band(B, B.y1 - 16, 12, { fillIn: '#C9862E', zig: false, dots: '#6E2A1A' }) });
    ctx.font = HEAD(o.size ?? 60); ctx.fillStyle = CREAM; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, 40, o.sub ? 46 : h / 2 + 2);
    if (o.sub) { ctx.font = BODY(28); ctx.fillStyle = GOLD; ctx.fillText(o.sub, 42, 98); }
    ctx.restore();
  }, o);
}

// ───────────── diagrams ─────────────
export const wordWheel = card(1, 800, (items, o) => {
  const n = items.length, R = o.r ?? 330, kk = o.show ?? 1, lit = [].concat(o.lit ?? []);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, R * 1.5, R * 1.5, '#FFB050', 0.25); ctx.restore();
  ctx.strokeStyle = rgba('#E8B54B', 0.35); ctx.lineWidth = 2; ctx.setLineDash([6, 10]); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  items.forEach((it, i) => {
    const a = -Math.PI / 2 + i / n * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R, ki = clamp(kk * n - i);
    if (ki <= 0) return;
    const on = lit.includes(i);
    ctx.save(); ctx.globalAlpha *= clamp(ki * 2);
    inkLine([[Math.cos(a) * 110, Math.sin(a) * 110], [x - Math.cos(a) * 70, y - Math.sin(a) * 70]], 2, rgba('#E8B54B', 0.5));
    ctx.translate(x, y); ctx.scale(pop(ki), pop(ki));
    ctx.font = HEAD(o.size ?? 40); const tw = Math.max(90, ctx.measureText(it).width + 44);
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, tw, 70, '#FFB040', 0.6); ctx.restore(); }
    leather([[-tw / 2, -32], [tw / 2, -32], [tw / 2 + 14, 0], [tw / 2, 32], [-tw / 2, 32], [-tw / 2 - 14, 0]], { col: on ? '#F3D27A' : '#E3CC92', poly: true, edge: 4, holes: 0, glow: on ? 1.2 : 0.6 });
    ctx.fillStyle = on ? '#7A1A0E' : INKC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it, 0, 2);
    ctx.restore();
  });
  if (o.centre) {
    const cl = o.centreLit ?? true;
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 170, 170, '#FFC060', cl ? 0.7 : 0.3); ctx.restore();
    leather(ellPts(0, 0, 96, 96, 30), { col: cl ? '#C23A1E' : '#5A2A1A', edge: 6, holes: 16, glow: 1.2 });
    const [s] = fit(o.centre, 48, 150, 1); ctx.font = HEAD(s); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.centre, 0, 3);
  }
});
export const contrast = card(2, 800, (left, right, o) => {
  const n = Math.max(left.length, right.length), w = o.w ?? 900, rh = 84, h = 100 + (o.titles ? 80 : 0) + n * rh + (o.foot ? 90 : 0), kk = o.show ?? 1;
  plaque(w, h, { col: o.col || '#3A2418', ...o });
  let y = -h / 2 + 70;
  ctx.textBaseline = 'middle';
  if (o.titles) { ctx.font = BODY(30); ctx.fillStyle = GOLD; ctx.textAlign = 'right'; ctx.fillText(o.titles[0], -40, y); ctx.textAlign = 'left'; ctx.fillText(o.titles[1], 40, y); y += 80; }
  inkLine([[0, y - 30], [0, y + n * rh - 30]], 4, rgba('#E8B54B', 0.8));
  for (let i = 0; i < n; i++) {
    const ki = clamp(kk * n - i); if (ki <= 0) continue;
    ctx.save(); ctx.globalAlpha *= clamp(ki * 2); ctx.font = HEAD(50); ctx.fillStyle = CREAM;
    if (left[i]) { ctx.textAlign = 'right'; ctx.fillText(left[i], -40 - (1 - eo(ki)) * 40, y + i * rh); }
    if (right[i]) { ctx.textAlign = 'left'; ctx.fillText(right[i], 40 + (1 - eo(ki)) * 40, y + i * rh); }
    ctx.restore();
  }
  if (o.foot && kk >= 1) { const fy = h / 2 - 70; ctx.font = HEAD(44); ctx.fillStyle = '#FF8A5A'; ctx.textAlign = 'center'; ctx.fillText(o.foot, 0, fy); const fw = ctx.measureText(o.foot).width; inkLine([[-fw / 2, fy + 32], [fw / 2, fy + 32]], 3, '#C23A1E'); }
});
const BACK = '#2A160E';   // the dark leather behind a diagram, so it reads over any scene
export const compass = card(0, 820, (o) => {
  plaque(2 * 210 + 360, 2 * 210 + 300 + (o.label ? 110 : 0), { col: BACK }); ctx.translate(0, o.label ? -50 : 0);
  const R = 210, lit = [].concat(o.lit ?? []), names = o.names || (LANG.en ? { N: 'NORTH', E: 'EAST', S: 'SOUTH', W: 'WEST' } : { N: 'उत्तर', E: 'पूर्व', S: 'दक्षिण', W: 'पश्चिम' });
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 420, 420, '#FFB050', 0.2); ctx.restore();
  leather([[-R, -R], [R, -R], [R, R], [-R, R]], { col: '#4A2A1A', poly: true, edge: 8, holes: 24, glow: 0.8, deco: (I, B) => { ctx.strokeStyle = rgba('#C9862E', 0.6); ctx.lineWidth = 3; ctx.strokeRect(-R + 40, -R + 40, 2 * R - 80, 2 * R - 80); } });
  // the walled city inside: a temple tower among houses
  for (const [x, w, h] of [[-110, 70, 80], [110, 70, 80], [-60, 60, 110], [60, 60, 110]]) leather([[x - w / 2, 120], [x + w / 2, 120], [x + w / 2, 120 - h], [x, 120 - h - 30], [x - w / 2, 120 - h]], { col: '#8A5A32', poly: true, edge: 3, holes: 4, glow: 0.5 });
  leather([[-50, 120], [50, 120], [36, -60], [0, -130], [-36, -60]], { col: '#B9773E', poly: true, edge: 3, holes: 8, glow: 0.8 });
  leather([[-3, -130], [3, -130], [3, -170], [30, -160], [3, -150]], { col: '#C23A1E', poly: true, edge: 2, holes: 0 });
  const side = { N: [0, -1, 0], E: [1, 0, Math.PI / 2], S: [0, 1, Math.PI], W: [-1, 0, -Math.PI / 2] };
  for (const [k, [dx, dy, rot]] of Object.entries(side)) {
    const on = lit.includes(k);
    ctx.save(); ctx.translate(dx * R, dy * R); ctx.rotate(rot);
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 130, 90, o.litCol || '#FF8A3A', 0.85); ctx.restore(); }
    leather([[-46, 6], [-46, -40], [0, -66], [46, -40], [46, 6]], { col: on ? (o.litCol ? '#F3D27A' : '#E8A040') : '#7A4A2A', poly: true, edge: 4, holes: 0, glow: on ? 1.3 : 0.4 });
    ctx.restore();
    ctx.font = BODY(30); ctx.fillStyle = on ? CREAM : rgba(CREAM, 0.55); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(names[k], dx * (R + 120), dy * (R + 96));
  }
  if (o.label) { ctx.font = HEAD(44); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.fillText(o.label, 0, R + 170); }
});
export const yugaLine = card(0, 780, (o) => {
  const names = o.names || L(['सत्य', 'त्रेता', 'द्वापर', 'कलि'], ['SATYA', 'TRETA', 'DVAPARA', 'KALI']);
  const prop = o.prop ?? true, w = o.w ?? 900, ws = prop ? [4, 3, 2, 1].map((x) => x / 10 * w) : [w / 4, w / 4, w / 4, w / 4];
  const at = clamp(o.at ?? 3.5, 0, 4), cur = Math.min(3, Math.floor(at));
  ctx.save(); ctx.translate(0, o.label ? -20 : 10); plaque(w + 120, (o.label ? 250 : 120) + (o.legs !== false ? 150 : 40), { col: BACK }); ctx.restore();
  if (o.label) { ctx.font = HEAD(52); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.label, 0, -150); }
  let x = -w / 2; const xs = [];
  ws.forEach((ww, i) => {
    xs.push(x); const on = i === cur;
    leather([[x + 4, -34], [x + ww - 4, -34], [x + ww - 4, 34], [x + 4, 34]], { col: on ? '#C9862E' : ['#E9D7A6', '#D9B880', '#B98A58', '#8E4A2A'][i], poly: true, edge: 4, holes: 0, glow: on ? 1.2 : 0.5 });
    ctx.font = HEAD(ww < 140 ? 30 : 38); ctx.fillStyle = i === 3 && !on ? CREAM : INKC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(names[i], x + ww / 2, 2);
    if (o.legs !== false) for (let l = 0; l < 4 - i; l++) { const lx = x + ww / 2 + (l - (3 - i) / 2) * 22; leather([[lx - 6, 56], [lx + 6, 56], [lx + 5, 100], [lx - 5, 100]], { col: '#F2EEE4', poly: true, edge: 2, holes: 0, glow: 0.4 }); }
    x += ww;
  });
  const ci = Math.min(3, Math.floor(at)), mx = (ci < 4 ? xs[ci] + ws[ci] * (at - ci) : w / 2);
  ctx.save(); ctx.translate(mx, -34); leather([[-16, -44], [16, -44], [0, -8]], { col: '#C23A1E', poly: true, edge: 3, holes: 0, glow: 1 }); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(mx, 0, 40, 90, '#FFB040', 0.6); ctx.restore();
  if (o.legs !== false) { ctx.font = BODY(24); ctx.fillStyle = rgba(CREAM, 0.7); ctx.textAlign = 'center'; ctx.fillText(L('धर्म के पैर', "dharma's legs"), 0, 140); }
});
export const ageClock = card(0, 780, (o) => {
  const R = 250, f = clamp(o.frac ?? 0.97);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 420, 420, '#FFB050', 0.22); ctx.restore();
  leather(ellPts(0, 0, R, R, 48), { col: '#2A2440', edge: 8, holes: 30, glow: 1, deco: () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; inkLine([[Math.sin(a) * (R - 40), -Math.cos(a) * (R - 40)], [Math.sin(a) * (R - (i % 3 ? 58 : 80)), -Math.cos(a) * (R - (i % 3 ? 58 : 80))]], i % 3 ? 3 : 6, rgba('#E8C27A', 0.8)); } } });
  ctx.font = BODY(24); ctx.fillStyle = '#FF9A6A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.top ?? L('आधी रात', 'MIDNIGHT'), 0, -R + 108);
  const a = f * TAU; ctx.save(); ctx.rotate(a);
  leather([[-7, 20], [7, 20], [3, -R + 70], [0, -R + 56], [-3, -R + 70]], { col: '#C23A1E', poly: true, edge: 2, holes: 0, glow: 1 }); ctx.restore();
  leather(ellPts(0, 0, 16, 16, 14), { col: '#E8B54B', edge: 3, holes: 0 });
  if (o.label) { ctx.font = HEAD(48); ctx.fillStyle = CREAM; ctx.fillText(o.label, 0, R + 80); }
});
export const skyLine = card(0, 760, (o) => {
  const signs = o.signs || [], n = signs.length, w = o.w ?? 860, step = w / Math.max(1, n - 1 || 1), x0 = n > 1 ? -w / 2 : 0;
  ctx.save(); ctx.translate(0, o.label ? 30 : 0); plaque(w + 160, o.label ? 360 : 260, { col: BACK }); ctx.restore();
  inkLine([[-w / 2 - 40, 0], [w / 2 + 40, 0]], 2.4, rgba('#E8C27A', 0.7));
  signs.forEach((s, i) => { const x = x0 + i * step; inkLine([[x, -16], [x, 16]], 3, rgba('#E8C27A', 0.8)); ctx.font = BODY(28); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, 56); });
  for (const b of o.bodies || []) {
    const x = x0 + b.at * step, y = b.y ?? -60;
    ctx.save(); ctx.translate(x, y);
    const col = { sun: '#F2A23A', moon: '#F0E2B0', planet: '#E8E0D0', star: '#F6C64E' }[b.kind] || '#F6C64E';
    ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(0, 0, 60, 60, col, 0.7); ctx.restore();
    leather(ellPts(0, 0, b.kind === 'sun' ? 26 : 20, b.kind === 'sun' ? 26 : 20, 18), { col, edge: 3, holes: 0, glow: 1 });
    if (b.label) { ctx.font = BODY(22); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(b.label, 0, -48); }
    ctx.restore();
  }
  if (o.label) { ctx.font = HEAD(46); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.fillText(o.label, 0, 150); }
});
export const rankList = card(1, 800, (items, o) => {
  const n = items.length, w = o.w ?? 860, rh = o.rh ?? 82, h = 100 + (o.title ? 64 : 0) + n * rh, kk = o.show ?? 1;
  plaque(w, h, { col: o.col || '#2E2418', ...o });
  let y = -h / 2 + 70;
  if (o.title) { ctx.font = BODY(28); ctx.fillStyle = GOLD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.title, 0, y); y += 64; }
  items.forEach((it, i) => {
    const ki = clamp(kk * n - i); if (ki <= 0) return; const on = [].concat(o.hl ?? []).includes(i);
    ctx.save(); ctx.globalAlpha *= clamp(ki * 2);
    const yy = y + i * rh + 8;
    if (o.num) medal(-w / 2 + 84, yy, 26, i + 1, on ? '#C23A1E' : '#6E3A1A');
    ctx.font = HEAD(on ? 54 : 46); ctx.fillStyle = on ? '#FF7A50' : CREAM; ctx.textAlign = o.num ? 'left' : 'center'; ctx.textBaseline = 'middle';
    const tx = o.num ? -w / 2 + 136 : 0; inkText(it, tx, yy, eo(ki), on ? '#FF7A50' : CREAM, o.num ? 'left' : 'center');
    ctx.restore();
  });
});
export const sourceTree = card(2, 780, (top, items, o) => {
  const n = items.length, cols = Math.min(n, 3), rows = Math.ceil(n / cols), bw = 270, bh = 76, gx = 30, kk = o.show ?? 1;
  const box = (x, y, w, text, on, col) => { leather([[x - w / 2, y - bh / 2], [x + w / 2, y - bh / 2], [x + w / 2, y + bh / 2], [x - w / 2, y + bh / 2]], { col: col || (on ? '#F3D27A' : '#E3CC92'), poly: true, edge: 4, holes: 8, glow: on ? 1.2 : 0.6 }); const [s] = fit(text, 34, w - 30, 1); ctx.font = HEAD(s); ctx.fillStyle = INKC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 2); };
  const ty = -110 - rows * 50, bot = ty + 190 + (rows - 1) * 120 + bh / 2;
  ctx.save(); ctx.translate(0, (ty - bh / 2 + bot) / 2); plaque(cols * (bw + gx) + 90, bot - ty + bh / 2 + 110, { col: BACK }); ctx.restore();
  box(0, ty, 520, top, true, '#E8A040');
  items.forEach((it, i) => {
    const ki = clamp(kk * n - i); if (ki <= 0) return;
    const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols), x = (c - (inRow - 1) / 2) * (bw + gx), y = ty + 190 + r * 120;
    ctx.save(); ctx.globalAlpha *= clamp(ki * 2); inkLine([[0, ty + bh / 2], [0, ty + 100], [x, ty + 100], [x, y - bh / 2]], 2.6, rgba('#E8C27A', 0.7));
    box(x, y, bw, it, [].concat(o.hl ?? []).includes(i)); ctx.restore();
  });
});
export const lineage = card(1, 800, (nodes, o) => {
  const dOf = (i) => { let d = 0, p = nodes[i].parent; while (p != null) { d++; p = nodes[p].parent; } return d; };
  const D = nodes.map((_, i) => dOf(i)), G = Math.max(...D) + 1, kk = o.show ?? 1, gh = o.gh ?? 170, bw = o.bw ?? 230;
  const byG = Array.from({ length: G }, (_, g) => nodes.map((_, i) => i).filter((i) => D[i] === g));
  const pos = {}; byG.forEach((row, g) => row.forEach((i, j) => { pos[i] = [(j - (row.length - 1) / 2) * (bw + 26), (g - (G - 1) / 2) * gh]; }));
  const mw = Math.max(...byG.map((row) => row.length)) * (bw + 26) + 80, top = o.label ? 150 : 0;
  ctx.save(); ctx.translate(0, -top / 2); plaque(mw, (G - 1) * gh + 76 + 100 + top, { col: BACK }); ctx.restore();
  nodes.forEach((nd, i) => {
    const kg = clamp(kk * G - D[i]); if (kg <= 0) return;
    const [x, y] = pos[i];
    ctx.save(); ctx.globalAlpha *= clamp(kg * 2);
    if (nd.parent != null) { const [px, py] = pos[nd.parent]; inkLine([[px, py + 38], [px, (py + y) / 2], [x, (py + y) / 2], [x, y - 38]], 2.6, rgba('#E8C27A', 0.7)); }
    const on = !!nd.hl;
    leather([[x - bw / 2, y - 38], [x + bw / 2, y - 38], [x + bw / 2, y + 38], [x - bw / 2, y + 38]], { col: on ? '#F3D27A' : '#E3CC92', poly: true, edge: 4, holes: 8, glow: on ? 1.2 : 0.6 });
    const [s] = fit(nd.name, 36, bw - 26, 1); ctx.font = HEAD(s); ctx.fillStyle = on ? '#7A1A0E' : INKC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(nd.name, x, y + 2);
    ctx.restore();
  });
  if (o.label) { ctx.font = HEAD(44); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.fillText(o.label, 0, -(G - 1) / 2 * gh - 100); }
});

// ───────────── the map of Bharatavarsha (landforms only: no modern borders) ─────────────
const LAND = [[61.6, 25.2], [64.5, 25.3], [67.0, 24.8], [67.5, 23.9], [68.8, 23.4], [70.0, 22.9], [69.0, 22.4], [68.97, 22.24], [69.6, 21.6], [70.4, 20.9], [71.0, 20.7], [72.15, 21.6], [72.6, 22.2], [72.7, 21.1],
  [72.85, 19.0], [73.3, 17.0], [73.8, 15.4], [74.4, 14.0], [74.85, 12.9], [75.6, 11.4], [76.25, 9.95], [77.0, 8.4], [77.55, 8.08], [78.15, 8.8], [79.3, 9.3], [79.85, 10.3], [79.9, 11.5], [80.3, 13.1], [80.2, 15.0], [81.2, 16.2],
  [82.3, 16.95], [83.3, 17.7], [84.9, 19.3], [85.85, 19.8], [86.7, 20.3], [87.0, 21.5], [88.0, 21.9], [89.0, 21.7], [90.5, 22.0], [91.8, 22.3], [92.1, 21.2], [92.6, 21.6], [92.5, 23.7], [93.4, 24.3], [94.6, 25.6], [95.3, 26.7],
  [96.9, 27.5], [96.2, 28.4], [94.0, 29.4], [92.0, 29.6], [89.8, 29.8], [87.5, 30.4], [85.0, 31.2], [82.5, 32.4], [80.5, 33.6], [79.5, 35.0], [77.8, 36.0], [76.0, 36.9], [74.2, 37.2], [72.0, 36.8], [71.0, 36.2],
  [71.4, 34.2], [70.0, 33.4], [69.5, 31.5], [67.5, 31.2], [66.5, 29.5], [64.0, 29.4], [62.0, 29.0], [61.2, 27.0]];
const LANKA = [[79.9, 9.8], [80.3, 9.6], [81.0, 8.6], [81.9, 7.4], [81.7, 6.4], [80.6, 5.9], [80.0, 6.5], [79.8, 7.5], [79.8, 8.8]];
const RIVERS = {
  ganga: [[79.0, 31.0], [78.2, 29.9], [79.5, 28.2], [80.4, 26.6], [81.85, 25.43], [83.0, 25.32], [85.1, 25.6], [87.0, 25.2], [88.1, 24.2], [88.6, 22.5], [88.1, 21.7]],
  yamuna: [[78.5, 31.0], [77.3, 30.3], [77.25, 28.6], [77.67, 27.49], [78.0, 27.2], [79.5, 26.4], [81.85, 25.43]],
  sindhu: [[80.6, 32.5], [77.6, 34.2], [75.0, 35.5], [73.6, 35.6], [72.5, 34.0], [71.8, 32.5], [71.0, 30.5], [69.0, 27.5], [68.3, 25.3], [67.5, 24.0]],
  narmada: [[81.7, 22.7], [80.0, 23.1], [78.0, 22.7], [76.0, 22.2], [74.0, 22.0], [72.8, 21.7]],
  godavari: [[73.5, 20.0], [76.0, 19.2], [78.5, 18.8], [80.5, 18.0], [81.8, 16.9], [82.2, 16.6]],
  saraswati: [[77.3, 30.6], [75.5, 29.6], [73.5, 28.6], [71.5, 27.0]],
};
/** places on the map: Hindi name → [lon, lat, English name] (o.places may use either name) */
export const PLACES = {
  'कुरुक्षेत्र': [76.85, 29.97, 'Kurukshetra'], 'हस्तिनापुर': [78.0, 29.17, 'Hastinapur'], 'इंद्रप्रस्थ': [77.25, 28.6, 'Indraprastha'], 'मथुरा': [77.67, 27.49, 'Mathura'],
  'द्वारका': [68.97, 22.24, 'Dwaraka'], 'अयोध्या': [82.2, 26.8, 'Ayodhya'], 'काशी': [83.0, 25.32, 'Kashi'], 'प्रयाग': [81.85, 25.43, 'Prayag'], 'मिथिला': [85.92, 26.73, 'Mithila'],
  'चित्रकूट': [80.87, 25.2, 'Chitrakoot'], 'पंचवटी': [73.79, 20.0, 'Panchavati'], 'किष्किंधा': [76.46, 15.33, 'Kishkindha'], 'रामेश्वरम': [79.3, 9.29, 'Rameswaram'], 'लंका': [80.7, 7.9, 'Lanka'],
  'कैलाश': [81.31, 31.07, 'Kailash'], 'बद्रीनाथ': [79.49, 30.74, 'Badrinath'], 'केदारनाथ': [79.07, 30.73, 'Kedarnath'], 'हरिद्वार': [78.16, 29.95, 'Haridwar'], 'उज्जैन': [75.78, 23.18, 'Ujjain'],
  'सोमनाथ': [70.4, 20.89, 'Somnath'], 'पुरी': [85.83, 19.8, 'Puri'], 'गया': [85.0, 24.79, 'Gaya'], 'नैमिषारण्य': [80.48, 27.35, 'Naimisharanya'], 'कामाख्या': [91.7, 26.17, 'Kamakhya'],
  'तक्षशिला': [72.83, 33.75, 'Takshashila'], 'गांधार': [71.57, 34.0, 'Gandhara'], 'पाटलिपुत्र': [85.14, 25.6, 'Pataliputra'], 'गंगासागर': [88.08, 21.65, 'Gangasagar'], 'वृंदावन': [77.7, 27.58, 'Vrindavan'],
  'प्रभास': [70.4, 20.89, 'Prabhas'], 'कुंडिनपुर': [77.95, 20.95, 'Kundinapura'], 'विदर्भ': [78.5, 20.7, 'Vidarbha'], 'मगध': [85.42, 25.03, 'Magadha'], 'नासिक': [73.79, 20.0, 'Nashik'], 'शंभल': [78.57, 28.58, 'Sambhal'],
};
const placeOf = (name) => PLACES[name] || Object.values(PLACES).find((p) => p[2].toLowerCase() === String(name).toLowerCase());
export const mapCard = card(0, 820, (o) => {
  const S = o.scale ?? 24, X = (lon) => (lon - 79) * S, Y = (lat) => -(lat - 22) * S * 1.06, P = ([lo, la]) => [X(lo), Y(la)];
  const w = 37 * S + 80, h = 33 * S * 1.06 + 80;
  patra(w, h, { col: '#D9D3B8', ...o });
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2 + 36, -h / 2 + 36, w - 72, h - 72); ctx.clip();
  // the sea: ink hatching
  ctx.strokeStyle = rgba('#3A6A7A', 0.28); ctx.lineWidth = 1.6; for (let yy = -h / 2; yy < h / 2; yy += 16) { ctx.beginPath(); for (let xx = -w / 2; xx < w / 2; xx += 8) ctx.lineTo(xx, yy + Math.sin(xx * 0.06 + yy) * 2); ctx.stroke(); }
  for (const shape of [LAND, LANKA]) leather(shape.map(P), { col: '#E9D49A', poly: true, edge: 3, holes: 0, glow: 0.5, deco: (I, B) => { for (let k = 0; k < 6; k++) softEll(B.x0 + rnd(k * 2.7) * B.w, B.y0 + rnd(k * 4.1) * B.h, 120, 90, '#B88A4A', 0.12); } });
  // the Himalaya: rows of little peaks (a natural line, not a border)
  for (let k = 0; k < 26; k++) { const u = k / 25, lo = lerp(71.5, 95.5, u), la = lerp(35.0, 28.6, u) + Math.sin(u * 9) * 0.6 - (u > 0.4 ? 1.2 : 0); const [x, y] = P([lo, la]); leather([[x - 16, y + 10], [x, y - 18 - rnd(k) * 8], [x + 16, y + 10]], { col: '#8A7A6A', poly: true, edge: 2, holes: 0, glow: 0 }); leather([[x - 5, y - 8], [x, y - 18 - rnd(k) * 8], [x + 5, y - 8]], { col: '#F2F2EE', poly: true, edge: 0, holes: 0, glow: 0 }); }
  for (const [nm, r] of Object.entries(RIVERS)) inkLine(r.map(P), nm === 'saraswati' ? 2 : 3.4, rgba('#3A6A9A', nm === 'saraswati' ? 0.35 : 0.75));
  const pl = (o.places || []).map((n) => [n, placeOf(n)]).filter(([, p]) => p);
  if (o.route && pl.length > 1) {   // a dotted path from place to place, drawn on with o.u
    const pts = pl.map(([, p]) => P(p)); let tot = 0; const segs = pts.slice(1).map((q, i) => { const l = Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]); tot += l; return l; });
    let left = tot * clamp(o.u ?? 1); ctx.strokeStyle = '#B3261E'; ctx.lineWidth = 4.5; ctx.setLineDash([12, 10]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...pts[0]);
    for (let i = 0; i < segs.length && left > 0; i++) { const f = Math.min(1, left / segs[i]); ctx.lineTo(lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)); left -= segs[i]; }
    ctx.stroke(); ctx.setLineDash([]);
  }
  pl.forEach(([n, p], i) => {
    const [x, y] = P(p), on = [].concat(o.hl ?? []).includes(i) || [].concat(o.hl ?? []).includes(n), pulse = on ? 1 + 0.25 * Math.sin((o.t ?? 0) * 5) : 1;
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'screen'; softEll(x, y, 60 * pulse, 60 * pulse, '#FF9A3A', 0.8); ctx.restore(); }
    leather(ellPts(x, y, on ? 13 : 9, on ? 13 : 9, 14), { col: on ? '#C23A1E' : '#6E2A1A', edge: 2, holes: 0, glow: 0.6 });
    const lab = LANG.en ? p[2] : (PLACES[n] ? n : Object.keys(PLACES).find((k) => PLACES[k] === p));
    ctx.font = HEAD(on ? 34 : 28); ctx.fillStyle = on ? '#7A1A0E' : INKC; ctx.textAlign = x > 200 ? 'right' : 'left'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = rgba('#E9D49A', 0.85); const lx = x + (x > 200 ? -18 : 18); ctx.strokeText(lab, lx, y - 2); ctx.fillText(lab, lx, y - 2);
  });
  ctx.restore();
  if (o.label) { ctx.font = HEAD(46); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(30,12,4,0.8)'; ctx.strokeText(o.label, 0, -h / 2 - 50); ctx.fillText(o.label, 0, -h / 2 - 50); }
}, 0.72);

// ───────────── more ─────────────
export const pagesFan = card(0, 800, (o) => {
  const n = o.n ?? 9, kk = eo(clamp(o.show ?? 1));
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) / n * 1.1 * kk, dx = (i - (n - 1) / 2) * 34 * kk;
    ctx.save(); ctx.translate(dx, Math.abs(i - (n - 1) / 2) * 10 * kk); ctx.rotate(a);
    leather([[-230, -70], [230, -70], [236, 0], [230, 70], [-230, 70], [-236, 0]], { col: shade(PAPER, -0.04 * (i % 3)), poly: true, edge: 3, holes: 0, glow: i === n - 1 ? 0.8 : 0.2, deco: (I, B) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) inkLine([[B.x0 + 24 + c * 48, B.y0 + 26 + r * 26], [B.x0 + 56 + c * 48 + rnd(c + r * 9 + i) * 8, B.y0 + 26 + r * 26]], 2.2, rgba(INK, 0.45)); } });
    holes([[-150, 0], [150, 0]], 5); ctx.restore();
  }
  if (o.label) { ctx.font = BODY(30); ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.label, 0, 220); }
  if (o.sound !== false) SND.hit('paper');
});
export const mythText = card(2, 780, (myth, text, o) => {
  const w = o.w ?? 880, u = o.u ?? 1;
  const box = (y, kicker, body, col, ink, mark) => {
    const [s, ls] = fit(body, 50, w - 140, 3), h = 110 + ls.length * s * 1.3;
    ctx.save(); ctx.translate(0, y);
    if (col) plaque(w, h, { col }); else patra(w, h);
    ctx.font = BODY(26); ctx.fillStyle = col ? GOLD : RED; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(kicker, 0, -h / 2 + 46);
    ctx.font = HEAD(s); ctx.fillStyle = ink; ls.forEach((l, i) => ctx.fillText(l, 0, -h / 2 + 96 + s * 0.4 + i * s * 1.3));
    if (mark) mark(h); ctx.restore(); return h;
  };
  box(-200, o.k1 ?? L('लोग कहते हैं', 'PEOPLE SAY'), myth, '#3A2A2A', rgba(CREAM, u > 0.4 ? 0.55 : 1), (h) => {
    if (u > 0.4) { const k = clamp((u - 0.4) / 0.2); inkLine([[-w / 2 + 60, 10], [lerp(-w / 2 + 60, w / 2 - 60, k), 0]], 7, '#C23A1E'); }
  });
  if (u > 0.55) { ctx.save(); ctx.globalAlpha *= clamp((u - 0.55) * 4); box(170, o.label2 ?? L('ग्रंथ में', 'THE TEXT'), text, null, INKC, (h) => tick(w / 2 - 70, -h / 2 + 46, 1.4)); ctx.restore(); }
});
export const quote = card(1, 760, (text, o) => {
  const w = o.w ?? 900, [s, ls] = fit(text, o.size ?? 64, w - 200, 4), h = 140 + ls.length * s * 1.35 + (o.who ? 60 : 0);
  patra(w, h, o);
  ctx.font = HEAD(170); ctx.fillStyle = rgba(RED, 0.35); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('“', -w / 2 + 90, -h / 2 + 90); ctx.fillText('”', w / 2 - 90, h / 2 - 50 - (o.who ? 60 : 0));
  ctx.font = HEAD(s); ctx.fillStyle = INKC; ls.forEach((l, i) => inkText(l, 0, -h / 2 + 80 + s * 0.5 + i * s * 1.35, clamp((o.u ?? 1) * ls.length - i), INKC));
  if (o.who) { ctx.font = BODY(32); ctx.fillStyle = RED; ctx.textAlign = 'right'; ctx.fillText('— ' + o.who, w / 2 - 80, h / 2 - 60); }
});
export const chapter = card(2, 860, (num, title, o) => {
  const w = o.w ?? 860, [s, ls] = fit(title, 84, w - 120, 3), h = 220 + ls.length * s * 1.3;
  plaque(w, h, { col: o.col || '#4A160E', ...o });
  ctx.font = BODY(32); ctx.fillStyle = GOLD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${o.kicker ?? L('भाग', 'PART')} ${num}`, 0, -h / 2 + 76);
  lotusRule(-h / 2 + 116, w * 0.4, '#E8B54B');
  ctx.font = HEAD(s); ctx.fillStyle = CREAM; ls.forEach((l, i) => ctx.fillText(l, 0, -h / 2 + 170 + s * 0.5 + i * s * 1.3));
});
/** a small Subscribe chip with a bell, bottom right (o.k), once in a long video */
export function subChip(o = {}) {
  over(() => {
    const k = o.k ?? 1; if (k <= 0) return;
    ctx.save(); ctx.setTransform(CAM.base || new DOMMatrix());
    const s = VIEW.long ? 0.9 : 1; ctx.translate(VIEW.long ? W - 330 : (o.x ?? 540), VIEW.long ? H - 200 : (o.y ?? 1180)); ctx.scale(s * pop(k), s * pop(k)); ctx.globalAlpha *= clamp(k * 3);
    const text = o.text ?? L('सब्सक्राइब करें', 'SUBSCRIBE'); ctx.font = HEAD(44); const w = ctx.measureText(text).width + 130;
    leather([[-w / 2, -40], [w / 2, -40], [w / 2 + 18, 0], [w / 2, 40], [-w / 2, 40], [-w / 2 - 18, 0]], { col: '#B3261E', poly: true, edge: 5, holes: 12, glow: 1.2 });
    ctx.save(); ctx.translate(-w / 2 + 52, 0); ctx.rotate(Math.sin((o.t ?? 0) * 9) * 0.25 * clamp(1 - Math.abs(k - 1)));   // the bell rings as it appears
    leather([[-16, 14], [-14, -6], [-8, -18], [0, -22], [8, -18], [14, -6], [16, 14]], { col: '#F3C66A', poly: false, edge: 2, holes: 0, glow: 0.6 }); ctx.fillStyle = '#F3C66A'; ctx.beginPath(); ctx.arc(0, 19, 5, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = CREAM; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, -w / 2 + 92, 3);
    ctx.restore();
  }, o);
}

// ───────────── the tags a line asks for (script.json lines[].src / lines[].read), drawn by main.js ─────────────
let TAGS = [];
/** script.json lines: "src": "गरुड़ पुराण 3.16" puts the source tag up while that line plays (it stays for the next lines
 *  until another "src" or "src": ""); "read": "text" | "ours" the same for the read tag */
export function buildLineTags(script, lines) {
  TAGS = []; let src = '', read = '';
  (script.lines || []).forEach((l, i) => {
    if (l.src != null) src = l.src; if (l.read != null) read = l.read;
    if (l.end) { src = ''; read = ''; }
    const t0 = lines[i]?.start, t1 = lines[i + 1]?.start ?? lines[i]?.end;
    if (t0 != null && (src || read)) TAGS.push({ t0: t0 - 0.12, t1: t1 - 0.12, src, read });
  });
  // join runs of the same tag into one (no pop between lines)
  const out = []; for (const g of TAGS) { const p = out[out.length - 1]; if (p && p.src === g.src && p.read === g.read && g.t0 - p.t1 < 0.3) p.t1 = g.t1; else out.push({ ...g }); }
  TAGS = out;
}
export function drawLineTags(t) {
  for (const g of TAGS) {
    if (t < g.t0 || t > g.t1 + 0.3) continue;
    const k = Math.min(clamp((t - g.t0) / 0.45), clamp((g.t1 + 0.3 - t) / 0.3));
    if (g.src) sourceTag(g.src, { k, now: true });
    if (g.read) readTag(g.read, { k, now: true });
  }
}
