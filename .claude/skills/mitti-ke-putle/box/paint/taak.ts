// ताक: the shelf of the potter from very near. The camera goes along the dolls of the town. The last one is bare grey clay, and her head turns.
import { TAU, clamp, lerp, noise1, rng, shade } from '../../../../../engine/src/util.ts';
import { drawDoll } from '../../../../../engine/library/paint/doll.ts';
import { type P2, dab, ease, fbm2, glowAt, sheet, strokes } from '../../../../../engine/library/paint/kit.ts';
import type { Look } from '../../../../../engine/library/paint/pen.ts';
import type { Detail, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { boards, crack } from '../../../../../engine/library/paint/walls.ts';

/** Measures for a picture of 1920 x 1080: the board, the distance of two dolls, points for a metre of the real person. */
const BOARD = 868,
  STEP = 356,
  K = 352,
  FIRST = 300;
const ROW = ['suresh', 'meera', 'golu', 'chutki', 'dadi', 'lala', 'kiran'];
const LAST = FIRST + (ROW.length + 1) * STEP,
  LONG = LAST + 760;

/** The long shelf with all painted dolls. After the last one a ring in the dust shows that somebody stood there. */
export function paintShelf(people: Record<string, Look>): Painting {
  const { c, g } = sheet(LONG, 1080),
    r = rng(12),
    wall = (x: number, y: number, q: () => number) =>
      shade('#b07f50', clamp(0.72 + 0.6 * fbm2(x / 420, y / 210, 3), 0.4, 1.2) * (0.86 + q() * 0.28));
  g.fillStyle = '#a8794c';
  g.fillRect(0, 0, LONG, 1080);
  strokes(g, [0, 0, LONG, BOARD], 2600, 230, 84, wall, { seed: 4, spread: 1.4, a: 0.7 });
  strokes(g, [0, 0, LONG, BOARD], 5200, 96, 26, wall, { seed: 6, spread: 1.9, a: 0.55 });
  for (const [x, y, l, a] of [
    [420, 90, 330, 1.3],
    [1540, 60, 280, 1.9],
    [2700, 120, 420, 1.1],
  ])
    crack(g, x, y, l, a, r, 5);
  // the board above throws its shadow, white dots run along the wall
  boards(g, 0, -10, LONG, 74, 1, '#6d4a30', r);
  const e = g.createLinearGradient(0, 64, 0, 250);
  e.addColorStop(0, 'rgba(18,8,12,.8)');
  e.addColorStop(1, 'rgba(18,8,12,0)');
  g.fillStyle = e;
  g.fillRect(0, 64, LONG, 190);
  g.fillStyle = 'rgba(244,236,214,.5)';
  for (let x = 40, i = 0; x < LONG; x += 58, i++) {
    g.beginPath();
    g.arc(x, 300 + (i % 2) * 26 + 5 * (r() - 0.5), 8, 0, TAU);
    g.fill();
  }

  boards(g, 0, BOARD - 34, LONG, 118, 1, '#8a5f3e', r);
  boards(g, 0, BOARD + 84, LONG, 130, 1, '#5c3e2a', r);
  g.fillStyle = 'rgba(10,5,8,.75)';
  g.fillRect(0, BOARD + 80, LONG, 7);
  for (let i = 0; i < 260; i++) dab(g, r() * LONG, BOARD - 30 + r() * 100, 90, 12, 0, '#d9c39a', 0.12, i);
  ROW.forEach((id, i) => {
    const x = FIRST + i * STEP,
      y = BOARD + 14;
    shadow(g, x, y);
    drawDoll(g, people[id] ?? { name: id }, x, y, K, {
      light: [x + 420, 500],
      painted: 1,
      turn: [26, -14, 34, 8, -20, 18, -30][i],
      t: 1.4 + i * 1.7,
      line: 3.4,
    });
  });
  const x = LAST - STEP;
  g.strokeStyle = 'rgba(232,214,176,.55)';
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(x, BOARD + 16, 88, 24, 0, 0, TAU);
  g.stroke();
  return { c, S: 1, x: 0, top: 0 };
}

function shadow(g: ReturnType<typeof sheet>['g'], x: number, y: number) {
  const e = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  e.addColorStop(0, 'rgba(14,6,10,.72)');
  e.addColorStop(1, 'rgba(14,6,10,0)');
  g.save();
  g.translate(x - 46, y + 6);
  g.scale(190, 32);
  g.fillStyle = e;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

export const taak: Detail = {
  note: 'the shelf with the dolls from near: the camera goes along them, the last one is bare clay (person "koi") and turns her head to us at the end of the shot',
  draw(s: Stage) {
    const { T, t } = s,
      dur = Math.max(1.5, s.now.dur),
      q = s.H / 1080,
      wide = s.W / q,
      go = ease(t, 0.15, dur * 0.72),
      x0 = lerp(0, LONG - wide - 60, go) + 5 * noise1(T * 0.8, 2),
      late = ease(t, dur * 0.7, dur * 0.94),
      near = 1 + 0.07 * late,
      p = s.sheet('taak');
    const at = (x: number, y: number): P2 => [(x - x0 - wide / 2) * near * q + s.W / 2, (y - 560) * near * q + 560 * q],
      step = Math.floor(T * 12) / 12,
      b = s.blank('taak'),
      k = p.S;
    b.g.setTransform(near * q, 0, 0, near * q, ...at(x0, 0));
    b.g.drawImage(p.c, -x0, 0, p.c.width / k, p.c.height / k);
    b.g.setTransform(near * q, 0, 0, near * q, ...at(0, 0));
    shadow(b.g, LAST, BOARD + 14);
    const koi = s.now.people.koi ?? { name: 'koi', sex: 'f', hair: 'loose', outfit: 'saree', ghost: true };
    drawDoll(b.g, { ...koi, ghost: true }, LAST, BOARD + 14, K, {
      light: [LAST - 420, 520],
      painted: 0,
      turn: -24,
      head: lerp(-52, 30, late) + 1.2 * noise1(step * 6, 4) * late,
      eyes: ease(t, dur * 0.86, dur * 0.95),
      t: 1.2,
      line: 3.4,
    });
    // the lamp goes along with the camera, and gets weak at the end
    const power = (0.95 - 0.3 * late) * (0.93 + 0.07 * noise1(T * 9, 1) + 0.06 * noise1(T * 23, 2)),
      lx = lerp(0.34, 0.5, go) * s.W,
      ly = 0.36 * s.H,
      m = s.blank('taak-shape');
    m.g.drawImage(b.c, 0, 0);
    const map = s.light('taak', s.tone('shelf'), [
      { x: lx, y: ly, r: 1500 * s.u, color: '#ffc588', power: 1.7 * power },
      { x: lx, y: ly, r: 620 * s.u, color: '#ffe6bd', power: 0.55 * power },
    ]);
    b.g.setTransform(1, 0, 0, 1, 0, 0);
    b.g.globalCompositeOperation = 'multiply';
    b.g.drawImage(map, 0, 0, Math.ceil(s.W / 4), Math.ceil(s.H / 4), 0, 0, s.W, s.H);
    b.g.globalCompositeOperation = 'source-over';
    s.g.drawImage(b.c, 0, 0, s.W, s.H, 0, 0, s.W, s.H);
    s.g.save();
    s.g.globalCompositeOperation = 'screen';
    glowAt(s.g, lx + 0.1 * s.W, -0.05 * s.H, 760 * s.u, '#ffb060', 0.4 * power, 0.4);
    s.g.restore();
  },
};
