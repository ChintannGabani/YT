// खिड़की: the window of the locked house from very near. The lamp of somebody outside shines in. When a person of the dead is shown,
// the lamp goes out for a moment, and then she stands behind the bars.
import type { Canvas, Ctx } from '../../../../../engine/src/draw.ts';
import { clamp, css, lerp, mixc, noise1, rnd, rng, shade } from '../../../../../engine/src/util.ts';
import { dab, ease, glowAt, sheet, strokes } from '../../../../../engine/library/paint/kit.ts';
import type { Detail, Painting } from '../../../../../engine/library/paint/place.ts';
import type { Stage } from '../../../../../engine/library/paint/stage.ts';
import { deadFace, deadFingers } from './mare-hue.ts';

/** The hole of the window on a picture of 1920 x 1080. */
const X = 610,
  Y = 70,
  W = 780,
  H = 850,
  WIDE = 1920,
  HIGH = 1080;

/** Wall, frame and wings from near, painted once. */
export function windowWall(): Painting {
  const { c, g } = sheet(WIDE, HIGH),
    r = rng(8),
    old = (x: number, y: number, q: () => number) =>
      shade(mixc('#c9a67c', '#6d5a45', clamp(0.3 + noise1(x / 300, 2) * 0.2 + 0.5 * noise1(y / 260 + x / 700, 3))), 0.86 + q() * 0.28);
  g.fillStyle = '#c4a077';
  g.fillRect(0, 0, WIDE, HIGH);
  strokes(g, [0, 0, WIDE, HIGH], 1700, 250, 90, old, { seed: 5, spread: 1.4, a: 0.7 });
  strokes(g, [0, 0, WIDE, HIGH], 3600, 105, 28, old, { seed: 6, spread: 1.9, a: 0.55 });
  g.strokeStyle = 'rgba(30,18,16,.8)';
  for (const [x0, y0, turn] of [
    [300, 180, 1.2],
    [1640, 700, 2.6],
    [1500, 60, 1],
    [230, 860, 5.6],
  ]) {
    let x = x0,
      y = y0,
      a = turn;
    for (let i = 0; i < 16; i++) {
      a += (r() - 0.5) * 1.1;
      g.lineWidth = 5 * (1 - i / 17);
      g.beginPath();
      g.moveTo(x, y);
      x += Math.cos(a) * 34;
      y += Math.sin(a) * 34;
      g.lineTo(x, y);
      g.stroke();
    }
  }
  const F = 58;
  wood(g, X - F, Y - F, W + 2 * F, F, '#8a5c3b', r);
  wood(g, X - F, Y, F, H, '#7f5437', r);
  wood(g, X + W, Y, F, H, '#7f5437', r);
  wood(g, X - F - 40, Y + H, W + 2 * F + 80, 66, '#a06d45', r);
  g.fillStyle = 'rgba(8,6,10,.6)';
  g.fillRect(X - F - 40, Y + H + 66, W + 2 * F + 80, 20);
  for (const s of [0, 1]) {
    const x = s ? X + W + F : X - F - 400;
    g.save();
    g.transform(1, s ? 0.09 : -0.09, 0, 1, 0, s ? -(X + W + F) * 0.09 : (X - F) * 0.09);
    for (let i = 0; i < 4; i++) wood(g, x + i * 100, Y + 8, 98, H - 20, css(shade('#55786b', 0.85 + 0.25 * rnd(i + s * 7))), r);
    g.fillStyle = 'rgba(16,12,12,.8)';
    g.fillRect(x, Y + 150, 400, 26);
    g.fillRect(x, Y + H - 190, 400, 26);
    g.restore();
  }
  g.clearRect(X, Y, W, H);
  return { c, S: 1, x: 0, top: 0 };
}

