// Overlays on top of every shot, all from script.json (a new video only edits the script):
//   · captions: OFF unless script.captions asks for them: "hindi" (Devanagari: a line's "cap_hi", else its spoken
//     "text" split at the commas), "english" (a line's "cap_en"; with an English narrator, else its spoken "text"),
//     "hinglish" (a line's "cap", Roman Hindi), or "off".
//     They sit on a palm-leaf strip at CAP.y (above YouTube's bottom title area). "*" marks the key word (red), "|"
//     splits the line into chunks that appear one after another. Chunks share the line's time by length.
//     The word being spoken lights up (a warm lamp glow behind it), words still to come are dimmer, spoken words stay
//     dark: the measured karaoke rhythm, in our colours. A shot's capY moves the strip (e.g. 470 when the action is low).
//   · title plate: script.title_card { line, until, text, sub } (the story's name, shown when the narration names it)
//   · tag (small, under the festoon): script.tag, e.g. "कथा · तिरुक्कडवूर परंपरा"
//   · end card from the first line with "end": true: a lamp lights up, the channel's name, handle and a Follow chip.
import { ctx, W, H, clamp, lerp, seg, eo, eob, rgba, softEll, TAU, noise, VIEW, FORMAT_HOOKS } from './lib.js';
import { T, L, Le } from './timing.js';
import { leather, holes, band, LIGHT } from './leather.js';
import { screen, toran, rays } from './stage.js';
import { flame } from './puppet.js';

export const CAP = { y: 1378, size: 62, maxW: 820, x: 520, yShot: null, karaoke: true };   // x: a little left of centre (Shorts buttons sit on the right)
// a long video (16:9): the strip at the bottom centre, wider
FORMAT_HOOKS.push(() => Object.assign(CAP, VIEW.long ? { y: H - 118, size: 54, maxW: 1400, x: W / 2 } : { y: 1378, size: 62, maxW: 820, x: 520 }));
export const OV = { endStart: null, captions: 'off', missing: [] };
const FONT = (px) => `${px}px Yatra, Poppins, sans-serif`;
let caps = [], S = { lines: [] };

export function buildOverlays(script) {
  S = script; caps = [];
  const mode = String(script.captions || 'off').toLowerCase();
  OV.captions = mode; OV.missing = [];
  if (!['hindi', 'english', 'hinglish'].includes(mode)) return finish(script);
  script.lines.forEach((ln, i) => {
    if (ln.end || ln.nocap) return;
    const spoken = () => String(ln.text || '').replace(/[।.!]+$/u, '').split(/,\s*/).flatMap((p) => {   // the spoken words: chunks at the
      const w = p.split(/\s+/).filter(Boolean), n = Math.ceil(w.length / 5), k = Math.ceil(w.length / Math.max(1, n));   // commas, 5 words at most
      return Array.from({ length: n }, (_, j) => w.slice(j * k, j * k + k).join(' ')).filter(Boolean); }).join(' | ');
    const english = /^[ab]/.test(String(script.voice || ''));                                     // an English narrator (af_, am_, bf_, bm_)
    const pick = mode === 'english' ? ln.cap_en ?? (english ? spoken() : null) : mode === 'hinglish' ? ln.cap : ln.cap_hi ?? spoken();
    if (pick == null) { OV.missing.push(i); return; }
    const shown = String(pick).trim(); if (!shown) return;
    const parts = shown.split('|').map((p) => p.trim()).filter(Boolean);
    const a = L(i), b = Le(i), total = parts.reduce((s, p) => s + p.replace(/\*/g, '').length, 0);
    let t0 = a;
    parts.forEach((p, k) => {
      const d = (b - a) * p.replace(/\*/g, '').length / total;
      caps.push({ s: t0, sp: t0 + d, e: k === parts.length - 1 ? b + Math.min(0.35, ln.gap ?? 0.3) : t0 + d, text: p, line: i }); t0 += d;
    });
  });
  for (let k = 0; k < caps.length - 1; k++) caps[k].e = Math.min(caps[k].e, caps[k + 1].s);
  finish(script);
}
function finish(script) {
  const ei = script.lines.findIndex((l) => l.end);
  OV.endStart = ei >= 0 ? L(ei) - 0.15 : null;
}
export const captionList = () => caps.map((c) => ({ s: c.s, e: c.e, text: c.text }));

