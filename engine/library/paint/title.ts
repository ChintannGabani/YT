// The title of a film in the painted look: letters of raw grey clay on an old wall. The brush of the potter gives them colour
// from left to right, but it never gets to the end. The rest stays bare, like the dead of the town.
import type { Canvas, Ctx } from '../../src/draw.ts';
import { clamp, css, lerp, mixc, noise1, rng, shade } from '../../src/util.ts';
import { dab, ease, sheet, strokes, tube, part, type P2 } from './kit.ts';
import type { Stage } from './stage.ts';
import { plaster } from './walls.ts';

/** Here the last letters begin: their colour goes off again, as it does with the dead. */
const RAW = 0.77;
export interface TitleSkin {
  text?: string;
  lamp?: string;
  paint?: [string, string];
}

export class PaintTitle {
  private wall: Canvas;
  private raw: Canvas;
  private red: Canvas;
  private box: [number, number, number, number];
  private s: Stage;
  private sub?: string;
  private skin: TitleSkin;
  private size: number;
  constructor(s: Stage, text: string, sub: string | undefined, skin: TitleSkin = {}) {
    const { W, H, u } = s,
      short = H > W,
      words = text.split(' '),
      lines = short && words.length > 1 ? words : [text];
    this.s = s;
    this.sub = sub;
    this.skin = skin;
    // ---- as large as the picture allows
    const probe = sheet(8, 8).g;
    let size = (short ? 330 : 360) * u;
    const width = () => {
      probe.font = `${size}px StudioDisplay`;
      return Math.max(...lines.map(l => probe.measureText(l).width));
    };
    while (width() > W * 0.8 && size > 40 * u) size *= 0.95;
    const w = width(),
      step = size * 1.12,
      cy = H * 0.47,
      base = lines.map((_, i) => cy + (i - (lines.length - 1) / 2) * step + size * 0.3);
    this.size = size;
    this.box = [W / 2 - w / 2, base[0] - size * 0.95, W / 2 + w / 2, base[base.length - 1] + size * 0.35];
    const write = (g: Ctx, draw: (l: string, x: number, y: number) => void) => {
      g.font = `${size}px StudioDisplay`;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      lines.forEach((l, i) => draw(l, W / 2, base[i]));
    };
    // ---- the wall: mud plaster in the colour of the town
    const wall = sheet(W, H),
      q = Math.max(W, H) / 1920;
    wall.g.save();
    wall.g.scale(q, q);
    plaster(wall.g, [-20, -20, W / q + 20, H / q + 20], '#8d6f52', '#6b4a38', 160, 71);
    wall.g.restore();
    // ---- letters of clay: a hole in the wall, an ink line, grey clay with stains
    const letters = (colour: (x: number, y: number, r: () => number) => ReturnType<typeof shade>, ground: string, seed: number) => {
      const c = sheet(W, H),
        g = c.g;
      write(g, (l, x, y) => {
        g.fillStyle = ground;
        g.fillText(l, x, y);
      });
      g.globalCompositeOperation = 'source-atop';
      const [a, b, d, e] = this.box;
      strokes(g, [a, b, d, e], ((d - a) * (e - b)) / (900 * u * u), 120 * u, 34 * u, colour, { seed, spread: 0.5, a: 0.75 });
      // a lit upper edge and a dark lower edge make the letters thick
      const edge = (dx: number, dy: number, col: string) => {
        const m = sheet(W, H),
          k = m.g;
        write(k, (l, x, y) => k.fillText(l, x, y));
        k.globalCompositeOperation = 'destination-out';
        k.drawImage(m.c, dx, dy);
        k.globalCompositeOperation = 'source-in';
        k.fillStyle = col;
        k.fillRect(0, 0, W, H);
        g.drawImage(m.c, 0, 0);
      };
      edge(4 * u, 5 * u, 'rgba(255,240,205,.55)');
      edge(-5 * u, -7 * u, 'rgba(20,10,22,.55)');
      return c.c;
    };
    write(wall.g, (l, x, y) => {
      const g = wall.g;
      g.save();
      g.shadowColor = 'rgba(0,0,0,.85)';
      g.shadowBlur = 26 * u;
      g.shadowOffsetY = 10 * u;
      g.lineJoin = 'round';
      g.strokeStyle = '#140c12';
      g.lineWidth = 15 * u;
      g.strokeText(l, x, y);
      g.restore();
    });
    const [dark, light] = skin.paint ?? ['#8e2a22', '#d2532f'];
    this.wall = wall.c;
    this.raw = letters(
      (x, y, r) =>
        shade(mixc('#a9aea3', '#6f746f', clamp(0.5 + noise1(x / (90 * u), 3) * 0.5 + noise1(y / (60 * u), 5) * 0.4)), 0.85 + r() * 0.3),
      '#969b92',
      5,
    );
    this.red = letters(
      (x, y, r) =>
        shade(
          mixc(light, dark, clamp((y - this.box[1]) / (this.box[3] - this.box[1]) + 0.35 * noise1(x / (80 * u), 8))),
          0.85 + r() * 0.35,
        ),
      light,
      9,
    );
  }

