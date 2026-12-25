// Speed: big still pieces (a peepal with 150 leaves, a row of huts, a haveli wall) are drawn once per shot into a
// picture and reused on every frame. cached(key, [x0, y0, x1, y1], fn) draws fn (in the current coordinates, inside
// that box, shadows included) at the sharpest size the shot needs (its closest zoom, SHOT.zmax), then pastes it.
// fn must not call depth() and must not animate. The light map is added later (light.js), so nothing about the light
// is baked in: a cached tree still flickers with the lantern.
import { ctx, setCtx, CAM, SHOT, PX } from './lib.js';

const CACHE = new Map(); let PIX = 0;
const BUDGET = 40e6;                                            // cached pixels kept at most (~160 MB)
export function cached(key, box, fn) {
  const [x0, y0, x1, y1] = box, m = ctx.getTransform(), sc = Math.hypot(m.a, m.b);
  if (globalThis.NOCACHE) { fn(); return; }
  const res = Math.min(2.5 * PX, Math.ceil(sc * Math.max(1, (SHOT.zmax || 1) / (CAM.z || 1)) * 4) / 4);
  const k = `${SHOT.id}|${key}|${res}|${box.join(',')}`;
  let c = CACHE.get(k);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((x1 - x0) * res)); c.height = Math.max(1, Math.ceil((y1 - y0) * res));
    const g = c.getContext('2d'), keep = ctx;
    setCtx(g); g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
    try { fn(); } finally { setCtx(keep); }
    CACHE.set(k, c); PIX += c.width * c.height;
    for (const [kk, cc] of CACHE) { if (PIX <= BUDGET || kk === k) break; PIX -= cc.width * cc.height; CACHE.delete(kk); cc.width = cc.height = 0; }
  } else { CACHE.delete(k); CACHE.set(k, c); }                  // most recently used last
  ctx.drawImage(c, x0, y0, x1 - x0, y1 - y0);
}