function wood(g: Ctx, x: number, y: number, w: number, h: number, col: string, r: () => number) {
  const stands = h > w;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 420; i++)
    dab(
      g,
      x + r() * w,
      y + r() * h,
      160 + r() * 260,
      5 + r() * 12,
      (stands ? Math.PI / 2 : 0) + (r() - 0.5) * 0.05,
      shade(col, 0.6 + r() * 0.7),
      0.6,
      i,
    );
  g.fillStyle = 'rgba(255,225,170,.22)';
  if (stands) g.fillRect(x, y, 5, h);
  else g.fillRect(x, y, w, 5);
  g.fillStyle = 'rgba(12,8,8,.7)';
  if (stands) g.fillRect(x + w - 8, y, 8, h);
  else g.fillRect(x, y + h - 8, w, 8);
  g.restore();
}

/** Iron bars of a window. */
export function bars(g: Ctx, x: number, y: number, w: number, h: number) {
  for (let i = 1; i < 6; i++) {
    const at = x + (w * i) / 6,
      r = w * 0.016,
      e = g.createLinearGradient(at - r, 0, at + r, 0);
    e.addColorStop(0, '#8d8f96');
    e.addColorStop(0.5, '#4c4e56');
    e.addColorStop(1, '#1c1c22');
    g.fillStyle = e;
    g.fillRect(at - r, y - 2, r * 2, h + 4);
  }
  g.fillStyle = '#3a3b42';
  g.fillRect(x, y + h * 0.48, w, h * 0.028);
}

/** The dark room behind: a picture on the wall and a spider web. */
function room(g: Ctx) {
  const e = g.createLinearGradient(X, 0, X + W, 0);
  e.addColorStop(0, '#1b2026');
  e.addColorStop(1, '#0d1014');
  g.fillStyle = e;
  g.fillRect(X, Y, W, H);
  g.fillStyle = '#2b2f33';
  g.fillRect(X + W * 0.6, Y + H * 0.18, W * 0.26, H * 0.3);
  g.fillStyle = '#15191d';
  g.fillRect(X + W * 0.615, Y + H * 0.2, W * 0.23, H * 0.265);
  g.strokeStyle = 'rgba(190,195,190,.18)';
  g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    g.beginPath();
    g.moveTo(X, Y);
    g.lineTo(X + 250 * Math.cos(i * 0.19), Y + 250 * Math.sin(i * 0.19));
    g.stroke();
  }
  for (let q = 60; q < 260; q += 40) {
    g.beginPath();
    g.arc(X, Y, q, 0, 1.55);
    g.stroke();
  }
}