  /** Draws the title on the picture of the stage. */
  draw(T: number, t: number, seconds: number): Canvas {
    const { s, box, size } = this,
      { g, W, H, u } = s,
      [x0, y0, x1, y1] = box,
      ready = Math.max(1.2, seconds * 0.56), // now the brush has painted everything
      go = ease(t, 0.35, ready),
      tip = lerp(x0 - 20 * u, x1 + 70 * u, go),
      lost = ease(t, ready + 0.3, ready + 0.62),
      out = ease(t, seconds - 0.42, seconds - 0.12);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.filter = 'none';
    g.globalCompositeOperation = 'source-over';
    g.drawImage(this.wall, 0, 0);
    g.drawImage(this.raw, 0, 0);
    // ---- the painted part: its edge is made of the last strokes
    const m = s.blank('title-paint'),
      k = m.g,
      r = rng(12);
    k.fillStyle = '#fff';
    k.fillRect(0, 0, Math.max(0, tip - 40 * u), H);
    for (let i = 0; i < 70; i++)
      dab(
        k,
        tip - 30 * u + (r() - 0.6) * 110 * u,
        lerp(y0, y1, (i + 0.5) / 70),
        (120 + 90 * r()) * u,
        26 * u,
        (r() - 0.5) * 0.3,
        '#ffffff',
        0.95,
        i,
      );
    if (lost > 0) {
      const from = lerp(x0, x1, RAW),
        edge = k.createLinearGradient(from, 0, from + 60 * u, 0);
      edge.addColorStop(0, 'rgba(0,0,0,0)');
      edge.addColorStop(1, `rgba(0,0,0,${lost})`);
      k.globalCompositeOperation = 'destination-out';
      k.fillStyle = edge;
      k.fillRect(from, 0, W - from, H);
    }
    k.globalCompositeOperation = 'source-in';
    k.drawImage(this.red, 0, 0);
    k.globalCompositeOperation = 'source-over';
    if (go > 0.001) g.drawImage(m.c, 0, 0);
    const high = (y0 + y1) / 2 + (y1 - y0) * 0.26 * Math.sin(t * 7.5),
      done = ease(t, ready, ready + 0.5);
    if (t > 0.15) this.brush(g, tip + done * 160 * u, high + done * 130 * u, size);
    // ---- the lamp goes along with the brush, then it shows the whole title, and at the end it dies
    const flicker = 0.92 + 0.08 * noise1(T * 9, 1) + 0.05 * noise1(T * 23, 2),
      power = flicker * (1 - out) * ease(t, 0, 0.25),
      whole = ease(t, ready - 0.2, ready + 0.3),
      lampX = lerp(tip - 60 * u, (x0 + x1) / 2, whole),
      light = s.light(
        'title',
        ['#2a3444', '#1c2230'],
        [
          { x: lampX, y: H * 0.5, r: lerp(1050, 1500, whole) * u, color: '#ffc486', power: 1.5 * power },
          { x: lampX, y: H * 0.5, r: 420 * u, color: '#fff0d0', power: 0.5 * power },
        ],
      );
    g.globalCompositeOperation = 'multiply';
    g.imageSmoothingEnabled = true;
    g.drawImage(light, 0, 0, Math.ceil(W / 4), Math.ceil(H / 4), 0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    if (this.sub) {
      const a = ease(t, seconds * 0.45, seconds * 0.62) * (1 - out);
      g.save();
      g.globalAlpha = a;
      g.font = `${58 * u}px StudioDisplay`;
      g.textAlign = 'center';
      g.fillStyle = this.skin.text ?? '#f6ead2';
      g.shadowColor = 'rgba(0,0,0,.9)';
      g.shadowBlur = 14 * u;
      g.fillText(this.sub, W / 2, y1 + 92 * u);
      g.fillStyle = this.skin.lamp ?? '#ffae4d';
      g.shadowBlur = 0;
      g.fillRect(W / 2 - 60 * u * a, y1 + 118 * u, 120 * u * a, 4 * u);
      g.restore();
    }
    s.finish();
    if (out > 0) {
      g.fillStyle = `rgba(2,3,6,${out * 0.92})`;
      g.fillRect(0, 0, W, H);
    }
    return s.c;
  }

  private brush(g: Ctx, x: number, y: number, size: number) {
    const u = this.s.u,
      far: P2 = [x + size * 0.62, y - size * 0.9],
      at = (k: number): P2 => [lerp(x, far[0], k), lerp(y, far[1], k)],
      o = { light: [-0.7, -0.5] as P2, line: 3 * u, soft: 9 * u };
    part(g, tube([at(0.24), at(0.5), at(1)], [13 * u, 11 * u, 7 * u]), '#8a5a34', o);
    part(g, tube([at(0.17), at(0.26)], [15 * u, 15 * u]), '#9a9da2', o);
    part(g, tube([[x, y], at(0.06), at(0.18)], [2 * u, 17 * u, 14 * u]), css(shade((this.skin.paint ?? ['', '#d2532f'])[1], 0.8)), {
      ...o,
      line: 2 * u,
    });
  }
}