/** words with the key word marked: "Solah saal ki *umar* mein" → [{w, key}] */
const words = (text) => text.split(/\s+/).filter(Boolean).map((w) => ({ w: w.replace(/\*/g, ''), key: w.includes('*') }));

function leafStrip(cx, cy, w, h, a) {
  ctx.save(); ctx.globalAlpha = a;
  const pts = [[-w / 2, -h * 0.36], [-w / 2 + 30, -h / 2], [w / 2 - 30, -h / 2], [w / 2, -h * 0.36], [w / 2, h * 0.36], [w / 2 - 30, h / 2], [-w / 2 + 30, h / 2], [-w / 2, h * 0.36]].map(([x, y]) => [cx + x, cy + y]);
  const keep = { ...LIGHT }; LIGHT.col = '#FFC060'; LIGHT.k = 0.7;
  leather(pts, { col: '#E8D39C', poly: true, edge: 5, holes: 0, glow: 0.6, deco: (I, B) => {
    ctx.strokeStyle = rgba('#5A3A10', 0.25); ctx.lineWidth = 2;
    for (const y of [cy - h * 0.3, cy + h * 0.3]) { ctx.beginPath(); ctx.moveTo(B.x0, y); ctx.lineTo(B.x1, y); ctx.stroke(); }
  } });
  holes([[cx - w / 2 + 26, cy], [cx + w / 2 - 26, cy]], 6);
  Object.assign(LIGHT, keep);
  ctx.restore();
}
function drawCaption(t) {
  if (OV.endStart != null && t >= OV.endStart) return;
  const c = caps.find((c) => t >= c.s && t < c.e); if (!c) return;
  const k = clamp((t - c.s) / 0.16), out = clamp((c.e - t) / 0.1);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); capStrip(c.text, Math.min(eo(k), out), lerp(0.92, 1, eob(k)), CAP.karaoke ? clamp((t - c.s) / Math.max(0.05, c.sp - c.s)) : null); ctx.restore();
}
/** one caption on its palm-leaf strip at CAP (in the current transform): text with *key* word, alpha a, scale sc */
export function capStrip(text, a = 1, sc = 1, prog = null) {
  const ws = words(text);
  ctx.save();
  let size = CAP.size; ctx.font = FONT(size);
  const space = size * 0.28, width = () => ws.reduce((s, w) => s + ctx.measureText(w.w).width, 0) + space * (ws.length - 1);
  while (width() > CAP.maxW - 90 && size > 40) { size -= 2; ctx.font = FONT(size); }
  const tw = width();
  ctx.translate(CAP.x, CAP.yShot ?? CAP.y); ctx.scale(sc, sc);
  leafStrip(0, 0, Math.max(360, tw + 120), size * 1.75, a);
  ctx.globalAlpha = a; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  let x = -tw / 2;
  const tot = ws.reduce((n, w) => n + w.w.length + 1, 0); let c0 = 0;
  for (const w of ws) {
    const ww = ctx.measureText(w.w).width, u0 = c0 / tot, u1 = (c0 + w.w.length + 1) / tot; c0 += w.w.length + 1;
    const state = prog == null ? 'past' : prog >= u1 ? 'past' : prog >= u0 ? 'now' : 'next';
    if (state === 'now') {   // the lamp glow behind the word being said
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; softEll(x + ww / 2, 0, ww * 0.62 + 18, size * 0.62, '#F0B040', 0.75 * a); ctx.restore();
    }
    ctx.globalAlpha = a * (state === 'next' ? 0.5 : 1);
    ctx.fillStyle = w.key ? '#B3261E' : state === 'now' ? '#1E0A02' : '#3A1606';
    ctx.fillText(w.w, x, size * 0.06); x += ww + space;
  }
  ctx.restore();
}

