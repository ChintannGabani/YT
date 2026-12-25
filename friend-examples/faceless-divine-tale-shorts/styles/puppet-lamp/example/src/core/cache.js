// Speed: big still pieces (a banyan, a mountain range, a temple) are drawn once per shot into a picture and reused on
// every frame. cached(key, [x0, y0, x1, y1], fn) draws fn (in the current coordinates, inside that box, glow included)
// at the sharpest size the shot needs (its closest zoom, SHOT.zmax), then pastes it. fn must not call depth() and must
// not animate: it is drawn at the shot's start time SHOT.at (so a render resumed mid-shot gives the same frames).
import { ctx, setCtx, CAM, SHOT } from './lib.js';
import { LIGHT } from './leather.js';
import { SCREEN } from './stage.js';

const CACHE = new Map(); let PX = 0;
const BUDGET = 48e6;                                            // cached pixels kept at most (~190 MB)
export function cached(key, box, fn) {
  const [x0, y0, x1, y1] = box, m = ctx.getTransform(), sc = Math.hypot(m.a, m.b);
  const res = Math.min(2.5, Math.ceil(sc * Math.max(1, (SHOT.zmax || 1) / (CAM.z || 1)) * 2) / 2);
  if (SCREEN.mixing || globalThis.NOCACHE) { fn(SHOT.at); return; }   // the light changes every frame: nothing to reuse
  const k = `${SHOT.id}|${key}|${LIGHT.col}|${res}|${box.join(',')}`;
  let c = CACHE.get(k);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((x1 - x0) * res)); c.height = Math.max(1, Math.ceil((y1 - y0) * res));
    const g = c.getContext('2d'), keep = ctx, light = { ...LIGHT };
    LIGHT.k = (SCREEN.mood.k ?? 1) * 0.97;                       // a steady lamp (no flicker baked in)
    setCtx(g); g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    try { fn(SHOT.at); } finally { setCtx(keep); Object.assign(LIGHT, light); }
    CACHE.set(k, c); PX += c.width * c.height;
    for (const [kk, cc] of CACHE) { if (PX <= BUDGET || kk === k) break; PX -= cc.width * cc.height; CACHE.delete(kk); cc.width = cc.height = 0; }
  } else { CACHE.delete(k); CACHE.set(k, c); }                  // most recently used last
  ctx.drawImage(c, x0, y0, x1 - x0, y1 - y0);
}
