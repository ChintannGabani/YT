'use strict';
// Story timing in one place, so picture and sound always agree. All times are frames (30 per second).
const W = 1080, H = 1920, FPS = 30, N = 300;
const T = { slam: 9, shot2: 52, lapseEnd: 138, catIn: 148, catAt: 195, push: 204, close: 215, wide: 229, flood: 283, end: 300 };
const KNOCKS = [22, 27, 32];
const LAST_DAY = 2190; // six years
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (f, a, b) => clamp((f - a) / (b - a));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = t => t * t * (3 - 2 * t);

function doorAngle(f) { // degrees, 0 = shut
  if (f < T.slam) return lerp(66, 0, Math.pow(f / T.slam, 2.2));
  if (f < T.push) return 0;
  if (f < T.wide) { const t = prog(f, T.push, T.wide), stick = 0.6 * t + 0.4 * (Math.floor(t * 5 + 0.35) / 5); return 17 * easeOut(clamp(stick)); }
  return lerp(17, 80, easeInOut(prog(f, T.wide, T.wide + 24))) + 3 * prog(f, T.wide + 24, T.end);
}
const openness = f => clamp(Math.sin(Math.min(90, doorAngle(f) * 1.12) * Math.PI / 180));
const lapse = f => prog(f, T.shot2 + 3, T.lapseEnd);
const dayNumber = f => (f < T.shot2 ? 1 : Math.max(1, Math.round(Math.exp(Math.log(LAST_DAY) * Math.pow(lapse(f), 0.92)))));
function catPath(f) { // where the cat is, and how far it has walked (in strides)
  const t = prog(f, T.catIn, T.catAt), q = t < 0.85 ? t * 1.06 : 0.901 + 0.099 * easeOut((t - 0.85) / 0.15);
  const x = lerp(-96, 398, q);
  return { x, y: lerp(1482, 1440, q), stride: (x + 96) / 128, walk: 1 - smooth(prog(f, T.catAt - 5, T.catAt)), rear: smooth(prog(f, 196, 203)), press: smooth(prog(f, 203, 210)) };
}
module.exports = { W, H, FPS, N, T, KNOCKS, LAST_DAY, doorAngle, openness, lapse, dayNumber, catPath };