function titlePlate(t) {
  const tc = S.title_card; if (!tc) return;
  const a0 = L(tc.line ?? 0) + (tc.delay ?? 0), a1 = tc.until != null ? Le(tc.until) : a0 + 3;
  if (t < a0 || t > a1 + 0.4) return;
  const k = eob(clamp((t - a0) / 0.5)), out = clamp((a1 + 0.4 - t) / 0.4), a = Math.min(clamp((t - a0) / 0.25), out);
  const ps = VIEW.long ? 0.8 : 1, py = VIEW.long ? 330 : tc.y ?? 430;   // a long video: under the festoon, a little smaller
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.translate(W / 2, py); ctx.scale(lerp(0.7, 1, k) * ps, lerp(0.7, 1, k) * ps); ctx.globalAlpha = a;
  ctx.font = FONT(tc.size || 120); const w = Math.max(520, ctx.measureText(tc.text).width + 140);
  const h = (tc.size || 120) * 1.35 + (tc.sub ? 70 : 0);
  leather([[-w / 2, -h / 2 + 30], [-w / 2 + 30, -h / 2], [w / 2 - 30, -h / 2], [w / 2, -h / 2 + 30], [w / 2, h / 2 - 30], [w / 2 - 30, h / 2], [-w / 2 + 30, h / 2], [-w / 2, h / 2 - 30]], { col: '#8E2A1E', poly: true, edge: 7, holes: 22, glow: 1.2, deco: (I, B) => { band(B, B.y0 + 4, 20, { fillIn: '#D89A3E', dots: '#8E2A1E' }); band(B, B.y1 - 24, 20, { fillIn: '#D89A3E', dots: '#8E2A1E' }); } });
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#FFE7A8';
  ctx.fillText(tc.text, 0, tc.sub ? -28 : 6);
  if (tc.sub) { ctx.font = FONT(46); ctx.fillStyle = '#F3C66A'; ctx.fillText(tc.sub, 0, h / 2 - 66); }
  ctx.restore();
}
function tag(t) {
  if (!S.tag) return;
  const a = Math.min(clamp((t - 0.6) / 0.5), OV.endStart != null ? clamp((OV.endStart - t) / 0.4) : 1); if (a <= 0) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a * 0.92; ctx.font = FONT(34);
  const tw = ctx.measureText(S.tag).width, max = 700; if (tw > max) ctx.font = FONT(34 * max / tw);   // a long tag shrinks
  const w = Math.min(tw, max) + 60;
  const ty = VIEW.long ? 166 : 214;
  ctx.fillStyle = 'rgba(30,10,4,0.62)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, ty, w, 54, 27); ctx.fill();
  ctx.fillStyle = '#F6D58C'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(S.tag, W / 2, ty + 29);
  ctx.restore();
}

/** the end card (a shot of its own, added by main.js): the lamp lights, the name rises */
export function endCard(lt, d, t) {
  const b = S.brand || {};
  screen('divine', t, { lamp: [540, 900] });
  rays(540, 900, 560, t, clamp(lt / 0.8) * 0.8);
  toran(t);
  ctx.save(); ctx.translate(540, 1010); ctx.scale(2.2, 2.2);
  leather([[-90, 0], [90, 0], [56, 52], [-56, 52]], { col: '#B5652B', edge: 5, holes: 12 });
  if (lt > 0.35) flame(0, -2, clamp((lt - 0.35) / 0.4) * 1.6, t);
  ctx.restore();
  const k = eob(clamp((lt - 0.5) / 0.6));
  ctx.save(); ctx.globalAlpha = clamp((lt - 0.5) / 0.4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.translate(540, 600); ctx.scale(lerp(0.8, 1, k), lerp(0.8, 1, k));
  ctx.font = FONT(118); ctx.fillStyle = '#5A1A08'; ctx.fillText(b.native || b.name || 'Divine Tales', 0, 0);
  if (b.native && b.name) { ctx.font = FONT(56); ctx.fillStyle = '#7A2A10'; ctx.fillText(b.name, 0, 96); }
  ctx.restore();
  const k2 = eob(clamp((lt - 1.0) / 0.5));
  ctx.save(); ctx.globalAlpha = clamp((lt - 1.0) / 0.3); ctx.translate(540, 1290); ctx.scale(k2, k2);
  ctx.font = FONT(54); const label = b.follow || 'Follow karein', w = ctx.measureText(label).width + 110;
  leather([[-w / 2, -50], [w / 2, -50], [w / 2 + 20, 0], [w / 2, 50], [-w / 2, 50], [-w / 2 - 20, 0]], { col: '#B3261E', poly: true, edge: 6, holes: 18, glow: 1.2 });
  ctx.fillStyle = '#FFF0C8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 4);
  if (b.handle) { ctx.font = FONT(44); ctx.fillStyle = '#6A2410'; ctx.fillText(b.handle, 0, 112); }
  ctx.restore();
}
export function drawOverlays(t) { titlePlate(t); tag(t); drawCaption(t); }