export const khidki: Detail = {
  note: 'the window with iron bars from near. A person of the dead who is shown (do: show) appears behind the bars; before that the room is empty',
  draw(s: Stage) {
    const { T, t } = s,
      size = s.H / HIGH,
      who = s.now.actors.find(a => a.look.ghost),
      since = who && who.shown > 0.5 ? who.since : -1,
      here = since >= 0,
      come = ease(since, 0.02, 1.8),
      outside = s.now.lamps.find(l => l.carried);
    const gone = here && (since < 0.07 || (since > 0.14 && since < 0.2)) ? 0.06 : 1,
      power = (outside?.power ?? 0.35) * gone * (0.9 + 0.1 * noise1(T * 11, 1) + 0.06 * noise1(T * 27, 2)),
      fear = here ? 1 : 0;
    const lx = lerp(120, 520, ease(t, 0, 0.9)) + 16 * noise1(T * 3.3, 4) + fear * 26 * noise1(T * 13, 7),
      ly = lerp(1050, 860, ease(t, 0, 0.9)) + 12 * noise1(T * 3.7, 5) + fear * 20 * noise1(T * 12, 8),
      near = lerp(1, 1.1, ease(t, 0, Math.max(3, s.now.dur)));
    // everything is written for 1920 x 1080 and then fitted into the real picture
    const fit = (g: Ctx) =>
        g.setTransform(size * near, 0, 0, size * near, s.W / 2 - (WIDE / 2) * size * near, HIGH * 0.46 * size * (1 - near)),
      onPaper = (x: number, y: number): [number, number] => [
        s.W / 2 + (x - WIDE / 2) * size * near,
        HIGH * 0.46 * size * (1 - near) + y * size * near,
      ],
      light = (name: string, top: string, low: string, spots: [number, number, number, string, number][]) =>
        s.light(
          name,
          [top, low],
          spots.map(([x, y, r, color, p]) => {
            const [a, b] = onPaper(x, y);
            return { x: a, y: b, r: r * size, color, power: p * power };
          }),
        );
    const shine = (c: Canvas, g: Ctx, name: string, map: Canvas) => {
      const m = s.blank(`${name}-shape`);
      m.g.drawImage(c, 0, 0);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.drawImage(map, 0, 0, Math.ceil(s.W / 4), Math.ceil(s.H / 4), 0, 0, s.W, s.H);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(m.c, 0, 0);
      g.globalCompositeOperation = 'source-over';
    };
    // ---- the room and who stands in it
    const inn = s.blank('inside'),
      step = Math.floor(since * 12) / 12;
    fit(inn.g);
    room(inn.g);
    if (here)
      deadFace(inn.g, X + W * 0.52 + 8 * noise1(step * 1.3, 3), Y + H * 0.5, lerp(236, 276, come), {
        t: step,
        tilt: lerp(0, 0.24, ease(step, 0.4, 1.5)) + 0.014 * noise1(step * 7, 3),
        look: [lerp(-0.3, -0.62, ease(step, 0.4, 1.1)), 0.15],
        eyes: ease(step, 0.25, 0.65) * (0.86 + 0.14 * noise1(step * 9, 2)),
        mouth: who!.speaks ? 0.2 + 0.8 * who!.face.open : lerp(0.05, 0.75, ease(step, 0.8, 1.7)),
        light: [-0.75, 0.6],
      });
    shine(
      inn.c,
      inn.g,
      'inside',
      light('inside', '#31485c', '#1d2c3c', [
        [lx + 260, ly - 210, 1050, '#ffc890', 1.55],
        [lx + 260, ly - 210, 520, '#ffe2b8', 0.6],
      ]),
    );
    fit(inn.g);
    inn.g.filter = `blur(${9 * s.u}px)`;
    for (let i = 1; i < 6; i++) {
      const x = X + (W * i) / 6,
        q = x + (x - lx) * 0.17 + 26;
      inn.g.fillStyle = `rgba(6,8,14,${0.7 * clamp(power)})`;
      inn.g.beginPath();
      inn.g.moveTo(q - 12, Y);
      inn.g.lineTo(q + 15, Y);
      inn.g.lineTo(q + 5, Y + H);
      inn.g.lineTo(q - 22, Y + H);
      inn.g.fill();
    }
    inn.g.filter = 'none';
    s.g.drawImage(inn.c, 0, 0);
    // ---- bars, fingers and the wall
    const wall = s.blank('window');
    fit(wall.g);
    bars(wall.g, X, Y, W, H);
    if (here && since > 0.78) {
      deadFingers(wall.g, X + W / 6, Y + H * 0.62, 235, 1, [0.2, 0.9], ease(since, 0.78, 1.18));
      deadFingers(wall.g, X + (W * 5) / 6, Y + H * 0.57, 235, -1, [-0.8, 0.6], ease(since, 0.98, 1.38));
    }
    wall.g.drawImage(s.sheet('khidki').c, 0, 0, WIDE, HIGH);
    shine(
      wall.c,
      wall.g,
      'window',
      light('window', '#3d5670', '#22354a', [
        [lx, ly, 1150, '#ffb266', 1.2],
        [lx, ly, 420, '#ffe0b0', 0.5],
      ]),
    );
    s.g.save();
    s.g.shadowColor = 'rgba(0,0,0,.8)';
    s.g.shadowBlur = 26 * s.u;
    s.g.shadowOffsetX = 14 * s.u;
    s.g.shadowOffsetY = 6 * s.u;
    s.g.drawImage(wall.c, 0, 0);
    s.g.restore();
    const [gx, gy] = onPaper(lx, ly);
    s.g.save();
    s.g.globalCompositeOperation = 'screen';
    glowAt(s.g, gx, gy, 760 * size, '#ffbe6e', 0.55 * power, 0.33);
    s.g.restore();
  },
};
