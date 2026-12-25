// The only words on screen (no subtitles in this style):
//   · the title card, script.title_card { line, until, text, sub, series }: the story's name on a torn paper strip,
//     shown from line `line` to the end of line `until` (series = the small band above, e.g. "RAAT KA NIYAM · #1")
//   · the end card (automatic, from the first line with "end": true): a lantern lights up the channel's name, handle and
//     a Follow chip (script.brand { name, native, handle, follow }).
import { ctx, W, H, clamp, lerp, seg, eo, eob, isLong, screenT, rnd, noise, depth } from './lib.js';
import { L, Le } from './timing.js';
import { piece, P, strip, brad } from './paper.js';
import { lantern } from './props.js';
import { night } from './light.js';

export const OV = { endStart: null };
let S = { lines: [] }, TC = null;
export function buildOverlays(script) {
  S = script; TC = null;
  const tc = script.title_card;
  if (tc && tc.text) {
    const a = tc.at ?? (tc.line != null ? L(tc.line) : 0.4), b = tc.end ?? (tc.until != null ? Le(tc.until) + 0.3 : a + 2.6);
    TC = { a, b, ...tc };
  }
  const ei = script.lines.findIndex((l) => l.end);
  OV.endStart = ei >= 0 ? L(ei) - 0.15 : null;
}
const FONT = (w, px) => `${w} ${px}px Yatra, Poppins, sans-serif`;
function fitText(text, max, px, w = 400) { ctx.font = FONT(w, px); const m = ctx.measureText(text).width; return m > max ? px * max / m : px; }

export function drawOverlays(t) {
  if (!TC || t < TC.a || t > TC.b) return;
  const k = eob(seg(t, TC.a, TC.a + 0.45)), out = clamp((TC.b - t) / 0.3), a = Math.min(clamp((t - TC.a) / 0.15), out);
  const long = isLong(), cx = W / 2, cy = TC.y ?? (long ? H * 0.2 : H * 0.2), sc = lerp(0.85, 1, k), rot = (1 - k) * -0.05 + 0.012 * noise(t * 0.5, 3);
  ctx.save(); screenT(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc);
  const w = long ? 1000 : 900, h = long ? 210 : 230;
  if (TC.series) {
    ctx.font = '700 34px Poppins'; const sw = ctx.measureText(TC.series).width + 80;
    strip(0, -h / 2 - 28, sw, 62, '#1A1418', 9, { shadow: 10 });
    ctx.fillStyle = '#E8C26A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(TC.series, 0, -h / 2 - 26);
  }
  strip(0, 0, w, h, '#EFE6CF', 17);
  const px = fitText(TC.text, w - 100, long ? 120 : 130);
  ctx.font = FONT(400, px); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#9E1E16'; ctx.fillText(TC.text, 0, TC.sub ? -22 : 6);
  if (TC.sub) { ctx.font = '600 40px Poppins'; ctx.fillStyle = '#2A1E1A'; ctx.fillText(TC.sub, 0, h / 2 - 46); }
  for (const dx of [-w / 2 + 30, w / 2 - 30]) brad(dx, -h / 2 + 30, 10);
  ctx.restore();
}

/** the end card: a shot (main.js adds it). A lantern sways in from the top and lights the channel's name. */
export function endCard(lt, d, t) {
  const B = S.brand || {}, long = isLong();
  night('#0E0C16', 1);
  piece(P([[-800, -800], [W + 800, -800], [W + 800, H + 800], [-800, H + 800]], 3, 0), '#3A3040', { shadow: 0, tex: 0.6, edge: 0 });
  const lx = W / 2, ly = long ? H * 0.08 : H * 0.2, k = eo(seg(lt, 0, 0.7));
  ctx.save(); ctx.strokeStyle = '#1A1410'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lx, -100); ctx.lineTo(lx, ly + 20 - (1 - k) * 300); ctx.stroke(); ctx.restore();
  lantern(lx, ly - (1 - k) * 300, long ? 1.4 : 1.8, { light: long ? 1300 : 1700, swing: 0.06 }, t);
  const cy = long ? H * 0.56 : H * 0.5, a = eo(seg(lt, 0.3, 0.9));
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, cy + (1 - a) * 40);
  strip(0, 0, long ? 900 : 860, long ? 200 : 220, '#EFE6CF', 23);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const name = B.native || B.name || 'चौखट के पार';
  ctx.font = FONT(400, fitText(name, 760, long ? 100 : 108)); ctx.fillStyle = '#9E1E16'; ctx.fillText(name, 0, -16);
  ctx.font = '600 40px Poppins'; ctx.fillStyle = '#2A1E1A'; ctx.fillText(B.handle || '@ChaukhatKePaar', 0, long ? 64 : 70);
  ctx.restore();
  const b = eob(seg(lt, 0.8, 1.2));
  if (b > 0) {
    ctx.save(); ctx.translate(W / 2, cy + (long ? 200 : 230)); ctx.scale(b, b);
    const txt = B.follow || (long ? 'Subscribe for more' : 'Follow for more'); ctx.font = '700 46px Poppins'; const w = ctx.measureText(txt).width + 110;
    piece(P([[-w / 2, -44], [w / 2, -46], [w / 2 + 4, 44], [-w / 2 - 2, 46]], 31, 3), '#9E1E16', { shadow: 14 });
    ctx.fillStyle = '#FFF3E0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 2); ctx.restore();
  }
}
